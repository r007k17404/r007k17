/**
 * Pure zero-dependency technical indicators library.
 * Returns arrays aligned to candle indices (null where undefined).
 */

export function calcSMA(candles, period = 20) {
  const out = new Array(candles.length).fill(null);
  if (period <= 0 || candles.length < period) return out;
  let sum = 0;
  for (let i = 0; i < candles.length; i += 1) {
    sum += candles[i].close;
    if (i >= period) sum -= candles[i - period].close;
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function calcEMA(candles, period = 21) {
  const out = new Array(candles.length).fill(null);
  if (period <= 0 || candles.length < period) return out;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i += 1) sum += candles[i].close;
  let ema = sum / period;
  out[period - 1] = ema;
  for (let i = period; i < candles.length; i += 1) {
    ema = candles[i].close * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

export function calcEMAFromValues(values, period = 9) {
  const out = new Array(values.length).fill(null);
  const k = 2 / (period + 1);
  let buffer = [];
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

export const INDICATOR_CATALOG = Object.freeze([
  { id: 'ema9', label: 'EMA 9', group: 'Overlay', color: '#f59e0b' },
  { id: 'ema21', label: 'EMA 21', group: 'Overlay', color: '#3b82f6' },
  { id: 'sma20', label: 'SMA 20', group: 'Overlay', color: '#06b6d4' },
  { id: 'sma50', label: 'SMA 50', group: 'Overlay', color: '#a855f7' },
  { id: 'ema200', label: 'EMA 200', group: 'Overlay', color: '#f97316' },
  { id: 'bb', label: 'Bollinger Bands (20, 2)', group: 'Overlay', color: '#64748b' },
  { id: 'vwap', label: 'VWAP', group: 'Overlay', color: '#eab308' },
  { id: 'volume', label: 'Volume', group: 'Overlay', color: '#089981' },
  { id: 'rsi', label: 'RSI (14)', group: 'Pane', color: '#a855f7' },
  { id: 'macd', label: 'MACD (12, 26, 9)', group: 'Pane', color: '#2962ff' },
]);
