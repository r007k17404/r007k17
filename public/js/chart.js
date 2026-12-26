import { DRAWING_TOOL_MAP } from './drawing-catalog.js';
import {
  calcBollinger,
  calcDoubleEMA,
  calcEMA,
  calcMACD,
  calcRSI,
  calcSessions,
  calcSMA,
  calcVWAP,
  INDICATOR_DEFAULTS,
} from './indicators.js';

const THEMES = Object.freeze({
  dark: {
    bg: '#08090c',
    grid: 'rgba(255, 255, 255, 0.04)',
    paneDivider: '#1f2330',
    axisText: '#787b86',
    bull: '#089981',
    bear: '#f23645',
    bullAlpha: 'rgba(8, 153, 129, 0.28)',
    bearAlpha: 'rgba(242, 54, 69, 0.28)',
    line: '#2962ff',
    areaTop: 'rgba(41, 98, 255, 0.24)',
    areaBot: 'rgba(41, 98, 255, 0.01)',
    crosshair: 'rgba(149, 152, 161, 0.42)',
    tagBg: '#1e222d',
    tagText: '#f0f3fa',
    drawing: '#2962ff',
    fib: '#f59e0b',
    obFill: 'rgba(41, 98, 255, 0.16)',
    fvgFill: 'rgba(168, 85, 247, 0.16)',
    rectFill: 'rgba(41, 98, 255, 0.12)',
    measureFill: 'rgba(8, 153, 129, 0.15)',
    shortFill: 'rgba(242, 54, 69, 0.15)',
  },
  light: {
    bg: '#ffffff',
    grid: 'rgba(19, 23, 34, 0.06)',
    paneDivider: '#e0e3eb',
    axisText: '#6a6d78',
    bull: '#089981',
    bear: '#f23645',
    bullAlpha: 'rgba(8, 153, 129, 0.22)',
    bearAlpha: 'rgba(242, 54, 69, 0.22)',
    line: '#2962ff',
    areaTop: 'rgba(41, 98, 255, 0.2)',
    areaBot: 'rgba(41, 98, 255, 0.01)',
    crosshair: 'rgba(19, 23, 34, 0.35)',
    tagBg: '#131722',
    tagText: '#ffffff',
    drawing: '#2962ff',
    fib: '#d97706',
    obFill: 'rgba(41, 98, 255, 0.14)',
    fvgFill: 'rgba(168, 85, 247, 0.14)',
    rectFill: 'rgba(41, 98, 255, 0.1)',
    measureFill: 'rgba(8, 153, 129, 0.12)',
    shortFill: 'rgba(242, 54, 69, 0.12)',
  },
});

const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const FIB_EXT_LEVELS = [0, 0.618, 1, 1.272, 1.618, 2.618];
const TIMEFRAME_MS = Object.freeze({
  M1: 60_000,
  M5: 300_000,
  M15: 900_000,
  M30: 1_800_000,
  H1: 3_600_000,
  H4: 14_400_000,
  D1: 86_400_000,
  W1: 604_800_000,
});

function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || '#2962ff').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0.05, Math.min(1, alpha))})`;
}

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
    this.timeframe = options.timeframe || 'M15';
    this.timezone = options.timezone || 'Asia/Dhaka';
    this.themeName = options.theme || 'dark';
    this.chartType = options.chartType || 'candles';
    this.scaleMode = options.scaleMode || 'auto'; // auto | log | pct
    this.activeIndicators = new Set(options.activeIndicators || ['dema915', 'volume']);
    this.hiddenIndicators = new Set(options.hiddenIndicators || []);
    this.indicatorConfigs = options.indicatorConfigs || INDICATOR_DEFAULTS;
    this.magnet = Boolean(options.magnet);
    this.lockDrawings = Boolean(options.lockDrawings);
    this.hideDrawings = Boolean(options.hideDrawings);

    this.onDrawingsChange = options.onDrawingsChange || (() => {});
    this.onHoverCandle = options.onHoverCandle || (() => {});
    this.onNeedOlderBars = options.onNeedOlderBars || (() => {});
    this.onReplayCut = options.onReplayCut || null;

    this.candles = [];
    this.drawings = [];
    this.undoStack = [];
    this.redoStack = [];
    this.tool = 'select';
    this.draft = null;
    this.hover = null;
    this.livePrice = null;
    this.selectedDrawingId = null;
    this.replayCutMode = false;

    this.viewCount = 120;
    this.viewEndOffset = 0;
    this.pricePanOffset = 0;
    this.isPanning = false;
    this.panStartX = 0;
    this.panStartY = 0;
    this.panStartOffset = 0;
    this.panStartPriceOffset = 0;

    this.padTop = 18;
    this.padBottom = 26;
    this.padRight = 82;
    this.padLeft = 8;

    this._bindEvents();
    this.resize();
  }

  _palette() {
    return THEMES[this.themeName] || THEMES.dark;
  }

  _pushUndo() {
    this.undoStack.push(JSON.parse(JSON.stringify(this.drawings)));
    if (this.undoStack.length > 50) this.undoStack.shift();
    this.redoStack = [];
  }

  undo() {
    if (!this.undoStack.length) return false;
    this.redoStack.push(JSON.parse(JSON.stringify(this.drawings)));
    this.drawings = this.undoStack.pop();
    this.onDrawingsChange(this.drawings);
    this.render();
    return true;
  }

  redo() {
    if (!this.redoStack.length) return false;
    this.undoStack.push(JSON.parse(JSON.stringify(this.drawings)));
    this.drawings = this.redoStack.pop();
    this.onDrawingsChange(this.drawings);
    this.render();
    return true;
  }

  deleteDrawingById(id) {
    const idx = this.drawings.findIndex((d) => d.id === id);
    if (idx < 0) return false;
    this._pushUndo();
    this.drawings.splice(idx, 1);
    if (this.selectedDrawingId === id) this.selectedDrawingId = null;
    this.onDrawingsChange(this.drawings);
    this.render();
    return true;
  }

  _makeDrawing(props) {
    return {
      id: `drw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: props.color || null,
      visible: true,
      locked: false,
      ...props,
    };
  }

  _snapPrice(index, rawPrice) {
    if (!this.magnet || !this.candles[index]) return rawPrice;
    const c = this.candles[index];
    const candidates = [c.open, c.high, c.low, c.close];
    let best = rawPrice;
    let bestDist = Infinity;
    for (const val of candidates) {
      const d = Math.abs(val - rawPrice);
      if (d < bestDist) {
        bestDist = d;
        best = val;
      }
    }
    return best;
  }

  _hitTestDrawing(pt) {
    const layout = this._layout();
    const { items, startIdx } = this._visibleSlice();
    const visCount = Math.max(1, items.length);
    const bounds = this._computeBounds(items);

    for (let i = this.drawings.length - 1; i >= 0; i -= 1) {
      const d = this.drawings[i];
      if (d.visible === false || d.locked) continue;
      if (d.type === 'horizontal' || d.type === 'hray' || d.type === 'pricelabel' || d.type === 'flagmark') {
        const y = this._priceToY(d.price ?? d.p1?.price ?? 0, bounds, layout.main);
        if (Math.abs(pt.y - y) < 8) return d;
      } else if (d.type === 'vertical' || d.type === 'crossline') {
        const x = this._indexToX(d.index ?? d.p1?.index ?? 0, startIdx, visCount, layout.main);
        if (Math.abs(pt.x - x) < 8) return d;
      } else if (d.p1 && d.p2) {
        const x1 = this._indexToX(d.p1.index, startIdx, visCount, layout.main);
        const y1 = this._priceToY(d.p1.price, bounds, layout.main);
        const x2 = this._indexToX(d.p2.index, startIdx, visCount, layout.main);
        const y2 = this._priceToY(d.p2.price, bounds, layout.main);
        if (
          pt.x >= Math.min(x1, x2) - 8 &&
          pt.x <= Math.max(x1, x2) + 8 &&
          pt.y >= Math.min(y1, y2) - 8 &&
          pt.y <= Math.max(y1, y2) + 8
        ) {
          return d;
        }
      } else if (d.p1) {
        const x = this._indexToX(d.p1.index, startIdx, visCount, layout.main);
        const y = this._priceToY(d.p1.price, bounds, layout.main);
        if (Math.hypot(pt.x - x, pt.y - y) < 18) return d;
      }
    }
    return null;
  }

  _bindEvents() {
    this._ro = new ResizeObserver(() => this.resize());
    if (this.canvas.parentElement) this._ro.observe(this.canvas.parentElement);

    this.canvas.addEventListener('pointerdown', (e) => {
      const pt = this._getLocalPoint(e);
      const dataPt = this._pointToData(pt);

      if (this.replayCutMode && this.onReplayCut) {
        this.replayCutMode = false;
        this.onReplayCut(dataPt.index);
        this.render();
        return;
      }

      const toolMeta = DRAWING_TOOL_MAP[this.tool] || { mode: 'cursor' };

      if (toolMeta.mode === 'eraser') {
        const hit = this._hitTestDrawing(pt);
        if (hit) this.deleteDrawingById(hit.id);
        return;
      }

      if (toolMeta.mode === 'cursor' || this.lockDrawings) {
        this.isPanning = true;
        this.panStartX = pt.x;
        this.panStartY = pt.y;
        this.panStartOffset = this.viewEndOffset;
        this.panStartPriceOffset = this.pricePanOffset;
        this.canvas.setPointerCapture?.(e.pointerId);
        return;
      }

      if (toolMeta.mode === 'one-point') {
        this._pushUndo();
        this.drawings.push(
          this._makeDrawing({ type: this.tool, index: dataPt.index, price: dataPt.price, p1: dataPt })
        );
        this.onDrawingsChange(this.drawings);
        this.render();
        return;
      }

      if (toolMeta.mode === 'icon') {
        this._pushUndo();
        this.drawings.push(
          this._makeDrawing({ type: this.tool, p1: dataPt, glyph: toolMeta.glyph || '★' })
        );
        this.onDrawingsChange(this.drawings);
        this.render();
        return;
      }

      if (toolMeta.mode === 'text') {
        const text = window.prompt(`Enter ${toolMeta.name}:`, toolMeta.name);
        if (text) {
          this._pushUndo();
          this.drawings.push(this._makeDrawing({ type: this.tool, p1: dataPt, text }));
          this.onDrawingsChange(this.drawings);
          this.render();
        }
        return;
      }

      if (toolMeta.mode === 'freehand') {
        this.draft = this._makeDrawing({ type: this.tool, points: [dataPt] });
        this.canvas.setPointerCapture?.(e.pointerId);
        return;
      }

      if (!this.draft) {
        this.draft = this._makeDrawing({ type: this.tool, p1: dataPt, p2: dataPt });
      } else {
        this.draft.p2 = dataPt;
        this._pushUndo();
        this.drawings.push(this.draft);
        this.draft = null;
        this.onDrawingsChange(this.drawings);
      }
      this.render();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = this._getLocalPoint(e);
      this.hover = pt;

      if (this.draft && (this.draft.type === 'brush' || this.draft.type === 'highlighter')) {
        this.draft.points.push(this._pointToData(pt));
        this.render();
        return;
      }

      if (this.isPanning) {
        const layout = this._layout();
        const { items, startIdx } = this._visibleSlice();
        const barW = layout.main.w / Math.max(1, items.length);
        const deltaBars = Math.round((pt.x - this.panStartX) / Math.max(1, barW));
        const maxOffset = Math.max(0, this.candles.length - 15);
        this.viewEndOffset = Math.max(0, Math.min(maxOffset, this.panStartOffset + deltaBars));
        this.pricePanOffset = this.panStartPriceOffset + (pt.y - this.panStartY) * 0.002;
        if (startIdx <= 20 && deltaBars > 0) {
          this.onNeedOlderBars(startIdx);
        }
        this.render();
        return;
      }

      if (this.draft && this.draft.p1) {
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
          this.onHoverCandle(items[localIdx], this.candles[startIdx + localIdx - 1]);
        }
      }
      this.render();
    });

    const endPointer = () => {
      if (this.draft && (this.draft.type === 'brush' || this.draft.type === 'highlighter')) {
        if (this.draft.points.length > 1) {
          this._pushUndo();
          this.drawings.push(this.draft);
          this.onDrawingsChange(this.drawings);
        }
        this.draft = null;
        this.render();
      }
      this.isPanning = false;
    };
    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);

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
        this.viewCount = Math.max(20, Math.min(this.candles.length, Math.round(this.viewCount * factor)));
        const { startIdx } = this._visibleSlice();
        if (startIdx <= 15) this.onNeedOlderBars(startIdx);
        this.render();
      },
      { passive: false }
    );

    this.canvas.addEventListener('dblclick', () => this.resetView());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.draft) {
        this.draft = null;
        this.render();
      }
    });
  }

  prependOlderCandles(olderCandles) {
    if (!Array.isArray(olderCandles) || !olderCandles.length) return 0;
    const existingFirst = this.candles[0]?.time ?? Infinity;
    const fresh = olderCandles.filter((c) => c.time < existingFirst);
    if (!fresh.length) return 0;
    const shift = fresh.length;
    this.candles = [...fresh, ...this.candles];
    // Shift drawing indices so existing annotations stay anchored to their exact bars
    for (const d of this.drawings) {
      if (typeof d.index === 'number') d.index += shift;
      if (d.p1 && typeof d.p1.index === 'number') d.p1.index += shift;
      if (d.p2 && typeof d.p2.index === 'number') d.p2.index += shift;
      if (Array.isArray(d.points)) {
        for (const p of d.points) p.index += shift;
      }
    }
    this.render();
    return shift;
  }

  setData(candles, { digits = 5, timeframe = null, drawings = null, livePrice = null, resetZoom = false } = {}) {
    this.candles = Array.isArray(candles) ? candles : [];
    this.digits = digits;
    if (timeframe) this.timeframe = timeframe;
    if (drawings !== null) this.drawings = Array.isArray(drawings) ? [...drawings] : [];
    this.livePrice = livePrice ?? this.candles[this.candles.length - 1]?.close ?? null;
    if (resetZoom) {
      this.viewCount = Math.min(120, Math.max(20, this.candles.length));
      this.viewEndOffset = 0;
      this.pricePanOffset = 0;
    } else {
      this.viewCount = Math.max(20, Math.min(this.candles.length || 120, this.viewCount));
    }
    this.render();
  }

  setOptions(opts = {}) {
    if (opts.chartType) this.chartType = opts.chartType;
    if (opts.theme) this.themeName = opts.theme;
    if (opts.timezone) this.timezone = opts.timezone;
    if (opts.scaleMode) this.scaleMode = opts.scaleMode;
    if (opts.activeIndicators) this.activeIndicators = new Set(opts.activeIndicators);
    if (opts.hiddenIndicators) this.hiddenIndicators = new Set(opts.hiddenIndicators);
    if (opts.indicatorConfigs) this.indicatorConfigs = opts.indicatorConfigs;
    if (typeof opts.magnet === 'boolean') this.magnet = opts.magnet;
    if (typeof opts.lockDrawings === 'boolean') this.lockDrawings = opts.lockDrawings;
    if (typeof opts.hideDrawings === 'boolean') this.hideDrawings = opts.hideDrawings;
    this.render();
  }

  setVisibleCount(count) {
    if (!this.candles.length) return;
    this.viewCount = Math.max(20, Math.min(this.candles.length, count));
    this.viewEndOffset = 0;
    this.pricePanOffset = 0;
    this.render();
  }

  resetView() {
    this.viewCount = Math.min(120, Math.max(20, this.candles.length || 120));
    this.viewEndOffset = 0;
    this.pricePanOffset = 0;
    this.render();
  }

  setTool(tool) {
    this.tool = tool;
    this.draft = null;
    this.replayCutMode = false;
    const meta = DRAWING_TOOL_MAP[tool];
    this.canvas.style.cursor =
      meta?.mode === 'eraser' ? 'not-allowed' : meta?.mode === 'cursor' ? 'crosshair' : 'cell';
    this.render();
  }

  enableReplayCut() {
    this.replayCutMode = true;
    this.canvas.style.cursor = 'col-resize';
  }

  clearDrawings() {
    if (!this.drawings.length) return;
    this._pushUndo();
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
    this.width = Math.max(220, Math.floor(rect.width));
    this.height = Math.max(180, Math.floor(rect.height));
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

  _isVisible(id) {
    return this.activeIndicators.has(id) && !this.hiddenIndicators.has(id);
  }

  _layout() {
    const hasRsi = this._isVisible('rsi');
    const hasMacd = this._isVisible('macd');
    const subCount = (hasRsi ? 1 : 0) + (hasMacd ? 1 : 0);
    const w = Math.max(10, this.width - this.padLeft - this.padRight);
    const availH = Math.max(80, this.height - this.padTop - this.padBottom);
    const subH = subCount > 0 ? Math.max(58, Math.floor(availH * (subCount === 2 ? 0.18 : 0.23))) : 0;
    const mainH = Math.max(60, availH - subH * subCount);

    let yCursor = this.padTop + mainH;
    const rsi = hasRsi ? { x: this.padLeft, y: yCursor, w, h: subH } : null;
    if (hasRsi) yCursor += subH;
    const macd = hasMacd ? { x: this.padLeft, y: yCursor, w, h: subH } : null;
    return { main: { x: this.padLeft, y: this.padTop, w, h: mainH }, rsi, macd };
  }

  _txPrice(p, basePct = 1) {
    if (this.scaleMode === 'log' && p > 0) return Math.log(p);
    if (this.scaleMode === 'pct' && basePct) return ((p - basePct) / basePct) * 100;
    return p;
  }

  _invPrice(v, basePct = 1) {
    if (this.scaleMode === 'log') return Math.exp(v);
    if (this.scaleMode === 'pct') return basePct * (1 + v / 100);
    return v;
  }

  _computeBounds(items) {
    if (!items.length) return { min: 0, max: 1, basePct: 1 };
    const basePct = items[0].close || 1;
    let min = Infinity;
    let max = -Infinity;
    for (const c of items) {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    }
    const tMin = this._txPrice(min, basePct);
    const tMax = this._txPrice(max, basePct);
    const span = tMax - tMin || 0.001;
    const shift = span * this.pricePanOffset;
    const pad = span * 0.1;
    return { min: tMin - pad + shift, max: tMax + pad + shift, basePct };
  }

  _priceToY(price, bounds, pane) {
    const t = this._txPrice(price, bounds.basePct);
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
    const absIdx = startIdx + localIdx;
    const ratio = Math.max(0, Math.min(1, (pt.y - layout.main.y) / layout.main.h));
    const rawPrice = this._invPrice(bounds.max - ratio * (bounds.max - bounds.min), bounds.basePct);
    return { index: absIdx, price: this._snapPrice(absIdx, rawPrice) };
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

  _formatCountdown() {
    const periodMs = TIMEFRAME_MS[this.timeframe] || 900_000;
    const remSec = Math.max(0, Math.ceil((periodMs - (Date.now() % periodMs)) / 1000));
    const h = Math.floor(remSec / 3600);
    const m = Math.floor((remSec % 3600) / 60);
    const s = remSec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  _drawLineSeries(series, startIdx, endIdx, visCount, bounds, pane, color, width = 1.4, style = 'solid') {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (style === 'dashed') ctx.setLineDash([5, 4]);
    else if (style === 'dotted') ctx.setLineDash([2, 3]);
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
    if (shape.visible === false) return;
    const ctx = this.ctx;
    const stroke = shape.color || pal.drawing;

    // Freehand brush / highlighter
    if ((shape.type === 'brush' || shape.type === 'highlighter') && Array.isArray(shape.points)) {
      ctx.save();
      ctx.strokeStyle = shape.type === 'highlighter' ? hexToRgba('#f59e0b', 0.35) : stroke;
      ctx.lineWidth = shape.type === 'highlighter' ? 12 : 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      shape.points.forEach((p, idx) => {
        const x = this._indexToX(p.index, startIdx, visCount, pane);
        const y = this._priceToY(p.price, bounds, pane);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
      return;
    }

    // One-point horizontal / vertical / cross / label / flag
    if (shape.type === 'horizontal' || shape.type === 'hray' || shape.type === 'hline') {
      const y = this._priceToY(shape.price ?? shape.p1?.price ?? 0, bounds, pane);
      const xStart = shape.type === 'hray' ? this._indexToX(shape.index ?? shape.p1?.index ?? startIdx, startIdx, visCount, pane) : pane.x;
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(xStart, y);
      ctx.lineTo(pane.x + pane.w, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = stroke;
      ctx.fillRect(pane.x + pane.w + 2, y - 8, this.padRight - 4, 16);
      ctx.fillStyle = '#fff';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText((shape.price ?? 0).toFixed(this.digits), pane.x + pane.w + 6, y + 3);
      ctx.restore();
      return;
    }

    if (shape.type === 'vertical' || shape.type === 'vline' || shape.type === 'crossline') {
      const x = this._indexToX(shape.index ?? shape.p1?.index ?? 0, startIdx, visCount, pane);
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x, pane.y);
      ctx.lineTo(x, pane.y + pane.h);
      if (shape.type === 'crossline') {
        const y = this._priceToY(shape.price ?? shape.p1?.price ?? 0, bounds, pane);
        ctx.moveTo(pane.x, y);
        ctx.lineTo(pane.x + pane.w, y);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (shape.type === 'avwap' && shape.p1) {
      const anchor = Math.max(0, shape.p1.index);
      let pv = 0;
      let vol = 0;
      ctx.save();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = anchor; i < this.candles.length; i += 1) {
        const c = this.candles[i];
        const v = c.volume || 1;
        pv += ((c.high + c.low + c.close) / 3) * v;
        vol += v;
        const x = this._indexToX(i, startIdx, visCount, pane);
        const y = this._priceToY(pv / vol, bounds, pane);
        if (i === anchor) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Icons & annotations
    if (shape.p1 && (shape.glyph || shape.type.startsWith('icon_'))) {
      const x = this._indexToX(shape.p1.index, startIdx, visCount, pane);
      const y = this._priceToY(shape.p1.price, bounds, pane);
      ctx.save();
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = shape.type === 'icon_down' ? pal.bear : shape.type === 'icon_up' ? pal.bull : pal.fib;
      ctx.fillText(shape.glyph || '★', x - 6, y + 6);
      ctx.restore();
      return;
    }

    if (shape.p1 && (shape.text || shape.type === 'pricelabel' || shape.type === 'flagmark')) {
      const x = this._indexToX(shape.p1.index, startIdx, visCount, pane);
      const y = this._priceToY(shape.p1.price, bounds, pane);
      const label = shape.text || `${shape.p1.price.toFixed(this.digits)}`;
      ctx.save();
      ctx.font = '11px sans-serif';
      const tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = pal.tagBg;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.fillRect(x, y - 18, tw, 18);
      ctx.strokeRect(x, y - 18, tw, 18);
      ctx.fillStyle = pal.tagText;
      ctx.fillText(label, x + 5, y - 5);
      ctx.restore();
      return;
    }

    if (!shape.p1 || !shape.p2) return;
    const x1 = this._indexToX(shape.p1.index, startIdx, visCount, pane);
    const y1 = this._priceToY(shape.p1.price, bounds, pane);
    const x2 = this._indexToX(shape.p2.index, startIdx, visCount, pane);
    const y2 = this._priceToY(shape.p2.price, bounds, pane);

    // Fibonacci & Gann
    if (shape.type === 'fib' || shape.type === 'fibext' || shape.type === 'fibchannel' || shape.type === 'gannbox' || shape.type === 'gannsquare') {
      const levels = shape.type === 'fibext' ? FIB_EXT_LEVELS : FIB_LEVELS;
      const lx = Math.min(x1, x2);
      const rx = Math.max(x1, x2, lx + 70);
      const diff = shape.p2.price - shape.p1.price;
      ctx.save();
      ctx.font = '10px ui-monospace, monospace';
      for (const lvl of levels) {
        const price = shape.p2.price - diff * lvl;
        const y = this._priceToY(price, bounds, pane);
        ctx.strokeStyle = lvl === 0.618 ? pal.fib : hexToRgba(pal.fib, 0.45);
        ctx.lineWidth = lvl === 0.618 ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(lx, y);
        ctx.lineTo(rx, y);
        ctx.stroke();
        ctx.fillStyle = pal.fib;
        ctx.fillText(`${(lvl * 100).toFixed(1)}% ${price.toFixed(this.digits)}`, lx + 4, y - 3);
      }
      if (shape.type === 'gannbox' || shape.type === 'gannsquare') {
        ctx.strokeStyle = hexToRgba(pal.fib, 0.4);
        ctx.strokeRect(lx, Math.min(y1, y2), rx - lx, Math.abs(y2 - y1));
        ctx.beginPath();
        ctx.moveTo(lx, Math.min(y1, y2));
        ctx.lineTo(rx, Math.max(y1, y2));
        ctx.moveTo(lx, Math.max(y1, y2));
        ctx.lineTo(rx, Math.min(y1, y2));
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (shape.type === 'fibtime' || shape.type === 'cyclic' || shape.type === 'timecycles') {
      const step = Math.max(4, Math.abs(x2 - x1));
      const fibs = [1, 2, 3, 5, 8, 13, 21];
      ctx.save();
      ctx.strokeStyle = hexToRgba(pal.fib, 0.6);
      for (const f of fibs) {
        const vx = Math.min(x1, x2) + (shape.type === 'fibtime' ? step * (f * 0.4) : step * f * 0.5);
        if (vx > pane.x + pane.w) break;
        ctx.beginPath();
        ctx.moveTo(vx, pane.y);
        ctx.lineTo(vx, pane.y + pane.h);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Zones, Rectangles, OB, FVG, Session Box
    if (['rectangle', 'order_block', 'fvg_zone', 'session_box', 'rotrect', 'pricerange', 'daterange', 'datepricerange', 'measure'].includes(shape.type)) {
      const rx = Math.min(x1, x2);
      const ry = Math.min(y1, y2);
      const rw = Math.abs(x2 - x1);
      const rh = Math.abs(y2 - y1);
      const fill =
        shape.type === 'order_block' ? pal.obFill :
        shape.type === 'fvg_zone' ? pal.fvgFill :
        shape.type.includes('range') || shape.type === 'measure' ? pal.measureFill : pal.rectFill;
      ctx.save();
      ctx.fillStyle = fill;
      ctx.strokeStyle = shape.type === 'fvg_zone' ? '#a855f7' : stroke;
      ctx.lineWidth = 1.2;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      const tag =
        shape.type === 'order_block' ? 'OB' :
        shape.type === 'fvg_zone' ? 'FVG' :
        shape.type === 'session_box' ? 'KZ' :
        (shape.type.includes('range') || shape.type === 'measure')
          ? `${(shape.p2.price - shape.p1.price).toFixed(this.digits)} · ${Math.abs(shape.p2.index - shape.p1.index)}b`
          : '';
      if (tag) {
        ctx.fillStyle = pal.tagBg;
        ctx.font = 'bold 10px ui-monospace, monospace';
        const tw = ctx.measureText(tag).width + 8;
        ctx.fillRect(rx, Math.max(pane.y, ry - 16), tw, 15);
        ctx.fillStyle = pal.tagText;
        ctx.fillText(tag, rx + 4, Math.max(pane.y + 10, ry - 5));
      }
      ctx.restore();
      return;
    }

    // Long / Short Position R:R box
    if (shape.type === 'longpos' || shape.type === 'shortpos') {
      const isLong = shape.type === 'longpos';
      const lx = Math.min(x1, x2);
      const rw = Math.max(48, Math.abs(x2 - x1));
      const rh = Math.max(24, Math.abs(y2 - y1));
      const targetY = isLong ? y1 - rh : y1 + rh;
      const stopY = isLong ? y1 + rh * 0.5 : y1 - rh * 0.5;
      ctx.save();
      ctx.fillStyle = pal.measureFill;
      ctx.fillRect(lx, Math.min(y1, targetY), rw, Math.abs(targetY - y1));
      ctx.fillStyle = pal.shortFill;
      ctx.fillRect(lx, Math.min(y1, stopY), rw, Math.abs(stopY - y1));
      ctx.strokeStyle = pal.tagText;
      ctx.beginPath();
      ctx.moveTo(lx, y1);
      ctx.lineTo(lx + rw, y1);
      ctx.stroke();
      ctx.fillStyle = pal.tagBg;
      ctx.fillRect(lx, y1 - 9, 54, 16);
      ctx.fillStyle = pal.tagText;
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.fillText(isLong ? 'LONG 2R' : 'SHORT 2R', lx + 4, y1 + 3);
      ctx.restore();
      return;
    }

    // Circles / Ellipses / Fib Circles / Arcs
    if (['circle', 'ellipse', 'fibcircles', 'fibarcs', 'arc'].includes(shape.type)) {
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2;
      const rx = Math.max(6, Math.abs(x2 - x1) / 2);
      const ry = shape.type === 'circle' ? rx : Math.max(6, Math.abs(y2 - y1) / 2);
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, shape.type === 'arc' ? Math.PI : Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Channel / Pitchfork / Fan
    if (['channel', 'disjoint', 'pitchfork', 'schiff', 'mod_schiff', 'insidefork', 'gannfan', 'fibfan'].includes(shape.type)) {
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.3;
      const offset = Math.max(18, Math.abs(y2 - y1) * 0.45);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.moveTo(x1, y1 + offset);
      ctx.lineTo(x2, y2 + offset);
      if (shape.type === 'channel' || shape.type.includes('pitch') || shape.type.includes('fork') || shape.type.includes('schiff')) {
        ctx.setLineDash([4, 4]);
        ctx.moveTo(x1, y1 + offset / 2);
        ctx.lineTo(x2, y2 + offset / 2);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Default line / ray / extended / patterns / arrows
    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (shape.type === 'extended' && x2 !== x1) {
      const slope = (y2 - y1) / (x2 - x1);
      ctx.moveTo(pane.x, y1 + slope * (pane.x - x1));
      ctx.lineTo(pane.x + pane.w, y1 + slope * (pane.x + pane.w - x1));
    } else if (shape.type === 'ray' && x2 !== x1) {
      const slope = (y2 - y1) / (x2 - x1);
      const ex = x2 > x1 ? pane.x + pane.w : pane.x;
      ctx.moveTo(x1, y1);
      ctx.lineTo(ex, y1 + slope * (ex - x1));
    } else if (['xabcd', 'cypher', 'elliott', 'headshoulders', 'abcd', 'threedrives', 'elliott_abc'].includes(shape.type)) {
      const pts = 5;
      for (let k = 0; k <= pts; k += 1) {
        const px = x1 + ((x2 - x1) * k) / pts;
        const py = k % 2 === 0 ? y1 : y2;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    } else {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();

    if (shape.type === 'infoline' || shape.type === 'trendangle') {
      const angle = (Math.atan2(y1 - y2, x2 - x1) * 180) / Math.PI;
      const diff = shape.p2.price - shape.p1.price;
      const label = shape.type === 'trendangle' ? `${angle.toFixed(1)}°` : `${diff >= 0 ? '+' : ''}${diff.toFixed(this.digits)}`;
      ctx.fillStyle = pal.tagBg;
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillRect((x1 + x2) / 2, (y1 + y2) / 2 - 14, 58, 15);
      ctx.fillStyle = pal.tagText;
      ctx.fillText(label, (x1 + x2) / 2 + 4, (y1 + y2) / 2 - 3);
    }
    ctx.restore();
  }

  _renderRsiPane(pane, startIdx, endIdx, visCount, pal) {
    const ctx = this.ctx;
    const cfg = this.indicatorConfigs.rsi || INDICATOR_DEFAULTS.rsi;
    const rsi = calcRSI(this.candles, cfg.length || 14);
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
    ctx.strokeStyle = cfg.color || '#a855f7';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    let started = false;
    for (let i = startIdx; i < endIdx; i += 1) {
      if (rsi[i] == null) continue;
      const x = this._indexToX(i, startIdx, visCount, pane);
      const y = toY(rsi[i]);
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = pal.axisText;
    ctx.font = '10px ui-monospace, monospace';
    const lastRsi = rsi[endIdx - 1];
    ctx.fillText(`RSI(${cfg.length || 14}) ${lastRsi != null ? lastRsi.toFixed(1) : '—'}`, pane.x + 6, pane.y + 13);
    ctx.restore();
  }

  _renderMacdPane(pane, startIdx, endIdx, visCount, pal) {
    const ctx = this.ctx;
    const cfg = this.indicatorConfigs.macd || INDICATOR_DEFAULTS.macd;
    const { macd, signal, histogram } = calcMACD(this.candles, cfg.fast || 12, cfg.slow || 26, cfg.signal || 9);
    ctx.save();
    ctx.strokeStyle = pal.paneDivider;
    ctx.beginPath();
    ctx.moveTo(0, pane.y);
    ctx.lineTo(this.width, pane.y);
    ctx.stroke();
    let maxAbs = 0;
    for (let i = startIdx; i < endIdx; i += 1) {
      for (const v of [macd[i], signal[i], histogram[i]]) if (v != null) maxAbs = Math.max(maxAbs, Math.abs(v));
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
    const drawSub = (arr, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      let started = false;
      for (let i = startIdx; i < endIdx; i += 1) {
        if (arr[i] == null) continue;
        const x = this._indexToX(i, startIdx, visCount, pane);
        const y = midY - arr[i] * scale;
        if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    drawSub(macd, '#2962ff');
    drawSub(signal, '#f59e0b');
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

    // Price grid
    ctx.strokeStyle = pal.grid;
    ctx.fillStyle = pal.axisText;
    ctx.font = '10px ui-monospace, monospace';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i += 1) {
      const ratio = i / 5;
      const y = main.y + ratio * main.h;
      const rawVal = bounds.max - ratio * (bounds.max - bounds.min);
      const label = this.scaleMode === 'pct'
        ? `${rawVal >= 0 ? '+' : ''}${rawVal.toFixed(2)}%`
        : this._invPrice(rawVal, bounds.basePct).toFixed(this.digits);
      ctx.beginPath();
      ctx.moveTo(main.x, y);
      ctx.lineTo(main.x + main.w, y);
      ctx.stroke();
      ctx.fillText(label, main.x + main.w + 6, y + 3);
    }

    if (items.length) {
      // Time grid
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

      // Market Sessions (UTC high-low boxes)
      if (this._isVisible('sessions')) {
        const sCfg = this.indicatorConfigs.sessions || INDICATOR_DEFAULTS.sessions;
        const boxes = calcSessions(this.candles, sCfg.sessions);
        const alpha = (sCfg.opacity ?? 14) / 100;
        for (const box of boxes) {
          if (box.endIndex < startIdx || box.startIndex >= endIdx) continue;
          const x1 = this._indexToX(Math.max(startIdx, box.startIndex), startIdx, visCount, main);
          const x2 = this._indexToX(Math.min(endIdx - 1, box.endIndex), startIdx, visCount, main);
          const y1 = this._priceToY(box.high, bounds, main);
          const y2 = this._priceToY(box.low, bounds, main);
          ctx.save();
          ctx.fillStyle = hexToRgba(box.color, alpha);
          ctx.strokeStyle = hexToRgba(box.color, 0.45);
          ctx.lineWidth = 1;
          ctx.fillRect(x1, y1, Math.max(4, x2 - x1), Math.max(4, y2 - y1));
          ctx.strokeRect(x1, y1, Math.max(4, x2 - x1), Math.max(4, y2 - y1));
          ctx.fillStyle = box.color;
          ctx.font = 'bold 9px ui-monospace, monospace';
          ctx.fillText(box.name.toUpperCase(), x1 + 3, y1 + 10);
          ctx.restore();
        }
      }

      // Volume overlay
      if (this._isVisible('volume')) {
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
      if (this._isVisible('bb')) {
        const bbCfg = this.indicatorConfigs.bb || INDICATOR_DEFAULTS.bb;
        const bb = calcBollinger(this.candles, bbCfg.length || 20, bbCfg.mult || 2);
        const col = hexToRgba(bbCfg.color || '#64748b', (bbCfg.opacity ?? 75) / 100);
        this._drawLineSeries(bb.upper, startIdx, endIdx, visCount, bounds, main, col, 1);
        this._drawLineSeries(bb.mid, startIdx, endIdx, visCount, bounds, main, hexToRgba(bbCfg.color || '#64748b', 0.45), 1, 'dashed');
        this._drawLineSeries(bb.lower, startIdx, endIdx, visCount, bounds, main, col, 1);
      }

      // Chart series by type
      const step = main.w / visCount;
      const bodyW = Math.max(2, step * 0.62);
      if (this.chartType === 'line' || this.chartType === 'linemarkers' || this.chartType === 'stepline' || this.chartType === 'area') {
        ctx.save();
        ctx.beginPath();
        items.forEach((c, idx) => {
          const x = this._indexToX(startIdx + idx, startIdx, visCount, main);
          const y = this._priceToY(c.close, bounds, main);
          if (idx === 0) ctx.moveTo(x, y);
          else if (this.chartType === 'stepline') {
            const prevY = this._priceToY(items[idx - 1].close, bounds, main);
            ctx.lineTo(x, prevY);
            ctx.lineTo(x, y);
          } else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = pal.line;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        if (this.chartType === 'area') {
          ctx.lineTo(this._indexToX(endIdx - 1, startIdx, visCount, main), main.y + main.h);
          ctx.lineTo(this._indexToX(startIdx, startIdx, visCount, main), main.y + main.h);
          ctx.closePath();
          const grad = ctx.createLinearGradient(0, main.y, 0, main.y + main.h);
          grad.addColorStop(0, pal.areaTop);
          grad.addColorStop(1, pal.areaBot);
          ctx.fillStyle = grad;
          ctx.fill();
        }
        if (this.chartType === 'linemarkers') {
          ctx.fillStyle = pal.line;
          items.forEach((c, idx) => {
            const x = this._indexToX(startIdx + idx, startIdx, visCount, main);
            const y = this._priceToY(c.close, bounds, main);
            ctx.beginPath();
            ctx.arc(x, y, 2.2, 0, Math.PI * 2);
            ctx.fill();
          });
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

      // Double EMA (9 & 15)
      if (this._isVisible('dema915')) {
        const cfg = this.indicatorConfigs.dema915 || INDICATOR_DEFAULTS.dema915;
        const { fast, slow } = calcDoubleEMA(this.candles, cfg);
        const alpha = (cfg.opacity ?? 90) / 100;
        const w = cfg.width || 2;
        this._drawLineSeries(fast, startIdx, endIdx, visCount, bounds, main, hexToRgba(cfg.fastColor || '#22d3ee', alpha), w, cfg.style);
        this._drawLineSeries(slow, startIdx, endIdx, visCount, bounds, main, hexToRgba(cfg.slowColor || '#f59e0b', alpha), w, cfg.style);
      }

      if (this._isVisible('ema20')) {
        const cfg = this.indicatorConfigs.ema20 || INDICATOR_DEFAULTS.ema20;
        this._drawLineSeries(calcEMA(this.candles, cfg.length || 20), startIdx, endIdx, visCount, bounds, main, hexToRgba(cfg.color, (cfg.opacity ?? 90) / 100), cfg.width || 1.5);
      }
      if (this._isVisible('ema50')) {
        const cfg = this.indicatorConfigs.ema50 || INDICATOR_DEFAULTS.ema50;
        this._drawLineSeries(calcEMA(this.candles, cfg.length || 50), startIdx, endIdx, visCount, bounds, main, hexToRgba(cfg.color, (cfg.opacity ?? 90) / 100), cfg.width || 1.5);
      }
      if (this._isVisible('sma20')) {
        const cfg = this.indicatorConfigs.sma20 || INDICATOR_DEFAULTS.sma20;
        this._drawLineSeries(calcSMA(this.candles, cfg.length || 20), startIdx, endIdx, visCount, bounds, main, hexToRgba(cfg.color, (cfg.opacity ?? 85) / 100), cfg.width || 1.5);
      }
      if (this._isVisible('vwap')) {
        const cfg = this.indicatorConfigs.vwap || INDICATOR_DEFAULTS.vwap;
        this._drawLineSeries(calcVWAP(this.candles), startIdx, endIdx, visCount, bounds, main, hexToRgba(cfg.color, (cfg.opacity ?? 85) / 100), cfg.width || 1.5);
      }

      // Live price line + bar close countdown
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
          ctx.fillRect(main.x + main.w + 2, y - 10, this.padRight - 4, 28);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillText(Number(this.livePrice).toFixed(this.digits), main.x + main.w + 6, y + 1);
          ctx.font = '9px ui-monospace, monospace';
          ctx.fillText(this._formatCountdown(), main.x + main.w + 6, y + 13);
          ctx.restore();
        }
      }
    }

    // Drawings
    if (!this.hideDrawings) {
      for (const shape of this.drawings) this._drawShape(shape, startIdx, visCount, bounds, main, pal);
      if (this.draft) this._drawShape(this.draft, startIdx, visCount, bounds, main, pal);
    }

    if (layout.rsi) this._renderRsiPane(layout.rsi, startIdx, endIdx, visCount, pal);
    if (layout.macd) this._renderMacdPane(layout.macd, startIdx, endIdx, visCount, pal);

    // Axis separator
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
