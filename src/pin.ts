import * as Crypto from 'expo-crypto';

/**
 * A PIN keeps other students on a shared phone out of someone's scores.
 * It is stored as "salt:hash" and never leaves the device.
 */
export async function hashPin(pin: string): Promise<string> {
  const salt = Crypto.randomUUID();
  const hash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
  return `${salt}:${hash}`;
}

export async function checkPin(pin: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const attempt = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
  return attempt === hash;
}

export const isValidPin = (pin: string) => /^\d{4}$/.test(pin);
