import { ChatMessage, Conversation, MessageRole } from './types';

export const generateId = (): string => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const createMessage = (
  role: MessageRole,
  content: string
): ChatMessage => ({
  id: generateId(),
  role,
  content,
  createdAt: Date.now(),
});

export const createConversation = (title = 'Neuer Chat'): Conversation => {
  const now = Date.now();
  return {
    id: generateId(),
    title,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
};

export const deriveTitle = (text: string, maxLength = 40): string => {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= maxLength) return cleaned || 'Neuer Chat';
  return `${cleaned.slice(0, maxLength).trimEnd()}…`;
};
