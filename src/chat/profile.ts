export type Avatar =
  | { type: 'emoji'; value: string }
  | { type: 'image'; dataUrl: string };

export interface Profile {
  avatar: Avatar;
  name: string;
}

const STORAGE_KEY = 'ki-fuer-kinder:profile:v1';

export const EMOJI_AVATARS: readonly string[] = [
  '🧒', '👧', '👦', '🦁', '🐻', '🐼', '🦄', '🐸', '🐙', '🚀', '🌟', '🦖',
];

export const DEFAULT_AVATAR: Avatar = { type: 'emoji', value: '🧒' };
export const DEFAULT_NAME = 'Kleiner Entdecker';
export const MAX_NAME_LENGTH = 30;

interface StoredShape {
  version: 1;
  avatar: unknown;
  name: unknown;
}

const isBrowser = (): boolean =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const isAvatar = (value: unknown): value is Avatar => {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  if (a.type === 'emoji') return typeof a.value === 'string' && a.value.length > 0;
  if (a.type === 'image') return typeof a.dataUrl === 'string' && a.dataUrl.startsWith('data:image/');
  return false;
};

export const sanitizeName = (raw: string): string => {
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (!trimmed) return DEFAULT_NAME;
  return trimmed.slice(0, MAX_NAME_LENGTH);
};

export const loadProfile = (): Profile => {
  if (!isBrowser()) return { avatar: DEFAULT_AVATAR, name: DEFAULT_NAME };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { avatar: DEFAULT_AVATAR, name: DEFAULT_NAME };
    const parsed = JSON.parse(raw) as StoredShape;
    if (!parsed || parsed.version !== 1) {
      return { avatar: DEFAULT_AVATAR, name: DEFAULT_NAME };
    }
    const avatar = isAvatar(parsed.avatar) ? parsed.avatar : DEFAULT_AVATAR;
    const name =
      typeof parsed.name === 'string' ? sanitizeName(parsed.name) : DEFAULT_NAME;
    return { avatar, name };
  } catch {
    return { avatar: DEFAULT_AVATAR, name: DEFAULT_NAME };
  }
};

export const saveProfile = (profile: Profile): void => {
  if (!isBrowser()) return;
  try {
    const payload: StoredShape = {
      version: 1,
      avatar: profile.avatar,
      name: profile.name,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // storage may be full or disabled; persistence is best-effort
  }
};
