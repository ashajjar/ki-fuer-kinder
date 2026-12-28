import { Router } from 'express';
import { db } from '../db';
import { AuthenticatedRequest, requireAuth } from '../middleware/requireAuth';

const router = Router();

const DEFAULT_PROFILE = {
  avatar: { type: 'emoji', value: '🧒' },
  name: 'Kleiner Entdecker',
};

router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare('SELECT name, avatar_json FROM profiles WHERE user_id = ?')
    .get(req.userId!) as { name: string; avatar_json: string } | undefined;

  if (!row) {
    res.json(DEFAULT_PROFILE);
    return;
  }

  try {
    res.json({
      name: row.name,
      avatar: JSON.parse(row.avatar_json),
    });
  } catch {
    res.json(DEFAULT_PROFILE);
  }
});

router.put('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const name =
    typeof req.body?.name === 'string' && req.body.name.trim()
      ? req.body.name.trim().slice(0, 30)
      : DEFAULT_PROFILE.name;
  const avatar = req.body?.avatar ?? DEFAULT_PROFILE.avatar;

  if (!avatar || typeof avatar !== 'object') {
    res.status(400).json({ error: 'Ungültiges Profil.' });
    return;
  }

  const now = Date.now();
  db.prepare(
    `INSERT INTO profiles (user_id, name, avatar_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       name = excluded.name,
       avatar_json = excluded.avatar_json,
       updated_at = excluded.updated_at`
  ).run(req.userId!, name, JSON.stringify(avatar), now);

  res.json({ name, avatar });
});

export default router;
