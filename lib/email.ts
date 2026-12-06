// lib/email.ts — envio de emails.
// 1) SMTP (ex.: Gmail com palavra-passe de app) se SMTP_USER e SMTP_PASS estiverem definidos;
// 2) senão Resend (precisa de domínio verificado);
// 3) sem nenhum dos dois não envia e devolve false (a app mostra o link para copiar).
export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

type Mail = { to: string; subject: string; html: string; replyTo?: string }

async function sendSmtp(opts: Mail, user: string, pass: string) {
  const nodemailer = await import('nodemailer')
  const port = Number(process.env.SMTP_PORT || 465)
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user, pass },
  })
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `EventsDock <${user}>`,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    replyTo: opts.replyTo,
  })
  return true
}

export async function sendEmail(opts: Mail) {
  try {
    const user = process.env.SMTP_USER
    const pass = process.env.SMTP_PASS
    if (user && pass) return await sendSmtp(opts, user, pass)

    const key = process.env.RESEND_API_KEY
    if (!key) return false
    const { Resend } = await import('resend')
    const { error } = await new Resend(key).emails.send({
      from: process.env.RESEND_FROM || 'EventsDock <onboarding@resend.dev>',
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      replyTo: opts.replyTo,
    })
    return !error
  } catch (e) {
    console.error('sendEmail falhou:', (e as Error).message)
    return false
  }
}
