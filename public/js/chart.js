import {
  calcBollinger,
  calcEMA,
  calcMACD,
  calcRSI,
  calcSMA,
  calcVWAP,
} from './indicators.js';

const THEMES = Object.freeze({
  dark: {
    bg: '#0c0e12',
    grid: 'rgba(255, 255, 255, 0.045)',
    paneDivider: '#2a2e39',
    axisText: '#787b86',
    bull: '#089981',
    bear: '#f23645',
    bullAlpha: 'rgba(8, 153, 129, 0.28)',
    bearAlpha: 'rgba(242, 54, 69, 0.28)',
    line: '#2962ff',
    areaTop: 'rgba(41, 98, 255, 0.26)',
    areaBot: 'rgba(41, 98, 255, 0.01)',
    crosshair: 'rgba(149, 152, 161, 0.45)',
    tagBg: '#2a2e39',
    tagText: '#f0f3fa',
    drawing: '#2962ff',
    fib: '#f59e0b',
    rectFill: 'rgba(41, 98, 255, 0.14)',
    measureFill: 'rgba(8, 153, 129, 0.15)',
  },
  light: {
    bg: '#ffffff',
    grid: 'rgba(19, 23, 34, 0.06)',
    paneDivider: '#e0e3eb',
    axisText: '#6a6d78',
    bull: '#089981',
    bear: '#f23645',
    bullAlpha: 'rgba(8, 153, 129, 0.24)',
    bearAlpha: 'rgba(242, 54, 69, 0.24)',
    line: '#2962ff',
    areaTop: 'rgba(41, 98, 255, 0.22)',
    areaBot: 'rgba(41, 98, 255, 0.01)',
    crosshair: 'rgba(19, 23, 34, 0.35)',
    tagBg: '#131722',
    tagText: '#ffffff',
    drawing: '#2962ff',
    fib: '#d97706',
    rectFill: 'rgba(41, 98, 255, 0.12)',
    measureFill: 'rgba(8, 153, 129, 0.12)',
  },
});

const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

export function generatePreviewCandles(symbolId = 'EURUSD', count = 180, digits = 5) {
  let seed = 0;
  for (let i = 0; i < symbolId.length; i += 1) {
    seed = (seed * 31 + symbolId.charCodeAt(i)) >>> 0;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  let base = 1.072;
  if (symbolId.includes('JPY')) base = 156.4;
  else if (symbolId.startsWith('XAU')) base = 3636;
  else if (symbolId.startsWith('XAG')) base = 38.2;
  else if (symbolId.startsWith('BTC')) base = 94200;
  else if (symbolId.startsWith('ETH')) base = 3420;
  else if (symbolId.includes('OIL')) base = 70.5;
  else if (symbolId === 'US30') base = 43200;
  else if (symbolId === 'US100') base = 21500;
  else if (symbolId === 'US500') base = 6020;

  const vol = base * (digits >= 4 ? 0.0012 : 0.0028);
  const candles = [];
  const stepMs = 15 * 60_000;
  const start = Date.now() - count * stepMs;
  let price = base;

  for (let i = 0; i < count; i += 1) {
    const open = price;
    const change = (rand() - 0.49) * vol;
    const close = open + change;
    const high = Math.max(open, close) + rand() * vol * 0.55;
    const low = Math.min(open, close) - rand() * vol * 0.55;
    candles.push({
      time: start + i * stepMs,
      open: Number(open.toFixed(digits)),
      high: Number(high.toFixed(digits)),
      low: Number(low.toFixed(digits)),
      close: Number(close.toFixed(digits)),
      volume: Math.floor(80 + rand() * 520),
    });
    price = close;
  }
  return candles;
}

export class CandleChart {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.digits = options.digits ?? 5;
    this.timezone = options.timezone || 'Asia/Dhaka';
    this.themeName = options.theme || 'dark';
    this.chartType = options.chartType || 'candles';
    this.logScale = Boolean(options.logScale);
    this.activeIndicators = new Set(options.activeIndicators || ['ema21', 'volume']);
    this.onDrawingsChange = options.onDrawingsChange || (() => {});
    this.onHoverCandle = options.onHoverCandle || (() => {});

    this.candles = [];
    this.drawings = [];
    this.tool = 'select';
    this.draft = null;
    this.hover = null;
    this.livePrice = null;

    // Viewport state (supports smooth zoom & drag-pan)
    this.viewCount = 120;
    this.viewEndOffset = 0; // bars from right edge
    this.isPanning = false;
    this.panStartX = 0;
    this.panStartOffset = 0;

    this.padTop = 18;
    this.padBottom = 26;
    this.padRight = 76;
    this.padLeft = 8;

    this._bindEvents();
    this.resize();
  }

  _palette() {
    return THEMES[this.themeName] || THEMES.dark;
  }

  _bindEvents() {
    this._ro = new ResizeObserver(() => this.resize());
    if (this.canvas.parentElement) this._ro.observe(this.canvas.parentElement);

    this.canvas.addEventListener('pointerdown', (e) => {
      const pt = this._getLocalPoint(e);
      if (this.tool === 'select') {
        this.isPanning = true;
        this.panStartX = pt.x;
        this.panStartOffset = this.viewEndOffset;
        this.canvas.setPointerCapture?.(e.pointerId);
        return;
      }

      const dataPt = this._pointToData(pt);
      if (this.tool === 'hline') {
        this.drawings.push({ type: 'hline', price: dataPt.price });
        this.onDrawingsChange(this.drawings);
        this.render();
        return;
      }
      if (this.tool === 'vline') {
        this.drawings.push({ type: 'vline', index: dataPt.index });
        this.onDrawingsChange(this.drawings);
        this.render();
        return;
      }

      if (!this.draft) {
        this.draft = { type: this.tool, p1: dataPt, p2: dataPt };
      } else {
        this.draft.p2 = dataPt;
        this.drawings.push(this.draft);
        this.draft = null;
        this.onDrawingsChange(this.drawings);
      }
      this.render();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this._getLocalPoint(e);
      this.hover = pt;

      if (this.isPanning && this.tool === 'select') {
        const layout = this._layout();
        const barW = layout.main.w / Math.max(1, this._visibleSlice().items.length);
        const deltaBars = Math.round((pt.x - this.panStartX) / Math.max(1, barW));
        const maxOffset = Math.max(0, this.candles.length - 15);
        this.viewEndOffset = Math.max(0, Math.min(maxOffset, this.panStartOffset + deltaBars));
        this.render();
        return;
      }

      if (this.draft) {
        this.draft.p2 = this._pointToData(pt);
      }

      const { items, startIdx } = this._visibleSlice();
      if (items.length) {
        const layout = this._layout();
        if (pt.x >= layout.main.x && pt.x <= layout.main.x + layout.main.w) {
          const localIdx = Math.max(
            0,
            Math.min(items.length - 1, Math.floor(((pt.x - layout.main.x) / layout.main.w) * items.length))
          );
          const candle = items[localIdx];
          const prev = this.candles[startIdx + localIdx - 1];
          this.onHoverCandle(candle, prev);
        }
      }
      this.render();
    });

    const endPan = () => {
      this.isPanning = false;
    };
    this.canvas.addEventListener('pointerup', endPan);
    this.canvas.addEventListener('pointercancel', endPan);

    this.canvas.addEventListener('pointerleave', () => {
      this.hover = null;
      this.isPanning = false;
      this.onHoverCandle(null, null);
      this.render();
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (!this.candles.length) return;
        const factor = e.deltaY > 0 ? 1.15 : 0.87;
        const next = Math.round(this.viewCount * factor);
        this.viewCount = Math.max(20, Math.min(this.candles.length, next));
        this.render();
      },
      { passive: false }
    );

    this.canvas.addEventListener('dblclick', () => {
      this.resetView();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.draft) {
        this.draft = null;
        this.render();
      }
    });
  }

  setData(candles, { digits = 5, drawings = null, livePrice = null, resetZoom = false } = {}) {
    this.candles = Array.isArray(candles) ? candles : [];
    this.digits = digits;
    if (drawings !== null) this.drawings = Array.isArray(drawings) ? [...drawings] : [];
    this.livePrice = livePrice ?? this.candles[this.candles.length - 1]?.close ?? null;
    if (resetZoom) {
      this.viewCount = Math.min(120, Math.max(20, this.candles.length));
      this.viewEndOffset = 0;
    } else {
      this.viewCount = Math.max(20, Math.min(this.candles.length || 120, this.viewCount));
    }
    this.render();
  }

  setOptions({ chartType, theme, logScale, activeIndicators } = {}) {
    if (chartType) this.chartType = chartType;
    if (theme) this.themeName = theme;
    if (typeof logScale === 'boolean') this.logScale = logScale;
    if (activeIndicators) this.activeIndicators = new Set(activeIndicators);
    this.render();
  }

  setVisibleCount(count) {
    if (!this.candles.length) return;
    this.viewCount = Math.max(20, Math.min(this.candles.length, count));
    this.viewEndOffset = 0;
    this.render();
  }

  resetView() {
    this.viewCount = Math.min(120, Math.max(20, this.candles.length || 120));
    this.viewEndOffset = 0;
    this.render();
  }

  setTool(tool) {
    this.tool = tool;
    this.draft = null;
    this.canvas.style.cursor = tool === 'select' ? 'crosshair' : 'cell';
    this.render();
  }

  clearDrawings() {
    this.drawings = [];
    this.draft = null;
    this.onDrawingsChange(this.drawings);
    this.render();
  }

  exportPng() {
    return this.canvas.toDataURL('image/png');
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(260, Math.floor(rect.width));
    this.height = Math.max(220, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.render();
  }

  _getLocalPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  _visibleSlice() {
    const total = this.candles.length;
    if (!total) return { items: [], startIdx: 0, endIdx: 0 };
    const endIdx = Math.max(1, total - this.viewEndOffset);
    const startIdx = Math.max(0, endIdx - this.viewCount);
    return { items: this.candles.slice(startIdx, endIdx), startIdx, endIdx };
  }

  _layout() {
    const hasRsi = this.activeIndicators.has('rsi');
    const hasMacd = this.activeIndicators.has('macd');
    const subCount = (hasRsi ? 1 : 0) + (hasMacd ? 1 : 0);
    const w = Math.max(10, this.width - this.padLeft - this.padRight);
    const availH = Math.max(100, this.height - this.padTop - this.padBottom);
    const subH = subCount > 0 ? Math.max(68, Math.floor(availH * (subCount === 2 ? 0.19 : 0.24))) : 0;
    const mainH = Math.max(80, availH - subH * subCount);

    let yCursor = this.padTop + mainH;
    const rsi = hasRsi ? { x: this.padLeft, y: yCursor, w, h: subH } : null;
    if (hasRsi) yCursor += subH;
    const macd = hasMacd ? { x: this.padLeft, y: yCursor, w, h: subH } : null;

    return {
      main: { x: this.padLeft, y: this.padTop, w, h: mainH },
      rsi,
      macd,
    };
  }

  _txPrice(p) {
    return this.logScale && p > 0 ? Math.log(p) : p;
  }

  _invPrice(v) {
    return this.logScale ? Math.exp(v) : v;
  }

  _computeBounds(items) {
    if (!items.length) return { min: 0, max: 1 };
    let min = Infinity;
    let max = -Infinity;
    for (const c of items) {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    }
    const tMin = this._txPrice(min);
    const tMax = this._txPrice(max);
    const pad = (tMax - tMin) * 0.1 || 0.001;
    return { min: tMin - pad, max: tMax + pad };
  }

  _priceToY(price, bounds, pane) {
    const t = this._txPrice(price);
    const range = Math.max(1e-9, bounds.max - bounds.min);
    return pane.y + ((bounds.max - t) / range) * pane.h;
  }

  _indexToX(absIdx, startIdx, visCount, pane) {
    const step = pane.w / Math.max(1, visCount);
    return pane.x + (absIdx - startIdx) * step + step * 0.5;
  }

  _pointToData(pt) {
    const layout = this._layout();
    const { items, startIdx } = this._visibleSlice();
    const bounds = this._computeBounds(items);
    const localIdx = Math.max(
      0,
      Math.min(Math.max(0, items.length - 1), Math.round(((pt.x - layout.main.x) / layout.main.w) * items.length - 0.5))
    );
    const ratio = Math.max(0, Math.min(1, (pt.y - layout.main.y) / layout.main.h));
    const tPrice = bounds.max - ratio * (bounds.max - bounds.min);
    return { index: startIdx + localIdx, price: this._invPrice(tPrice) };
  }

  _formatTime(ts) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: this.timezone,
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ts));
  }

  _drawLineSeries(series, startIdx, endIdx, visCount, bounds, pane, color, width = 1.4) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    let started = false;
    for (let i = startIdx; i < endIdx; i += 1) {
      const val = series[i];
      if (val == null) continue;
      const x = this._indexToX(i, startIdx, visCount, pane);
      const y = this._priceToY(val, bounds, pane);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawShape(shape, startIdx, visCount, bounds, pane, pal) {
    const ctx = this.ctx;
    if (shape.type === 'hline') {
      const y = this._priceToY(shape.price, bounds, pane);
      ctx.save();
      ctx.strokeStyle = pal.drawing;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pane.x, y);
      ctx.lineTo(pane.x + pane.w, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.drawing;
      ctx.fillRect(pane.x + pane.w + 2, y - 8, this.padRight - 4, 16);
      ctx.fillStyle = '#fff';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(shape.price.toFixed(this.digits), pane.x + pane.w + 6, y + 3);
      ctx.restore();
      return;
    }

    if (shape.type === 'vline') {
      const x = this._indexToX(shape.index, startIdx, visCount, pane);
      ctx.save();
      ctx.strokeStyle = pal.drawing;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x, pane.y);
      ctx.lineTo(x, pane.y + pane.h);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (!shape.p1 || !shape.p2) return;
    const x1 = this._indexToX(shape.p1.index, startIdx, visCount, pane);
    const y1 = this._priceToY(shape.p1.price, bounds, pane);
    const x2 = this._indexToX(shape.p2.index, startIdx, visCount, pane);
    const y2 = this._priceToY(shape.p2.price, bounds, pane);

    if (shape.type === 'trendline' || shape.type === 'ray') {
      ctx.save();
      ctx.strokeStyle = pal.drawing;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      if (shape.type === 'ray' && x2 !== x1) {
        const slope = (y2 - y1) / (x2 - x1);
        const endX = x2 > x1 ? pane.x + pane.w : pane.x;
        ctx.lineTo(endX, y1 + slope * (endX - x1));
      } else {
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (shape.type === 'rect') {
      ctx.save();
      ctx.fillStyle = pal.rectFill;
      ctx.strokeStyle = pal.drawing;
      ctx.lineWidth = 1;
      const rx = Math.min(x1, x2);
      const ry = Math.min(y1, y2);
      ctx.fillRect(rx, ry, Math.abs(x2 - x1), Math.abs(y2 - y1));
      ctx.strokeRect(rx, ry, Math.abs(x2 - x1), Math.abs(y2 - y1));
      ctx.restore();
      return;
    }

    if (shape.type === 'measure') {
      const diff = shape.p2.price - shape.p1.price;
      const pct = shape.p1.price ? (diff / shape.p1.price) * 100 : 0;
      const bars = Math.abs(shape.p2.index - shape.p1.index);
      const rx = Math.min(x1, x2);
      const ry = Math.min(y1, y2);
      ctx.save();
      ctx.fillStyle = pal.measureFill;
      ctx.strokeStyle = pal.bull;
      ctx.lineWidth = 1;
      ctx.fillRect(rx, ry, Math.abs(x2 - x1), Math.abs(y2 - y1));
      ctx.strokeRect(rx, ry, Math.abs(x2 - x1), Math.abs(y2 - y1));
      const label = `${diff >= 0 ? '+' : ''}${diff.toFixed(this.digits)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%) · ${bars}b`;
      ctx.fillStyle = pal.tagBg;
      ctx.fillRect(rx, Math.max(pane.y, ry - 18), Math.max(120, label.length * 6.2), 16);
      ctx.fillStyle = pal.tagText;
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(label, rx + 5, Math.max(pane.y + 11, ry - 7));
      ctx.restore();
      return;
    }

    if (shape.type === 'fib') {
      const leftX = Math.min(x1, x2);
      const rightX = Math.max(x1, x2, leftX + 70);
      const diff = shape.p2.price - shape.p1.price;
      ctx.save();
      ctx.font = '10px ui-monospace, monospace';
      for (const lvl of FIB_LEVELS) {
        const price = shape.p2.price - diff * lvl;
        const y = this._priceToY(price, bounds, pane);
        ctx.strokeStyle = lvl === 0.618 ? pal.fib : 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = lvl === 0.618 ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(leftX, y);
        ctx.lineTo(rightX, y);
        ctx.stroke();
        ctx.fillStyle = pal.fib;
        ctx.fillText(`${(lvl * 100).toFixed(1)}% ${price.toFixed(this.digits)}`, leftX + 4, y - 3);
      }
      ctx.restore();
    }
  }

  _renderRsiPane(pane, startIdx, endIdx, visCount, pal) {
    const ctx = this.ctx;
    const rsi = calcRSI(this.candles, 14);
    ctx.save();
    ctx.strokeStyle = pal.paneDivider;
    ctx.beginPath();
    ctx.moveTo(0, pane.y);
    ctx.lineTo(this.width, pane.y);
    ctx.stroke();

    const toY = (v) => pane.y + 8 + ((100 - v) / 100) * (pane.h - 16);
    for (const lvl of [70, 50, 30]) {
      const y = toY(lvl);
      ctx.strokeStyle = lvl === 50 ? pal.grid : 'rgba(168, 85, 247, 0.25)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(pane.x, y);
      ctx.lineTo(pane.x + pane.w, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.axisText;
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillText(String(lvl), pane.x + pane.w + 6, y + 3);
    }

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    let started = false;
    for (let i = startIdx; i < endIdx; i += 1) {
      if (rsi[i] == null) continue;
      const x = this._indexToX(i, startIdx, visCount, pane);
      const y = toY(rsi[i]);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    ctx.fillStyle = pal.axisText;
    ctx.font = '10px ui-monospace, monospace';
    const lastRsi = rsi[endIdx - 1];
    ctx.fillText(`RSI(14) ${lastRsi != null ? lastRsi.toFixed(1) : '—'}`, pane.x + 6, pane.y + 13);
    ctx.restore();
  }

  _renderMacdPane(pane, startIdx, endIdx, visCount, pal) {
    const ctx = this.ctx;
    const { macd, signal, histogram } = calcMACD(this.candles);
    ctx.save();
    ctx.strokeStyle = pal.paneDivider;
    ctx.beginPath();
    ctx.moveTo(0, pane.y);
    ctx.lineTo(this.width, pane.y);
    ctx.stroke();

    let maxAbs = 0;
    for (let i = startIdx; i < endIdx; i += 1) {
      for (const v of [macd[i], signal[i], histogram[i]]) {
        if (v != null) maxAbs = Math.max(maxAbs, Math.abs(v));
      }
    }
    maxAbs = maxAbs || 1;
    const midY = pane.y + pane.h / 2;
    const scale = (pane.h - 20) / (2 * maxAbs);

    const step = pane.w / Math.max(1, visCount);
    for (let i = startIdx; i < endIdx; i += 1) {
      const hVal = histogram[i];
      if (hVal == null) continue;
      const x = this._indexToX(i, startIdx, visCount, pane);
      ctx.fillStyle = hVal >= 0 ? pal.bullAlpha : pal.bearAlpha;
      const y = midY - hVal * scale;
      ctx.fillRect(x - step * 0.3, Math.min(midY, y), Math.max(1, step * 0.6), Math.abs(y - midY));
    }

    const drawSubLine = (arr, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      let started = false;
      for (let i = startIdx; i < endIdx; i += 1) {
        if (arr[i] == null) continue;
        const x = this._indexToX(i, startIdx, visCount, pane);
        const y = midY - arr[i] * scale;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    };

    drawSubLine(macd, '#2962ff');
    drawSubLine(signal, '#f59e0b');

    ctx.fillStyle = pal.axisText;
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('MACD(12,26,9)', pane.x + 6, pane.y + 13);
    ctx.restore();
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.width || !this.height) return;

    const pal = this._palette();
    const layout = this._layout();
    const { main } = layout;
    const { items, startIdx, endIdx } = this._visibleSlice();
    const visCount = Math.max(1, items.length);
    const bounds = this._computeBounds(items);

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Horizontal grid & price axis
    ctx.strokeStyle = pal.grid;
    ctx.fillStyle = pal.axisText;
    ctx.font = '10px ui-monospace, monospace';
    ctx.lineWidth = 1;

    for (let i = 0; i <= 5; i += 1) {
      const ratio = i / 5;
      const y = main.y + ratio * main.h;
      const price = this._invPrice(bounds.max - ratio * (bounds.max - bounds.min));
      ctx.beginPath();
      ctx.moveTo(main.x, y);
      ctx.lineTo(main.x + main.w, y);
      ctx.stroke();
      ctx.fillText(price.toFixed(this.digits), main.x + main.w + 6, y + 3);
    }

    // Vertical time grid
    if (items.length) {
      const every = Math.max(1, Math.floor(visCount / 6));
      for (let i = startIdx; i < endIdx; i += every) {
        const x = this._indexToX(i, startIdx, visCount, main);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(x, main.y);
        ctx.lineTo(x, this.height - this.padBottom);
        ctx.stroke();
        ctx.fillStyle = pal.axisText;
        ctx.fillText(this._formatTime(this.candles[i].time), x - 28, this.height - 9);
      }

      // Volume overlay
      if (this.activeIndicators.has('volume')) {
        let maxVol = 0;
        for (const c of items) maxVol = Math.max(maxVol, c.volume || 0);
        if (maxVol > 0) {
          const step = main.w / visCount;
          const volH = main.h * 0.18;
          for (let i = startIdx; i < endIdx; i += 1) {
            const c = this.candles[i];
            const h = ((c.volume || 0) / maxVol) * volH;
            const x = this._indexToX(i, startIdx, visCount, main);
            ctx.fillStyle = c.close >= c.open ? pal.bullAlpha : pal.bearAlpha;
            ctx.fillRect(x - step * 0.32, main.y + main.h - h, Math.max(1, step * 0.64), h);
          }
        }
      }

      // Bollinger Bands
      if (this.activeIndicators.has('bb')) {
        const bb = calcBollinger(this.candles, 20, 2);
        this._drawLineSeries(bb.upper, startIdx, endIdx, visCount, bounds, main, 'rgba(100, 116, 139, 0.7)', 1);
        this._drawLineSeries(bb.mid, startIdx, endIdx, visCount, bounds, main, 'rgba(100, 116, 139, 0.5)', 1);
        this._drawLineSeries(bb.lower, startIdx, endIdx, visCount, bounds, main, 'rgba(100, 116, 139, 0.7)', 1);
      }

      // Price series by chartType
      const step = main.w / visCount;
      const bodyW = Math.max(2, step * 0.62);

      if (this.chartType === 'line' || this.chartType === 'area') {
        ctx.save();
        ctx.beginPath();
        items.forEach((c, idx) => {
          const x = this._indexToX(startIdx + idx, startIdx, visCount, main);
          const y = this._priceToY(c.close, bounds, main);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        if (this.chartType === 'area') {
          const lastX = this._indexToX(endIdx - 1, startIdx, visCount, main);
          const firstX = this._indexToX(startIdx, startIdx, visCount, main);
          ctx.lineTo(lastX, main.y + main.h);
          ctx.lineTo(firstX, main.y + main.h);
          ctx.closePath();
          const grad = ctx.createLinearGradient(0, main.y, 0, main.y + main.h);
          grad.addColorStop(0, pal.areaTop);
          grad.addColorStop(1, pal.areaBot);
          ctx.fillStyle = grad;
          ctx.fill();
        }
        ctx.restore();
      } else {
        for (let i = startIdx; i < endIdx; i += 1) {
          const c = this.candles[i];
          const x = this._indexToX(i, startIdx, visCount, main);
          const yOpen = this._priceToY(c.open, bounds, main);
          const yClose = this._priceToY(c.close, bounds, main);
          const yHigh = this._priceToY(c.high, bounds, main);
          const yLow = this._priceToY(c.low, bounds, main);
          const isBull = c.close >= c.open;
          const color = isBull ? pal.bull : pal.bear;

          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          ctx.lineWidth = 1;

          if (this.chartType === 'bar') {
            ctx.beginPath();
            ctx.moveTo(x, yHigh);
            ctx.lineTo(x, yLow);
            ctx.moveTo(x - bodyW * 0.45, yOpen);
            ctx.lineTo(x, yOpen);
            ctx.moveTo(x, yClose);
            ctx.lineTo(x + bodyW * 0.45, yClose);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(x, yHigh);
            ctx.lineTo(x, yLow);
            ctx.stroke();
            const top = Math.min(yOpen, yClose);
            const h = Math.max(1.5, Math.abs(yClose - yOpen));
            if (this.chartType === 'hollow' && isBull) {
              ctx.fillStyle = pal.bg;
              ctx.fillRect(x - bodyW / 2, top, bodyW, h);
              ctx.strokeRect(x - bodyW / 2, top, bodyW, h);
            } else {
              ctx.fillRect(x - bodyW / 2, top, bodyW, h);
            }
          }
        }
      }

      // Overlay moving averages / VWAP
      if (this.activeIndicators.has('ema9')) this._drawLineSeries(calcEMA(this.candles, 9), startIdx, endIdx, visCount, bounds, main, '#f59e0b');
      if (this.activeIndicators.has('ema21')) this._drawLineSeries(calcEMA(this.candles, 21), startIdx, endIdx, visCount, bounds, main, '#3b82f6');
      if (this.activeIndicators.has('sma20')) this._drawLineSeries(calcSMA(this.candles, 20), startIdx, endIdx, visCount, bounds, main, '#06b6d4');
      if (this.activeIndicators.has('sma50')) this._drawLineSeries(calcSMA(this.candles, 50), startIdx, endIdx, visCount, bounds, main, '#a855f7');
      if (this.activeIndicators.has('ema200')) this._drawLineSeries(calcEMA(this.candles, 200), startIdx, endIdx, visCount, bounds, main, '#f97316', 1.6);
      if (this.activeIndicators.has('vwap')) this._drawLineSeries(calcVWAP(this.candles), startIdx, endIdx, visCount, bounds, main, '#eab308', 1.4);

      // Live price line
      if (this.livePrice != null) {
        const last = items[items.length - 1];
        const liveColor = last && last.close >= last.open ? pal.bull : pal.bear;
        const y = this._priceToY(this.livePrice, bounds, main);
        if (y >= main.y && y <= main.y + main.h) {
          ctx.save();
          ctx.strokeStyle = liveColor;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(main.x, y);
          ctx.lineTo(main.x + main.w, y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = liveColor;
          ctx.fillRect(main.x + main.w + 2, y - 9, this.padRight - 4, 18);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillText(Number(this.livePrice).toFixed(this.digits), main.x + main.w + 6, y + 3);
          ctx.restore();
        }
      }
    }

    // Drawings
    for (const shape of this.drawings) this._drawShape(shape, startIdx, visCount, bounds, main, pal);
    if (this.draft) this._drawShape(this.draft, startIdx, visCount, bounds, main, pal);

    // Sub-panes
    if (layout.rsi) this._renderRsiPane(layout.rsi, startIdx, endIdx, visCount, pal);
    if (layout.macd) this._renderMacdPane(layout.macd, startIdx, endIdx, visCount, pal);

    // Right price axis separator
    ctx.strokeStyle = pal.paneDivider;
    ctx.beginPath();
    ctx.moveTo(main.x + main.w, 0);
    ctx.lineTo(main.x + main.w, this.height);
    ctx.stroke();

    // Crosshair
    if (this.hover && this.hover.x >= main.x && this.hover.x <= main.x + main.w && this.hover.y >= main.y && this.hover.y <= this.height - this.padBottom) {
      ctx.save();
      ctx.strokeStyle = pal.crosshair;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(this.hover.x, main.y);
      ctx.lineTo(this.hover.x, this.height - this.padBottom);
      if (this.hover.y <= main.y + main.h) {
        ctx.moveTo(main.x, this.hover.y);
        ctx.lineTo(main.x + main.w, this.hover.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (this.hover.y <= main.y + main.h) {
        const price = this._pointToData(this.hover).price;
        ctx.fillStyle = pal.tagBg;
        ctx.fillRect(main.x + main.w + 2, this.hover.y - 9, this.padRight - 4, 18);
        ctx.fillStyle = pal.tagText;
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(price.toFixed(this.digits), main.x + main.w + 6, this.hover.y + 3);
      }
      ctx.restore();
    }
  }
}
