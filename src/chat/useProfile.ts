import { useCallback, useEffect, useRef, useState } from 'react';
import { loadRemoteProfile, saveRemoteProfile } from '../api/profile';
import {
  Avatar,
  DEFAULT_AVATAR,
  DEFAULT_NAME,
  Profile,
  sanitizeName,
} from './profile';

interface UseProfileResult {
  profile: Profile;
  loading: boolean;
  setAvatar: (avatar: Avatar) => void;
  setName: (name: string) => void;
}

export const useProfile = (): UseProfileResult => {
  const [profile, setProfile] = useState<Profile>({
    avatar: DEFAULT_AVATAR,
    name: DEFAULT_NAME,
  });
  const [loading, setLoading] = useState(true);
  const hydratedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      setLoading(true);
      try {
        const remote = await loadRemoteProfile();
        if (!cancelled) {
          setProfile({
            avatar: remote.avatar ?? DEFAULT_AVATAR,
            name: sanitizeName(remote.name),
          });
        }
      } catch {
        if (!cancelled) {
          setProfile({ avatar: DEFAULT_AVATAR, name: DEFAULT_NAME });
        }
      } finally {
        if (!cancelled) {
          hydratedRef.current = true;
          setLoading(false);
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current || loading) return;
    void saveRemoteProfile(profile).catch(() => {
      // persistence is best-effort
    });
  }, [profile, loading]);

  const setAvatar = useCallback((avatar: Avatar) => {
    setProfile((prev) => ({ ...prev, avatar }));
  }, []);

  const setName = useCallback((name: string) => {
    setProfile((prev) => ({ ...prev, name: sanitizeName(name) }));
  }, []);

  return { profile, loading, setAvatar, setName };
};
