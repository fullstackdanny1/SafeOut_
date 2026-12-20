// Evidence media types we accept, and a magic-byte check so the stored bytes really
// are the declared type (a client cannot upload HTML or script labelled as an image).

export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_MIME = {
  photo: ['image/jpeg', 'image/png', 'image/webp'],
  audio: ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg'],
};

const ALL_ALLOWED = [...ALLOWED_MIME.photo, ...ALLOWED_MIME.audio];

export const baseMime = (contentType) => String(contentType || '').split(';')[0].trim().toLowerCase();

export const isAllowedMime = (mime) => ALL_ALLOWED.includes(mime);

const startsWith = (buf, bytes, offset = 0) =>
  buf.length >= offset + bytes.length && bytes.every((b, i) => buf[offset + i] === b);
const ascii = (s) => [...s].map((c) => c.charCodeAt(0));

export function matchesSignature(mime, buf) {
  switch (mime) {
    case 'image/jpeg': return startsWith(buf, [0xff, 0xd8, 0xff]);
    case 'image/png': return startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/webp': return startsWith(buf, ascii('RIFF')) && startsWith(buf, ascii('WEBP'), 8);
    case 'audio/webm': return startsWith(buf, [0x1a, 0x45, 0xdf, 0xa3]);
    case 'audio/ogg': return startsWith(buf, ascii('OggS'));
    case 'audio/mp4': return startsWith(buf, ascii('ftyp'), 4);
    case 'audio/mpeg': return startsWith(buf, ascii('ID3')) || (buf.length > 1 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
    default: return false;
  }
}

// Rows created before binary uploads stored a data: URL in storage_url. Decode it only
// when it declares an allowed media type and the bytes match that type.
export function decodeLegacyDataUrl(value) {
  const m = /^data:([a-z]+\/[a-z0-9.+-]+)(?:;[^,]*)?;base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(value || ''));
  if (!m) return null;
  const mime = baseMime(m[1]);
  if (!isAllowedMime(mime)) return null;
  const content = Buffer.from(m[2], 'base64');
  return matchesSignature(mime, content) ? { mime, content } : null;
}
