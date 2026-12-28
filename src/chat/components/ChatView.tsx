import React, { useEffect, useRef } from 'react';
import { Conversation } from '../types';
import { useProfile } from '../useProfile';
import Message from './Message';
import './ChatView.css';

interface ChatViewProps {
  conversation: Conversation | undefined;
  isStreaming: boolean;
  onSuggestionClick: (prompt: string) => void;
}

const SUGGESTIONS: Array<{ title: string; subtitle: string; prompt: string }> = [
  {
    title: 'Was ist KI?',
    subtitle: 'Einfach erklärt für Kinder',
    prompt: 'Was ist künstliche Intelligenz? Erklär es mir einfach.',
  },
  {
    title: 'Wie lernt ein Computer?',
    subtitle: 'Mit Beispielen aus dem Alltag',
    prompt: 'Wie lernt ein Computer neue Dinge? Gib mir ein Beispiel.',
  },
  {
    title: 'Kannst du eine Geschichte erzählen?',
    subtitle: 'Über einen freundlichen Roboter',
    prompt: 'Erzähl mir eine kurze Geschichte über einen freundlichen Roboter.',
  },
  {
    title: 'Quiz starten!',
    subtitle: 'Stell mir eine spannende Frage',
    prompt: 'Stell mir eine lustige Quizfrage über Tiere.',
  },
];

const ChatView: React.FC<ChatViewProps> = ({
  conversation,
  isStreaming,
  onSuggestionClick,
}) => {
  const endRef = useRef<HTMLDivElement>(null);
  const { profile } = useProfile();
  const messages = conversation?.messages ?? [];
  let lastUserIndex = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'user') {
      lastUserIndex = i;
      break;
    }
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [
    messages.length,
    messages[messages.length - 1]?.content,
    messages[messages.length - 1]?.imageUrl,
  ]);

  const isEmpty = messages.length === 0;

  if (isEmpty) {
    return (
      <div className="chat-view chat-view--empty">
        <div className="chat-view__welcome">
          <img
            className="chat-view__hero"
            src={`${process.env.PUBLIC_URL}/icon.svg`}
            alt=""
            aria-hidden="true"
          />
          <h1 className="chat-view__title">Hallo! Ich bin dein KI-Freund.</h1>
          <p className="chat-view__subtitle">
            Frag mich alles rund um künstliche Intelligenz, Tiere, Weltraum,
            Geschichten und mehr! Manchmal male ich dir auch ein Bild dazu.
          </p>
          <div className="chat-view__suggestions">
            {SUGGESTIONS.map((s) => (
              <button
                key={s.title}
                type="button"
                className="chat-view__suggestion"
                onClick={() => onSuggestionClick(s.prompt)}
              >
                <span className="chat-view__suggestion-title">{s.title}</span>
                <span className="chat-view__suggestion-subtitle">{s.subtitle}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-view" role="log" aria-live="polite">
      {messages.map((message, index) => {
        const isLast = index === messages.length - 1;
        const isLastUser = index === lastUserIndex;
        return (
          <Message
            key={message.id}
            message={message}
            isStreaming={isStreaming && isLast && message.role === 'assistant'}
            userAvatar={profile.avatar}
            userAvatarSpinning={isStreaming && isLastUser}
          />
        );
      })}
      <div ref={endRef} />
    </div>
  );
};

export default ChatView;
