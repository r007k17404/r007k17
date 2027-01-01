import { OrderBookEngine } from '../orderBook.js';

export const BINANCE_FEED_DEFS = Object.freeze({
  binance_spot_btc: {
    sourceId: 'binance_spot_btc',
    label: 'BTC Binance Spot',
    isProxy: false,
    mode: 'binance_spot',
    symbol: 'BTCUSDT',
    restUrl: 'https://api.binance.com/api/v3/depth?symbol=BTCUSDT&limit=5000',
    wsUrl: 'wss://stream.binance.com:9443/ws/btcusdt@depth@100ms',
    bucketSize: 10,
    maxLevels: 5000,
  },
  binance_futures_btc: {
    sourceId: 'binance_futures_btc',
    label: 'BTC Binance Futures',
    isProxy: false,
    mode: 'binance_futures',
    symbol: 'BTCUSDT',
    restUrl: 'https://fapi.binance.com/fapi/v1/depth?symbol=BTCUSDT&limit=1000',
    wsUrl: 'wss://fstream.binance.com/ws/btcusdt@depth@100ms',
    bucketSize: 10,
    maxLevels: 1000,
  },
  binance_spot_paxg: {
    sourceId: 'binance_spot_paxg',
    label: 'XAUUSD PROXY (PAXGUSDT)',
    isProxy: true,
    mode: 'binance_spot',
    symbol: 'PAXGUSDT',
    restUrl: 'https://api.binance.com/api/v3/depth?symbol=PAXGUSDT&limit=1000',
    wsUrl: 'wss://stream.binance.com:9443/ws/paxgusdt@depth@100ms',
    bucketSize: 1,
    maxLevels: 1000,
  },
});

export class BinanceDepthFeed {
  constructor(def, { staleMs = 5000, onLog = () => {} } = {}) {
    this.def = def;
    this.onLog = onLog;
    this.book = new OrderBookEngine({
      sourceId: def.sourceId,
      label: def.label,
      isProxy: def.isProxy,
      mode: def.mode,
      staleMs,
      maxLevels: def.maxLevels,
    });
    this.ws = null;
    this.running = false;
    this.resyncing = false;
    this.backoffMs = 1000;
    this.reconnectTimer = null;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._connect();
  }

  stop() {
    this.running = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try { this.ws.close(); } catch { /* ignore */ }
      this.ws = null;
    }
    this.book.reset('DISCONNECTED');
  }

  _scheduleReconnect() {
    if (!this.running || this.reconnectTimer) return;
    const delay = Math.min(30_000, this.backoffMs + Math.floor(Math.random() * 400));
    this.backoffMs = Math.min(30_000, this.backoffMs * 2);
    this.onLog(`[${this.def.sourceId}] reconnecting in ${delay}ms`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._connect();
    }, delay);
  }

  async _fetchAndApplySnapshot() {
    if (this.resyncing || !this.running) return;
    this.resyncing = true;
    try {
      const res = await fetch(this.def.restUrl, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`REST HTTP ${res.status}`);
      const snap = await res.json();
      const result = this.book.applySnapshot(snap, Date.now());
      if (result.ok) {
        this.backoffMs = 1000;
        this.onLog(`[${this.def.sourceId}] snapshot synced (lastUpdateId=${this.book.lastUpdateId})`);
      } else if (result.needsResync) {
        this.onLog(`[${this.def.sourceId}] snapshot replay gap, retrying`);
        this.book.reset('SYNCING');
        setTimeout(() => this._fetchAndApplySnapshot(), 500);
      }
    } catch (err) {
      this.book.lastError = err?.message || 'Snapshot error';
      this.book.state = 'DESYNCED';
      this.onLog(`[${this.def.sourceId}] snapshot error: ${this.book.lastError}`);
      this._scheduleReconnect();
    } finally {
      this.resyncing = false;
    }
  }

  _connect() {
    if (!this.running) return;
    this.book.reset('SYNCING');
    const ws = new WebSocket(this.def.wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.onLog(`[${this.def.sourceId}] WS connected, fetching REST snapshot`);
      this._fetchAndApplySnapshot();
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
        const res = this.book.applyDelta(msg, Date.now());
        if (res.needsResync) {
          this.onLog(`[${this.def.sourceId}] ${this.book.lastError} -> resyncing`);
          this.book.reset('SYNCING');
          this._fetchAndApplySnapshot();
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      this.book.lastError = 'WebSocket error';
      this.book.state = 'DISCONNECTED';
    };

    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
        this.book.state = 'DISCONNECTED';
        this.book.synced = false;
        this._scheduleReconnect();
      }
    };
  }
}
