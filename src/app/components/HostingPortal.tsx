import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { apiDeleteJson, apiJson, apiPatchJson, apiPostJson, getAuthToken, setAuthToken } from '../lib/api';

type PaymentRecord = {
  id: string;
  createdAt: string;
  amountCents: number;
  method: 'PayPal';
  paypalOrderId?: string;
  paypalCaptureId?: string;
};

type Account = {
  id: string;
  contactName: string;
  email: string;
  companyName: string;
  companyWebsite: string;
  companyPhone: string;
  monthlyAmountCents: number;
  balanceDueCents: number;
  payments: PaymentRecord[];
  createdAt: string;
};

type Session = {
  email: string;
  role: 'admin' | 'customer';
};

type PortalMode = 'signup' | 'signin';

type AuthSubMode = 'default' | 'forgot' | 'reset';

type PortalEventDetail = {
  mode?: PortalMode;
};

type QuoteService = {
  id: string;
  name: string;
  icon: string;
};

type QuoteRequest = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  details: string;
  projectType: string;
  timeline: string;
  services: QuoteService[];
};

type ContactRequest = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  subject: string;
  message: string;
};

const PAYPAL_SDK_SRC =
  'https://www.paypal.com/sdk/js?client-id=BAA84PlXeIArzv9lO8fPx0NHIPw-Kn9J5d-KSmoeewk4S5oM3NctUBozSduqty3iG6p1irWw6vtQW4r-_Y&components=buttons,hosted-buttons&enable-funding=venmo&currency=USD';
const PAYPAL_DEFAULT_HOSTED_BUTTON_ID = '98PGAAWTYGFAW';

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function formatUsd(cents: number) {
  const dollars = cents / 100;
  return dollars.toLocaleString(undefined, { style: 'currency', currency: 'USD' });
}

function createId(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

export function HostingPortal() {
  const [mode, setMode] = useState<PortalMode>('signup');
  const [authSubMode, setAuthSubMode] = useState<AuthSubMode>('default');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [contactRequests, setContactRequests] = useState<ContactRequest[]>([]);

  const [signupContactName, setSignupContactName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupCompanyName, setSignupCompanyName] = useState('');
  const [signupCompanyWebsite, setSignupCompanyWebsite] = useState('');
  const [signupCompanyPhone, setSignupCompanyPhone] = useState('');

  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');

  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetPasswordConfirm, setResetPasswordConfirm] = useState('');

  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshFromServer = async () => {
    const token = getAuthToken();
    if (!token) {
      setSession(null);
      setAccounts([]);
      setQuotes([]);
      setContactRequests([]);
      return;
    }

    const me = await apiJson<
      | { user: { email: string; role: 'admin' } }
      | { user: { email: string; role: 'customer' }; account: Account }
    >('/api/me');

    if (me.user.role === 'admin') {
      setSession({ email: me.user.email, role: 'admin' });
      const [customers, quoteInbox, contactInbox] = await Promise.all([
        apiJson<{ customers: Account[] }>('/api/admin/customers'),
        apiJson<{ quotes: QuoteRequest[] }>('/api/admin/quotes'),
        apiJson<{ contacts: ContactRequest[] }>('/api/admin/contacts'),
      ]);
      setAccounts(customers.customers);
      setQuotes(quoteInbox.quotes);
      setContactRequests(contactInbox.contacts);
      return;
    }

    if (!('account' in me)) {
      throw new Error('Invalid session payload.');
    }

    setSession({ email: me.user.email, role: 'customer' });
    setAccounts([me.account]);
    setQuotes([]);
    setContactRequests([]);
  };

  useEffect(() => {
    const onPortalEvent = (e: Event) => {
      const ce = e as CustomEvent<PortalEventDetail>;
      if (ce.detail?.mode) setMode(ce.detail.mode);
    };

    window.addEventListener('tw:portal', onPortalEvent);
    return () => window.removeEventListener('tw:portal', onPortalEvent);
  }, []);

  useEffect(() => {
    refreshFromServer().catch((e) => {
      setSession(null);
      setAccounts([]);
      setQuotes([]);
      setContactRequests([]);
      setError(e instanceof Error ? e.message : 'Failed to load portal data.');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('resetToken');
    if (token) {
      setMode('signin');
      setAuthSubMode('reset');
      setResetToken(token);
    }
  }, []);

  const signedInEmail = session?.email ? normalizeEmail(session.email) : null;
  const isAdmin = session?.role === 'admin';

  const signedInAccount = useMemo(() => {
    if (!signedInEmail || isAdmin) return null;
    return accounts.find(a => normalizeEmail(a.email) === signedInEmail) ?? null;
  }, [accounts, isAdmin, signedInEmail]);

  const resetNotice = () => {
    setMessage(null);
    setError(null);
  };

  const clearResetTokenFromUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('resetToken');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  };

  const signOut = () => {
    resetNotice();
    setAuthToken(null);
    setSession(null);
    setAccounts([]);
    setQuotes([]);
    setContactRequests([]);
    setMode('signin');
    setMessage('Signed out.');
  };

  const handleSignup = async () => {
    resetNotice();

    const contactName = signupContactName.trim();
    const email = normalizeEmail(signupEmail);
    const password = signupPassword;
    const companyName = signupCompanyName.trim();
    const companyWebsite = signupCompanyWebsite.trim();
    const companyPhone = signupCompanyPhone.trim();

    if (!contactName || !email || !password) {
      setError('Please enter your name, email, and password.');
      return;
    }
    if (!companyName || !companyWebsite || !companyPhone) {
      setError('Please enter your company name, website, and phone.');
      return;
    }

    try {
      const res = await apiPostJson<{ token: string; user: { email: string; role: 'customer' | 'admin' } }>(
        '/api/auth/signup',
        {
          contactName,
          email,
          password,
          companyName,
          companyWebsite,
          companyPhone,
        }
      );
      setAuthToken(res.token);
      await refreshFromServer();
      setMessage('Signed up and signed in.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Signup failed.');
    }
  };

  const handleSignin = async () => {
    resetNotice();

    const email = normalizeEmail(signinEmail);
    const password = signinPassword;
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }

    try {
      const res = await apiPostJson<{ token: string; user: { email: string; role: 'customer' | 'admin' } }>(
        '/api/auth/signin',
        { email, password }
      );
      setAuthToken(res.token);
      await refreshFromServer();
      setMessage('Signed in.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Signin failed.');
    }
  };

  const handleForgotPassword = async () => {
    resetNotice();

    const email = normalizeEmail(forgotEmail || signinEmail);
    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    try {
      await apiPostJson<{ ok: true }>('/api/auth/forgot-password', { email });
      setMessage('If an account exists for that email, a reset link was sent.');
      setAuthSubMode('default');
    } catch (e) {
      // still keep messaging generic
      setMessage('If an account exists for that email, a reset link was sent.');
      setAuthSubMode('default');
    }
  };

  const handleResetPassword = async () => {
    resetNotice();
    if (!resetToken) {
      setError('Reset token missing. Please use the link from your email.');
      return;
    }
    if (!resetPassword || resetPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (resetPassword !== resetPasswordConfirm) {
      setError('Passwords do not match.');
      return;
    }

    try {
      await apiPostJson<{ ok: true }>('/api/auth/reset-password', {
        token: resetToken,
        password: resetPassword,
      });
      clearResetTokenFromUrl();
      setResetToken(null);
      setResetPassword('');
      setResetPasswordConfirm('');
      setAuthSubMode('default');
      setMessage('Password reset. Please sign in.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to reset password.');
    }
  };

  const adminDeleteAccount = async (accountId: string) => {
    resetNotice();
    try {
      await apiDeleteJson<{ ok: true }>(`/api/admin/customers/${accountId}`);
      setAccounts((prev) => prev.filter((a) => a.id !== accountId));
      setMessage('Account deleted.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete account.');
    }
  };

  const adminSetMonthlyAmount = async (accountId: string, monthlyAmountCents: number) => {
    resetNotice();
    const cents = Number.isFinite(monthlyAmountCents) ? Math.max(0, Math.round(monthlyAmountCents)) : 0;
    setAccounts((prev) => prev.map((a) => (a.id === accountId ? { ...a, monthlyAmountCents: cents } : a)));
    try {
      await apiPatchJson<{ ok: true }>(`/api/admin/customers/${accountId}/monthly`, { monthlyAmountCents: cents });
      setMessage('Monthly amount saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save monthly amount.');
    }
  };

  const adminSetBalanceDue = async (accountId: string, balanceDueCents: number) => {
    resetNotice();
    const cents = Number.isFinite(balanceDueCents) ? Math.max(0, Math.round(balanceDueCents)) : 0;
    setAccounts((prev) => prev.map((a) => (a.id === accountId ? { ...a, balanceDueCents: cents } : a)));
    try {
      await apiPatchJson<{ ok: true }>(`/api/admin/customers/${accountId}/balance`, { balanceDueCents: cents });
      setMessage('Balance sent to customer dashboard.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send balance.');
    }
  };

  const recordPayPalPaymentAndClearBalance = async (
    amountCents: number,
    info?: { orderId?: string; captureId?: string }
  ) => {
    resetNotice();
    const cents = Number.isFinite(amountCents) ? Math.max(0, Math.round(amountCents)) : 0;
    if (cents <= 0) {
      setError('No balance due to clear.');
      return;
    }

    try {
      await apiPostJson<{ ok: true }>('/api/portal/payments/paypal-capture', {
        amountCents: cents,
        orderId: info?.orderId,
        captureId: info?.captureId,
      });
      await refreshFromServer();
      setMessage('Payment recorded and balance cleared.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to record payment.');
    }
  };

  return (
    <section id="hosting-portal" className="py-24 px-4 relative">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-6xl bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent mb-4">
            Web Hosting Portal
          </h2>
          <p className="text-gray-400 text-lg">
            Sign up for hosting, sign in, and manage monthly billing
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto">
          {(message || error) && (
            <div
              className={`mb-6 rounded-xl border p-4 ${
                error
                  ? 'border-red-500/40 bg-red-500/10 text-red-200'
                  : 'border-green-500/40 bg-green-500/10 text-green-200'
              }`}
            >
              {error ?? message}
            </div>
          )}

          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetNotice();
                    setMode('signup');
                    setAuthSubMode('default');
                  }}
                  className={`px-4 py-2 rounded-lg border transition-colors ${
                    mode === 'signup'
                      ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200'
                      : 'border-gray-700 bg-gray-800/30 text-gray-300 hover:border-gray-600'
                  }`}
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetNotice();
                    setMode('signin');
                    setAuthSubMode('default');
                  }}
                  className={`px-4 py-2 rounded-lg border transition-colors ${
                    mode === 'signin'
                      ? 'border-purple-500 bg-purple-500/10 text-purple-200'
                      : 'border-gray-700 bg-gray-800/30 text-gray-300 hover:border-gray-600'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {session && (
                <button
                  type="button"
                  onClick={signOut}
                  className="px-4 py-2 rounded-lg border border-gray-700 bg-gray-800/30 text-gray-300 hover:border-gray-600 transition-colors"
                >
                  Sign Out
                </button>
              )}
            </div>

            <div className="p-6">
              {!session && mode === 'signup' && (
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="Your Name"
                      value={signupContactName}
                      onChange={(e) => setSignupContactName(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                    <input
                      type="email"
                      placeholder="Your Email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <input
                      type="password"
                      placeholder="Password (6+ characters)"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                    <input
                      type="text"
                      placeholder="Company Name"
                      value={signupCompanyName}
                      onChange={(e) => setSignupCompanyName(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <input
                      type="url"
                      placeholder="Company Website"
                      value={signupCompanyWebsite}
                      onChange={(e) => setSignupCompanyWebsite(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                    <input
                      type="tel"
                      placeholder="Company Phone Number"
                      value={signupCompanyPhone}
                      onChange={(e) => setSignupCompanyPhone(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSignup}
                    className="w-full py-4 bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 rounded-lg text-white shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-shadow"
                  >
                    Sign Up for Web Hosting
                  </button>
                </div>
              )}

              {!session && mode === 'signin' && (
                <div className="space-y-4">
                  {authSubMode === 'reset' ? (
                    <div className="space-y-4">
                      <input
                        type="password"
                        placeholder="New Password (8+ characters)"
                        value={resetPassword}
                        onChange={(e) => setResetPassword(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />

                      <input
                        type="password"
                        placeholder="Confirm New Password"
                        value={resetPasswordConfirm}
                        onChange={(e) => setResetPasswordConfirm(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />

                      <button
                        type="button"
                        onClick={handleResetPassword}
                        className="w-full py-4 bg-gradient-to-r from-purple-500 via-blue-600 to-cyan-500 rounded-lg text-white shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-shadow"
                      >
                        Reset Password
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          resetNotice();
                          clearResetTokenFromUrl();
                          setResetToken(null);
                          setAuthSubMode('default');
                        }}
                        className="w-full py-3 rounded-lg border border-gray-700 bg-gray-800/30 text-gray-300 hover:border-gray-600 transition-colors"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  ) : authSubMode === 'forgot' ? (
                    <div className="space-y-4">
                      <input
                        type="email"
                        placeholder="Email Address"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />

                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="w-full py-4 bg-gradient-to-r from-purple-500 via-blue-600 to-cyan-500 rounded-lg text-white shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-shadow"
                      >
                        Send Reset Link
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          resetNotice();
                          setAuthSubMode('default');
                        }}
                        className="w-full py-3 rounded-lg border border-gray-700 bg-gray-800/30 text-gray-300 hover:border-gray-600 transition-colors"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <input
                        type="email"
                        placeholder="Email Address"
                        value={signinEmail}
                        onChange={(e) => setSigninEmail(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />

                      <input
                        type="password"
                        placeholder="Password"
                        value={signinPassword}
                        onChange={(e) => setSigninPassword(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                      />

                      <button
                        type="button"
                        onClick={handleSignin}
                        className="w-full py-4 bg-gradient-to-r from-purple-500 via-blue-600 to-cyan-500 rounded-lg text-white shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-shadow"
                      >
                        Sign In
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          resetNotice();
                          setForgotEmail(normalizeEmail(signinEmail));
                          setAuthSubMode('forgot');
                        }}
                        className="w-full py-3 rounded-lg border border-gray-700 bg-gray-800/30 text-gray-300 hover:border-gray-600 transition-colors"
                      >
                        Forgot Password
                      </button>

                      <p className="text-gray-500 text-sm text-center">
                        Admin login requires your admin credentials.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {session && isAdmin && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-gray-800 bg-gray-900/30 p-4">
                    <p className="text-gray-300">
                      Signed in as <span className="text-white">Admin</span> ({session.email})
                    </p>
                  </div>

                  <div className="rounded-xl border border-gray-800 bg-gray-900/30 p-4">
                    <h3 className="text-xl text-white mb-4">Quote Requests</h3>

                    {quotes.length === 0 ? (
                      <p className="text-gray-500">No quote requests yet.</p>
                    ) : (
                      <div className="space-y-4">
                        {quotes.map((q) => (
                          <div key={q.id} className="rounded-lg border border-gray-800 bg-gray-950/30 p-4">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                              <div className="space-y-1">
                                <p className="text-white">{q.name}</p>
                                <p className="text-gray-400 text-sm">{q.email}</p>
                                <p className="text-gray-400 text-sm">{q.phone}</p>
                                {q.company && <p className="text-gray-500 text-sm">{q.company}</p>}
                                <p className="text-gray-500 text-xs">Requested: {new Date(q.createdAt).toLocaleString()}</p>
                              </div>

                              <button
                                type="button"
                                onClick={async () => {
                                  resetNotice();
                                  try {
                                    await apiDeleteJson<{ ok: true }>(`/api/admin/quotes/${q.id}`);
                                    setQuotes((prev) => prev.filter((x) => x.id !== q.id));
                                    setMessage('Quote marked as sent and removed.');
                                  } catch (e) {
                                    setError(e instanceof Error ? e.message : 'Failed to update quote inbox.');
                                  }
                                }}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white"
                              >
                                Quote Sent
                              </button>
                            </div>

                            <div className="mt-4 grid md:grid-cols-2 gap-4">
                              <div className="rounded-lg border border-gray-800 bg-gray-900/20 p-3">
                                <p className="text-gray-400 text-sm mb-2">Selected Services</p>
                                <div className="flex flex-wrap gap-2">
                                  {(q.services ?? []).map((s) => (
                                    <span
                                      key={s.id}
                                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gray-700 bg-gray-800/30 text-gray-200 text-sm"
                                    >
                                      <span>{s.icon}</span>
                                      <span>{s.name}</span>
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div className="rounded-lg border border-gray-800 bg-gray-900/20 p-3">
                                <p className="text-gray-400 text-sm mb-2">Project Info</p>
                                <p className="text-gray-300 text-sm">Project Type: {q.projectType}</p>
                                <p className="text-gray-300 text-sm">Timeline: {q.timeline}</p>
                              </div>
                            </div>

                            {q.details && (
                              <div className="mt-4 rounded-lg border border-gray-800 bg-gray-900/20 p-3">
                                <p className="text-gray-400 text-sm mb-2">Details</p>
                                <p className="text-gray-300 text-sm whitespace-pre-wrap">{q.details}</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-gray-800 bg-gray-900/30 p-4">
                    <h3 className="text-xl text-white mb-4">Let's Connect Requests</h3>

                    {contactRequests.length === 0 ? (
                      <p className="text-gray-500">No messages yet.</p>
                    ) : (
                      <div className="space-y-4">
                        {contactRequests.map((r) => (
                          <div key={r.id} className="rounded-lg border border-gray-800 bg-gray-950/30 p-4">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                              <div className="space-y-1">
                                <p className="text-white">{r.name}</p>
                                <p className="text-gray-400 text-sm">{r.email}</p>
                                <p className="text-gray-500 text-xs">Received: {new Date(r.createdAt).toLocaleString()}</p>
                              </div>

                              <button
                                type="button"
                                onClick={async () => {
                                  resetNotice();
                                  try {
                                    await apiDeleteJson<{ ok: true }>(`/api/admin/contacts/${r.id}`);
                                    setContactRequests((prev) => prev.filter((x) => x.id !== r.id));
                                    setMessage('Marked as talked to customer and removed.');
                                  } catch (e) {
                                    setError(e instanceof Error ? e.message : 'Failed to update message inbox.');
                                  }
                                }}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600 text-white"
                              >
                                Talked to customer
                              </button>
                            </div>

                            {r.subject && (
                              <div className="mt-4 rounded-lg border border-gray-800 bg-gray-900/20 p-3">
                                <p className="text-gray-400 text-sm mb-2">Subject</p>
                                <p className="text-gray-300 text-sm whitespace-pre-wrap">{r.subject}</p>
                              </div>
                            )}

                            <div className="mt-4 rounded-lg border border-gray-800 bg-gray-900/20 p-3">
                              <p className="text-gray-400 text-sm mb-2">Message</p>
                              <p className="text-gray-300 text-sm whitespace-pre-wrap">{r.message}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-gray-800 bg-gray-900/30 p-4">
                    <h3 className="text-xl text-white mb-4">Customer Management</h3>

                    {accounts.length === 0 ? (
                      <p className="text-gray-500">No customer accounts yet.</p>
                    ) : (
                      <div className="space-y-4">
                        {accounts.map((acct) => (
                          <div
                            key={acct.id}
                            className="rounded-lg border border-gray-800 bg-gray-950/30 p-4"
                          >
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                              <div>
                                <p className="text-white">{acct.contactName}</p>
                                <p className="text-gray-400 text-sm">{acct.email}</p>
                                <p className="text-gray-500 text-sm">{acct.companyName}</p>
                              </div>

                              <button
                                type="button"
                                onClick={() => adminDeleteAccount(acct.id)}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-gray-700 bg-gray-800/30 text-gray-300 hover:border-red-500/60 hover:text-red-200 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                                Delete
                              </button>
                            </div>

                            <div className="grid md:grid-cols-3 gap-4 mt-4">
                              <div className="rounded-lg border border-gray-800 bg-gray-900/20 p-3">
                                <p className="text-gray-400 text-sm mb-1">Monthly Amount</p>
                                <div className="flex items-center gap-2">
                                  <span className="text-gray-400">$</span>
                                  <input
                                    type="number"
                                    min={0}
                                    step={1}
                                    value={Math.round(acct.monthlyAmountCents / 100)}
                                    onChange={(e) => {
                                      const dollars = Number(e.target.value);
                                      const cents = Number.isFinite(dollars) ? Math.max(0, Math.round(dollars * 100)) : 0;
                                      adminSetMonthlyAmount(acct.id, cents);
                                    }}
                                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
                                  />
                                </div>
                                <p className="text-gray-500 text-xs mt-1">Saved per customer</p>
                              </div>

                              <div className="md:col-span-2 rounded-lg border border-gray-800 bg-gray-900/20 p-3">
                                <p className="text-gray-400 text-sm mb-2">Balance Due</p>

                                <AdminSendBalance
                                  accountId={acct.id}
                                  currentBalanceDueCents={acct.balanceDueCents}
                                  onSend={adminSetBalanceDue}
                                />
                                <p className="text-gray-500 text-xs mt-2">
                                  Pay Now only shows when balance due is greater than $0.
                                </p>

                                <p className="text-gray-500 text-xs mt-2">
                                  Balance clears automatically after PayPal payment is captured.
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 rounded-lg border border-gray-800 bg-gray-900/20 p-3">
                              <p className="text-gray-400 text-sm mb-2">Payment History</p>

                              {(acct.payments?.length ?? 0) === 0 ? (
                                <p className="text-gray-500 text-sm">No payments yet.</p>
                              ) : (
                                <div className="space-y-2">
                                  {acct.payments.map((p) => (
                                    <div
                                      key={p.id}
                                      className="flex flex-col md:flex-row md:items-center md:justify-between gap-1 text-sm"
                                    >
                                      <span className="text-gray-300">{p.method} payment</span>
                                      <span className="text-gray-400">
                                        {formatUsd(p.amountCents)} · {new Date(p.createdAt).toLocaleString()}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {session && !isAdmin && signedInAccount && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-gray-800 bg-gray-900/30 p-4">
                    <p className="text-gray-300">
                      Welcome, <span className="text-white">{signedInAccount.contactName}</span>
                    </p>
                    <p className="text-gray-400 text-sm">Signed in as {signedInAccount.email}</p>
                  </div>

                  <div className="rounded-xl border border-gray-800 bg-gray-900/30 p-4">
                    <h3 className="text-xl text-white mb-4">Customer Dashboard</h3>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="rounded-lg border border-gray-800 bg-gray-950/30 p-4">
                        <p className="text-gray-400 text-sm mb-1">Hosting Account</p>
                        <p className="text-white">{signedInAccount.companyName}</p>
                        <p className="text-gray-400 text-sm">{signedInAccount.companyWebsite}</p>
                        <p className="text-gray-400 text-sm">{signedInAccount.companyPhone}</p>
                      </div>

                      <div className="rounded-lg border border-gray-800 bg-gray-950/30 p-4">
                        <p className="text-gray-400 text-sm mb-1">Monthly Hosting Bill</p>
                        <p className="text-2xl text-white">
                          {signedInAccount.monthlyAmountCents > 0
                            ? formatUsd(signedInAccount.monthlyAmountCents)
                            : '$0.00'}
                        </p>
                        <p className="text-gray-500 text-xs mt-2">
                          Admin sets your monthly amount.
                        </p>
                      </div>

                      <div className="rounded-lg border border-gray-800 bg-gray-950/30 p-4 md:col-span-2">
                        <p className="text-gray-400 text-sm mb-1">Payment</p>

                        {signedInAccount.balanceDueCents <= 0 && (
                          <p className="text-white">No balance due</p>
                        )}

                        {signedInAccount.balanceDueCents > 0 && (
                          <div className="space-y-3">
                            <p className="text-white">
                              Amount due:{' '}
                              <span className="text-cyan-300">
                                {formatUsd(signedInAccount.balanceDueCents)}
                              </span>
                            </p>

                            <PayPalButtons
                              containerId={`paypal-buttons-${signedInAccount.id}`}
                              amountCents={signedInAccount.balanceDueCents}
                              onPaid={(info) => recordPayPalPaymentAndClearBalance(signedInAccount.balanceDueCents, info)}
                            />
                          </div>
                        )}
                      </div>

                      <div className="rounded-lg border border-gray-800 bg-gray-950/30 p-4 md:col-span-2">
                        <p className="text-gray-400 text-sm mb-2">Payment History</p>

                        {(signedInAccount.payments?.length ?? 0) === 0 ? (
                          <p className="text-gray-500 text-sm">No payments yet.</p>
                        ) : (
                          <div className="space-y-2">
                            {signedInAccount.payments.map((p) => (
                              <div
                                key={p.id}
                                className="flex flex-col md:flex-row md:items-center md:justify-between gap-1 text-sm"
                              >
                                <span className="text-gray-300">{p.method} payment</span>
                                <span className="text-gray-400">
                                  {formatUsd(p.amountCents)} · {new Date(p.createdAt).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {session && !isAdmin && !signedInAccount && (
                <div className="rounded-xl border border-gray-800 bg-gray-900/30 p-4">
                  <p className="text-gray-300 mb-4">
                    Signed in as <span className="text-white">{session.email}</span>, but no customer account was found.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetNotice();
                      setSession(null);
                      setMode('signup');
                      setSignupEmail(normalizeEmail(session.email));
                    }}
                    className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-lg text-white"
                  >
                    Create Hosting Account
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 text-sm text-gray-500">
            <Check className="w-4 h-4 text-green-400" />
            <span>Customer + admin dashboards are stored in your browser (local demo).</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function PayPalHostedButtons(props: { hostedButtonId: string; containerId: string }) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const renderButtons = () => {
      if (cancelled) return;

      const paypal = (window as any).paypal as any;
      if (!paypal?.HostedButtons) {
        setError('PayPal SDK not available.');
        return;
      }

      const container = document.getElementById(props.containerId);
      if (!container) return;

      container.innerHTML = '';

      try {
        paypal.HostedButtons({ hostedButtonId: props.hostedButtonId }).render(`#${props.containerId}`);
      } catch {
        setError('Unable to render PayPal button.');
      }
    };

    const existing = document.querySelector(`script[src="${PAYPAL_SDK_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      if ((window as any).paypal?.HostedButtons) {
        renderButtons();
      } else {
        existing.addEventListener('load', renderButtons, { once: true });
      }

      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement('script');
    script.src = PAYPAL_SDK_SRC;
    script.async = true;
    script.onload = renderButtons;
    script.onerror = () => {
      if (!cancelled) setError('Failed to load PayPal SDK.');
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [props.containerId, props.hostedButtonId]);

  return (
    <div>
      {error && <p className="text-red-200 text-sm mb-2">{error}</p>}
      <div id={props.containerId} />
    </div>
  );
}

function PayPalButtons(props: {
  amountCents: number;
  containerId: string;
  onPaid: (info: { orderId?: string; captureId?: string }) => void;
}) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const renderButtons = () => {
      if (cancelled) return;

      const paypal = (window as any).paypal as any;
      if (!paypal?.Buttons) {
        setError('PayPal SDK not available.');
        return;
      }

      const container = document.getElementById(props.containerId);
      if (!container) return;

      container.innerHTML = '';

      const value = (Math.max(0, Math.round(props.amountCents)) / 100).toFixed(2);

      try {
        paypal
          .Buttons({
            createOrder: (_data: any, actions: any) => {
              return actions.order.create({
                purchase_units: [
                  {
                    amount: {
                      value,
                      currency_code: 'USD',
                    },
                  },
                ],
              });
            },
            onApprove: async (data: any, actions: any) => {
              try {
                const details = await actions.order.capture();
                const captureId =
                  details?.purchase_units?.[0]?.payments?.captures?.[0]?.id ??
                  details?.id;
                props.onPaid({ orderId: data?.orderID, captureId });
              } catch {
                if (!cancelled) setError('Payment was approved but could not be captured.');
              }
            },
            onError: () => {
              if (!cancelled) setError('PayPal checkout error.');
            },
          })
          .render(`#${props.containerId}`);
      } catch {
        setError('Unable to render PayPal buttons.');
      }
    };

    const existing = document.querySelector(`script[src="${PAYPAL_SDK_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      if ((window as any).paypal?.Buttons) {
        renderButtons();
      } else {
        existing.addEventListener('load', renderButtons, { once: true });
      }

      return () => {
        cancelled = true;
      };
    }

    const script = document.createElement('script');
    script.src = PAYPAL_SDK_SRC;
    script.async = true;
    script.onload = renderButtons;
    script.onerror = () => {
      if (!cancelled) setError('Failed to load PayPal SDK.');
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [props.amountCents, props.containerId, props.onPaid]);

  return (
    <div>
      {error && <p className="text-red-200 text-sm mb-2">{error}</p>}
      <div id={props.containerId} />
    </div>
  );
}

function AdminSendBalance(props: {
  accountId: string;
  currentBalanceDueCents: number;
  onSend: (accountId: string, balanceDueCents: number) => void;
}) {
  const [amountDollars, setAmountDollars] = useState(() =>
    props.currentBalanceDueCents > 0 ? Math.round(props.currentBalanceDueCents / 100) : 0
  );

  useEffect(() => {
    setAmountDollars(props.currentBalanceDueCents > 0 ? Math.round(props.currentBalanceDueCents / 100) : 0);
  }, [props.currentBalanceDueCents]);

  return (
    <div className="flex flex-col md:flex-row gap-3">
      <div className="flex-1 flex items-center gap-2">
        <span className="text-gray-400">$</span>
        <input
          type="number"
          min={0}
          step={1}
          value={amountDollars}
          onChange={(e) => setAmountDollars(Number(e.target.value))}
          className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
        />
      </div>

      <button
        type="button"
        onClick={() => {
          const cents = Number.isFinite(amountDollars) ? Math.max(0, Math.round(amountDollars * 100)) : 0;
          props.onSend(props.accountId, cents);
        }}
        className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-600 text-white"
      >
        Send Balance
      </button>
    </div>
  );
}
