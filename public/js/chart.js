/**
 * Lightweight zero-dependency HiDPI Canvas candlestick chart
 * with crosshair, trendline / hline / Fibonacci drawing tools,
 * and BST (UTC+6) time axis labels.
 */

const COLORS = Object.freeze({
  bg: '#050507',
  grid: 'rgba(255, 255, 255, 0.05)',
  axisText: '#6f788c',
  bull: '#22c55e',
  bear: '#ef4444',
  crosshair: 'rgba(165, 174, 192, 0.45)',
  priceTagBg: '#1f2431',
  priceTagText: '#f2f4f8',
  drawing: '#3b82f6',
  fib: '#f59e0b',
});

const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

export function generatePreviewCandles(symbolId = 'EURUSD', count = 120, digits = 5) {
  let seed = 0;
  for (let i = 0; i < symbolId.length; i += 1) {
    seed = (seed * 31 + symbolId.charCodeAt(i)) >>> 0;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  let base = 1.085;
  if (symbolId.includes('JPY')) base = 156.4;
  else if (symbolId.startsWith('XAU')) base = 2645;
  else if (symbolId.startsWith('XAG')) base = 30.2;
  else if (symbolId.startsWith('BTC')) base = 94200;
  else if (symbolId.startsWith('ETH')) base = 3420;
  else if (symbolId.includes('OIL')) base = 70.5;
  else if (symbolId === 'US30') base = 43200;
  else if (symbolId === 'US100') base = 21500;
  else if (symbolId === 'US500') base = 6020;

  const vol = base * (digits >= 4 ? 0.0012 : 0.003);
  const candles = [];
  const stepMs = 15 * 60_000;
  const start = Date.now() - count * stepMs;
  let price = base;

  for (let i = 0; i < count; i += 1) {
    const open = price;
    const change = (rand() - 0.49) * vol;
    const close = open + change;
    const high = Math.max(open, close) + rand() * vol * 0.6;
    const low = Math.min(open, close) - rand() * vol * 0.6;
    candles.push({
      time: start + i * stepMs,
      open: Number(open.toFixed(digits)),
      high: Number(high.toFixed(digits)),
      low: Number(low.toFixed(digits)),
      close: Number(close.toFixed(digits)),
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
    this.onDrawingsChange = options.onDrawingsChange || (() => {});

    this.candles = [];
    this.drawings = [];
    this.tool = 'select';
    this.draft = null;
    this.hover = null;
    this.bounds = { min: 0, max: 1, padTop: 20, padBottom: 28, padRight: 72, padLeft: 8 };

    this._bindEvents();
    this.resize();
  }

  _bindEvents() {
    this._ro = new ResizeObserver(() => this.resize());
    if (this.canvas.parentElement) this._ro.observe(this.canvas.parentElement);

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this._getLocalPoint(e);
      this.hover = pt;
      if (this.draft) {
        this.draft.p2 = this._pointToData(pt);
      }
      this.render();
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hover = null;
      this.render();
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.tool === 'select') return;
      const pt = this._getLocalPoint(e);
      const dataPt = this._pointToData(pt);

      if (this.tool === 'hline') {
        this.drawings.push({ type: 'hline', price: dataPt.price });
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
  }

  setData(candles, { digits = 5, drawings = [] } = {}) {
    this.candles = Array.isArray(candles) ? candles : [];
    this.digits = digits;
    this.drawings = Array.isArray(drawings) ? [...drawings] : [];
    this.draft = null;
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

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(240, Math.floor(rect.width));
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

  _chartArea() {
    const { padLeft, padRight, padTop, padBottom } = this.bounds;
    return {
      x: padLeft,
      y: padTop,
      w: Math.max(10, this.width - padLeft - padRight),
      h: Math.max(10, this.height - padTop - padBottom),
    };
  }

  _priceToY(price) {
    const area = this._chartArea();
    const range = Math.max(1e-9, this.bounds.max - this.bounds.min);
    return area.y + ((this.bounds.max - price) / range) * area.h;
  }

  _indexToX(idx) {
    const area = this._chartArea();
    const n = Math.max(1, this.candles.length);
    const step = area.w / n;
    return area.x + idx * step + step * 0.5;
  }

  _pointToData(pt) {
    const area = this._chartArea();
    const n = Math.max(1, this.candles.length);
    const idx = Math.max(0, Math.min(n - 1, Math.round(((pt.x - area.x) / area.w) * n - 0.5)));
    const ratio = Math.max(0, Math.min(1, (pt.y - area.y) / area.h));
    const price = this.bounds.max - ratio * (this.bounds.max - this.bounds.min);
    return { index: idx, price };
  }

  _computeBounds() {
    if (!this.candles.length) {
      this.bounds.min = 0;
      this.bounds.max = 1;
      return;
    }
    let min = Infinity;
    let max = -Infinity;
    for (const c of this.candles) {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    }
    const pad = (max - min) * 0.1 || 1;
    this.bounds.min = min - pad;
    this.bounds.max = max + pad;
  }

  _formatTime(ts) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: this.timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ts));
  }

  _drawShape(shape) {
    const ctx = this.ctx;
    const area = this._chartArea();

    if (shape.type === 'hline') {
      const y = this._priceToY(shape.price);
      ctx.save();
      ctx.strokeStyle = COLORS.drawing;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(area.x, y);
      ctx.lineTo(area.x + area.w, y);
      ctx.stroke();
      ctx.fillStyle = COLORS.drawing;
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(shape.price.toFixed(this.digits), area.x + area.w + 6, y + 3);
      ctx.restore();
      return;
    }

    if (shape.type === 'trendline' && shape.p1 && shape.p2) {
      ctx.save();
      ctx.strokeStyle = COLORS.drawing;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(this._indexToX(shape.p1.index), this._priceToY(shape.p1.price));
      ctx.lineTo(this._indexToX(shape.p2.index), this._priceToY(shape.p2.price));
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (shape.type === 'fib' && shape.p1 && shape.p2) {
      const x1 = Math.min(this._indexToX(shape.p1.index), this._indexToX(shape.p2.index));
      const x2 = Math.max(this._indexToX(shape.p1.index), this._indexToX(shape.p2.index), x1 + 60);
      const diff = shape.p2.price - shape.p1.price;
      ctx.save();
      ctx.font = '10px ui-monospace, monospace';
      for (const lvl of FIB_LEVELS) {
        const price = shape.p2.price - diff * lvl;
        const y = this._priceToY(price);
        ctx.strokeStyle = lvl === 0.618 ? COLORS.fib : 'rgba(245, 158, 11, 0.45)';
        ctx.lineWidth = lvl === 0.618 ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();
        ctx.fillStyle = COLORS.fib;
        ctx.fillText(`${(lvl * 100).toFixed(1)}% (${price.toFixed(this.digits)})`, x1 + 4, y - 3);
      }
      ctx.restore();
    }
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this.width || !this.height) return;

    this._computeBounds();
    const area = this._chartArea();

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Horizontal grid & price labels
    ctx.strokeStyle = COLORS.grid;
    ctx.fillStyle = COLORS.axisText;
    ctx.font = '10px ui-monospace, monospace';
    ctx.lineWidth = 1;

    const hSteps = 5;
    for (let i = 0; i <= hSteps; i += 1) {
      const ratio = i / hSteps;
      const y = area.y + ratio * area.h;
      const price = this.bounds.max - ratio * (this.bounds.max - this.bounds.min);
      ctx.beginPath();
      ctx.moveTo(area.x, y);
      ctx.lineTo(area.x + area.w, y);
      ctx.stroke();
      ctx.fillText(price.toFixed(this.digits), area.x + area.w + 6, y + 3);
    }

    // Candles
    const n = this.candles.length;
    if (n > 0) {
      const step = area.w / n;
      const bodyW = Math.max(2, step * 0.62);

      // Vertical time grid
      const timeEvery = Math.max(1, Math.floor(n / 6));
      for (let i = 0; i < n; i += timeEvery) {
        const x = this._indexToX(i);
        ctx.strokeStyle = COLORS.grid;
        ctx.beginPath();
        ctx.moveTo(x, area.y);
        ctx.lineTo(x, area.y + area.h);
        ctx.stroke();
        ctx.fillStyle = COLORS.axisText;
        ctx.fillText(this._formatTime(this.candles[i].time), x - 14, this.height - 10);
      }

      for (let i = 0; i < n; i += 1) {
        const c = this.candles[i];
        const x = this._indexToX(i);
        const yOpen = this._priceToY(c.open);
        const yClose = this._priceToY(c.close);
        const yHigh = this._priceToY(c.high);
        const yLow = this._priceToY(c.low);
        const isBull = c.close >= c.open;
        const color = isBull ? COLORS.bull : COLORS.bear;

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        ctx.stroke();

        const top = Math.min(yOpen, yClose);
        const h = Math.max(1.5, Math.abs(yClose - yOpen));
        ctx.fillRect(x - bodyW / 2, top, bodyW, h);
      }
    }

    // Drawings
    for (const shape of this.drawings) this._drawShape(shape);
    if (this.draft) this._drawShape(this.draft);

    // Crosshair
    if (this.hover && this.hover.x >= area.x && this.hover.x <= area.x + area.w && this.hover.y >= area.y && this.hover.y <= area.y + area.h) {
      const price = this._pointToData(this.hover).price;
      ctx.save();
      ctx.strokeStyle = COLORS.crosshair;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(this.hover.x, area.y);
      ctx.lineTo(this.hover.x, area.y + area.h);
      ctx.moveTo(area.x, this.hover.y);
      ctx.lineTo(area.x + area.w, this.hover.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COLORS.priceTagBg;
      ctx.fillRect(area.x + area.w + 2, this.hover.y - 9, this.bounds.padRight - 4, 18);
      ctx.fillStyle = COLORS.priceTagText;
      ctx.fillText(price.toFixed(this.digits), area.x + area.w + 6, this.hover.y + 3);
      ctx.restore();
    }
  }
}
