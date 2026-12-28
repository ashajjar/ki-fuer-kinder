import React, { useCallback, useState } from 'react';
import { ApiError } from '../../api/client';
import './AuthScreen.css';

type Mode = 'login' | 'register';

interface AuthScreenProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string) => Promise<void>;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ onLogin, onRegister }) => {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      setBusy(true);
      setError(null);
      try {
        if (mode === 'login') {
          await onLogin(email.trim(), password);
        } else {
          await onRegister(email.trim(), password);
        }
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Anmeldung fehlgeschlagen. Bitte erneut versuchen.');
        }
      } finally {
        setBusy(false);
      }
    },
    [email, password, mode, onLogin, onRegister]
  );

  return (
    <div className="auth-screen">
      <div className="auth-screen__card">
        <div className="auth-screen__icon" aria-hidden>
          🛡️
        </div>
        <h1 className="auth-screen__title">
          {mode === 'login' ? 'Eltern-Anmeldung' : 'Eltern-Konto erstellen'}
        </h1>
        <p className="auth-screen__subtitle">
          Nur Erwachsene: Bitte anmelden, damit Chats sicher gespeichert werden.
        </p>

        <form className="auth-screen__form" onSubmit={handleSubmit}>
          <label className="auth-screen__field">
            <span>E-Mail</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={busy}
            />
          </label>

          <label className="auth-screen__field">
            <span>Passwort</span>
            <input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              disabled={busy}
            />
          </label>

          {error && <p className="auth-screen__error">{error}</p>}

          <button type="submit" className="auth-screen__submit" disabled={busy}>
            {busy
              ? 'Bitte warten…'
              : mode === 'login'
                ? 'Anmelden'
                : 'Konto erstellen'}
          </button>
        </form>

        <button
          type="button"
          className="auth-screen__switch"
          onClick={() => {
            setMode((current) => (current === 'login' ? 'register' : 'login'));
            setError(null);
          }}
          disabled={busy}
        >
          {mode === 'login'
            ? 'Noch kein Konto? Hier registrieren'
            : 'Schon registriert? Hier anmelden'}
        </button>
      </div>
    </div>
  );
};

export default AuthScreen;
