export async function sendEmail(input: { to: string; subject: string; text: string }) {
  const host = process.env.SMTP_HOST;
  if (!host) return { status: 'SKIPPED' as const, error: 'EMAIL_NOT_CONFIGURED' };
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  const from = process.env.SMTP_FROM || user || 'noreply@academy-mudrik.om';
  try {
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass } : undefined,
    });
    await transporter.sendMail({ from, to: input.to, subject: input.subject, text: input.text });
    return { status: 'SENT' as const };
  } catch (error) {
    return { status: 'FAILED' as const, error: error instanceof Error ? error.message : 'EMAIL_FAILED' };
  }
}
