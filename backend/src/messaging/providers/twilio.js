// Twilio Programmable Messaging adapter (SMS + WhatsApp), using the REST API directly.
// Docs: https://www.twilio.com/docs/messaging/api/message-resource

const API_BASE = 'https://api.twilio.com/2010-04-01';
const TIMEOUT_MS = 10_000;

export function createTwilioProvider(env, fetchImpl = globalThis.fetch) {
  const accountSid = env.TWILIO_ACCOUNT_SID;
  const authToken = env.TWILIO_AUTH_TOKEN;
  if (!accountSid || !authToken) return null;

  const smsSender = env.TWILIO_MESSAGING_SERVICE_SID
    ? { MessagingServiceSid: env.TWILIO_MESSAGING_SERVICE_SID }
    : env.TWILIO_SMS_FROM ? { From: env.TWILIO_SMS_FROM } : null;

  const whatsappFrom = env.TWILIO_WHATSAPP_FROM;
  const templates = {
    ro: env.TWILIO_WHATSAPP_CONTENT_SID_RO,
    en: env.TWILIO_WHATSAPP_CONTENT_SID_EN,
    de: env.TWILIO_WHATSAPP_CONTENT_SID_DE,
  };
  const whatsappEnabled = Boolean(whatsappFrom && templates.en);

  const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64');

  async function send(form) {
    let res;
    try {
      res = await fetchImpl(`${API_BASE}/Accounts/${encodeURIComponent(accountSid)}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: authHeader, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(form).toString(),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      return { ok: false, errorCode: err && err.name === 'TimeoutError' ? 'timeout' : 'network_error' };
    }
    let data = null;
    try { data = await res.json(); } catch { /* non-JSON error page */ }
    if (!res.ok) {
      return { ok: false, errorCode: data && data.code ? String(data.code) : `http_${res.status}` };
    }
    return { ok: true, providerMessageId: data && data.sid ? String(data.sid) : null };
  }

  const channels = [];
  if (smsSender) channels.push('sms');
  if (whatsappEnabled) channels.push('whatsapp');

  return {
    name: 'twilio',
    channels,
    sendSms: ({ to, text }) => send({ To: to, Body: text, ...smsSender }),
    // WhatsApp only allows businesses to start a conversation with a pre-approved template.
    // Variables: {{1}} sender name, {{2}} live-location link.
    sendWhatsApp: ({ to, lang, name, link }) => send({
      To: `whatsapp:${to}`,
      From: whatsappFrom,
      ContentSid: templates[lang] || templates.en,
      ContentVariables: JSON.stringify({ 1: name, 2: link }),
    }),
  };
}
