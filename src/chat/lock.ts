const STORAGE_KEY_PREFIX = 'ki-fuer-kinder:lock:v1:';
const PIN_REGEX = /^\d{4}$/;
const SALT_BYTES = 16;

interface StoredLock {
  version: 1;
  salt: string;
  hash: string;
}

const isBrowser = (): boolean =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const hasSubtleCrypto = (): boolean =>
  typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined';

const storageKey = (userId: string): string => `${STORAGE_KEY_PREFIX}${userId}`;

export const isValidPin = (pin: string): boolean => PIN_REGEX.test(pin);

const toHex = (buffer: ArrayBuffer): string =>
  Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const randomSalt = (): string => {
  const bytes = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(bytes);
  return toHex(bytes.buffer);
};

const hashPin = async (pin: string, salt: string): Promise<string> => {
  if (!hasSubtleCrypto()) {
    throw new Error('Sicheres Speichern der PIN ist in diesem Browser nicht möglich.');
  }
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(digest);
};

const loadStoredLock = (userId: string): StoredLock | null => {
  if (!isBrowser() || !userId) return null;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredLock;
    if (
      !parsed ||
      parsed.version !== 1 ||
      typeof parsed.salt !== 'string' ||
      typeof parsed.hash !== 'string'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const hasStoredPin = (userId: string): boolean =>
  loadStoredLock(userId) !== null;

export const savePin = async (userId: string, pin: string): Promise<void> => {
  if (!userId) {
    throw new Error('Benutzer fehlt.');
  }
  if (!isValidPin(pin)) {
    throw new Error('PIN muss aus genau 4 Ziffern bestehen.');
  }
  if (!isBrowser()) return;
  const salt = randomSalt();
  const hash = await hashPin(pin, salt);
  const payload: StoredLock = { version: 1, salt, hash };
  window.localStorage.setItem(storageKey(userId), JSON.stringify(payload));
};

export const verifyPin = async (userId: string, pin: string): Promise<boolean> => {
  if (!isValidPin(pin)) return false;
  const stored = loadStoredLock(userId);
  if (!stored) return false;
  const hash = await hashPin(pin, stored.salt);
  return hash === stored.hash;
};

export const changePin = async (
  userId: string,
  currentPin: string,
  newPin: string
): Promise<void> => {
  if (!isValidPin(newPin)) {
    throw new Error('Neue PIN muss aus genau 4 Ziffern bestehen.');
  }
  const ok = await verifyPin(userId, currentPin);
  if (!ok) {
    throw new Error('Aktuelle PIN ist falsch.');
  }
  await savePin(userId, newPin);
};

export const clearPin = (userId: string): void => {
  if (!isBrowser() || !userId) return;
  window.localStorage.removeItem(storageKey(userId));
};
