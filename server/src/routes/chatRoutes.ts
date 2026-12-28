import { Router } from 'express';
import { db } from '../db';
import { AuthenticatedRequest, requireAuth } from '../middleware/requireAuth';

const router = Router();

router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare('SELECT conversations_json, active_id FROM chat_state WHERE user_id = ?')
    .get(req.userId!) as { conversations_json: string; active_id: string | null } | undefined;

  if (!row) {
    res.json({ conversations: [], activeId: null });
    return;
  }

  try {
    const conversations = JSON.parse(row.conversations_json);
    res.json({
      conversations: Array.isArray(conversations) ? conversations : [],
      activeId: row.active_id,
    });
  } catch {
    res.json({ conversations: [], activeId: null });
  }
});

router.put('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const conversations = req.body?.conversations;
  const activeId = req.body?.activeId ?? null;

  if (!Array.isArray(conversations)) {
    res.status(400).json({ error: 'Ungültiger Chat-Status.' });
    return;
  }

  const now = Date.now();
  db.prepare(
    `INSERT INTO chat_state (user_id, conversations_json, active_id, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       conversations_json = excluded.conversations_json,
       active_id = excluded.active_id,
       updated_at = excluded.updated_at`
  ).run(req.userId!, JSON.stringify(conversations), activeId, now);

  res.json({ ok: true });
});

export default router;
