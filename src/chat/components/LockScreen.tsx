import React, { useCallback, useState } from 'react';
import PinPad from './PinPad';
import './LockScreen.css';

type Mode = 'setup-first' | 'setup-confirm' | 'unlock';

interface LockScreenProps {
  hasPin: boolean;
  onSetPin: (pin: string) => Promise<void>;
  onUnlock: (pin: string) => Promise<boolean>;
}

const getTitle = (mode: Mode): string => {
  switch (mode) {
    case 'unlock':
      return 'App gesperrt';
    case 'setup-first':
      return 'PIN einrichten';
    case 'setup-confirm':
      return 'PIN wiederholen';
  }
};

const getSubtitle = (mode: Mode): string => {
  switch (mode) {
    case 'unlock':
      return 'Bitte einen Erwachsenen fragen, um die App zu entsperren.';
    case 'setup-first':
      return 'Eltern: Bitte eine 4-stellige PIN festlegen.';
    case 'setup-confirm':
      return 'Eltern: Bitte dieselbe PIN erneut eingeben.';
  }
};

const LockScreen: React.FC<LockScreenProps> = ({ hasPin, onSetPin, onUnlock }) => {
  const [mode, setMode] = useState<Mode>(hasPin ? 'unlock' : 'setup-first');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const triggerReset = () => setResetSignal((n) => n + 1);

  const handleSubmit = useCallback(
    async (entered: string) => {
      setBusy(true);
      setError(null);
      try {
        if (mode === 'unlock') {
          const ok = await onUnlock(entered);
          if (!ok) {
            setError('Falsche PIN. Bitte einen Erwachsenen fragen.');
            triggerReset();
          }
          return;
        }
        if (mode === 'setup-first') {
          setFirstPin(entered);
          setMode('setup-confirm');
          triggerReset();
          return;
        }
        if (entered === firstPin) {
          await onSetPin(entered);
          return;
        }
        setError('PINs stimmen nicht überein. Bitte erneut eingeben.');
        setFirstPin('');
        setMode('setup-first');
        triggerReset();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Fehler beim Speichern.');
        triggerReset();
      } finally {
        setBusy(false);
      }
    },
    [mode, firstPin, onSetPin, onUnlock],
  );

  return (
    <div
      className="lock-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-screen-title"
    >
      <div className="lock-screen__card">
        <div className="lock-screen__icon" aria-hidden>
          🔒
        </div>
        <h1 id="lock-screen-title" className="lock-screen__title">
          {getTitle(mode)}
        </h1>
        <p className="lock-screen__subtitle">{getSubtitle(mode)}</p>

        <PinPad
          busy={busy}
          errorMessage={error}
          onSubmit={handleSubmit}
          resetSignal={resetSignal}
        />
      </div>
    </div>
  );
};

export default LockScreen;
