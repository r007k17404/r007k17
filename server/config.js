import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Lightweight zero-dependency .env loader.
 * Does not override variables already present in process.env.
 */
export function loadEnvFile(envPath = path.join(ROOT_DIR, '.env')) {
  if (!fs.existsSync(envPath)) return false;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    if (Object.prototype.hasOwnProperty.call(process.env, key)) continue;

    let value = trimmed.slice(eqIndex + 1).trim();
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

function parseBoolEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  return /^(1|true|yes|on)$/i.test(raw.trim());
}

function parseListEnv(name, fallback = []) {
  const raw = process.env[name];
  if (!raw || !raw.trim()) return fallback;
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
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

  return {
    port,
    host,
    nodeEnv,
    logLevel,
    isProd: nodeEnv === 'production',
    allowedOrigins,
    rateLimitWindowMs: parseIntEnv('RATE_LIMIT_WINDOW_MS', 60_000, { min: 1000 }),
    rateLimitMaxRequests: parseIntEnv('RATE_LIMIT_MAX_REQUESTS', 120, { min: 10 }),

    // Server-side secrets (NEVER sent to clients)
    mt5BridgeUrl: (process.env.MT5_BRIDGE_URL || '').trim().replace(/\/+$/, ''),
    mt5BridgeKey: (process.env.MT5_BRIDGE_KEY || '').trim(),
    mt5BridgeTimeoutMs: parseIntEnv('MT5_BRIDGE_TIMEOUT_MS', 5000, { min: 500, max: 30_000 }),

    fmpApiKey: (process.env.FMP_API_KEY || '').trim(),
    calendarCacheTtlMs: parseIntEnv('CALENDAR_CACHE_TTL_MS', 300_000, { min: 10_000 }),
    calendarTimezone: process.env.CALENDAR_TIMEZONE?.trim() || 'Asia/Dhaka',

    // Biquote configuration
    biquoteBaseUrl: (process.env.BIQUOTE_BASE_URL || '').trim().replace(/\/+$/, ''),
    biquoteEnabled: parseBoolEnv('BIQUOTE_ENABLED', true),

    // Public defaults
    publicAppName: process.env.PUBLIC_APP_NAME?.trim() || 'R007K17 Terminal',
    publicDefaultSymbol: process.env.PUBLIC_DEFAULT_SYMBOL?.trim() || 'EURUSD',
    publicDefaultTimeframe: process.env.PUBLIC_DEFAULT_TIMEFRAME?.trim() || 'M15',
    publicHistoryLimit: parseIntEnv('PUBLIC_HISTORY_LIMIT', 500, { min: 50, max: 5000 }),
  };
}

/**
 * Returns ONLY public, non-secret runtime config safe for browser exposure.
 */
export function getPublicRuntimeConfig(config) {
  return {
    appName: config.publicAppName,
    defaultSymbol: config.publicDefaultSymbol,
    defaultTimeframe: config.publicDefaultTimeframe,
    historyLimit: config.publicHistoryLimit,
    timezone: config.calendarTimezone,
    timezoneLabel: 'BST (UTC+6)',
    endpoints: {
      health: '/api/health',
      mt5: '/api/mt5',
      calendar: '/api/calendar',
      markets: '/config/markets.json',
      providerDefaults: '/config/providers.defaults.json',
    },
    providers: {
      mt5Configured: Boolean(config.mt5BridgeUrl),
      biquoteEnabled: config.biquoteEnabled,
      biquoteBaseUrl: config.biquoteBaseUrl,
    },
    calendar: {
      fmpConfigured: Boolean(config.fmpApiKey),
      feeds: ['FMP', 'Fed RSS', 'BoE RSS', 'BoJ RSS'],
    },
  };
}

export function renderRuntimeJs(config) {
  const payload = JSON.stringify(getPublicRuntimeConfig(config), null, 2);
  return `// Auto-generated public runtime config (no secrets exposed)\nwindow.__APP_CONFIG__ = Object.freeze(${payload});\n`;
}
