import React, { useCallback, useEffect, useRef, useState } from 'react';
import PinPad from './PinPad';
import './ChangePinDialog.css';

type Step = 'current' | 'new' | 'confirm' | 'done';

interface ChangePinDialogProps {
  onChangePin: (currentPin: string, newPin: string) => Promise<void>;
  onClose: () => void;
}

const getTitle = (step: Step): string => {
  switch (step) {
    case 'current':
      return 'Aktuelle PIN eingeben';
    case 'new':
      return 'Neue PIN festlegen';
    case 'confirm':
      return 'Neue PIN bestätigen';
    case 'done':
      return 'PIN geändert';
  }
};

const getSubtitle = (step: Step): string => {
  switch (step) {
    case 'current':
      return 'Bitte zur Bestätigung die aktuelle PIN eingeben.';
    case 'new':
      return 'Eine neue 4-stellige PIN wählen.';
    case 'confirm':
      return 'Die neue PIN zur Sicherheit erneut eingeben.';
    case 'done':
      return 'Die PIN wurde erfolgreich aktualisiert.';
  }
};

const ChangePinDialog: React.FC<ChangePinDialogProps> = ({ onChangePin, onClose }) => {
  const [step, setStep] = useState<Step>('current');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);

  const triggerReset = () => setResetSignal((n) => n + 1);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleSubmit = useCallback(
    async (entered: string) => {
      setError(null);
      if (step === 'current') {
        setCurrentPin(entered);
        setStep('new');
        triggerReset();
        return;
      }
      if (step === 'new') {
        if (entered === currentPin) {
          setError('Neue PIN darf nicht der alten entsprechen.');
          triggerReset();
          return;
        }
        setNewPin(entered);
        setStep('confirm');
        triggerReset();
        return;
      }
      if (step === 'confirm') {
        if (entered !== newPin) {
          setError('PINs stimmen nicht überein. Bitte erneut beginnen.');
          setNewPin('');
          setStep('new');
          triggerReset();
          return;
        }
        setBusy(true);
        try {
          await onChangePin(currentPin, entered);
          setStep('done');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'PIN konnte nicht geändert werden.');
          setCurrentPin('');
          setNewPin('');
          setStep('current');
          triggerReset();
        } finally {
          setBusy(false);
        }
      }
    },
    [step, currentPin, newPin, onChangePin],
  );

  return (
    <div
      className="change-pin__backdrop"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className="change-pin"
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-pin-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="change-pin__header">
          <h2 id="change-pin-title" className="change-pin__title">
            {getTitle(step)}
          </h2>
          <button
            type="button"
            className="change-pin__close"
            onClick={onClose}
            aria-label="Schließen"
          >
            ×
          </button>
        </header>

        <p className="change-pin__subtitle">{getSubtitle(step)}</p>

        {step === 'done' ? (
          <button
            type="button"
            className="change-pin__done"
            onClick={onClose}
            autoFocus
          >
            Fertig
          </button>
        ) : (
          <PinPad
            busy={busy}
            errorMessage={error}
            onSubmit={handleSubmit}
            resetSignal={resetSignal}
          />
        )}
      </div>
    </div>
  );
};

export default ChangePinDialog;
