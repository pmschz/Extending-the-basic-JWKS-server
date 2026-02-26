// src/app.js
import express from 'express';
import { initDb, getOneKey, getAllValidKeys } from './db.js';
import { jwksFromRows, signJwtWithRow } from './jwks.js';

const app = express();
app.use(express.json());

// Initialize DB at startup (and seed min keys)
initDb();

/** Parse HTTP Basic Auth (returns { username, password } or null) */
function parseBasicAuth(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Basic ')) return null;
  try {
    const raw = Buffer.from(auth.slice(6), 'base64').toString('utf8');
    const idx = raw.indexOf(':');
    if (idx < 0) return null;
    return { username: raw.slice(0, idx), password: raw.slice(idx + 1) };
  } catch {
    return null;
  }
}

/**
 * POST /auth
 * - If `?expired` is present, sign with an expired key; else with a valid key
 * - Accepts HTTP Basic or JSON body { username, password } (mocked auth)
 * - Returns { token }
 */
app.post('/auth', (req, res) => {
  const basic = parseBasicAuth(req);
  let username = basic?.username;
  if (!username) {
    if (req.is('application/json') && req.body && typeof req.body === 'object') {
      username = req.body.username || 'anonymous';
    } else {
      username = 'anonymous';
    }
  }

  const wantExpired = Object.prototype.hasOwnProperty.call(req.query, 'expired');
  const row = getOneKey({ wantExpired });

  if (!row) {
    return res.status(500).json({ error: 'No suitable key found. (Did you seed keys?)' });
  }

  const token = signJwtWithRow(row, username);
  return res.json({ token });
});

/**
 * GET /.well-known/jwks.json
 * - Returns public JWKS for all non-expired keys
 */
app.get('/.well-known/jwks.json', (_req, res) => {
  const rows = getAllValidKeys();
  const jwks = jwksFromRows(rows);
  res.json(jwks);
});

export { app };
