import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import './ChatInput.css';

interface ChatInputProps {
  onSend: (content: string) => void;
  onStop?: () => void;
  isStreaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
}

const MAX_HEIGHT = 200;

const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  onStop,
  isStreaming = false,
  disabled = false,
  placeholder = 'Sende eine Nachricht an den KI-Freund…',
}) => {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  useEffect(() => {
    if (!isStreaming) {
      textareaRef.current?.focus();
    }
  }, [isStreaming]);

  const trimmed = value.trim();
  const canSubmit = trimmed.length > 0 && !isStreaming && !disabled;

  const submit = useCallback(() => {
    if (!canSubmit) return;
    onSend(trimmed);
    setValue('');
  }, [canSubmit, onSend, trimmed]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <form
      className="chat-input"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="chat-input__wrap">
        <textarea
          ref={textareaRef}
          className="chat-input__textarea"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          disabled={disabled}
          aria-label="Nachricht eingeben"
        />
        {isStreaming ? (
          <button
            type="button"
            className="chat-input__button chat-input__button--stop"
            onClick={onStop}
            aria-label="Antwort stoppen"
          >
            <span className="chat-input__stop-icon" aria-hidden />
          </button>
        ) : (
          <button
            type="submit"
            className="chat-input__button"
            disabled={!canSubmit}
            aria-label="Nachricht senden"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden
            >
              <path
                d="M12 19V5M5 12l7-7 7 7"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
      <p className="chat-input__hint">
        Drücke Enter zum Senden · Shift+Enter für neue Zeile
      </p>
    </form>
  );
};

export default ChatInput;
