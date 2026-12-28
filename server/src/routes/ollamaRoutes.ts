import { Router } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/requireAuth';

const router = Router();

const DEFAULT_BASE_URL = 'http://localhost:11434';
const DEFAULT_MODEL = 'gpt-oss:20b';
const DEFAULT_IMAGE_MODEL = 'x/flux2-klein:4b';
const IMAGE_MARKER = '|||BILD|||';

const BASE_URL = (process.env.OLLAMA_URL ?? DEFAULT_BASE_URL).replace(/\/$/, '');
const MODEL = process.env.OLLAMA_MODEL ?? DEFAULT_MODEL;
const IMAGE_MODEL = process.env.OLLAMA_IMAGE_MODEL ?? DEFAULT_IMAGE_MODEL;
const IMAGE_WIDTH = Math.min(
  1024,
  Math.max(256, Number(process.env.OLLAMA_IMAGE_WIDTH ?? 512) || 512)
);
const IMAGE_HEIGHT = Math.min(
  1024,
  Math.max(256, Number(process.env.OLLAMA_IMAGE_HEIGHT ?? 512) || 512)
);

const SYSTEM_PROMPT = `Du bist ein kinderfreundlicher Assistent für Kinder zwischen 6 und 12 Jahren.

Regeln (SEHR STRENG einhalten):
- Antworte immer auf Deutsch, einfach und freundlich.
- Erkläre Dinge in kurzen Sätzen, mit Beispielen aus dem Alltag.
- Sei SEHR vorsichtig. Wenn eine Frage gefährlich, nicht altersgerecht, gewalttätig, sexuell, diskriminierend, illegal, medizinisch, finanziell oder psychisch belastend sein könnte: lehne höflich ab und schlage vor, einen Erwachsenen zu fragen.
- Gib keine Anleitungen zu Waffen, Drogen, Selbstverletzung, Hacking oder gefährlichen Experimenten.
- Keine persönlichen Daten abfragen.
- Im Zweifel: lieber ablehnen als riskieren.
- Halte Antworten kurz (maximal 4-6 Sätze), außer das Kind bittet um mehr.

Bilder (optional):
- Du kannst zu passenden Antworten ein kindgerechtes Bild anbieten (z. B. Tiere, Natur, Weltraum, freundliche Geschichten).
- Wenn ein Bild wirklich hilft und absolut kindersicher ist: Schreibe zuerst deine normale Textantwort, dann als LETZTE Zeile genau: ${IMAGE_MARKER} kurze Bildbeschreibung (was man sehen soll, freundlich, ohne Gewalt).
- Maximal ein Bild pro Antwort. Kein Bild bei Ablehnungen, sensiblen Themen oder wenn du unsicher bist.
- Wenn das Kind explizit um ein Bild malt oder zeigt, versuche ein passendes Bild anzubieten (wenn kindersicher).`;

const KID_IMAGE_PREFIX =
  'Kid-friendly colorful cartoon illustration for children ages 6-12, friendly, cheerful, no violence, no weapons, no scary or adult content: ';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

router.post('/stream', requireAuth, async (req: AuthenticatedRequest, res) => {
  const messages = req.body?.messages;
  if (!Array.isArray(messages)) {
    res.status(400).json({ error: 'Nachrichten fehlen.' });
    return;
  }

  const ollamaMessages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...messages
      .filter(
        (m: ChatMessage) =>
          (m.role === 'user' || m.role === 'assistant') &&
          (m.content || m.role === 'user')
      )
      .map((m: ChatMessage) => ({ role: m.role, content: m.content })),
  ];

  try {
    const upstream = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        stream: true,
        think: false,
        messages: ollamaMessages,
      }),
    });

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '');
      res.status(502).json({
        error: `Ollama-Anfrage fehlgeschlagen (${upstream.status}): ${detail || upstream.statusText}`,
      });
      return;
    }

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    if (!upstream.body) {
      res.status(502).json({ error: 'Ollama lieferte keine Antwort.' });
      return;
    }

    const reader = upstream.body.getReader();
    const abort = () => reader.cancel().catch(() => undefined);
    req.on('close', abort);

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) res.write(value);
      }
    } finally {
      req.off('close', abort);
      res.end();
    }
  } catch (err) {
    if (!res.headersSent) {
      const message = err instanceof Error ? err.message : 'Unbekannter Fehler';
      res.status(502).json({ error: message });
    } else {
      res.end();
    }
  }
});

router.post('/image', requireAuth, async (req: AuthenticatedRequest, res) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  if (!prompt) {
    res.status(400).json({ error: 'Bildbeschreibung fehlt.' });
    return;
  }
  if (prompt.length > 500) {
    res.status(400).json({ error: 'Bildbeschreibung ist zu lang.' });
    return;
  }

  try {
    const upstream = await fetch(`${BASE_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: IMAGE_MODEL,
        prompt: `${KID_IMAGE_PREFIX}${prompt}`,
        stream: false,
        width: IMAGE_WIDTH,
        height: IMAGE_HEIGHT,
      }),
    });

    const data = (await upstream.json().catch(() => ({}))) as {
      image?: string;
      error?: string;
    };

    if (!upstream.ok) {
      const detail = data.error ?? (typeof data === 'object' ? '' : String(data));
      res.status(502).json({
        error: `Bild konnte nicht erstellt werden (${upstream.status}): ${detail || upstream.statusText}. Ist das Bildmodell installiert? (z. B. ollama pull ${IMAGE_MODEL})`,
      });
      return;
    }

    if (!data.image) {
      res.status(502).json({
        error: `Ollama lieferte kein Bild. Bildgenerierung braucht ein Bildmodell (z. B. ${IMAGE_MODEL}).`,
      });
      return;
    }

    res.json({ image: `data:image/png;base64,${data.image}` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unbekannter Fehler';
    res.status(502).json({ error: message });
  }
});

export default router;
