/**
 * R007K17 ATAS / Bookmap-Grade Order Flow Suite ($0 Real Public Data)
 *
 * Authentic Visual Architecture (researched from official ATAS & Bookmap docs):
 *  - Heatmap Mode: Pitch-dark #05070a canvas, ATAS 5% Upper Cut-Off thermal ramp
 *    (black -> deep indigo -> blue -> orange -> red -> yellow-white walls).
 *  - Trade Bubbles: Compressed logarithmic sizing, translucent green (bid aggressor)
 *    & red (ask aggressor) disks with crisp rim + volume label on large sweeps.
 *  - Footprint Mode: Dedicated clean Bid x Ask cluster bars with left open/close spine,
 *    proportional volume shading, diagonal 3:1 imbalances, gold POC box, and Δ footer.
 *  - Instant History: Loads last 1,000 real REST aggTrades immediately on connect so
 *    Footprint, Bubbles, CVD, and Tape populate in <0.5s with zero waiting.
 */
(() => {
  'use strict';

  const MAX_SNAPSHOTS = 900;
  const MAX_BUBBLES = 400;
  const MAX_TAPE = 80;
  const SAMPLE_MS = 500;

  const FEED_CONFIG = {
    btc_fut: {
      id: 'btc_fut',
      label: 'BTC Futures · Binance (1,000)',
      badge: 'DIRECT: Binance USD-M',
      isProxy: false,
      restDepth: 'https://fapi.binance.com/fapi/v1/depth?symbol=BTCUSDT&limit=1000',
      restTrades: 'https://fapi.binance.com/fapi/v1/aggTrades?symbol=BTCUSDT&limit=1000',
      wsDepth: 'wss://fstream.binance.com/ws/btcusdt@depth@100ms',
      wsTrade: 'wss://fstream.binance.com/ws/btcusdt@aggTrade',
      defaultBucket: 10,
      defaultBarSec: 30,
      digits: 2,
      note: 'Direct Binance USD-M L2 + aggTrades (proxy vs Exness BTCUSDm CFD).',
    },
    btc_spot: {
      id: 'btc_spot',
      label: 'BTC Spot · Binance (1,000)',
      badge: 'DIRECT: Binance Spot',
      isProxy: false,
      restDepth: 'https://api.binance.com/api/v3/depth?symbol=BTCUSDT&limit=1000',
      restTrades: 'https://api.binance.com/api/v3/aggTrades?symbol=BTCUSDT&limit=1000',
      wsDepth: 'wss://stream.binance.com:9443/ws/btcusdt@depth@100ms',
      wsTrade: 'wss://stream.binance.com:9443/ws/btcusdt@aggTrade',
      defaultBucket: 10,
      defaultBarSec: 30,
      digits: 2,
      note: 'Direct Binance Spot L2 + aggTrades.',
    },
    paxg_spot: {
      id: 'paxg_spot',
      label: 'XAUUSD PROXY · PAXGUSDT',
      badge: 'PROXY: PAXGUSDT',
      isProxy: true,
      restDepth: 'https://api.binance.com/api/v3/depth?symbol=PAXGUSDT&limit=1000',
      restTrades: 'https://api.binance.com/api/v3/aggTrades?symbol=PAXGUSDT&limit=500',
      wsDepth: 'wss://stream.binance.com:9443/ws/paxgusdt@depth@100ms',
      wsTrade: 'wss://stream.binance.com:9443/ws/paxgusdt@aggTrade',
      defaultBucket: 1,
      defaultBarSec: 60,
      digits: 2,
      note: 'PROXY ONLY: Tokenized physical gold (PAXGUSDT). Basis differs from spot XAUUSD.',
    },
  };

  // Authentic Bookmap thermal palette (dark background stays pitch black, only real walls glow)
  function bookmapHeat(ratio) {
    const t = Math.max(0, Math.min(1, ratio));
    if (t < 0.14) return null; // keep thin noise completely dark!
    if (t < 0.34) {
      const k = (t - 0.14) / 0.2;
      return `rgba(${Math.round(12 + 12 * k)}, ${Math.round(28 + 38 * k)}, ${Math.round(80 + 95 * k)}, ${0.42 + 0.3 * k})`;
    }
    if (t < 0.56) {
      const k = (t - 0.34) / 0.22;
      return `rgba(${Math.round(24 + 190 * k)}, ${Math.round(66 + 40 * k)}, ${Math.round(175 - 120 * k)}, ${0.72 + 0.18 * k})`;
    }
    if (t < 0.8) {
      const k = (t - 0.56) / 0.24;
      return `rgba(${Math.round(214 + 41 * k)}, ${Math.round(106 + 54 * k)}, ${Math.round(55 - 35 * k)}, 0.94)`;
    }
    const k = (t - 0.8) / 0.2;
    return `rgba(255, ${Math.round(160 + 90 * k)}, ${Math.round(20 + 185 * k)}, 0.98)`;
  }

  function fmtVol(v) {
    const a = Math.abs(v);
    if (a >= 1000) return `${(v / 1000).toFixed(1)}k`;
    if (a >= 100) return v.toFixed(0);
    if (a >= 10) return v.toFixed(1);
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
        background: #05070a; border: 1px solid rgba(255,255,255,0.12); border-radius: 8px;
        box-shadow: 0 24px 64px rgba(0,0,0,0.85); overflow: hidden; color: #d8dee9;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #r007OfPanel.open { display: flex; }

      .of-head {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;
        gap: 6px; padding: 6px 10px; background: #0c0f15; border-bottom: 1px solid rgba(255,255,255,0.07);
      }
      .of-group { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
      .of-title { font-size: 12px; font-weight: 700; color: #f8fafc; margin-right: 2px; }
      .of-badge {
        padding: 2px 7px; border-radius: 4px; font-size: 10px; font-weight: 700; font-family: ui-monospace, monospace;
      }
      .of-badge.direct { background: rgba(16,185,129,0.15); color: #6ee7b7; border: 1px solid rgba(16,185,129,0.35); }
      .of-badge.proxy { background: rgba(245,158,11,0.15); color: #fcd34d; border: 1px solid rgba(245,158,11,0.4); }
      .of-badge.unavail { background: rgba(239,68,68,0.14); color: #fca5a5; border: 1px solid rgba(239,68,68,0.35); }

      .of-tabs { display: inline-flex; background: #141923; border-radius: 5px; padding: 2px; gap: 2px; border: 1px solid rgba(255,255,255,0.08); }
      .of-tab {
        height: 21px; padding: 0 9px; border-radius: 3px; border: 0; background: transparent;
        color: #8b93a7; font-size: 11px; font-weight: 600; cursor: pointer;
      }
      .of-tab:hover { color: #e2e8f0; }
      .of-tab.active { background: #2962ff; color: #fff; }

      .of-ctrl, .of-select {
        height: 24px; padding: 0 7px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.1);
        background: #141923; color: #d1d4dc; font-size: 11px;
      }
      .of-ctrl { cursor: pointer; }
      .of-ctrl:hover { background: #1f2635; color: #fff; }
      .of-ctrl.active { background: rgba(41,98,255,0.22); border-color: rgba(77,148,255,0.55); color: #fff; }
      .of-lbl { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; color: #7e879b; }

      .of-body { position: relative; flex: 1; min-height: 0; display: flex; }
      .of-stage { position: relative; flex: 1; min-width: 0; min-height: 0; }
      #r007OfCanvas { display: block; width: 100%; height: 100%; cursor: crosshair; }

      .of-tape {
        width: 184px; display: flex; flex-direction: column; background: #090c12;
        border-left: 1px solid rgba(255,255,255,0.07); font-family: ui-monospace, monospace; font-size: 10px;
      }
      .of-tape[hidden] { display: none; }
      .of-tape-head {
        display: flex; justify-content: space-between; align-items: center; padding: 6px 8px;
        background: #0c0f15; border-bottom: 1px solid rgba(255,255,255,0.07); font-weight: 700; color: #cbd5e1;
      }
      .of-tape-list { flex: 1; overflow-y: auto; padding: 3px 6px; display: flex; flex-direction: column; gap: 1px; }
      .of-tape-row { display: grid; grid-template-columns: 1fr 48px 46px; gap: 3px; padding: 2px 4px; border-radius: 2px; }
      .of-tape-row.buy { color: #34d399; }
      .of-tape-row.sell { color: #f87171; }
      .of-tape-row.big.buy { background: rgba(16,185,129,0.16); font-weight: 700; }
      .of-tape-row.big.sell { background: rgba(239,68,68,0.16); font-weight: 700; }

      .of-notice {
        position: absolute; inset: 0; display: none; flex-direction: column; align-items: center;
        justify-content: center; gap: 10px; text-align: center; padding: 24px; background: rgba(5,7,10,0.95);
      }
      .of-notice.show { display: flex; }

      .of-foot {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 5px 10px; background: #0c0f15; border-top: 1px solid rgba(255,255,255,0.07);
        font-size: 10px; font-family: ui-monospace, monospace; color: #7e879b;
      }
      .of-scrub { flex: 1; accent-color: #2962ff; }
    `;
    document.head.appendChild(style);
  }

  class OrderFlowSuite {
    constructor() {
      this.open = false;
      this.feedId = 'btc_fut';
      this.viewMode = 'footprint'; // Clean non-overlapping default: 'heatmap' | 'footprint'
      this.showBubbles = true;
      this.showCvd = true;
      this.showDom = true;
      this.showTape = false; // collapsed by default for maximum calm chart space

      this.wsDepth = null;
      this.wsTrade = null;
      this.bids = new Map();
      this.asks = new Map();
      this.lastUpdateId = 0;

      this.snapshots = [];
      this.bubbles = [];
      this.tape = [];
      this.clusters = [];
      this.cvd = 0;
      this.totalBuyVol = 0;
      this.totalSellVol = 0;
      this.barSec = 30;
      this.bucket = 10;
      this.intensity = 1.6; // ATAS contrast slider

      // Smooth zoom & pan
      this.replayIndex = -1;
      this.zoomCols = 140;
      this.panCols = 0;
      this.zoomBars = 10; // visible footprint bars
      this.priceSpanMult = 1.0;
      this.priceOffset = 0;
      this.hover = null;
      this.drag = null;

      this.sampleTimer = null;
      this.status = 'DISCONNECTED';
      this.error = null;
      this._buildUI();
    }

    _detectFeed() {
      const txt = (
        document.getElementById('symLabel')?.textContent ||
        document.getElementById('activeSymbol')?.textContent ||
        ''
      ).toUpperCase();
      if (txt.includes('BTC')) return 'btc_fut';
      if (txt.includes('XAU') || txt.includes('GOLD')) return 'paxg_spot';
      return 'unavailable';
    }

    _buildUI() {
      injectStyles();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'r007OfToggleBtn';
      btn.title = 'ATAS / Bookmap Order Flow Suite';
      btn.innerHTML = '<span>Order Flow</span>';
      btn.addEventListener('click', () => this.toggle());

      const anchor = document.querySelector('.tv-topbar-left') || document.querySelector('.tv-topbar-right') || document.querySelector('header');
      if (anchor) anchor.appendChild(btn);
      else document.body.appendChild(btn);
      this.toggleBtn = btn;

      const panel = document.createElement('section');
      panel.id = 'r007OfPanel';
      panel.innerHTML = `
        <div class="of-head">
          <div class="of-group">
            <span class="of-title">Order Flow</span>
            <span class="of-badge direct" id="ofBadge">DIRECT: Binance USD-M</span>
            <select class="of-select" id="ofFeedSel" aria-label="Source">
              <option value="btc_fut">BTC Futures · Binance</option>
              <option value="btc_spot">BTC Spot · Binance</option>
              <option value="paxg_spot">Gold PROXY · PAXGUSDT</option>
            </select>
            <div class="of-tabs" role="tablist">
              <button type="button" class="of-tab active" data-of-mode="footprint">Footprint</button>
              <button type="button" class="of-tab" data-of-mode="heatmap">Heatmap</button>
            </div>
            <label class="of-lbl">Step <input type="number" class="of-select" id="ofBucket" style="width:52px" min="0.5" step="1" value="10"></label>
            <label class="of-lbl">Bar <select class="of-select" id="ofBarSec"><option value="15">15s</option><option value="30" selected>30s</option><option value="60">1m</option><option value="180">3m</option><option value="300">5m</option></select></label>
            <label class="of-lbl">Contrast <input type="range" id="ofContrast" min="0.6" max="4" step="0.2" value="1.6" style="width:56px"></label>
          </div>
          <div class="of-group">
            <button type="button" class="of-ctrl active" id="ofBubblesBtn">Bubbles</button>
            <button type="button" class="of-ctrl active" id="ofCvdBtn">CVD</button>
            <button type="button" class="of-ctrl active" id="ofDomBtn">DOM</button>
            <button type="button" class="of-ctrl" id="ofTapeBtn">Tape</button>
            <button type="button" class="of-ctrl" id="ofAutoBtn">Auto</button>
            <button type="button" class="of-ctrl active" id="ofLiveBtn">● Live</button>
            <button type="button" class="of-ctrl" id="ofCloseBtn">✕</button>
          </div>
        </div>
        <div class="of-body">
          <div class="of-stage">
            <canvas id="r007OfCanvas"></canvas>
            <div class="of-notice" id="ofNotice">
              <span class="of-badge unavail">L2 ORDER BOOK UNAVAILABLE ($0)</span>
              <div style="max-width:440px;font-size:12px;color:#94a3b8;line-height:1.5">
                Exness MT5 returned <code>depth_levels=0</code> for JP225, Nasdaq, US30, USOil, and GBPUSD. Live CME/JPX L2 requires paid commercial licensing.
                No synthetic liquidity or fake clusters are generated.
              </div>
              <div class="of-group">
                <button type="button" class="of-ctrl active" id="ofJumpBtc">Open BTC Direct</button>
                <button type="button" class="of-ctrl" id="ofJumpPaxg">Open Gold PROXY</button>
              </div>
            </div>
          </div>
          <aside class="of-tape" id="ofTapePanel" hidden>
            <div class="of-tape-head"><span>Time & Sales</span><span id="ofDeltaBadge">Δ 0.0</span></div>
            <div class="of-tape-list" id="ofTapeList"></div>
          </aside>
        </div>
        <div class="of-foot">
          <span id="ofStatusTxt">DISCONNECTED</span>
          <input type="range" class="of-scrub" id="ofScrub" min="0" max="0" value="0">
          <span>Wheel: Zoom · Shift+Wheel: Y-Zoom · Drag: Pan · DblClick: Auto</span>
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
      this.noticeEl = panel.querySelector('#ofNotice');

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
        if (Number.isFinite(v) && v > 0) {
          this.bucket = v;
          this._rebuildFromTape();
          this.render();
        }
      });
      this.barSecEl.addEventListener('change', () => {
        this.barSec = Number.parseInt(this.barSecEl.value, 10) || 30;
        this._rebuildFromTape();
        this.render();
      });
      this.contrastEl.addEventListener('input', () => {
        this.intensity = Number.parseFloat(this.contrastEl.value) || 1.6;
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
      bindToggle('#ofTapeBtn', 'showTape', () => {
        this.tapePanel.hidden = !this.showTape;
        this.resize();
      });

      panel.querySelector('#ofAutoBtn').addEventListener('click', () => this.resetView());
      this.liveBtn.addEventListener('click', () => {
        this.replayIndex = -1; this.panCols = 0;
        this.scrubEl.value = String(Math.max(0, this.snapshots.length - 1));
        this.render();
      });
      panel.querySelector('#ofCloseBtn').addEventListener('click', () => this.toggle(false));
      panel.querySelector('#ofJumpBtc').addEventListener('click', () => this.switchFeed('btc_fut'));
      panel.querySelector('#ofJumpPaxg').addEventListener('click', () => this.switchFeed('paxg_spot'));
      this.scrubEl.addEventListener('input', () => {
        const idx = Number.parseInt(this.scrubEl.value, 10);
        this.replayIndex = idx >= this.snapshots.length - 1 ? -1 : Math.max(0, idx);
        this.render();
      });

      // Smooth Zoom (X + Y) & Drag Pan
      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.shiftKey) {
          this.priceSpanMult = Math.max(0.1, Math.min(6, this.priceSpanMult * Math.exp(e.deltaY * 0.0014)));
        } else if (this.viewMode === 'footprint') {
          const next = Math.round(this.zoomBars * Math.exp(e.deltaY * 0.0015));
          this.zoomBars = Math.max(2, Math.min(28, next === this.zoomBars ? (e.deltaY > 0 ? next + 1 : next - 1) : next));
        } else {
          const next = Math.round(this.zoomCols * Math.exp(e.deltaY * 0.0015));
          this.zoomCols = Math.max(15, Math.min(600, next));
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
          const colW = Math.max(2, (this.width - 180) / Math.max(1, this.zoomCols));
          this.panCols = Math.max(0, Math.min(Math.max(0, this.snapshots.length - 8), Math.round(this.drag.panCols + dx / colW)));
          this.priceOffset = this.drag.priceOffset + dy * (this.bucket * 0.14 * this.priceSpanMult);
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
      this.zoomBars = 10;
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

    _rebuildFromTape() {
      const savedTrades = [...this.rawTrades];
      this.clusters = [];
      this.bubbles = [];
      this.cvd = 0;
      this.totalBuyVol = 0;
      this.totalSellVol = 0;
      for (const tr of savedTrades) this._applyTradeToStructures(tr);
    }

    async switchFeed(feedId) {
      const cfg = FEED_CONFIG[feedId];
      if (!cfg) return;
      this.disconnect();
      this.feedId = feedId;
      this.feedSel.value = feedId;
      this.bucket = cfg.defaultBucket;
      this.bucketEl.value = String(cfg.defaultBucket);
      this.barSec = cfg.defaultBarSec;
      this.barSecEl.value = String(cfg.defaultBarSec);
      this.bids.clear(); this.asks.clear();
      this.snapshots = []; this.bubbles = []; this.clusters = []; this.tape = []; this.rawTrades = [];
      this.cvd = 0; this.totalBuyVol = 0; this.totalSellVol = 0;
      this.replayIndex = -1;
      this.resetView();
      this.noticeEl.classList.remove('show');
      this.badgeEl.className = `of-badge ${cfg.isProxy ? 'proxy' : 'direct'}`;
      this.badgeEl.textContent = cfg.badge;
      this.status = 'LOADING';
      this._updateStatus();

      try {
        // Load REST Depth Snapshot + last 1,000 REAL executed aggTrades in parallel!
        const [depthRes, tradesRes] = await Promise.all([
          fetch(cfg.restDepth, { cache: 'no-store' }),
          fetch(cfg.restTrades, { cache: 'no-store' }),
        ]);
        if (!depthRes.ok) throw new Error(`Depth HTTP ${depthRes.status}`);
        const snap = await depthRes.json();
        this.lastUpdateId = snap.lastUpdateId || 0;
        for (const [p, q] of snap.bids || []) { const qty = Number(q); if (qty > 0) this.bids.set(Number(p), qty); }
        for (const [p, q] of snap.asks || []) { const qty = Number(q); if (qty > 0) this.asks.set(Number(p), qty); }

        if (tradesRes.ok) {
          const rawList = await tradesRes.json();
          if (Array.isArray(rawList)) {
            for (const t of rawList) {
              const price = Number(t.p);
              const qty = Number(t.q);
              const ts = Number(t.T || Date.now());
              const isSell = Boolean(t.m);
              if (Number.isFinite(price) && Number.isFinite(qty) && qty > 0) {
                const tr = { ts, price, qty, isSell };
                this.rawTrades.push(tr);
                this._applyTradeToStructures(tr);
              }
            }
            this.tape = [...this.rawTrades].reverse().slice(0, MAX_TAPE);
          }
        }
        this._recordSnapshot();
        this._renderTape();
        this.render();
      } catch (err) {
        this.status = 'ERROR';
        this.error = err?.message || 'Load failed';
        this._updateStatus();
        return;
      }

      // Live L2 WebSocket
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

      // Live aggTrade WebSocket
      const wsT = new WebSocket(cfg.wsTrade);
      this.wsTrade = wsT;
      wsT.onmessage = (ev) => {
        try {
          const t = JSON.parse(ev.data);
          const price = Number(t.p);
          const qty = Number(t.q);
          if (!Number.isFinite(price) || !Number.isFinite(qty) || qty <= 0) return;
          const tr = { ts: Number(t.T || Date.now()), price, qty, isSell: Boolean(t.m) };
          this.rawTrades.push(tr);
          if (this.rawTrades.length > 2500) this.rawTrades.shift();
          this._applyTradeToStructures(tr);
          this.tape.unshift(tr);
          if (this.tape.length > MAX_TAPE) this.tape.pop();
          if (this.showTape) this._renderTape();
        } catch { /* ignore */ }
      };

      this.sampleTimer = setInterval(() => {
        if (!this.open || this.status !== 'LIVE') return;
        this._recordSnapshot();
        this.render();
      }, SAMPLE_MS);
    }

    _applyTradeToStructures({ ts, price, qty, isSell }) {
      const signed = isSell ? -qty : qty;
      this.cvd += signed;
      if (isSell) this.totalSellVol += qty;
      else this.totalBuyVol += qty;

      // Aggregate Bookmap bubble into 2-second time/price slices (clean, zero overlap!)
      const sliceMs = 2000;
      const bBucket = Math.floor(ts / sliceMs) * sliceMs;
      const bPrice = Math.floor(price / this.bucket) * this.bucket;
      const lastB = this.bubbles[this.bubbles.length - 1];
      if (lastB && lastB.sliceTs === bBucket && lastB.bPrice === bPrice && lastB.isSell === isSell) {
        lastB.qty += qty;
        lastB.price = price;
      } else {
        this.bubbles.push({ ts, sliceTs: bBucket, bPrice, price, qty, isSell });
        if (this.bubbles.length > MAX_BUBBLES) this.bubbles.shift();
      }

      // Footprint Cluster Bar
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

      let lvl = bar.levels.get(bPrice);
      if (!lvl) { lvl = { bid: 0, ask: 0 }; bar.levels.set(bPrice, lvl); }
      if (isSell) lvl.bid += qty;
      else lvl.ask += qty;
    }

    _renderTape() {
      if (!this.tapeList) return;
      const cfg = FEED_CONFIG[this.feedId] || FEED_CONFIG.btc_fut;
      const d = this.totalBuyVol - this.totalSellVol;
      if (this.deltaBadge) {
        this.deltaBadge.textContent = `Δ ${d >= 0 ? '+' : ''}${fmtVol(d)}`;
        this.deltaBadge.style.color = d >= 0 ? '#34d399' : '#f87171';
      }
      this.tapeList.innerHTML = this.tape.slice(0, 48).map((t) => {
        const big = t.qty >= 0.25;
        const cls = `of-tape-row ${t.isSell ? 'sell' : 'buy'}${big ? ' big' : ''}`;
        const tm = new Date(t.ts).toISOString().slice(11, 19);
        return `<div class="${cls}"><span>${t.price.toFixed(cfg.digits)}</span><span style="text-align:right">${t.qty.toFixed(3)}</span><span style="text-align:right;opacity:.55">${tm}</span></div>`;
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
      this.statusEl.textContent = `${mode}${this.error ? ` (${this.error})` : ''} · Bars ${this.clusters.length} · Trades ${this.rawTrades?.length || 0} · CVD ${this.cvd >= 0 ? '+' : ''}${fmtVol(this.cvd)}`;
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
      ctx.fillStyle = '#05070a';
      ctx.fillRect(0, 0, this.width, this.height);

      const domW = this.showDom ? 88 : 0;
      const axisW = 72;
      const cvdH = this.showCvd ? 80 : 0;
      const chartW = Math.max(100, this.width - domW - axisW);
      const chartH = Math.max(120, this.height - 22 - cvdH);

      const latestSnap = this.snapshots[this.snapshots.length - 1];
      const latestCluster = this.clusters[this.clusters.length - 1];
      const midRef = latestSnap?.mid ?? latestCluster?.close;
      if (midRef == null) return;

      // Determine Y-range cleanly for the active mode
      let lo, hi;
      if (this.viewMode === 'footprint' && this.clusters.length) {
        const vis = this.clusters.slice(-this.zoomBars);
        let mn = Infinity, mx = -Infinity;
        for (const b of vis) { if (b.low < mn) mn = b.low; if (b.high > mx) mx = b.high; }
        const span = Math.max(this.bucket * 8, (mx - mn) * 1.25) * this.priceSpanMult;
        const center = (mn + mx) / 2 + this.priceOffset;
        lo = center - span / 2;
        hi = center + span / 2;
      } else {
        const span = Math.max(this.bucket * 18, midRef * 0.0042) * this.priceSpanMult;
        lo = midRef - span + this.priceOffset;
        hi = midRef + span + this.priceOffset;
      }
      const pToY = (p) => ((hi - p) / Math.max(1e-6, hi - lo)) * chartH;

      // Subtle hairline price grid
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i += 1) {
        const y = (i / 8) * chartH;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(chartW, y); ctx.stroke();
      }

      if (this.viewMode === 'heatmap') {
        this._renderHeatmapMode(ctx, chartW, chartH, lo, hi, pToY);
      } else {
        this._renderFootprintMode(ctx, chartW, chartH, lo, hi, pToY);
      }

      // CVD Sub-Pane
      if (this.showCvd) {
        this._renderCvdPane(ctx, chartW, chartH, cvdH);
      }

      // Right-Edge Clean DOM Ladder
      if (this.showDom && latestSnap) {
        const domX = chartW;
        ctx.fillStyle = '#080b10';
        ctx.fillRect(domX, 0, domW, chartH);
        const rowH = Math.max(2, (this.bucket / Math.max(1e-6, hi - lo)) * chartH);
        let maxDom = 0;
        for (const [p, q] of latestSnap.levels) if (p >= lo && p <= hi && q > maxDom) maxDom = q;
        maxDom = maxDom || 1;
        for (const [p, q] of latestSnap.levels) {
          if (p < lo || p > hi) continue;
          const y = pToY(p + this.bucket);
          const bw = (q / maxDom) * (domW - 6);
          ctx.fillStyle = p < latestSnap.mid ? 'rgba(8,153,129,0.68)' : 'rgba(242,54,69,0.68)';
          ctx.fillRect(domX + 3, y, bw, Math.max(1.5, rowH - 0.5));
        }
      }

      // Price Axis
      const axX = chartW + domW;
      ctx.fillStyle = '#0c0f15';
      ctx.fillRect(axX, 0, axisW, this.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      ctx.moveTo(chartW, 0); ctx.lineTo(chartW, chartH);
      ctx.moveTo(axX, 0); ctx.lineTo(axX, this.height);
      ctx.stroke();

      ctx.fillStyle = '#7e879b';
      ctx.font = '10px ui-monospace, monospace';
      for (let i = 0; i <= 8; i += 1) {
        const ratio = i / 8;
        const y = 12 + ratio * (chartH - 24);
        ctx.fillText((hi - ratio * (hi - lo)).toFixed(cfg.digits), axX + 6, y + 3);
      }

      const midY = pToY(midRef);
      if (midY >= 0 && midY <= chartH) {
        ctx.fillStyle = '#2962ff';
        ctx.fillRect(axX + 2, midY - 9, axisW - 4, 18);
        ctx.fillStyle = '#fff';
        ctx.fillText(midRef.toFixed(cfg.digits), axX + 6, midY + 3);
      }

      // Hover Crosshair
      if (this.hover && this.hover.x <= chartW && this.hover.y <= chartH) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(this.hover.x, 0); ctx.lineTo(this.hover.x, chartH);
        ctx.moveTo(0, this.hover.y); ctx.lineTo(chartW, this.hover.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const hp = hi - (this.hover.y / Math.max(1, chartH)) * (hi - lo);
        ctx.fillStyle = '#1b202e';
        ctx.fillRect(axX + 2, this.hover.y - 9, axisW - 4, 18);
        ctx.fillStyle = '#fff';
        ctx.fillText(hp.toFixed(cfg.digits), axX + 6, this.hover.y + 3);
        ctx.restore();
      }

      // Footer stats
      if (latestSnap) {
        ctx.fillStyle = '#7e879b';
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(
          `Bid ${latestSnap.bid.toFixed(cfg.digits)} | Ask ${latestSnap.ask.toFixed(cfg.digits)} | Spread ${(latestSnap.ask - latestSnap.bid).toFixed(cfg.digits)} | Buy ${fmtVol(this.totalBuyVol)} | Sell ${fmtVol(this.totalSellVol)}`,
          10,
          this.height - 7
        );
      }
    }

    _renderHeatmapMode(ctx, chartW, chartH, lo, hi, pToY) {
      const endIdx = this.replayIndex >= 0
        ? Math.min(this.snapshots.length, this.replayIndex + 1)
        : Math.max(1, this.snapshots.length - this.panCols);
      const startIdx = Math.max(0, endIdx - this.zoomCols);
      const slice = this.snapshots.slice(startIdx, endIdx);
      if (!slice.length) return;

      const colW = chartW / Math.max(1, slice.length);
      const rowH = Math.max(2, (this.bucket / Math.max(1e-6, hi - lo)) * chartH);

      // ATAS 5% Upper Cut-Off scaling (prevents outlier washout!)
      const vals = [];
      for (const s of slice) {
        for (const [p, q] of s.levels) if (p >= lo && p <= hi && q > 0) vals.push(q);
      }
      vals.sort((a, b) => a - b);
      const cut95 = vals.length ? vals[Math.floor(vals.length * 0.95)] : 1;
      const refMax = Math.max(0.01, cut95 / Math.max(0.3, this.intensity * 0.65));

      for (let i = 0; i < slice.length; i += 1) {
        const s = slice[i];
        const x = i * colW;
        for (const [p, q] of s.levels) {
          if (p < lo || p > hi) continue;
          const col = bookmapHeat(q / refMax);
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.fillRect(x, pToY(p + this.bucket), colW + 0.5, rowH + 0.5);
        }
      }

      // Crisp mid-price step line
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      slice.forEach((s, i) => {
        const x = i * colW + colW * 0.5;
        const y = pToY(s.mid);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Authentic Bookmap Trade Bubbles (log-scaled translucent disks)
      if (this.showBubbles && slice.length > 0) {
        const tMin = slice[0].t - 60_000;
        const tMax = slice[slice.length - 1].t || tMin + 1;
        const tSpan = Math.max(1000, tMax - tMin);
        const visBubbles = this.bubbles.filter((b) => b.ts >= tMin && b.ts <= tMax && b.price >= lo && b.price <= hi && b.qty >= 0.03);
        const bVals = visBubbles.map((b) => b.qty).sort((a, b) => a - b);
        const bMed = bVals.length ? bVals[Math.floor(bVals.length * 0.5)] : 0.1;

        for (const b of visBubbles) {
          const x = ((b.ts - tMin) / tSpan) * chartW;
          const y = pToY(b.price);
          const r = Math.max(3, Math.min(18, 3 + Math.log1p(b.qty / Math.max(0.01, bMed)) * 5.2));
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = b.isSell ? 'rgba(239,68,68,0.42)' : 'rgba(16,185,129,0.42)';
          ctx.fill();
          ctx.strokeStyle = b.isSell ? 'rgba(248,113,113,0.9)' : 'rgba(52,211,153,0.9)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          if (r >= 9.5) {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 9px ui-monospace, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(fmtVol(b.qty), x, y + 3);
            ctx.textAlign = 'left';
          }
        }
      }
    }

    _renderFootprintMode(ctx, chartW, chartH, lo, hi, pToY) {
      const vis = this.clusters.slice(-this.zoomBars);
      if (!vis.length) return;
      const barSlot = chartW / Math.max(1, vis.length);
      const barPad = Math.max(4, Math.min(10, barSlot * 0.08));
      const barW = Math.max(36, barSlot - barPad * 2);
      const rowH = Math.max(12, Math.min(24, (this.bucket / Math.max(1e-6, hi - lo)) * chartH));

      // Global max cell vol for proportional shading
      let globalMax = 0;
      for (const b of vis) for (const lvl of b.levels.values()) globalMax = Math.max(globalMax, lvl.bid + lvl.ask);
      globalMax = globalMax || 1;

      vis.forEach((bar, i) => {
        const bx = i * barSlot + barPad;
        const isBull = bar.close >= bar.open;
        const yOpen = pToY(bar.open);
        const yClose = pToY(bar.close);
        const yHigh = pToY(bar.high);
        const yLow = pToY(bar.low);

        // Clean ATAS Left Candle Spine
        ctx.strokeStyle = isBull ? '#10b981' : '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx - 3, yHigh);
        ctx.lineTo(bx - 3, yLow);
        ctx.stroke();
        ctx.fillStyle = isBull ? '#10b981' : '#ef4444';
        ctx.fillRect(bx - 5, Math.min(yOpen, yClose), 4, Math.max(2, Math.abs(yClose - yOpen)));

        // Subtle Cluster Box Backdrop
        ctx.fillStyle = 'rgba(13,17,26,0.75)';
        ctx.fillRect(bx, yHigh, barW, Math.max(12, yLow - yHigh));

        // Find POC
        let pocPrice = null;
        let pocVol = -1;
        for (const [bp, lvl] of bar.levels) {
          const tv = lvl.bid + lvl.ask;
          if (tv > pocVol) { pocVol = tv; pocPrice = bp; }
        }

        ctx.font = '600 9.5px ui-monospace, monospace';
        for (const [bp, lvl] of bar.levels) {
          if (bp < lo || bp > hi) continue;
          const y = pToY(bp + this.bucket);
          const tv = lvl.bid + lvl.ask;
          const intensity = Math.min(1, (tv / globalMax) * this.intensity);
          const isBuyDom = lvl.ask >= lvl.bid;

          // Volume-proportion fill (ATAS signature!)
          ctx.fillStyle = isBuyDom
            ? `rgba(16,185,129,${0.08 + intensity * 0.42})`
            : `rgba(239,68,68,${0.08 + intensity * 0.42})`;
          ctx.fillRect(bx, y, barW, rowH - 1);

          // Center divider
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(bx + barW / 2, y, 1, rowH - 1);

          // Gold POC frame
          if (bp === pocPrice) {
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(bx, y, barW, rowH - 1);
          }

          // Text labels + 3:1 imbalance highlight
          if (barW >= 54 && rowH >= 11) {
            const buyImb = lvl.ask >= Math.max(0.05, lvl.bid * 3);
            const sellImb = lvl.bid >= Math.max(0.05, lvl.ask * 3);

            ctx.textAlign = 'right';
            ctx.fillStyle = sellImb ? '#ff6b6b' : '#cbd5e1';
            ctx.fillText(fmtVol(lvl.bid), bx + barW / 2 - 4, y + rowH - 3);

            ctx.textAlign = 'left';
            ctx.fillStyle = buyImb ? '#34d399' : '#cbd5e1';
            ctx.fillText(fmtVol(lvl.ask), bx + barW / 2 + 4, y + rowH - 3);
          }
        }
        ctx.textAlign = 'left';

        // Clean Footer Stats (Delta + Time)
        const footY = Math.min(chartH - 14, yLow + 14);
        ctx.font = 'bold 9.5px ui-monospace, monospace';
        ctx.fillStyle = bar.delta >= 0 ? '#34d399' : '#f87171';
        ctx.fillText(`Δ ${bar.delta >= 0 ? '+' : ''}${fmtVol(bar.delta)}`, bx + 2, footY);
        ctx.fillStyle = '#64748b';
        ctx.fillText(new Date(bar.startMs).toISOString().slice(14, 19), bx + barW - 32, footY);
      });

      // Overlay Bubbles in Footprint mode when toggled ON
      if (this.showBubbles && vis.length > 0) {
        const tMin = vis[0].startMs;
        const tMax = vis[vis.length - 1].startMs + this.barSec * 1000;
        const tSpan = Math.max(1000, tMax - tMin);
        for (const b of this.bubbles) {
          if (b.ts < tMin || b.ts > tMax || b.price < lo || b.price > hi || b.qty < 0.08) continue;
          const x = ((b.ts - tMin) / tSpan) * chartW;
          const y = pToY(b.price);
          const r = Math.max(3, Math.min(13, Math.log1p(b.qty * 3) * 5));
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = b.isSell ? 'rgba(239,68,68,0.28)' : 'rgba(16,185,129,0.28)';
          ctx.fill();
          ctx.strokeStyle = b.isSell ? 'rgba(248,113,113,0.7)' : 'rgba(52,211,153,0.7)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    _renderCvdPane(ctx, chartW, chartH, cvdH) {
      const top = chartH;
      ctx.fillStyle = '#070a0f';
      ctx.fillRect(0, top, chartW, cvdH);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(chartW, top); ctx.stroke();

      const pts = this.clusters.length >= 2 ? this.clusters : this.snapshots;
      if (pts.length < 2) return;
      let mn = Infinity, mx = -Infinity;
      for (const p of pts) { if (p.cvd < mn) mn = p.cvd; if (p.cvd > mx) mx = p.cvd; }
      const pad = (mx - mn) * 0.16 || 1;
      const toY = (v) => top + 16 + ((mx + pad - v) / (mx - mn + pad * 2)) * (cvdH - 22);
      const step = chartW / Math.max(1, pts.length - 1);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const x = i * step;
        const y = toY(p.cvd);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.fillText(`CVD  ${this.cvd >= 0 ? '+' : ''}${fmtVol(this.cvd)}`, 10, top + 13);
    }
  }

  function boot() {
    if (window.R007K17OrderFlow) return;
    window.R007K17OrderFlow = new OrderFlowSuite();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
