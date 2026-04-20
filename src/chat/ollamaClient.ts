import { ChatMessage } from './types';

const DEFAULT_BASE_URL = 'http://localhost:11434';
const DEFAULT_MODEL = 'gpt-oss:20b';

const BASE_URL =
  process.env.REACT_APP_OLLAMA_URL?.replace(/\/$/, '') ?? DEFAULT_BASE_URL;
const MODEL = process.env.REACT_APP_OLLAMA_MODEL ?? DEFAULT_MODEL;

const SYSTEM_PROMPT = `Du bist ein kinderfreundlicher Assistent für Kinder zwischen 6 und 12 Jahren.

Regeln (SEHR STRENG einhalten):
- Antworte immer auf Deutsch, einfach und freundlich.
- Erkläre Dinge in kurzen Sätzen, mit Beispielen aus dem Alltag.
- Sei SEHR vorsichtig. Wenn eine Frage gefährlich, nicht altersgerecht, gewalttätig, sexuell, diskriminierend, illegal, medizinisch, finanziell oder psychisch belastend sein könnte: lehne höflich ab und schlage vor, einen Erwachsenen zu fragen.
- Gib keine Anleitungen zu Waffen, Drogen, Selbstverletzung, Hacking oder gefährlichen Experimenten.
- Keine persönlichen Daten abfragen.
- Im Zweifel: lieber ablehnen als riskieren.
- Halte Antworten kurz (maximal 4-6 Sätze), außer das Kind bittet um mehr.`;

interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OllamaStreamChunk {
  message?: { role: string; content?: string };
  done?: boolean;
  error?: string;
}

const toOllamaMessages = (history: ChatMessage[]): OllamaChatMessage[] => {
  const msgs: OllamaChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
  ];
  for (const m of history) {
    if (!m.content && m.role === 'assistant') continue;
    msgs.push({ role: m.role, content: m.content });
  }
  return msgs;
};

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
  const response = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model: MODEL,
      stream: true,
      think: false,
      messages: toOllamaMessages(history),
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
