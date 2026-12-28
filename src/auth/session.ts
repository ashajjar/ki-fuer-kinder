const TOKEN_KEY = 'ki-fuer-kinder:auth-token';

export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

const isBrowser = (): boolean =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

export const getToken = (): string | null => {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(TOKEN_KEY);
};

export const saveSession = (session: AuthSession): void => {
  if (!isBrowser()) return;
  window.localStorage.setItem(TOKEN_KEY, session.token);
};

export const clearSession = (): void => {
  if (!isBrowser()) return;
  window.localStorage.removeItem(TOKEN_KEY);
};
