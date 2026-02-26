# Project 2 — SQLite-backed JWKS Server (Node.js / Express)
# Name: Paulina Sanchez
# ID: 11424431

## Requirements satisfied
- DB: `totally_not_my_privateKeys.db`
- Schema:
  ```sql
  CREATE TABLE IF NOT EXISTS keys(
    kid INTEGER PRIMARY KEY AUTOINCREMENT,
    key BLOB NOT NULL,
    exp INTEGER NOT NULL
  );
  ```
- Keys serialized as PKCS#1 PEM and stored as BLOB
- Ensures ≥1 expired (<= now) and ≥1 valid (>= now + 3600s) on startup
- `POST /auth`:
  - `?expired` present → sign with expired key
  - otherwise → sign with valid key
  - accepts HTTP Basic or JSON `{ username, password }` (mocked)
- `GET /.well-known/jwks.json`: returns only **non-expired** public keys
- Parameterized queries only (no string interpolation)

## Run
Prerequisite: Node.js 18, 20, or 22 (Node 24 may fail to install `better-sqlite3`).

```bash
npm install
npm run start
# server on http://localhost:8080
```

## Test (with coverage)
```bash
npm test
```

## Lint
```bash
npm run lint
```

## Pre-submission check
```bash
npm run gradebot-check
```

This runs linting and tests (with coverage) in one command.

## Submission screenshots
- Screenshot 1: Gradebot test client output table while running against your server with the `project2` command.
- Screenshot 2: `npm test` output showing coverage percentage.
- Include identifying info in both screenshots.

## Windows note
If you are on Node 24 and `npm install` fails while building `better-sqlite3`, switch to Node 22 LTS (or 20/18) and run install again.

## Endpoints
- `POST /auth` → `{ "token": "<JWT>" }`
- `GET /.well-known/jwks.json` → `{ "keys": [ ... ] }`

## Notes
- Ensure your working directory is where the DB file is created (the grader looks for `totally_not_my_privateKeys.db` in CWD).
