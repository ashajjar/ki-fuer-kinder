import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { publicAssistantContent } from '../imageMarker';
import { ChatMessage } from '../types';
import { Avatar } from '../profile';
import ReactSpinner from './ReactSpinner';
import UserAvatar from './UserAvatar';
import './Message.css';

interface MessageProps {
  message: ChatMessage;
  isStreaming?: boolean;
  userAvatar?: Avatar;
  userAvatarSpinning?: boolean;
}

const Message: React.FC<MessageProps> = ({
  message,
  isStreaming,
  userAvatar,
  userAvatarSpinning,
}) => {
  const isUser = message.role === 'user';
  const displayContent = isUser
    ? message.content
    : publicAssistantContent(message.content);
  const showCaret =
    isStreaming && !isUser && displayContent.length > 0 && !message.imageUrl;
  const isEmptyAssistant =
    !isUser && displayContent.length === 0 && !message.imageUrl;
  const showImageLoading = !isUser && message.imagePending && !message.imageUrl;

  return (
    <div className={`message message--${message.role}`} role="article">
      {isUser && userAvatar ? (
        <UserAvatar
          avatar={userAvatar}
          className="message__avatar message__avatar--user"
          spinning={userAvatarSpinning}
        />
      ) : (
        <div
          className={[
            'message__avatar',
            !isUser && isStreaming ? 'message__avatar--spinning' : null,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden
        >
          {isUser ? '🧒' : '🤖'}
        </div>
      )}
      <div className="message__body">
        <div className="message__author">
          {isUser ? 'Du' : 'KI-Freund'}
        </div>
        <div className="message__content">
          {isEmptyAssistant ? (
            <span className="message__thinking" aria-label="KI-Freund denkt nach">
              <ReactSpinner size={28} speed={4} title="KI-Freund denkt nach" />
            </span>
          ) : isUser ? (
            <>
              {message.content}
              {showCaret && <span className="message__caret" aria-hidden />}
            </>
          ) : (
            <>
              <div className="message__markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {displayContent}
                </ReactMarkdown>
                {showCaret && <span className="message__caret" aria-hidden />}
              </div>
              {message.imageUrl && (
                <img
                  className="message__image"
                  src={message.imageUrl}
                  alt="Illustration vom KI-Freund"
                  loading="lazy"
                />
              )}
              {showImageLoading && (
                <p className="message__image-loading" aria-live="polite">
                  <ReactSpinner size={20} speed={4} title="" />
                  Ich male gerade ein Bild …
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Message;
