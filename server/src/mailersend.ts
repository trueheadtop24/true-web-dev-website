type SendEmailArgs = {
  apiKey: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  subject: string;
  text: string;
  html?: string;
  logoUrl?: string;
};

function withBranding(html: string, logoUrl?: string) {
  const cleanedLogoUrl = logoUrl?.trim();
  if (!cleanedLogoUrl) return html;

  const header = `
    <div style="padding:16px 0;">
      <img src="${cleanedLogoUrl}" alt="True Web Dev" style="height:56px; width:auto; display:block;" />
    </div>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 16px 0;" />
  `;

  return `<!doctype html><html><body style="font-family:Arial, sans-serif;">${header}${html}</body></html>`;
}

export async function sendMailersendEmail(args: SendEmailArgs): Promise<void> {
  const apiKey = args.apiKey.trim();
  const fromEmail = args.fromEmail.trim();
  const fromName = args.fromName.trim();
  const toEmail = args.toEmail.trim();
  const html = args.html ? withBranding(args.html, args.logoUrl) : undefined;

  const res = await fetch('https://api.mailersend.com/v1/email', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      from: { email: fromEmail, name: fromName },
      to: [{ email: toEmail }],
      subject: args.subject,
      text: args.text,
      ...(html ? { html } : {}),
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`MailerSend error (${res.status}): ${body.slice(0, 500)}`);
  }
}
