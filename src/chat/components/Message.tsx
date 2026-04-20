import React from 'react';
import { ChatMessage } from '../types';
import './Message.css';

interface MessageProps {
  message: ChatMessage;
  isStreaming?: boolean;
}

const Message: React.FC<MessageProps> = ({ message, isStreaming }) => {
  const isUser = message.role === 'user';
  const showCaret = isStreaming && !isUser && message.content.length > 0;
  const isEmptyAssistant = !isUser && message.content.length === 0;

  return (
    <div className={`message message--${message.role}`} role="article">
      <div className="message__avatar" aria-hidden>
        {isUser ? '🧒' : '🤖'}
      </div>
      <div className="message__body">
        <div className="message__author">
          {isUser ? 'Du' : 'KI-Freund'}
        </div>
        <div className="message__content">
          {isEmptyAssistant ? (
            <span className="message__typing" aria-label="KI-Freund tippt">
              <span className="message__typing-dot" />
              <span className="message__typing-dot" />
              <span className="message__typing-dot" />
            </span>
          ) : (
            <>
              {message.content}
              {showCaret && <span className="message__caret" aria-hidden />}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Message;
