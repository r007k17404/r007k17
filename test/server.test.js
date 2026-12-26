import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getPublicRuntimeConfig, ROOT_DIR } from '../server/config.js';
import { createAppServer } from '../server/index.js';
import { formatToBst, parseRssItems } from '../server/routes/calendar.js';
import { mapToYahooSymbol, normalizeYahooCandles } from '../server/routes/market.js';
import { extractMt5Subpath } from '../server/routes/mt5Proxy.js';
import { createRateLimiter, isOriginAllowed } from '../server/utils/http.js';
import { DRAWING_CATEGORIES, DRAWING_TOOLS, GLOBAL_TIMEZONES } from '../public/js/drawing-catalog.js';
import { calcDoubleEMA, calcSessions } from '../public/js/indicators.js';

test('config/markets.json contains 53 symbol mappings', () => {
  const markets = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'config', 'markets.json'), 'utf8'));
  assert.equal(Array.isArray(markets.symbols), true);
  assert.equal(markets.symbols.length, 53);
});

test('getPublicRuntimeConfig never exposes server-side secrets', () => {
  const publicCfg = getPublicRuntimeConfig({
    publicAppName: 'Test App',
    publicDefaultSymbol: 'EURUSD',
    publicDefaultTimeframe: 'M15',
    publicHistoryLimit: 500,
    calendarTimezone: 'Asia/Dhaka',
    mt5BridgeUrl: 'https://vps.example.com',
    mt5BridgeKey: 'SUPER_SECRET_MT5_KEY',
    fmpApiKey: 'SUPER_SECRET_FMP_KEY',
    biquoteEnabled: true,
    biquoteBaseUrl: '',
  });
  const serialized = JSON.stringify(publicCfg);
  assert.equal(serialized.includes('SUPER_SECRET_MT5_KEY'), false);
  assert.equal(serialized.includes('SUPER_SECRET_FMP_KEY'), false);
  assert.equal(publicCfg.providers.mt5Configured, true);
  assert.equal(publicCfg.calendar.fmpConfigured, true);
});

test('drawing catalog contains all 94 tools across 8 categories and 35 timezones', () => {
  assert.equal(DRAWING_CATEGORIES.length, 8);
  assert.equal(DRAWING_TOOLS.length, 94);
  assert.equal(GLOBAL_TIMEZONES.length, 35);
});

test('dema915 and sessions indicators calculate accurately', () => {
  const sample = Array.from({ length: 30 }, (_, i) => ({
    time: Date.UTC(2026, 11, 26, i % 24, 0, 0),
    open: 1.0 + i * 0.001,
    high: 1.002 + i * 0.001,
    low: 0.999 + i * 0.001,
    close: 1.001 + i * 0.001,
    volume: 100,
  }));
  const dema = calcDoubleEMA(sample, { fastLength: 9, slowLength: 15 });
  assert.ok(dema.fast[29] > dema.slow[29]);
  const boxes = calcSessions(sample);
  assert.ok(boxes.length >= 3);
});

test('extractMt5Subpath allows read-only allowlisted paths and blocks traversal', () => {
  assert.equal(extractMt5Subpath('/api/mt5'), 'health');
  assert.equal(extractMt5Subpath('/api/mt5/quote'), 'quote');
  assert.equal(extractMt5Subpath('/api/mt5/candles'), 'candles');
  assert.equal(extractMt5Subpath('/api/mt5/history-depth'), 'history-depth');
  assert.equal(extractMt5Subpath('/api/mt5/order'), null);
  assert.equal(extractMt5Subpath('/api/mt5/../etc/passwd'), null);
});

test('rate limiter enforces maxRequests per window', () => {
  const check = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });
  assert.equal(check('1.2.3.4').allowed, true);
  assert.equal(check('1.2.3.4').allowed, true);
  assert.equal(check('1.2.3.4').allowed, false);
});

test('isOriginAllowed checks configured origins strictly', () => {
  assert.equal(isOriginAllowed(undefined, ['https://a.test']), true);
  assert.equal(isOriginAllowed('https://a.test', ['https://a.test']), true);
  assert.equal(isOriginAllowed('https://evil.test', ['https://a.test']), false);
});

test('formatToBst converts UTC timestamps to UTC+6 (Asia/Dhaka)', () => {
  const result = formatToBst('2026-12-26T12:00:00.000Z');
  assert.equal(result.dateBst, '2026-12-26');
  assert.equal(result.timeBst, '18:00');
  assert.equal(result.labelBst, '2026-12-26 18:00 BST');
});

test('parseRssItems extracts central bank feed entries', () => {
  const sampleXml = `
    <rss><channel>
      <item>
        <title>FOMC Monetary Policy Statement</title>
        <pubDate>Sat, 26 Dec 2026 12:00:00 GMT</pubDate>
        <link>https://www.federalreserve.gov/example</link>
        <description>Decision summary</description>
      </item>
    </channel></rss>`;
  const items = parseRssItems(sampleXml, { id: 'fed', name: 'Federal Reserve', shortName: 'Fed', currency: 'USD' });
  assert.equal(items.length, 1);
  assert.equal(items[0].source, 'Fed');
  assert.equal(items[0].impact, 'high');
  assert.equal(items[0].timeBst, '18:00');
});

test('mapToYahooSymbol maps all 53 symbols in config/markets.json', () => {
  const markets = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'config', 'markets.json'), 'utf8'));
  for (const sym of markets.symbols) {
    assert.ok(mapToYahooSymbol(sym.id), `Missing Yahoo mapping for ${sym.id}`);
  }
  assert.equal(mapToYahooSymbol('UNKNOWN_SYMBOL'), null);
});

test('normalizeYahooCandles filters nulls and aggregates H4 candles', () => {
  const sample = {
    chart: {
      result: [
        {
          meta: { regularMarketPrice: 1.09 },
          timestamp: [100, 200, 300, 400],
          indicators: {
            quote: [
              {
                open: [1.0, 1.1, 1.2, 1.3],
                high: [1.2, 1.4, 1.5, 1.6],
                low: [0.9, 1.0, 1.1, 1.2],
                close: [1.1, 1.2, 1.3, 1.4],
              },
            ],
          },
        },
      ],
    },
  };
  const agg = normalizeYahooCandles(sample, { limit: 10, aggregate: 2 });
  assert.equal(agg.candles.length, 2);
  assert.equal(agg.candles[0].high, 1.4);
  assert.equal(agg.candles[0].close, 1.2);
  assert.equal(agg.price, 1.09);
});

test('HTTP server serves health, runtime.js, static HTML, and blocks POST to /api/mt5/*', async () => {
  const server = createAppServer({
    port: 0,
    host: '127.0.0.1',
    nodeEnv: 'test',
    logLevel: 'silent',
    isProd: false,
    allowedOrigins: ['http://127.0.0.1'],
    rateLimitWindowMs: 60_000,
    rateLimitMaxRequests: 100,
    mt5BridgeUrl: '',
    mt5BridgeKey: 'TOP_SECRET',
    mt5BridgeTimeoutMs: 1000,
    fmpApiKey: 'TOP_SECRET_FMP',
    calendarCacheTtlMs: 60_000,
    calendarTimezone: 'Asia/Dhaka',
    biquoteBaseUrl: '',
    biquoteEnabled: true,
    publicAppName: 'R007K17 Terminal',
    publicDefaultSymbol: 'EURUSD',
    publicDefaultTimeframe: 'M15',
    publicHistoryLimit: 500,
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok');

    const runtimeRes = await fetch(`${base}/config/runtime.js`);
    assert.equal(runtimeRes.status, 200);
    const runtimeJs = await runtimeRes.text();
    assert.equal(runtimeJs.includes('TOP_SECRET'), false);
    assert.equal(runtimeJs.includes('window.__APP_CONFIG__'), true);

    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    assert.match(await htmlRes.text(), /<!DOCTYPE html>/i);

    const mt5PostRes = await fetch(`${base}/api/mt5/quote?symbol=EURUSD`, { method: 'POST' });
    assert.equal(mt5PostRes.status, 405);

    const mt5UnconfiguredRes = await fetch(`${base}/api/mt5/health`);
    assert.equal(mt5UnconfiguredRes.status, 503);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
