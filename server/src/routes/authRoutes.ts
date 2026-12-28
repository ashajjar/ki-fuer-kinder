import { Router } from 'express';
import { randomUUID } from 'crypto';
import { db, DbUser } from '../db';
import {
  hashPassword,
  signToken,
  validateEmail,
  validatePassword,
  verifyPassword,
} from '../auth';
import { AuthenticatedRequest, requireAuth } from '../middleware/requireAuth';

const router = Router();

const DEFAULT_PROFILE = {
  name: 'Kleiner Entdecker',
  avatar: { type: 'emoji', value: '🧒' },
};

router.post('/register', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!validateEmail(email)) {
    res.status(400).json({ error: 'Bitte eine gültige E-Mail-Adresse eingeben.' });
    return;
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    res.status(400).json({ error: passwordError });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(email) as { id: string } | undefined;
  if (existing) {
    res.status(409).json({ error: 'Diese E-Mail ist bereits registriert.' });
    return;
  }

  const userId = randomUUID();
  const now = Date.now();
  const passwordHash = await hashPassword(password);

  const insertUser = db.prepare(
    'INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)'
  );
  const insertProfile = db.prepare(
    'INSERT INTO profiles (user_id, name, avatar_json, updated_at) VALUES (?, ?, ?, ?)'
  );

  const tx = db.transaction(() => {
    insertUser.run(userId, email, passwordHash, now);
    insertProfile.run(userId, DEFAULT_PROFILE.name, JSON.stringify(DEFAULT_PROFILE.avatar), now);
  });
  tx();

  const token = signToken(userId, email);
  res.status(201).json({
    token,
    user: { id: userId, email },
  });
});

router.post('/login', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'E-Mail und Passwort sind erforderlich.' });
    return;
  }

  const user = db
    .prepare('SELECT id, email, password_hash FROM users WHERE email = ?')
    .get(email) as Pick<DbUser, 'id' | 'email' | 'password_hash'> | undefined;

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    res.status(401).json({ error: 'E-Mail oder Passwort ist falsch.' });
    return;
  }

  const token = signToken(user.id, user.email);
  res.json({
    token,
    user: { id: user.id, email: user.email },
  });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: {
      id: req.userId,
      email: req.userEmail,
    },
  });
});

export default router;
