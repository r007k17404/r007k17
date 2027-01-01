(() => {
  /* ── Complete TradingView Drawing Tool Catalog (8 Categories) ── */
  const DRAWING_CATALOG = [
    {
      id: 'cursors',
      label: 'Cursors',
      tools: [
        { id: 'select', name: 'Cross', glyph: '┼', shortcut: 'Esc', kind: 'cursor' },
        { id: 'dot', name: 'Dot', glyph: '•', shortcut: '', kind: 'cursor' },
        { id: 'arrow_cursor', name: 'Arrow', glyph: '↖', shortcut: '', kind: 'cursor' },
        { id: 'demo_cursor', name: 'Demonstration', glyph: '◎', shortcut: '', kind: 'cursor' },
        { id: 'eraser', name: 'Eraser', glyph: '⌫', shortcut: '', kind: 'cursor' }
      ]
    },
    {
      id: 'trend',
      label: 'Trend Line Tools',
      tools: [
        { id: 'trend', name: 'Trend Line', glyph: '╱', shortcut: 'Alt+T', mode: '2pt' },
        { id: 'ray', name: 'Ray', glyph: '↗', shortcut: '', mode: '2pt' },
        { id: 'infoline', name: 'Info Line', glyph: '📐', shortcut: '', mode: '2pt' },
        { id: 'extended', name: 'Extended Line', glyph: '⤢', shortcut: '', mode: '2pt' },
        { id: 'trendangle', name: 'Trend Angle', glyph: '∠', shortcut: '', mode: '2pt' },
        { id: 'horizontal', name: 'Horizontal Line', glyph: '―', shortcut: 'Alt+H', mode: '1pt' },
        { id: 'hray', name: 'Horizontal Ray', glyph: '╶→', shortcut: 'Alt+J', mode: '1pt' },
        { id: 'vertical', name: 'Vertical Line', glyph: '│', shortcut: 'Alt+V', mode: '1pt' },
        { id: 'crossline', name: 'Cross Line', glyph: '╋', shortcut: 'Alt+C', mode: '1pt' },
        { id: 'channel', name: 'Parallel Channel', glyph: '⫘', shortcut: '', mode: '3pt_channel' },
        { id: 'regression', name: 'Regression Trend', glyph: '⟋', shortcut: '', mode: '2pt' },
        { id: 'flattop', name: 'Flat Top/Bottom', glyph: '⏠', shortcut: '', mode: '3pt_channel' },
        { id: 'disjoint', name: 'Disjoint Channel', glyph: '⫽', shortcut: '', mode: '3pt_channel' },
        { id: 'pitchfork', name: 'Pitchfork', glyph: '⋔', shortcut: '', mode: '2pt' },
        { id: 'schiff', name: 'Schiff Pitchfork', glyph: 'Ψ', shortcut: '', mode: '2pt' },
        { id: 'mod_schiff', name: 'Modified Schiff Pitchfork', glyph: 'Psi', shortcut: '', mode: '2pt' },
        { id: 'insidefork', name: 'Inside Pitchfork', glyph: '⑂', shortcut: '', mode: '2pt' }
      ]
    },
    {
      id: 'fib',
      label: 'Gann & Fibonacci',
      tools: [
        { id: 'fib', name: 'Fib Retracement', glyph: '≡', shortcut: 'Alt+F', mode: '2pt' },
        { id: 'fibext', name: 'Trend-Based Fib Extension', glyph: '⫶', shortcut: '', mode: '2pt' },
        { id: 'fibchannel', name: 'Fib Channel', glyph: '⫣', shortcut: '', mode: '3pt_channel' },
        { id: 'fibtime', name: 'Fib Time Zone', glyph: '⫴', shortcut: '', mode: '2pt' },
        { id: 'fibfan', name: 'Fib Speed Resistance Fan', glyph: '⋉', shortcut: '', mode: '2pt' },
        { id: 'fibcircles', name: 'Fib Circles', glyph: '◎', shortcut: '', mode: '2pt' },
        { id: 'fibspiral', name: 'Fib Spiral', glyph: '꩜', shortcut: '', mode: '2pt' },
        { id: 'fibarcs', name: 'Fib Speed Resistance Arcs', glyph: '◠', shortcut: '', mode: '2pt' },
        { id: 'fibwedge', name: 'Fib Wedge', glyph: '◺', shortcut: '', mode: '2pt' },
        { id: 'gannbox', name: 'Gann Box', glyph: '⊞', shortcut: '', mode: '2pt' },
        { id: 'gannsquare', name: 'Gann Square Fixed', glyph: '⊠', shortcut: '', mode: '2pt' },
        { id: 'gannfan', name: 'Gann Fan', glyph: '∠', shortcut: '', mode: '2pt' }
      ]
    },
    {
      id: 'patterns',
      label: 'Patterns',
      tools: [
        { id: 'xabcd', name: 'XABCD Pattern', glyph: 'W', shortcut: '', mode: '2pt' },
        { id: 'cypher', name: 'Cypher Pattern', glyph: 'M', shortcut: '', mode: '2pt' },
        { id: 'headshoulders', name: 'Head and Shoulders', glyph: '⋀', shortcut: '', mode: '2pt' },
        { id: 'abcd', name: 'ABCD Pattern', glyph: 'N', shortcut: '', mode: '2pt' },
        { id: 'triangle_pat', name: 'Triangle Pattern', glyph: '△', shortcut: '', mode: '2pt' },
        { id: 'threedrives', name: 'Three Drives Pattern', glyph: '∿', shortcut: '', mode: '2pt' },
        { id: 'elliott', name: 'Elliott Impulse Wave (12345)', glyph: '5', shortcut: '', mode: '2pt' },
        { id: 'elliott_abc', name: 'Elliott Correction Wave (ABC)', glyph: 'C', shortcut: '', mode: '2pt' },
        { id: 'cyclic', name: 'Cyclic Lines', glyph: '‖', shortcut: '', mode: '2pt' },
        { id: 'timecycles', name: 'Time Cycles', glyph: '◠', shortcut: '', mode: '2pt' },
        { id: 'sine', name: 'Sine Line', glyph: '∼', shortcut: '', mode: '2pt' }
      ]
    },
    {
      id: 'forecast',
      label: 'Forecasting & Measurement',
      tools: [
        { id: 'longpos', name: 'Long Position', glyph: '▲', shortcut: '', mode: '3pt' },
        { id: 'shortpos', name: 'Short Position', glyph: '▼', shortcut: '', mode: '3pt' },
        { id: 'forecast', name: 'Forecast', glyph: '↗', shortcut: '', mode: '2pt' },
        { id: 'barspattern', name: 'Bars Pattern', glyph: '📊', shortcut: '', mode: '2pt' },
        { id: 'ghost', name: 'Ghost Feed', glyph: '⟿', shortcut: '', mode: '2pt' },
        { id: 'avwap', name: 'Anchored VWAP', glyph: 'V', shortcut: '', mode: '1pt' },
        { id: 'frvp', name: 'Fixed Range Volume Profile', glyph: '▥', shortcut: '', mode: '2pt' },
        { id: 'anchored_frvp', name: 'Anchored Volume Profile', glyph: '▤', shortcut: '', mode: '1pt' },
        { id: 'projection', name: 'Projection', glyph: '◿', shortcut: '', mode: '2pt' },
        { id: 'session_box', name: 'Session / Killzone Box', glyph: '▯', shortcut: '', mode: '2pt' },
        { id: 'pricerange', name: 'Price Range', glyph: '↕', shortcut: '', mode: '2pt' },
        { id: 'daterange', name: 'Date Range', glyph: '↔', shortcut: '', mode: '2pt' },
        { id: 'datepricerange', name: 'Date & Price Range', glyph: '⤢', shortcut: '', mode: '2pt' }
      ]
    },
    {
      id: 'shapes',
      label: 'Geometric Shapes',
      tools: [
        { id: 'brush', name: 'Brush', glyph: '✎', shortcut: '', mode: 'free' },
        { id: 'highlighter', name: 'Highlighter', glyph: '🖍', shortcut: '', mode: 'free' },
        { id: 'arrowmarker', name: 'Arrow Marker', glyph: '➤', shortcut: '', mode: '2pt' },
        { id: 'arrowshape', name: 'Arrow', glyph: '➜', shortcut: '', mode: '2pt' },
        { id: 'rectangle', name: 'Rectangle', glyph: '▭', shortcut: 'Alt+Shift+R', mode: '2pt' },
        { id: 'order_block', name: 'Order Block (OB)', glyph: 'OB', shortcut: '', mode: '2pt' },
        { id: 'fvg_zone', name: 'Fair Value Gap (FVG)', glyph: 'FVG', shortcut: '', mode: '2pt' },
        { id: 'rotrect', name: 'Rotated Rectangle', glyph: '◇', shortcut: '', mode: '2pt' },
        { id: 'path', name: 'Path', glyph: '⟿', shortcut: '', mode: 'free' },
        { id: 'circle', name: 'Circle', glyph: '◯', shortcut: '', mode: '2pt' },
        { id: 'ellipse', name: 'Ellipse', glyph: '⬭', shortcut: '', mode: '2pt' },
        { id: 'polyline', name: 'Polyline', glyph: '⏣', shortcut: '', mode: 'free' },
        { id: 'triangle_shape', name: 'Triangle', glyph: '▲', shortcut: '', mode: '3pt_channel' },
        { id: 'arc', name: 'Arc', glyph: '⌒', shortcut: '', mode: '2pt' },
        { id: 'curve', name: 'Curve', glyph: '⌢', shortcut: '', mode: '2pt' },
        { id: 'doublecurve', name: 'Double Curve', glyph: '∫', shortcut: '', mode: '2pt' }
      ]
    },
    {
      id: 'annotation',
      label: 'Annotation Tools',
      tools: [
        { id: 'text', name: 'Text', glyph: 'T', shortcut: '', mode: 'text' },
        { id: 'anchoredtext', name: 'Anchored Text', glyph: '⊤', shortcut: '', mode: 'text' },
        { id: 'note', name: 'Note', glyph: '📝', shortcut: '', mode: 'text' },
        { id: 'pricenote', name: 'Price Note', glyph: '🏷', shortcut: '', mode: 'text' },
        { id: 'pin', name: 'Pin', glyph: '📌', shortcut: '', mode: '1pt' },
        { id: 'callout', name: 'Callout', glyph: '💬', shortcut: '', mode: 'text' },
        { id: 'comment', name: 'Comment', glyph: '💭', shortcut: '', mode: 'text' },
        { id: 'pricelabel', name: 'Price Label', glyph: '🔖', shortcut: '', mode: '1pt' },
        { id: 'signpost', name: 'Signpost', glyph: '🪧', shortcut: '', mode: 'text' },
        { id: 'flagmark', name: 'Flag Mark', glyph: '⚑', shortcut: '', mode: '1pt' }
      ]
    },
    {
      id: 'icons',
      label: 'Icons & Markers',
      tools: [
        { id: 'icon_up', name: 'Arrow Mark Up', glyph: '⬆', shortcut: '', mode: '1pt' },
        { id: 'icon_down', name: 'Arrow Mark Down', glyph: '⬇', shortcut: '', mode: '1pt' },
        { id: 'icon_star', name: 'Star', glyph: '★', shortcut: '', mode: '1pt' },
        { id: 'icon_heart', name: 'Heart', glyph: '♥', shortcut: '', mode: '1pt' },
        { id: 'icon_flag', name: 'Flag', glyph: '🚩', shortcut: '', mode: '1pt' },
        { id: 'icon_check', name: 'Check', glyph: '✔', shortcut: '', mode: '1pt' },
        { id: 'icon_warn', name: 'Warning', glyph: '⚠', shortcut: '', mode: '1pt' },
        { id: 'icon_cross', name: 'Cross Mark', glyph: '✖', shortcut: '', mode: '1pt' },
        { id: 'icon_bolt', name: 'Bolt', glyph: '⚡', shortcut: '', mode: '1pt' },
        { id: 'icon_diamond', name: 'Diamond', glyph: '◆', shortcut: '', mode: '1pt' }
      ]
    }
  ];

  const TOOL_META = {};
  const TOOL_NAMES = { measure: 'Measure' };
  const DRAWING_TYPES = new Set();
  for (const cat of DRAWING_CATALOG) {
    for (const t of cat.tools) {
      TOOL_META[t.id] = { ...t, category: cat.id };
      TOOL_NAMES[t.id] = t.name;
      if (t.kind !== 'cursor') DRAWING_TYPES.add(t.id);
    }
  }
  const ICON_GLYPHS = {
    icon_up: '⬆',
    icon_down: '⬇',
    icon_star: '★',
    icon_heart: '♥',
    icon_flag: '🚩',
    icon_check: '✔',
    icon_warn: '⚠',
    icon_cross: '✖',
    icon_bolt: '⚡',
    icon_diamond: '◆',
    flagmark: '⚑',
    pin: '📌'
  };

  const FIB_LEVELS = [
    { ratio: 0, enabled: true, color: '#787b86' }, { ratio: 0.236, enabled: false, color: '#787b86' },
    { ratio: 1, enabled: true, color: '#787b86' }, { ratio: 0.5, enabled: false, color: '#787b86' },
    { ratio: 0.5, enabled: true, color: '#00bcd4' }, { ratio: 0.786, enabled: false, color: '#787b86' },
    { ratio: 0.62, enabled: true, color: '#787b86' }, { ratio: 1.618, enabled: false, color: '#787b86' },
    { ratio: 0.71, enabled: true, color: '#787b86' }, { ratio: 3.618, enabled: false, color: '#787b86' },
    { ratio: 0.79, enabled: true, color: '#787b86' }, { ratio: 1.272, enabled: false, color: '#787b86' },
    { ratio: 1.414, enabled: false, color: '#787b86' }, { ratio: 2.272, enabled: false, color: '#787b86' },
    { ratio: 2.414, enabled: false, color: '#787b86' }, { ratio: 2, enabled: false, color: '#787b86' },
    { ratio: 3, enabled: false, color: '#787b86' }, { ratio: 3.272, enabled: false, color: '#787b86' },
    { ratio: 3.414, enabled: false, color: '#787b86' }, { ratio: 4, enabled: false, color: '#787b86' },
    { ratio: 4.272, enabled: false, color: '#787b86' }, { ratio: 4.414, enabled: false, color: '#787b86' },
    { ratio: 4.618, enabled: false, color: '#787b86' }, { ratio: 4.764, enabled: false, color: '#787b86' }
  ];
  const FIB_EXT_LEVELS = [0, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618, 2, 2.618, 3.618, 4.236];
  const FIB_COLORS = ['#787b86', '#f23645', '#ff9800', '#4caf50', '#089981', '#00bcd4', '#787b86', '#2962ff', '#9c27b0', '#e91e63', '#ff5252', '#7e57c2', '#0097a7'];
  function defaultFibLevels(type) {
    if (type !== 'fibext') return FIB_LEVELS.map(lv => ({ ...lv }));
    return FIB_EXT_LEVELS.map((ratio, i) => ({ ratio, enabled: true, color: FIB_COLORS[i % FIB_COLORS.length] }));
  }
  const FIB_TIME_SEQ = [0, 1, 2, 3, 5, 8, 13, 21];
  const PALETTE = ['#2962ff', '#089981', '#f23645', '#f5a623', '#ab47bc', '#26c6da', '#d1d4dc'];
  const DEFAULT_RIGHT_OFFSET = -8; // TradingView-style breathing room on right side!
  const DEFAULT_SETTINGS = {
    bg: '#131722',
    gridColor: '#222631',
    axisText: '#9aa0b0',
    scaleTextSize: 11,
    crosshair: '#758696',
    crosshairStyle: 'dashed',
    upColor: '#089981',
    downColor: '#f23645',
    borderUpColor: '#089981',
    borderDownColor: '#f23645',
    wickUpColor: '#089981',
    wickDownColor: '#f23645',
    showGridV: true,
    showGridH: true,
    showVolume: true,
    showLiveLine: true,
    showCountdown: true,
    showWatermark: true,
    showOHLC: true,
    showBarChange: true,
    showIndValues: true,
    scalePosition: 'right',
    timeFormat24: true,
    timezone: 'UTC',
    chartType: 'candles',
    logScale: false,
    percentScale: false,
    indexed100: false,
    invertScale: false,
    magnet: false,
    keepDrawing: false,
    lockAll: false,
    hideAll: false
  };
  const INDICATORS_META = {
    dema915: { label: 'DEMA', desc: 'Double EMA (9 & 15)', category: 'Trend', color: '#00e5ff', color2: '#f59e0b', period: 9, period2: 15, hasMult: false, hasPeriod: true },
    ema20: { label: 'EMA', desc: 'Exponential Moving Average', category: 'Trend', color: '#2962ff', period: 20, hasMult: false, hasPeriod: true },
    ema50: { label: 'EMA', desc: 'Exponential Moving Average (Slow)', category: 'Trend', color: '#f5a623', period: 50, hasMult: false, hasPeriod: true },
    sma20: { label: 'SMA', desc: 'Simple Moving Average', category: 'Trend', color: '#ab47bc', period: 20, hasMult: false, hasPeriod: true },
    bb20: { label: 'BB', desc: 'Bollinger Bands', category: 'Volatility', color: '#26c6da', period: 20, mult: 2, hasMult: true, hasPeriod: true },
    vwap: { label: 'VWAP', desc: 'Volume Weighted Average Price', category: 'Volume', color: '#ec407a', period: 1, hasMult: false, hasPeriod: false },
    sessions: { label: 'SESSIONS', desc: 'Market Sessions (High/Low Boxes)', category: 'Sessions', color: '#38bdf8', period: 1, hasMult: false, hasPeriod: false }
  };

  function defaultIndConfig() {
    const cfg = {};
    for (const [k, m] of Object.entries(INDICATORS_META)) {
      cfg[k] = {
        enabled: false,
        visible: true,
        period: m.period || 20,
        period2: m.period2 || 15,
        mult: m.mult || 2,
        source: 'close',
        color: m.color,
        color2: m.color2 || '#f59e0b',
        width: k === 'bb20' ? 1.2 : 1.5,
        style: 'solid',
        asiaOn: true, asiaStart: 0, asiaEnd: 8, asiaColor: '#38bdf8',
        ldnOn: true, ldnStart: 7, ldnEnd: 16, ldnColor: '#f59e0b',
        nyOn: true, nyStart: 13, nyEnd: 21, nyColor: '#22c55e',
        visMinutes: true,
        visHours: true,
        visDays: true
      };
    }
    return cfg;
  }

  function extractSource(bars, source = 'close') {
    return bars.map(b => {
      const o = Number(b.open), h = Number(b.high), l = Number(b.low), c = Number(b.close);
      if (source === 'open') return o;
      if (source === 'high') return h;
      if (source === 'low') return l;
      if (source === 'hl2') return (h + l) / 2;
      if (source === 'hlc3') return (h + l + c) / 3;
      if (source === 'ohlc4') return (o + h + l + c) / 4;
      return c;
    });
  }

  function computeVWAP(bars) {
    const out = new Array(bars.length).fill(null);
    let cumPV = 0, cumV = 0, prevDay = '';
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      const day = String(b.openTime || '').slice(0, 10);
      if (day && day !== prevDay) { cumPV = 0; cumV = 0; prevDay = day; }
      const tp = (Number(b.high) + Number(b.low) + Number(b.close)) / 3;
      const vol = Math.max(1, Number(b.tickVolume) || Number(b.volume) || 1);
      cumPV += tp * vol;
      cumV += vol;
      out[i] = cumV > 0 ? cumPV / cumV : null;
    }
    return out;
  }

  function computeRSI(values, period = 14) {
    const out = new Array(values.length).fill(null);
    if (values.length <= period) return out;
    let gains = 0, losses = 0;
    for (let i = 1; i <= period; i++) {
      const d = values[i] - values[i - 1];
      if (d >= 0) gains += d; else losses -= d;
    }
    let avgG = gains / period, avgL = losses / period;
    out[period] = avgL === 0 ? 100 : 100 - 100 / (1 + avgG / avgL);
    for (let i = period + 1; i < values.length; i++) {
      const d = values[i] - values[i - 1];
      avgG = (avgG * (period - 1) + (d > 0 ? d : 0)) / period;
      avgL = (avgL * (period - 1) + (d < 0 ? -d : 0)) / period;
      out[i] = avgL === 0 ? 100 : 100 - 100 / (1 + avgG / avgL);
    }
    return out;
  }

  function computeMACD(values, fast = 12, slow = 26, signal = 9) {
    const ef = computeEMA(values, fast);
    const es = computeEMA(values, slow);
    const macd = values.map((_, i) => Number.isFinite(ef[i]) && Number.isFinite(es[i]) ? ef[i] - es[i] : null);
    const sig = new Array(values.length).fill(null);
    let prev = null, count = 0, sum = 0;
    const k = 2 / (signal + 1);
    for (let i = 0; i < macd.length; i++) {
      if (!Number.isFinite(macd[i])) continue;
      count++;
      if (count < signal) { sum += macd[i]; }
      else if (count === signal) { prev = (sum + macd[i]) / signal; sig[i] = prev; }
      else { prev = macd[i] * k + prev * (1 - k); sig[i] = prev; }
    }
    const hist = macd.map((v, i) => Number.isFinite(v) && Number.isFinite(sig[i]) ? v - sig[i] : null);
    return { macd, sig, hist };
  }

  function isVisibleForTf(obj, ms) {
    if (!obj) return true;
    if (ms < 3600000) return obj.visMinutes !== false;
    if (ms < 86400000) return obj.visHours !== false;
    return obj.visDays !== false;
  }

  const esc = v => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const copy = v => JSON.parse(JSON.stringify(v));
  const uid = () => {
    try { if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID(); } catch {}
    return 'd-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  };
  const parseTime = value => {
    if (value === undefined || value === null || value === '') return null;
    const n = Number(value);
    const stamp = Number.isFinite(n) ? (n < 1e12 ? n * 1000 : n) : Date.parse(value);
    return Number.isFinite(stamp) ? new Date(stamp) : null;
  };
  const epoch = value => { const d = parseTime(value); return d ? d.getTime() : NaN; };
  const dashArray = style => style === 'dashed' ? '6 4' : style === 'dotted' ? '2 3' : '';

  function computeSMA(values, period) {
    const out = new Array(values.length).fill(null);
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      sum += values[i];
      if (i >= period) sum -= values[i - period];
      if (i >= period - 1) out[i] = sum / period;
    }
    return out;
  }

  function computeEMA(values, period) {
    const out = new Array(values.length).fill(null);
    if (values.length < period) return out;
    let sum = 0;
    for (let i = 0; i < period; i++) sum += values[i];
    let prev = sum / period;
    out[period - 1] = prev;
    const k = 2 / (period + 1);
    for (let i = period; i < values.length; i++) {
      prev = values[i] * k + prev * (1 - k);
      out[i] = prev;
    }
    return out;
  }

  function computeBB(values, period = 20, mult = 2) {
    const mid = computeSMA(values, period);
    const upper = new Array(values.length).fill(null);
    const lower = new Array(values.length).fill(null);
    for (let i = period - 1; i < values.length; i++) {
      let variance = 0;
      for (let j = i - period + 1; j <= i; j++) {
        const diff = values[j] - mid[i];
        variance += diff * diff;
      }
      const sd = Math.sqrt(variance / period);
      upper[i] = mid[i] + sd * mult;
      lower[i] = mid[i] - sd * mult;
    }
    return { upper, mid, lower };
  }

  function computeHeikinAshi(bars) {
    const out = [];
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      const o = Number(b.open), h = Number(b.high), l = Number(b.low), c = Number(b.close);
      const haClose = (o + h + l + c) / 4;
      const haOpen = i === 0 ? (o + c) / 2 : (out[i - 1].open + out[i - 1].close) / 2;
      out.push({ ...b, open: haOpen, high: Math.max(h, haOpen, haClose), low: Math.min(l, haOpen, haClose), close: haClose });
    }
    return out;
  }

  class R007K17Chart {
    constructor(options = {}) {
      this.stage = options.stage;
      this.dataCanvas = options.dataCanvas;
      this.crossCanvas = options.crossCanvas;
      this.svg = options.drawingSvg;
      this.hitLayer = options.hitLayer;
      this.onHoverChange = options.onHoverChange || (() => {});
      this.onSelectionChange = options.onSelectionChange || (() => {});
      this.onStateChange = options.onStateChange || (() => {});
      this.onToolChange = options.onToolChange || (() => {});
      this.onMeasureChange = options.onMeasureChange || (() => {});
      this.onDrawingDblClick = options.onDrawingDblClick || (() => {});
      this.onReplayChange = options.onReplayChange || (() => {});
      this.onStatus = options.onStatus || (() => {});

      this.data = [];
      this.fullData = [];
      this.renderBars = [];
      this.subPane = null; // null | 'rsi' | 'macd'
      this.oscSeries = { rsi: null, macd: null };
      this.replay = { active: false, selecting: false, index: 0, playing: false, speed: 1, timer: null };
      this.clipboardDrawing = null;
      this.indConfigKey = 'r007k17.ind.config.v1';
      this.indicatorConfig = this.readIndicatorConfig();
      this.indicators = { dema915: false, ema20: false, ema50: false, sma20: false, bb20: false, vwap: false, sessions: false };
      for (const k of Object.keys(INDICATORS_META)) {
        this.indicators[k] = Boolean(this.indicatorConfig[k]?.enabled);
      }
      this.indicatorSeries = {};
      this.quote = null;
      this.timeframe = '15m';
      this.intervalMs = 900000;
      this.symbol = '';
      this.precision = 2;

      this.visibleCount = 65;
      this.offsetFromEnd = DEFAULT_RIGHT_OFFSET;
      this.priceView = null;
      this.crosshairX = null;
      this.crosshairY = null;
      this.hoverIndex = null;

      this.tool = 'select';
      this.drawings = [];
      this.selectedId = null;
      this.hoveredDrawingId = null;
      this.draft = null;
      this.measureDraft = null;
      this.drag = null;
      this.undoStack = [];
      this.redoStack = [];
      this.storagePrefixV2 = 'r007k17.chart.drawings.v2.';
      this.storagePrefixV1 = 'r007k17.chart.drawings.v1.';
      this.settingsKey = 'r007k17.chart.settings.v1';
      this.toolDefaultsKey = 'r007k17.toolDefaults.v1';
      this.toolDefaults = this.readToolDefaults();

      this.settings = { ...DEFAULT_SETTINGS, ...this.readSettings() };
      this.layout = null;
      this.rafData = 0;
      this.rafCross = 0;
      this.dataCtx = this.dataCanvas.getContext('2d');
      this.crossCtx = this.crossCanvas.getContext('2d');
      this.width = 900;
      this.height = 460;
      this.dpr = Math.max(1, window.devicePixelRatio || 1);

      this.bindEvents();
      this.resize();
      this.countdownTimer = setInterval(() => {
        if (this.settings.showCountdown && this.data.length) this.scheduleDataRender();
      }, 1000);
    }

    readSettings() {
      try {
        const raw = localStorage.getItem(this.settingsKey);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch { return {}; }
    }

    saveSettings() {
      try { localStorage.setItem(this.settingsKey, JSON.stringify(this.settings)); } catch {}
    }

    updateSettings(patch) {
      this.settings = { ...this.settings, ...patch };
      this.saveSettings();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitState();
    }

    resetSettings() {
      this.settings = { ...DEFAULT_SETTINGS };
      this.saveSettings();
      this.recomputeSeries();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.emitState();
      this.onStatus('Chart settings reset to defaults');
    }

    bindEvents() {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.stage);

      const hit = this.hitLayer;
      hit.addEventListener('wheel', e => this.onWheel(e), { passive: false });
      hit.addEventListener('pointerdown', e => this.onPointerDown(e));
      hit.addEventListener('pointermove', e => this.onPointerMove(e));
      hit.addEventListener('pointerup', e => this.onPointerUp(e));
      hit.addEventListener('pointercancel', e => this.onPointerUp(e));
      hit.addEventListener('dblclick', e => this.onDoubleClick(e));
      hit.addEventListener('pointerleave', () => {
        if (!this.drag && !this.draft) {
          this.crosshairX = null;
          this.crosshairY = null;
          this.hoverIndex = null;
          this.scheduleCrossRender();
          this.emitHover();
        }
      });

      this.onKeyDown = e => {
        const tag = (e.target && e.target.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
        if (e.key === 'Escape') {
          if (this.replay.selecting) { this.cancelReplaySelect(); }
          else if (this.draft) { this.draft = null; this.renderDrawings(); this.onStatus('Drawing cancelled'); }
          else if (this.measureDraft) { this.measureDraft = null; this.onMeasureChange(null); this.scheduleCrossRender(); }
          else if (this.tool !== 'select') this.setTool('select');
          else if (this.selectedId) { this.selectDrawing(null); }
          return;
        }
        if ((e.key === 'Delete' || e.key === 'Backspace') && this.selectedId) {
          e.preventDefault();
          this.deleteSelected();
          return;
        }
        if ((e.ctrlKey || e.metaKey) && !e.altKey) {
          const lk = e.key.toLowerCase();
          if (lk === 'z' && !e.shiftKey) { e.preventDefault(); this.undo(); return; }
          if (lk === 'y' || (lk === 'z' && e.shiftKey)) { e.preventDefault(); this.redo(); return; }
          if (lk === 'c' && this.selectedId) {
            const src = this.drawings.find(d => d.id === this.selectedId);
            if (src) { this.clipboardDrawing = copy(src); this.onStatus('Drawing copied (Ctrl+V to paste)'); }
            return;
          }
          if (lk === 'v' && this.clipboardDrawing) {
            e.preventDefault();
            const before = copy(this.drawings);
            const span = this.layout ? (this.layout.hi - this.layout.lo) * 0.03 : 0;
            const pasted = { ...copy(this.clipboardDrawing), id: uid(), points: this.clipboardDrawing.points.map(p => ({ time: p.time, price: p.price + span })) };
            this.drawings.push(pasted);
            this.remember(before);
            this.selectedId = pasted.id;
            this.persistDrawings(false);
            this.renderDrawings();
            this.emitSelection();
            this.emitState();
            this.onStatus('Drawing pasted');
            return;
          }
        }
        if (e.altKey && !e.ctrlKey && !e.metaKey) {
          const k = e.key.toLowerCase();
          if (k === 't') { e.preventDefault(); this.setTool('trend'); }
          else if (k === 'h') { e.preventDefault(); this.setTool('horizontal'); }
          else if (k === 'j') { e.preventDefault(); this.setTool('hray'); }
          else if (k === 'v') { e.preventDefault(); this.setTool('vertical'); }
          else if (k === 'c') { e.preventDefault(); this.setTool('crossline'); }
          else if (k === 'f') { e.preventDefault(); this.setTool('fib'); }
          else if (k === 'r' && e.shiftKey) { e.preventDefault(); this.setTool('rectangle'); }
          else if (k === 'l') { e.preventDefault(); this.toggleLogScale(); }
          else if (k === 'i') { e.preventDefault(); this.toggleInvertScale(); }
          else if (k === 'p') { e.preventDefault(); this.togglePercentScale(); }
          else if (k === 'a') { e.preventDefault(); this.autoScale(); }
        }
      };
      window.addEventListener('keydown', this.onKeyDown);
    }

    resize() {
      const rect = this.stage.getBoundingClientRect();
      this.width = Math.max(200, Math.round(rect.width || 900));
      this.height = Math.max(160, Math.round(rect.height || 460));
      this.dpr = Math.max(1, window.devicePixelRatio || 1);

      for (const c of [this.dataCanvas, this.crossCanvas]) {
        c.width = Math.round(this.width * this.dpr);
        c.height = Math.round(this.height * this.dpr);
        c.style.width = this.width + 'px';
        c.style.height = this.height + 'px';
      }
      this.svg.setAttribute('viewBox', `0 0 ${this.width} ${this.height}`);
      this.scheduleDataRender();
      this.scheduleCrossRender();
    }

    setState({ candles, quote, timeframe, intervalMs, symbol, digits }) {
      const symbolChanged = Boolean(symbol && this.symbol && symbol !== this.symbol);
      const tfChanged = Boolean(timeframe && timeframe !== this.timeframe);
      if (tfChanged || symbolChanged) {
        this.offsetFromEnd = DEFAULT_RIGHT_OFFSET;
        this.priceView = null;
        this.crosshairX = null;
        this.crosshairY = null;
        this.hoverIndex = null;
        this.measureDraft = null;
        this.onMeasureChange(null);
      }
      if (symbol && symbol !== this.symbol) {
        if (this.symbol) this.persistDrawings(false);
        this.symbol = symbol;
        this.drawings = this.readDrawings(symbol);
        this.selectedId = null;
      this.hoveredDrawingId = null;
        this.undoStack = [];
        this.redoStack = [];
        this.emitSelection();
      }
      this.fullData = Array.isArray(candles) ? candles : [];
      this.data = this.replay.active ? this.fullData.slice(0, Math.max(1, Math.min(this.fullData.length, this.replay.index + 1))) : this.fullData;
      this.quote = quote || null;
      this.timeframe = timeframe || this.timeframe;
      if (Number.isFinite(intervalMs) && intervalMs > 0) this.intervalMs = intervalMs;
      if (Number.isInteger(digits)) this.precision = Math.max(0, Math.min(8, digits));

      this.recomputeSeries();
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.emitState();
    }

    readIndicatorConfig() {
      const base = defaultIndConfig();
      try {
        const raw = JSON.parse(localStorage.getItem(this.indConfigKey) || 'null');
        if (raw && typeof raw === 'object') {
          for (const k of Object.keys(base)) {
            if (raw[k] && typeof raw[k] === 'object') base[k] = { ...base[k], ...raw[k] };
          }
        }
      } catch {}
      return base;
    }

    saveIndicatorConfig() {
      try { localStorage.setItem(this.indConfigKey, JSON.stringify(this.indicatorConfig)); } catch {}
    }

    updateIndicator(key, patch) {
      if (!this.indicatorConfig[key]) return;
      this.indicatorConfig[key] = { ...this.indicatorConfig[key], ...patch };
      if ('enabled' in patch) this.indicators[key] = Boolean(patch.enabled);
      this.saveIndicatorConfig();
      this.recomputeSeries();
      this.scheduleDataRender();
      this.emitHover();
      this.emitState();
    }

    toggleIndicatorVisible(key) {
      if (!this.indicatorConfig[key]) return;
      this.updateIndicator(key, { visible: this.indicatorConfig[key].visible === false });
    }

    resetIndicator(key) {
      const def = defaultIndConfig()[key];
      if (!def) return;
      def.enabled = Boolean(this.indicators[key]);
      this.indicatorConfig[key] = def;
      this.saveIndicatorConfig();
      this.recomputeSeries();
      this.scheduleDataRender();
      this.emitHover();
      this.emitState();
    }

    recomputeSeries() {
      this.renderBars = this.settings.chartType === 'heikin' ? computeHeikinAshi(this.data) : this.data;
      const calc = k => {
        const c = this.indicatorConfig[k];
        if (!c || !this.indicators[k]) return null;
        const src = extractSource(this.data, c.source || 'close');
        const p = Math.max(1, Math.min(500, Math.round(Number(c.period) || 20)));
        if (k === 'dema915') {
          const p2 = Math.max(1, Math.min(500, Math.round(Number(c.period2) || 15)));
          return { fast: computeEMA(src, p), slow: computeEMA(src, p2) };
        }
        if (k === 'ema20' || k === 'ema50') return computeEMA(src, p);
        if (k === 'sma20') return computeSMA(src, p);
        if (k === 'bb20') return computeBB(src, p, Math.max(0.1, Math.min(10, Number(c.mult) || 2)));
        if (k === 'vwap') return computeVWAP(this.data);
        return null;
      };
      this.indicatorSeries = {
        dema915: calc('dema915'),
        ema20: calc('ema20'),
        ema50: calc('ema50'),
        sma20: calc('sma20'),
        bb20: calc('bb20'),
        vwap: calc('vwap')
      };
      const rawCloses = this.data.map(b => Number(b.close));
      this.oscSeries = {
        rsi: this.subPane === 'rsi' ? computeRSI(rawCloses, 14) : null,
        macd: this.subPane === 'macd' ? computeMACD(rawCloses, 12, 26, 9) : null
      };
    }

    /* ── Oscillator Sub-Pane (RSI / MACD) ── */
    setSubPane(mode) {
      this.subPane = (mode === 'rsi' || mode === 'macd') ? (this.subPane === mode ? null : mode) : null;
      this.recomputeSeries();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.emitState();
    }

    /* ── Bar Replay Engine (TradingView Click-to-Cut on Real Candles) ── */
    beginReplaySelect() {
      if (this.fullData.length < 10) { this.onStatus('Need at least 10 bars for Replay'); return; }
      this.stopReplayTimer();
      this.replay.selecting = true;
      this.data = this.fullData;
      this.recomputeSeries();
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.onReplayChange({ ...this.replay, total: this.fullData.length });
      this.onStatus('Click any bar to cut & start Replay (Esc to cancel)');
    }

    cancelReplaySelect() {
      this.replay.selecting = false;
      if (this.replay.active) {
        this.data = this.fullData.slice(0, this.replay.index + 1);
      } else {
        this.data = this.fullData;
      }
      this.recomputeSeries();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.onReplayChange({ ...this.replay, total: this.fullData.length });
      this.onStatus('Replay cut cancelled');
    }

    cutReplayAt(barIndex) {
      if (this.fullData.length < 10) return;
      const idx = Math.max(1, Math.min(this.fullData.length - 1, Math.floor(barIndex)));
      this.stopReplayTimer();
      this.replay = { active: true, selecting: false, index: idx, playing: false, speed: this.replay.speed || 1, timer: null };
      this.data = this.fullData.slice(0, idx + 1);
      this.offsetFromEnd = -6;
      this.priceView = null;
      this.recomputeSeries();
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.onReplayChange({ ...this.replay, total: this.fullData.length });
      this.onStatus(`Cut at Bar ${idx + 1} / ${this.fullData.length}`);
    }

    startReplay() {
      this.beginReplaySelect();
    }

    stepReplayBack() {
      if (!this.replay.active) return;
      if (this.replay.index <= 1) {
        this.onStatus('Replay reached earliest bar');
        return;
      }
      this.stopReplayTimer();
      this.replay.index--;
      this.data = this.fullData.slice(0, this.replay.index + 1);
      this.recomputeSeries();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.onReplayChange({ ...this.replay, total: this.fullData.length });
    }

    stopReplayTimer() {
      if (this.replay.timer) { clearInterval(this.replay.timer); this.replay.timer = null; }
      this.replay.playing = false;
    }

    stepReplay() {
      if (!this.replay.active) return;
      if (this.replay.index >= this.fullData.length - 1) {
        this.stopReplayTimer();
        this.onReplayChange({ ...this.replay, total: this.fullData.length });
        this.onStatus('Replay reached latest bar');
        return;
      }
      this.replay.index++;
      this.data = this.fullData.slice(0, this.replay.index + 1);
      this.recomputeSeries();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.onReplayChange({ ...this.replay, total: this.fullData.length });
    }

    toggleReplayPlay() {
      if (!this.replay.active) return;
      if (this.replay.playing) {
        this.stopReplayTimer();
      } else {
        this.replay.playing = true;
        const ms = Math.round(900 / Math.max(0.5, this.replay.speed));
        this.replay.timer = setInterval(() => this.stepReplay(), ms);
      }
      this.onReplayChange({ ...this.replay, total: this.fullData.length });
    }

    setReplaySpeed(speed) {
      this.replay.speed = Number(speed) || 1;
      if (this.replay.playing) { this.stopReplayTimer(); this.toggleReplayPlay(); }
      this.onReplayChange({ ...this.replay, total: this.fullData.length });
    }

    exitReplay() {
      this.stopReplayTimer();
      this.replay = { active: false, selecting: false, index: 0, playing: false, speed: 1, timer: null };
      this.data = this.fullData;
      this.recomputeSeries();
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.onReplayChange({ ...this.replay, total: this.fullData.length });
      this.onStatus('Exited Bar Replay');
    }

    /* ── Chart Snapshot Export (PNG) ── */
    exportSnapshotPNG() {
      try {
        const out = document.createElement('canvas');
        out.width = this.dataCanvas.width;
        out.height = this.dataCanvas.height;
        const ctx = out.getContext('2d');
        ctx.drawImage(this.dataCanvas, 0, 0);
        const xml = new XMLSerializer().serializeToString(this.svg);
        const svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, out.width, out.height);
          const a = document.createElement('a');
          a.download = `R007K17-${this.symbol || 'chart'}-${this.timeframe}.png`;
          a.href = out.toDataURL('image/png');
          a.click();
          this.onStatus('Snapshot PNG downloaded');
        };
        img.onerror = () => this.onStatus('Snapshot export failed');
        img.src = svgUrl;
      } catch {
        this.onStatus('Snapshot export failed');
      }
    }

    /* Allows RIGHT whitespace (negative offsetFromEnd) so latest candle can move freely! */
    clampView() {
      const len = this.data.length;
      if (!len) { this.offsetFromEnd = 0; return; }
      const minVis = Math.min(2, len);
      const maxVis = Math.max(minVis, Math.min(20000, len + 200));
      this.visibleCount = Math.round(Math.max(minVis, Math.min(maxVis, this.visibleCount)));
      const minOffset = -Math.floor(this.visibleCount * 0.72); // drag latest bar freely left into chart!
      const minOnScreen = Math.min(len, Math.max(2, Math.floor(this.visibleCount * 0.15)));
      const maxOffset = Math.max(0, len - minOnScreen);
      this.offsetFromEnd = Math.round(Math.max(minOffset, Math.min(maxOffset, this.offsetFromEnd)));
    }

    setChartType(type) {
      if (!['bars', 'candles', 'hollow', 'volume_candles', 'line', 'line_markers', 'step_line', 'area', 'hlc_area', 'baseline', 'columns', 'high_low', 'heikin'].includes(type)) return;
      this.settings.chartType = type;
      this.saveSettings();
      this.recomputeSeries();
      this.scheduleDataRender();
      this.emitState();
    }

    toggleIndicator(key) {
      if (!(key in this.indicators)) return;
      this.indicators[key] = !this.indicators[key];
      if (this.indicatorConfig[key]) this.indicatorConfig[key].enabled = this.indicators[key];
      this.saveIndicatorConfig();
      this.recomputeSeries();
      this.scheduleDataRender();
      this.emitHover();
      this.emitState();
    }

    setTimezone(tz) {
      const value = String(tz || 'UTC').trim();
      if (value === 'local' || value === 'UTC' || /^UTC[+-]\d{1,2}(:\d{2})?$/.test(value)) {
        this.settings.timezone = value;
      } else {
        this.settings.timezone = 'UTC';
      }
      this.saveSettings();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.emitState();
    }

    setVisibleRange(count) {
      if (!this.data.length) return;
      this.visibleCount = count === 'all' ? Math.max(20, this.data.length + 6) : Number(count) || 65;
      this.offsetFromEnd = DEFAULT_RIGHT_OFFSET;
      this.priceView = null;
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitState();
    }

    zoomBy(factor) {
      if (!this.data.length) return;
      this.visibleCount = Math.round(this.visibleCount * factor);
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
    }

    panBy(bars) {
      if (!this.data.length) return;
      this.offsetFromEnd += bars;
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      if (this.getFirstVisibleIndex() <= 12) this.emitState();
    }

    autoScale() {
      this.priceView = null;
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitState();
      this.onStatus('Price scale set to Auto');
    }

    toggleLogScale() {
      this.settings.logScale = !this.settings.logScale;
      if (this.settings.logScale) this.settings.percentScale = false;
      this.priceView = null;
      this.saveSettings();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitState();
      this.onStatus(this.settings.logScale ? 'Log scale enabled' : 'Regular scale enabled');
    }

    togglePercentScale() {
      this.settings.percentScale = !this.settings.percentScale;
      if (this.settings.percentScale) this.settings.logScale = false;
      this.priceView = null;
      this.saveSettings();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitState();
      this.onStatus(this.settings.percentScale ? 'Percent scale enabled' : 'Regular scale enabled');
    }

    toggleInvertScale() {
      this.settings.invertScale = !this.settings.invertScale;
      this.saveSettings();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitState();
      this.onStatus(this.settings.invertScale ? 'Price scale inverted' : 'Price scale normal');
    }

    resetView() {
      this.priceView = null;
      this.visibleCount = Math.min(72, Math.max(20, (this.data.length || 65) + 6));
      this.offsetFromEnd = DEFAULT_RIGHT_OFFSET;
      this.crosshairX = null;
      this.crosshairY = null;
      this.hoverIndex = null;
      this.measureDraft = null;
      this.onMeasureChange(null);
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
      this.emitHover();
      this.emitState();
      this.onStatus('Chart view reset');
    }

    setTool(tool) {
      if (!TOOL_NAMES[tool]) return;
      this.tool = tool;
      this.draft = null;
      this.measureDraft = null;
      this.onMeasureChange(null);
      this.drag = null;
      this.updateCursor(this.crosshairX, this.crosshairY);
      this.onToolChange(tool);
      this.renderDrawings();
      this.scheduleCrossRender();
    }

    toggleMagnet() { this.updateSettings({ magnet: !this.settings.magnet }); }
    toggleKeepDrawing() { this.updateSettings({ keepDrawing: !this.settings.keepDrawing }); }
    toggleLockAll() { this.updateSettings({ lockAll: !this.settings.lockAll }); this.emitSelection(); }
    toggleHideAll() { this.updateSettings({ hideAll: !this.settings.hideAll }); this.renderDrawings(); this.emitSelection(); }

    /* ── Formatting ── */
    fmtPrice(value) {
      if (!Number.isFinite(Number(value))) return '—';
      return Number(value).toLocaleString(undefined, { minimumFractionDigits: this.precision, maximumFractionDigits: this.precision });
    }
    fmtAxisValue(value, refPrice) {
      if (this.settings.indexed100 && refPrice > 0) {
        return ((value / refPrice) * 100).toFixed(2);
      }
      if (this.settings.percentScale && refPrice > 0) {
        const pct = ((value - refPrice) / refPrice) * 100;
        return (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
      }
      return this.fmtPrice(value);
    }
    parseUtcOffsetMinutes(tz) {
      if (!tz || tz === 'UTC') return 0;
      const m = /^UTC([+-])(\d{1,2})(?::(\d{2}))?$/.exec(String(tz).trim());
      if (!m) return null;
      const sign = m[1] === '-' ? -1 : 1;
      const mins = (Number(m[2]) * 60) + Number(m[3] || 0);
      return sign * mins;
    }
    fmtTime(date, full = false) {
      if (!date) return '—';
      const tzSetting = this.settings.timezone || 'UTC';
      const offsetMin = tzSetting === 'local' ? null : this.parseUtcOffsetMinutes(tzSetting);
      const isOffset = offsetMin !== null;
      const shifted = isOffset ? new Date(date.getTime() + offsetMin * 60000) : date;
      const tzOpt = isOffset ? 'UTC' : undefined;
      const suffix = isOffset ? ` ${tzSetting}` : '';
      if (this.intervalMs >= 86400000 && !full) {
        return shifted.toLocaleDateString([], { month: 'short', day: 'numeric', timeZone: tzOpt });
      }
      if (full) {
        const d = shifted.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric', timeZone: tzOpt });
        const t = shifted.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: this.settings.timeFormat24 === false, timeZone: tzOpt });
        return `${d} ${t}${suffix}`;
      }
      return shifted.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: this.settings.timeFormat24 === false, timeZone: tzOpt });
    }

    /* ── Scale Math (Linear / Log / Invert) ── */
    priceToY(price, layout) {
      const { top, plotH, lo, hi } = layout;
      let norm;
      if (this.settings.logScale && lo > 0 && hi > 0 && price > 0) {
        norm = (Math.log(price) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));
      } else {
        norm = (price - lo) / (hi - lo);
      }
      return this.settings.invertScale ? top + norm * plotH : top + (1 - norm) * plotH;
    }

    yToPrice(y, layout) {
      const { top, plotH, lo, hi } = layout;
      const frac = Math.max(-0.5, Math.min(1.5, (y - top) / Math.max(1, plotH)));
      const norm = this.settings.invertScale ? frac : (1 - frac);
      if (this.settings.logScale && lo > 0 && hi > 0) {
        return Math.exp(Math.log(lo) + norm * (Math.log(hi) - Math.log(lo)));
      }
      return lo + norm * (hi - lo);
    }

    /* ── Drawing Storage (v2 with v1 migration) ── */
    keyV2(symbol = this.symbol) { return this.storagePrefixV2 + encodeURIComponent(symbol || 'default'); }
    keyV1(symbol = this.symbol) { return this.storagePrefixV1 + encodeURIComponent(symbol || 'default'); }

    normalizeDrawing(d) {
      if (!d || !DRAWING_TYPES.has(d.type) || typeof d.id !== 'string' || !Array.isArray(d.points) || !d.points.length) return null;
      const meta = TOOL_META[d.type];
      const pts = d.points.map(p => ({ time: Number(p.time), price: Number(p.price) })).filter(p => Number.isFinite(p.time) && Number.isFinite(p.price));
      if (!pts.length) return null;
      const maxPts = meta?.mode === 'free' ? pts.length : (meta?.mode === '3pt' || meta?.mode === '3pt_channel') ? 3 : (meta?.mode === '1pt' || meta?.mode === 'text' ? 1 : 2);
      return {
        id: d.id,
        type: d.type,
        points: pts.slice(0, maxPts),
        color: typeof d.color === 'string' ? d.color : '#2962ff',
        borderEnabled: d.borderEnabled !== false,
        fillColor: typeof d.fillColor === 'string' ? d.fillColor : (typeof d.color === 'string' ? d.color : '#2962ff'),
        fillEnabled: d.fillEnabled !== false,
        fillOpacity: Number.isFinite(Number(d.fillOpacity)) ? Math.max(0, Math.min(0.85, Number(d.fillOpacity))) : 0.16,
        width: [1, 2, 3, 4].includes(Number(d.width)) ? Number(d.width) : 2,
        style: ['solid', 'dashed', 'dotted'].includes(d.style) ? d.style : 'solid',
        locked: Boolean(d.locked),
        hidden: Boolean(d.hidden),
        name: typeof d.name === 'string' && d.name.trim() ? d.name : (TOOL_NAMES[d.type] || d.type),
        text: typeof d.text === 'string' ? d.text : '',
        textColor: typeof d.textColor === 'string' ? d.textColor : '#d1d4dc',
        textSize: Number.isFinite(Number(d.textSize)) ? Math.max(9, Math.min(20, Number(d.textSize))) : 12,
        textAlign: ['left', 'center', 'right'].includes(d.textAlign) ? d.textAlign : 'left',
        extendLeft: Boolean(d.extendLeft),
        extendRight: Boolean(d.extendRight),
        showMedian: d.showMedian !== false,
        showStats: d.showStats !== false,
        fibReverse: Boolean(d.fibReverse),
        fibShowPrices: d.fibShowPrices !== false,
        fibTrendline: Boolean(d.fibTrendline),
        fibFormat: d.fibFormat === 'percent' ? 'percent' : 'values',
        fibLabelAlign: ['left', 'center', 'right'].includes(d.fibLabelAlign) ? d.fibLabelAlign : 'left',
        visMinutes: d.visMinutes !== false,
        visHours: d.visHours !== false,
        visDays: d.visDays !== false,
        fibLevels: Array.isArray(d.fibLevels) && d.fibLevels.length
          ? d.fibLevels.map(lv => ({ ratio: Number(lv.ratio) || 0, enabled: lv.enabled !== false, color: typeof lv.color === 'string' ? lv.color : '#2962ff' }))
          : (d.type === 'fib' || d.type === 'fibext' ? defaultFibLevels(d.type) : undefined)
      };
    }

    readDrawings(symbol) {
      try {
        const rawV2 = localStorage.getItem(this.keyV2(symbol));
        if (rawV2) {
          const parsed = JSON.parse(rawV2);
          if (parsed?.version === 2 && Array.isArray(parsed.drawings)) {
            return parsed.drawings.map(d => this.normalizeDrawing(d)).filter(Boolean);
          }
        }
        const rawV1 = localStorage.getItem(this.keyV1(symbol));
        if (rawV1) {
          const parsed = JSON.parse(rawV1);
          if (parsed?.version === 1 && Array.isArray(parsed.drawings)) {
            return parsed.drawings.map(d => this.normalizeDrawing(d)).filter(Boolean);
          }
        }
      } catch (err) { console.warn('Could not read saved chart drawings', err); }
      return [];
    }

    persistDrawings(showStatus = false) {
      if (!this.symbol) return false;
      try {
        localStorage.setItem(this.keyV2(), JSON.stringify({ version: 2, symbol: this.symbol, drawings: this.drawings }));
        if (showStatus) this.onStatus(`${this.drawings.length} drawing${this.drawings.length === 1 ? '' : 's'} saved`);
        return true;
      } catch (err) {
        if (showStatus) this.onStatus('Drawing save failed');
        return false;
      }
    }

    remember(before = this.drawings) {
      this.undoStack.push(copy(before));
      if (this.undoStack.length > 100) this.undoStack.shift();
      this.redoStack = [];
    }

    undo() {
      if (!this.undoStack.length) return;
      this.redoStack.push(copy(this.drawings));
      this.drawings = this.undoStack.pop();
      if (this.selectedId && !this.drawings.some(d => d.id === this.selectedId)) this.selectedId = null;
      this.persistDrawings(false);
      this.renderDrawings();
      this.emitSelection();
      this.emitState();
      this.onStatus('Undone');
    }

    redo() {
      if (!this.redoStack.length) return;
      this.undoStack.push(copy(this.drawings));
      this.drawings = this.redoStack.pop();
      if (this.selectedId && !this.drawings.some(d => d.id === this.selectedId)) this.selectedId = null;
      this.persistDrawings(false);
      this.renderDrawings();
      this.emitSelection();
      this.emitState();
      this.onStatus('Redone');
    }

    selectDrawing(id) {
      this.selectedId = id && this.drawings.some(d => d.id === id) ? id : null;
      this.renderDrawings();
      this.emitSelection();
      this.emitState();
    }

    /* ── Per-Tool Last-Used Style Memory (TradingView behavior!) ── */
    readToolDefaults() {
      try {
        const obj = JSON.parse(localStorage.getItem(this.toolDefaultsKey) || '{}');
        if (obj && typeof obj === 'object') {
          if (obj.fib && (!Array.isArray(obj.fib.fibLevels) || obj.fib.fibLevels.length !== 24)) {
            delete obj.fib.fibLevels;
            obj.fib.fibTrendline = false;
            obj.fib.fillEnabled = false;
            obj.fib.fibLabelAlign = 'left';
          }
          return obj;
        }
        return {};
      } catch { return {}; }
    }
    rememberToolStyle(type, patch) {
      if (!type || !patch) return;
      const keys = ['color', 'borderEnabled', 'fillColor', 'fillEnabled', 'fillOpacity', 'width', 'style', 'textColor', 'textSize', 'textAlign', 'extendLeft', 'extendRight', 'showMedian', 'showStats', 'fibLevels', 'fibReverse', 'fibShowPrices', 'fibTrendline', 'fibFormat', 'fibLabelAlign'];
      let changed = false;
      const cur = { ...(this.toolDefaults[type] || {}) };
      for (const k of keys) {
        if (k in patch && patch[k] !== undefined) { cur[k] = patch[k]; changed = true; }
      }
      if (!changed) return;
      this.toolDefaults[type] = cur;
      try { localStorage.setItem(this.toolDefaultsKey, JSON.stringify(this.toolDefaults)); } catch {}
    }
    withToolDefaults(raw) {
      const saved = this.toolDefaults?.[raw.type];
      return this.normalizeDrawing(saved ? { ...raw, ...saved } : raw);
    }

    updateDrawing(id, patch, recordUndo = true) {
      const idx = this.drawings.findIndex(d => d.id === id);
      if (idx < 0) return;
      const before = recordUndo ? copy(this.drawings) : null;
      this.drawings[idx] = { ...this.drawings[idx], ...patch };
      this.rememberToolStyle(this.drawings[idx].type, patch);
      if (before) this.remember(before);
      this.persistDrawings(false);
      this.renderDrawings();
      this.emitSelection();
      this.emitState();
    }

    cloneDrawing(id) {
      const src = this.drawings.find(d => d.id === id);
      if (!src) return;
      const before = copy(this.drawings);
      const span = this.layout ? (this.layout.hi - this.layout.lo) * 0.03 : 0;
      const cloned = {
        ...copy(src),
        id: uid(),
        name: `${src.name} Copy`,
        points: src.points.map(p => ({ time: p.time, price: p.price + span }))
      };
      this.drawings.push(cloned);
      this.remember(before);
      this.selectedId = cloned.id;
      this.persistDrawings(false);
      this.renderDrawings();
      this.emitSelection();
      this.emitState();
      this.onStatus('Drawing cloned');
    }

    deleteDrawing(id) {
      if (!id || !this.drawings.some(d => d.id === id)) return;
      const before = copy(this.drawings);
      this.drawings = this.drawings.filter(d => d.id !== id);
      this.remember(before);
      if (this.selectedId === id) this.selectedId = null;
      this.persistDrawings(false);
      this.renderDrawings();
      this.emitSelection();
      this.emitState();
      this.onStatus('Drawing deleted');
    }

    deleteSelected() {
      if (this.selectedId) this.deleteDrawing(this.selectedId);
    }

    bringDrawingToFront(id) {
      const idx = this.drawings.findIndex(d => d.id === id);
      if (idx < 0 || idx === this.drawings.length - 1) return;
      const before = copy(this.drawings);
      const [item] = this.drawings.splice(idx, 1);
      this.drawings.push(item);
      this.remember(before);
      this.persistDrawings(false);
      this.renderDrawings();
      this.emitState();
      this.onStatus('Brought to front');
    }

    sendDrawingToBack(id) {
      const idx = this.drawings.findIndex(d => d.id === id);
      if (idx <= 0) return;
      const before = copy(this.drawings);
      const [item] = this.drawings.splice(idx, 1);
      this.drawings.unshift(item);
      this.remember(before);
      this.persistDrawings(false);
      this.renderDrawings();
      this.emitState();
      this.onStatus('Sent to back');
    }

    clearAllDrawings(includeLocked = true) {
      const removed = this.drawings.filter(d => includeLocked || !d.locked).length;
      if (!removed) { this.onStatus('No unlocked drawings to remove'); return 0; }
      const before = copy(this.drawings);
      this.drawings = includeLocked ? [] : this.drawings.filter(d => d.locked);
      this.remember(before);
      if (this.selectedId && !this.drawings.some(d => d.id === this.selectedId)) this.selectedId = null;
      this.persistDrawings(false);
      this.renderDrawings();
      this.emitSelection();
      this.emitState();
      this.onStatus(`Removed ${removed} drawing${removed === 1 ? '' : 's'}`);
      return removed;
    }

    clearAllIndicators() {
      const keys = Object.keys(this.indicators).filter(k => this.indicators[k]);
      const hadVol = this.settings.showVolume !== false;
      for (const k of keys) this.indicators[k] = false;
      if (hadVol) { this.settings.showVolume = false; this.saveSettings(); }
      const total = keys.length + (hadVol ? 1 : 0);
      if (!total) { this.onStatus('No active indicators to remove'); return 0; }
      this.recomputeSeries();
      this.scheduleDataRender();
      this.emitHover();
      this.emitState();
      this.onStatus(`Removed ${total} indicator${total === 1 ? '' : 's'}`);
      return total;
    }

    clearAllDrawingsAndIndicators() {
      const dCount = this.drawings.length;
      const iKeys = Object.keys(this.indicators).filter(k => this.indicators[k]);
      const hadVol = this.settings.showVolume !== false;
      const iCount = iKeys.length + (hadVol ? 1 : 0);
      if (!dCount && !iCount) { this.onStatus('Nothing to remove'); return; }
      if (dCount) {
        const before = copy(this.drawings);
        this.drawings = [];
        this.remember(before);
        this.selectedId = null;
      this.hoveredDrawingId = null;
        this.persistDrawings(false);
      }
      for (const k of iKeys) this.indicators[k] = false;
      if (hadVol) { this.settings.showVolume = false; this.saveSettings(); }
      this.recomputeSeries();
      this.scheduleDataRender();
      this.emitHover();
      this.emitSelection();
      this.emitState();
      this.onStatus(`Removed ${dCount} drawing${dCount === 1 ? '' : 's'} & ${iCount} indicator${iCount === 1 ? '' : 's'}`);
    }

    /* ── Coordinate Mapping (supports future timestamps beyond last bar!) ── */
    indexForTime(stamp) {
      const data = this.data;
      if (!data.length) return NaN;
      let lo = 0, hi = data.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (epoch(data[mid]?.openTime) < stamp) lo = mid + 1;
        else hi = mid;
      }
      if (lo <= 0) {
        const a = epoch(data[0]?.openTime), b = epoch(data[1]?.openTime);
        return (stamp - a) / ((b - a) || this.intervalMs);
      }
      if (lo >= data.length) {
        const a = epoch(data[data.length - 2]?.openTime), b = epoch(data[data.length - 1]?.openTime);
        return data.length - 1 + (stamp - b) / ((b - a) || this.intervalMs);
      }
      const a = epoch(data[lo - 1]?.openTime), b = epoch(data[lo]?.openTime);
      return lo - 1 + (stamp - a) / ((b - a) || this.intervalMs);
    }

    pointAt(x, y, useMagnet = this.settings.magnet) {
      const layout = this.layout;
      if (!layout || !this.data.length) return null;
      const iFloat = layout.start + (x - layout.left) / layout.step - 0.5;
      let stamp;
      const lastIdx = this.data.length - 1;
      if (iFloat < 0) {
        stamp = epoch(this.data[0].openTime) + iFloat * this.intervalMs;
      } else if (iFloat > lastIdx) {
        stamp = epoch(this.data[lastIdx].openTime) + (iFloat - lastIdx) * this.intervalMs;
      } else {
        const i0 = Math.floor(iFloat), i1 = Math.min(lastIdx, i0 + 1), frac = iFloat - i0;
        const t0 = epoch(this.data[i0]?.openTime), t1 = epoch(this.data[i1]?.openTime);
        stamp = Number.isFinite(t0) && Number.isFinite(t1) ? t0 + (t1 - t0) * frac : t0;
      }
      let price = this.yToPrice(y, layout);

      if (useMagnet && iFloat >= -0.5 && iFloat <= lastIdx + 0.5) {
        const nearest = Math.max(0, Math.min(lastIdx, Math.round(iFloat)));
        const bar = this.data[nearest];
        if (bar) {
          const cands = [Number(bar.open), Number(bar.high), Number(bar.low), Number(bar.close)].filter(Number.isFinite);
          let best = price, bestDist = 24;
          for (const c of cands) {
            const dy = Math.abs(this.priceToY(c, layout) - y);
            if (dy < bestDist) { bestDist = dy; best = c; }
          }
          if (bestDist < 24) { price = best; stamp = epoch(bar.openTime); }
        }
      }
      return Number.isFinite(stamp) && Number.isFinite(price) ? { time: stamp, price } : null;
    }

    drawingPoint(pt, layout = this.layout) {
      if (!layout || !pt) return null;
      const index = this.indexForTime(Number(pt.time));
      return { x: layout.left + (index - layout.start + 0.5) * layout.step, y: this.priceToY(Number(pt.price), layout) };
    }

    distanceToSegment(px, py, a, b) {
      const dx = b.x - a.x, dy = b.y - a.y, lenSq = dx * dx + dy * dy;
      const t = lenSq ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq)) : 0;
      return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
    }

    getChannelHandles(d, layout = this.layout) {
      const p0 = this.drawingPoint(d.points[0], layout);
      const p1 = this.drawingPoint(d.points[1], layout);
      if (!p0 || !p1) return [];
      const midBaseX = (p0.x + p1.x) / 2, midBaseY = (p0.y + p1.y) / 2;
      const p2Raw = d.points[2] ? this.drawingPoint(d.points[2], layout) : null;
      const p2 = p2Raw || { x: midBaseX, y: midBaseY + Math.max(36, Math.abs(p1.y - p0.y) * 0.55) };
      const dxBase = p1.x - p0.x || 1;
      const ratioOnBase = Math.max(-0.5, Math.min(1.5, (p2.x - p0.x) / dxBase));
      const baseAtP2Y = p0.y + (p1.y - p0.y) * ratioOnBase;
      const offset = p2.y - baseAtP2Y;
      const y2a = d.type === 'flattop' ? p0.y : (d.type === 'disjoint' ? p0.y + offset * 0.65 : p0.y + offset);
      const y2b = d.type === 'flattop' ? p0.y : (d.type === 'disjoint' ? p1.y + offset * 1.25 : p1.y + offset);
      return [
        { x: p0.x, y: p0.y, idx: 0, shape: 'circle', cursor: 'grab' },
        { x: p1.x, y: p1.y, idx: 1, shape: 'circle', cursor: 'grab' },
        { x: p0.x, y: y2a, idx: 4, shape: 'circle', cursor: 'grab' },
        { x: p1.x, y: y2b, idx: 5, shape: 'circle', cursor: 'grab' },
        { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2, idx: 3, shape: 'square', cursor: 'ns-resize' },
        { x: (p0.x + p1.x) / 2, y: (y2a + y2b) / 2, idx: 2, shape: 'square', cursor: 'ns-resize' }
      ];
    }

    getChannelOffsetPrice(d) {
      const p0 = d.points[0], p1 = d.points[1];
      if (!p0 || !p1) return 0;
      const midT = (p0.time + p1.time) / 2;
      const midP = (p0.price + p1.price) / 2;
      const p2 = d.points[2];
      if (!p2) {
        return -Math.max((this.view?.max - this.view?.min || 10) * 0.08, Math.abs(p1.price - p0.price) * 0.55);
      }
      const dt = p1.time - p0.time || 1;
      const ratio = Math.max(-0.5, Math.min(1.5, (p2.time - p0.time) / dt));
      const baseAtP2P = p0.price + (p1.price - p0.price) * ratio;
      return p2.price - baseAtP2P;
    }

    getRectHandles(d, layout = this.layout) {
      const p0 = this.drawingPoint(d.points[0], layout);
      const p1 = this.drawingPoint(d.points[1], layout);
      if (!p0 || !p1) return [];
      const x0 = Math.min(p0.x, p1.x), x1 = Math.max(p0.x, p1.x);
      const y0 = Math.min(p0.y, p1.y), y1 = Math.max(p0.y, p1.y);
      const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
      return [
        { x: x0, y: y0, idx: 'tl', shape: 'circle', cursor: 'nwse-resize' },
        { x: xm, y: y0, idx: 'tm', shape: 'square', cursor: 'ns-resize' },
        { x: x1, y: y0, idx: 'tr', shape: 'circle', cursor: 'nesw-resize' },
        { x: x0, y: ym, idx: 'lm', shape: 'square', cursor: 'ew-resize' },
        { x: x1, y: ym, idx: 'rm', shape: 'square', cursor: 'ew-resize' },
        { x: x0, y: y1, idx: 'bl', shape: 'circle', cursor: 'nesw-resize' },
        { x: xm, y: y1, idx: 'bm', shape: 'square', cursor: 'ns-resize' },
        { x: x1, y: y1, idx: 'br', shape: 'circle', cursor: 'nwse-resize' }
      ];
    }

    hitHandle(x, y) {
      if (this.settings.lockAll || this.settings.hideAll || !this.layout) return null;
      const targetId = this.selectedId || this.hoveredDrawingId;
      if (!targetId) return null;
      const d = this.drawings.find(item => item.id === targetId);
      if (!d || d.locked || d.hidden || TOOL_META[d.type]?.mode === 'free') return null;
      if (d.type === 'channel' || d.type === 'flattop' || d.type === 'disjoint' || d.type === 'fibchannel') {
        const ch = this.getChannelHandles(d, this.layout);
        for (const h of ch) {
          if (Math.hypot(x - h.x, y - h.y) <= 13) return { drawing: d, handleIndex: h.idx, cursor: h.cursor };
        }
        return null;
      }
      if ((d.type === 'rectangle' || d.type === 'order_block' || d.type === 'fvg_zone' || d.type === 'session_box' || d.type === 'projection') && d.points.length >= 2) {
        const rh = this.getRectHandles(d, this.layout);
        for (const h of rh) {
          if (Math.hypot(x - h.x, y - h.y) <= 12) return { drawing: d, handleIndex: h.idx, cursor: h.cursor };
        }
        return null;
      }
      const pts = d.points.map(p => this.drawingPoint(p));
      for (let i = 0; i < pts.length; i++) {
        // Generous 13px TradingView-style handle grab radius!
        if (pts[i] && Math.hypot(x - pts[i].x, y - pts[i].y) <= 13) return { drawing: d, handleIndex: i };
      }
      return null;
    }

    hitDrawing(x, y) {
      const layout = this.layout;
      if (!layout || this.settings.hideAll) return null;
      for (let j = this.drawings.length - 1; j >= 0; j--) {
        const d = this.drawings[j];
        if (d.hidden) continue;
        const pts = d.points.map(p => this.drawingPoint(p)).filter(Boolean);
        if (!pts.length) continue;
        if (TOOL_META[d.type]?.mode === 'free') {
          for (let i = 1; i < pts.length; i++) {
            if (this.distanceToSegment(x, y, pts[i - 1], pts[i]) <= 8) return d;
          }
          continue;
        }
        if (d.type === 'horizontal' && Math.abs(y - pts[0].y) <= 10) return d;
        if (d.type === 'hray' && x >= pts[0].x - 8 && Math.abs(y - pts[0].y) <= 10) return d;
        if (d.type === 'vertical' && Math.abs(x - pts[0].x) <= 10) return d;
        if (d.type === 'crossline' && (Math.abs(x - pts[0].x) <= 10 || Math.abs(y - pts[0].y) <= 10)) return d;
        if (pts.length === 1) {
          if (Math.hypot(x - pts[0].x, y - pts[0].y) <= 18) return d;
          continue;
        }
        if (d.type === 'channel' || d.type === 'flattop' || d.type === 'disjoint' || d.type === 'fibchannel') {
          const p0 = pts[0], p1 = pts[1];
          const midBaseX = (p0.x + p1.x) / 2, midBaseY = (p0.y + p1.y) / 2;
          const p2 = pts[2] || { x: midBaseX, y: midBaseY + Math.max(36, Math.abs(p1.y - p0.y) * 0.55) };
          const dxBase = p1.x - p0.x || 1;
          const ratioOnBase = Math.max(-0.5, Math.min(1.5, (p2.x - p0.x) / dxBase));
          const baseAtP2Y = p0.y + (p1.y - p0.y) * ratioOnBase;
          const offset = p2.y - baseAtP2Y;
          const y2a = d.type === 'flattop' ? p0.y : (d.type === 'disjoint' ? p0.y + offset * 0.65 : p0.y + offset);
          const y2b = d.type === 'flattop' ? p0.y : (d.type === 'disjoint' ? p1.y + offset * 1.25 : p1.y + offset);
          const segHit = (ax, ay, bx, by) => {
            const dx = bx - ax, dy = by - ay;
            const sx = d.extendLeft ? layout.left : ax;
            const sy = d.extendLeft ? ay + (Math.abs(dx) < 0.001 ? 0 : (dy / dx) * (sx - ax)) : ay;
            const ex = d.extendRight ? layout.plotRight : bx;
            const ey = d.extendRight ? by + (Math.abs(dx) < 0.001 ? 0 : (dy / dx) * (ex - bx)) : by;
            return this.distanceToSegment(x, y, { x: sx, y: sy }, { x: ex, y: ey }) <= 9;
          };
          // Hit only visible rails (and median line ONLY when showMedian is enabled!)
          // so dragging empty interior space pans the chart cleanly.
          if (segHit(p0.x, p0.y, p1.x, p1.y) || segHit(p0.x, y2a, p1.x, y2b)) return d;
          if (d.showMedian !== false && segHit(p0.x, (p0.y + y2a) / 2, p1.x, (p1.y + y2b) / 2)) return d;
          continue;
        }
        if (['rectangle', 'order_block', 'fvg_zone', 'session_box', 'projection', 'rotrect', 'gannbox', 'gannsquare', 'longpos', 'shortpos', 'frvp', 'pricerange', 'daterange', 'datepricerange', 'circle', 'ellipse', 'triangle_shape', 'xabcd', 'cypher', 'headshoulders', 'abcd', 'triangle_pat', 'threedrives', 'elliott', 'elliott_abc', 'regression', 'pitchfork', 'schiff', 'mod_schiff', 'insidefork', 'fibext', 'fibtime', 'fibfan', 'fibcircles', 'fibspiral', 'fibarcs', 'fibwedge', 'gannfan', 'cyclic', 'timecycles', 'sine', 'forecast', 'barspattern', 'ghost'].includes(d.type)) {
          const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
          const x0 = Math.min(...xs), x1 = Math.max(...xs);
          const y0 = Math.min(...ys), y1 = Math.max(...ys);
          if (x >= x0 - 8 && x <= x1 + 8 && y >= y0 - 8 && y <= y1 + 8) return d;
        } else if (d.type === 'fib') {
          const x0 = Math.max(layout.left, Math.min(pts[0].x, pts[1].x));
          const x1 = Math.min(layout.plotRight, Math.max(pts[0].x, pts[1].x));
          const hitLevels = (Array.isArray(d.fibLevels) && d.fibLevels.length ? d.fibLevels : defaultFibLevels(d.type)).filter(lv => lv.enabled !== false);
          for (const lv of hitLevels) {
            const yy = this.priceToY(d.points[0].price + (d.points[1].price - d.points[0].price) * lv.ratio, layout);
            if (x >= x0 - 6 && x <= x1 + 6 && Math.abs(y - yy) <= 6) return d;
          }
        } else if (d.type === 'ray' || d.type === 'extended') {
          const dx = pts[1].x - pts[0].x, dy = pts[1].y - pts[0].y;
          const endX = layout.plotRight;
          const startX = d.type === 'extended' ? layout.left : pts[0].x;
          const a = d.type === 'extended' ? { x: startX, y: pts[0].y + (Math.abs(dx) < 0.001 ? 0 : (dy / dx) * (startX - pts[0].x)) } : pts[0];
          const b = { x: endX, y: pts[1].y + (Math.abs(dx) < 0.001 ? 0 : (dy / dx) * (endX - pts[1].x)) };
          if (this.distanceToSegment(x, y, a, b) <= 8) return d;
        } else if (this.distanceToSegment(x, y, pts[0], pts[1]) <= 11) {
          return d;
        }
      }
      return null;
    }

    /* ── Pointer / Wheel Handlers (FREE 2D PAN!) ── */
    pointerPoint(e) {
      const box = this.hitLayer.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    }

    updateCursor(x, y) {
      if (!this.layout || x === null || y === null) { this.hitLayer.style.cursor = 'crosshair'; return; }
      if (this.drag) {
        if (this.drag.kind === 'scale') this.hitLayer.style.cursor = 'ns-resize';
        else if (this.drag.kind === 'time-scale') this.hitLayer.style.cursor = 'ew-resize';
        else this.hitLayer.style.cursor = 'grabbing';
        return;
      }
      if (x >= this.layout.plotRight && y >= this.layout.top && y <= this.layout.plotBottom) { this.hitLayer.style.cursor = 'ns-resize'; return; }
      if (y >= this.layout.plotBottom && x >= this.layout.left && x <= this.layout.plotRight) { this.hitLayer.style.cursor = 'ew-resize'; return; }
      if (this.tool === 'eraser') { this.hitLayer.style.cursor = 'not-allowed'; return; }
      if (this.tool === 'arrow_cursor') { this.hitLayer.style.cursor = 'default'; return; }
      if (TOOL_META[this.tool]?.kind === 'cursor') {
        const hh = this.hitHandle(x, y);
        if (hh) { this.hitLayer.style.cursor = hh.cursor || 'grab'; return; }
        if (this.hitDrawing(x, y)) { this.hitLayer.style.cursor = 'pointer'; return; }
      }
      this.hitLayer.style.cursor = 'crosshair';
    }

    onWheel(e) {
      if (!this.data.length || !this.layout) return;
      e.preventDefault();
      const p = this.pointerPoint(e);
      const old = this.visibleCount;
      const ratio = Math.max(0, Math.min(1, (p.x - this.layout.left) / Math.max(1, this.layout.plotW)));
      const minVis = Math.min(2, this.data.length);
      const maxVis = Math.max(minVis, Math.min(20000, this.data.length + 200));
      // Smooth proportional zoom while keeping visibleCount an exact integer for bar indexing
      const rawNext = old * Math.exp(Math.max(-180, Math.min(180, e.deltaY)) * 0.0014);
      let next = Math.round(rawNext);
      if (e.deltaY < 0 && next >= old) next = old - 1;
      if (e.deltaY > 0 && next <= old) next = old + 1;
      next = Math.max(minVis, Math.min(maxVis, next));
      const end = this.data.length - this.offsetFromEnd;
      const anchor = end - old + ratio * old;
      this.visibleCount = next;
      this.offsetFromEnd = Math.round(this.data.length - (anchor + (1 - ratio) * next));
      this.clampView();
      this.scheduleDataRender();
      this.scheduleCrossRender();
    }

    onDoubleClick(e) {
      if (!this.layout) return;
      const p = this.pointerPoint(e);
      if (p.x >= this.layout.plotRight && p.y >= this.layout.top && p.y <= this.layout.plotBottom) {
        e.preventDefault();
        this.autoScale();
        return;
      }
      // TradingView behavior: double-click any drawing to open its 4-tab Settings modal!
      const hit = this.hitDrawing(p.x, p.y);
      if (hit) {
        e.preventDefault();
        this.selectDrawing(hit.id);
        this.onDrawingDblClick(hit.id);
      }
    }

    onPointerDown(e) {
      if (e.button !== 0 || !this.data.length || !this.layout) return;
      const p = this.pointerPoint(e);
      const layout = this.layout;
      this.hitLayer.setPointerCapture(e.pointerId);

      // Right price scale vertical drag
      if (p.x >= layout.plotRight && p.y >= layout.top && p.y <= layout.plotBottom) {
        this.drag = { kind: 'scale', startY: p.y, range: { lo: layout.lo, hi: layout.hi } };
        this.updateCursor(p.x, p.y);
        return;
      }
      // Bottom time scale horizontal drag / zoom
      if (p.y >= layout.plotBottom && p.x >= layout.left && p.x <= layout.plotRight) {
        this.drag = { kind: 'time-scale', x: p.x, offset: this.offsetFromEnd };
        this.updateCursor(p.x, p.y);
        return;
      }
      if (p.x < layout.left || p.x > layout.plotRight || p.y < layout.top || p.y > layout.plotBottom) return;

      if (this.replay.selecting) {
        const slot = Math.floor((p.x - layout.left) / Math.max(0.01, layout.step));
        const barIdx = layout.start + slot;
        if (barIdx >= 1 && barIdx < this.fullData.length) {
          this.cutReplayAt(barIdx);
        } else {
          this.onStatus('Click directly on a bar to cut Replay');
        }
        return;
      }

      const anchor = this.pointAt(p.x, p.y);
      if (!anchor) return;

      if (this.tool === 'eraser') {
        const hit = this.hitDrawing(p.x, p.y);
        if (hit && !hit.locked && !this.settings.lockAll) this.deleteDrawing(hit.id);
        return;
      }

      if (this.tool === 'measure') {
        this.measureDraft = { start: anchor, end: anchor, startPx: p, endPx: p };
        this.drag = { kind: 'measure' };
        this.scheduleCrossRender();
        return;
      }

      const meta = TOOL_META[this.tool];
      if (!meta || meta.kind === 'cursor') {
        const hh = this.hitHandle(p.x, p.y);
        if (hh) {
          this.selectedId = hh.drawing.id;
          this.drag = { kind: 'handle', id: hh.drawing.id, handleIndex: hh.handleIndex, before: copy(this.drawings), moved: false };
          this.updateCursor(p.x, p.y);
          this.renderDrawings();
          this.emitSelection();
          return;
        }
        const hit = this.hitDrawing(p.x, p.y);
        this.selectedId = hit?.id || null;
        if (hit && !hit.locked && !this.settings.lockAll) {
          this.drag = { kind: 'drawing', id: hit.id, start: anchor, before: copy(this.drawings), moved: false };
        } else {
          // FREE 2D PAN (simultaneous horizontal & vertical movement, just like TradingView!)
          this.drag = { kind: 'plot', x: p.x, y: p.y, offset: this.offsetFromEnd, range: { lo: layout.lo, hi: layout.hi } };
        }
        this.renderDrawings();
        this.emitSelection();
        this.emitState();
      } else if (meta.mode === 'text') {
        const text = window.prompt(`Enter ${meta.name} text:`, meta.name === 'Text' ? 'Note' : meta.name);
        if (!text) return;
        const before = copy(this.drawings);
        const drawing = this.withToolDefaults({ id: uid(), type: this.tool, points: [anchor], color: '#d1d4dc', width: 1, style: 'solid', text });
        this.drawings.push(drawing);
        this.selectedId = drawing.id;
        this.remember(before);
        this.persistDrawings(false);
        this.onStatus(`${meta.name} added`);
        if (!this.settings.keepDrawing) this.setTool('select');
        this.renderDrawings();
        this.emitSelection();
        this.emitState();
      } else if (meta.mode === '1pt') {
        const before = copy(this.drawings);
        const defColor = this.tool === 'horizontal' || this.tool === 'hray' ? '#9598a1' : this.tool === 'vertical' ? '#787b86' : this.tool === 'icon_up' ? '#089981' : this.tool === 'icon_down' ? '#f23645' : '#2962ff';
        const drawing = this.withToolDefaults({ id: uid(), type: this.tool, points: [anchor], color: defColor, width: 1, style: this.tool.startsWith('icon_') ? 'solid' : 'dashed' });
        this.drawings.push(drawing);
        this.selectedId = drawing.id;
        this.remember(before);
        this.persistDrawings(false);
        this.onStatus(`${meta.name} added`);
        if (!this.settings.keepDrawing) this.setTool('select');
        this.renderDrawings();
        this.emitSelection();
        this.emitState();
      } else if (meta.mode === 'free') {
        this.draft = this.withToolDefaults({
          id: uid(),
          type: this.tool,
          points: [anchor],
          color: this.tool === 'highlighter' ? '#f5a623' : '#2962ff',
          width: this.tool === 'highlighter' ? 4 : 2,
          style: 'solid'
        });
        this.selectedId = null;
      this.hoveredDrawingId = null;
        this.renderDrawings();
        this.emitSelection();
      } else if (meta.mode === '3pt_channel') {
        // True TradingView 3-click point-to-point channel: P0 -> P1 -> P2!
        if (!this.draft || this.draft.type !== this.tool || !this.draft.draftStep) {
          this.draft = this.withToolDefaults({
            id: uid(),
            type: this.tool,
            points: [anchor, anchor],
            color: '#2962ff',
            fillColor: '#2962ff',
            fillEnabled: true,
            fillOpacity: 0.12,
            width: 2,
            style: 'solid'
          });
          this.draft.draftStep = 1;
          this.selectedId = null;
      this.hoveredDrawingId = null;
          this.onStatus(`${meta.name}: Click 2nd point to finish base line (Esc to cancel)`);
          this.renderDrawings();
          this.emitSelection();
        } else if (this.draft.draftStep === 1) {
          this.draft.points[1] = anchor;
          this.draft.points[2] = { time: (this.draft.points[0].time + anchor.time) / 2, price: anchor.price };
          this.draft.draftStep = 2;
          this.onStatus(`${meta.name}: Move & click 3rd point to set channel width (Esc to cancel)`);
          this.renderDrawings();
        } else if (this.draft.draftStep === 2) {
          this.draft.points[2] = anchor;
          const finished = this.normalizeDrawing(this.draft);
          this.draft = null;
          if (finished) {
            const before = copy(this.drawings);
            this.drawings.push(finished);
            this.selectedId = finished.id;
            this.remember(before);
            this.persistDrawings(false);
            this.onStatus(`${meta.name} added — drag any corner or square handle to adjust`);
            if (!this.settings.keepDrawing) this.setTool('select');
            this.emitSelection();
            this.emitState();
          }
          this.renderDrawings();
        }
      } else if (meta.mode === '3pt') {
        // TradingView-style instant 3-point Long / Short Position (Entry, TP, SL)
        const isLong = this.tool === 'longpos';
        const span = Math.max(1e-6, (layout.hi - layout.lo) * 0.14);
        const endTime = anchor.time + this.intervalMs * 16;
        const tpPrice = isLong ? anchor.price + span * 1.4 : anchor.price - span * 1.4;
        const slPrice = isLong ? anchor.price - span * 0.7 : anchor.price + span * 0.7;
        const before = copy(this.drawings);
        const drawing = this.withToolDefaults({
          id: uid(),
          type: this.tool,
          points: [anchor, { time: endTime, price: tpPrice }, { time: anchor.time, price: slPrice }],
          color: '#089981',
          fillColor: '#f23645',
          fillEnabled: true,
          fillOpacity: 0.22,
          width: 1,
          style: 'solid'
        });
        this.drawings.push(drawing);
        this.selectedId = drawing.id;
        this.remember(before);
        this.persistDrawings(false);
        this.onStatus(`${meta.name} added — drag Entry, TP, or SL handles to adjust`);
        if (!this.settings.keepDrawing) this.setTool('select');
        this.renderDrawings();
        this.emitSelection();
        this.emitState();
      } else {
        const defColor = ['fib', 'fibext', 'fibtime', 'fibfan', 'gannbox'].includes(this.tool) ? '#f5a623' : this.tool === 'shortpos' ? '#f23645' : this.tool === 'longpos' ? '#089981' : '#2962ff';
        this.draft = this.withToolDefaults({
          id: uid(),
          type: this.tool,
          points: [anchor, anchor],
          color: defColor,
          width: this.tool === 'rectangle' ? 1 : 2,
          style: 'solid'
        });
        this.selectedId = null;
      this.hoveredDrawingId = null;
        this.renderDrawings();
        this.emitSelection();
      }
      this.crosshairX = p.x;
      this.crosshairY = p.y;
      this.scheduleCrossRender();
    }

    snapShiftPx(originAnchor, targetPx) {
      if (!originAnchor || !this.layout) return targetPx;
      const op = this.drawingPoint(originAnchor);
      if (!op) return targetPx;
      const dx = targetPx.x - op.x;
      const dy = targetPx.y - op.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) return targetPx;
      // Snap to nearest 45-degree angle (0° horizontal, 45° diagonal, 90° vertical, etc.)
      const snappedAngle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      return {
        x: op.x + Math.cos(snappedAngle) * dist,
        y: op.y + Math.sin(snappedAngle) * dist,
      };
    }

    onPointerMove(e) {
      if (!this.layout) return;
      const p = this.pointerPoint(e);
      this.crosshairX = p.x;
      this.crosshairY = p.y;

      const idxFloat = (p.x - this.layout.left) / Math.max(0.01, this.layout.step) + this.layout.start;
      const idx = Math.floor(idxFloat);
      this.hoverIndex = (p.x >= this.layout.left && p.x <= this.layout.plotRight && p.y >= this.layout.top && p.y <= this.layout.plotBottom && idx >= 0 && idx < this.data.length) ? idx : null;

      if (this.drag?.kind === 'measure' && this.measureDraft) {
        const anchor = this.pointAt(p.x, p.y, false);
        if (anchor) { this.measureDraft.end = anchor; this.measureDraft.endPx = p; this.emitMeasure(); }
        this.scheduleCrossRender();
        return;
      }

      if (this.draft) {
        const meta = TOOL_META[this.draft.type];
        const useShift = e.shiftKey && meta?.mode !== 'free' && this.draft.points.length >= 1;
        const originAnchor = useShift
          ? (this.draft.draftStep === 2 ? this.draft.points[1] : this.draft.points[0])
          : null;
        const effPx = useShift ? this.snapShiftPx(originAnchor, p) : p;
        const anchor = this.pointAt(effPx.x, effPx.y, meta?.mode !== 'free' && !useShift);
        if (anchor) {
          if (meta?.mode === 'free') this.draft.points.push(anchor);
          else if (this.draft.draftStep === 1) this.draft.points[1] = anchor;
          else if (this.draft.draftStep === 2) this.draft.points[2] = anchor;
          else this.draft.points[1] = anchor;
          this.renderDrawings();
        }
        this.scheduleCrossRender();
        return;
      }

      if (this.drag?.kind === 'scale') {
        const factor = Math.exp((p.y - this.drag.startY) * 0.008 * (this.settings.invertScale ? -1 : 1));
        const { lo, hi } = this.drag.range;
        if (this.settings.logScale && lo > 0 && hi > 0) {
          const c = (Math.log(hi) + Math.log(lo)) / 2;
          const half = ((Math.log(hi) - Math.log(lo)) * factor) / 2;
          this.priceView = { lo: Math.exp(c - half), hi: Math.exp(c + half) };
        } else {
          const center = (hi + lo) / 2;
          const span = Math.max(1e-8, (hi - lo) * factor);
          this.priceView = { lo: center - span / 2, hi: center + span / 2 };
        }
        this.scheduleDataRender();
        this.scheduleCrossRender();
        return;
      }

      if (this.drag?.kind === 'time-scale') {
        const delta = Math.round((p.x - this.drag.x) / Math.max(1, this.layout.step));
        this.offsetFromEnd = this.drag.offset + delta;
        this.clampView();
        this.scheduleDataRender();
        this.scheduleCrossRender();
        if (this.getFirstVisibleIndex() <= 12) this.emitState();
        return;
      }

      if (this.drag?.kind === 'plot') {
        // Simultaneous FREE X + Y dragging (no axis lock!)
        const dx = p.x - this.drag.x;
        const dy = p.y - this.drag.y;
        const delta = Math.round(dx / Math.max(1, this.layout.step));
        this.offsetFromEnd = this.drag.offset + delta;
        this.clampView();
        if (this.getFirstVisibleIndex() <= 12) this.emitState();

        const { lo, hi } = this.drag.range;
        const sign = this.settings.invertScale ? -1 : 1;
        if (this.settings.logScale && lo > 0 && hi > 0) {
          const logSpan = Math.log(hi) - Math.log(lo);
          const shift = (dy / Math.max(1, this.layout.plotH)) * logSpan * sign;
          this.priceView = { lo: Math.exp(Math.log(lo) + shift), hi: Math.exp(Math.log(hi) + shift) };
        } else {
          const span = hi - lo;
          const shift = (dy / Math.max(1, this.layout.plotH)) * span * sign;
          this.priceView = { lo: lo + shift, hi: hi + shift };
        }
        this.scheduleDataRender();
        this.scheduleCrossRender();
        return;
      }

      // Handle 3-point Long / Short Position handle sync cleanly
      if (this.drag?.kind === 'handle') {
        if (this.replay.selecting) {
        const slot = Math.floor((p.x - layout.left) / Math.max(0.01, layout.step));
        const barIdx = layout.start + slot;
        if (barIdx >= 1 && barIdx < this.fullData.length) {
          this.cutReplayAt(barIdx);
        } else {
          this.onStatus('Click directly on a bar to cut Replay');
        }
        return;
      }

      const d = this.drawings.find(item => item.id === this.drag.id);
      const lineTypes = ['trend', 'ray', 'infoline', 'extended', 'trendangle', 'arrowshape', 'arrowmarker', 'path', 'fib'];
      const useShiftHandle = e.shiftKey && d && lineTypes.includes(d.type) && d.points.length === 2 && (this.drag.handleIndex === 0 || this.drag.handleIndex === 1);
      const effHandlePx = useShiftHandle
        ? this.snapShiftPx(d.points[this.drag.handleIndex === 0 ? 1 : 0], p)
        : p;
      const anchor = this.pointAt(effHandlePx.x, effHandlePx.y, !useShiftHandle);
        if (anchor && d) {
          if ((d.type === 'longpos' || d.type === 'shortpos') && d.points.length >= 3) {
            if (this.drag.handleIndex === 0) {
              // Entry handle moves entry price & left edge time
              d.points[0] = { time: anchor.time, price: anchor.price };
              d.points[2] = { ...d.points[2], time: anchor.time };
            } else if (this.drag.handleIndex === 1) {
              // TP handle moves target price & right edge time
              d.points[1] = { time: anchor.time, price: anchor.price };
            } else if (this.drag.handleIndex === 2) {
              // SL handle moves stop price & left edge time
              d.points[2] = { time: anchor.time, price: anchor.price };
              d.points[0] = { ...d.points[0], time: anchor.time };
            }
          } else if (d.type === 'rectangle' && typeof this.drag.handleIndex === 'string' && d.points.length >= 2) {
            const p0 = d.points[0], p1 = d.points[1];
            let tMin = Math.min(p0.time, p1.time), tMax = Math.max(p0.time, p1.time);
            let pMin = Math.min(p0.price, p1.price), pMax = Math.max(p0.price, p1.price);
            const h = this.drag.handleIndex;
            if (h.includes('l')) tMin = anchor.time;
            if (h.includes('r')) tMax = anchor.time;
            // In price coordinates: top on screen = max price, bottom on screen = min price
            if (h.includes('t')) pMax = anchor.price;
            if (h.includes('b')) pMin = anchor.price;
            d.points[0] = { time: Math.min(tMin, tMax), price: Math.max(pMin, pMax) };
            d.points[1] = { time: Math.max(tMin, tMax), price: Math.min(pMin, pMax) };
          } else if ((d.type === 'channel' || d.type === 'flattop' || d.type === 'disjoint' || d.type === 'fibchannel') && (this.drag.handleIndex === 0 || this.drag.handleIndex === 1)) {
            // Rotatable base corners: preserve channel vertical offset while rotating slope freely!
            const off = this.getChannelOffsetPrice(d);
            d.points[this.drag.handleIndex] = anchor;
            const midT = (d.points[0].time + d.points[1].time) / 2;
            const midP = (d.points[0].price + d.points[1].price) / 2;
            d.points[2] = { time: midT, price: midP + off };
          } else if ((d.type === 'channel' || d.type === 'flattop' || d.type === 'disjoint' || d.type === 'fibchannel') && (this.drag.handleIndex === 4 || this.drag.handleIndex === 5)) {
            // Rotatable opposite-rail corners: drag freely in time & price to rotate/resize the channel!
            const off = this.getChannelOffsetPrice(d);
            const isLeft = this.drag.handleIndex === 4;
            const baseIdx = isLeft ? 0 : 1;
            const otherIdx = isLeft ? 1 : 0;
            const otherRailP = d.points[otherIdx].price + off;
            const newRailP = anchor.price;
            const newBaseP = newRailP - off;
            d.points[baseIdx] = { time: anchor.time, price: newBaseP };
            d.points[otherIdx] = { ...d.points[otherIdx], price: otherRailP - off };
            const midT = (d.points[0].time + d.points[1].time) / 2;
            const midP = (d.points[0].price + d.points[1].price) / 2;
            d.points[2] = { time: midT, price: midP + off };
          } else if ((d.type === 'channel' || d.type === 'flattop' || d.type === 'disjoint' || d.type === 'fibchannel') && this.drag.handleIndex === 3) {
            // Top-center square handle shifts base rail vertically while keeping opposite rail anchored!
            const off = this.getChannelOffsetPrice(d);
            const midT = (d.points[0].time + d.points[1].time) / 2;
            const midP = (d.points[0].price + d.points[1].price) / 2;
            const oppMidP = midP + off;
            const dp = anchor.price - midP;
            d.points[0] = { ...d.points[0], price: d.points[0].price + dp };
            d.points[1] = { ...d.points[1], price: d.points[1].price + dp };
            d.points[2] = { time: midT, price: oppMidP };
          } else if ((d.type === 'channel' || d.type === 'flattop' || d.type === 'disjoint' || d.type === 'fibchannel') && this.drag.handleIndex === 2) {
            const midT = (d.points[0].time + d.points[1].time) / 2;
            d.points[2] = { time: midT, price: anchor.price };
          } else {
            d.points[this.drag.handleIndex] = anchor;
          }
          this.drag.moved = true;
          this.renderDrawings();
          this.emitSelection();
        }
        this.scheduleCrossRender();
        return;
      }

      if (this.drag?.kind === 'drawing') {
        const anchor = this.pointAt(p.x, p.y, false);
        const d = this.drawings.find(item => item.id === this.drag.id);
        const orig = this.drag.before.find(item => item.id === this.drag.id);
        if (anchor && d && orig) {
          const dt = anchor.time - this.drag.start.time;
          const dp = anchor.price - this.drag.start.price;
          d.points = orig.points.map(pt => ({
            time: pt.time + (d.type === 'horizontal' ? 0 : dt),
            price: pt.price + (d.type === 'vertical' ? 0 : dp)
          }));
          this.drag.moved = Math.abs(dt) > 0 || Math.abs(dp) > 1e-8;
          this.renderDrawings();
          this.emitSelection();
        }
        this.scheduleCrossRender();
        return;
      }

      if (!this.drag && !this.draft && TOOL_META[this.tool]?.kind === 'cursor') {
        const hh = this.hitHandle(p.x, p.y);
        const hd = hh ? hh.drawing : this.hitDrawing(p.x, p.y);
        const nextHover = hd ? hd.id : null;
        if (nextHover !== this.hoveredDrawingId) {
          this.hoveredDrawingId = nextHover;
          this.renderDrawings();
        }
      }
      this.updateCursor(p.x, p.y);
      this.scheduleCrossRender();
      this.emitHover();
    }

    onPointerUp(e) {
      if (this.hitLayer.hasPointerCapture?.(e.pointerId)) {
        try { this.hitLayer.releasePointerCapture(e.pointerId); } catch {}
      }
      if (this.draft) {
        if (this.draft.draftStep) return; // Multi-click 3-point channel keeps draft alive!
        const draft = this.draft;
        this.draft = null;
        const meta = TOOL_META[draft.type];
        const valid = meta?.mode === 'free'
          ? draft.points.length >= 2
          : (() => {
              const a = this.drawingPoint(draft.points[0]), b = this.drawingPoint(draft.points[1]);
              return a && b && Math.hypot(a.x - b.x, a.y - b.y) > 5;
            })();
        if (valid) {
          const before = copy(this.drawings);
          this.drawings.push(draft);
          this.selectedId = draft.id;
          this.remember(before);
          this.persistDrawings(false);
          this.onStatus(`${TOOL_NAMES[draft.type]} added`);
          if (!this.settings.keepDrawing) this.setTool('select');
          this.emitSelection();
          this.emitState();
        } else {
          this.onStatus('Drag across the chart to place this drawing');
        }
        this.renderDrawings();
      } else if ((this.drag?.kind === 'drawing' || this.drag?.kind === 'handle') && this.drag.moved) {
        this.remember(this.drag.before);
        this.persistDrawings(false);
        this.onStatus(this.drag.kind === 'handle' ? 'Drawing resized' : 'Drawing moved');
        this.emitSelection();
        this.emitState();
      }
      this.drag = null;
      this.updateCursor(this.crosshairX, this.crosshairY);
      this.scheduleCrossRender();
    }

    /* ── Render Scheduling ── */
    scheduleDataRender() {
      if (this.rafData) return;
      this.rafData = requestAnimationFrame(() => {
        this.rafData = 0;
        this.renderData();
        this.renderDrawings();
      });
    }

    scheduleCrossRender() {
      if (this.rafCross) return;
      this.rafCross = requestAnimationFrame(() => {
        this.rafCross = 0;
        this.renderCrosshair();
      });
    }

    /* ── Main Data Canvas (Supports Future Whitespace Offset!) ── */
    renderData() {
      const ctx = this.dataCtx;
      const W = this.width, H = this.height;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      ctx.fillStyle = this.settings.bg;
      ctx.fillRect(0, 0, W, H);

      const len = this.data.length;
      if (!len) {
        ctx.fillStyle = '#e9c46a';
        ctx.font = '13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillText('No verified market candles available for this symbol.', 20, 68);
        this.layout = null;
        ctx.restore();
        return;
      }

      const end = len - this.offsetFromEnd; // may exceed len -> future whitespace!
      const start = end - this.visibleCount; // may be < 0
      const dataStart = Math.max(0, start);
      const dataEnd = Math.min(len, end);
      const visibleRaw = this.data.slice(dataStart, dataEnd);
      const refPrice = Number((visibleRaw[0] || this.data[len - 1])?.open) || 1;

      ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const sampleHi = visibleRaw.length ? Math.max(...visibleRaw.map(b => Number(b.high) || 0)) : Number(this.data[len - 1].high);
      const sampleLabel = this.settings.percentScale ? '+999.99%' : this.fmtPrice(sampleHi * 1.05);
      const rightW = Math.max(66, Math.min(108, Math.ceil(ctx.measureText(sampleLabel).width) + 20));
      const left = 0, top = 0, bottomH = 28;
      const oscH = this.subPane ? Math.max(88, Math.min(130, Math.round(H * 0.22))) : 0;
      const plotW = Math.max(100, W - left - rightW);
      const plotH = Math.max(80, H - top - bottomH - oscH);
      const plotRight = left + plotW;
      const plotBottom = top + plotH;
      const oscTop = plotBottom;
      const oscBottom = H - bottomH;

      let lo = Infinity, hi = -Infinity;
      for (let i = dataStart; i < dataEnd; i++) {
        const b = this.renderBars[i];
        if (!b) continue;
        const l = Number(b.low), h = Number(b.high);
        if (Number.isFinite(l) && l < lo) lo = l;
        if (Number.isFinite(h) && h > hi) hi = h;
      }
      const replayBar = this.replay.active ? this.data[this.data.length - 1] : null;
      const live = this.replay.active ? Number(replayBar?.close) : Number(this.quote?.mid);
      const hasLive = Number.isFinite(live) && live > 0;
      if (hasLive) { if (live < lo) lo = live; if (live > hi) hi = live; }
      if (this.indicatorSeries.bb20) {
        for (let i = dataStart; i < dataEnd; i++) {
          const u = this.indicatorSeries.bb20.upper[i], l = this.indicatorSeries.bb20.lower[i];
          if (Number.isFinite(u) && u > hi) hi = u;
          if (Number.isFinite(l) && l < lo) lo = l;
        }
      }
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) { lo = 0; hi = 1; }
      if (hi <= lo) { hi += 1; lo -= 1; }
      const padFrac = 0.08;
      if (this.settings.logScale && lo > 0 && hi > 0) {
        const lSpan = (Math.log(hi) - Math.log(lo)) * padFrac;
        lo = Math.exp(Math.log(lo) - lSpan);
        hi = Math.exp(Math.log(hi) + lSpan);
      } else {
        const span = hi - lo;
        lo -= span * padFrac;
        hi += span * padFrac;
        if (this.settings.showVolume) lo -= span * 0.14;
      }
      if (this.priceView && Number.isFinite(this.priceView.lo) && Number.isFinite(this.priceView.hi) && this.priceView.hi > this.priceView.lo) {
        lo = this.priceView.lo;
        hi = this.priceView.hi;
      }

      const step = plotW / Math.max(1, this.visibleCount);
      const candleW = Math.max(1.5, step * 0.86);
      this.layout = { W, H, left, top, rightW, bottomH, plotW, plotH, plotRight, plotBottom, start, end, lo, hi, step, candleW, refPrice };

      // 1b. Market Sessions High/Low Boxes (bounded to real session High & Low, NOT full-screen!)
      if (this.indicators.sessions && this.indicatorConfig.sessions?.visible !== false && this.intervalMs < 86400000) {
        const sc = this.indicatorConfig.sessions || {};
        const hexToRgba = (hex, a) => {
          const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '#38bdf8');
          if (!m) return `rgba(56,189,248,${a})`;
          return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`;
        };
        const sessDefs = [
          { on: sc.asiaOn !== false, name: 'ASIA', startH: Number.isFinite(Number(sc.asiaStart)) ? Number(sc.asiaStart) : 0, endH: Number.isFinite(Number(sc.asiaEnd)) ? Number(sc.asiaEnd) : 8, col: sc.asiaColor || '#38bdf8' },
          { on: sc.ldnOn !== false, name: 'LDN', startH: Number.isFinite(Number(sc.ldnStart)) ? Number(sc.ldnStart) : 7, endH: Number.isFinite(Number(sc.ldnEnd)) ? Number(sc.ldnEnd) : 16, col: sc.ldnColor || '#f59e0b' },
          { on: sc.nyOn !== false, name: 'NY', startH: Number.isFinite(Number(sc.nyStart)) ? Number(sc.nyStart) : 13, endH: Number.isFinite(Number(sc.nyEnd)) ? Number(sc.nyEnd) : 21, col: sc.nyColor || '#22c55e' }
        ].filter(x => x.on);
        const inSessionHour = (h, sH, eH) => sH <= eH ? (h >= sH && h < eH) : (h >= sH || h < eH);
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, top, plotW, plotH);
        ctx.clip();
        for (const sdef of sessDefs) {
          let runStart = null, runEnd = null, sHi = -Infinity, sLo = Infinity;
          const flush = () => {
            if (runStart === null || !(sHi > -Infinity && sLo < Infinity)) return;
            const x0 = left + (runStart - start) * step;
            const x1 = left + (runEnd - start + 1) * step;
            const yTop = this.priceToY(sHi, this.layout);
            const yBot = this.priceToY(sLo, this.layout);
            const boxH = Math.max(2, yBot - yTop);
            const boxOp = Number.isFinite(Number(sc.sessOpacity)) ? Number(sc.sessOpacity) : 0.11;
            ctx.fillStyle = hexToRgba(sdef.col, boxOp);
            ctx.fillRect(x0, yTop, Math.max(2, x1 - x0), boxH);
            ctx.strokeStyle = hexToRgba(sdef.col, Math.min(1, Math.max(0.15, boxOp * 3.8)));
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 2]);
            ctx.strokeRect(x0 + 0.5, yTop + 0.5, Math.max(1, x1 - x0 - 1), Math.max(1, boxH - 1));
            ctx.setLineDash([]);
            if (x1 - x0 > 22) {
              ctx.fillStyle = sdef.col;
              ctx.font = 'bold 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'bottom';
              ctx.fillText(sdef.name, x0 + 3, Math.max(top + 10, yTop - 2));
            }
            runStart = null; runEnd = null; sHi = -Infinity; sLo = Infinity;
          };
          for (let i = Math.max(0, start); i < Math.min(len, end); i++) {
            const bar = this.data[i];
            const h = new Date(epoch(bar.openTime)).getUTCHours();
            if (inSessionHour(h, sdef.startH, sdef.endH)) {
              if (runStart === null) runStart = i;
              else if (runEnd !== null && i - runEnd > 1) { flush(); runStart = i; }
              runEnd = i;
              sHi = Math.max(sHi, Number(bar.high));
              sLo = Math.min(sLo, Number(bar.low));
            } else {
              flush();
            }
          }
          flush();
        }
        ctx.restore();
      }

      // 1. Grid Lines & Axes
      const axisFontPx = Math.max(9, Math.min(15, Number(this.settings.scaleTextSize) || 11));
      ctx.font = `${axisFontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      const priceTicks = Math.max(4, Math.min(10, Math.round(plotH / 72)));
      ctx.strokeStyle = this.settings.gridColor;
      ctx.lineWidth = 1;
      for (let i = 0; i <= priceTicks; i++) {
        const frac = i / priceTicks;
        const val = this.settings.logScale && lo > 0 && hi > 0
          ? Math.exp(Math.log(hi) - frac * (Math.log(hi) - Math.log(lo)))
          : hi - frac * (hi - lo);
        const yy = Math.round(this.priceToY(val, this.layout)) + 0.5;
        if (this.settings.showGridH && yy >= top && yy <= plotBottom) {
          ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(plotRight, yy); ctx.stroke();
        }
        if (yy >= top + 8 && yy <= plotBottom - 6) {
          ctx.fillStyle = this.settings.axisText;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(this.fmtAxisValue(val, refPrice), plotRight + 8, yy);
        }
      }

      const timeTicks = Math.max(3, Math.min(9, Math.round(plotW / 120)));
      const tStep = Math.max(1, Math.floor(this.visibleCount / timeTicks));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let slot = 0; slot < this.visibleCount; slot += tStep) {
        const barIdx = start + slot;
        const xx = Math.round(left + (slot + 0.5) * step) + 0.5;
        if (this.settings.showGridV) {
          ctx.strokeStyle = this.settings.gridColor;
          ctx.beginPath(); ctx.moveTo(xx, top); ctx.lineTo(xx, plotBottom); ctx.stroke();
        }
        let d = null;
        if (barIdx >= 0 && barIdx < len) d = parseTime(this.data[barIdx]?.openTime);
        else if (barIdx >= len) d = new Date(epoch(this.data[len - 1].openTime) + (barIdx - (len - 1)) * this.intervalMs);
        else d = new Date(epoch(this.data[0].openTime) + barIdx * this.intervalMs);
        if (d) {
          ctx.fillStyle = this.settings.axisText;
          ctx.fillText(this.fmtTime(d), Math.max(24, Math.min(plotRight - 24, xx)), plotBottom + bottomH / 2);
        }
      }

      ctx.strokeStyle = '#2a2e39';
      ctx.beginPath();
      ctx.moveTo(plotRight + 0.5, top); ctx.lineTo(plotRight + 0.5, H);
      ctx.moveTo(left, plotBottom + 0.5); ctx.lineTo(W, plotBottom + 0.5);
      ctx.stroke();

      // Clip plot contents
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top, plotW, plotH);
      ctx.clip();

      // Subtle TradingView background watermark
      if (this.settings.showWatermark && this.symbol) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = this.settings.bg === '#ffffff' || this.settings.bg === '#f8f9fd'
          ? 'rgba(19, 23, 34, 0.05)'
          : 'rgba(209, 212, 220, 0.045)';
        const wmSize = Math.max(28, Math.min(72, Math.round(plotW * 0.075)));
        ctx.font = `700 ${wmSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.fillText(this.symbol, left + plotW / 2, top + plotH * 0.46);
        ctx.font = `600 ${Math.round(wmSize * 0.38)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.fillText(this.timeframe, left + plotW / 2, top + plotH * 0.46 + wmSize * 0.72);
        ctx.restore();
      }

      // 2. Volume Histogram
      if (this.settings.showVolume && visibleRaw.length) {
        const maxVol = Math.max(1, ...visibleRaw.map(b => Number(b.tickVolume) || 0));
        const maxVolH = plotH * 0.16;
        for (let i = dataStart; i < dataEnd; i++) {
          const b = this.data[i];
          const vol = Math.max(0, Number(b.tickVolume) || 0);
          if (!vol) continue;
          const up = Number(b.close) >= Number(b.open);
          const vh = Math.max(1.5, (vol / maxVol) * maxVolH);
          const cx = left + (i - start + 0.5) * step;
          ctx.fillStyle = up ? 'rgba(8, 153, 129, 0.28)' : 'rgba(242, 54, 69, 0.28)';
          ctx.fillRect(cx - candleW / 2, plotBottom - vh, candleW, vh);
        }
      }

      // 3. Price Series
      const type = this.settings.chartType;
      if (type === 'line' || type === 'line_markers' || type === 'step_line' || type === 'area') {
        if (dataEnd > dataStart) {
          ctx.beginPath();
          for (let i = dataStart; i < dataEnd; i++) {
            const x = left + (i - start + 0.5) * step;
            const y = this.priceToY(Number(this.renderBars[i].close), this.layout);
            if (i === dataStart) ctx.moveTo(x, y);
            else if (type === 'step_line') {
              const prevY = this.priceToY(Number(this.renderBars[i - 1].close), this.layout);
              ctx.lineTo(x, prevY);
              ctx.lineTo(x, y);
            } else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = '#2962ff';
          ctx.lineWidth = 2;
          ctx.stroke();
          if (type === 'line_markers') {
            ctx.fillStyle = '#2962ff';
            for (let i = dataStart; i < dataEnd; i++) {
              const x = left + (i - start + 0.5) * step;
              const y = this.priceToY(Number(this.renderBars[i].close), this.layout);
              ctx.beginPath(); ctx.arc(x, y, 2.8, 0, Math.PI * 2); ctx.fill();
            }
          }
          if (type === 'area') {
            ctx.lineTo(left + (dataEnd - 1 - start + 0.5) * step, plotBottom);
            ctx.lineTo(left + (dataStart - start + 0.5) * step, plotBottom);
            ctx.closePath();
            const grad = ctx.createLinearGradient(0, top, 0, plotBottom);
            grad.addColorStop(0, 'rgba(41, 98, 255, 0.30)');
            grad.addColorStop(1, 'rgba(41, 98, 255, 0.01)');
            ctx.fillStyle = grad;
            ctx.fill();
          }
        }
      } else if (type === 'hlc_area' && dataEnd > dataStart) {
        // High-Low band shaded + Close line
        ctx.beginPath();
        for (let i = dataStart; i < dataEnd; i++) {
          const x = left + (i - start + 0.5) * step;
          const y = this.priceToY(Number(this.renderBars[i].high), this.layout);
          if (i === dataStart) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        for (let i = dataEnd - 1; i >= dataStart; i--) {
          const x = left + (i - start + 0.5) * step;
          ctx.lineTo(x, this.priceToY(Number(this.renderBars[i].low), this.layout));
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(41, 98, 255, 0.16)';
        ctx.fill();
        ctx.beginPath();
        for (let i = dataStart; i < dataEnd; i++) {
          const x = left + (i - start + 0.5) * step;
          const y = this.priceToY(Number(this.renderBars[i].close), this.layout);
          if (i === dataStart) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#2962ff'; ctx.lineWidth = 1.8; ctx.stroke();
      } else if (type === 'baseline' && dataEnd > dataStart) {
        const baseY = this.priceToY(refPrice, this.layout);
        ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = '#758696'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(left, baseY); ctx.lineTo(plotRight, baseY); ctx.stroke(); ctx.restore();
        const drawHalf = (above) => {
          ctx.save(); ctx.beginPath();
          ctx.rect(left, above ? top : baseY, plotW, above ? Math.max(0, baseY - top) : Math.max(0, plotBottom - baseY));
          ctx.clip();
          ctx.beginPath();
          for (let i = dataStart; i < dataEnd; i++) {
            const x = left + (i - start + 0.5) * step;
            const y = this.priceToY(Number(this.renderBars[i].close), this.layout);
            if (i === dataStart) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = above ? this.settings.upColor : this.settings.downColor; ctx.lineWidth = 1.8; ctx.stroke();
          ctx.lineTo(left + (dataEnd - 1 - start + 0.5) * step, baseY);
          ctx.lineTo(left + (dataStart - start + 0.5) * step, baseY);
          ctx.closePath();
          ctx.fillStyle = above ? 'rgba(8, 153, 129, 0.22)' : 'rgba(242, 54, 69, 0.22)'; ctx.fill();
          ctx.restore();
        };
        drawHalf(true); drawHalf(false);
      } else if (type === 'columns') {
        for (let i = dataStart; i < dataEnd; i++) {
          const b = this.renderBars[i];
          const up = Number(b.close) >= Number(b.open);
          const cx = left + (i - start + 0.5) * step;
          const yc = this.priceToY(Number(b.close), this.layout);
          ctx.fillStyle = up ? 'rgba(8, 153, 129, 0.65)' : 'rgba(242, 54, 69, 0.65)';
          ctx.fillRect(cx - candleW / 2, yc, candleW, Math.max(1, plotBottom - yc));
        }
      } else if (type === 'high_low') {
        for (let i = dataStart; i < dataEnd; i++) {
          const b = this.renderBars[i];
          const up = Number(b.close) >= Number(b.open);
          const cx = left + (i - start + 0.5) * step;
          const yh = this.priceToY(Number(b.high), this.layout), yl = this.priceToY(Number(b.low), this.layout);
          ctx.fillStyle = up ? 'rgba(8, 153, 129, 0.4)' : 'rgba(242, 54, 69, 0.4)';
          ctx.strokeStyle = up ? this.settings.upColor : this.settings.downColor; ctx.lineWidth = 1;
          ctx.fillRect(cx - candleW / 2, yh, candleW, Math.max(1, yl - yh));
          ctx.strokeRect(cx - candleW / 2 + 0.5, yh + 0.5, Math.max(0.5, candleW - 1), Math.max(1, yl - yh));
        }
      } else if (type === 'bars') {
        const tick = Math.max(2, candleW * 0.45);
        ctx.lineWidth = 1.25;
        for (let i = dataStart; i < dataEnd; i++) {
          const b = this.renderBars[i];
          const o = Number(b.open), h = Number(b.high), l = Number(b.low), c = Number(b.close);
          const color = c >= o ? this.settings.upColor : this.settings.downColor;
          const x = Math.round(left + (i - start + 0.5) * step) + 0.5;
          ctx.strokeStyle = color;
          ctx.beginPath();
          ctx.moveTo(x, this.priceToY(h, this.layout)); ctx.lineTo(x, this.priceToY(l, this.layout));
          ctx.moveTo(x - tick, this.priceToY(o, this.layout)); ctx.lineTo(x, this.priceToY(o, this.layout));
          ctx.moveTo(x, this.priceToY(c, this.layout)); ctx.lineTo(x + tick, this.priceToY(c, this.layout));
          ctx.stroke();
        }
      } else {
        for (let i = dataStart; i < dataEnd; i++) {
          const b = this.renderBars[i];
          const o = Number(b.open), h = Number(b.high), l = Number(b.low), c = Number(b.close);
          const up = c >= o;
          const bodyColor = up ? this.settings.upColor : this.settings.downColor;
          const borderColor = up ? (this.settings.borderUpColor || bodyColor) : (this.settings.borderDownColor || bodyColor);
          const wickColor = up ? (this.settings.wickUpColor || bodyColor) : (this.settings.wickDownColor || bodyColor);
          const cx = left + (i - start + 0.5) * step;
          const wx = Math.round(cx) + 0.5;
          const yo = this.priceToY(o, this.layout), yc = this.priceToY(c, this.layout);
          const yh = this.priceToY(h, this.layout), yl = this.priceToY(l, this.layout);
          const bodyTop = Math.min(yo, yc), bodyH = Math.max(1, Math.abs(yo - yc));

          ctx.strokeStyle = wickColor;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(wx, yh); ctx.lineTo(wx, yl); ctx.stroke();

          if (type === 'hollow' && up) {
            ctx.fillStyle = this.settings.bg;
            ctx.fillRect(cx - candleW / 2, bodyTop, candleW, bodyH);
            ctx.strokeStyle = borderColor;
            ctx.strokeRect(cx - candleW / 2 + 0.5, bodyTop + 0.5, Math.max(0.5, candleW - 1), Math.max(0.5, bodyH - 1));
          } else {
            const effW = type === 'volume_candles'
              ? (() => {
                  let mv = 1;
                  for (let k = dataStart; k < dataEnd; k++) mv = Math.max(mv, Number(this.renderBars[k].tickCount || this.renderBars[k].volume) || 0);
                  return Math.max(1.5, Math.min(step * 0.92, candleW * (0.35 + 0.95 * ((Number(b.tickCount || b.volume) || 0) / mv))));
                })()
              : candleW;
            ctx.fillStyle = bodyColor;
            ctx.fillRect(cx - effW / 2, bodyTop, effW, bodyH);
            if (borderColor !== bodyColor && effW >= 3) {
              ctx.strokeStyle = borderColor;
              ctx.lineWidth = 1;
              ctx.strokeRect(cx - effW / 2 + 0.5, bodyTop + 0.5, Math.max(0.5, effW - 1), Math.max(0.5, bodyH - 1));
            }
          }
        }
      }

      // 4. Built-in Indicators (Full customizable style, inputs & TF visibility!)
      const drawLine = (series, cfg) => {
        if (!series || !cfg || cfg.visible === false || !isVisibleForTf(cfg, this.intervalMs)) return;
        ctx.save();
        ctx.strokeStyle = cfg.color || '#2962ff';
        ctx.globalAlpha = Math.max(0.05, Math.min(1, Number(cfg.opacity ?? 1)));
        ctx.lineWidth = Number(cfg.width) || 1.5;
        ctx.setLineDash(cfg.style === 'dashed' ? [6, 4] : cfg.style === 'dotted' ? [2, 3] : []);
        ctx.beginPath();
        let started = false;
        for (let i = dataStart; i < dataEnd; i++) {
          const val = series[i];
          if (!Number.isFinite(val)) { started = false; continue; }
          const x = left + (i - start + 0.5) * step;
          const y = this.priceToY(val, this.layout);
          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      };
      if (this.indicatorSeries.dema915 && this.indicatorConfig.dema915?.visible !== false && isVisibleForTf(this.indicatorConfig.dema915, this.intervalMs)) {
        const dc = this.indicatorConfig.dema915;
        drawLine(this.indicatorSeries.dema915.fast, { ...dc, color: dc.color || '#00e5ff', width: Number(dc.width) || 1.5, opacity: Number(dc.opacity ?? 1) });
        drawLine(this.indicatorSeries.dema915.slow, { ...dc, color: dc.color2 || '#f59e0b', width: Number(dc.width2 ?? dc.width) || 1.5, opacity: Number(dc.opacity2 ?? dc.opacity ?? 1) });
      }
      for (const mk of ['ema20', 'ema50', 'sma20', 'vwap']) {
        drawLine(this.indicatorSeries[mk], this.indicatorConfig[mk]);
      }
      if (this.indicatorSeries.bb20 && this.indicatorConfig.bb20?.visible !== false && isVisibleForTf(this.indicatorConfig.bb20, this.intervalMs)) {
        const bb = this.indicatorSeries.bb20;
        const bc = this.indicatorConfig.bb20;
        drawLine(bb.upper, { ...bc, style: bc.style || 'solid' });
        drawLine(bb.mid, { ...bc, style: 'dashed', width: Math.max(1, (bc.width || 1.2) - 0.2) });
        drawLine(bb.lower, { ...bc, style: bc.style || 'solid' });
      }

      // 5. Live Price Dotted Line
      const lastBar = this.data[len - 1];
      const liveUp = hasLive ? live >= Number(lastBar?.open || live) : Number(lastBar?.close) >= Number(lastBar?.open);
      const badgeColor = liveUp ? this.settings.upColor : this.settings.downColor;
      if (hasLive && this.settings.showLiveLine !== false) {
        const ly = Math.round(this.priceToY(live, this.layout)) + 0.5;
        if (ly >= top && ly <= plotBottom) {
          ctx.save();
          ctx.strokeStyle = badgeColor;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 3]);
          ctx.beginPath(); ctx.moveTo(left, ly); ctx.lineTo(plotRight, ly); ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();

      // 6. Live Price Right-Axis Badge + Countdown
      if (hasLive) {
        const lyRaw = this.priceToY(live, this.layout);
        const ly = Math.max(top + 11, Math.min(plotBottom - 16, lyRaw));
        const lastEndMs = lastBar ? epoch(lastBar.openTime) + this.intervalMs : NaN;
        const barStillOpen = !this.replay.active && (lastBar?.isOpen === true || (Number.isFinite(lastEndMs) && lastEndMs > Date.now() && this.quote?.marketState !== 'closed' && !this.quote?.stale));
        const hasCd = this.settings.showCountdown && barStillOpen;
        const badgeH = hasCd ? 32 : 20;
        const by = hasCd ? Math.max(top + 2, Math.min(plotBottom - badgeH - 2, ly - 10)) : ly - 10;
        ctx.fillStyle = badgeColor;
        ctx.fillRect(plotRight + 1, by, rightW - 2, badgeH);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.fmtAxisValue(live, refPrice), plotRight + 7, by + 10);
        if (hasCd) {
          const remain = Math.max(0, Math.floor((epoch(lastBar.openTime) + this.intervalMs - Date.now()) / 1000));
          const hh = Math.floor(remain / 3600), mm = Math.floor((remain % 3600) / 60), ss = remain % 60;
          const cdText = hh > 0 ? `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
          ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.fillText(cdText, plotRight + 7, by + 24);
        }
      }

      // 7. Oscillator Sub-Pane (RSI 14 / MACD 12,26,9)
      if (this.subPane && oscH > 0) {
        ctx.save();
        ctx.fillStyle = this.settings.bg;
        ctx.fillRect(left, oscTop, W, oscH);
        ctx.strokeStyle = '#2a2e39';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(left, oscTop + 0.5); ctx.lineTo(W, oscTop + 0.5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(plotRight + 0.5, oscTop); ctx.lineTo(plotRight + 0.5, oscBottom); ctx.stroke();

        const pTop = oscTop + 14, pBot = oscBottom - 8, pH = Math.max(20, pBot - pTop);
        if (this.subPane === 'rsi' && this.oscSeries.rsi) {
          const rsi = this.oscSeries.rsi;
          const ry = v => pTop + (100 - v) / 100 * pH;
          // Subtle shaded 30-70 band
          ctx.fillStyle = 'rgba(126, 87, 194, 0.12)';
          ctx.fillRect(left, ry(70), plotW, ry(30) - ry(70));
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(120, 123, 134, 0.55)';
          for (const lvl of [70, 50, 30]) {
            const yy = Math.round(ry(lvl)) + 0.5;
            ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(plotRight, yy); ctx.stroke();
            ctx.fillStyle = this.settings.axisText;
            ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(String(lvl), plotRight + 8, yy);
          }
          ctx.setLineDash([]);
          ctx.strokeStyle = '#9c6ade';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          let started = false;
          for (let i = dataStart; i < dataEnd; i++) {
            const v = rsi[i];
            if (!Number.isFinite(v)) { started = false; continue; }
            const x = left + (i - start + 0.5) * step;
            if (!started) { ctx.moveTo(x, ry(v)); started = true; } else ctx.lineTo(x, ry(v));
          }
          ctx.stroke();
          const lastV = rsi[Math.min(rsi.length - 1, dataEnd - 1)];
          ctx.fillStyle = '#9c6ade';
          ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(`RSI 14: ${Number.isFinite(lastV) ? lastV.toFixed(2) : '—'}`, 10, oscTop + 3);
        } else if (this.subPane === 'macd' && this.oscSeries.macd) {
          const { macd, sig, hist } = this.oscSeries.macd;
          let absMax = 1e-6;
          for (let i = dataStart; i < dataEnd; i++) {
            if (Number.isFinite(macd[i])) absMax = Math.max(absMax, Math.abs(macd[i]));
            if (Number.isFinite(sig[i])) absMax = Math.max(absMax, Math.abs(sig[i]));
            if (Number.isFinite(hist[i])) absMax = Math.max(absMax, Math.abs(hist[i]));
          }
          const my = v => pTop + (absMax - v) / (2 * absMax) * pH;
          const zeroY = Math.round(my(0)) + 0.5;
          ctx.strokeStyle = 'rgba(120, 123, 134, 0.45)';
          ctx.beginPath(); ctx.moveTo(left, zeroY); ctx.lineTo(plotRight, zeroY); ctx.stroke();
          for (let i = dataStart; i < dataEnd; i++) {
            const h = hist[i];
            if (!Number.isFinite(h)) continue;
            const cx = left + (i - start + 0.5) * step;
            ctx.fillStyle = h >= 0 ? 'rgba(8, 153, 129, 0.55)' : 'rgba(242, 54, 69, 0.55)';
            const hy = my(h);
            ctx.fillRect(cx - Math.max(1, candleW * 0.4), Math.min(zeroY, hy), Math.max(2, candleW * 0.8), Math.max(1, Math.abs(hy - zeroY)));
          }
          const plotOsc = (arr, col) => {
            ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.beginPath();
            let started = false;
            for (let i = dataStart; i < dataEnd; i++) {
              const v = arr[i]; if (!Number.isFinite(v)) { started = false; continue; }
              const x = left + (i - start + 0.5) * step;
              if (!started) { ctx.moveTo(x, my(v)); started = true; } else ctx.lineTo(x, my(v));
            }
            ctx.stroke();
          };
          plotOsc(macd, '#2962ff');
          plotOsc(sig, '#f5a623');
          const lm = macd[Math.min(macd.length - 1, dataEnd - 1)];
          ctx.fillStyle = '#70a5ff';
          ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(`MACD 12,26,9: ${Number.isFinite(lm) ? lm.toFixed(2) : '—'}`, 10, oscTop + 3);
        }
        ctx.restore();
      }

      ctx.restore();
    }

    /* ── Lightweight Crosshair Canvas ── */
    renderCrosshair() {
      const ctx = this.crossCtx;
      const W = this.width, H = this.height;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, W, H);

      const layout = this.layout;
      if (!layout || !this.data.length) { ctx.restore(); return; }

      if (this.measureDraft) {
        const a = this.drawingPoint(this.measureDraft.start, layout);
        const b = this.drawingPoint(this.measureDraft.end, layout);
        if (a && b) {
          const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
          const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
          const up = this.measureDraft.end.price >= this.measureDraft.start.price;
          ctx.fillStyle = up ? 'rgba(41, 98, 255, 0.16)' : 'rgba(242, 54, 69, 0.16)';
          ctx.strokeStyle = up ? '#2962ff' : '#f23645';
          ctx.lineWidth = 1;
          ctx.fillRect(x, y, w, h);
          ctx.strokeRect(x, y, w, h);
          this.emitMeasure();
        }
      }

      const px = this.crosshairX, py = this.crosshairY;
      if (px === null || py === null || px < layout.left || px > layout.plotRight || py < layout.top || py > layout.plotBottom) {
        ctx.restore();
        return;
      }

      const slot = Math.floor((px - layout.left) / Math.max(0.01, layout.step));
      const barIdx = layout.start + slot;
      const cx = Math.round(layout.left + (slot + 0.5) * layout.step) + 0.5;
      const cy = Math.round(py) + 0.5;

      // TradingView-style blue scissors cut line while choosing Replay start bar
      if (this.replay.selecting && barIdx >= 0 && barIdx < this.fullData.length) {
        ctx.fillStyle = 'rgba(41, 98, 255, 0.10)';
        ctx.fillRect(cx, layout.top, Math.max(0, layout.plotRight - cx), layout.plotBottom - layout.top);
        ctx.strokeStyle = '#2962ff';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, layout.top);
        ctx.lineTo(cx, layout.plotBottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#2962ff';
        ctx.fillRect(Math.max(layout.left + 2, Math.min(layout.plotRight - 72, cx - 35)), layout.top + 8, 70, 20);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✂ CUT HERE', Math.max(layout.left + 37, Math.min(layout.plotRight - 37, cx)), layout.top + 18);
        ctx.restore();
        return;
      }

      if (this.tool === 'dot') {
        ctx.fillStyle = this.settings.crosshair;
        ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = this.settings.crosshair;
        ctx.lineWidth = 1;
        const cs = this.settings.crosshairStyle || 'dashed';
        ctx.setLineDash(cs === 'solid' ? [] : cs === 'dotted' ? [2, 3] : [4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, layout.top); ctx.lineTo(cx, layout.plotBottom);
        ctx.moveTo(layout.left, cy); ctx.lineTo(layout.plotRight, cy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const crossPrice = this.yToPrice(py, layout);
      const pyClamped = Math.max(layout.top + 10, Math.min(layout.plotBottom - 10, py));
      ctx.fillStyle = '#2a2e39';
      ctx.fillRect(layout.plotRight + 1, pyClamped - 10, layout.rightW - 2, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.fmtAxisValue(crossPrice, layout.refPrice), layout.plotRight + 7, pyClamped);

      let d = null;
      if (barIdx >= 0 && barIdx < this.data.length) d = parseTime(this.data[barIdx]?.openTime);
      else if (barIdx >= this.data.length) d = new Date(epoch(this.data[this.data.length - 1].openTime) + (barIdx - (this.data.length - 1)) * this.intervalMs);
      else d = new Date(epoch(this.data[0].openTime) + barIdx * this.intervalMs);
      const tLabel = d ? this.fmtTime(d, true) : '—';
      const tw = Math.max(76, Math.ceil(ctx.measureText(tLabel).width) + 16);
      const tx = Math.max(layout.left + tw / 2, Math.min(layout.plotRight - tw / 2, cx));
      ctx.fillStyle = '#2a2e39';
      ctx.fillRect(tx - tw / 2, layout.plotBottom + 2, tw, layout.bottomH - 4);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(tLabel, tx, layout.plotBottom + layout.bottomH / 2);
      ctx.restore();
    }

    /* ── SVG Drawing Overlay (All TradingView Tools!) ── */
    renderDrawings() {
      if (!this.svg || !this.layout) { if (this.svg) this.svg.innerHTML = ''; return; }
      const layout = this.layout;
      const list = this.settings.hideAll ? [] : this.drawings.filter(d => !d.hidden && isVisibleForTf(d, this.intervalMs));
      const all = this.draft ? list.concat([this.draft]) : list;

      let markup = `<defs>
        <clipPath id="tvPlotClip"><rect x="${layout.left}" y="${layout.top}" width="${layout.plotW}" height="${layout.plotH}"/></clipPath>
        <marker id="tvArrowHead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="context-stroke"/></marker>
      </defs><g clip-path="url(#tvPlotClip)">`;

      for (const d of all) {
        const pts = d.points.map(p => this.drawingPoint(p, layout));
        if (pts.some(p => !p)) continue;
        const chosen = d.id === this.selectedId || d.id === this.hoveredDrawingId;
        const color = d.color || '#2962ff';
        const borderStroke = d.borderEnabled === false ? 'none' : color;
        const fillHex = d.fillColor || color;
        const fillOp = d.fillEnabled === false ? 0 : (Number.isFinite(Number(d.fillOpacity)) ? Number(d.fillOpacity) : 0.16);
        const w = d.width || 2;
        const dash = dashArray(d.style);
        const da = dash ? ` stroke-dasharray="${dash}"` : '';
        const t = d.type;

        if (t === 'brush' || t === 'highlighter') {
          const pathData = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
          markup += `<path d="${pathData}" fill="none" stroke="${color}" stroke-width="${t === 'highlighter' ? Math.max(8, w * 4) : w}" stroke-linecap="round" stroke-linejoin="round" opacity="${t === 'highlighter' ? 0.35 : 0.95}"${da}/>`;
        } else if (t === 'horizontal') {
          const yy = pts[0].y;
          markup += `<line x1="${layout.left}" y1="${yy}" x2="${layout.plotRight}" y2="${yy}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          if (d.showStats !== false) markup += `<text x="${layout.plotRight - 6}" y="${yy - 5}" text-anchor="end" fill="${d.textColor || color}" font-size="${d.textSize || 10}" font-weight="600">${esc(d.text || this.fmtPrice(d.points[0].price))}</text>`;
        } else if (t === 'hray') {
          const p0 = pts[0];
          markup += `<line x1="${p0.x}" y1="${p0.y}" x2="${layout.plotRight}" y2="${p0.y}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          if (d.showStats !== false) markup += `<text x="${layout.plotRight - 6}" y="${p0.y - 5}" text-anchor="end" fill="${d.textColor || color}" font-size="${d.textSize || 10}" font-weight="600">${esc(d.text || this.fmtPrice(d.points[0].price))}</text>`;
        } else if (t === 'vertical') {
          markup += `<line x1="${pts[0].x}" y1="${layout.top}" x2="${pts[0].x}" y2="${layout.plotBottom}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
        } else if (t === 'crossline') {
          markup += `<line x1="${layout.left}" y1="${pts[0].y}" x2="${layout.plotRight}" y2="${pts[0].y}" stroke="${borderStroke}" stroke-width="${w}"${da}/><line x1="${pts[0].x}" y1="${layout.top}" x2="${pts[0].x}" y2="${layout.plotBottom}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
        } else if (t === 'pricelabel') {
          const p0 = pts[0];
          markup += `<rect x="${p0.x}" y="${p0.y - 10}" width="68" height="20" rx="3" fill="${fillHex}" fill-opacity="${Math.max(0.2, fillOp || 0.9)}" stroke="${borderStroke}" stroke-width="${w}"${da}/><text x="${p0.x + 6}" y="${p0.y + 4}" fill="${d.textColor || '#fff'}" font-size="${d.textSize || 10}" font-weight="700">${esc(this.fmtPrice(d.points[0].price))}</text>`;
        } else if (t === 'text' || t === 'note' || t === 'pricenote' || t === 'callout') {
          const p0 = pts[0];
          const label = d.text || TOOL_NAMES[t];
          const fs = d.textSize || 12;
          const bw = Math.max(46, label.length * (fs * 0.62) + 16);
          if (t !== 'text') markup += `<rect x="${p0.x}" y="${p0.y - fs - 12}" width="${bw}" height="${fs + 12}" rx="4" fill="${fillHex}" fill-opacity="${d.fillEnabled === false ? 0 : Math.max(0.15, fillOp)}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          markup += `<text x="${p0.x + (t === 'text' ? 0 : 8)}" y="${p0.y - 8}" fill="${d.textColor || color}" font-size="${fs}" font-weight="600">${esc(label)}</text>`;
        } else if (ICON_GLYPHS[t]) {
          const p0 = pts[0];
          markup += `<text x="${p0.x}" y="${p0.y + 6}" text-anchor="middle" fill="${color}" font-size="20">${ICON_GLYPHS[t]}</text>`;
        } else if (pts.length >= 2) {
          const a = pts[0], b = pts[1];
          const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
          const rw = Math.max(1, Math.abs(b.x - a.x)), rh = Math.max(1, Math.abs(b.y - a.y));

          if (t === 'rectangle') {
            markup += `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          } else if (t === 'rotrect') {
            const cx = x + rw / 2, cy = y + rh / 2;
            markup += `<polygon points="${cx},${y} ${x + rw},${cy} ${cx},${y + rh} ${x},${cy}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          } else if (t === 'circle') {
            const r = Math.hypot(b.x - a.x, b.y - a.y);
            markup += `<circle cx="${a.x}" cy="${a.y}" r="${r}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          } else if (t === 'ellipse') {
            markup += `<ellipse cx="${x + rw / 2}" cy="${y + rh / 2}" rx="${rw / 2}" ry="${rh / 2}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          } else if (t === 'triangle_shape') {
            if (pts.length >= 3) {
              markup += `<polygon points="${pts[0].x},${pts[0].y} ${pts[1].x},${pts[1].y} ${pts[2].x},${pts[2].y}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            } else if (pts.length >= 2) {
              markup += `<line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[1].x}" y2="${pts[1].y}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            }
          } else if (t === 'arc' || t === 'curve') {
            const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - Math.max(24, rw * 0.25);
            markup += `<path d="M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}" fill="none" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          } else if (t === 'doublecurve') {
            const mx = (a.x + b.x) / 2;
            markup += `<path d="M ${a.x} ${a.y} C ${mx} ${a.y - 40}, ${mx} ${b.y + 40}, ${b.x} ${b.y}" fill="none" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
          } else if (t === 'channel' || t === 'flattop' || t === 'disjoint' || t === 'fibchannel') {
            if (d.draftStep === 1) {
              // Step 1 preview: clean rubber-band base trend line while dragging to P1!
              markup += `<line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[1].x}" y2="${pts[1].y}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
              continue;
            }
            // True 3-point customizable Parallel / FlatTop / Disjoint / Fib Channel!
            const p0 = pts[0], p1 = pts[1];
            const midBaseX = (p0.x + p1.x) / 2, midBaseY = (p0.y + p1.y) / 2;
            const p2 = pts[2] || { x: midBaseX, y: midBaseY + Math.max(36, Math.abs(p1.y - p0.y) * 0.55) };
            // Compute vertical offset from midpoint of base rail to control point P2
            const dxBase = p1.x - p0.x || 1;
            const ratioOnBase = Math.max(-0.5, Math.min(1.5, (p2.x - p0.x) / dxBase));
            const baseAtP2Y = p0.y + (p1.y - p0.y) * ratioOnBase;
            const offset = p2.y - baseAtP2Y;
            const y2a = t === 'flattop' ? p0.y : (t === 'disjoint' ? p0.y + offset * 0.65 : p0.y + offset);
            const y2b = t === 'flattop' ? p0.y : (t === 'disjoint' ? p1.y + offset * 1.25 : p1.y + offset);

            // Translucent shaded fill between the two rails
            markup += `<polygon points="${p0.x},${p0.y} ${p1.x},${p1.y} ${p1.x},${y2b} ${p0.x},${y2a}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="none"/>`;
            // Top & bottom parallel rails (extended when Extend Left/Right checked!)
            const drawRail = (xA, yA, xB, yB, sw, daStr, op = 1) => {
              const rdx = xB - xA, rdy = yB - yA;
              const sx = d.extendLeft ? layout.left : xA;
              const sy = d.extendLeft ? yA + (Math.abs(rdx) < 0.001 ? 0 : (rdy / rdx) * (sx - xA)) : yA;
              const ex = d.extendRight ? layout.plotRight : xB;
              const ey = d.extendRight ? yB + (Math.abs(rdx) < 0.001 ? 0 : (rdy / rdx) * (ex - xB)) : yB;
              return `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${borderStroke}" stroke-width="${sw}" opacity="${op}"${daStr}/>`;
            };
            markup += drawRail(p0.x, p0.y, p1.x, p1.y, w, da, 1);
            markup += drawRail(p0.x, y2a, p1.x, y2b, w, da, 1);
            // TradingView signature dashed 50% median line (toggleable via showMedian!)
            if (d.showMedian !== false) {
              markup += drawRail(p0.x, (p0.y + y2a) / 2, p1.x, (p1.y + y2b) / 2, Math.max(1, w * 0.7), ' stroke-dasharray="5 4"', 0.72);
            }
            if (t === 'fibchannel') {
              for (const r of [0.236, 0.382, 0.618, 0.786]) {
                markup += drawRail(p0.x, p0.y + (y2a - p0.y) * r, p1.x, p1.y + (y2b - p1.y) * r, 0.9, ' stroke-dasharray="3 3"', 0.68);
              }
            }
            if (d.text && d.showStats !== false) {
              markup += `<text x="${(p0.x + p1.x) / 2}" y="${Math.min(p0.y, y2a) - 6}" text-anchor="middle" fill="${d.textColor || color}" font-size="${d.textSize || 11}" font-weight="600">${esc(d.text)}</text>`;
            }
          } else if (t === 'order_block' || t === 'fvg_zone') {
            const ex = d.extendRight === false ? Math.max(a.x, b.x) : layout.plotRight;
            const bx = Math.min(a.x, b.x);
            const bw = Math.max(8, ex - bx);
            const by = Math.min(a.y, b.y);
            const bh = Math.max(6, Math.abs(b.y - a.y));
            const isFvg = t === 'fvg_zone';
            const zoneCol = d.color || (isFvg ? '#38bdf8' : '#a855f7');
            markup += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${d.fillColor || zoneCol}" fill-opacity="${fillOp || (isFvg ? 0.14 : 0.18)}" stroke="${borderStroke}" stroke-width="${Math.max(1, w)}"${da}/>`;
            if (isFvg) {
              // Dashed 50% Consequent Encroachment (CE) midpoint line
              const midY = by + bh / 2;
              markup += `<line x1="${bx}" y1="${midY}" x2="${bx + bw}" y2="${midY}" stroke="${zoneCol}" stroke-width="1" stroke-dasharray="4 3" opacity="0.85"/>`;
            }
            if (d.showStats !== false) {
              markup += `<text x="${bx + 6}" y="${by + 12}" fill="${d.textColor || zoneCol}" font-size="${d.textSize || 10}" font-weight="700">${esc(d.text || (isFvg ? 'FVG · 50% CE' : 'ORDER BLOCK'))}</text>`;
            }
          } else if (t === 'session_box') {
            const bx = Math.min(a.x, b.x);
            const bw = Math.max(8, Math.abs(b.x - a.x));
            markup += `<rect x="${bx}" y="${layout.top}" width="${bw}" height="${layout.plotBottom - layout.top}" fill="${fillHex}" fill-opacity="${fillOp || 0.08}" stroke="${borderStroke}" stroke-width="1" stroke-dasharray="4 3"/>`;
            if (d.showStats !== false) {
              markup += `<text x="${bx + bw / 2}" y="${layout.top + 13}" text-anchor="middle" fill="${d.textColor || color}" font-size="${d.textSize || 10}" font-weight="700">${esc(d.text || 'SESSION')}</text>`;
            }
          } else if (t === 'projection') {
            const mx = b.x;
            const my = (a.y + b.y) / 2;
            const spread = Math.max(14, Math.abs(b.y - a.y) * 0.65);
            markup += `<polygon points="${a.x},${a.y} ${mx},${my - spread} ${mx},${my + spread}" fill="${fillHex}" fill-opacity="${fillOp || 0.14}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            markup += `<line x1="${a.x}" y1="${a.y}" x2="${mx}" y2="${my}" stroke="${borderStroke}" stroke-width="1" stroke-dasharray="4 3"/>`;
          } else if (t === 'timecycles') {
            const span = Math.max(18, Math.abs(b.x - a.x));
            const r = span / 2;
            for (let cx = Math.min(a.x, b.x) + r; cx < layout.plotRight + r; cx += span) {
              markup += `<path d="M ${cx - r} ${layout.plotBottom} A ${r} ${Math.min(180, r * 0.85)} 0 0 1 ${cx + r} ${layout.plotBottom}" fill="none" stroke="${borderStroke}" stroke-width="${w}" opacity="0.72"${da}/>`;
            }
          } else if (t === 'anchored_frvp') {
            const t0 = d.points[0].time;
            const rangeBars = this.data.filter(bar => epoch(bar.openTime) >= t0);
            const rx0 = pts[0].x, rx1 = layout.plotRight;
            const rWidth = Math.max(18, rx1 - rx0);
            if (rangeBars.length) {
              let pLo = Infinity, pHi = -Infinity;
              for (const rb of rangeBars) { pLo = Math.min(pLo, Number(rb.low)); pHi = Math.max(pHi, Number(rb.high)); }
              if (!(pHi > pLo)) { pHi += 1; pLo -= 1; }
              const bins = 20, binSize = (pHi - pLo) / bins;
              const vols = new Array(bins).fill(0);
              for (const rb of rangeBars) {
                const v = Math.max(1, Number(rb.tickVolume) || Number(rb.volume) || 1);
                const idx = Math.max(0, Math.min(bins - 1, Math.floor((Number(rb.close) - pLo) / binSize)));
                vols[idx] += v;
              }
              let pocIdx = 0;
              for (let i = 1; i < bins; i++) if (vols[i] > vols[pocIdx]) pocIdx = i;
              const maxV = Math.max(1, vols[pocIdx]);
              markup += `<line x1="${rx0}" y1="${layout.top}" x2="${rx0}" y2="${layout.plotBottom}" stroke="${color}" stroke-width="1" stroke-dasharray="3 3" opacity="0.7"/>`;
              for (let i = 0; i < bins; i++) {
                const yTop = this.priceToY(pLo + (i + 1) * binSize, layout);
                const yBot = this.priceToY(pLo + i * binSize, layout);
                const bw = (vols[i] / maxV) * Math.min(130, rWidth * 0.4);
                if (bw > 0.5) markup += `<rect x="${rx0}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, yBot - yTop - 0.8).toFixed(1)}" fill="${i === pocIdx ? '#f59e0b' : color}" fill-opacity="${i === pocIdx ? '0.8' : '0.42'}"/>`;
              }
              const pocP = pLo + (pocIdx + 0.5) * binSize;
              const pocY = this.priceToY(pocP, layout);
              markup += `<line x1="${rx0}" y1="${pocY}" x2="${rx1}" y2="${pocY}" stroke="#f59e0b" stroke-width="1.4"/>`;
            }
          } else if (t === 'pitchfork' || t === 'schiff' || t === 'mod_schiff' || t === 'insidefork') {
            const my = (a.y + b.y) / 2;
            const sx = t === 'schiff' ? a.x : a.x;
            const sy = t === 'schiff' ? my : a.y;
            const dx = b.x - sx || 1;
            const ex = layout.plotRight;
            markup += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${sy + ((my - sy) / dx) * (ex - sx)}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            markup += `<line x1="${b.x}" y1="${a.y}" x2="${ex}" y2="${a.y + ((my - sy) / dx) * (ex - b.x)}" stroke="${borderStroke}" stroke-width="${w}" opacity="0.8"/>`;
            markup += `<line x1="${b.x}" y1="${b.y}" x2="${ex}" y2="${b.y + ((my - sy) / dx) * (ex - b.x)}" stroke="${borderStroke}" stroke-width="${w}" opacity="0.8"/>`;
          } else if (t === 'fibcircles' || t === 'fibarcs' || t === 'fibspiral') {
            const baseR = Math.max(12, Math.hypot(b.x - a.x, b.y - a.y));
            for (const r of [0.236, 0.382, 0.5, 0.618, 0.786, 1]) {
              markup += `<circle cx="${a.x}" cy="${a.y}" r="${(baseR * r).toFixed(1)}" fill="none" stroke="${borderStroke}" stroke-width="1" opacity="${r === 1 ? 1 : 0.72}"${da}/>`;
            }
          } else if (t === 'gannbox' || t === 'gannsquare') {
            markup += `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            for (const f of [0.25, 0.5, 0.75]) {
              markup += `<line x1="${x + rw * f}" y1="${y}" x2="${x + rw * f}" y2="${y + rh}" stroke="${borderStroke}" stroke-width="0.8" opacity="0.6"/>`;
              markup += `<line x1="${x}" y1="${y + rh * f}" x2="${x + rw}" y2="${y + rh * f}" stroke="${borderStroke}" stroke-width="0.8" opacity="0.6"/>`;
            }
            markup += `<line x1="${x}" y1="${y + rh}" x2="${x + rw}" y2="${y}" stroke="${borderStroke}" stroke-width="1"/><line x1="${x}" y1="${y}" x2="${x + rw}" y2="${y + rh}" stroke="${borderStroke}" stroke-width="1"/>`;
          } else if (t === 'gannfan' || t === 'fibwedge') {
            for (const r of [0.125, 0.25, 0.382, 0.5, 0.618, 0.75, 1]) {
              const ex = layout.plotRight;
              const ey = a.y + (((b.y - a.y) * r) / (b.x - a.x || 1)) * (ex - a.x);
              markup += `<line x1="${a.x}" y1="${a.y}" x2="${ex}" y2="${ey}" stroke="${borderStroke}" stroke-width="1" opacity="0.8"${da}/>`;
            }
          } else if (t === 'cyclic' || t === 'sine') {
            const pSpan = Math.max(16, rw);
            if (t === 'cyclic') {
              for (let xx = x; xx <= layout.plotRight; xx += pSpan) {
                markup += `<line x1="${xx}" y1="${layout.top}" x2="${xx}" y2="${layout.plotBottom}" stroke="${borderStroke}" stroke-width="1" opacity="0.65"${da}/>`;
              }
            } else {
              let sp = '';
              for (let xx = x; xx <= Math.min(layout.plotRight, x + pSpan * 3); xx += 6) {
                const yy = y + rh / 2 + Math.sin(((xx - x) / pSpan) * Math.PI * 2) * (rh / 2);
                sp += `${sp ? 'L' : 'M'}${xx.toFixed(1)},${yy.toFixed(1)} `;
              }
              markup += `<path d="${sp}" fill="none" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            }
          } else if (t === 'forecast' || t === 'barspattern' || t === 'ghost' || t === 'regression') {
            markup += `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="${borderStroke}" stroke-width="${w}"${da || ' stroke-dasharray="4 3"'}/>`;
            markup += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            if (d.showStats !== false) markup += `<text x="${x + 6}" y="${y + 14}" fill="${d.textColor || color}" font-size="${d.textSize || 10}" font-weight="600">${esc(d.text || TOOL_NAMES[t])}</text>`;
          } else if (t === 'fib' || t === 'fibext') {
            const levels = (Array.isArray(d.fibLevels) && d.fibLevels.length ? d.fibLevels : defaultFibLevels(t)).filter(lv => lv.enabled !== false);
            const x0 = d.extendLeft ? layout.left : Math.max(layout.left, x);
            const x1 = d.extendRight ? layout.plotRight : Math.min(layout.plotRight, x + rw);
            const sortedLv = levels.slice().sort((A, B) => A.ratio - B.ratio);
            const pStart = d.fibReverse ? d.points[1].price : d.points[0].price;
            const pEnd = d.fibReverse ? d.points[0].price : d.points[1].price;
            // Background fill bands between consecutive enabled Fib levels
            if (d.fillEnabled !== false && fillOp > 0) {
              for (let li = 1; li < sortedLv.length; li++) {
                const yA = this.priceToY(pStart + (pEnd - pStart) * sortedLv[li - 1].ratio, layout);
                const yB = this.priceToY(pStart + (pEnd - pStart) * sortedLv[li].ratio, layout);
                const bTop = Math.min(yA, yB), bH = Math.abs(yB - yA);
                markup += `<rect x="${x0}" y="${bTop}" width="${Math.max(1, x1 - x0)}" height="${bH}" fill="${sortedLv[li].color || fillHex}" fill-opacity="${fillOp}" stroke="none"/>`;
              }
            }
            // TradingView dashed diagonal Trendline connecting P0 -> P1
            if (Boolean(d.fibTrendline)) {
              markup += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${color}" stroke-width="1" stroke-dasharray="4 3" opacity="0.72"/>`;
            }
            const fs = d.textSize || 11;
            const lAlign = d.fibLabelAlign || 'left';
            const fibW = Math.min(3, Math.max(1, w === 2 ? 1 : w));
            for (const lv of sortedLv) {
              const val = pStart + (pEnd - pStart) * lv.ratio;
              const yy = Math.round(this.priceToY(val, layout)) + 0.5;
              const lc = d.borderEnabled === false ? 'none' : (lv.color || color);
              // Razor-sharp TradingView pixel-snapped horizontal line
              markup += `<line x1="${x0}" y1="${yy}" x2="${x1}" y2="${yy}" stroke="${lc}" stroke-width="${fibW}" shape-rendering="crispEdges"${da}/>`;
              if (d.showStats !== false) {
                const ratioStr = d.fibFormat === 'percent' ? `${(lv.ratio * 100).toFixed(1)}%` : String(Number(lv.ratio.toFixed(3)));
                const priceStr = d.fibShowPrices !== false ? ` (${this.fmtPrice(val)})` : '';
                const labelTxt = ratioStr + priceStr;
                // TradingView signature OUTSIDE label with 6px breathing gap, vertically centered on line!
                if (lAlign === 'left') {
                  markup += `<text x="${x0 - 6}" y="${yy}" text-anchor="end" dominant-baseline="middle" fill="${lv.color || color}" font-size="${fs}" font-weight="500" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">${esc(labelTxt)}</text>`;
                } else if (lAlign === 'right') {
                  markup += `<text x="${x1 + 6}" y="${yy}" text-anchor="start" dominant-baseline="middle" fill="${lv.color || color}" font-size="${fs}" font-weight="500" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">${esc(labelTxt)}</text>`;
                } else {
                  markup += `<text x="${(x0 + x1) / 2}" y="${yy - 5}" text-anchor="middle" fill="${lv.color || color}" font-size="${fs}" font-weight="500" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">${esc(labelTxt)}</text>`;
                }
              }
            }
          } else if (t === 'fibtime') {
            const span = Math.max(10, b.x - a.x);
            for (const f of FIB_TIME_SEQ) {
              const xx = a.x + span * f * 0.25;
              if (xx < layout.left || xx > layout.plotRight) continue;
              markup += `<line x1="${xx}" y1="${layout.top}" x2="${xx}" y2="${layout.plotBottom}" stroke="${borderStroke}" stroke-width="${w}" opacity="0.8"${da}/>`;
              if (d.showStats !== false) markup += `<text x="${xx + 3}" y="${layout.top + 14}" fill="${d.textColor || color}" font-size="${d.textSize || 10}">${f}</text>`;
            }
          } else if (t === 'fibfan') {
            for (const r of [0.236, 0.382, 0.5, 0.618, 0.786, 1]) {
              const ty = a.y + (b.y - a.y) * r;
              const dx = b.x - a.x || 1, dy = ty - a.y;
              const endX = layout.plotRight, endY = a.y + (dy / dx) * (endX - a.x);
              markup += `<line x1="${a.x}" y1="${a.y}" x2="${endX}" y2="${endY}" stroke="${borderStroke}" stroke-width="${w}" opacity="0.85"${da}/>`;
            }
          } else if (t === 'longpos' || t === 'shortpos') {
            // Full customizable 3-point Long / Short Position tool!
            const isLong = t === 'longpos';
            const entryPt = d.points[0];
            const tpPt = d.points[1];
            const slPt = d.points[2] || { time: entryPt.time, price: entryPt.price + (isLong ? -1 : 1) * Math.abs(tpPt.price - entryPt.price) * 0.5 };
            const entryPx = pts[0], tpPx = pts[1], slPx = pts[2] || this.drawingPoint(slPt, layout);
            const leftX = Math.min(entryPx.x, tpPx.x), rightX = Math.max(entryPx.x, tpPx.x);
            const boxW = Math.max(24, rightX - leftX);
            const entryY = entryPx.y, tpY = tpPx.y, slY = slPx.y;

            const reward = Math.abs(tpPt.price - entryPt.price);
            const risk = Math.max(1e-8, Math.abs(entryPt.price - slPt.price));
            const rr = reward / risk;
            const tpPct = entryPt.price ? ((tpPt.price - entryPt.price) / entryPt.price) * 100 : 0;
            const slPct = entryPt.price ? ((slPt.price - entryPt.price) / entryPt.price) * 100 : 0;
            const tpCol = color || '#089981';
            const slCol = d.fillColor || '#f23645';
            const zOp = d.fillEnabled === false ? 0 : (Number.isFinite(Number(d.fillOpacity)) ? Number(d.fillOpacity) : 0.22);
            const bW = Math.max(1, w);
            const bStrokeTp = d.borderEnabled === false ? 'none' : tpCol;
            const bStrokeSl = d.borderEnabled === false ? 'none' : slCol;

            // Profit zone
            const pTop = Math.min(entryY, tpY), pH = Math.max(2, Math.abs(tpY - entryY));
            markup += `<rect x="${leftX}" y="${pTop}" width="${boxW}" height="${pH}" fill="${tpCol}" fill-opacity="${zOp}" stroke="${bStrokeTp}" stroke-width="${bW}"${da}/>`;
            // Loss zone
            const lTop = Math.min(entryY, slY), lH = Math.max(2, Math.abs(slY - entryY));
            markup += `<rect x="${leftX}" y="${lTop}" width="${boxW}" height="${lH}" fill="${slCol}" fill-opacity="${zOp}" stroke="${bStrokeSl}" stroke-width="${bW}"${da}/>`;
            // Entry line
            markup += `<line x1="${leftX}" y1="${entryY}" x2="${leftX + boxW}" y2="${entryY}" stroke="${d.textColor || '#b2b5be'}" stroke-width="${Math.max(1.2, bW * 0.8)}"${da}/>`;

            if (d.showStats !== false) {
              const cx = leftX + boxW / 2;
              const rrLabel = `${isLong ? 'LONG' : 'SHORT'} · R/R ${rr.toFixed(2)}`;
              const rrW = Math.max(108, rrLabel.length * 6.5 + 14);
              markup += `<rect x="${cx - rrW / 2}" y="${entryY - 11}" width="${rrW}" height="22" rx="3" fill="${rr >= 1 ? tpCol : slCol}" fill-opacity="0.92"/>`;
              markup += `<text x="${cx}" y="${entryY + 3.5}" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="700">${esc(rrLabel)}</text>`;

              const tpLabel = `Target: ${this.fmtPrice(tpPt.price)} (${tpPct >= 0 ? '+' : ''}${tpPct.toFixed(2)}%)`;
              const tpW = Math.max(120, tpLabel.length * 5.8 + 14);
              const tpPillY = tpY < entryY ? tpY - 18 : tpY + 2;
              markup += `<rect x="${cx - tpW / 2}" y="${tpPillY}" width="${tpW}" height="16" rx="3" fill="${tpCol}" fill-opacity="0.9"/>`;
              markup += `<text x="${cx}" y="${tpPillY + 11.5}" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="600">${esc(tpLabel)}</text>`;

              const slLabel = `Stop: ${this.fmtPrice(slPt.price)} (${slPct >= 0 ? '+' : ''}${slPct.toFixed(2)}%)`;
              const slW = Math.max(115, slLabel.length * 5.8 + 14);
              const slPillY = slY > entryY ? slY + 2 : slY - 18;
              markup += `<rect x="${cx - slW / 2}" y="${slPillY}" width="${slW}" height="16" rx="3" fill="${slCol}" fill-opacity="0.9"/>`;
              markup += `<text x="${cx}" y="${slPillY + 11.5}" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="600">${esc(slLabel)}</text>`;
            }
          } else if (t === 'frvp') {
            // Fixed Range Volume Profile computed from REAL loaded candles in [t0, t1]
            const t0 = Math.min(d.points[0].time, d.points[1].time);
            const t1 = Math.max(d.points[0].time, d.points[1].time);
            const rangeBars = this.data.filter(bar => {
              const bt = epoch(bar.openTime);
              return bt >= t0 && bt <= t1;
            });
            const rx0 = Math.min(a.x, b.x), rx1 = Math.max(a.x, b.x);
            const rWidth = Math.max(12, rx1 - rx0);
            if (!rangeBars.length) {
              markup += `<rect x="${rx0}" y="${y}" width="${rWidth}" height="${Math.max(12, rh)}" fill="rgba(56,189,248,0.06)" stroke="${borderStroke}" stroke-width="1" stroke-dasharray="4 3"/>`;
              markup += `<text x="${rx0 + rWidth / 2}" y="${y + 18}" text-anchor="middle" fill="#9ca3af" font-size="10">No bars in range</text>`;
            } else {
              let pLo = Infinity, pHi = -Infinity;
              for (const rb of rangeBars) {
                const lo = Number(rb.low), hi = Number(rb.high);
                if (lo < pLo) pLo = lo;
                if (hi > pHi) pHi = hi;
              }
              if (!(pHi > pLo)) { pHi += 1; pLo -= 1; }
              const bins = 24;
              const binSize = (pHi - pLo) / bins;
              const upBins = new Array(bins).fill(0);
              const dnBins = new Array(bins).fill(0);
              let totalVol = 0;
              for (const rb of rangeBars) {
                const v = Math.max(1, Number(rb.tickVolume) || Number(rb.volume) || 1);
                const lo = Number(rb.low), hi = Number(rb.high);
                const isUp = Number(rb.close) >= Number(rb.open);
                const bStart = Math.max(0, Math.min(bins - 1, Math.floor((lo - pLo) / binSize)));
                const bEnd = Math.max(0, Math.min(bins - 1, Math.floor((hi - pLo) / binSize)));
                const share = v / Math.max(1, bEnd - bStart + 1);
                for (let k = bStart; k <= bEnd; k++) {
                  if (isUp) upBins[k] += share; else dnBins[k] += share;
                }
                totalVol += v;
              }
              const totBins = upBins.map((u, i) => u + dnBins[i]);
              let pocIdx = 0;
              for (let i = 1; i < bins; i++) if (totBins[i] > totBins[pocIdx]) pocIdx = i;
              const maxBinVol = Math.max(1, totBins[pocIdx]);
              // Value Area (70% of volume expanding from POC)
              const vaSet = new Set([pocIdx]);
              let vaVol = totBins[pocIdx], loIdx = pocIdx, hiIdx = pocIdx;
              const targetVa = totalVol * 0.7;
              while (vaVol < targetVa && (loIdx > 0 || hiIdx < bins - 1)) {
                const nextLo = loIdx > 0 ? totBins[loIdx - 1] : -1;
                const nextHi = hiIdx < bins - 1 ? totBins[hiIdx + 1] : -1;
                if (nextHi >= nextLo && hiIdx < bins - 1) { hiIdx++; vaSet.add(hiIdx); vaVol += totBins[hiIdx]; }
                else if (loIdx > 0) { loIdx--; vaSet.add(loIdx); vaVol += totBins[loIdx]; }
                else break;
              }
              const pyTop = this.priceToY(pHi, layout);
              const pyBot = this.priceToY(pLo, layout);
              const boxH = Math.max(10, pyBot - pyTop);
              // Subtle range border & vertical cut edges
              markup += `<rect x="${rx0}" y="${pyTop}" width="${rWidth}" height="${boxH}" fill="rgba(41,98,255,0.04)" stroke="rgba(148,163,184,0.35)" stroke-width="1" stroke-dasharray="3 3"/>`;
              // Horizontal Volume Profile histogram bars (max 78% of range width)
              const maxBarW = rWidth * 0.78;
              for (let i = 0; i < bins; i++) {
                const bLo = pLo + i * binSize;
                const bHi = bLo + binSize;
                const yTop = this.priceToY(bHi, layout);
                const yBot = this.priceToY(bLo, layout);
                const h = Math.max(1, yBot - yTop - 0.8);
                const inVa = vaSet.has(i);
                const upW = (upBins[i] / maxBinVol) * maxBarW;
                const dnW = (dnBins[i] / maxBinVol) * maxBarW;
                if (upW > 0.3) markup += `<rect x="${rx0}" y="${yTop.toFixed(1)}" width="${upW.toFixed(1)}" height="${h.toFixed(1)}" fill="#089981" fill-opacity="${inVa ? '0.68' : '0.28'}"/>`;
                if (dnW > 0.3) markup += `<rect x="${(rx0 + upW).toFixed(1)}" y="${yTop.toFixed(1)}" width="${dnW.toFixed(1)}" height="${h.toFixed(1)}" fill="#f23645" fill-opacity="${inVa ? '0.68' : '0.28'}"/>`;
              }
              // POC (Point of Control) line & crisp label
              const pocPrice = pLo + (pocIdx + 0.5) * binSize;
              const pocY = this.priceToY(pocPrice, layout);
              markup += `<line x1="${rx0}" y1="${pocY.toFixed(1)}" x2="${rx1}" y2="${pocY.toFixed(1)}" stroke="#f59e0b" stroke-width="1.8"/>`;
              markup += `<rect x="${rx1 - 88}" y="${(pocY - 9).toFixed(1)}" width="86" height="16" rx="3" fill="rgba(245,158,11,0.92)"/>`;
              markup += `<text x="${rx1 - 45}" y="${(pocY + 2.5).toFixed(1)}" text-anchor="middle" fill="#111827" font-size="9.5" font-weight="700">POC ${esc(this.fmtPrice(pocPrice))}</text>`;
              // Compact range caption
              markup += `<text x="${rx0 + 4}" y="${(pyTop - 4).toFixed(1)}" fill="#94a3b8" font-size="9.5" font-weight="600">FRVP · ${rangeBars.length} bars · VA 70%</text>`;
            }
          } else if (t === 'pricerange' || t === 'daterange' || t === 'datepricerange') {
            const diff = d.points[1].price - d.points[0].price;
            const pct = d.points[0].price ? (diff / d.points[0].price) * 100 : 0;
            const bars = Math.abs(Math.round(this.indexForTime(d.points[1].time) - this.indexForTime(d.points[0].time)));
            markup += `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${fillHex}" fill-opacity="${fillOp}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            if (d.showStats !== false) {
              const txt = t === 'daterange' ? `${bars} bars` : t === 'pricerange' ? `${diff >= 0 ? '+' : ''}${this.fmtPrice(diff)} (${pct.toFixed(2)}%)` : `${diff >= 0 ? '+' : ''}${this.fmtPrice(diff)} (${pct.toFixed(2)}%) · ${bars}b`;
              markup += `<text x="${x + rw / 2}" y="${y + rh / 2 + 4}" text-anchor="middle" fill="${d.textColor || '#fff'}" font-size="${d.textSize || 10}" font-weight="700">${esc(txt)}</text>`;
            }
          } else if (['xabcd', 'headshoulders', 'abcd', 'triangle_pat', 'elliott'].includes(t)) {
            const seq = t === 'xabcd' ? [[0, 1], [0.25, 0.2], [0.5, 0.72], [0.75, 0.3], [1, 0.85]]
              : t === 'headshoulders' ? [[0, 0.85], [0.2, 0.35], [0.35, 0.72], [0.5, 0.05], [0.65, 0.72], [0.8, 0.35], [1, 0.85]]
              : t === 'abcd' ? [[0, 0.15], [0.33, 0.8], [0.66, 0.35], [1, 0.9]]
              : t === 'triangle_pat' ? [[0, 0.1], [1, 0.5], [0, 0.9]]
              : [[0, 0.9], [0.22, 0.5], [0.36, 0.7], [0.64, 0.12], [0.78, 0.35], [1, 0.05]];
            const pStr = seq.map(([fx, fy]) => `${(x + rw * fx).toFixed(1)},${(y + rh * fy).toFixed(1)}`).join(' ');
            markup += `<polyline points="${pStr}" fill="none" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            if (d.showStats !== false) markup += `<text x="${x + 4}" y="${y - 4}" fill="${d.textColor || color}" font-size="${d.textSize || 10}" font-weight="600">${esc(d.text || TOOL_NAMES[t])}</text>`;
          } else if (t === 'ray' || t === 'extended') {
            const dx = b.x - a.x, dy = b.y - a.y;
            const sx = t === 'extended' ? layout.left : a.x;
            const sy = t === 'extended' ? a.y + (Math.abs(dx) < 0.001 ? 0 : (dy / dx) * (sx - a.x)) : a.y;
            const ex = layout.plotRight;
            const ey = b.y + (Math.abs(dx) < 0.001 ? 0 : (dy / dx) * (ex - b.x));
            markup += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="${w}"${da}/>`;
          } else if (t === 'arrowmarker' || t === 'arrowshape') {
            markup += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${color}" stroke-width="${w}" marker-end="url(#tvArrowHead)"${da}/>`;
          } else {
            const dx = b.x - a.x, dy = b.y - a.y;
            const sx = d.extendLeft ? layout.left : a.x;
            const sy = d.extendLeft ? a.y + (Math.abs(dx) < 0.001 ? 0 : (dy / dx) * (sx - a.x)) : a.y;
            const ex = d.extendRight ? layout.plotRight : b.x;
            const ey = d.extendRight ? b.y + (Math.abs(dx) < 0.001 ? 0 : (dy / dx) * (ex - b.x)) : b.y;
            markup += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${borderStroke}" stroke-width="${w}"${da}/>`;
            if ((t === 'infoline' || t === 'trendangle') && d.showStats !== false) {
              const diff = d.points[1].price - d.points[0].price;
              const pct = d.points[0].price ? (diff / d.points[0].price) * 100 : 0;
              const ang = (Math.atan2(a.y - b.y, b.x - a.x) * 180 / Math.PI).toFixed(1);
              const lbl = t === 'trendangle' ? `${ang}°` : `${diff >= 0 ? '+' : ''}${this.fmtPrice(diff)} (${pct.toFixed(2)}%)`;
              markup += `<text x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2 - 6}" text-anchor="middle" fill="${color}" font-size="10" font-weight="600">${esc(lbl)}</text>`;
            } else if (d.text && d.showStats !== false) {
              markup += `<text x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2 - 6}" text-anchor="${d.textAlign === 'left' ? 'start' : d.textAlign === 'right' ? 'end' : 'middle'}" fill="${d.textColor || color}" font-size="${d.textSize || 11}" font-weight="600">${esc(d.text)}</text>`;
            }
          }
        }

        if (chosen && TOOL_META[t]?.mode !== 'free') {
          if (t === 'channel' || t === 'flattop' || t === 'disjoint' || t === 'fibchannel') {
            // TradingView signature 6-handle Parallel Channel: 4 rotatable corners + 2 square midpoint width handles!
            const ch = this.getChannelHandles(d, layout);
            for (const h of ch) {
              if (h.shape === 'square') {
                markup += `<rect x="${h.x - 5}" y="${h.y - 5}" width="10" height="10" rx="2" fill="#131722" stroke="#2962ff" stroke-width="2"/>`;
              } else {
                markup += `<circle cx="${h.x}" cy="${h.y}" r="8" fill="#2962ff" fill-opacity="0.16"/>`;
                markup += `<circle cx="${h.x}" cy="${h.y}" r="5.2" fill="#131722" stroke="#2962ff" stroke-width="2"/>`;
              }
            }
          } else if ((t === 'rectangle' || t === 'order_block' || t === 'fvg_zone' || t === 'session_box' || t === 'projection') && pts.length >= 2) {
            // Minimal TradingView-style 8-handle resize (shows directly on hover!)
            const rh = this.getRectHandles(d, layout);
            for (const h of rh) {
              if (h.shape === 'square') {
                markup += `<rect x="${h.x - 4}" y="${h.y - 4}" width="8" height="8" rx="1.5" fill="#131722" stroke="${color}" stroke-width="1.5"/>`;
              } else {
                markup += `<circle cx="${h.x}" cy="${h.y}" r="4.5" fill="#131722" stroke="${color}" stroke-width="1.6"/>`;
              }
            }
          } else {
            for (let hi = 0; hi < pts.length; hi++) {
              const pt = pts[hi];
              markup += `<circle cx="${pt.x}" cy="${pt.y}" r="8" fill="${color}" fill-opacity="0.18"/>`;
              markup += `<circle cx="${pt.x}" cy="${pt.y}" r="5.5" fill="#131722" stroke="#ffffff" stroke-width="1.6"/>`;
              markup += `<circle cx="${pt.x}" cy="${pt.y}" r="2.8" fill="${color}"/>`;
            }
          }
        }
      }
      markup += `</g>`;
      this.svg.innerHTML = markup;
    }

    /* ── Emitters ── */
    emitHover() {
      const idx = this.hoverIndex !== null ? this.hoverIndex : (this.data.length - 1);
      const bar = idx >= 0 ? this.data[idx] : null;
      const indValues = {};
      for (const k of Object.keys(INDICATORS_META)) {
        const s = this.indicatorSeries[k];
        if (!s || idx < 0) continue;
        if (k === 'bb20') indValues[k] = { upper: s.upper[idx], mid: s.mid[idx], lower: s.lower[idx] };
        else indValues[k] = s[idx];
      }
      this.onHoverChange({ bar, index: idx, isHover: this.hoverIndex !== null, indicators: indValues });
    }

    emitSelection() {
      const d = this.selectedId ? this.drawings.find(x => x.id === this.selectedId) : null;
      let anchor = null;
      if (d && this.layout) {
        const pts = d.points.map(p => this.drawingPoint(p, this.layout)).filter(Boolean);
        if (pts.length) {
          const avgX = pts.reduce((s, p) => s + p.x, 0) / pts.length;
          const minY = Math.min(...pts.map(p => p.y));
          anchor = { x: avgX, y: minY, plotW: this.layout.plotW, plotH: this.layout.plotH };
        }
      }
      this.onSelectionChange({ drawing: d ? copy(d) : null, anchor });
    }

    emitMeasure() {
      if (!this.measureDraft || !this.layout) { this.onMeasureChange(null); return; }
      const { start, end, endPx } = this.measureDraft;
      const diff = end.price - start.price;
      const pct = start.price ? (diff / start.price) * 100 : 0;
      const i0 = Math.round(this.indexForTime(start.time));
      const i1 = Math.round(this.indexForTime(end.time));
      this.onMeasureChange({ diff, pct, bars: Math.abs(i1 - i0), x: endPx.x, y: endPx.y });
    }

    getFirstVisibleIndex() {
      const len = this.data.length;
      if (!len) return 0;
      const end = len - this.offsetFromEnd;
      return Math.max(0, Math.round(end - this.visibleCount));
    }

    emitState() {
      this.onStateChange({
        drawings: copy(this.drawings),
        selectedId: this.selectedId,
        canUndo: this.undoStack.length > 0,
        canRedo: this.redoStack.length > 0,
        indicators: { ...this.indicators },
        indicatorConfig: copy(this.indicatorConfig),
        subPane: this.subPane,
        settings: { ...this.settings },
        tool: this.tool,
        firstVisibleIndex: this.getFirstVisibleIndex(),
        totalBars: this.data.length
      });
    }

    destroy() {
      cancelAnimationFrame(this.rafData);
      cancelAnimationFrame(this.rafCross);
      clearInterval(this.countdownTimer);
      this.resizeObserver.disconnect();
      window.removeEventListener('keydown', this.onKeyDown);
    }
  }

  R007K17Chart.PALETTE = PALETTE;
  R007K17Chart.DRAWING_CATALOG = DRAWING_CATALOG;
  R007K17Chart.TOOL_META = TOOL_META;
  R007K17Chart.TOOL_NAMES = TOOL_NAMES;
  R007K17Chart.INDICATORS_META = INDICATORS_META;
  window.R007K17Chart = R007K17Chart;
})();
