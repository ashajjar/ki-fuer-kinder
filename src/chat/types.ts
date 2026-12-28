export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  /** Data URL of a kid-friendly illustration generated for this reply. */
  imageUrl?: string;
  /** True while an illustration is being generated for this reply. */
  imagePending?: boolean;
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}
