/**
 * Cryptographic helpers that work in both browser (WebCrypto) and Node.js (Vitest).
 */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(digest));
  }
  throw new Error('WebCrypto subtle.digest is unavailable.');
}

export function generateSecureToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('Secure random number generator is unavailable.');
  }
  return bytesToHex(bytes);
}

export async function computeBriefContentHash(payload: {
  title: string;
  sections: unknown;
  checklist: unknown;
}): Promise<string> {
  const canonical = JSON.stringify({
    title: payload.title,
    sections: payload.sections,
    checklist: payload.checklist,
  });
  return sha256Hex(canonical);
}
