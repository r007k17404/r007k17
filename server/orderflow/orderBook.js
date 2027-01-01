/**
 * Source-isolated Level 2 Order Book engine with:
 * - Sequence validation (Binance Spot U/u & Futures pu/u)
 * - Snapshot recovery trigger on gap
 * - Duplicate / out-of-order detection
 * - Dual timestamps (exchangeTsMs + receivedTsMs)
 * - Stale-data detection
 *
 * Strictly zero fabrication and zero cross-exchange merging.
 */

export class OrderBookEngine {
  constructor({
    sourceId,
    label,
    isProxy = false,
    mode = 'binance_spot', // 'binance_spot' | 'binance_futures' | 'bybit' | 'okx' | 'generic'
    staleMs = 5000,
    maxLevels = 5000,
  }) {
    if (!sourceId) throw new Error('sourceId is required');
    this.sourceId = sourceId;
    this.label = label || sourceId;
    this.isProxy = Boolean(isProxy);
    this.mode = mode;
    this.staleMs = staleMs;
    this.maxLevels = maxLevels;

    this.bids = new Map();
    this.asks = new Map();
    this.buffer = [];

    this.state = 'DISCONNECTED'; // DISCONNECTED | SYNCING | LIVE | DESYNCED | STALE
    this.lastUpdateId = 0;
    this.synced = false;
    this.hasBridgedFirst = false;
    this.exchangeTsMs = 0;
    this.receivedTsMs = 0;

    // Telemetry counters
    this.updatesApplied = 0;
    this.duplicatesDropped = 0;
    this.gapsDetected = 0;
    this.resyncCount = 0;
    this.lastError = null;
  }

  reset(nextState = 'SYNCING') {
    this.bids.clear();
    this.asks.clear();
    this.buffer = [];
    this.lastUpdateId = 0;
    this.synced = false;
    this.hasBridgedFirst = false;
    this.state = nextState;
  }

  _applySide(map, entries) {
    if (!Array.isArray(entries)) return;
    for (const row of entries) {
      const price = Number(row[0]);
      const qty = Number(row[1]);
      if (!Number.isFinite(price) || !Number.isFinite(qty)) continue;
      if (qty <= 0) map.delete(price);
      else map.set(price, qty);
    }
  }

  _trimSides() {
    if (this.bids.size > this.maxLevels * 1.25) {
      const sorted = [...this.bids.keys()].sort((a, b) => b - a).slice(0, this.maxLevels);
      const keep = new Set(sorted);
      for (const k of this.bids.keys()) if (!keep.has(k)) this.bids.delete(k);
    }
    if (this.asks.size > this.maxLevels * 1.25) {
      const sorted = [...this.asks.keys()].sort((a, b) => a - b).slice(0, this.maxLevels);
      const keep = new Set(sorted);
      for (const k of this.asks.keys()) if (!keep.has(k)) this.asks.delete(k);
    }
  }

  /**
   * Applies a REST snapshot and replays any buffered WS delta events cleanly.
   * Returns { ok, needsResync }.
   */
  applySnapshot(snapshot, receivedTsMs = Date.now()) {
    const snapId = Number(snapshot?.lastUpdateId || 0);
    if (!Number.isFinite(snapId) || snapId <= 0) {
      this.state = 'DESYNCED';
      this.lastError = 'Invalid snapshot lastUpdateId';
      return { ok: false, needsResync: true };
    }

    this.bids.clear();
    this.asks.clear();
    this._applySide(this.bids, snapshot.bids);
    this._applySide(this.asks, snapshot.asks);
    this.lastUpdateId = snapId;
    this.synced = true;
    this.hasBridgedFirst = false;
    this.receivedTsMs = receivedTsMs;
    this.exchangeTsMs = Number(snapshot.E || snapshot.T || receivedTsMs);
    this.state = 'LIVE';
    this.lastError = null;
    this.resyncCount += 1;

    const pending = this.buffer;
    this.buffer = [];
    for (const ev of pending) {
      const res = this.applyDelta(ev, receivedTsMs);
      if (res.needsResync) return { ok: false, needsResync: true };
    }
    this._trimSides();
    return { ok: true, needsResync: false };
  }

  /**
   * Applies a single incremental WS delta event with strict sequence validation.
   * Returns { applied, duplicate, needsResync }.
   */
  applyDelta(event, receivedTsMs = Date.now()) {
    if (!this.synced) {
      this.buffer.push(event);
      if (this.buffer.length > 5000) this.buffer.shift();
      return { applied: false, duplicate: false, needsResync: false };
    }

    const U = Number(event.U ?? event.u ?? 0);
    const u = Number(event.u ?? 0);
    const pu = event.pu !== undefined ? Number(event.pu) : null;

    // Duplicate / outdated event
    if (u <= this.lastUpdateId) {
      this.duplicatesDropped += 1;
      return { applied: false, duplicate: true, needsResync: false };
    }

    if (this.mode === 'binance_spot') {
      if (!this.hasBridgedFirst) {
        if (!(U <= this.lastUpdateId + 1 && u >= this.lastUpdateId + 1)) {
          this.gapsDetected += 1;
          this.state = 'DESYNCED';
          this.synced = false;
          this.lastError = `Spot bridge gap: U=${U} u=${u} last=${this.lastUpdateId}`;
          return { applied: false, duplicate: false, needsResync: true };
        }
        this.hasBridgedFirst = true;
      } else if (U !== this.lastUpdateId + 1) {
        this.gapsDetected += 1;
        this.state = 'DESYNCED';
        this.synced = false;
        this.lastError = `Spot seq gap: expected U=${this.lastUpdateId + 1}, got ${U}`;
        return { applied: false, duplicate: false, needsResync: true };
      }
    } else if (this.mode === 'binance_futures') {
      if (!this.hasBridgedFirst) {
        if (!(U <= this.lastUpdateId && u >= this.lastUpdateId)) {
          this.gapsDetected += 1;
          this.state = 'DESYNCED';
          this.synced = false;
          this.lastError = `Futures bridge gap: U=${U} u=${u} last=${this.lastUpdateId}`;
          return { applied: false, duplicate: false, needsResync: true };
        }
        this.hasBridgedFirst = true;
      } else if (pu !== null && pu !== this.lastUpdateId) {
        this.gapsDetected += 1;
        this.state = 'DESYNCED';
        this.synced = false;
        this.lastError = `Futures seq gap: expected pu=${this.lastUpdateId}, got ${pu}`;
        return { applied: false, duplicate: false, needsResync: true };
      }
    } else if (this.mode === 'bybit') {
      // Bybit v5 sends u (update ID); u === 1 means server reset -> resync.
      if (u === 1) {
        this.gapsDetected += 1;
        this.state = 'DESYNCED';
        this.synced = false;
        this.lastError = 'Bybit sequence reset (u=1)';
        return { applied: false, duplicate: false, needsResync: true };
      }
      if (u !== this.lastUpdateId + 1 && this.hasBridgedFirst) {
        this.gapsDetected += 1;
        this.state = 'DESYNCED';
        this.synced = false;
        this.lastError = `Bybit seq gap: expected u=${this.lastUpdateId + 1}, got ${u}`;
        return { applied: false, duplicate: false, needsResync: true };
      }
      this.hasBridgedFirst = true;
    } else if (this.mode === 'okx') {
      // OKX v5 books sends prevSeqId and seqId.
      if (pu !== null && pu !== -1 && pu !== this.lastUpdateId) {
        this.gapsDetected += 1;
        this.state = 'DESYNCED';
        this.synced = false;
        this.lastError = `OKX seq gap: expected prevSeqId=${this.lastUpdateId}, got ${pu}`;
        return { applied: false, duplicate: false, needsResync: true };
      }
      this.hasBridgedFirst = true;
    }

    this._applySide(this.bids, event.b);
    this._applySide(this.asks, event.a);
    this.lastUpdateId = u;
    this.exchangeTsMs = Number(event.E || event.T || receivedTsMs);
    this.receivedTsMs = receivedTsMs;
    this.updatesApplied += 1;
    this.state = 'LIVE';
    this.lastError = null;
    if (this.updatesApplied % 100 === 0) this._trimSides();
    return { applied: true, duplicate: false, needsResync: false };
  }

  checkStale(nowMs = Date.now()) {
    if (!this.synced || !this.receivedTsMs) return false;
    const isStale = nowMs - this.receivedTsMs > this.staleMs;
    if (isStale && this.state === 'LIVE') {
      this.state = 'STALE';
    }
    return isStale;
  }

  getTopOfBook() {
    let bestBid = -Infinity;
    let bestAsk = Infinity;
    for (const p of this.bids.keys()) if (p > bestBid) bestBid = p;
    for (const p of this.asks.keys()) if (p < bestAsk) bestAsk = p;
    if (!Number.isFinite(bestBid) || !Number.isFinite(bestAsk)) return null;
    return { bid: bestBid, ask: bestAsk, mid: (bestBid + bestAsk) / 2, spread: bestAsk - bestBid };
  }

  /**
   * Produces a compact bucketed snapshot around mid-price for heatmap storage/replay.
   */
  toCompactSnapshot({ bucketSize = 10, bandPct = 0.02 } = {}) {
    if (!this.synced || this.state === 'DESYNCED') return null;
    const top = this.getTopOfBook();
    if (!top) return null;

    const lo = top.mid * (1 - bandPct);
    const hi = top.mid * (1 + bandPct);
    const bidsMap = new Map();
    const asksMap = new Map();

    for (const [p, q] of this.bids) {
      if (p < lo || p > hi) continue;
      const b = Math.floor(p / bucketSize) * bucketSize;
      bidsMap.set(b, (bidsMap.get(b) || 0) + q);
    }
    for (const [p, q] of this.asks) {
      if (p < lo || p > hi) continue;
      const b = Math.floor(p / bucketSize) * bucketSize;
      asksMap.set(b, (asksMap.get(b) || 0) + q);
    }

    return {
      sourceId: this.sourceId,
      isProxy: this.isProxy,
      exchangeTsMs: this.exchangeTsMs,
      receivedTsMs: this.receivedTsMs,
      lastUpdateId: this.lastUpdateId,
      bid: top.bid,
      ask: top.ask,
      mid: top.mid,
      bucketSize,
      bids: [...bidsMap.entries()].map(([p, q]) => [p, Number(q.toFixed(4))]),
      asks: [...asksMap.entries()].map(([p, q]) => [p, Number(q.toFixed(4))]),
    };
  }

  getStatus(nowMs = Date.now()) {
    this.checkStale(nowMs);
    const top = this.getTopOfBook();
    return {
      sourceId: this.sourceId,
      label: this.label,
      isProxy: this.isProxy,
      state: this.state,
      synced: this.synced,
      lastUpdateId: this.lastUpdateId,
      bidLevels: this.bids.size,
      askLevels: this.asks.size,
      topOfBook: top,
      exchangeTsMs: this.exchangeTsMs || null,
      receivedTsMs: this.receivedTsMs || null,
      ageMs: this.receivedTsMs ? Math.max(0, nowMs - this.receivedTsMs) : null,
      updatesApplied: this.updatesApplied,
      duplicatesDropped: this.duplicatesDropped,
      gapsDetected: this.gapsDetected,
      resyncCount: this.resyncCount,
      lastError: this.lastError,
    };
  }
}
