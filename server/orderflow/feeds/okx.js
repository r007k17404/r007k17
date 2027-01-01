import { OrderBookEngine } from '../orderBook.js';

export const OKX_FEED_DEFS = Object.freeze({
  okx_swap_btc: {
    sourceId: 'okx_swap_btc',
    label: 'BTC OKX SWAP Direct',
    isProxy: false,
    mode: 'okx',
    instId: 'BTC-USDT-SWAP',
    channel: 'books',
    wsUrl: 'wss://ws.okx.com:8443/ws/v5/public',
    bucketSize: 10,
    maxLevels: 1000,
  },
  okx_spot_btc: {
    sourceId: 'okx_spot_btc',
    label: 'BTC OKX Spot Direct',
    isProxy: false,
    mode: 'okx',
    instId: 'BTC-USDT',
    channel: 'books',
    wsUrl: 'wss://ws.okx.com:8443/ws/v5/public',
    bucketSize: 10,
    maxLevels: 1000,
  },
});

export class OkxDepthFeed {
  constructor(def, { staleMs = 5000, onLog = () => {} } = {}) {
    this.def = def;
    this.onLog = onLog;
    this.book = new OrderBookEngine({
      sourceId: def.sourceId,
      label: def.label,
      isProxy: def.isProxy,
      mode: 'okx',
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
      args: [{ channel: this.def.channel, instId: this.def.instId }],
    }));
  }

  _connect() {
    if (!this.running) return;
    this.book.reset('SYNCING');
    const ws = new WebSocket(this.def.wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.backoffMs = 1000;
      this.onLog(`[${this.def.sourceId}] WS connected, subscribing ${this.def.channel}:${this.def.instId}`);
      this._subscribe(ws);
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          try { this.ws.send('ping'); } catch { /* ignore */ }
        }
      }, 25_000);
    };

    ws.onmessage = (ev) => {
      const raw = typeof ev.data === 'string' ? ev.data : String(ev.data);
      if (raw === 'pong') return;
      try {
        const msg = JSON.parse(raw);
        if (!msg || !msg.action || !Array.isArray(msg.data) || !msg.data[0]) return;
        const row = msg.data[0];
        const now = Date.now();
        const seqId = Number(row.seqId || 0);
        const prevSeqId = row.prevSeqId !== undefined ? Number(row.prevSeqId) : null;
        if (msg.action === 'snapshot') {
          this.book.applySnapshot({
            lastUpdateId: seqId,
            E: Number(row.ts || now),
            bids: row.bids,
            asks: row.asks,
          }, now);
          this.book.hasBridgedFirst = true;
          this.onLog(`[${this.def.sourceId}] snapshot synced (seqId=${seqId}, bids=${row.bids?.length || 0}, asks=${row.asks?.length || 0})`);
        } else if (msg.action === 'update') {
          const res = this.book.applyDelta({
            U: seqId,
            u: seqId,
            pu: prevSeqId,
            E: Number(row.ts || now),
            b: row.bids,
            a: row.asks,
          }, now);
          if (res.needsResync) {
            this.onLog(`[${this.def.sourceId}] ${this.book.lastError} -> resubscribing`);
            this.book.reset('SYNCING');
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ op: 'unsubscribe', args: [{ channel: this.def.channel, instId: this.def.instId }] }));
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
