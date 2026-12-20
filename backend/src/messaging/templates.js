// Alert texts are fixed here on the server. The client can only choose the language and an
// optional short sender name, never the message itself, so the endpoint cannot be used to
// send arbitrary text (spam, phishing) through SafeOut's numbers.

export const LANGUAGES = ['ro', 'en', 'de'];

const NEUTRAL_NAME = { ro: 'Cineva', en: 'Someone', de: 'Jemand' };

const SMS = {
  ro: (name, link) => `SafeOut: ${name} are nevoie de ajutor. Urmărește locația live: ${link} Sună-l/o acum dacă poți.`,
  en: (name, link) => `SafeOut: ${name} needs help. Follow their live location: ${link} Call them now if you can.`,
  de: (name, link) => `SafeOut: ${name} braucht Hilfe. Live-Standort verfolgen: ${link} Ruf jetzt an, wenn du kannst.`,
};

export const MAX_NAME_LENGTH = 30;

// Keeps letters (any alphabet), spaces, apostrophes and hyphens; drops everything else
// (digits, dots so nothing reads as a domain, URLs, emoji, markup). Falls back to a neutral word when nothing usable is left.
export function senderName(raw, lang) {
  const cleaned = String(raw ?? '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{M} '-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LENGTH)
    .trim();
  return /\p{L}/u.test(cleaned) ? cleaned : NEUTRAL_NAME[lang];
}

export function smsText(lang, name, link) {
  return SMS[lang](name, link);
}
