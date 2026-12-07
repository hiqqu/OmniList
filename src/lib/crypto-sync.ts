/**
 * Client-side optional end-to-end encryption for Cloud Sync payloads via Web Crypto (AES-GCM + PBKDF2).
 * Keeps sensitive libraries & gaming tokens encrypted before leaving the browser.
 */

export interface EncryptedSyncEnvelope {
  encrypted: true;
  v: 1;
  salt: string;
  iv: string;
  ciphertext: string;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function isEncryptedEnvelope(data: unknown): data is EncryptedSyncEnvelope {
  return Boolean(
    data &&
      typeof data === 'object' &&
      (data as any).encrypted === true &&
      typeof (data as any).salt === 'string' &&
      typeof (data as any).iv === 'string' &&
      typeof (data as any).ciphertext === 'string'
  );
}

export async function encryptSyncPayload(data: unknown, passphrase: string): Promise<EncryptedSyncEnvelope> {
  if (typeof window === 'undefined' || !crypto?.subtle) {
    throw new Error('Web Crypto API steht in diesem Browser-Kontext nicht zur Verfügung.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(data));
  const encryptedBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    encoded
  );
  return {
    encrypted: true,
    v: 1,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encryptedBuf)),
  };
}

export interface CloudServiceIntegrations {
  steam?: { steamInput: string };
  psn?: { npsso: string };
  gog?: { username: string; token: string };
}

function buildCredentialSecret(syncCode: string, passphrase?: string): string {
  const cleanCode = (syncCode || '').trim().toUpperCase();
  const trimmedPass = (passphrase || '').trim();
  return trimmedPass ? `omnilist-cred-v1::${cleanCode}::${trimmedPass}` : `omnilist-cred-v1::${cleanCode}`;
}

export async function encryptServiceCredentials(
  integrations: CloudServiceIntegrations,
  syncCode: string,
  passphrase?: string
): Promise<EncryptedSyncEnvelope> {
  return encryptSyncPayload(integrations, buildCredentialSecret(syncCode, passphrase));
}

export async function decryptServiceCredentials(
  raw: unknown,
  syncCode: string,
  passphrase?: string
): Promise<CloudServiceIntegrations | null> {
  if (!raw || typeof raw !== 'object') return null;

  if (isEncryptedEnvelope(raw)) {
    const trimmedPass = (passphrase || '').trim();
    if (trimmedPass) {
      try {
        return await decryptSyncPayload<CloudServiceIntegrations>(raw, buildCredentialSecret(syncCode, trimmedPass));
      } catch {
        // Fallback to syncCode-only derivation if credentials were encrypted without passphrase
      }
    }
    try {
      return await decryptSyncPayload<CloudServiceIntegrations>(raw, buildCredentialSecret(syncCode));
    } catch {
      return null;
    }
  }

  // Legacy plaintext integrations object fallback
  return raw as CloudServiceIntegrations;
}

export async function decryptSyncPayload<T = any>(envelope: EncryptedSyncEnvelope, passphrase: string): Promise<T> {
  if (typeof window === 'undefined' || !crypto?.subtle) {
    throw new Error('Web Crypto API steht in diesem Browser-Kontext nicht zur Verfügung.');
  }
  const salt = fromBase64(envelope.salt);
  const iv = fromBase64(envelope.iv);
  const ciphertext = fromBase64(envelope.ciphertext);
  const key = await deriveAesKey(passphrase, salt);
  try {
    const decryptedBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      key,
      ciphertext.buffer as ArrayBuffer
    );
    const json = new TextDecoder().decode(decryptedBuf);
    return JSON.parse(json) as T;
  } catch {
    throw new Error('Entschlüsselung fehlgeschlagen. Bitte überprüfe das Sync-Passwort.');
  }
}
