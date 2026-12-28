import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const defaultDbPath = process.env.VERCEL
  ? path.join('/tmp', 'app.db')
  : path.join(dataDir, 'app.db');
const dbPath = process.env.DB_PATH ?? defaultDbPath;
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    avatar_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chat_state (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    conversations_json TEXT NOT NULL,
    active_id TEXT,
    updated_at INTEGER NOT NULL
  );
`);

export interface DbUser {
  id: string;
  email: string;
  password_hash: string;
  created_at: number;
}

export interface DbProfile {
  user_id: string;
  name: string;
  avatar_json: string;
  updated_at: number;
}

export interface DbChatState {
  user_id: string;
  conversations_json: string;
  active_id: string | null;
  updated_at: number;
}
