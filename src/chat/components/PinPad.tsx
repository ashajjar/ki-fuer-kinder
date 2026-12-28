import React, { useCallback, useEffect, useState } from 'react';
import './PinPad.css';

interface PinPadProps {
  length?: number;
  busy?: boolean;
  errorMessage?: string | null;
  onSubmit: (pin: string) => void;
  resetSignal?: number;
}

const KEYPAD_DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const PinPad: React.FC<PinPadProps> = ({
  length = 4,
  busy = false,
  errorMessage = null,
  onSubmit,
  resetSignal = 0,
}) => {
  const [pin, setPin] = useState('');

  useEffect(() => {
    setPin('');
  }, [resetSignal]);

  const addDigit = useCallback(
    (digit: string) => {
      if (busy) return;
      setPin((current) => {
        if (current.length >= length) return current;
        const next = current + digit;
        if (next.length === length) onSubmit(next);
        return next;
      });
    },
    [busy, length, onSubmit],
  );

  const removeDigit = useCallback(() => {
    if (busy) return;
    setPin((current) => current.slice(0, -1));
  }, [busy]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        addDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        removeDigit();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [addDigit, removeDigit]);

  return (
    <div className="pin-pad">
      <div
        className="pin-pad__dots"
        aria-label={`${pin.length} von ${length} Ziffern eingegeben`}
        role="status"
      >
        {Array.from({ length }).map((_, i) => (
          <span
            key={i}
            className={`pin-pad__dot${i < pin.length ? ' pin-pad__dot--filled' : ''}`}
          />
        ))}
      </div>

      <p
        className={`pin-pad__error${errorMessage ? '' : ' pin-pad__error--hidden'}`}
        role="alert"
      >
        {errorMessage ?? ''}
      </p>

      <div className="pin-pad__keypad" role="group" aria-label="Ziffernblock">
        {KEYPAD_DIGITS.map((n) => (
          <button
            key={n}
            type="button"
            className="pin-pad__key"
            onClick={() => addDigit(String(n))}
            disabled={busy}
          >
            {n}
          </button>
        ))}
        <span aria-hidden />
        <button
          type="button"
          className="pin-pad__key"
          onClick={() => addDigit('0')}
          disabled={busy}
        >
          0
        </button>
        <button
          type="button"
          className="pin-pad__key pin-pad__key--back"
          onClick={removeDigit}
          disabled={busy || pin.length === 0}
          aria-label="Letzte Ziffer löschen"
        >
          ⌫
        </button>
      </div>
    </div>
  );
};

export default PinPad;
