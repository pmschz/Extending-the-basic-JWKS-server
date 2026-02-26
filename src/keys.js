// src/keys.js
import crypto from 'node:crypto';

/**
 * Generate a 2048-bit RSA private key (PKCS#1 PEM).
 * Returned as UTF-8 string (we'll store as BLOB Buffer in DB).
 */
export function generateRsaPrivateKeyPem() {
  const { privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicExponent: 0x10001,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' }
  });
  return privateKey; // string
}

/**
 * Derive a public JWK (kty, n, e) from a private key PEM.
 * We only expose public fields — never private components.
 */
export function publicJwkFromPrivatePem(privatePem) {
  const publicKeyObj = crypto.createPublicKey(privatePem);
  const jwk = publicKeyObj.export({ format: 'jwk' });
  return { kty: 'RSA', n: jwk.n, e: jwk.e };
}

/**
 * Build a full JWK for JWKS from a DB row.
 */
export function jwkFromRow(row) {
  const privatePem = row.key.toString('utf8');
  const kid = String(row.kid);
  const pub = publicJwkFromPrivatePem(privatePem);
  return {
    ...pub,
    kid,
    alg: 'RS256',
    use: 'sig'
  };
}
