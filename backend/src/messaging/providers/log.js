// Development/test provider: records messages in memory and logs a masked line instead of
// sending anything. Never available in production (see messaging/index.js).
import { maskPhone } from '../phone.js';

export const outbox = [];
const MAX_OUTBOX = 100;

function record(message) {
  outbox.push({ ...message, at: new Date().toISOString() });
  if (outbox.length > MAX_OUTBOX) outbox.shift();
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[messaging:log] ${message.channel} to ${maskPhone(message.to)} (${message.lang || 'n/a'})`);
  }
  return { ok: true, providerMessageId: `log-${outbox.length}` };
}

export function createLogProvider() {
  return {
    name: 'log',
    channels: ['sms', 'whatsapp'],
    sendSms: async ({ to, text }) => record({ channel: 'sms', to, text }),
    sendWhatsApp: async ({ to, lang, name, link }) => record({ channel: 'whatsapp', to, lang, name, link }),
  };
}
