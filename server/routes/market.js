import { sendJson } from '../utils/http.js';

const YAHOO_SYMBOL_MAP = Object.freeze({
  // Forex (28)
  EURUSD: 'EURUSD=X',
  GBPUSD: 'GBPUSD=X',
  USDJPY: 'USDJPY=X',
  USDCHF: 'USDCHF=X',
  AUDUSD: 'AUDUSD=X',
  NZDUSD: 'NZDUSD=X',
  USDCAD: 'USDCAD=X',
  EURGBP: 'EURGBP=X',
  EURJPY: 'EURJPY=X',
  EURCHF: 'EURCHF=X',
  EURAUD: 'EURAUD=X',
  EURNZD: 'EURNZD=X',
  EURCAD: 'EURCAD=X',
  GBPJPY: 'GBPJPY=X',
  GBPCHF: 'GBPCHF=X',
  GBPAUD: 'GBPAUD=X',
  GBPNZD: 'GBPNZD=X',
  GBPCAD: 'GBPCAD=X',
  AUDJPY: 'AUDJPY=X',
  AUDCHF: 'AUDCHF=X',
  AUDNZD: 'AUDNZD=X',
  AUDCAD: 'AUDCAD=X',
  NZDJPY: 'NZDJPY=X',
  NZDCHF: 'NZDCHF=X',
  NZDCAD: 'NZDCAD=X',
  CADJPY: 'CADJPY=X',
  CADCHF: 'CADCHF=X',
  CHFJPY: 'CHFJPY=X',

  // Metals & Energy (6)
  XAUUSD: 'GC=F',
  XAGUSD: 'SI=F',
  XPTUSD: 'PL=F',
  XPDUSD: 'PA=F',
  USOIL: 'CL=F',
  UKOIL: 'BZ=F',

  // Indices (10)
  US30: '^DJI',
  US100: '^NDX',
  US500: '^GSPC',
  GER40: '^GDAXI',
  UK100: '^FTSE',
  FRA40: '^FCHI',
  JP225: '^N225',
  HK50: '^HSI',
  AUS200: '^AXJO',
  DXY: 'DX-Y.NYB',

  // Crypto (9)
  BTCUSD: 'BTC-USD',
  ETHUSD: 'ETH-USD',
  SOLUSD: 'SOL-USD',
  XRPUSD: 'XRP-USD',
  BNBUSD: 'BNB-USD',
  ADAUSD: 'ADA-USD',
  LTCUSD: 'LTC-USD',
  DOGEUSD: 'DOGE-USD',
  AVAXUSD: 'AVAX-USD',
});

const TIMEFRAME_MAP = Object.freeze({
  M1: { interval: '1m', range: '1d' },
  M5: { interval: '5m', range: '5d' },
  M15: { interval: '15m', range: '5d' },
  M30: { interval: '30m', range: '5d' },
  H1: { interval: '60m', range: '1mo' },
  H4: { interval: '60m', range: '3mo', aggregate: 4 },
  D1: { interval: '1d', range: '1y' },
  W1: { interval: '1wk', range: '5y' },
});

export function mapToYahooSymbol(symbolId) {
  const key = String(symbolId || '').trim().toUpperCase();
  return YAHOO_SYMBOL_MAP[key] || null;
}

export function normalizeYahooCandles(payload, { limit = 180, aggregate = 1 } = {}) {
  const result = payload?.chart?.result?.[0];
  if (!result) return { price: null, candles: [] };

  const timestamps = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};
  const opens = quote.open || [];
  const highs = quote.high || [];
  const lows = quote.low || [];
  const closes = quote.close || [];

  const raw = [];
  for (let i = 0; i < timestamps.length; i += 1) {
    const o = opens[i];
    const h = highs[i];
    const l = lows[i];
    const c = closes[i];
    if (o == null || h == null || l == null || c == null) continue;
    raw.push({
      time: timestamps[i] * 1000,
      open: o,
      high: h,
      low: l,
      close: c,
    });
  }

  let candles = raw;
  if (aggregate > 1) {
    candles = [];
    for (let i = 0; i < raw.length; i += aggregate) {
      const slice = raw.slice(i, i + aggregate);
      if (!slice.length) continue;
      candles.push({
        time: slice[0].time,
        open: slice[0].open,
        high: Math.max(...slice.map((c) => c.high)),
        low: Math.min(...slice.map((c) => c.low)),
        close: slice[slice.length - 1].close,
      });
    }
  }

  const trimmed = candles.slice(-Math.max(10, Math.min(500, limit)));
  const lastPrice = result.meta?.regularMarketPrice ?? trimmed[trimmed.length - 1]?.close ?? null;
  return { price: lastPrice, candles: trimmed };
}

export function createMarketHandler() {
  const cache = new Map();
  const ttlMs = 15_000;

  return async function handleMarket(req, res, urlObj) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { error: 'Method Not Allowed' }, { Allow: 'GET, HEAD, OPTIONS' });
      return;
    }

    const symbolId = (urlObj.searchParams.get('symbol') || 'EURUSD').trim().toUpperCase();
    const timeframe = (urlObj.searchParams.get('timeframe') || 'M15').trim().toUpperCase();
    const limit = Math.min(500, Math.max(20, Number.parseInt(urlObj.searchParams.get('limit') || '180', 10) || 180));

    const yahooSymbol = mapToYahooSymbol(symbolId);
    if (!yahooSymbol) {
      sendJson(res, 400, { error: `Unsupported symbol: ${symbolId}` });
      return;
    }

    const tfSpec = TIMEFRAME_MAP[timeframe] || TIMEFRAME_MAP.M15;
    const cacheKey = `${symbolId}:${timeframe}:${limit}`;
    const now = Date.now();
    const cached = cache.get(cacheKey);
    if (cached && now - cached.at < ttlMs) {
      sendJson(res, 200, { ...cached.payload, cached: true });
      return;
    }

    const upstreamUrl = new URL(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}`);
    upstreamUrl.searchParams.set('interval', tfSpec.interval);
    upstreamUrl.searchParams.set('range', tfSpec.range);

    try {
      const upstream = await fetch(upstreamUrl, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0',
        },
        signal: AbortSignal.timeout(7000),
      });
      if (!upstream.ok) {
        sendJson(res, 502, { error: `Upstream HTTP ${upstream.status}`, provider: 'public' });
        return;
      }

      const data = await upstream.json();
      const { price, candles } = normalizeYahooCandles(data, { limit, aggregate: tfSpec.aggregate || 1 });
      const payload = {
        provider: 'public',
        source: 'Yahoo Finance',
        symbol: symbolId,
        upstreamSymbol: yahooSymbol,
        timeframe,
        price,
        count: candles.length,
        candles,
        cached: false,
      };

      cache.set(cacheKey, { at: now, payload });
      sendJson(res, 200, payload);
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      sendJson(res, isTimeout ? 504 : 502, {
        error: isTimeout ? 'Public feed timeout' : 'Public feed unreachable',
        provider: 'public',
      });
    }
  };
}
