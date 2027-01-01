import { OrderBookEngine } from '../orderBook.js';

export const BYBIT_FEED_DEFS = Object.freeze({
  bybit_linear_btc: {
    sourceId: 'bybit_linear_btc',
    label: 'BTC Bybit Linear Direct',
    isProxy: false,
    mode: 'bybit',
    symbol: 'BTCUSDT',
    depth: 500,
    wsUrl: 'wss://stream.bybit.com/v5/public/linear',
    bucketSize: 10,
    maxLevels: 1000,
  },
});

export class BybitDepthFeed {
  constructor(def, { staleMs = 5000, onLog = () => {} } = {}) {
    this.def = def;
    this.onLog = onLog;
    this.book = new OrderBookEngine({
      sourceId: def.sourceId,
      label: def.label,
      isProxy: def.isProxy,
      mode: 'bybit',
      staleMs,
      maxLevels: def.maxLevels || 1000,
    });
    this.ws = null;
    this.running = false;
    this.backoffMs = 1000;
    this.reconnectTimer = null;
    this.pingTimer = null;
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
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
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

  _subscribe(ws) {
    ws.send(JSON.stringify({
      op: 'subscribe',
      args: [`orderbook.${this.def.depth}.${this.def.symbol}`],
    }));
  }

  _connect() {
    if (!this.running) return;
    this.book.reset('SYNCING');
    const ws = new WebSocket(this.def.wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.backoffMs = 1000;
      this.onLog(`[${this.def.sourceId}] WS connected, subscribing orderbook.${this.def.depth}.${this.def.symbol}`);
      this._subscribe(ws);
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          try { this.ws.send(JSON.stringify({ op: 'ping' })); } catch { /* ignore */ }
        }
      }, 20_000);
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
        if (!msg || !msg.topic || !msg.data) return;
        const { data, type, ts } = msg;
        const now = Date.now();
        if (type === 'snapshot') {
          this.book.applySnapshot({
            lastUpdateId: Number(data.u || 0),
            E: Number(ts || now),
            bids: data.b,
            asks: data.a,
          }, now);
          this.book.hasBridgedFirst = true;
          this.onLog(`[${this.def.sourceId}] snapshot synced (u=${data.u}, bids=${data.b?.length || 0}, asks=${data.a?.length || 0})`);
        } else if (type === 'delta') {
          const res = this.book.applyDelta({
            U: Number(data.u || 0),
            u: Number(data.u || 0),
            E: Number(ts || now),
            b: data.b,
            a: data.a,
          }, now);
          if (res.needsResync) {
            this.onLog(`[${this.def.sourceId}] ${this.book.lastError} -> resubscribing`);
            this.book.reset('SYNCING');
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ op: 'unsubscribe', args: [`orderbook.${this.def.depth}.${this.def.symbol}`] }));
              this._subscribe(ws);
            }
          }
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
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (this.ws === ws) {
        this.ws = null;
        this.book.state = 'DISCONNECTED';
        this.book.synced = false;
        this._scheduleReconnect();
      }
    };
  }
}
