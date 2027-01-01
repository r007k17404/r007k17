import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadConfig, renderRuntimeJs, ROOT_DIR } from './config.js';
import { createAuthHandler } from './routes/auth.js';
import { createCalendarService } from './routes/calendar.js';
import { createMarketHandler } from './routes/market.js';
import { createMt5ProxyHandler } from './routes/mt5Proxy.js';
import { createOrderFlowHandler } from './routes/orderflow.js';
import { createPaperHandler } from './routes/paper.js';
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

function serveStaticFile(req, res, filePath, cacheControl = 'no-store') {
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
    'Cache-Control': cacheControl,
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
  const handleAuth = createAuthHandler();
  const handleMt5Proxy = createMt5ProxyHandler(config);
  const calendarSvc = createCalendarService(config);
  const handleMarket = createMarketHandler();
  const handleOrderFlow = createOrderFlowHandler();
  const handlePaper = createPaperHandler();

  const server = http.createServer(async (req, res) => {
    try {
      applySecurityHeaders(res);

      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = urlObj.pathname;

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

        const limitResult = rateLimit(getClientIp(req));
        res.setHeader('X-RateLimit-Limit', String(limitResult.limit));
        res.setHeader('X-RateLimit-Remaining', String(limitResult.remaining));
        if (!limitResult.allowed) {
          sendJson(res, 429, { error: 'Too Many Requests', retryAfterSec: limitResult.retryAfterSec });
          return;
        }
      }

      if (pathname === '/config/runtime.js') {
        sendText(res, 200, renderRuntimeJs(config), 'application/javascript; charset=utf-8', {
          'Cache-Control': 'no-store',
        });
        return;
      }

      if (pathname === '/config/markets.json' || pathname === '/config/providers.defaults.json') {
        serveStaticFile(req, res, safeResolve(CONFIG_DIR, path.basename(pathname)), 'public, max-age=60');
        return;
      }

      if (pathname === '/api/health' || pathname === '/__dev/health') {
        sendJson(res, 200, {
          ok: true,
          status: 'ok',
          uptimeSec: Math.round(process.uptime()),
          node: process.version,
          env: config.nodeEnv,
          timezone: config.calendarTimezone,
          readOnly: true,
          providers: {
            mt5Configured: Boolean(config.mt5BridgeUrl),
            biquoteEnabled: true,
            fmpConfigured: Boolean(config.fmpApiKey),
          },
        });
        return;
      }

      if (pathname === '/api/mt5' || pathname.startsWith('/api/mt5/')) {
        await handleMt5Proxy(req, res, urlObj);
        return;
      }

      if (pathname === '/api/market/candles') {
        await handleMarket(req, res, urlObj);
        return;
      }

      if (pathname === '/api/calendar') {
        await calendarSvc.handleCalendar(req, res, urlObj);
        return;
      }

      if (pathname === '/api/news') {
        const refresh = ['1', 'true', 'yes'].includes((urlObj.searchParams.get('refresh') || '').toLowerCase());
        const cal = await calendarSvc.getCalendar({ forceRefresh: refresh });
        const sym = (urlObj.searchParams.get('symbol') || '').toUpperCase();
        const filtered = sym
          ? cal.events.filter((e) => !e.related_pairs?.length || e.related_pairs.includes(sym))
          : cal.events;
        sendJson(res, 200, {
          ok: true,
          symbol: sym || null,
          updated_at_bst: cal.updated_at_bst,
          count: filtered.length,
          items: filtered,
          calendar: cal,
        });
        return;
      }

      if (pathname.startsWith('/api/auth/')) {
        await handleAuth(req, res, urlObj);
        return;
      }

      if (pathname.startsWith('/api/orderflow/')) {
        await handleOrderFlow(req, res, urlObj);
        return;
      }

      if (pathname.startsWith('/api/paper/')) {
        await handlePaper(req, res, urlObj);
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { ok: false, error: 'API route not found' });
        return;
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { error: 'Method Not Allowed' }, { Allow: 'GET, HEAD' });
        return;
      }

      if (pathname === '/home' || pathname === '/home/') {
        serveStaticFile(req, res, path.join(PUBLIC_DIR, 'home.html'));
        return;
      }

      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const resolved = safeResolve(PUBLIC_DIR, relPath);
      if (resolved && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        serveStaticFile(req, res, resolved);
        return;
      }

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
  const rawPort = process.env.PORT?.trim();
  const isSocketPath = rawPort && !/^\d+$/.test(rawPort);

  const onListening = () => {
    const target = isSocketPath ? rawPort : `http://${config.host}:${config.port}`;
    console.log(
      `[R007K17 Trading Terminal] listening on ${target} (Node ${process.version}, ${config.nodeEnv})`
    );
  };

  if (isSocketPath) {
    server.listen(rawPort, onListening);
  } else {
    const listenHost = process.env.HOST?.trim() || (config.isProd ? undefined : config.host);
    if (listenHost) server.listen(config.port, listenHost, onListening);
    else server.listen(config.port, onListening);
  }

  const shutdown = (signal) => {
    console.log(`[server] received ${signal}, shutting down...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
