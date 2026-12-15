// SQLite дерекқоры: пайдаланушылар, сессиялар, оқылғандар, хабарландырулар
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'storage');
fs.mkdirSync(dir, { recursive: true });
const db = new Database(path.join(dir, 'abai.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  pass TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student',      -- student | teacher | admin
  college TEXT NOT NULL DEFAULT '',
  grp TEXT NOT NULL DEFAULT '',
  coll TEXT NOT NULL DEFAULT '',              -- car | flower | arch
  quiz_best INTEGER NOT NULL DEFAULT 0,
  days INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_day TEXT NOT NULL DEFAULT '',
  blocked INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exp INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reads(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY(user_id, item)
);
CREATE TABLE IF NOT EXISTS views(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY(user_id, item)
);
CREATE TABLE IF NOT EXISTS visits(
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  PRIMARY KEY(user_id, day)
);
CREATE TABLE IF NOT EXISTS notices(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS notes(
  item TEXT PRIMARY KEY,                       -- w1..w45, p:<id>
  idea TEXT NOT NULL DEFAULT '',
  questions TEXT NOT NULL DEFAULT '',          -- жол сайын бір сұрақ
  today TEXT NOT NULL DEFAULT '',
  gloss TEXT NOT NULL DEFAULT '',              -- "сөз — түсіндірме" жол сайын
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reads_item ON reads(item);
`);

module.exports = db;
