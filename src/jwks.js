// src/jwks.js
import jwt from 'jsonwebtoken';
import { jwkFromRow } from './keys.js';

export function jwksFromRows(rows) {
  return { keys: rows.map(jwkFromRow) };
}

export function signJwtWithRow(row, username, ttlSeconds = 900) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: 'jwks-server',
    sub: username,
    iat: now,
    exp: now + ttlSeconds
  };
  const privatePem = row.key.toString('utf8');
  const token = jwt.sign(payload, privatePem, {
    algorithm: 'RS256',
    keyid: String(row.kid)
  });
  return token;
}
