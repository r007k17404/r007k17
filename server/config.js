import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');

export function loadEnvFile(envPath = path.join(ROOT_DIR, '.env')) {
  if (!fs.existsSync(envPath)) return false;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const clean = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
    const eqIndex = clean.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = clean.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    if (Object.prototype.hasOwnProperty.call(process.env, key)) continue;

    let value = clean.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
  return true;
}

function parseIntEnv(name, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function parseListEnv(name, fallback = []) {
  const raw = process.env[name];
  if (!raw || !raw.trim()) return fallback;
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

export function loadJsonConfig(filename) {
  const fullPath = path.join(ROOT_DIR, 'config', filename);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

export function loadConfig() {
  loadEnvFile();

  const port = parseIntEnv('PORT', 3000, { min: 1, max: 65535 });
  const host = process.env.HOST?.trim() || '127.0.0.1';
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  const logLevel = process.env.LOG_LEVEL?.trim() || 'info';

  const allowedOrigins = parseListEnv('ALLOWED_ORIGINS', [
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
  ]);

  const providerDefaults = loadJsonConfig('providers.defaults.json');
  const marketConfig = loadJsonConfig('markets.json');
  const biquoteDefaults = providerDefaults.providers?.biquote || {};

  const biquoteRestBaseUrl = (
    process.env.R007K17_BIQUOTE_REST_BASE_URL ||
    process.env.BIQUOTE_BASE_URL ||
    biquoteDefaults.restBaseUrl ||
    'https://biquote.io/api'
  ).trim().replace(/\/+$/, '');

  const biquoteSignalRHubUrl = (
    process.env.R007K17_BIQUOTE_SIGNALR_HUB_URL ||
    biquoteDefaults.signalRHubUrl ||
    'https://biquote.io/hubs/tick'
  ).trim();

  const defaultSymbol = (
    process.env.R007K17_DEFAULT_SYMBOL ||
    process.env.PUBLIC_DEFAULT_SYMBOL ||
    marketConfig.defaultSymbol ||
    'BTCUSD'
  ).trim();

  return {
    port,
    host,
    nodeEnv,
    logLevel,
    isProd: nodeEnv === 'production',
    allowedOrigins,
    rateLimitWindowMs: parseIntEnv('RATE_LIMIT_WINDOW_MS', 60_000, { min: 1000 }),
    rateLimitMaxRequests: parseIntEnv('RATE_LIMIT_MAX_REQUESTS', 600, { min: 10 }),

    // Server-side secrets (NEVER sent to clients)
    mt5BridgeUrl: (
      process.env.MT5_BRIDGE_URL ||
      process.env.R007K17_MT5_API_URL ||
      ''
    ).trim().replace(/\/+$/, ''),
    mt5BridgeKey: (process.env.MT5_BRIDGE_KEY || '').trim(),
    mt5BridgeTimeoutMs: parseIntEnv('MT5_BRIDGE_TIMEOUT_MS', 10_000, { min: 500, max: 30_000 }),

    fmpApiKey: (process.env.FMP_API_KEY || '').trim(),
    calendarCacheTtlMs: parseIntEnv('CALENDAR_CACHE_TTL_MS', 300_000, { min: 10_000 }),
    calendarTimezone: process.env.CALENDAR_TIMEZONE?.trim() || 'Asia/Dhaka',

    // Public Biquote + Market catalog
    biquoteRestBaseUrl,
    biquoteSignalRHubUrl,
    biquoteEnabled: true,
    defaultSymbol,
    marketConfig,
  };
}

/**
 * Returns exact public runtime config expected by the original R007K17 Terminal
 * (window.R007K17_CONFIG). NEVER includes server-side secrets.
 */
export function getPublicRuntimeConfig(config) {
  const marketConfig = config.marketConfig || loadJsonConfig('markets.json');
  return {
    schemaVersion: 1,
    development: !config.isProd,
    providers: {
      biquote: {
        restBaseUrl: config.biquoteRestBaseUrl || 'https://biquote.io/api',
        signalRHubUrl: config.biquoteSignalRHubUrl || 'https://biquote.io/hubs/tick',
      },
      mt5: {
        apiBaseUrl: '/api/mt5',
        readOnly: true,
        configured: Boolean(config.mt5BridgeUrl),
      },
    },
    defaultSymbol: config.defaultSymbol || marketConfig.defaultSymbol || 'BTCUSD',
    timeframes: marketConfig.timeframes || {},
    markets: marketConfig.markets || [],
  };
}

export function renderRuntimeJs(config) {
  const payload = JSON.stringify(getPublicRuntimeConfig(config));
  return `window.R007K17_CONFIG = ${payload};\n`;
}
