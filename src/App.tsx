import React from 'react';
import Chat from './chat/components/Chat';
import LockScreen from './chat/components/LockScreen';
import AuthScreen from './auth/components/AuthScreen';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { useLock } from './chat/useLock';
import './App.css';

function AuthenticatedApp({
  userId,
  userEmail,
  onLogout,
}: {
  userId: string;
  userEmail: string;
  onLogout: () => void;
}) {
  const { hasPin, locked, setPin, unlock, lock, changePin } = useLock(userId);

  if (locked) {
    return (
      <LockScreen hasPin={hasPin} onSetPin={setPin} onUnlock={unlock} />
    );
  }

  return (
    <Chat
      onLock={lock}
      onChangePin={hasPin ? changePin : undefined}
      onLogout={onLogout}
      userEmail={userEmail}
    />
  );
}

function AppContent() {
  const { user, loading, login, register, logout } = useAuth();

  if (loading) {
    return (
      <div className="app-loading" role="status" aria-live="polite">
        Wird geladen…
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onLogin={login} onRegister={register} />;
  }

  return (
    <AuthenticatedApp
      key={user.id}
      userId={user.id}
      userEmail={user.email}
      onLogout={logout}
    />
  );
}

function App() {
  return (
    <AuthProvider>
      <div className="App">
        <AppContent />
      </div>
    </AuthProvider>
  );
}

export default App;
