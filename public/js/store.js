import { INDICATOR_DEFAULTS } from './indicators.js';

const STORAGE_NAMESPACE = 'r007k17.terminal.v3';

const DEFAULT_STATE = Object.freeze({
  prefs: {
    symbol: 'EURUSD',
    timeframe: 'M15',
    chartType: 'candles',
    theme: 'dark',
    timezone: 'Asia/Dhaka',
    layout: '1',
    preferredProvider: 'mt5',
    autoFailover: true,
    livePolling: true,
    scaleMode: 'auto', // auto | log | pct
    rightTab: 'watchlist',
    rightDockOpen: true,
    watchlistTab: 'all',
    watchlistMode: 'list', // list | grid | orb
    activeIndicators: ['dema915', 'volume'],
    hiddenIndicators: [],
    magnet: false,
    lockDrawings: false,
    hideDrawings: false,
    favoriteTools: ['select', 'trend', 'horizontal', 'fib', 'longpos', 'order_block', 'fvg_zone', 'rectangle', 'text'],
    favoritesBarOpen: false,
    replaySpeed: 2,
  },
  historyLimit: 5000,
  favorites: ['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'BTCUSD', 'US100'],
  watchlistOrder: [],
  indicatorConfigs: structuredClone ? structuredClone(INDICATOR_DEFAULTS) : JSON.parse(JSON.stringify(INDICATOR_DEFAULTS)),
  drawings: {},
  alerts: [],
  templates: [],
});

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

class TerminalStore {
  constructor(namespace = STORAGE_NAMESPACE) {
    this.namespace = namespace;
    this.storage = getStorage();
  }

  _key(suffix) {
    return `${this.namespace}.${suffix}`;
  }

  _getJson(suffix, fallback) {
    return safeParse(this.storage?.getItem(this._key(suffix)), fallback);
  }

  _setJson(suffix, value) {
    this.storage?.setItem(this._key(suffix), JSON.stringify(value));
    return value;
  }

  getPrefs(overrides = {}) {
    const parsed = this._getJson('prefs', {});
    return {
      ...DEFAULT_STATE.prefs,
      ...overrides,
      ...parsed,
      activeIndicators: Array.isArray(parsed.activeIndicators)
        ? parsed.activeIndicators
        : [...DEFAULT_STATE.prefs.activeIndicators],
      hiddenIndicators: Array.isArray(parsed.hiddenIndicators)
        ? parsed.hiddenIndicators
        : [],
      favoriteTools: Array.isArray(parsed.favoriteTools)
        ? parsed.favoriteTools
        : [...DEFAULT_STATE.prefs.favoriteTools],
    };
  }

  savePrefs(partial) {
    return this._setJson('prefs', { ...this.getPrefs(), ...partial });
  }

  getHistoryLimit(defaultLimit = DEFAULT_STATE.historyLimit) {
    const raw = this.storage?.getItem(this._key('historyLimit'));
    const parsed = Number.parseInt(raw ?? '', 10);
    if (!Number.isFinite(parsed)) return defaultLimit;
    return Math.min(50000, Math.max(50, parsed));
  }

  setHistoryLimit(limit) {
    const clamped = Math.min(50000, Math.max(50, Number.parseInt(limit, 10) || DEFAULT_STATE.historyLimit));
    this.storage?.setItem(this._key('historyLimit'), String(clamped));
    return clamped;
  }

  getIndicatorConfigs() {
    const saved = this._getJson('indicatorConfigs', {});
    const merged = {};
    for (const [key, def] of Object.entries(INDICATOR_DEFAULTS)) {
      merged[key] = { ...def, ...(saved[key] || {}) };
    }
    return merged;
  }

  saveIndicatorConfig(id, partial) {
    const all = this.getIndicatorConfigs();
    all[id] = { ...(all[id] || {}), ...partial };
    this._setJson('indicatorConfigs', all);
    return all;
  }

  getFavorites() {
    const list = this._getJson('favorites', DEFAULT_STATE.favorites);
    return Array.isArray(list) ? list : [...DEFAULT_STATE.favorites];
  }

  saveFavorites(list) {
    return this._setJson('favorites', Array.isArray(list) ? list : []);
  }

  getWatchlistOrder() {
    const list = this._getJson('watchlistOrder', []);
    return Array.isArray(list) ? list : [];
  }

  saveWatchlistOrder(list) {
    return this._setJson('watchlistOrder', Array.isArray(list) ? list : []);
  }

  getDrawings(symbol) {
    const all = this._getJson('drawings', {});
    if (!symbol) return all;
    return Array.isArray(all[symbol]) ? all[symbol] : [];
  }

  saveDrawings(symbol, items) {
    const all = this._getJson('drawings', {});
    all[symbol] = Array.isArray(items) ? items : [];
    this._setJson('drawings', all);
    return all[symbol];
  }

  clearDrawings(symbol) {
    if (!symbol) {
      this.storage?.removeItem(this._key('drawings'));
      return [];
    }
    return this.saveDrawings(symbol, []);
  }

  countAllDrawings() {
    const all = this._getJson('drawings', {});
    return Object.values(all).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
  }

  getAlerts() {
    const list = this._getJson('alerts', []);
    return Array.isArray(list) ? list : [];
  }

  saveAlerts(alerts) {
    return this._setJson('alerts', Array.isArray(alerts) ? alerts : []);
  }

  getTemplates() {
    const list = this._getJson('templates', []);
    return Array.isArray(list) ? list : [];
  }

  saveTemplates(list) {
    return this._setJson('templates', Array.isArray(list) ? list : []);
  }

  reset() {
    if (!this.storage) return;
    for (const k of ['prefs', 'historyLimit', 'favorites', 'watchlistOrder', 'indicatorConfigs', 'drawings', 'alerts', 'templates']) {
      this.storage.removeItem(this._key(k));
    }
  }
}

export const store = new TerminalStore();
export { DEFAULT_STATE };
