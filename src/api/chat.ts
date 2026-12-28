import { Conversation } from '../chat/types';
import { apiRequest } from './client';

export interface PersistedChatState {
  conversations: Conversation[];
  activeId: string | null;
}

export async function loadRemoteChat(): Promise<PersistedChatState | null> {
  const result = await apiRequest<PersistedChatState>('/api/chat');
  if (!Array.isArray(result.conversations) || result.conversations.length === 0) {
    return null;
  }
  return result;
}

export async function saveRemoteChat(state: PersistedChatState): Promise<void> {
  await apiRequest('/api/chat', {
    method: 'PUT',
    body: JSON.stringify(state),
  });
}
