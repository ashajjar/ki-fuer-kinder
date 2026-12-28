import { getToken } from '../auth/session';
import { ChatMessage } from './types';

const API_BASE = process.env.REACT_APP_API_URL ?? '';

interface OllamaStreamChunk {
  message?: { role: string; content?: string };
  done?: boolean;
  error?: string;
}

const toRequestMessages = (history: ChatMessage[]): ChatMessage[] =>
  history.filter((m) => m.content || m.role === 'user');

const parseNdjsonStream = async (
  response: Response,
  onChunk: (text: string) => void,
  signal?: AbortSignal
): Promise<void> => {
  if (!response.body) throw new Error('Ollama response has no body.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      if (signal?.aborted) return;
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newlineIdx = buffer.indexOf('\n');
      while (newlineIdx !== -1) {
        const line = buffer.slice(0, newlineIdx).trim();
        buffer = buffer.slice(newlineIdx + 1);
        if (line) handleLine(line, onChunk);
        newlineIdx = buffer.indexOf('\n');
      }
    }
    const tail = buffer.trim();
    if (tail) handleLine(tail, onChunk);
  } finally {
    reader.releaseLock();
  }
};

const handleLine = (line: string, onChunk: (text: string) => void): void => {
  let parsed: OllamaStreamChunk;
  try {
    parsed = JSON.parse(line);
  } catch {
    return;
  }
  if (parsed.error) throw new Error(parsed.error);
  const content = parsed.message?.content;
  if (content) onChunk(content);
};

export const streamOllamaResponse = async (
  history: ChatMessage[],
  onChunk: (chunk: string) => void,
  signal?: AbortSignal
): Promise<void> => {
  const token = getToken();
  if (!token) {
    throw new Error('Nicht angemeldet.');
  }

  const response = await fetch(`${API_BASE}/api/ollama/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    signal,
    body: JSON.stringify({
      messages: toRequestMessages(history),
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Ollama request failed (${response.status}): ${detail || response.statusText}`
    );
  }

  await parseNdjsonStream(response, onChunk, signal);
};
