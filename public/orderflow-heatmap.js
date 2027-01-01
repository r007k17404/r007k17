/**
 * R007K17 ATAS-Style Order Flow Liquidity Heatmap (Option A — $0 Pure Real Data)
 *
 * Strict Integrity Rules:
 * - ZERO fabricated liquidity. Never simulates L2 from OHLC candles or volume.
 * - Explicitly distinguishes DIRECT venue L2 from PROXY instruments.
 * - Verified live sources:
 *     - BTC: Binance Futures USD-M (1,000 levels) & Binance Spot (5,000 levels)
 *     - XAUUSD: PROXY ONLY via Binance PAXGUSDT (tokenized physical gold)
 * - Unsupported at $0 (JP225, Nasdaq, US30, USOil, GBPUSD): shows honest notice.
 */
(() => {
  'use strict';

  const MAX_SNAPSHOTS = 900; // ~7.5 min at 500ms sampling
  const SAMPLE_INTERVAL_MS = 500;

  const FEED_CONFIG = {
    btc_fut: {
      id: 'btc_fut',
      label: 'BTC Futures (1,000)',
      badge: 'DIRECT: Binance USD-M',
      isProxy: false,
      symbol: 'BTCUSDT',
      restUrl: 'https://fapi.binance.com/fapi/v1/depth?symbol=BTCUSDT&limit=1000',
      wsUrl: 'wss://fstream.binance.com/ws/btcusdt@depth@100ms',
      defaultBucket: 10,
      digits: 2,
      note: 'Direct Binance USD-M perpetual L2 order book (proxy vs Exness BTCUSDm CFD).',
    },
    btc_spot: {
      id: 'btc_spot',
      label: 'BTC Spot (5,000)',
      badge: 'DIRECT: Binance Spot',
      isProxy: false,
      symbol: 'BTCUSDT',
      restUrl: 'https://api.binance.com/api/v3/depth?symbol=BTCUSDT&limit=1000',
      wsUrl: 'wss://stream.binance.com:9443/ws/btcusdt@depth@100ms',
      defaultBucket: 10,
      digits: 2,
      note: 'Direct Binance Spot L2 order book (1,000-level fast snapshot + live 100ms diffs).',
    },
    paxg_spot: {
      id: 'paxg_spot',
      label: 'Gold PROXY (PAXGUSDT)',
      badge: 'PROXY: PAXGUSDT (Binance)',
      isProxy: true,
      symbol: 'PAXGUSDT',
      restUrl: 'https://api.binance.com/api/v3/depth?symbol=PAXGUSDT&limit=1000',
      wsUrl: 'wss://stream.binance.com:9443/ws/paxgusdt@depth@100ms',
      defaultBucket: 1,
      digits: 2,
      note: 'PROXY ONLY: Tokenized physical gold (PAXGUSDT). Basis spread differs from spot XAUUSD.',
    },
  };

  // ATAS-inspired matte obsidian -> blue -> cyan -> amber -> glowing yellow-white ramp
  function heatColor(ratio) {
    const t = Math.max(0, Math.min(1, ratio));
    if (t < 0.08) return 'rgba(10, 14, 24, 0.25)';
    if (t < 0.28) {
      const k = (t - 0.08) / 0.2;
      return `rgba(${Math.round(16 + 20 * k)}, ${Math.round(35 + 75 * k)}, ${Math.round(90 + 130 * k)}, ${0.42 + 0.35 * k})`;
    }
    if (t < 0.55) {
      const k = (t - 0.28) / 0.27;
      return `rgba(${Math.round(36 + 20 * k)}, ${Math.round(110 + 115 * k)}, ${Math.round(220 - 20 * k)}, ${0.78 + 0.14 * k})`;
    }
    if (t < 0.8) {
      const k = (t - 0.55) / 0.25;
      return `rgba(${Math.round(56 + 195 * k)}, ${Math.round(225 - 40 * k)}, ${Math.round(200 - 170 * k)}, 0.92)`;
    }
    const k = (t - 0.8) / 0.2;
    return `rgba(${Math.round(251 + 4 * k)}, ${Math.round(185 + 70 * k)}, ${Math.round(30 + 205 * k)}, 0.98)`;
  }

  function injectStyles() {
    if (document.getElementById('r007-of-styles')) return;
    const style = document.createElement('style');
    style.id = 'r007-of-styles';
    style.textContent = `
      #r007OfToggleBtn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 26px;
        padding: 0 9px;
        border-radius: 6px;
        border: 1px solid rgba(255,255,255,0.12);
        background: rgba(255,255,255,0.04);
        color: #d1d4dc;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      #r007OfToggleBtn:hover { background: rgba(255,255,255,0.1); color: #fff; }
      #r007OfToggleBtn.active {
        background: rgba(41,98,255,0.24);
        border-color: rgba(77,148,255,0.65);
        color: #fff;
      }
      #r007OfPanel {
        position: fixed;
        inset: 48px 16px 28px 56px;
        z-index: 950;
        display: none;
        flex-direction: column;
        background: #0b0e14;
        border: 1px solid rgba(255,255,255,0.14);
        border-radius: 10px;
        box-shadow: 0 24px 64px rgba(0,0,0,0.75);
        overflow: hidden;
        color: #e2e8f0;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #r007OfPanel.open { display: flex; }
      .of-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 12px;
        background: #131722;
        border-bottom: 1px solid rgba(255,255,255,0.08);
      }
      .of-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .of-title { font-size: 12px; font-weight: 700; color: #f8fafc; letter-spacing: 0.02em; }
      .of-badge {
        padding: 2px 7px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 700;
        font-family: ui-monospace, monospace;
      }
      .of-badge.direct { background: rgba(16,185,129,0.18); color: #6ee7b7; border: 1px solid rgba(16,185,129,0.4); }
      .of-badge.proxy { background: rgba(245,158,11,0.18); color: #fcd34d; border: 1px solid rgba(245,158,11,0.45); }
      .of-badge.unavail { background: rgba(239,68,68,0.16); color: #fca5a5; border: 1px solid rgba(239,68,68,0.4); }
      .of-ctrl, .of-select {
        height: 25px;
        padding: 0 7px;
        border-radius: 5px;
        border: 1px solid rgba(255,255,255,0.12);
        background: #1e222d;
        color: #e2e8f0;
        font-size: 11px;
      }
      .of-ctrl { cursor: pointer; }
      .of-ctrl:hover { background: #2a2e39; color: #fff; }
      .of-ctrl.active { background: rgba(41,98,255,0.28); border-color: rgba(77,148,255,0.65); color: #fff; }
      .of-lbl { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; color: #94a3b8; }
      .of-body { position: relative; flex: 1; min-height: 0; display: flex; }
      #r007OfCanvas { display: block; width: 100%; height: 100%; }
      .of-notice {
        position: absolute;
        inset: 0;
        display: none;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        text-align: center;
        padding: 24px;
        background: rgba(11,14,20,0.92);
      }
      .of-notice.show { display: flex; }
      .of-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 6px 12px;
        background: #131722;
        border-top: 1px solid rgba(255,255,255,0.08);
        font-size: 10px;
        font-family: ui-monospace, monospace;
        color: #94a3b8;
      }
      .of-scrub { flex: 1; accent-color: #2962ff; }
    `;
    document.head.appendChild(style);
  }

  class OrderFlowHeatmap {
    constructor() {
      this.open = false;
      this.feedId = 'btc_fut';
      this.ws = null;
      this.bids = new Map();
      this.asks = new Map();
      this.lastUpdateId = 0;
      this.snapshots = [];
      this.replayIndex = -1; // -1 = live
      this.wallMult = 2.0;
      this.bucket = FEED_CONFIG.btc_fut.defaultBucket;
      this.sampleTimer = null;
      this.status = 'DISCONNECTED';
      this.error = null;
      this.panel = null;
      this.canvas = null;
      this.ctx = null;
      this._ro = null;
      this._buildUI();
    }

    _detectFeedForActiveSymbol() {
      const text = (
        document.getElementById('symLabel')?.textContent ||
        document.getElementById('activeSymbol')?.textContent ||
        ''
      ).toUpperCase();
      if (text.includes('BTC')) return 'btc_fut';
      if (text.includes('XAU') || text.includes('GOLD')) return 'paxg_spot';
      return 'unavailable';
    }

    _buildUI() {
      injectStyles();

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'r007OfToggleBtn';
      btn.title = 'ATAS-Style Level 2 Order Flow Liquidity Heatmap (Free Real Data)';
      btn.innerHTML = '<span>Heatmap</span>';
      btn.addEventListener('click', () => this.toggle());

      const anchor =
        document.querySelector('.tv-topbar-left') ||
        document.querySelector('.tv-topbar-right') ||
        document.querySelector('header');
      if (anchor) {
        anchor.appendChild(btn);
      } else {
        btn.style.position = 'fixed';
        btn.style.top = '8px';
        btn.style.right = '140px';
        btn.style.zIndex = '960';
        document.body.appendChild(btn);
      }
      this.toggleBtn = btn;

      const panel = document.createElement('section');
      panel.id = 'r007OfPanel';
      panel.setAttribute('aria-label', 'Order Flow Liquidity Heatmap');
      panel.innerHTML = `
        <div class="of-head">
          <div class="of-group">
            <span class="of-title">Order Flow Heatmap</span>
            <span class="of-badge direct" id="ofBadge">DIRECT: Binance USD-M</span>
            <select class="of-select" id="ofFeedSel" aria-label="Select L2 Feed">
              <option value="btc_fut">BTC Futures · Binance (1,000)</option>
              <option value="btc_spot">BTC Spot · Binance (1,000)</option>
              <option value="paxg_spot">XAUUSD PROXY · PAXGUSDT (1,000)</option>
            </select>
            <label class="of-lbl">Bucket
              <input type="number" class="of-select" id="ofBucket" style="width:58px" min="0.1" step="0.5" value="10">
            </label>
            <label class="of-lbl">Wall×
              <input type="range" id="ofWall" min="1.2" max="5" step="0.2" value="2.0" style="width:68px">
            </label>
          </div>
          <div class="of-group">
            <button type="button" class="of-ctrl" id="ofLiveBtn">● Live</button>
            <button type="button" class="of-ctrl" id="ofClearBtn">Clear</button>
            <button type="button" class="of-ctrl" id="ofCloseBtn">✕ Close</button>
          </div>
        </div>
        <div class="of-body">
          <canvas id="r007OfCanvas"></canvas>
          <div class="of-notice" id="ofNotice">
            <span class="of-badge unavail">L2 ORDER BOOK UNAVAILABLE ($0)</span>
            <div style="max-width:460px;font-size:12px;color:#94a3b8;line-height:1.5">
              Exness MT5 returned <code>depth_levels=0</code> for JP225, Nasdaq, US30, USOil, and GBPUSD, and CME/JPX live Level 2 requires paid commercial licensing.
              We never fabricate liquidity from OHLC candles. Switch above to <strong>BTC</strong> (Direct) or <strong>PAXGUSDT</strong> (Gold Proxy).
            </div>
            <div class="of-group">
              <button type="button" class="of-ctrl active" id="ofJumpBtc">Open BTC Direct L2</button>
              <button type="button" class="of-ctrl" id="ofJumpPaxg">Open Gold PROXY (PAXGUSDT)</button>
            </div>
          </div>
        </div>
        <div class="of-foot">
          <span id="ofStatusTxt">Status: DISCONNECTED</span>
          <input type="range" class="of-scrub" id="ofScrub" min="0" max="0" value="0" title="Scrub recorded L2 snapshots">
          <span id="ofMetaTxt">0 snapshots · DOM: 0 bids / 0 asks</span>
        </div>
      `;
      document.body.appendChild(panel);

      this.panel = panel;
      this.canvas = panel.querySelector('#r007OfCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.badgeEl = panel.querySelector('#ofBadge');
      this.feedSel = panel.querySelector('#ofFeedSel');
      this.bucketEl = panel.querySelector('#ofBucket');
      this.wallEl = panel.querySelector('#ofWall');
      this.liveBtn = panel.querySelector('#ofLiveBtn');
      this.statusEl = panel.querySelector('#ofStatusTxt');
      this.scrubEl = panel.querySelector('#ofScrub');
      this.metaEl = panel.querySelector('#ofMetaTxt');
      this.noticeEl = panel.querySelector('#ofNotice');

      this.feedSel.addEventListener('change', () => this.switchFeed(this.feedSel.value));
      this.bucketEl.addEventListener('change', () => {
        const v = Number.parseFloat(this.bucketEl.value);
        if (Number.isFinite(v) && v > 0) {
          this.bucket = v;
          this.render();
        }
      });
      this.wallEl.addEventListener('input', () => {
        this.wallMult = Number.parseFloat(this.wallEl.value) || 2.0;
        this.render();
      });
      this.liveBtn.addEventListener('click', () => {
        this.replayIndex = -1;
        this.scrubEl.value = String(Math.max(0, this.snapshots.length - 1));
        this.render();
      });
      panel.querySelector('#ofClearBtn').addEventListener('click', () => {
        this.snapshots = [];
        this.replayIndex = -1;
        this.scrubEl.max = '0';
        this.scrubEl.value = '0';
        this.render();
      });
      panel.querySelector('#ofCloseBtn').addEventListener('click', () => this.toggle(false));
      panel.querySelector('#ofJumpBtc').addEventListener('click', () => this.switchFeed('btc_fut'));
      panel.querySelector('#ofJumpPaxg').addEventListener('click', () => this.switchFeed('paxg_spot'));
      this.scrubEl.addEventListener('input', () => {
        const idx = Number.parseInt(this.scrubEl.value, 10);
        if (idx >= this.snapshots.length - 1) this.replayIndex = -1;
        else this.replayIndex = Math.max(0, idx);
        this.render();
      });

      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(panel.querySelector('.of-body'));
    }

    toggle(forceState) {
      this.open = typeof forceState === 'boolean' ? forceState : !this.open;
      this.panel.classList.toggle('open', this.open);
      this.toggleBtn.classList.toggle('active', this.open);
      if (this.open) {
        this.resize();
        const detected = this._detectFeedForActiveSymbol();
        if (detected === 'unavailable' && this.status === 'DISCONNECTED') {
          this.noticeEl.classList.add('show');
          this.badgeEl.className = 'of-badge unavail';
          this.badgeEl.textContent = 'UNAVAILABLE ($0)';
        } else {
          this.noticeEl.classList.remove('show');
          const next = detected === 'unavailable' ? this.feedId : detected;
          this.switchFeed(next);
        }
      } else {
        this.disconnect();
      }
    }

    disconnect() {
      if (this.sampleTimer) {
        clearInterval(this.sampleTimer);
        this.sampleTimer = null;
      }
      if (this.ws) {
        try { this.ws.close(); } catch { /* ignore */ }
        this.ws = null;
      }
      this.status = 'DISCONNECTED';
      this._updateStatusBar();
    }

    async switchFeed(feedId) {
      const cfg = FEED_CONFIG[feedId];
      if (!cfg) return;
      this.disconnect();
      this.feedId = feedId;
      this.feedSel.value = feedId;
      this.bucket = cfg.defaultBucket;
      this.bucketEl.value = String(cfg.defaultBucket);
      this.bids.clear();
      this.asks.clear();
      this.snapshots = [];
      this.replayIndex = -1;
      this.noticeEl.classList.remove('show');

      this.badgeEl.className = `of-badge ${cfg.isProxy ? 'proxy' : 'direct'}`;
      this.badgeEl.textContent = cfg.badge;
      this.status = 'CONNECTING';
      this._updateStatusBar();

      try {
        const res = await fetch(cfg.restUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error(`REST HTTP ${res.status}`);
        const snap = await res.json();
        this.lastUpdateId = snap.lastUpdateId || 0;
        for (const [p, q] of snap.bids || []) {
          const qty = Number(q);
          if (qty > 0) this.bids.set(Number(p), qty);
        }
        for (const [p, q] of snap.asks || []) {
          const qty = Number(q);
          if (qty > 0) this.asks.set(Number(p), qty);
        }
        this._recordSnapshot();
      } catch (err) {
        this.status = 'ERROR';
        this.error = err?.message || 'Snapshot failed';
        this._updateStatusBar();
        return;
      }

      const ws = new WebSocket(cfg.wsUrl);
      this.ws = ws;
      ws.onopen = () => {
        this.status = 'LIVE';
        this.error = null;
        this._updateStatusBar();
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.u && msg.u <= this.lastUpdateId) return;
          for (const [p, q] of msg.b || []) {
            const price = Number(p);
            const qty = Number(q);
            if (qty <= 0) this.bids.delete(price);
            else this.bids.set(price, qty);
          }
          for (const [p, q] of msg.a || []) {
            const price = Number(p);
            const qty = Number(q);
            if (qty <= 0) this.asks.delete(price);
            else this.asks.set(price, qty);
          }
        } catch { /* ignore malformed frame */ }
      };
      ws.onerror = () => {
        this.status = 'ERROR';
        this.error = 'WebSocket error';
        this._updateStatusBar();
      };
      ws.onclose = () => {
        if (this.ws === ws) {
          this.status = 'DISCONNECTED';
          this._updateStatusBar();
        }
      };

      this.sampleTimer = setInterval(() => {
        if (!this.open || this.status !== 'LIVE') return;
        this._recordSnapshot();
        this.render();
      }, SAMPLE_INTERVAL_MS);
    }

    _recordSnapshot() {
      const bucketSize = Math.max(0.01, this.bucket);
      let bestBid = -Infinity;
      let bestAsk = Infinity;
      const levels = new Map();

      for (const [p, q] of this.bids) {
        if (p > bestBid) bestBid = p;
        const b = Math.floor(p / bucketSize) * bucketSize;
        levels.set(b, (levels.get(b) || 0) + q);
      }
      for (const [p, q] of this.asks) {
        if (p < bestAsk) bestAsk = p;
        const b = Math.floor(p / bucketSize) * bucketSize;
        levels.set(b, (levels.get(b) || 0) + q);
      }
      if (!Number.isFinite(bestBid) || !Number.isFinite(bestAsk)) return;

      const mid = (bestBid + bestAsk) / 2;
      this.snapshots.push({
        t: Date.now(),
        mid,
        bid: bestBid,
        ask: bestAsk,
        levels,
      });
      if (this.snapshots.length > MAX_SNAPSHOTS) this.snapshots.shift();
      this.scrubEl.max = String(Math.max(0, this.snapshots.length - 1));
      if (this.replayIndex < 0) {
        this.scrubEl.value = this.scrubEl.max;
      }
      this._updateStatusBar();
    }

    _updateStatusBar() {
      const cfg = FEED_CONFIG[this.feedId];
      const mode = this.replayIndex >= 0 ? `REPLAY #${this.replayIndex + 1}` : this.status;
      this.statusEl.textContent = `${mode}${this.error ? ` (${this.error})` : ''} · ${cfg?.note || ''}`;
      this.metaEl.textContent = `${this.snapshots.length} snaps · DOM: ${this.bids.size}b / ${this.asks.size}a`;
      this.liveBtn.classList.toggle('active', this.replayIndex < 0 && this.status === 'LIVE');
    }

    resize() {
      const parent = this.canvas?.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(300, Math.floor(rect.width));
      this.height = Math.max(200, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.render();
    }

    render() {
      const ctx = this.ctx;
      if (!ctx || !this.width || !this.height) return;
      const cfg = FEED_CONFIG[this.feedId] || FEED_CONFIG.btc_fut;
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(0, 0, this.width, this.height);

      const endIdx = this.replayIndex >= 0
        ? Math.min(this.snapshots.length, this.replayIndex + 1)
        : this.snapshots.length;
      const slice = this.snapshots.slice(Math.max(0, endIdx - 220), endIdx);
      if (!slice.length) return;

      const domW = 110;
      const axisW = 74;
      const chartW = Math.max(60, this.width - domW - axisW);
      const chartH = this.height - 24;

      const latest = slice[slice.length - 1];
      const windowRange = Math.max(this.bucket * 22, latest.mid * 0.008);
      const lo = latest.mid - windowRange;
      const hi = latest.mid + windowRange;
      const pToY = (p) => ((hi - p) / (hi - lo)) * chartH;

      // Compute median/avg bucket qty for clean contrast scaling
      let sum = 0;
      let cnt = 0;
      for (const s of slice) {
        for (const [price, qty] of s.levels) {
          if (price >= lo && price <= hi && qty > 0) { sum += qty; cnt += 1; }
        }
      }
      const refMax = cnt > 0 ? (sum / cnt) * (this.wallMult * 2.2) : 1;

      const colW = Math.max(2, chartW / Math.max(1, slice.length));
      const rowH = Math.max(2, (this.bucket / (hi - lo)) * chartH);

      // Draw Heatmap Matrix
      for (let i = 0; i < slice.length; i += 1) {
        const s = slice[i];
        const x = i * colW;
        for (const [price, qty] of s.levels) {
          if (price < lo || price > hi) continue;
          const y = pToY(price + this.bucket);
          ctx.fillStyle = heatColor(qty / refMax);
          ctx.fillRect(x, y, colW + 0.5, rowH + 0.5);
        }
      }

      // Mid-price trace line
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      slice.forEach((s, i) => {
        const x = i * colW + colW * 0.5;
        const y = pToY(s.mid);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Right-edge DOM Liquidity Ladder
      const domX = chartW;
      ctx.fillStyle = '#0f131d';
      ctx.fillRect(domX, 0, domW, chartH);
      let maxDom = 0;
      for (const [p, q] of latest.levels) {
        if (p >= lo && p <= hi && q > maxDom) maxDom = q;
      }
      maxDom = maxDom || 1;
      for (const [p, q] of latest.levels) {
        if (p < lo || p > hi) continue;
        const y = pToY(p + this.bucket);
        const bw = (q / maxDom) * (domW - 6);
        const isBid = p < latest.mid;
        ctx.fillStyle = isBid ? 'rgba(8,153,129,0.65)' : 'rgba(242,54,69,0.65)';
        ctx.fillRect(domX + 3, y, bw, Math.max(1.5, rowH));
      }

      // Price Axis
      const axX = chartW + domW;
      ctx.fillStyle = '#131722';
      ctx.fillRect(axX, 0, axisW, this.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(domX, 0);
      ctx.lineTo(domX, chartH);
      ctx.moveTo(axX, 0);
      ctx.lineTo(axX, chartH);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px ui-monospace, monospace';
      for (let i = 0; i <= 8; i += 1) {
        const ratio = i / 8;
        const y = 12 + ratio * (chartH - 24);
        const price = hi - ratio * (hi - lo);
        ctx.fillText(price.toFixed(cfg.digits), axX + 6, y + 3);
      }

      // Highlight latest mid-price tag
      const midY = pToY(latest.mid);
      ctx.fillStyle = '#2962ff';
      ctx.fillRect(axX + 2, midY - 9, axisW - 4, 18);
      ctx.fillStyle = '#fff';
      ctx.fillText(latest.mid.toFixed(cfg.digits), axX + 6, midY + 3);

      // Spread & wall legend
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(
        `Bid ${latest.bid.toFixed(cfg.digits)} | Ask ${latest.ask.toFixed(cfg.digits)} | Spread ${(latest.ask - latest.bid).toFixed(cfg.digits)}`,
        10,
        this.height - 8
      );
    }
  }

  function boot() {
    if (window.R007K17OrderFlow) return;
    window.R007K17OrderFlow = new OrderFlowHeatmap();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
