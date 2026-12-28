import { useCallback, useState } from 'react';
import { changePin as changePinStored, hasStoredPin, savePin, verifyPin } from './lock';

interface UseLockResult {
  hasPin: boolean;
  locked: boolean;
  setPin: (pin: string) => Promise<void>;
  unlock: (pin: string) => Promise<boolean>;
  lock: () => void;
  changePin: (currentPin: string, newPin: string) => Promise<void>;
}

export const useLock = (userId: string): UseLockResult => {
  const [hasPin, setHasPin] = useState<boolean>(() => hasStoredPin(userId));
  const [locked, setLocked] = useState<boolean>(true);

  const setPinAndUnlock = useCallback(async (pin: string) => {
    await savePin(userId, pin);
    setHasPin(true);
    setLocked(false);
  }, [userId]);

  const unlock = useCallback(async (pin: string) => {
    const ok = await verifyPin(userId, pin);
    if (ok) setLocked(false);
    return ok;
  }, [userId]);

  const lock = useCallback(() => {
    setLocked(true);
  }, []);

  const changePin = useCallback(async (currentPin: string, newPin: string) => {
    await changePinStored(userId, currentPin, newPin);
  }, [userId]);

  return { hasPin, locked, setPin: setPinAndUnlock, unlock, lock, changePin };
};
