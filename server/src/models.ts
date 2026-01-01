import mongoose, { Schema } from 'mongoose';

export type Role = 'admin' | 'customer';

export type UserDoc = {
  email: string;
  passwordHash: string;
  name: string;
  role: Role;
  resetPasswordTokenHash?: string;
  resetPasswordExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

const UserSchema = new Schema<UserDoc>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, required: true, enum: ['admin', 'customer'] },
    resetPasswordTokenHash: { type: String, required: false },
    resetPasswordExpiresAt: { type: Date, required: false },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<UserDoc>('User', UserSchema);

export type PaymentRecord = {
  id: string;
  createdAt: Date;
  amountCents: number;
  method: 'PayPal';
  paypalOrderId?: string;
  paypalCaptureId?: string;
};

const PaymentRecordSchema = new Schema<PaymentRecord>(
  {
    id: { type: String, required: true },
    createdAt: { type: Date, required: true },
    amountCents: { type: Number, required: true },
    method: { type: String, required: true, enum: ['PayPal'] },
    paypalOrderId: { type: String, required: false },
    paypalCaptureId: { type: String, required: false },
  },
  { _id: false }
);

export type AccountDoc = {
  userId: mongoose.Types.ObjectId;
  contactName: string;
  email: string;
  companyName: string;
  companyWebsite: string;
  companyPhone: string;
  monthlyAmountCents: number;
  balanceDueCents: number;
  payments: PaymentRecord[];
  createdAt: Date;
  updatedAt: Date;
};

const AccountSchema = new Schema<AccountDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    contactName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    companyName: { type: String, required: true },
    companyWebsite: { type: String, required: true },
    companyPhone: { type: String, required: true },
    monthlyAmountCents: { type: Number, required: true, default: 0 },
    balanceDueCents: { type: Number, required: true, default: 0 },
    payments: { type: [PaymentRecordSchema], required: true, default: [] },
  },
  { timestamps: true }
);

export const AccountModel = mongoose.model<AccountDoc>('Account', AccountSchema);

export type QuoteService = {
  id: string;
  name: string;
  icon: string;
};

const QuoteServiceSchema = new Schema<QuoteService>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    icon: { type: String, required: true },
  },
  { _id: false }
);

export type QuoteRequestDoc = {
  createdAt: Date;
  name: string;
  email: string;
  phone: string;
  company: string;
  details: string;
  projectType: string;
  timeline: string;
  services: QuoteService[];
};

const QuoteRequestSchema = new Schema<QuoteRequestDoc>(
  {
    createdAt: { type: Date, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    company: { type: String, required: true },
    details: { type: String, required: true },
    projectType: { type: String, required: true },
    timeline: { type: String, required: true },
    services: { type: [QuoteServiceSchema], required: true, default: [] },
  },
  { timestamps: false }
);

export const QuoteRequestModel = mongoose.model<QuoteRequestDoc>('QuoteRequest', QuoteRequestSchema);

export type ContactRequestDoc = {
  createdAt: Date;
  name: string;
  email: string;
  subject: string;
  message: string;
};

const ContactRequestSchema = new Schema<ContactRequestDoc>(
  {
    createdAt: { type: Date, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
  },
  { timestamps: false }
);

export const ContactRequestModel = mongoose.model<ContactRequestDoc>('ContactRequest', ContactRequestSchema);
