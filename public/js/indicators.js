/**
 * Pure zero-dependency technical indicators library.
 * Includes Double EMA (9 & 15), EMA 20/50, SMA 20, Bollinger Bands,
 * VWAP, Market Sessions (Asia/London/NY), Volume, RSI (14), MACD (12,26,9).
 */

function pickSource(candle, source = 'close') {
  if (source === 'open') return candle.open;
  if (source === 'high') return candle.high;
  if (source === 'low') return candle.low;
  if (source === 'hl2') return (candle.high + candle.low) / 2;
  if (source === 'hlc3') return (candle.high + candle.low + candle.close) / 3;
  if (source === 'ohlc4') return (candle.open + candle.high + candle.low + candle.close) / 4;
  return candle.close;
}

export function calcSMA(candles, period = 20, source = 'close') {
  const out = new Array(candles.length).fill(null);
  if (period <= 0 || candles.length < period) return out;
  let sum = 0;
  for (let i = 0; i < candles.length; i += 1) {
    sum += pickSource(candles[i], source);
    if (i >= period) sum -= pickSource(candles[i - period], source);
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function calcEMA(candles, period = 21, source = 'close') {
  const out = new Array(candles.length).fill(null);
  if (period <= 0 || candles.length < period) return out;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i += 1) sum += pickSource(candles[i], source);
  let ema = sum / period;
  out[period - 1] = ema;
  for (let i = period; i < candles.length; i += 1) {
    ema = pickSource(candles[i], source) * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

export function calcDoubleEMA(candles, { fastLength = 9, slowLength = 15, source = 'close' } = {}) {
  return {
    fast: calcEMA(candles, fastLength, source),
    slow: calcEMA(candles, slowLength, source),
  };
}

export function calcEMAFromValues(values, period = 9) {
  const out = new Array(values.length).fill(null);
  const k = 2 / (period + 1);
  const buffer = [];
  let ema = null;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (v == null) continue;
    if (ema == null) {
      buffer.push(v);
      if (buffer.length === period) {
        ema = buffer.reduce((a, b) => a + b, 0) / period;
        out[i] = ema;
      }
    } else {
      ema = v * k + ema * (1 - k);
      out[i] = ema;
    }
  }
  return out;
}

export function calcBollinger(candles, period = 20, mult = 2) {
  const mid = calcSMA(candles, period);
  const upper = new Array(candles.length).fill(null);
  const lower = new Array(candles.length).fill(null);
  for (let i = period - 1; i < candles.length; i += 1) {
    const m = mid[i];
    let variance = 0;
    for (let j = i - period + 1; j <= i; j += 1) {
      const diff = candles[j].close - m;
      variance += diff * diff;
    }
    const std = Math.sqrt(variance / period);
    upper[i] = m + mult * std;
    lower[i] = m - mult * std;
  }
  return { upper, mid, lower };
}

export function calcRSI(candles, period = 14) {
  const out = new Array(candles.length).fill(null);
  if (candles.length <= period) return out;
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i += 1) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) avgGain += diff;
    else avgLoss += -diff;
  }
  avgGain /= period;
  avgLoss /= period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < candles.length; i += 1) {
    const diff = candles[i].close - candles[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function calcMACD(candles, fast = 12, slow = 26, signalPeriod = 9) {
  const emaFast = calcEMA(candles, fast);
  const emaSlow = calcEMA(candles, slow);
  const macd = candles.map((_, i) =>
    emaFast[i] != null && emaSlow[i] != null ? emaFast[i] - emaSlow[i] : null
  );
  const signal = calcEMAFromValues(macd, signalPeriod);
  const histogram = macd.map((v, i) =>
    v != null && signal[i] != null ? v - signal[i] : null
  );
  return { macd, signal, histogram };
}

export function calcVWAP(candles) {
  const out = new Array(candles.length).fill(null);
  let cumPV = 0;
  let cumVol = 0;
  let lastDay = '';
  for (let i = 0; i < candles.length; i += 1) {
    const c = candles[i];
    const day = new Date(c.time).toISOString().slice(0, 10);
    if (day !== lastDay) {
      cumPV = 0;
      cumVol = 0;
      lastDay = day;
    }
    const typical = (c.high + c.low + c.close) / 3;
    const vol = c.volume || 1;
    cumPV += typical * vol;
    cumVol += vol;
    out[i] = cumVol > 0 ? cumPV / cumVol : typical;
  }
  return out;
}

export const DEFAULT_SESSIONS_CONFIG = Object.freeze([
  { id: 'asia', name: 'Asia', startUtc: 0, endUtc: 8, color: '#3b82f6' },
  { id: 'london', name: 'London', startUtc: 8, endUtc: 16, color: '#f59e0b' },
  { id: 'ny', name: 'New York', startUtc: 13, endUtc: 21, color: '#089981' },
]);

/**
 * Computes Asia / London / New York session high–low boxes per UTC day.
 */
export function calcSessions(candles, sessions = DEFAULT_SESSIONS_CONFIG) {
  const boxes = [];
  for (const sess of sessions) {
    const map = new Map();
    for (let i = 0; i < candles.length; i += 1) {
      const dt = new Date(candles[i].time);
      const hr = dt.getUTCHours();
      const inWindow =
        sess.startUtc < sess.endUtc
          ? hr >= sess.startUtc && hr < sess.endUtc
          : hr >= sess.startUtc || hr < sess.endUtc;
      if (!inWindow) continue;
      const dayKey = `${sess.id}:${dt.toISOString().slice(0, 10)}`;
      let box = map.get(dayKey);
      if (!box) {
        box = {
          session: sess.id,
          name: sess.name,
          color: sess.color,
          startIndex: i,
          endIndex: i,
          high: candles[i].high,
          low: candles[i].low,
        };
        map.set(dayKey, box);
      } else {
        box.endIndex = i;
        if (candles[i].high > box.high) box.high = candles[i].high;
        if (candles[i].low < box.low) box.low = candles[i].low;
      }
    }
    for (const box of map.values()) {
      if (box.endIndex >= box.startIndex) boxes.push(box);
    }
  }
  return boxes;
}

export const INDICATOR_DEFAULTS = Object.freeze({
  dema915: {
    fastLength: 9,
    slowLength: 15,
    fastColor: '#22d3ee',
    slowColor: '#f59e0b',
    opacity: 90,
    width: 2,
    style: 'solid',
    source: 'close',
  },
  ema20: { length: 20, color: '#3b82f6', opacity: 90, width: 1.5 },
  ema50: { length: 50, color: '#a855f7', opacity: 90, width: 1.5 },
  sma20: { length: 20, color: '#06b6d4', opacity: 85, width: 1.5 },
  bb: { length: 20, mult: 2, color: '#64748b', opacity: 75, width: 1 },
  vwap: { color: '#eab308', opacity: 85, width: 1.5 },
  sessions: { sessions: DEFAULT_SESSIONS_CONFIG, opacity: 14 },
  volume: { opacity: 28 },
  rsi: { length: 14, color: '#a855f7' },
  macd: { fast: 12, slow: 26, signal: 9 },
});

export const INDICATOR_CATALOG = Object.freeze([
  { id: 'dema915', label: 'Double EMA (9 & 15)', group: 'Overlay', color: '#22d3ee' },
  { id: 'ema20', label: 'EMA 20', group: 'Overlay', color: '#3b82f6' },
  { id: 'ema50', label: 'EMA 50', group: 'Overlay', color: '#a855f7' },
  { id: 'sma20', label: 'SMA 20', group: 'Overlay', color: '#06b6d4' },
  { id: 'bb', label: 'Bollinger Bands (20)', group: 'Overlay', color: '#64748b' },
  { id: 'vwap', label: 'VWAP', group: 'Overlay', color: '#eab308' },
  { id: 'sessions', label: 'Market Sessions (UTC)', group: 'Overlay', color: '#f59e0b' },
  { id: 'volume', label: 'Volume', group: 'Overlay', color: '#089981' },
  { id: 'rsi', label: 'RSI (14)', group: 'Pane', color: '#a855f7' },
  { id: 'macd', label: 'MACD (12, 26, 9)', group: 'Pane', color: '#2962ff' },
]);
