/**
 * R007K17 ATAS-Style Order Flow Suite (100% Real Data, $0 Cost)
 *
 * Includes:
 *  - High-contrast Bookmap/ATAS Liquidity Heatmap (log-compressed contrast so only true walls glow)
 *  - Smooth Mouse-Wheel Zoom (X + Y), Click-Drag Pan, Double-Click Auto Reset
 *  - Real Live Trade Bubbles (@aggTrade WebSocket — Buy green / Sell red sized by real qty)
 *  - Live Footprint / Cluster Chart (Bid x Ask per bar, 3:1 Imbalances, POC highlight)
 *  - Cumulative Volume Delta (CVD) + Per-Bar Delta Sub-Pane
 *  - Live Time & Sales (Tape) panel with Big-Print threshold
 *  - Right-edge DOM Liquidity Ladder + Hover Crosshair Readout
 *  - Local Ring-Buffer Replay Scrubber
 *
 * Strict Integrity Rules:
 *  - ZERO fabricated liquidity, volume, or delta.
 *  - Explicit DIRECT vs PROXY badges.
 *  - Honest L2 Unavailable ($0) notice for JP225, Nasdaq, US30, USOil, GBPUSD.
 */
(() => {
  'use strict';

  const MAX_SNAPSHOTS = 900;
  const MAX_BUBBLES = 350;
  const MAX_TAPE = 80;
  const SAMPLE_INTERVAL_MS = 500;

  const FEED_CONFIG = {
    btc_fut: {
      id: 'btc_fut',
      label: 'BTC Futures · Binance (1,000)',
      badge: 'DIRECT: Binance USD-M',
      isProxy: false,
      restUrl: 'https://fapi.binance.com/fapi/v1/depth?symbol=BTCUSDT&limit=1000',
      wsDepth: 'wss://fstream.binance.com/ws/btcusdt@depth@100ms',
      wsTrade: 'wss://fstream.binance.com/ws/btcusdt@aggTrade',
      defaultBucket: 10,
      defaultBarSec: 30,
      defaultMinBubble: 0.35,
      digits: 2,
      note: 'Direct Binance USD-M L2 + @aggTrade (proxy vs Exness BTCUSDm CFD).',
    },
    btc_spot: {
      id: 'btc_spot',
      label: 'BTC Spot · Binance (1,000)',
      badge: 'DIRECT: Binance Spot',
      isProxy: false,
      restUrl: 'https://api.binance.com/api/v3/depth?symbol=BTCUSDT&limit=1000',
      wsDepth: 'wss://stream.binance.com:9443/ws/btcusdt@depth@100ms',
      wsTrade: 'wss://stream.binance.com:9443/ws/btcusdt@aggTrade',
      defaultBucket: 10,
      defaultBarSec: 30,
      defaultMinBubble: 0.25,
      digits: 2,
      note: 'Direct Binance Spot L2 + @aggTrade live stream.',
    },
    paxg_spot: {
      id: 'paxg_spot',
      label: 'XAUUSD PROXY · PAXGUSDT',
      badge: 'PROXY: PAXGUSDT (Binance)',
      isProxy: true,
      restUrl: 'https://api.binance.com/api/v3/depth?symbol=PAXGUSDT&limit=1000',
      wsDepth: 'wss://stream.binance.com:9443/ws/paxgusdt@depth@100ms',
      wsTrade: 'wss://stream.binance.com:9443/ws/paxgusdt@aggTrade',
      defaultBucket: 1,
      defaultBarSec: 60,
      defaultMinBubble: 0.5,
      digits: 2,
      note: 'PROXY ONLY: Tokenized physical gold (PAXGUSDT). Basis spread differs from spot XAUUSD.',
    },
  };

  // Sharp ATAS/Bookmap dark contrast ramp: only true heavy walls glow bright amber/white
  function heatColor(rawRatio) {
    const t = Math.max(0, Math.min(1, Math.pow(rawRatio, 1.35)));
    if (t < 0.06) return 'rgba(6, 9, 16, 0.0)';
    if (t < 0.22) {
      const k = (t - 0.06) / 0.16;
      return `rgba(${Math.round(14 + 14 * k)}, ${Math.round(28 + 42 * k)}, ${Math.round(78 + 90 * k)}, ${0.38 + 0.34 * k})`;
    }
    if (t < 0.48) {
      const k = (t - 0.22) / 0.26;
      return `rgba(${Math.round(28 + 18 * k)}, ${Math.round(70 + 125 * k)}, ${Math.round(168 + 45 * k)}, ${0.72 + 0.18 * k})`;
    }
    if (t < 0.74) {
      const k = (t - 0.48) / 0.26;
      return `rgba(${Math.round(46 + 204 * k)}, ${Math.round(195 - 30 * k)}, ${Math.round(213 - 183 * k)}, 0.92)`;
    }
    const k = (t - 0.74) / 0.26;
    return `rgba(255, ${Math.round(165 + 90 * k)}, ${Math.round(30 + 210 * k)}, 0.98)`;
  }

  function fmtQty(v) {
    if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
    if (v >= 10) return v.toFixed(1);
    return v.toFixed(2);
  }

  function injectStyles() {
    if (document.getElementById('r007-of-styles')) return;
    const style = document.createElement('style');
    style.id = 'r007-of-styles';
    style.textContent = `
      #r007OfToggleBtn {
        display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px;
        border-radius: 6px; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.04);
        color: #d1d4dc; font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap;
      }
      #r007OfToggleBtn:hover { background: rgba(255,255,255,0.1); color: #fff; }
      #r007OfToggleBtn.active { background: rgba(41,98,255,0.28); border-color: rgba(77,148,255,0.7); color: #fff; }
      #r007OfPanel {
        position: fixed; inset: 46px 12px 26px 52px; z-index: 950; display: none; flex-direction: column;
        background: #080b11; border: 1px solid rgba(255,255,255,0.14); border-radius: 10px;
        box-shadow: 0 24px 64px rgba(0,0,0,0.8); overflow: hidden; color: #e2e8f0;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #r007OfPanel.open { display: flex; }
      .of-head {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;
        gap: 6px; padding: 7px 10px; background: #111520; border-bottom: 1px solid rgba(255,255,255,0.08);
      }
      .of-group { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
      .of-title { font-size: 12px; font-weight: 700; color: #f8fafc; }
      .of-badge {
        padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 700; font-family: ui-monospace, monospace;
      }
      .of-badge.direct { background: rgba(16,185,129,0.18); color: #6ee7b7; border: 1px solid rgba(16,185,129,0.4); }
      .of-badge.proxy { background: rgba(245,158,11,0.18); color: #fcd34d; border: 1px solid rgba(245,158,11,0.45); }
      .of-badge.unavail { background: rgba(239,68,68,0.16); color: #fca5a5; border: 1px solid rgba(239,68,68,0.4); }
      .of-ctrl, .of-select {
        height: 24px; padding: 0 7px; border-radius: 5px; border: 1px solid rgba(255,255,255,0.12);
        background: #1b202e; color: #d8dee9; font-size: 11px;
      }
      .of-ctrl { cursor: pointer; }
      .of-ctrl:hover { background: #262d40; color: #fff; }
      .of-ctrl.active { background: rgba(41,98,255,0.28); border-color: rgba(77,148,255,0.7); color: #fff; }
      .of-lbl { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; color: #94a3b8; }
      .of-body { position: relative; flex: 1; min-height: 0; display: flex; }
      .of-stage { position: relative; flex: 1; min-width: 0; min-height: 0; }
      #r007OfCanvas { display: block; width: 100%; height: 100%; cursor: crosshair; }
      .of-tape {
        width: 190px; display: flex; flex-direction: column; background: #0d111a;
        border-left: 1px solid rgba(255,255,255,0.08); font-family: ui-monospace, monospace; font-size: 10px;
      }
      .of-tape[hidden] { display: none; }
      .of-tape-head {
        display: flex; justify-content: space-between; align-items: center; padding: 6px 8px;
        background: #111520; border-bottom: 1px solid rgba(255,255,255,0.08); font-weight: 700; color: #cbd5e1;
      }
      .of-tape-list { flex: 1; overflow-y: auto; padding: 2px 6px; display: flex; flex-direction: column; gap: 1px; }
      .of-tape-row { display: grid; grid-template-columns: 1fr 48px 46px; gap: 4px; padding: 2px 4px; border-radius: 3px; }
      .of-tape-row.buy { color: #34d399; }
      .of-tape-row.sell { color: #f87171; }
      .of-tape-row.big.buy { background: rgba(16,185,129,0.18); font-weight: 700; }
      .of-tape-row.big.sell { background: rgba(239,68,68,0.18); font-weight: 700; }
      .of-notice {
        position: absolute; inset: 0; display: none; flex-direction: column; align-items: center;
        justify-content: center; gap: 10px; text-align: center; padding: 24px; background: rgba(8,11,17,0.95);
      }
      .of-notice.show { display: flex; }
      .of-foot {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 5px 10px; background: #111520; border-top: 1px solid rgba(255,255,255,0.08);
        font-size: 10px; font-family: ui-monospace, monospace; color: #94a3b8;
      }
      .of-scrub { flex: 1; accent-color: #2962ff; }
    `;
    document.head.appendChild(style);
  }

  class OrderFlowSuite {
    constructor() {
      this.open = false;
      this.feedId = 'btc_fut';
      this.viewMode = 'both'; // 'heatmap' | 'footprint' | 'both'
      this.showBubbles = true;
      this.showCvd = true;
      this.showTape = true;
      this.showDom = true;

      this.wsDepth = null;
      this.wsTrade = null;
      this.bids = new Map();
      this.asks = new Map();
      this.lastUpdateId = 0;

      this.snapshots = [];
      this.bubbles = [];
      this.tape = [];
      this.clusters = []; // Footprint bars: { startMs, open, high, low, close, buyVol, sellVol, delta, levels: Map<bucket, {bid,ask}> }
      this.cvd = 0;
      this.totalBuyVol = 0;
      this.totalSellVol = 0;
      this.barSec = 30;
      this.minBubbleQty = 0.35;

      // Zoom / pan state (smooth TradingView-grade navigation)
      this.replayIndex = -1;
      this.zoomCols = 140;      // visible heatmap columns
      this.panCols = 0;         // offset from right edge
      this.priceSpanMult = 1.0; // vertical zoom multiplier
      this.priceOffset = 0;     // vertical pan offset
      this.bucket = 10;
      this.wallContrast = 2.2;
      this.hover = null;
      this.drag = null;

      this.sampleTimer = null;
      this.status = 'DISCONNECTED';
      this.error = null;
      this._buildUI();
    }

    _detectFeed() {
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
      btn.title = 'ATAS Order Flow Suite (Heatmap, Footprint, Trade Bubbles, CVD, Tape)';
      btn.innerHTML = '<span>Order Flow</span>';
      btn.addEventListener('click', () => this.toggle());

      const anchor = document.querySelector('.tv-topbar-left') || document.querySelector('.tv-topbar-right') || document.querySelector('header');
      if (anchor) anchor.appendChild(btn);
      else document.body.appendChild(btn);
      this.toggleBtn = btn;

      const panel = document.createElement('section');
      panel.id = 'r007OfPanel';
      panel.setAttribute('aria-label', 'ATAS Order Flow Suite');
      panel.innerHTML = `
        <div class="of-head">
          <div class="of-group">
            <span class="of-title">Order Flow</span>
            <span class="of-badge direct" id="ofBadge">DIRECT: Binance USD-M</span>
            <select class="of-select" id="ofFeedSel" aria-label="L2 Feed">
              <option value="btc_fut">BTC Futures · Binance (1,000)</option>
              <option value="btc_spot">BTC Spot · Binance (1,000)</option>
              <option value="paxg_spot">XAUUSD PROXY · PAXGUSDT</option>
            </select>
            <div class="of-group" role="group" aria-label="View mode">
              <button type="button" class="of-ctrl" data-of-mode="heatmap">Heatmap</button>
              <button type="button" class="of-ctrl" data-of-mode="footprint">Footprint</button>
              <button type="button" class="of-ctrl active" data-of-mode="both">Both</button>
            </div>
            <label class="of-lbl">Step <input type="number" class="of-select" id="ofBucket" style="width:52px" min="0.5" step="1" value="10"></label>
            <label class="of-lbl">Bar <select class="of-select" id="ofBarSec"><option value="15">15s</option><option value="30" selected>30s</option><option value="60">1m</option><option value="300">5m</option></select></label>
            <label class="of-lbl">Contrast <input type="range" id="ofContrast" min="0.8" max="5" step="0.2" value="2.2" style="width:58px"></label>
          </div>
          <div class="of-group">
            <button type="button" class="of-ctrl active" id="ofBubblesBtn" title="Toggle real @aggTrade bubbles">Bubbles</button>
            <button type="button" class="of-ctrl active" id="ofCvdBtn" title="Toggle Cumulative Volume Delta pane">CVD</button>
            <button type="button" class="of-ctrl active" id="ofDomBtn" title="Toggle DOM Liquidity Ladder">DOM</button>
            <button type="button" class="of-ctrl active" id="ofTapeBtn" title="Toggle Time & Sales Tape">Tape</button>
            <button type="button" class="of-ctrl" id="ofAutoBtn" title="Reset Zoom & Pan">Auto</button>
            <button type="button" class="of-ctrl active" id="ofLiveBtn">● Live</button>
            <button type="button" class="of-ctrl" id="ofClearBtn">Clear</button>
            <button type="button" class="of-ctrl" id="ofCloseBtn">✕</button>
          </div>
        </div>
        <div class="of-body">
          <div class="of-stage">
            <canvas id="r007OfCanvas"></canvas>
            <div class="of-notice" id="ofNotice">
              <span class="of-badge unavail">L2 ORDER BOOK UNAVAILABLE ($0)</span>
              <div style="max-width:460px;font-size:12px;color:#94a3b8;line-height:1.5">
                Exness MT5 returned <code>depth_levels=0</code> for JP225, Nasdaq, US30, USOil, and GBPUSD. Live CME/JPX L2 requires paid commercial licensing.
                No synthetic liquidity is fabricated. Switch to <strong>BTC</strong> (Direct) or <strong>PAXGUSDT</strong> (Gold Proxy).
              </div>
              <div class="of-group">
                <button type="button" class="of-ctrl active" id="ofJumpBtc">Open BTC Direct</button>
                <button type="button" class="of-ctrl" id="ofJumpPaxg">Open Gold PROXY</button>
              </div>
            </div>
          </div>
          <aside class="of-tape" id="ofTapePanel">
            <div class="of-tape-head"><span>Time & Sales</span><span id="ofDeltaBadge">Δ 0.0</span></div>
            <div class="of-tape-list" id="ofTapeList"></div>
          </aside>
        </div>
        <div class="of-foot">
          <span id="ofStatusTxt">DISCONNECTED</span>
          <input type="range" class="of-scrub" id="ofScrub" min="0" max="0" value="0" title="Scrub recorded L2 snapshots">
          <span id="ofMetaTxt">Wheel: Zoom · Shift+Wheel: Y-Zoom · Drag: Pan · DblClick: Auto</span>
        </div>
      `;
      document.body.appendChild(panel);

      this.panel = panel;
      this.canvas = panel.querySelector('#r007OfCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.badgeEl = panel.querySelector('#ofBadge');
      this.feedSel = panel.querySelector('#ofFeedSel');
      this.bucketEl = panel.querySelector('#ofBucket');
      this.barSecEl = panel.querySelector('#ofBarSec');
      this.contrastEl = panel.querySelector('#ofContrast');
      this.tapePanel = panel.querySelector('#ofTapePanel');
      this.tapeList = panel.querySelector('#ofTapeList');
      this.deltaBadge = panel.querySelector('#ofDeltaBadge');
      this.liveBtn = panel.querySelector('#ofLiveBtn');
      this.statusEl = panel.querySelector('#ofStatusTxt');
      this.scrubEl = panel.querySelector('#ofScrub');
      this.metaEl = panel.querySelector('#ofMetaTxt');
      this.noticeEl = panel.querySelector('#ofNotice');

      // Mode buttons
      panel.querySelectorAll('[data-of-mode]').forEach((b) => {
        b.addEventListener('click', () => {
          this.viewMode = b.dataset.ofMode;
          panel.querySelectorAll('[data-of-mode]').forEach((x) => x.classList.toggle('active', x === b));
          this.render();
        });
      });

      this.feedSel.addEventListener('change', () => this.switchFeed(this.feedSel.value));
      this.bucketEl.addEventListener('change', () => {
        const v = Number.parseFloat(this.bucketEl.value);
        if (Number.isFinite(v) && v > 0) { this.bucket = v; this.render(); }
      });
      this.barSecEl.addEventListener('change', () => {
        this.barSec = Number.parseInt(this.barSecEl.value, 10) || 30;
        this.clusters = [];
        this.render();
      });
      this.contrastEl.addEventListener('input', () => {
        this.wallContrast = Number.parseFloat(this.contrastEl.value) || 2.2;
        this.render();
      });

      const bindToggle = (id, prop, after) => {
        const el = panel.querySelector(id);
        el.addEventListener('click', () => {
          this[prop] = !this[prop];
          el.classList.toggle('active', this[prop]);
          if (after) after();
          this.render();
        });
      };
      bindToggle('#ofBubblesBtn', 'showBubbles');
      bindToggle('#ofCvdBtn', 'showCvd');
      bindToggle('#ofDomBtn', 'showDom');
      bindToggle('#ofTapeBtn', 'showTape', () => { this.tapePanel.hidden = !this.showTape; this.resize(); });

      panel.querySelector('#ofAutoBtn').addEventListener('click', () => this.resetView());
      this.liveBtn.addEventListener('click', () => { this.replayIndex = -1; this.panCols = 0; this.scrubEl.value = String(Math.max(0, this.snapshots.length - 1)); this.render(); });
      panel.querySelector('#ofClearBtn').addEventListener('click', () => {
        this.snapshots = []; this.bubbles = []; this.clusters = []; this.tape = [];
        this.cvd = 0; this.totalBuyVol = 0; this.totalSellVol = 0; this.replayIndex = -1;
        this._renderTape(); this.render();
      });
      panel.querySelector('#ofCloseBtn').addEventListener('click', () => this.toggle(false));
      panel.querySelector('#ofJumpBtc').addEventListener('click', () => this.switchFeed('btc_fut'));
      panel.querySelector('#ofJumpPaxg').addEventListener('click', () => this.switchFeed('paxg_spot'));
      this.scrubEl.addEventListener('input', () => {
        const idx = Number.parseInt(this.scrubEl.value, 10);
        this.replayIndex = idx >= this.snapshots.length - 1 ? -1 : Math.max(0, idx);
        this.render();
      });

      // Smooth Mouse-Wheel Zoom (X + Y) & Drag Pan
      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.shiftKey) {
          this.priceSpanMult = Math.max(0.12, Math.min(6, this.priceSpanMult * Math.exp(e.deltaY * 0.0015)));
        } else {
          const factor = Math.exp(e.deltaY * 0.0015);
          this.zoomCols = Math.round(Math.max(15, Math.min(600, this.zoomCols * factor)));
        }
        this.render();
      }, { passive: false });

      this.canvas.addEventListener('pointerdown', (e) => {
        this.drag = { x: e.clientX, y: e.clientY, panCols: this.panCols, priceOffset: this.priceOffset };
        this.canvas.setPointerCapture?.(e.pointerId);
      });
      this.canvas.addEventListener('pointermove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.hover = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        if (this.drag) {
          const dx = e.clientX - this.drag.x;
          const dy = e.clientY - this.drag.y;
          const colW = Math.max(2, (this.width - 190) / Math.max(1, this.zoomCols));
          this.panCols = Math.max(0, Math.min(Math.max(0, this.snapshots.length - 10), Math.round(this.drag.panCols + dx / colW)));
          this.priceOffset = this.drag.priceOffset + dy * (this.bucket * 0.12 * this.priceSpanMult);
        }
        this.render();
      });
      const endDrag = () => { this.drag = null; };
      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);
      this.canvas.addEventListener('pointerleave', () => { this.hover = null; this.drag = null; this.render(); });
      this.canvas.addEventListener('dblclick', () => this.resetView());

      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(panel.querySelector('.of-stage'));
    }

    resetView() {
      this.zoomCols = 140;
      this.panCols = 0;
      this.priceSpanMult = 1.0;
      this.priceOffset = 0;
      this.render();
    }

    toggle(forceState) {
      this.open = typeof forceState === 'boolean' ? forceState : !this.open;
      this.panel.classList.toggle('open', this.open);
      this.toggleBtn.classList.toggle('active', this.open);
      if (this.open) {
        this.resize();
        const det = this._detectFeed();
        if (det === 'unavailable' && this.status === 'DISCONNECTED') {
          this.noticeEl.classList.add('show');
          this.badgeEl.className = 'of-badge unavail';
          this.badgeEl.textContent = 'UNAVAILABLE ($0)';
        } else {
          this.switchFeed(det === 'unavailable' ? this.feedId : det);
        }
      } else {
        this.disconnect();
      }
    }

    disconnect() {
      if (this.sampleTimer) { clearInterval(this.sampleTimer); this.sampleTimer = null; }
      if (this.wsDepth) { try { this.wsDepth.close(); } catch { /* ignore */ } this.wsDepth = null; }
      if (this.wsTrade) { try { this.wsTrade.close(); } catch { /* ignore */ } this.wsTrade = null; }
      this.status = 'DISCONNECTED';
      this._updateStatus();
    }

    async switchFeed(feedId) {
      const cfg = FEED_CONFIG[feedId];
      if (!cfg) return;
      this.disconnect();
      this.feedId = feedId;
      this.feedSel.value = feedId;
      this.bucket = cfg.defaultBucket;
      this.bucketEl.value = String(cfg.defaultBucket);
      this.minBubbleQty = cfg.defaultMinBubble;
      this.bids.clear(); this.asks.clear();
      this.snapshots = []; this.bubbles = []; this.clusters = []; this.tape = [];
      this.cvd = 0; this.totalBuyVol = 0; this.totalSellVol = 0;
      this.replayIndex = -1;
      this.resetView();
      this.noticeEl.classList.remove('show');
      this.badgeEl.className = `of-badge ${cfg.isProxy ? 'proxy' : 'direct'}`;
      this.badgeEl.textContent = cfg.badge;
      this.status = 'CONNECTING';
      this._updateStatus();

      try {
        const res = await fetch(cfg.restUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error(`REST HTTP ${res.status}`);
        const snap = await res.json();
        this.lastUpdateId = snap.lastUpdateId || 0;
        for (const [p, q] of snap.bids || []) { const qty = Number(q); if (qty > 0) this.bids.set(Number(p), qty); }
        for (const [p, q] of snap.asks || []) { const qty = Number(q); if (qty > 0) this.asks.set(Number(p), qty); }
        this._recordSnapshot();
      } catch (err) {
        this.status = 'ERROR'; this.error = err?.message || 'Snapshot failed'; this._updateStatus(); return;
      }

      // 1. Live L2 Depth stream
      const wsD = new WebSocket(cfg.wsDepth);
      this.wsDepth = wsD;
      wsD.onopen = () => { this.status = 'LIVE'; this.error = null; this._updateStatus(); };
      wsD.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.u && msg.u <= this.lastUpdateId) return;
          for (const [p, q] of msg.b || []) { const price = Number(p), qty = Number(q); if (qty <= 0) this.bids.delete(price); else this.bids.set(price, qty); }
          for (const [p, q] of msg.a || []) { const price = Number(p), qty = Number(q); if (qty <= 0) this.asks.delete(price); else this.asks.set(price, qty); }
        } catch { /* ignore */ }
      };
      wsD.onclose = () => { if (this.wsDepth === wsD) { this.status = 'DISCONNECTED'; this._updateStatus(); } };

      // 2. Live @aggTrade stream (Trade Bubbles + Footprint + CVD + Tape!)
      const wsT = new WebSocket(cfg.wsTrade);
      this.wsTrade = wsT;
      wsT.onmessage = (ev) => {
        try {
          const t = JSON.parse(ev.data);
          const price = Number(t.p);
          const qty = Number(t.q);
          if (!Number.isFinite(price) || !Number.isFinite(qty) || qty <= 0) return;
          const isSell = Boolean(t.m); // buyer is maker => aggressive market sell
          const ts = Number(t.T || Date.now());
          this._ingestTrade({ ts, price, qty, isSell });
        } catch { /* ignore */ }
      };

      this.sampleTimer = setInterval(() => {
        if (!this.open || this.status !== 'LIVE') return;
        this._recordSnapshot();
        this.render();
      }, SAMPLE_INTERVAL_MS);
    }

    _ingestTrade({ ts, price, qty, isSell }) {
      const signed = isSell ? -qty : qty;
      this.cvd += signed;
      if (isSell) this.totalSellVol += qty;
      else this.totalBuyVol += qty;

      // Time & Sales tape
      this.tape.unshift({ ts, price, qty, isSell, big: qty >= this.minBubbleQty });
      if (this.tape.length > MAX_TAPE) this.tape.pop();

      // Trade bubble for noticeable prints
      if (qty >= this.minBubbleQty * 0.45) {
        this.bubbles.push({ ts, price, qty, isSell });
        if (this.bubbles.length > MAX_BUBBLES) this.bubbles.shift();
      }

      // Footprint cluster bar
      const barMs = this.barSec * 1000;
      const barStart = Math.floor(ts / barMs) * barMs;
      let bar = this.clusters[this.clusters.length - 1];
      if (!bar || bar.startMs !== barStart) {
        bar = { startMs: barStart, open: price, high: price, low: price, close: price, buyVol: 0, sellVol: 0, delta: 0, cvd: this.cvd, levels: new Map() };
        this.clusters.push(bar);
        if (this.clusters.length > 80) this.clusters.shift();
      }
      if (price > bar.high) bar.high = price;
      if (price < bar.low) bar.low = price;
      bar.close = price;
      bar.cvd = this.cvd;
      if (isSell) bar.sellVol += qty;
      else bar.buyVol += qty;
      bar.delta = bar.buyVol - bar.sellVol;

      const bPrice = Math.floor(price / this.bucket) * this.bucket;
      let lvl = bar.levels.get(bPrice);
      if (!lvl) { lvl = { bid: 0, ask: 0 }; bar.levels.set(bPrice, lvl); }
      if (isSell) lvl.bid += qty;
      else lvl.ask += qty;

      if (this.showTape) this._renderTape();
    }

    _renderTape() {
      if (!this.tapeList) return;
      const cfg = FEED_CONFIG[this.feedId] || FEED_CONFIG.btc_fut;
      const d = this.totalBuyVol - this.totalSellVol;
      if (this.deltaBadge) {
        this.deltaBadge.textContent = `Δ ${d >= 0 ? '+' : ''}${d.toFixed(2)}`;
        this.deltaBadge.style.color = d >= 0 ? '#34d399' : '#f87171';
      }
      this.tapeList.innerHTML = this.tape.slice(0, 42).map((t) => {
        const cls = `of-tape-row ${t.isSell ? 'sell' : 'buy'}${t.big ? ' big' : ''}`;
        const tm = new Date(t.ts).toISOString().slice(11, 19);
        return `<div class="${cls}"><span>${t.price.toFixed(cfg.digits)}</span><span style="text-align:right">${t.qty.toFixed(3)}</span><span style="text-align:right;opacity:.65">${tm}</span></div>`;
      }).join('');
    }

    _recordSnapshot() {
      const bSize = Math.max(0.1, this.bucket);
      let bestBid = -Infinity;
      let bestAsk = Infinity;
      const levels = new Map();
      for (const [p, q] of this.bids) {
        if (p > bestBid) bestBid = p;
        const b = Math.floor(p / bSize) * bSize;
        levels.set(b, (levels.get(b) || 0) + q);
      }
      for (const [p, q] of this.asks) {
        if (p < bestAsk) bestAsk = p;
        const b = Math.floor(p / bSize) * bSize;
        levels.set(b, (levels.get(b) || 0) + q);
      }
      if (!Number.isFinite(bestBid) || !Number.isFinite(bestAsk)) return;
      this.snapshots.push({ t: Date.now(), mid: (bestBid + bestAsk) / 2, bid: bestBid, ask: bestAsk, cvd: this.cvd, levels });
      if (this.snapshots.length > MAX_SNAPSHOTS) this.snapshots.shift();
      this.scrubEl.max = String(Math.max(0, this.snapshots.length - 1));
      if (this.replayIndex < 0) this.scrubEl.value = this.scrubEl.max;
      this._updateStatus();
    }

    _updateStatus() {
      const mode = this.replayIndex >= 0 ? `REPLAY #${this.replayIndex + 1}` : this.status;
      this.statusEl.textContent = `${mode}${this.error ? ` (${this.error})` : ''} · CVD ${this.cvd >= 0 ? '+' : ''}${this.cvd.toFixed(2)} · Snaps ${this.snapshots.length} · Trades ${this.tape.length}`;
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
      ctx.fillStyle = '#080b11';
      ctx.fillRect(0, 0, this.width, this.height);

      const endIdx = this.replayIndex >= 0
        ? Math.min(this.snapshots.length, this.replayIndex + 1)
        : Math.max(1, this.snapshots.length - this.panCols);
      const startIdx = Math.max(0, endIdx - this.zoomCols);
      const slice = this.snapshots.slice(startIdx, endIdx);
      if (!slice.length) return;

      const domW = this.showDom ? 104 : 0;
      const axisW = 74;
      const cvdH = this.showCvd ? 84 : 0;
      const chartW = Math.max(80, this.width - domW - axisW);
      const chartH = Math.max(100, this.height - 22 - cvdH);

      const latest = slice[slice.length - 1];
      const baseRange = Math.max(this.bucket * 16, latest.mid * 0.0038) * this.priceSpanMult;
      const lo = latest.mid - baseRange + this.priceOffset;
      const hi = latest.mid + baseRange + this.priceOffset;
      const pToY = (p) => ((hi - p) / Math.max(1e-6, hi - lo)) * chartH;

      // Robust 90th-percentile intensity scaling so ONLY real heavy walls glow bright!
      const colW = chartW / Math.max(1, slice.length);
      const rowH = Math.max(2, (this.bucket / Math.max(1e-6, hi - lo)) * chartH);

      if (this.viewMode === 'heatmap' || this.viewMode === 'both') {
        const samples = [];
        for (const s of slice) {
          for (const [price, qty] of s.levels) {
            if (price >= lo && price <= hi && qty > 0) samples.push(qty);
          }
        }
        samples.sort((a, b) => a - b);
        const p90 = samples.length ? samples[Math.floor(samples.length * 0.9)] : 1;
        const refMax = Math.max(0.01, p90 * this.wallContrast);

        for (let i = 0; i < slice.length; i += 1) {
          const s = slice[i];
          const x = i * colW;
          for (const [price, qty] of s.levels) {
            if (price < lo || price > hi) continue;
            const y = pToY(price + this.bucket);
            const col = heatColor(qty / refMax);
            if (col.endsWith('0.0)')) continue;
            ctx.fillStyle = col;
            ctx.fillRect(x, y, colW + 0.5, rowH + 0.5);
          }
        }
      }

      // Live Footprint / Cluster Bars (Bid x Ask + 3:1 Imbalance + POC!)
      if ((this.viewMode === 'footprint' || this.viewMode === 'both') && this.clusters.length) {
        const visBars = this.clusters.slice(-Math.min(12, Math.max(4, Math.floor(chartW / 110))));
        const barW = Math.min(130, (chartW * 0.85) / Math.max(1, visBars.length));
        const startX = chartW - visBars.length * barW - 4;
        ctx.font = 'bold 9px ui-monospace, monospace';

        visBars.forEach((bar, bi) => {
          const bx = startX + bi * barW;
          // Subtle candle spine
          ctx.fillStyle = bar.close >= bar.open ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)';
          ctx.fillRect(bx + 2, pToY(bar.high), barW - 4, Math.max(2, pToY(bar.low) - pToY(bar.high)));
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.strokeRect(bx + 2, pToY(bar.high), barW - 4, Math.max(2, pToY(bar.low) - pToY(bar.high)));

          // Find POC level
          let pocPrice = null;
          let pocVol = -1;
          for (const [bp, lvl] of bar.levels) {
            const tv = lvl.bid + lvl.ask;
            if (tv > pocVol) { pocVol = tv; pocPrice = bp; }
          }

          for (const [bp, lvl] of bar.levels) {
            if (bp < lo || bp > hi) continue;
            const y = pToY(bp + this.bucket);
            const h = Math.max(10, rowH);
            const isPoc = bp === pocPrice;
            const buyImb = lvl.ask > 0 && lvl.ask >= Math.max(0.1, lvl.bid * 3);
            const sellImb = lvl.bid > 0 && lvl.bid >= Math.max(0.1, lvl.ask * 3);

            if (isPoc) {
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 1.4;
              ctx.strokeRect(bx + 2, y, barW - 4, h);
            }
            if (barW >= 62 && h >= 10) {
              ctx.fillStyle = sellImb ? '#ff6b6b' : 'rgba(248,113,113,0.75)';
              ctx.fillText(fmtQty(lvl.bid), bx + 5, y + h - 2);
              ctx.fillStyle = buyImb ? '#34d399' : 'rgba(52,211,153,0.75)';
              ctx.fillText(fmtQty(lvl.ask), bx + barW * 0.54, y + h - 2);
            }
          }
          // Bar Delta label
          const dy = Math.min(chartH - 12, pToY(bar.low) + 12);
          ctx.fillStyle = bar.delta >= 0 ? '#34d399' : '#f87171';
          ctx.fillText(`Δ${bar.delta >= 0 ? '+' : ''}${fmtQty(bar.delta)}`, bx + 5, dy);
        });
      }

      // Mid-price trace line
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      slice.forEach((s, i) => {
        const x = i * colW + colW * 0.5;
        const y = pToY(s.mid);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Real @aggTrade Bubbles
      if (this.showBubbles && slice.length > 1) {
        const tMin = slice[0].t;
        const tMax = slice[slice.length - 1].t || tMin + 1;
        const tSpan = Math.max(1000, tMax - tMin);
        for (const b of this.bubbles) {
          if (b.ts < tMin || b.ts > tMax || b.price < lo || b.price > hi) continue;
          const x = ((b.ts - tMin) / tSpan) * chartW;
          const y = pToY(b.price);
          const r = Math.max(3, Math.min(20, Math.sqrt(b.qty / Math.max(0.05, this.minBubbleQty)) * 6.5));
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = b.isSell ? 'rgba(239,68,68,0.48)' : 'rgba(16,185,129,0.48)';
          ctx.fill();
          ctx.strokeStyle = b.isSell ? '#f87171' : '#34d399';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      // CVD Sub-Pane
      if (this.showCvd) {
        const cvdTop = chartH;
        ctx.fillStyle = '#0a0e16';
        ctx.fillRect(0, cvdTop, chartW, cvdH);
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.moveTo(0, cvdTop);
        ctx.lineTo(this.width - axisW, cvdTop);
        ctx.stroke();

        let minC = Infinity, maxC = -Infinity;
        for (const s of slice) {
          if (s.cvd < minC) minC = s.cvd;
          if (s.cvd > maxC) maxC = s.cvd;
        }
        if (Number.isFinite(minC) && Number.isFinite(maxC)) {
          const pad = (maxC - minC) * 0.15 || 1;
          const cLo = minC - pad, cHi = maxC + pad;
          const cToY = (v) => cvdTop + 14 + ((cHi - v) / (cHi - cLo)) * (cvdH - 22);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          slice.forEach((s, i) => {
            const x = i * colW + colW * 0.5;
            const y = cToY(s.cvd);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.fillStyle = '#94a3b8';
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillText(`CVD ${latest.cvd >= 0 ? '+' : ''}${latest.cvd.toFixed(2)} BTC`, 8, cvdTop + 12);
        }
      }

      // Right-edge DOM Liquidity Ladder
      if (this.showDom) {
        const domX = chartW;
        ctx.fillStyle = '#0c1018';
        ctx.fillRect(domX, 0, domW, chartH);
        let maxDom = 0;
        for (const [p, q] of latest.levels) if (p >= lo && p <= hi && q > maxDom) maxDom = q;
        maxDom = maxDom || 1;
        for (const [p, q] of latest.levels) {
          if (p < lo || p > hi) continue;
          const y = pToY(p + this.bucket);
          const bw = (q / maxDom) * (domW - 6);
          ctx.fillStyle = p < latest.mid ? 'rgba(8,153,129,0.72)' : 'rgba(242,54,69,0.72)';
          ctx.fillRect(domX + 3, y, bw, Math.max(1.5, rowH));
        }
      }

      // Price Axis
      const axX = chartW + domW;
      ctx.fillStyle = '#111520';
      ctx.fillRect(axX, 0, axisW, this.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(chartW, 0); ctx.lineTo(chartW, chartH);
      ctx.moveTo(axX, 0); ctx.lineTo(axX, this.height);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px ui-monospace, monospace';
      for (let i = 0; i <= 8; i += 1) {
        const ratio = i / 8;
        const y = 12 + ratio * (chartH - 24);
        ctx.fillText((hi - ratio * (hi - lo)).toFixed(cfg.digits), axX + 6, y + 3);
      }
      const midY = pToY(latest.mid);
      if (midY >= 0 && midY <= chartH) {
        ctx.fillStyle = '#2962ff';
        ctx.fillRect(axX + 2, midY - 9, axisW - 4, 18);
        ctx.fillStyle = '#fff';
        ctx.fillText(latest.mid.toFixed(cfg.digits), axX + 6, midY + 3);
      }

      // Hover Crosshair + Liquidity Tooltip
      if (this.hover && this.hover.x <= chartW && this.hover.y <= chartH) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.4)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(this.hover.x, 0); ctx.lineTo(this.hover.x, chartH);
        ctx.moveTo(0, this.hover.y); ctx.lineTo(chartW, this.hover.y);
        ctx.stroke();
        ctx.setLineDash([]);

        const hp = hi - (this.hover.y / Math.max(1, chartH)) * (hi - lo);
        const hCol = Math.min(slice.length - 1, Math.max(0, Math.floor(this.hover.x / Math.max(1e-3, colW))));
        const hSnap = slice[hCol];
        const bKey = Math.floor(hp / this.bucket) * this.bucket;
        const liq = hSnap?.levels?.get(bKey) || 0;

        ctx.fillStyle = '#1e222d';
        ctx.fillRect(axX + 2, this.hover.y - 9, axisW - 4, 18);
        ctx.fillStyle = '#fff';
        ctx.fillText(hp.toFixed(cfg.digits), axX + 6, this.hover.y + 3);

        ctx.fillStyle = 'rgba(17,21,32,0.92)';
        ctx.fillRect(8, 8, 220, 20);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(`Price ${hp.toFixed(cfg.digits)} · Resting ${liq.toFixed(2)}`, 14, 21);
        ctx.restore();
      }

      // Bottom legend
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(
        `Bid ${latest.bid.toFixed(cfg.digits)} | Ask ${latest.ask.toFixed(cfg.digits)} | Spread ${(latest.ask - latest.bid).toFixed(cfg.digits)} | Buy ${this.totalBuyVol.toFixed(2)} | Sell ${this.totalSellVol.toFixed(2)}`,
        8,
        this.height - 7
      );
    }
  }

  function boot() {
    if (window.R007K17OrderFlow) return;
    window.R007K17OrderFlow = new OrderFlowSuite();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
