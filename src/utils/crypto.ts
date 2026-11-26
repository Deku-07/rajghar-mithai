/**
 * Browser-side cryptographic helpers using the native Web Crypto API.
 * Uses an ephemeral non-extractable AES-GCM 256-bit CryptoKey kept only in memory
 * for the current tab session so customer PII cached in sessionStorage is never
 * readable as plaintext and no static secret key exists in client JS.
 */

let sessionAesKey: CryptoKey | null = null;

async function getSessionKey(): Promise<CryptoKey> {
  if (sessionAesKey) return sessionAesKey;
  sessionAesKey = await window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  return sessionAesKey;
}

export function generateOrderReference(): string {
  const bytes = new Uint8Array(4);
  window.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `RG-${hex}`;
}

export async function saveEncryptedReceipt(
  storageKey: string,
  payload: unknown
): Promise<void> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return;
  try {
    const key = await getSessionKey();
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(payload));
    const cipherBuffer = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoded
    );

    const envelope = {
      v: 1,
      iv: Array.from(iv),
      data: Array.from(new Uint8Array(cipherBuffer)),
    };
    window.sessionStorage.setItem(storageKey, JSON.stringify(envelope));
  } catch {
    // Non-fatal if browser blocks storage in private mode
  }
}
