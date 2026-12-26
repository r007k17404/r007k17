const STORAGE_NAMESPACE = 'r007k17.terminal.v2';

const DEFAULT_STATE = Object.freeze({
  prefs: {
    symbol: 'EURUSD',
    timeframe: 'M15',
    chartType: 'candles',
    theme: 'dark',
    preferredProvider: 'mt5',
    autoFailover: true,
    livePolling: true,
    logScale: false,
    rightTab: 'watchlist',
    rightDockOpen: true,
    activeIndicators: ['ema21', 'volume'],
  },
  historyLimit: 300,
  drawings: {},
  alerts: [],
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

  getPrefs(overrides = {}) {
    const raw = this.storage?.getItem(this._key('prefs'));
    const parsed = safeParse(raw, {});
    return {
      ...DEFAULT_STATE.prefs,
      ...overrides,
      ...parsed,
      activeIndicators: Array.isArray(parsed.activeIndicators)
        ? parsed.activeIndicators
        : [...DEFAULT_STATE.prefs.activeIndicators],
    };
  }

  savePrefs(partial) {
    const next = { ...this.getPrefs(), ...partial };
    this.storage?.setItem(this._key('prefs'), JSON.stringify(next));
    return next;
  }

  getHistoryLimit(defaultLimit = DEFAULT_STATE.historyLimit) {
    const raw = this.storage?.getItem(this._key('historyLimit'));
    const parsed = Number.parseInt(raw ?? '', 10);
    if (!Number.isFinite(parsed)) return defaultLimit;
    return Math.min(5000, Math.max(50, parsed));
  }

  setHistoryLimit(limit) {
    const clamped = Math.min(5000, Math.max(50, Number.parseInt(limit, 10) || DEFAULT_STATE.historyLimit));
    this.storage?.setItem(this._key('historyLimit'), String(clamped));
    return clamped;
  }

  getDrawings(symbol) {
    const raw = this.storage?.getItem(this._key('drawings'));
    const all = safeParse(raw, {});
    if (!symbol) return all;
    return Array.isArray(all[symbol]) ? all[symbol] : [];
  }

  saveDrawings(symbol, items) {
    const all = this.getDrawings();
    all[symbol] = Array.isArray(items) ? items : [];
    this.storage?.setItem(this._key('drawings'), JSON.stringify(all));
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
    const all = this.getDrawings();
    return Object.values(all).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
  }

  getAlerts() {
    const raw = this.storage?.getItem(this._key('alerts'));
    const list = safeParse(raw, []);
    return Array.isArray(list) ? list : [];
  }

  saveAlerts(alerts) {
    const safeList = Array.isArray(alerts) ? alerts : [];
    this.storage?.setItem(this._key('alerts'), JSON.stringify(safeList));
    return safeList;
  }

  reset() {
    if (!this.storage) return;
    this.storage.removeItem(this._key('prefs'));
    this.storage.removeItem(this._key('historyLimit'));
    this.storage.removeItem(this._key('drawings'));
    this.storage.removeItem(this._key('alerts'));
  }
}

export const store = new TerminalStore();
export { DEFAULT_STATE };
