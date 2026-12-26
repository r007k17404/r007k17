import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from '../config.js';
import { readJsonBody, sendJson } from '../utils/http.js';

const DATA_DIR = path.join(ROOT_DIR, 'data');
const PAPER_FILE = path.join(DATA_DIR, 'paper_state.json');

const DEFAULT_PAPER_STATE = Object.freeze({
  balance: 10000,
  equity: 10000,
  currency: 'USD',
  paperOnly: true,
  trades: [],
  updatedAt: new Date().toISOString(),
});

function loadState() {
  try {
    if (fs.existsSync(PAPER_FILE)) {
      return { ...DEFAULT_PAPER_STATE, ...JSON.parse(fs.readFileSync(PAPER_FILE, 'utf8')) };
    }
  } catch { /* fallback */ }
  return { ...DEFAULT_PAPER_STATE, trades: [] };
}

function saveState(state) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  state.updatedAt = new Date().toISOString();
  fs.writeFileSync(PAPER_FILE, JSON.stringify(state, null, 2), 'utf8');
  return state;
}

export function createPaperHandler() {
  return async function handlePaper(req, res, urlObj) {
    const route = urlObj.pathname;
    const method = req.method || 'GET';

    if (method === 'GET' && route === '/api/paper/state') {
      sendJson(res, 200, { ok: true, paper_only: true, state: loadState() });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
      return;
    }

    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }

    const state = loadState();

    if (route === '/api/paper/state') {
      if (Number.isFinite(Number(body.balance))) state.balance = Number(body.balance);
      if (Number.isFinite(Number(body.equity))) state.equity = Number(body.equity);
      saveState(state);
      sendJson(res, 200, { ok: true, state });
      return;
    }

    if (route === '/api/paper/trades') {
      const trade = {
        id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        status: 'open',
        createdAt: new Date().toISOString(),
        ...body,
      };
      state.trades.unshift(trade);
      saveState(state);
      sendJson(res, 201, { ok: true, trade, state });
      return;
    }

    if (route === '/api/paper/trades/update') {
      const idx = state.trades.findIndex((t) => t.id === body.id);
      if (idx < 0) {
        sendJson(res, 404, { ok: false, error: 'Trade not found' });
        return;
      }
      state.trades[idx] = { ...state.trades[idx], ...body };
      saveState(state);
      sendJson(res, 200, { ok: true, trade: state.trades[idx], state });
      return;
    }

    if (route === '/api/paper/trades/close') {
      const idx = state.trades.findIndex((t) => t.id === body.id);
      if (idx < 0) {
        sendJson(res, 404, { ok: false, error: 'Trade not found' });
        return;
      }
      const pnl = Number(body.pnl || 0);
      state.trades[idx] = { ...state.trades[idx], status: 'closed', closedAt: new Date().toISOString(), pnl };
      state.balance = Number((state.balance + pnl).toFixed(2));
      state.equity = state.balance;
      saveState(state);
      sendJson(res, 200, { ok: true, trade: state.trades[idx], state });
      return;
    }

    if (route === '/api/paper/reset') {
      const reset = saveState({ ...DEFAULT_PAPER_STATE, trades: [] });
      sendJson(res, 200, { ok: true, state: reset });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Paper route not found' });
  };
}
