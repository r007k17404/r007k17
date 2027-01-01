import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAuthHandler } from '../server/routes/auth.js';

function startTestAuthServer(dataDir) {
  const handler = createAuthHandler({ dataDir });
  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
    await handler(req, res, urlObj);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    resolve({ server, base: `http://127.0.0.1:${port}` });
  }));
}

test('Auth API supports signup, duplicate check, login, me, and logout', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r007-auth-'));
  const { server, base } = await startTestAuthServer(tmpDir);
  try {
    // Signup success
    const su = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Rafi', email: 'rafi@example.com', password: 'secretpassword' }),
    });
    assert.equal(su.status, 201);
    const cookie = su.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie && cookie.startsWith('r007k17_session='));
    const suJson = await su.json();
    assert.equal(suJson.ok, true);
    assert.equal(suJson.user.email, 'rafi@example.com');
    assert.equal(suJson.user.passwordHash, undefined);

    // Duplicate email rejected
    const dup = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Rafi2', email: 'rafi@example.com', password: 'secretpassword' }),
    });
    assert.equal(dup.status, 409);

    // /me authenticated
    const me1 = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } }).then((r) => r.json());
    assert.equal(me1.authenticated, true);
    assert.equal(me1.user.name, 'Rafi');

    // Wrong password rejected
    const bad = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rafi@example.com', password: 'wrongpassword' }),
    });
    assert.equal(bad.status, 401);

    // Valid login
    const li = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rafi@example.com', password: 'secretpassword' }),
    });
    assert.equal(li.status, 200);
    const loginCookie = li.headers.get('set-cookie')?.split(';')[0];

    // Logout clears session
    const lo = await fetch(`${base}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: loginCookie },
    });
    assert.equal(lo.status, 200);

    const me2 = await fetch(`${base}/api/auth/me`, { headers: { Cookie: loginCookie } }).then((r) => r.json());
    assert.equal(me2.authenticated, false);
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
