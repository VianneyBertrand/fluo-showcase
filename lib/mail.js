// The login-link e-mail and its mailers. No node-only imports: runs in a Cloudflare Worker and in Node.

const escapeHtml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Fixed here, not via t(): the server does not import the interface.
const MAILS = {
  en: {
    subject: 'Your Fluo sign-in link',
    intro: 'Here is your link to sign in to Fluo:',
    note: "It works once, for 15 minutes. If you didn't ask for it, you can ignore this email.",
  },
  fr: {
    subject: 'Ton lien de connexion à Fluo',
    intro: 'Voici ton lien pour te connecter à Fluo :',
    note: "Il marche une fois, pendant 15 minutes. Si tu n'as rien demandé, ignore ce mail.",
  },
};

export function loginMail({ lang, url }) {
  const m = MAILS[lang] || MAILS.en;
  const safe = escapeHtml(url);
  return {
    subject: m.subject,
    text: `${m.intro} ${url}\n\n${m.note}`,
    html: `<p>${escapeHtml(m.intro)}</p><p><a href="${safe}">${safe}</a></p><p>${escapeHtml(m.note)}</p>`,
  };
}

// Sends through Resend's HTTP API. `fetch` is injected. Never logs the key.
export function resendMailer({ apiKey, from, fetch }) {
  return {
    async send({ to, subject, text, html }) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from, to, subject, text, html }),
        });
        return res.ok ? { ok: true } : { ok: false, status: res.status };
      } catch (error) {
        // The message of a failed fetch never holds the key (it is only in the header).
        return { ok: false, error: String(error?.message ?? error) };
      }
    },
  };
}

// Local dev: prints the recipient and the text (which holds the link); sends nothing.
export function consoleMailer(log = console.log) {
  return {
    async send({ to, text }) {
      log(`[mail] to: ${to}\n${text}`);
      return { ok: true };
    },
  };
}
