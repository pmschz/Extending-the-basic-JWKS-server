// tests/app.test.js
import fs from 'node:fs';
import crypto from 'node:crypto';
import request from 'supertest';
import jwt from 'jsonwebtoken';

import { app } from '../src/app.js';
import { DB_PATH, getDb, getAllValidKeys, getKeyByKid } from '../src/db.js';

function basicAuthHeader(username, password) {
  const token = Buffer.from(`${username}:${password}`).toString('base64');
  return { Authorization: `Basic ${token}` };
}

describe('Project 2 — JWKS server (Node)', () => {
  test('DB file exists in current directory', () => {
    expect(fs.existsSync(DB_PATH)).toBe(true);
  });

  test('DB has at least one expired and one valid key', () => {
    const db = getDb();
    const now = Math.floor(Date.now() / 1000);
    const expired = db.prepare('SELECT COUNT(*) AS c FROM keys WHERE exp < ?').get(now).c;
    const valid = db.prepare('SELECT COUNT(*) AS c FROM keys WHERE exp >= ?').get(now).c;
    expect(expired).toBeGreaterThanOrEqual(1);
    expect(valid).toBeGreaterThanOrEqual(1);
  });

  test('GET /.well-known/jwks.json returns only valid keys', async () => {
    const res = await request(app).get('/.well-known/jwks.json');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('keys');
    expect(Array.isArray(res.body.keys)).toBe(true);

    const validRows = getAllValidKeys();
    expect(res.body.keys.length).toBe(validRows.length);

    if (res.body.keys.length) {
      const k = res.body.keys[0];
      expect(k).toHaveProperty('kty', 'RSA');
      expect(k).toHaveProperty('n');
      expect(k).toHaveProperty('e');
      expect(k).toHaveProperty('kid');
    }
  });

  test('POST /auth with Basic returns a JWT (valid key)', async () => {
    const res = await request(app)
      .post('/auth')
      .set(basicAuthHeader('userABC', 'password123'));
    expect(res.statusCode).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.token.split('.').length).toBe(3);
  });

  test('POST /auth with JSON returns a JWT (valid key)', async () => {
    const res = await request(app)
      .post('/auth')
      .send({ username: 'userJSON', password: 'pass' });
    expect(res.statusCode).toBe(200);
    expect(res.body.token.split('.').length).toBe(3);
  });

  test('POST /auth?expired signs with expired key; its kid is not in JWKS', async () => {
    const res = await request(app)
      .post('/auth?expired=true')
      .set(basicAuthHeader('userABC', 'password123'));
    expect(res.statusCode).toBe(200);
    const token = res.body.token;

    const decoded = jwt.decode(token, { complete: true });
    const expiredKid = decoded.header.kid;

    const jwks = await request(app).get('/.well-known/jwks.json').then(r => r.body);
    const present = jwks.keys.some(k => k.kid === expiredKid);
    expect(present).toBe(false);
  });

  test('POST /auth (valid) → kid present in JWKS and signature verifies', async () => {
    const res = await request(app)
      .post('/auth')
      .set(basicAuthHeader('userABC', 'password123'));
    expect(res.statusCode).toBe(200);
    const token = res.body.token;

    const decoded = jwt.decode(token, { complete: true });
    const kid = decoded.header.kid;

    const row = getKeyByKid(kid);
    expect(row).toBeTruthy();

    const privatePem = row.key.toString('utf8');
    const publicPem = crypto.createPublicKey(privatePem).export({ type: 'spki', format: 'pem' });

    const claims = jwt.verify(token, publicPem, { algorithms: ['RS256'] });
    expect(claims).toHaveProperty('sub');
    expect(claims).toHaveProperty('exp');
    expect(claims).toHaveProperty('iat');
  });
});
