// e-mails go out through the Brevo API (https), because Render's free plan blocks the normal mail ports (smtp).
// BREVO_API_KEY and MAIL_FROM come from .env, MAIL_FROM is the address we verified at Brevo
const API = 'https://api.brevo.com/v3/smtp/email'

// MAIL=print is for our own computer: no account needed, the mail is written to the terminal
function ready() {
  return process.env.MAIL === 'print' || Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM)
}

// text is the same mail without html, for mail programs that do not show html
async function send({ to, subject, html, text }) {
  if (process.env.MAIL === 'print') return console.log('--- mail to ' + to + ' ---\n' + text)
  const response = await fetch(API, {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'Pinstory', email: process.env.MAIL_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('mail service answered ' + response.status)
}

// the "Şifremi unuttum" mail, in the colours of the site
function resetMail(name, link, minutes) {
  const text =
    `Merhaba ${name},\n\n` +
    `Pinstory şifreni yenilemek için bu linki aç:\n${link}\n\n` +
    `Link ${minutes} dakika geçerli ve yalnızca bir kez kullanılabilir.\n` +
    'Bunu sen istemediysen bu e-postayı silebilirsin, şifren değişmez.'
  const html = `<div style="background:#F1EAD6;padding:32px 16px;font-family:Georgia,serif;color:#20323A">
  <div style="max-width:440px;margin:0 auto;background:#FFFCF3;border-radius:6px;padding:28px">
    <p style="margin:0 0 20px;font-size:24px;color:#1F5259">Pinstory</p>
    <p style="margin:0 0 12px;font-size:16px">Merhaba ${escapeHtml(name)},</p>
    <p style="margin:0 0 24px;font-size:16px;line-height:1.5">Şifreni unutmuşsun, olur böyle şeyler. Anıların yerinde duruyor. Aşağıdaki düğmeyle yeni bir şifre belirleyebilirsin.</p>
    <p style="margin:0 0 24px"><a href="${link}" style="display:inline-block;background:#C2352B;color:#FFFCF3;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold;padding:12px 22px;border-radius:6px">Yeni şifre belirle</a></p>
    <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#54646A">Bu link ${minutes} dakika geçerli ve yalnızca bir kez kullanılabilir.</p>
    <p style="margin:0;font-size:14px;line-height:1.5;color:#54646A">Bunu sen istemediysen bu e-postayı silebilirsin, şifren değişmez.</p>
  </div>
</div>`
  return { subject: 'Pinstory şifreni yenile', html, text }
}

// a name can have < or & in it
function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
}

module.exports = { ready, send, resetMail }
