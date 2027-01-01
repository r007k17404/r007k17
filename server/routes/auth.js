import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../config.js';
import { sendJson } from '../utils/http.js';

const COOKIE_NAME = 'r007k17_session';
const SESSION_TTL_MS = 7 * 86_400_000; // 7 days

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function parseCookies(header) {
  const out = Object.create(null);
  if (!header) return out;
  for (const part of String(header).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, expectedHex] = String(stored || '').split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function readBodyJson(req, maxBytes = 16_384) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    createdAt: u.createdAt,
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

export function createAuthHandler({ dataDir = path.join(ROOT_DIR, 'data') } = {}) {
  const usersFile = path.join(dataDir, 'users.json');
  const sessionsFile = path.join(dataDir, 'sessions.json');

  const getUsers = () => {
    const list = readJson(usersFile, []);
    return Array.isArray(list) ? list : [];
  };
  const getSessions = () => {
    const obj = readJson(sessionsFile, {});
    return obj && typeof obj === 'object' ? obj : {};
  };

  const setSessionCookie = (res, token, maxAgeSec = Math.floor(SESSION_TTL_MS / 1000)) => {
    const parts = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      'HttpOnly',
      'SameSite=Lax',
      'Path=/',
      `Max-Age=${maxAgeSec}`,
    ];
    if (process.env.NODE_ENV === 'production') parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
  };

  const getSessionUser = (req) => {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[COOKIE_NAME];
    if (!token) return null;
    const sessions = getSessions();
    const sess = sessions[token];
    if (!sess || Number(sess.expiresAt) < Date.now()) return null;
    const user = getUsers().find((u) => u.id === sess.userId);
    return user ? { user: sanitizeUser(user), token } : null;
  };

  return async function handleAuth(req, res, urlObj) {
    const route = urlObj.pathname;

    if (route === '/api/auth/me') {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
        return;
      }
      const found = getSessionUser(req);
      sendJson(res, 200, {
        ok: true,
        authenticated: Boolean(found),
        user: found ? found.user : null,
      });
      return;
    }

    if (route === '/api/auth/signup') {
      if (req.method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
        return;
      }
      let body;
      try {
        body = await readBodyJson(req);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
        return;
      }
      const name = String(body.name || '').trim().slice(0, 60);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (name.length < 2) {
        sendJson(res, 400, { ok: false, error: 'Name must be at least 2 characters.' });
        return;
      }
      if (!isValidEmail(email)) {
        sendJson(res, 400, { ok: false, error: 'Enter a valid email address.' });
        return;
      }
      if (password.length < 6) {
        sendJson(res, 400, { ok: false, error: 'Password must be at least 6 characters.' });
        return;
      }

      const users = getUsers();
      if (users.some((u) => u.email === email)) {
        sendJson(res, 409, { ok: false, error: 'An account with this email already exists.' });
        return;
      }

      const user = {
        id: crypto.randomUUID(),
        name,
        email,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      writeJsonAtomic(usersFile, users);

      const token = crypto.randomBytes(32).toString('hex');
      const sessions = getSessions();
      sessions[token] = { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS };
      writeJsonAtomic(sessionsFile, sessions);
      setSessionCookie(res, token);

      sendJson(res, 201, { ok: true, user: sanitizeUser(user) });
      return;
    }

    if (route === '/api/auth/login') {
      if (req.method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
        return;
      }
      let body;
      try {
        body = await readBodyJson(req);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err.message });
        return;
      }
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const user = getUsers().find((u) => u.email === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        sendJson(res, 401, { ok: false, error: 'Invalid email or password.' });
        return;
      }

      const token = crypto.randomBytes(32).toString('hex');
      const sessions = getSessions();
      // Prune expired sessions opportunistically
      const now = Date.now();
      for (const [k, s] of Object.entries(sessions)) {
        if (!s || Number(s.expiresAt) < now) delete sessions[k];
      }
      sessions[token] = { userId: user.id, expiresAt: now + SESSION_TTL_MS };
      writeJsonAtomic(sessionsFile, sessions);
      setSessionCookie(res, token);

      sendJson(res, 200, { ok: true, user: sanitizeUser(user) });
      return;
    }

    if (route === '/api/auth/logout') {
      if (req.method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
        return;
      }
      const found = getSessionUser(req);
      if (found) {
        const sessions = getSessions();
        delete sessions[found.token];
        writeJsonAtomic(sessionsFile, sessions);
      }
      setSessionCookie(res, '', 0);
      sendJson(res, 200, { ok: true });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Auth route not found' });
  };
}
