export const JITSI_DOMAIN = (
  (import.meta.env.VITE_JITSI_DOMAIN as string | undefined) ||
  'https://meet.ffmuc.net'
).replace(/\/+$/, '');

function createShortHash(length = 8): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

/**
 * Generates a unique, hard-to-guess room URL on an open no-login Jitsi instance
 * so participants never hit a moderator login prompt and strangers cannot guess active rooms.
 */
export function generateMeetingUrl(sessionId?: string): string {
  const cleanPrefix = (sessionId || createShortHash(6))
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10);
  const shortHash = createShortHash(8);
  return `${JITSI_DOMAIN}/skillshare-${cleanPrefix}-${shortHash}`;
}
