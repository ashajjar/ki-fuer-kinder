import { ChatMessage, Conversation, MessageRole } from './types';

const STORAGE_KEY = 'ki-fuer-kinder:chat:v1';

interface PersistedState {
  conversations: Conversation[];
  activeId: string | null;
}

interface StoredShape {
  version: 1;
  conversations: unknown;
  activeId: unknown;
}

const isBrowser = (): boolean =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const isMessageRole = (value: unknown): value is MessageRole =>
  value === 'user' || value === 'assistant';

const isChatMessage = (value: unknown): value is ChatMessage => {
  if (!value || typeof value !== 'object') return false;
  const m = value as Record<string, unknown>;
  return (
    typeof m.id === 'string' &&
    isMessageRole(m.role) &&
    typeof m.content === 'string' &&
    typeof m.createdAt === 'number'
  );
};

const isConversation = (value: unknown): value is Conversation => {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    typeof c.title === 'string' &&
    Array.isArray(c.messages) &&
    c.messages.every(isChatMessage) &&
    typeof c.createdAt === 'number' &&
    typeof c.updatedAt === 'number'
  );
};

export const loadPersistedChat = (): PersistedState | null => {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredShape;
    if (!parsed || parsed.version !== 1) return null;
    if (!Array.isArray(parsed.conversations)) return null;
    const conversations = parsed.conversations.filter(isConversation);
    if (conversations.length === 0) return null;
    const activeId =
      typeof parsed.activeId === 'string' &&
      conversations.some((c) => c.id === parsed.activeId)
        ? parsed.activeId
        : conversations[0].id;
    return { conversations, activeId };
  } catch {
    return null;
  }
};

export const savePersistedChat = (state: PersistedState): void => {
  if (!isBrowser()) return;
  try {
    const payload: StoredShape = {
      version: 1,
      conversations: state.conversations,
      activeId: state.activeId,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // storage may be full or disabled; persistence is best-effort
  }
};

export const clearPersistedChat = (): void => {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
};
