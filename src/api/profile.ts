import { Profile } from '../chat/profile';
import { apiRequest } from './client';

export async function loadRemoteProfile(): Promise<Profile> {
  return apiRequest<Profile>('/api/profile');
}

export async function saveRemoteProfile(profile: Profile): Promise<void> {
  await apiRequest('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
}
