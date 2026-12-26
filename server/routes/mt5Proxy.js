import { sendJson } from '../utils/http.js';

// Strict allowlist of read-only MT5 bridge endpoint prefixes.
const ALLOWED_PATH_PREFIXES = new Set([
  'health',
  'status',
  'symbols',
  'quote',
  'quotes',
  'tick',
  'ticks',
  'candle',
  'candles',
  'rate',
  'rates',
  'history-depth',
]);

/**
 * Validates and extracts the relative MT5 bridge path after /api/mt5/.
 */
export function extractMt5Subpath(pathname) {
  const prefix = '/api/mt5/';
  if (pathname === '/api/mt5') return 'health';
  if (!pathname.startsWith(prefix)) return null;

  const subpath = pathname.slice(prefix.length).replace(/^\/+/, '');
  if (!subpath || subpath.includes('..') || !/^[a-zA-Z0-9/_-]+$/.test(subpath)) {
    return null;
  }

  const segment = subpath.split('/')[0].toLowerCase();
  if (!ALLOWED_PATH_PREFIXES.has(segment)) return null;
  return subpath;
}

/**
 * Creates a read-only proxy handler for /api/mt5/* forwarding to the Windows VPS MT5 bridge.
 * Attaches X-MT5-Bridge-Key strictly server-side.
 */
export function createMt5ProxyHandler(config) {
  return async function handleMt5Proxy(req, res, urlObj) {
    // Strictly read-only proxy
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(
        res,
        405,
        { error: 'Method Not Allowed', detail: 'MT5 proxy is strictly read-only (GET/HEAD).' },
        { Allow: 'GET, HEAD, OPTIONS' }
      );
      return;
    }

    const subpath = extractMt5Subpath(urlObj.pathname);
    if (!subpath) {
      sendJson(res, 404, { error: 'MT5 endpoint not found or not allowlisted.' });
      return;
    }

    if (!config.mt5BridgeUrl) {
      sendJson(res, 503, {
        error: 'MT5 bridge not configured',
        detail: 'Set MT5_BRIDGE_URL and MT5_BRIDGE_KEY in server environment.',
        readOnly: true,
        provider: 'mt5',
      });
      return;
    }

    const targetUrl = new URL(`${config.mt5BridgeUrl}/${subpath}`);
    targetUrl.search = urlObj.search;

    const headers = {
      Accept: 'application/json',
      'X-Read-Only': 'true',
    };
    if (config.mt5BridgeKey) {
      headers['X-MT5-Bridge-Key'] = config.mt5BridgeKey;
    }

    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        signal: AbortSignal.timeout(config.mt5BridgeTimeoutMs),
      });

      const contentType = upstream.headers.get('content-type') || 'application/json; charset=utf-8';
      const body = req.method === 'HEAD' ? Buffer.alloc(0) : Buffer.from(await upstream.arrayBuffer());

      res.writeHead(upstream.status, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
        'X-Proxy-Source': 'mt5-bridge',
        'Content-Length': body.length,
      });
      res.end(body);
    } catch (error) {
      const isTimeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      sendJson(res, isTimeout ? 504 : 502, {
        error: isTimeout ? 'MT5 bridge timeout' : 'MT5 bridge unreachable',
        detail: 'Upstream Windows VPS bridge did not respond in time.',
        provider: 'mt5',
      });
    }
  };
}
