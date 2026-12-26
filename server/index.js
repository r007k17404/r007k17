import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, renderRuntimeJs, ROOT_DIR } from './config.js';
import { createCalendarHandler } from './routes/calendar.js';
import { createMarketHandler } from './routes/market.js';
import { createMt5ProxyHandler } from './routes/mt5Proxy.js';
import {
  applyCorsHeaders,
  applySecurityHeaders,
  createRateLimiter,
  getClientIp,
  safeResolve,
  sendJson,
  sendText,
} from './utils/http.js';

const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const CONFIG_DIR = path.join(ROOT_DIR, 'config');

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
});

function serveStaticFile(req, res, filePath, cacheControl = 'public, max-age=300') {
  if (!filePath || !fs.existsSync(filePath)) {
    sendJson(res, 404, { error: 'Not Found' });
    return;
  }

  let stat;
  try {
    stat = fs.statSync(filePath);
    if (!stat.isFile()) {
      sendJson(res, 404, { error: 'Not Found' });
      return;
    }
  } catch {
    sendJson(res, 404, { error: 'Not Found' });
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': ext === '.html' ? 'no-cache' : cacheControl,
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  fs.createReadStream(filePath).pipe(res);
}

export function createAppServer(config = loadConfig()) {
  const rateLimit = createRateLimiter({
    windowMs: config.rateLimitWindowMs,
    maxRequests: config.rateLimitMaxRequests,
  });
  const handleMt5Proxy = createMt5ProxyHandler(config);
  const handleCalendar = createCalendarHandler(config);
  const handleMarket = createMarketHandler();

  const server = http.createServer(async (req, res) => {
    try {
      applySecurityHeaders(res);

      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = urlObj.pathname;

      // CORS preflight & origin enforcement for API routes
      if (pathname.startsWith('/api/')) {
        const corsOk = applyCorsHeaders(req, res, config.allowedOrigins);
        if (!corsOk) {
          sendJson(res, 403, { error: 'Origin not allowed' });
          return;
        }
        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        const clientIp = getClientIp(req);
        const limitResult = rateLimit(clientIp);
        res.setHeader('X-RateLimit-Limit', String(limitResult.limit));
        res.setHeader('X-RateLimit-Remaining', String(limitResult.remaining));
        if (!limitResult.allowed) {
          sendJson(
            res,
            429,
            { error: 'Too Many Requests', retryAfterSec: limitResult.retryAfterSec },
            { 'Retry-After': String(limitResult.retryAfterSec) }
          );
          return;
        }
      }

      // Public runtime configuration script (NO secrets)
      if (pathname === '/config/runtime.js') {
        sendText(res, 200, renderRuntimeJs(config), 'text/javascript; charset=utf-8', {
          'Cache-Control': 'no-store',
        });
        return;
      }

      // Allowlisted public JSON configs only
      if (pathname === '/config/markets.json' || pathname === '/config/providers.defaults.json') {
        serveStaticFile(req, res, safeResolve(CONFIG_DIR, path.basename(pathname)), 'public, max-age=60');
        return;
      }

      // Health endpoint
      if (pathname === '/api/health') {
        sendJson(res, 200, {
          status: 'ok',
          uptimeSec: Math.round(process.uptime()),
          node: process.version,
          env: config.nodeEnv,
          timezone: config.calendarTimezone,
          providers: {
            mt5Configured: Boolean(config.mt5BridgeUrl),
            biquoteEnabled: config.biquoteEnabled,
            fmpConfigured: Boolean(config.fmpApiKey),
          },
        });
        return;
      }

      // Read-only MT5 bridge proxy
      if (pathname === '/api/mt5' || pathname.startsWith('/api/mt5/')) {
        await handleMt5Proxy(req, res, urlObj);
        return;
      }

      // Public market candles fallback (Yahoo Finance proxy, no API key required)
      if (pathname === '/api/market/candles') {
        await handleMarket(req, res, urlObj);
        return;
      }

      // Economic calendar (FMP + Fed/BoE/BoJ RSS in BST UTC+6)
      if (pathname === '/api/calendar') {
        await handleCalendar(req, res, urlObj);
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'API route not found' });
        return;
      }

      // Static files from public/
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { error: 'Method Not Allowed' }, { Allow: 'GET, HEAD' });
        return;
      }

      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const resolved = safeResolve(PUBLIC_DIR, relPath);
      if (resolved && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        serveStaticFile(req, res, resolved);
        return;
      }

      // Fallback to index.html for extension-less SPA routes
      if (!path.extname(relPath)) {
        serveStaticFile(req, res, path.join(PUBLIC_DIR, 'index.html'));
        return;
      }

      sendJson(res, 404, { error: 'Not Found' });
    } catch (error) {
      if (config.logLevel !== 'silent') {
        console.error('[server] unhandled error:', error);
      }
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'Internal Server Error' });
      }
    }
  });

  return server;
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const config = loadConfig();
  const server = createAppServer(config);

  server.listen(config.port, config.host, () => {
    console.log(
      `[${config.publicAppName}] listening on http://${config.host}:${config.port} (Node ${process.version}, ${config.nodeEnv})`
    );
  });

  const shutdown = (signal) => {
    console.log(`[server] received ${signal}, shutting down...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
