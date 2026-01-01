import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

{
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  // Always load server/.env (works even when started from repo root).
  dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
  // Also load a cwd .env if present (harmless if same vars).
  dotenv.config();
}
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import type { Request, Response } from 'express';

import { connectToDb, isDbConnected } from './db.js';
import { loadEnv } from './env.js';
import {
  AccountModel,
  ContactRequestModel,
  QuoteRequestModel,
  UserModel,
  type AccountDoc,
  type ContactRequestDoc,
  type QuoteRequestDoc,
  type PaymentRecord,
} from './models.js';
import { requireAdmin, requireAuth, signToken, type AuthedRequest } from './auth.js';
import { sendMailersendEmail } from './mailersend.js';

function createId(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

type WithId<T> = T & { _id: unknown };

const env = loadEnv();
// Connect in background; do not block server from listening (Fly health checks).
void connectToDb(env.MONGODB_URI)
  .then(async () => {
    // Ensure admin exists.
    const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
    const existing = await UserModel.findOne({ email: adminEmail }).exec();
    if (!existing) {
      const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 10);
      await UserModel.create({
        email: adminEmail,
        name: 'Admin',
        role: 'admin',
        passwordHash,
      });
    }
  })
  .catch(() => {
    // connectToDb already logs and retries.
  });

const app = express();

const allowedOrigins = new Set(
  [env.CLIENT_ORIGIN, 'http://localhost:5500', 'http://127.0.0.1:5500'].filter(Boolean) as string[]
);

app.use(
  cors({
    origin: (origin: string | undefined, cb: (err: Error | null, allow?: boolean) => void) => {
      // allow non-browser tools
      if (!origin) return cb(null, true);
      if (allowedOrigins.has(origin)) return cb(null, true);
      // If CLIENT_ORIGIN isn't set, fall back to permissive to avoid accidental lockout.
      if (env.NODE_ENV === 'production' && !env.CLIENT_ORIGIN) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: false,
  })
);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, db: isDbConnected() });
});

// Guard API routes that require DB.
app.use('/api', (req: Request, res: Response, next) => {
  if (req.path === '/health') return next();
  if (!isDbConnected()) {
    res.status(503).json({ error: 'Database unavailable. Please try again shortly.' });
    return;
  }
  next();
});

const SignupSchema = z.object({
  contactName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  companyName: z.string().min(1),
  companyWebsite: z.string().min(1),
  companyPhone: z.string().min(1),
});

app.post('/api/auth/signup', async (req: Request, res: Response) => {
  const parsed = SignupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid signup data' });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await UserModel.findOne({ email }).exec();
  if (existing) {
    res.status(409).json({ error: 'Account already exists for that email' });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await UserModel.create({
    email,
    passwordHash,
    name: parsed.data.contactName,
    role: 'customer',
  });

  await AccountModel.create({
    userId: user._id,
    contactName: parsed.data.contactName,
    email,
    companyName: parsed.data.companyName,
    companyWebsite: parsed.data.companyWebsite,
    companyPhone: parsed.data.companyPhone,
    monthlyAmountCents: 0,
    balanceDueCents: 0,
    payments: [],
  });

  const token = signToken({ userId: String(user._id), email: user.email, role: user.role }, env.JWT_SECRET);
  res.json({ token, user: { email: user.email, role: user.role } });
});

const SigninSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

app.post('/api/auth/signin', async (req: Request, res: Response) => {
  const parsed = SigninSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid signin data' });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const user = await UserModel.findOne({ email }).exec();
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = signToken({ userId: String(user._id), email: user.email, role: user.role }, env.JWT_SECRET);
  res.json({ token, user: { email: user.email, role: user.role } });
});

const ForgotPasswordSchema = z.object({
  email: z.string().email(),
});

app.post('/api/auth/forgot-password', async (req: Request, res: Response) => {
  const parsed = ForgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid email' });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const user = await UserModel.findOne({ email }).exec();

  // Always return ok to avoid leaking whether an email exists.
  res.json({ ok: true });

  if (!user) return;
  const mailersendApiKey = env.MAILERSEND_API_KEY?.trim();
  const mailersendFrom = env.MAILERSEND_FROM?.trim();
  if (!mailersendApiKey || !mailersendFrom) return;

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpiresAt = expiresAt;
  await user.save();

  const baseOrigin = (env.CLIENT_ORIGIN ?? 'http://localhost:5500').replace(/\/$/, '');
  const resetUrl = `${baseOrigin}/?resetToken=${encodeURIComponent(token)}#hosting-portal`;

  const logoUrl =
    env.MAILERSEND_LOGO_URL?.trim() ??
    'https://raw.githubusercontent.com/trueheadtop24/true-web-dev-website/main/src/assets/True%20Web%20Dev%20Logo.PNG';

  try {
    await sendMailersendEmail({
      apiKey: mailersendApiKey,
      fromEmail: mailersendFrom,
      fromName: 'True Web Dev',
      toEmail: email,
      subject: 'Reset your password',
      text: `Click this link to reset your password: ${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Click this link to reset your password:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, you can ignore this email.</p>`,
      logoUrl,
    });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('Failed to send password reset email:', e);
  }
});

const ResetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8),
});

app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
  const parsed = ResetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reset payload' });
    return;
  }

  const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
  const now = new Date();
  const user = await UserModel.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: now },
  }).exec();

  if (!user) {
    res.status(400).json({ error: 'Invalid or expired reset link' });
    return;
  }

  user.passwordHash = await bcrypt.hash(parsed.data.password, 10);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  res.json({ ok: true });
});

app.get('/api/me', requireAuth(env.JWT_SECRET), async (req: AuthedRequest, res: Response) => {
  const auth = req.auth!;
  if (auth.role === 'admin') {
    res.json({ user: { email: auth.email, role: 'admin' } });
    return;
  }

  const account = (await AccountModel.findOne({ userId: auth.userId }).lean().exec()) as WithId<AccountDoc> | null;
  if (!account) {
    res.status(404).json({ error: 'Account not found' });
    return;
  }

  res.json({
    user: { email: auth.email, role: 'customer' },
    account: {
      id: String(account._id),
      contactName: account.contactName,
      email: account.email,
      companyName: account.companyName,
      companyWebsite: account.companyWebsite,
      companyPhone: account.companyPhone,
      monthlyAmountCents: account.monthlyAmountCents,
      balanceDueCents: account.balanceDueCents,
      payments: (account.payments ?? []).map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
      })),
      createdAt: account.createdAt.toISOString(),
    },
  });
});

app.get('/api/admin/customers', requireAdmin(env.JWT_SECRET), async (_req: Request, res: Response) => {
  const accounts = (await AccountModel.find({}).sort({ createdAt: -1 }).lean().exec()) as Array<WithId<AccountDoc>>;
  res.json({
    customers: accounts.map((a) => ({
      id: String(a._id),
      contactName: a.contactName,
      email: a.email,
      companyName: a.companyName,
      companyWebsite: a.companyWebsite,
      companyPhone: a.companyPhone,
      monthlyAmountCents: a.monthlyAmountCents,
      balanceDueCents: a.balanceDueCents,
      payments: (a.payments ?? []).map((p) => ({ ...p, createdAt: p.createdAt.toISOString() })),
      createdAt: a.createdAt.toISOString(),
    })),
  });
});

app.delete('/api/admin/customers/:id', requireAdmin(env.JWT_SECRET), async (req: Request, res: Response) => {
  const id = req.params.id;
  const acct = (await AccountModel.findById(id).lean().exec()) as WithId<AccountDoc> | null;
  if (!acct) {
    res.status(404).json({ error: 'Customer not found' });
    return;
  }

  await AccountModel.deleteOne({ _id: id }).exec();
  await UserModel.deleteOne({ _id: acct.userId }).exec();
  res.json({ ok: true });
});

const MonthlySchema = z.object({ monthlyAmountCents: z.number().int().min(0) });
app.patch('/api/admin/customers/:id/monthly', requireAdmin(env.JWT_SECRET), async (req: Request, res: Response) => {
  const parsed = MonthlySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid monthly amount' });
    return;
  }

  const updated = await AccountModel.findByIdAndUpdate(
    req.params.id,
    { $set: { monthlyAmountCents: parsed.data.monthlyAmountCents } },
    { new: true }
  ).exec();

  if (!updated) {
    res.status(404).json({ error: 'Customer not found' });
    return;
  }

  res.json({ ok: true });
});

const BalanceSchema = z.object({ balanceDueCents: z.number().int().min(0) });
app.patch('/api/admin/customers/:id/balance', requireAdmin(env.JWT_SECRET), async (req: Request, res: Response) => {
  const parsed = BalanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid balance' });
    return;
  }

  const updated = await AccountModel.findByIdAndUpdate(
    req.params.id,
    { $set: { balanceDueCents: parsed.data.balanceDueCents } },
    { new: true }
  ).exec();

  if (!updated) {
    res.status(404).json({ error: 'Customer not found' });
    return;
  }

  res.json({ ok: true });
});

const PayPalRecordSchema = z.object({
  amountCents: z.number().int().positive(),
  orderId: z.string().optional(),
  captureId: z.string().optional(),
});

app.post(
  '/api/portal/payments/paypal-capture',
  requireAuth(env.JWT_SECRET),
  async (req: AuthedRequest, res: Response) => {
  const parsed = PayPalRecordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment payload' });
    return;
  }

  if (req.auth?.role !== 'customer') {
    res.status(403).json({ error: 'Customers only' });
    return;
  }

  const account = await AccountModel.findOne({ userId: req.auth.userId }).exec();
  if (!account) {
    res.status(404).json({ error: 'Account not found' });
    return;
  }

  const payment: PaymentRecord = {
    id: createId('pay'),
    createdAt: new Date(),
    amountCents: parsed.data.amountCents,
    method: 'PayPal',
    paypalOrderId: parsed.data.orderId,
    paypalCaptureId: parsed.data.captureId,
  };

  account.balanceDueCents = 0;
  account.payments = [payment, ...(account.payments ?? [])];
  await account.save();

    res.json({ ok: true });
  }
);

const QuoteCreateSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  company: z.string().optional().default(''),
  details: z.string().optional().default(''),
  projectType: z.string().optional().default(''),
  timeline: z.string().optional().default(''),
  services: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        icon: z.string().min(1),
      })
    )
    .optional()
    .default([]),
});

app.post('/api/quotes', async (req: Request, res: Response) => {
  const parsed = QuoteCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quote request' });
    return;
  }

  const q = await QuoteRequestModel.create({
    createdAt: new Date(),
    name: parsed.data.name,
    email: parsed.data.email.trim().toLowerCase(),
    phone: parsed.data.phone,
    company: parsed.data.company,
    details: parsed.data.details,
    projectType: parsed.data.projectType,
    timeline: parsed.data.timeline,
    services: parsed.data.services,
  });

  res.json({ id: String(q._id) });
});

app.get('/api/admin/quotes', requireAdmin(env.JWT_SECRET), async (_req: Request, res: Response) => {
  const quotes = (await QuoteRequestModel.find({}).sort({ createdAt: -1 }).lean().exec()) as Array<WithId<QuoteRequestDoc>>;
  res.json({
    quotes: quotes.map((q) => ({
      id: String(q._id),
      createdAt: q.createdAt.toISOString(),
      name: q.name,
      email: q.email,
      phone: q.phone,
      company: q.company,
      details: q.details,
      projectType: q.projectType,
      timeline: q.timeline,
      services: q.services,
    })),
  });
});

app.delete('/api/admin/quotes/:id', requireAdmin(env.JWT_SECRET), async (req: Request, res: Response) => {
  await QuoteRequestModel.deleteOne({ _id: req.params.id }).exec();
  res.json({ ok: true });
});

const ContactCreateSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  subject: z.string().min(1),
  message: z.string().min(1),
});

app.post('/api/contacts', async (req: Request, res: Response) => {
  const parsed = ContactCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid contact request' });
    return;
  }

  const c = await ContactRequestModel.create({
    createdAt: new Date(),
    name: parsed.data.name,
    email: parsed.data.email.trim().toLowerCase(),
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  res.json({ id: String(c._id) });
});

app.get('/api/admin/contacts', requireAdmin(env.JWT_SECRET), async (_req: Request, res: Response) => {
  const items = (await ContactRequestModel.find({}).sort({ createdAt: -1 }).lean().exec()) as Array<WithId<ContactRequestDoc>>;
  res.json({
    contacts: items.map((r) => ({
      id: String(r._id),
      createdAt: r.createdAt.toISOString(),
      name: r.name,
      email: r.email,
      subject: r.subject,
      message: r.message,
    })),
  });
});

app.delete('/api/admin/contacts/:id', requireAdmin(env.JWT_SECRET), async (req: Request, res: Response) => {
  await ContactRequestModel.deleteOne({ _id: req.params.id }).exec();
  res.json({ ok: true });
});

// Serve the built Vite app in production (single Fly app).
if (env.NODE_ENV === 'production') {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const webDist = path.resolve(__dirname, '..', '..', 'dist');

  app.use(express.static(webDist));
  app.get('*', (req: Request, res: Response) => {
    if (req.path.startsWith('/api')) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.sendFile(path.join(webDist, 'index.html'));
  });
}

const port = env.PORT ?? (env.NODE_ENV === 'production' ? 8080 : 3001);
app.listen(port, '0.0.0.0', () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on http://localhost:${port}`);
});
