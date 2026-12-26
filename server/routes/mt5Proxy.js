import { sendJson } from '../utils/http.js';

const ALLOWED_GET_PREFIXES = new Set([
  'health',
  'status',
  'symbols',
  'tick',
  'ticks',
  'quote',
  'quotes',
  'candle',
  'candles',
  'rate',
  'rates',
  'history-depth',
]);

// Connection-management only (strictly NO order execution)
const ALLOWED_POST_PREFIXES = new Set(['connect', 'disconnect']);

export function extractMt5Subpath(pathname, method = 'GET') {
  if (pathname === '/api/mt5') return 'health';
  const prefix = '/api/mt5/';
  if (!pathname.startsWith(prefix)) return null;

  const subpath = pathname.slice(prefix.length).replace(/^\/+/, '');
  if (!subpath || subpath.includes('..') || !/^[a-zA-Z0-9/_-]+$/.test(subpath)) {
    return null;
  }

  const segment = subpath.split('/')[0].toLowerCase();
  if (method === 'POST') {
    return ALLOWED_POST_PREFIXES.has(segment) ? subpath : null;
  }
  return ALLOWED_GET_PREFIXES.has(segment) ? subpath : null;
}

export function createMt5ProxyHandler(config) {
  return async function handleMt5Proxy(req, res, urlObj) {
    const method = req.method || 'GET';
    if (!['GET', 'HEAD', 'POST'].includes(method)) {
      sendJson(res, 405, { ok: false, message: 'Method Not Allowed' }, { Allow: 'GET, HEAD, POST, OPTIONS' });
      return;
    }

    const subpath = extractMt5Subpath(urlObj.pathname, method);
    if (!subpath) {
      sendJson(res, method === 'POST' ? 405 : 404, {
        ok: false,
        message: 'MT5 endpoint not allowed or read-only',
      });
      return;
    }

    if (!config.mt5BridgeUrl) {
      sendJson(res, 503, {
        ok: false,
        error: 'MT5 bridge not configured',
        detail: 'Set MT5_BRIDGE_URL and MT5_BRIDGE_KEY in server environment.',
        readOnly: true,
        provider: 'mt5',
      });
      return;
    }

    // Map /tick -> /quote and /connect|/disconnect -> /status safely
    const upstreamPath =
      subpath === 'tick' ? 'quote' :
      (subpath === 'connect' || subpath === 'disconnect') ? 'status' :
      subpath;
    const targetUrl = new URL(`${config.mt5BridgeUrl}/${upstreamPath}`);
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
        method: method === 'POST' ? 'GET' : method,
        headers,
        signal: AbortSignal.timeout(config.mt5BridgeTimeoutMs),
      });

      const contentType = upstream.headers.get('content-type') || 'application/json; charset=utf-8';
      const body = method === 'HEAD' ? Buffer.alloc(0) : Buffer.from(await upstream.arrayBuffer());

      // Pass through real account_type/server/company on connect/disconnect
      if (method === 'POST' && (subpath === 'connect' || subpath === 'disconnect')) {
        let data = {};
        try {
          data = JSON.parse(body.toString('utf8'));
        } catch { /* ignore */ }
        if (subpath === 'disconnect') {
          sendJson(res, 200, {
            ok: true,
            connected: false,
            account_type: 'NOT CONFIRMED',
            message: 'Disconnected by user',
            readOnly: true,
            provider: 'mt5',
          });
          return;
        }
        sendJson(res, upstream.status, data);
        return;
      }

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
        ok: false,
        error: isTimeout ? 'MT5 bridge timeout' : 'MT5 bridge unreachable',
        detail: 'Upstream Windows VPS bridge did not respond in time.',
        provider: 'mt5',
      });
    }
  };
}
