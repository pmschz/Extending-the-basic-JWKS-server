// src/db.js
import Database from 'better-sqlite3';
import { generateRsaPrivateKeyPem } from './keys.js';

export const DB_PATH = 'totally_not_my_privateKeys.db';

let db;

/** Open DB and ensure schema + seed keys */
export function initDb() {
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS keys (
      kid INTEGER PRIMARY KEY AUTOINCREMENT,
      key BLOB NOT NULL,
      exp INTEGER NOT NULL
    );
  `);
  ensureMinimumKeys();
  return db;
}

export function getDb() {
  if (!db) initDb();
  return db;
}

function ensureMinimumKeys() {
  const now = Math.floor(Date.now() / 1000);

  const countExpired = db.prepare('SELECT COUNT(*) AS c FROM keys WHERE exp < ?').get(now).c;
  const countValid = db.prepare('SELECT COUNT(*) AS c FROM keys WHERE exp >= ?').get(now).c;

  if (countExpired < 1) {
    const pem = generateRsaPrivateKeyPem();
    db.prepare('INSERT INTO keys(key, exp) VALUES (?, ?)').run(Buffer.from(pem, 'utf8'), now - 60);
  }
  if (countValid < 1) {
    const pem = generateRsaPrivateKeyPem();
    db.prepare('INSERT INTO keys(key, exp) VALUES (?, ?)').run(Buffer.from(pem, 'utf8'), now + 3600);
  }
}

export function getOneKey({ wantExpired }) {
  const now = Math.floor(Date.now() / 1000);
  const stmt = wantExpired
    ? 'SELECT kid, key, exp FROM keys WHERE exp < ? ORDER BY exp DESC LIMIT 1'
    : 'SELECT kid, key, exp FROM keys WHERE exp >= ? ORDER BY exp ASC LIMIT 1';
  return db.prepare(stmt).get(now) || null;
}

export function getAllValidKeys() {
  const now = Math.floor(Date.now() / 1000);
  return db
    .prepare('SELECT kid, key, exp FROM keys WHERE exp >= ? ORDER BY exp ASC')
    .all(now);
}

export function getKeyByKid(kid) {
  return db.prepare('SELECT kid, key, exp FROM keys WHERE kid = ?').get(kid) || null;
}
