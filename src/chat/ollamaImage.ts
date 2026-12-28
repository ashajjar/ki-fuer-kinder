import { getToken } from '../auth/session';

const API_BASE = process.env.REACT_APP_API_URL ?? '';

export const generateOllamaImage = async (
  prompt: string,
  signal?: AbortSignal
): Promise<string> => {
  const token = getToken();
  if (!token) {
    throw new Error('Nicht angemeldet.');
  }

  const response = await fetch(`${API_BASE}/api/ollama/image`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    signal,
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const detail =
      typeof body?.error === 'string'
        ? body.error
        : await response.text().catch(() => '');
    throw new Error(detail || `Bild konnte nicht erstellt werden (${response.status}).`);
  }

  const data = (await response.json()) as { image?: string };
  if (!data.image?.startsWith('data:image/')) {
    throw new Error('Ungültige Bildantwort vom Server.');
  }
  return data.image;
};
