import { useCallback, useMemo, useRef, useState } from 'react';
import { ChatMessage, Conversation } from './types';
import {
  createConversation,
  createMessage,
  deriveTitle,
} from './utils';
import { streamOllamaResponse } from './ollamaClient';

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
  const [conversations, setConversations] = useState<Conversation[]>(() => [
    createConversation(),
  ]);
  const [activeId, setActiveId] = useState<string | null>(
    () => null
  );
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const resolvedActiveId = activeId ?? conversations[0]?.id ?? null;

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

  const appendMessage = useCallback(
    (id: string, message: ChatMessage) => {
      updateConversation(id, (c) => ({
        ...c,
        messages: [...c.messages, message],
        updatedAt: Date.now(),
      }));
    },
    [updateConversation]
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
      if (!trimmed || isStreaming) return;

      const userMessage = createMessage('user', trimmed);
      const assistantMessage = createMessage('assistant', '');

      let targetId = resolvedActiveId;
      let historyForRequest: ChatMessage[] = [];

      setConversations((prev) => {
        let list = prev;
        if (!targetId || !list.some((c) => c.id === targetId)) {
          const fresh = createConversation();
          targetId = fresh.id;
          list = [fresh, ...list];
        }
        return list.map((c) => {
          if (c.id !== targetId) return c;
          const isFirst = c.messages.length === 0;
          historyForRequest = [...c.messages, userMessage];
          return {
            ...c,
            title: isFirst ? deriveTitle(trimmed) : c.title,
            messages: [...c.messages, userMessage, assistantMessage],
            updatedAt: Date.now(),
          };
        });
      });

      if (targetId) setActiveId(targetId);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamOllamaResponse(
          historyForRequest,
          (chunk) => {
            if (targetId) appendToLastAssistant(targetId, chunk);
          },
          controller.signal
        );
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        const message =
          err instanceof Error ? err.message : 'Unbekannter Fehler';
        if (targetId) {
          appendToLastAssistant(
            targetId,
            `\n\n⚠️ Entschuldige, ich konnte gerade nicht antworten. (${message})`
          );
        }
      } finally {
        abortRef.current = null;
        setIsStreaming(false);
      }
    },
    [appendToLastAssistant, isStreaming, resolvedActiveId]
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
