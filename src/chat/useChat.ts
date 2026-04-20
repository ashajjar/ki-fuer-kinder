import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatMessage, Conversation } from './types';
import {
  createConversation,
  createMessage,
  deriveTitle,
} from './utils';
import { streamOllamaResponse } from './ollamaClient';
import { loadPersistedChat, savePersistedChat } from './storage';

interface UseChatResult {
  conversations: Conversation[];
  activeConversation: Conversation | undefined;
  activeId: string | null;
  isStreaming: boolean;
  selectConversation: (id: string) => void;
  newConversation: () => void;
  deleteConversation: (id: string) => void;
  sendMessage: (content: string) => Promise<void>;
  stopStreaming: () => void;
}

export const useChat = (): UseChatResult => {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const persisted = loadPersistedChat();
    return persisted?.conversations ?? [createConversation()];
  });
  const [activeId, setActiveId] = useState<string | null>(
    () => loadPersistedChat()?.activeId ?? null
  );
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const resolvedActiveId = activeId ?? conversations[0]?.id ?? null;

  useEffect(() => {
    savePersistedChat({ conversations, activeId: resolvedActiveId });
  }, [conversations, resolvedActiveId]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === resolvedActiveId),
    [conversations, resolvedActiveId]
  );

  const updateConversation = useCallback(
    (id: string, updater: (c: Conversation) => Conversation) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? updater(c) : c))
      );
    },
    []
  );

  const appendToLastAssistant = useCallback(
    (id: string, chunk: string) => {
      updateConversation(id, (c) => {
        const messages = [...c.messages];
        const last = messages[messages.length - 1];
        if (!last || last.role !== 'assistant') return c;
        messages[messages.length - 1] = {
          ...last,
          content: last.content + chunk,
        };
        return { ...c, messages, updatedAt: Date.now() };
      });
    },
    [updateConversation]
  );

  const removeTrailingEmptyAssistant = useCallback(
    (id: string) => {
      updateConversation(id, (c) => {
        const last = c.messages[c.messages.length - 1];
        if (!last || last.role !== 'assistant' || last.content.length > 0) {
          return c;
        }
        return {
          ...c,
          messages: c.messages.slice(0, -1),
          updatedAt: Date.now(),
        };
      });
    },
    [updateConversation]
  );

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const newConversation = useCallback(() => {
    const fresh = createConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (next.length === 0) {
          const fresh = createConversation();
          setActiveId(fresh.id);
          return [fresh];
        }
        if (id === resolvedActiveId) {
          setActiveId(next[0].id);
        }
        return next;
      });
    },
    [resolvedActiveId]
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      const targetId = resolvedActiveId;
      if (!trimmed || isStreaming || !targetId) return;

      const userMessage = createMessage('user', trimmed);
      const assistantMessage = createMessage('assistant', '');
      let historyForRequest: ChatMessage[] = [];

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== targetId) return c;
          const isFirst = c.messages.length === 0;
          historyForRequest = [...c.messages, userMessage];
          return {
            ...c,
            title: isFirst ? deriveTitle(trimmed) : c.title,
            messages: [...c.messages, userMessage, assistantMessage],
            updatedAt: Date.now(),
          };
        })
      );

      setActiveId(targetId);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamOllamaResponse(
          historyForRequest,
          (chunk) => appendToLastAssistant(targetId, chunk),
          controller.signal
        );
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        const reason =
          err instanceof Error ? err.message : 'Unbekannter Fehler';
        appendToLastAssistant(
          targetId,
          `\n\n⚠️ Entschuldige, ich konnte gerade nicht antworten. (${reason})`
        );
      } finally {
        removeTrailingEmptyAssistant(targetId);
        abortRef.current = null;
        setIsStreaming(false);
      }
    },
    [
      appendToLastAssistant,
      isStreaming,
      removeTrailingEmptyAssistant,
      resolvedActiveId,
    ]
  );

  return {
    conversations,
    activeConversation,
    activeId: resolvedActiveId,
    isStreaming,
    selectConversation,
    newConversation,
    deleteConversation,
    sendMessage,
    stopStreaming,
  };
};
