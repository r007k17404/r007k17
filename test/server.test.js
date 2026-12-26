import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getPublicRuntimeConfig, ROOT_DIR } from '../server/config.js';
import { createAppServer } from '../server/index.js';
import { formatToBst, parseRssItems } from '../server/routes/calendar.js';
import { extractMt5Subpath } from '../server/routes/mt5Proxy.js';
import { createRateLimiter, isOriginAllowed } from '../server/utils/http.js';

test('config/markets.json contains 53 verified symbol mappings', () => {
  const markets = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'config', 'markets.json'), 'utf8'));
  assert.equal(Array.isArray(markets.markets), true);
  assert.equal(markets.markets.length, 53);
});

test('getPublicRuntimeConfig matches R007K17_CONFIG schema and hides secrets', () => {
  const markets = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'config', 'markets.json'), 'utf8'));
  const pub = getPublicRuntimeConfig({
    isProd: false,
    biquoteRestBaseUrl: 'https://biquote.io/api',
    biquoteSignalRHubUrl: 'https://biquote.io/hubs/tick',
    mt5BridgeUrl: 'http://127.0.0.1:8787',
    mt5BridgeKey: 'TOP_SECRET_MT5',
    fmpApiKey: 'TOP_SECRET_FMP',
    defaultSymbol: 'BTCUSD',
    marketConfig: markets,
  });
  const text = JSON.stringify(pub);
  assert.equal(text.includes('TOP_SECRET_MT5'), false);
  assert.equal(text.includes('TOP_SECRET_FMP'), false);
  assert.equal(pub.providers.mt5.readOnly, true);
  assert.equal(pub.providers.mt5.configured, true);
  assert.equal(pub.markets.length, 53);
});

test('extractMt5Subpath allows exact read-only GET routes and connect/disconnect POST only', () => {
  assert.equal(extractMt5Subpath('/api/mt5/status', 'GET'), 'status');
  assert.equal(extractMt5Subpath('/api/mt5/tick', 'GET'), 'tick');
  assert.equal(extractMt5Subpath('/api/mt5/candles', 'GET'), 'candles');
  assert.equal(extractMt5Subpath('/api/mt5/history-depth', 'GET'), 'history-depth');
  assert.equal(extractMt5Subpath('/api/mt5/connect', 'POST'), 'connect');
  assert.equal(extractMt5Subpath('/api/mt5/disconnect', 'POST'), 'disconnect');
  assert.equal(extractMt5Subpath('/api/mt5/order', 'POST'), null);
  assert.equal(extractMt5Subpath('/api/mt5/candles', 'POST'), null);
  assert.equal(extractMt5Subpath('/api/mt5/../etc/passwd', 'GET'), null);
});

test('rate limiter and origin checks enforce security rules', () => {
  const check = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });
  assert.equal(check('ip').allowed, true);
  assert.equal(check('ip').allowed, true);
  assert.equal(check('ip').allowed, false);
  assert.equal(isOriginAllowed('https://a.test', ['https://a.test']), true);
  assert.equal(isOriginAllowed('https://bad.test', ['https://a.test']), false);
});

test('formatToBst and parseRssItems emit exact calendar_service.py fields', () => {
  const bst = formatToBst('2026-12-26T12:00:00.000Z');
  assert.equal(bst.labelBst, '2026-12-26 18:00 BST (UTC+6)');

  const xml = `
    <rss><channel><item>
      <title>FOMC Monetary Policy Statement</title>
      <pubDate>Sat, 26 Dec 2026 12:00:00 GMT</pubDate>
      <link>https://www.federalreserve.gov/example</link>
    </item></channel></rss>`;
  const items = parseRssItems(xml, { name: 'Fed Monetary (FOMC)', currency: 'USD' });
  assert.equal(items.length, 1);
  assert.equal(items[0].impact, 'High');
  assert.equal(items[0].time_bst, '2026-12-26 18:00 BST (UTC+6)');
  assert.equal(Array.isArray(items[0].related_pairs), true);
});

test('HTTP server serves original UI, R007K17_CONFIG, paper API, and blocks order POST', async () => {
  const markets = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'config', 'markets.json'), 'utf8'));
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
    mt5BridgeKey: 'SECRET_KEY',
    mt5BridgeTimeoutMs: 1000,
    fmpApiKey: 'SECRET_FMP',
    calendarCacheTtlMs: 60_000,
    calendarTimezone: 'Asia/Dhaka',
    biquoteRestBaseUrl: 'https://biquote.io/api',
    biquoteSignalRHubUrl: 'https://biquote.io/hubs/tick',
    biquoteEnabled: true,
    defaultSymbol: 'BTCUSD',
    marketConfig: markets,
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const rt = await fetch(`${base}/config/runtime.js`);
    assert.equal(rt.status, 200);
    const rtText = await rt.text();
    assert.equal(rtText.includes('window.R007K17_CONFIG ='), true);
    assert.equal(rtText.includes('SECRET_KEY'), false);

    const html = await fetch(`${base}/`);
    assert.equal(html.status, 200);
    assert.match(await html.text(), /chart-component\.js/);

    const paper = await fetch(`${base}/api/paper/state`);
    assert.equal(paper.status, 200);
    const paperJson = await paper.json();
    assert.equal(paperJson.ok, true);
    assert.equal(paperJson.paper_only, true);

    const badPost = await fetch(`${base}/api/mt5/order`, { method: 'POST' });
    assert.equal(badPost.status, 405);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
