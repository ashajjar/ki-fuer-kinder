import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadRemoteChat, saveRemoteChat } from '../api/chat';
import { ChatMessage, Conversation } from './types';
import {
  createConversation,
  createMessage,
  deriveTitle,
} from './utils';
import { extractImagePrompt, IMAGE_MARKER } from './imageMarker';
import { generateOllamaImage } from './ollamaImage';
import { streamOllamaResponse } from './ollamaClient';
import { playAssistantDoneChime } from './chime';
import {
  notifyAssistantDone,
  requestNotificationPermission,
} from './notification';

interface UseChatResult {
  conversations: Conversation[];
  activeConversation: Conversation | undefined;
  activeId: string | null;
  isStreaming: boolean;
  loading: boolean;
  selectConversation: (id: string) => void;
  newConversation: () => void;
  deleteConversation: (id: string) => void;
  sendMessage: (content: string) => Promise<void>;
  stopStreaming: () => void;
}

const sanitizeConversations = (conversations: Conversation[]): Conversation[] =>
  conversations.map((c) => ({
    ...c,
    messages: c.messages.map((m) => {
      if (m.role !== 'assistant' || !m.content.includes(IMAGE_MARKER)) {
        return m;
      }
      const { text } = extractImagePrompt(m.content);
      return { ...m, content: text, imagePending: false };
    }),
  }));

export const useChat = (): UseChatResult => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [loading, setLoading] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const streamRawRef = useRef('');
  const hydratedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      setLoading(true);
      try {
        const remote = await loadRemoteChat();
        if (cancelled) return;
        if (remote) {
          setConversations(sanitizeConversations(remote.conversations));
          setActiveId(remote.activeId ?? remote.conversations[0]?.id ?? null);
        } else {
          const fresh = createConversation();
          setConversations([fresh]);
          setActiveId(fresh.id);
        }
        hydratedRef.current = true;
      } catch {
        if (cancelled) return;
        const fresh = createConversation();
        setConversations([fresh]);
        setActiveId(fresh.id);
        hydratedRef.current = true;
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const resolvedActiveId = activeId ?? conversations[0]?.id ?? null;

  useEffect(() => {
    if (!hydratedRef.current || loading) return;
    void saveRemoteChat({
      conversations,
      activeId: resolvedActiveId,
    }).catch(() => {
      // persistence is best-effort
    });
  }, [conversations, resolvedActiveId, loading]);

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

  const finalizeAssistantMessage = useCallback(
    async (
      conversationId: string,
      messageId: string,
      rawContent: string,
      signal: AbortSignal
    ) => {
      const { text, imagePrompt } = extractImagePrompt(rawContent);

      updateConversation(conversationId, (c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === messageId
            ? { ...m, content: text, imagePending: Boolean(imagePrompt) }
            : m
        ),
        updatedAt: Date.now(),
      }));

      if (!imagePrompt || signal.aborted) return;

      try {
        const imageUrl = await generateOllamaImage(imagePrompt, signal);
        if (signal.aborted) return;
        updateConversation(conversationId, (c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === messageId
              ? { ...m, imageUrl, imagePending: false }
              : m
          ),
          updatedAt: Date.now(),
        }));
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        const reason =
          err instanceof Error ? err.message : 'Unbekannter Fehler';
        updateConversation(conversationId, (c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  imagePending: false,
                  content: `${text}\n\n🖼️ Das Bild konnte gerade nicht gezeichnet werden. (${reason})`,
                }
              : m
          ),
          updatedAt: Date.now(),
        }));
      }
    },
    [updateConversation]
  );

  const removeTrailingEmptyAssistant = useCallback(
    (id: string) => {
      updateConversation(id, (c) => {
        const last = c.messages[c.messages.length - 1];
        if (
          !last ||
          last.role !== 'assistant' ||
          last.content.length > 0 ||
          last.imageUrl
        ) {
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
      void requestNotificationPermission();

      const controller = new AbortController();
      abortRef.current = controller;
      streamRawRef.current = '';

      let completedSuccessfully = false;
      try {
        await streamOllamaResponse(
          historyForRequest,
          (chunk) => {
            streamRawRef.current += chunk;
            appendToLastAssistant(targetId, chunk);
          },
          controller.signal
        );
        await finalizeAssistantMessage(
          targetId,
          assistantMessage.id,
          streamRawRef.current,
          controller.signal
        );
        completedSuccessfully = true;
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
        if (completedSuccessfully) {
          playAssistantDoneChime();
          notifyAssistantDone();
        }
      }
    },
    [
      appendToLastAssistant,
      finalizeAssistantMessage,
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
    loading,
    selectConversation,
    newConversation,
    deleteConversation,
    sendMessage,
    stopStreaming,
  };
};
