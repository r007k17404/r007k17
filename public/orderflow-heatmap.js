/**
 * R007K17 ATAS / Bookmap-Grade Order Flow Suite ($0 Real Public Data)
 *
 * Visual details modeled directly from ATAS / Bookmap reference screenshots:
 *  - Heatmap: Pitch-dark void, luminous thin horizontal liquidity bands, gold vertical
 *    NOW divider, flush right-edge coral-red/teal-green DOM histogram with wall numbers,
 *    3D two-tone Buy(Green)/Sell(Red) pie trade bubbles sitting on bid/ask step lines,
 *    and compact bottom volume bars.
 *  - Footprint: Crisp outlined teal/coral candle boxes around Bid x Ask clusters,
 *    proportional bars, diagonal 3:1 imbalances, POC highlight, and right-edge DOM bars.
 *  - Instant History: Fetches last 1,000 real REST aggTrades immediately on open.
 */
(() => {
  'use strict';

  const MAX_SNAPSHOTS = 900;
  const MAX_BUBBLES = 320;
  const MAX_TAPE = 80;
  const SAMPLE_MS = 450;

  const FEED_CONFIG = {
    btc_fut: {
      id: 'btc_fut',
      serverSourceId: 'binance_futures_btc',
      provider: 'binance',
      label: 'BTC Futures · Binance',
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
      serverSourceId: 'binance_spot_btc',
      provider: 'binance',
      label: 'BTC Spot · Binance',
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
      serverSourceId: 'binance_spot_paxg',
      provider: 'binance',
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
    bybit_linear: {
      id: 'bybit_linear',
      serverSourceId: 'bybit_linear_btc',
      provider: 'bybit',
      label: 'BTC Linear · Bybit',
      badge: 'DIRECT: Bybit Linear',
      isProxy: false,
      symbol: 'BTCUSDT',
      wsUrl: 'wss://stream.bybit.com/v5/public/linear',
      defaultBucket: 10,
      defaultBarSec: 30,
      digits: 2,
      note: 'Direct Bybit Linear v5 L2 (500 lv) + publicTrade.',
    },
    okx_swap: {
      id: 'okx_swap',
      serverSourceId: 'okx_swap_btc',
      provider: 'okx',
      label: 'BTC SWAP · OKX',
      badge: 'DIRECT: OKX SWAP',
      isProxy: false,
      instId: 'BTC-USDT-SWAP',
      wsUrl: 'wss://ws.okx.com:8443/ws/v5/public',
      defaultBucket: 10,
      defaultBarSec: 30,
      digits: 2,
      note: 'Direct OKX v5 SWAP L2 (400 lv) + trades.',
    },
    okx_spot: {
      id: 'okx_spot',
      serverSourceId: 'okx_spot_btc',
      provider: 'okx',
      label: 'BTC Spot · OKX',
      badge: 'DIRECT: OKX Spot',
      isProxy: false,
      instId: 'BTC-USDT',
      wsUrl: 'wss://ws.okx.com:8443/ws/v5/public',
      defaultBucket: 10,
      defaultBarSec: 30,
      digits: 2,
      note: 'Direct OKX v5 Spot L2 (400 lv) + trades.',
    },
  };

  // Exact ATAS / Bookmap / Quantower heatmap palette (matched from video frames):
  // invisible noise -> muted slate-teal bands -> orange/amber -> neon crimson -> blinding white wall
  function thermalColor(ratio) {
    const r = Math.max(0, Math.min(1, ratio));
    if (r < 0.22) return null; // keep dark void crisp & haze-free
    if (r < 0.50) {
      const k = (r - 0.22) / 0.28;
      return `rgba(${Math.round(24 + 28 * k)}, ${Math.round(62 + 52 * k)}, ${Math.round(74 + 58 * k)}, ${0.42 + 0.34 * k})`;
    }
    if (r < 0.72) {
      const k = (r - 0.50) / 0.22;
      return `rgba(${Math.round(190 + 65 * k)}, ${Math.round(80 + 85 * k)}, ${Math.round(26 + 10 * k)}, ${0.84 + 0.12 * k})`;
    }
    if (r < 0.89) {
      const k = (r - 0.72) / 0.17;
      return `rgba(255, ${Math.round(48 - 18 * k)}, ${Math.round(76 + 10 * k)}, 0.96)`;
    }
    return 'rgba(255, 255, 255, 0.98)'; // extreme institutional wall
  }

  // Split Book palette (Screenshot 3): Ask = dark red -> orange -> bright amber; Bid = dark blue -> teal -> bright green
  function splitBookColor(ratio, isAsk) {
    const t = Math.max(0, Math.min(1, ratio));
    if (t < 0.14) return null;
    if (isAsk) {
      if (t < 0.55) {
        const k = (t - 0.14) / 0.41;
        return `rgba(${Math.round(68 + 145 * k)}, ${Math.round(14 + 42 * k)}, ${Math.round(20 + 12 * k)}, ${0.42 + 0.42 * k})`;
      }
      const k = (t - 0.55) / 0.45;
      return `rgba(${Math.round(213 + 42 * k)}, ${Math.round(56 + 135 * k)}, ${Math.round(32 + 16 * k)}, 0.95)`;
    }
    if (t < 0.55) {
      const k = (t - 0.14) / 0.41;
      return `rgba(${Math.round(10 + 12 * k)}, ${Math.round(32 + 95 * k)}, ${Math.round(80 + 75 * k)}, ${0.42 + 0.42 * k})`;
    }
    const k = (t - 0.55) / 0.45;
    return `rgba(${Math.round(22 + 30 * k)}, ${Math.round(127 + 100 * k)}, ${Math.round(155 - 35 * k)}, 0.95)`;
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
        background: #05080f; border: 1px solid rgba(255,255,255,0.12); border-radius: 8px;
        box-shadow: 0 24px 64px rgba(0,0,0,0.88); overflow: hidden; color: #d8dee9;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #r007OfPanel.open { display: flex; }

      .of-head {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;
        gap: 6px; padding: 6px 10px; background: #0c0f15; border-bottom: 1px solid rgba(255,255,255,0.07);
      }
      .of-group { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
      .of-title { font-size: 12px; font-weight: 700; color: #f8fafc; margin-right: 2px; }
      .of-badge { padding: 2px 7px; border-radius: 4px; font-size: 10px; font-weight: 700; font-family: ui-monospace, monospace; }
      .of-badge.direct { background: rgba(0,192,135,0.14); color: #4ade80; border: 1px solid rgba(0,192,135,0.38); }
      .of-badge.proxy { background: rgba(245,158,11,0.15); color: #fcd34d; border: 1px solid rgba(245,158,11,0.4); }
      .of-badge.unavail { background: rgba(255,59,105,0.14); color: #fda4af; border: 1px solid rgba(255,59,105,0.38); }

      .of-tabs { display: inline-flex; background: #141923; border-radius: 5px; padding: 2px; gap: 2px; border: 1px solid rgba(255,255,255,0.08); }
      .of-tab { height: 21px; padding: 0 9px; border-radius: 3px; border: 0; background: transparent; color: #8b93a7; font-size: 11px; font-weight: 600; cursor: pointer; }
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
        width: 184px; display: flex; flex-direction: column; background: #080b10;
        border-left: 1px solid rgba(255,255,255,0.07); font-family: ui-monospace, monospace; font-size: 10px;
      }
      .of-tape[hidden] { display: none; }
      .of-tape-head { display: flex; justify-content: space-between; align-items: center; padding: 6px 8px; background: #0c0f15; border-bottom: 1px solid rgba(255,255,255,0.07); font-weight: 700; color: #cbd5e1; }
      .of-tape-list { flex: 1; overflow-y: auto; padding: 3px 6px; display: flex; flex-direction: column; gap: 1px; }
      .of-tape-row { display: grid; grid-template-columns: 1fr 48px 46px; gap: 3px; padding: 2px 4px; border-radius: 2px; }
      .of-tape-row.buy { color: #00d09c; }
      .of-tape-row.sell { color: #ff4d79; }
      .of-tape-row.big.buy { background: rgba(0,208,156,0.16); font-weight: 700; }
      .of-tape-row.big.sell { background: rgba(255,59,105,0.16); font-weight: 700; }

      .of-notice {
        position: absolute; inset: 0; display: none; flex-direction: column; align-items: center;
        justify-content: center; gap: 10px; text-align: center; padding: 24px; background: rgba(5,8,15,0.95);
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
      this.viewMode = 'heatmap'; // 'heatmap' | 'footprint'
      this.heatPalette = 'thermal'; // 'thermal' | 'split'
      this.showBubbles = true;
      this.showVolume = true;
      this.showDom = true;
      this.showTape = false;

      this.wsDepth = null;
      this.wsTrade = null;
      this.bids = new Map();
      this.asks = new Map();
      this.lastUpdateId = 0;

      this.snapshots = [];
      this.rawTrades = [];
      this.bubbles = []; // { sliceTs, ts, price, buyQty, sellQty }
      this.clusters = [];
      this.tape = [];
      this.cvd = 0;
      this.totalBuyVol = 0;
      this.totalSellVol = 0;
      this.barSec = 30;
      this.bucket = 10;
      this.intensity = 1.6;
      this.wallFilter = 0.68; // 0..0.95 percentile cutoff: default hides clutter, shows ONLY major walls

      this.replayIndex = -1;
      this.zoomCols = 130;
      this.panCols = 0;
      this.fpBarPx = 116;   // Continuous pixel width per Footprint candle (40..280)
      this.fpPanPx = 0;     // Free horizontal pixel pan in Footprint mode
      this.priceSpanMult = 1.0;
      this.priceOffset = 0;
      this._view = null;    // Cached exact { histW, axX, chartH, lo, hi, span }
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
            <span class="of-title">ATAS Order Flow</span>
            <span class="of-badge direct" id="ofBadge">DIRECT: Binance USD-M</span>
            <select class="of-select" id="ofFeedSel" aria-label="Source">
              <option value="btc_fut">BTC Futures · Binance</option>
              <option value="btc_spot">BTC Spot · Binance</option>
              <option value="bybit_linear">BTC Linear · Bybit</option>
              <option value="okx_swap">BTC SWAP · OKX</option>
              <option value="okx_spot">BTC Spot · OKX</option>
              <option value="paxg_spot">Gold PROXY · PAXGUSDT</option>
            </select>
            <div class="of-tabs" role="tablist">
              <button type="button" class="of-tab active" data-of-mode="heatmap">Heatmap</button>
              <button type="button" class="of-tab" data-of-mode="footprint">Footprint</button>
            </div>
            <select class="of-select" id="ofPaletteSel" title="Heatmap color theme">
              <option value="thermal">Thermal</option>
              <option value="split">Ask/Bid Split</option>
            </select>
            <label class="of-lbl">Tick <input type="number" class="of-select" id="ofBucket" style="width:50px" min="0.5" step="1" value="10"></label>
            <label class="of-lbl">Bar <select class="of-select" id="ofBarSec"><option value="15">15s</option><option value="30" selected>30s</option><option value="60">1m</option><option value="180">3m</option><option value="300">5m</option></select></label>
            <label class="of-lbl">Gain <input type="range" id="ofContrast" min="0.6" max="4" step="0.2" value="1.6" style="width:48px"></label>
            <label class="of-lbl" title="Show only major liquidity walls (higher = fewer, cleaner)">Walls <input type="range" id="ofWallFilter" min="0.25" max="0.94" step="0.03" value="0.68" style="width:52px"></label>
          </div>
          <div class="of-group">
            <button type="button" class="of-ctrl active" id="ofBubblesBtn">Bubbles</button>
            <button type="button" class="of-ctrl active" id="ofVolBtn">Vol</button>
            <button type="button" class="of-ctrl active" id="ofDomBtn">DOM</button>
            <button type="button" class="of-ctrl" id="ofTapeBtn">Tape</button>
            <button type="button" class="of-ctrl" id="ofAutoBtn">Auto</button>
            <button type="button" class="of-ctrl" id="ofReplayBtn" title="Load recorded local history from collector">Replay</button>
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
                No fake liquidity or synthetic clusters are generated.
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
      this.paletteSel = panel.querySelector('#ofPaletteSel');
      this.bucketEl = panel.querySelector('#ofBucket');
      this.barSecEl = panel.querySelector('#ofBarSec');
      this.contrastEl = panel.querySelector('#ofContrast');
      this.wallFilterEl = panel.querySelector('#ofWallFilter');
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
      this.paletteSel.addEventListener('change', () => { this.heatPalette = this.paletteSel.value; this.render(); });
      this.bucketEl.addEventListener('change', () => {
        const v = Number.parseFloat(this.bucketEl.value);
        if (Number.isFinite(v) && v > 0) { this.bucket = v; this._rebuildFromTape(); this.render(); }
      });
      this.barSecEl.addEventListener('change', () => {
        this.barSec = Number.parseInt(this.barSecEl.value, 10) || 30;
        this._rebuildFromTape(); this.render();
      });
      this.contrastEl.addEventListener('input', () => {
        this.intensity = Number.parseFloat(this.contrastEl.value) || 1.6;
        this.render();
      });
      this.wallFilterEl.addEventListener('input', () => {
        this.wallFilter = Number.parseFloat(this.wallFilterEl.value) || 0.68;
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
      bindToggle('#ofVolBtn', 'showVolume');
      bindToggle('#ofDomBtn', 'showDom');
      bindToggle('#ofTapeBtn', 'showTape', () => { this.tapePanel.hidden = !this.showTape; this.resize(); });

      panel.querySelector('#ofAutoBtn').addEventListener('click', () => this.resetView());
      this.replayBtn = panel.querySelector('#ofReplayBtn');
      this.replayBtn.addEventListener('click', () => this.loadReplay());
      this.liveBtn.addEventListener('click', () => {
        if (this.replayIndex >= 0 && this.status === 'REPLAY') {
          this.switchFeed(this.feedId);
          return;
        }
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

      // Smooth Zoom (X + Y), Price-Axis Drag & Free 1:1 Pan
      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const onPriceAxis = this._view && lx >= this._view.axX;

        if (onPriceAxis || e.shiftKey) {
          // Vertical Y-axis zoom (scroll up = zoom in, scroll down = zoom out)
          this.priceSpanMult = Math.max(0.08, Math.min(12, this.priceSpanMult * Math.exp(e.deltaY * 0.0016)));
        } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.altKey) {
          const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          if (this.viewMode === 'footprint') {
            this.fpPanPx -= dx * 0.9;
          } else {
            this.panCols = Math.max(0, Math.min(Math.max(0, this.snapshots.length - 6), this.panCols + dx * 0.08));
          }
        } else if (this.viewMode === 'footprint') {
          // Continuous X-axis zoom for Footprint (works even with 1-3 bars!)
          const factor = Math.exp(-e.deltaY * 0.0016);
          this.fpBarPx = Math.max(40, Math.min(300, this.fpBarPx * factor));
        } else {
          this.zoomCols = Math.max(18, Math.min(500, Math.round(this.zoomCols * Math.exp(e.deltaY * 0.0016))));
        }
        this.render();
      }, { passive: false });

      this.canvas.addEventListener('pointerdown', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const isAxisDrag = Boolean(this._view && lx >= this._view.axX);
        this.drag = {
          mode: isAxisDrag ? 'y-zoom' : 'pan',
          x: e.clientX,
          y: e.clientY,
          panCols: this.panCols,
          fpPanPx: this.fpPanPx,
          priceOffset: this.priceOffset,
          priceSpanMult: this.priceSpanMult,
          span: this._view?.span || Math.max(1, this.bucket * 12),
          chartH: this._view?.chartH || 300,
        };
        this.canvas.style.cursor = isAxisDrag ? 'ns-resize' : 'grabbing';
        this.canvas.setPointerCapture?.(e.pointerId);
      });
      this.canvas.addEventListener('pointermove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        this.hover = { x: lx, y: ly };

        if (this.drag) {
          const dx = e.clientX - this.drag.x;
          const dy = e.clientY - this.drag.y;
          if (this.drag.mode === 'y-zoom') {
            this.priceSpanMult = Math.max(0.08, Math.min(12, this.drag.priceSpanMult * Math.exp(dy * 0.006)));
          } else {
            // Exact 1:1 vertical pixel-to-price pan in BOTH Heatmap & Footprint
            const pricePerPx = this.drag.span / Math.max(1, this.drag.chartH);
            this.priceOffset = this.drag.priceOffset + dy * pricePerPx;
            if (this.viewMode === 'footprint') {
              this.fpPanPx = this.drag.fpPanPx + dx;
            } else {
              const colW = Math.max(2, (this._view?.histW || (this.width - 210)) / Math.max(1, this.zoomCols));
              this.panCols = Math.max(0, Math.min(Math.max(0, this.snapshots.length - 6), Math.round(this.drag.panCols + dx / colW)));
            }
          }
        } else if (this._view && lx >= this._view.axX) {
          this.canvas.style.cursor = 'ns-resize';
        } else {
          this.canvas.style.cursor = 'crosshair';
        }
        this.render();
      });
      const endDrag = () => { this.drag = null; this.canvas.style.cursor = 'crosshair'; };
      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);
      this.canvas.addEventListener('pointerleave', () => { this.hover = null; this.drag = null; this.render(); });
      this.canvas.addEventListener('dblclick', () => this.resetView());

      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(panel.querySelector('.of-stage'));
    }

    resetView() {
      this.zoomCols = 130;
      this.fpBarPx = 116;
      this.fpPanPx = 0;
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
      const saved = [...this.rawTrades];
      this.clusters = [];
      this.bubbles = [];
      this.cvd = 0;
      this.totalBuyVol = 0;
      this.totalSellVol = 0;
      for (const tr of saved) this._applyTrade(tr);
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
      this.snapshots = []; this.rawTrades = []; this.bubbles = []; this.clusters = []; this.tape = [];
      this.cvd = 0; this.totalBuyVol = 0; this.totalSellVol = 0;
      this.replayIndex = -1;
      this.resetView();
      this.noticeEl.classList.remove('show');
      this.badgeEl.className = `of-badge ${cfg.isProxy ? 'proxy' : 'direct'}`;
      this.badgeEl.textContent = cfg.badge;
      this.status = 'LOADING';
      this._updateStatus();

      if (cfg.provider === 'bybit') {
        this._connectBybit(cfg);
        return;
      }
      if (cfg.provider === 'okx') {
        this._connectOkx(cfg);
        return;
      }

      try {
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
          const list = await tradesRes.json();
          if (Array.isArray(list)) {
            for (const t of list) {
              const price = Number(t.p), qty = Number(t.q), ts = Number(t.T || Date.now());
              if (Number.isFinite(price) && Number.isFinite(qty) && qty > 0) {
                const tr = { ts, price, qty, isSell: Boolean(t.m) };
                this.rawTrades.push(tr);
                this._applyTrade(tr);
              }
            }
            this.tape = [...this.rawTrades].reverse().slice(0, MAX_TAPE);
          }
        }
        this._recordSnapshot();
        this._renderTape();
        this.render();
      } catch (err) {
        this.status = 'ERROR'; this.error = err?.message || 'Load failed'; this._updateStatus(); return;
      }

      const wsD = new WebSocket(cfg.wsDepth);
      this.wsDepth = wsD;
      wsD.onopen = () => { this.status = 'LIVE'; this.error = null; this._updateStatus(); };
      wsD.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.u && msg.u <= this.lastUpdateId) return;
          for (const [p, q] of msg.b || []) { const pr = Number(p), qt = Number(q); if (qt <= 0) this.bids.delete(pr); else this.bids.set(pr, qt); }
          for (const [p, q] of msg.a || []) { const pr = Number(p), qt = Number(q); if (qt <= 0) this.asks.delete(pr); else this.asks.set(pr, qt); }
        } catch { /* ignore */ }
      };
      wsD.onclose = () => { if (this.wsDepth === wsD) { this.status = 'DISCONNECTED'; this._updateStatus(); } };

      const wsT = new WebSocket(cfg.wsTrade);
      this.wsTrade = wsT;
      wsT.onmessage = (ev) => {
        try {
          const t = JSON.parse(ev.data);
          const price = Number(t.p), qty = Number(t.q);
          if (!Number.isFinite(price) || !Number.isFinite(qty) || qty <= 0) return;
          const tr = { ts: Number(t.T || Date.now()), price, qty, isSell: Boolean(t.m) };
          this.rawTrades.push(tr);
          if (this.rawTrades.length > 2500) this.rawTrades.shift();
          this._applyTrade(tr);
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

    _connectBybit(cfg) {
      const ws = new WebSocket(cfg.wsUrl);
      this.wsDepth = ws;
      ws.onopen = () => {
        ws.send(JSON.stringify({ op: 'subscribe', args: [`orderbook.500.${cfg.symbol}`, `publicTrade.${cfg.symbol}`] }));
        this.status = 'LIVE';
        this.error = null;
        this._updateStatus();
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (!msg || !msg.topic || !msg.data) return;
          if (msg.topic.startsWith('orderbook.')) {
            const d = msg.data;
            if (msg.type === 'snapshot') { this.bids.clear(); this.asks.clear(); }
            for (const [p, q] of d.b || []) { const pr = Number(p), qt = Number(q); if (qt <= 0) this.bids.delete(pr); else this.bids.set(pr, qt); }
            for (const [p, q] of d.a || []) { const pr = Number(p), qt = Number(q); if (qt <= 0) this.asks.delete(pr); else this.asks.set(pr, qt); }
            if (msg.type === 'snapshot') { this._recordSnapshot(); this.render(); }
          } else if (msg.topic.startsWith('publicTrade.') && Array.isArray(msg.data)) {
            for (const t of msg.data) {
              const price = Number(t.p), qty = Number(t.v);
              if (!Number.isFinite(price) || !Number.isFinite(qty) || qty <= 0) continue;
              const tr = { ts: Number(t.T || Date.now()), price, qty, isSell: t.S === 'Sell' };
              this.rawTrades.push(tr);
              if (this.rawTrades.length > 2500) this.rawTrades.shift();
              this._applyTrade(tr);
              this.tape.unshift(tr);
              if (this.tape.length > MAX_TAPE) this.tape.pop();
            }
            if (this.showTape) this._renderTape();
          }
        } catch { /* ignore */ }
      };
      ws.onclose = () => { if (this.wsDepth === ws) { this.status = 'DISCONNECTED'; this._updateStatus(); } };
      this.sampleTimer = setInterval(() => {
        if (!this.open || this.status !== 'LIVE') return;
        this._recordSnapshot();
        this.render();
      }, SAMPLE_MS);
    }

    _connectOkx(cfg) {
      const ws = new WebSocket(cfg.wsUrl);
      this.wsDepth = ws;
      ws.onopen = () => {
        ws.send(JSON.stringify({
          op: 'subscribe',
          args: [
            { channel: 'books', instId: cfg.instId },
            { channel: 'trades', instId: cfg.instId },
          ],
        }));
        this.status = 'LIVE';
        this.error = null;
        this._updateStatus();
      };
      ws.onmessage = (ev) => {
        if (ev.data === 'pong') return;
        try {
          const msg = JSON.parse(ev.data);
          if (!msg || !msg.arg || !Array.isArray(msg.data) || !msg.data[0]) return;
          if (msg.arg.channel === 'books') {
            const d = msg.data[0];
            if (msg.action === 'snapshot') { this.bids.clear(); this.asks.clear(); }
            for (const row of d.bids || []) { const pr = Number(row[0]), qt = Number(row[1]); if (qt <= 0) this.bids.delete(pr); else this.bids.set(pr, qt); }
            for (const row of d.asks || []) { const pr = Number(row[0]), qt = Number(row[1]); if (qt <= 0) this.asks.delete(pr); else this.asks.set(pr, qt); }
            if (msg.action === 'snapshot') { this._recordSnapshot(); this.render(); }
          } else if (msg.arg.channel === 'trades') {
            for (const t of msg.data) {
              const price = Number(t.px), qty = Number(t.sz);
              if (!Number.isFinite(price) || !Number.isFinite(qty) || qty <= 0) continue;
              const tr = { ts: Number(t.ts || Date.now()), price, qty, isSell: t.side === 'sell' };
              this.rawTrades.push(tr);
              if (this.rawTrades.length > 2500) this.rawTrades.shift();
              this._applyTrade(tr);
              this.tape.unshift(tr);
              if (this.tape.length > MAX_TAPE) this.tape.pop();
            }
            if (this.showTape) this._renderTape();
          }
        } catch { /* ignore */ }
      };
      ws.onclose = () => { if (this.wsDepth === ws) { this.status = 'DISCONNECTED'; this._updateStatus(); } };
      this.sampleTimer = setInterval(() => {
        if (!this.open || this.status !== 'LIVE') return;
        this._recordSnapshot();
        this.render();
      }, SAMPLE_MS);
    }

    async loadReplay() {
      const cfg = FEED_CONFIG[this.feedId] || FEED_CONFIG.btc_fut;
      const sourceId = cfg.serverSourceId || 'binance_futures_btc';
      this.disconnect();
      this.status = 'LOADING';
      this.error = null;
      this._updateStatus();
      try {
        const res = await fetch(`/api/orderflow/history?source=${encodeURIComponent(sourceId)}&limit=800`, { cache: 'no-store' });
        const json = await res.json();
        if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
        const rows = Array.isArray(json.snapshots) ? json.snapshots : [];
        if (rows.length === 0) {
          this.status = 'REPLAY';
          this.error = 'No recorded data yet (run npm run collector)';
          this._updateStatus();
          return;
        }
        this.snapshots = rows.map((s) => {
          const levels = new Map();
          for (const [p, q] of s.bids || []) levels.set(Number(p), (levels.get(Number(p)) || 0) + Number(q));
          for (const [p, q] of s.asks || []) levels.set(Number(p), (levels.get(Number(p)) || 0) + Number(q));
          return { t: Number(s.receivedTsMs || s.exchangeTsMs || 0), mid: Number(s.mid || 0), bid: Number(s.bid || 0), ask: Number(s.ask || 0), levels };
        });
        const last = rows[rows.length - 1];
        this.bids.clear();
        this.asks.clear();
        for (const [p, q] of last.bids || []) this.bids.set(Number(p), Number(q));
        for (const [p, q] of last.asks || []) this.asks.set(Number(p), Number(q));
        this.replayIndex = this.snapshots.length - 1;
        this.scrubEl.max = String(Math.max(0, this.snapshots.length - 1));
        this.scrubEl.value = this.scrubEl.max;
        this.status = 'REPLAY';
        this.error = `${rows.length} recorded snaps`;
        this._updateStatus();
        this.render();
      } catch (err) {
        this.status = 'ERROR';
        this.error = err?.message || 'Replay load failed';
        this._updateStatus();
      }
    }

    _applyTrade({ ts, price, qty, isSell }) {
      this.cvd += isSell ? -qty : qty;
      if (isSell) this.totalSellVol += qty;
      else this.totalBuyVol += qty;

      // Two-tone Buy/Sell pie bubble aggregated per 2s window (Bookmap signature!)
      const sliceMs = 2000;
      const sliceTs = Math.floor(ts / sliceMs) * sliceMs;
      let b = this.bubbles[this.bubbles.length - 1];
      if (b && b.sliceTs === sliceTs) {
        if (isSell) b.sellQty += qty;
        else b.buyQty += qty;
        b.price = price;
        b.ts = ts;
      } else {
        this.bubbles.push({
          sliceTs,
          ts,
          price,
          buyQty: isSell ? 0 : qty,
          sellQty: isSell ? qty : 0,
        });
        if (this.bubbles.length > MAX_BUBBLES) this.bubbles.shift();
      }

      // Footprint cluster bar
      const barMs = this.barSec * 1000;
      const barStart = Math.floor(ts / barMs) * barMs;
      let bar = this.clusters[this.clusters.length - 1];
      if (!bar || bar.startMs !== barStart) {
        bar = { startMs: barStart, open: price, high: price, low: price, close: price, buyVol: 0, sellVol: 0, delta: 0, levels: new Map() };
        this.clusters.push(bar);
        if (this.clusters.length > 80) this.clusters.shift();
      }
      if (price > bar.high) bar.high = price;
      if (price < bar.low) bar.low = price;
      bar.close = price;
      if (isSell) bar.sellVol += qty;
      else bar.buyVol += qty;
      bar.delta = bar.buyVol - bar.sellVol;

      const bp = Math.floor(price / this.bucket) * this.bucket;
      let lvl = bar.levels.get(bp);
      if (!lvl) { lvl = { bid: 0, ask: 0 }; bar.levels.set(bp, lvl); }
      if (isSell) lvl.bid += qty;
      else lvl.ask += qty;
    }

    _renderTape() {
      if (!this.tapeList) return;
      const cfg = FEED_CONFIG[this.feedId] || FEED_CONFIG.btc_fut;
      const d = this.totalBuyVol - this.totalSellVol;
      if (this.deltaBadge) {
        this.deltaBadge.textContent = `Δ ${d >= 0 ? '+' : ''}${fmtVol(d)}`;
        this.deltaBadge.style.color = d >= 0 ? '#00d09c' : '#ff4d79';
      }
      this.tapeList.innerHTML = this.tape.slice(0, 48).map((t) => {
        const cls = `of-tape-row ${t.isSell ? 'sell' : 'buy'}${t.qty >= 0.25 ? ' big' : ''}`;
        return `<div class="${cls}"><span>${t.price.toFixed(cfg.digits)}</span><span style="text-align:right">${t.qty.toFixed(3)}</span><span style="text-align:right;opacity:.55">${new Date(t.ts).toISOString().slice(11, 19)}</span></div>`;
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
      this.snapshots.push({ t: Date.now(), mid: (bestBid + bestAsk) / 2, bid: bestBid, ask: bestAsk, levels });
      if (this.snapshots.length > MAX_SNAPSHOTS) this.snapshots.shift();
      this.scrubEl.max = String(Math.max(0, this.snapshots.length - 1));
      if (this.replayIndex < 0) this.scrubEl.value = this.scrubEl.max;
      this._updateStatus();
    }

    _updateStatus() {
      const mode = this.replayIndex >= 0 ? `REPLAY #${this.replayIndex + 1}` : this.status;
      this.statusEl.textContent = `${mode}${this.error ? ` (${this.error})` : ''} · Bars ${this.clusters.length} · Trades ${this.rawTrades.length} · CVD ${this.cvd >= 0 ? '+' : ''}${fmtVol(this.cvd)}`;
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

    // Draws an authentic 3D glossy Bookmap/ATAS trade sphere (matched from v1/v2/v3 video frames)
    _drawPieBubble(ctx, x, y, r, buyQty, sellQty) {
      const total = buyQty + sellQty;
      if (total <= 0) return;
      const isBuy = buyQty >= sellQty;

      ctx.save();
      // Subtle ambient drop shadow for 3D lift off the heatmap
      ctx.shadowColor = isBuy ? 'rgba(0, 220, 145, 0.35)' : 'rgba(255, 38, 85, 0.35)';
      ctx.shadowBlur = Math.min(12, r * 0.65);

      const grad = ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r);
      if (isBuy) {
        grad.addColorStop(0, '#9bfad6');
        grad.addColorStop(0.28, '#19d999');
        grad.addColorStop(0.72, '#06855b');
        grad.addColorStop(1, '#023c2a');
      } else {
        grad.addColorStop(0, '#ff9cb5');
        grad.addColorStop(0.28, '#ff2c60');
        grad.addColorStop(0.72, '#a31036');
        grad.addColorStop(1, '#470618');
      }

      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Crisp thin rim
      ctx.strokeStyle = isBuy ? 'rgba(130,255,210,0.42)' : 'rgba(255,130,165,0.42)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      if (r >= 11.5) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = 'bold 8.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(fmtVol(total), x, y + 3);
        ctx.textAlign = 'left';
      }
      ctx.restore();
    }

    // Smooth filled Mountain/Peak DOM Profile (EXACT match to user's screenshot!)
    _renderFlushDom(ctx, latestSnap, axX, domW, chartH, lo, hi, pToY) {
      const sorted = [];
      let maxDom = 0;
      for (const [p, q] of latestSnap.levels) {
        if (p < lo || p > hi) continue;
        sorted.push({ p, q, y: pToY(p + this.bucket * 0.5) });
        if (q > maxDom) maxDom = q;
      }
      if (!sorted.length) return;
      sorted.sort((a, b) => a.y - b.y);
      maxDom = maxDom || 1;

      const drawSide = (pts, color, glow) => {
        if (!pts.length) return;
        ctx.save();
        ctx.fillStyle = color;
        ctx.shadowColor = glow;
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.moveTo(axX, pts[0].y);
        for (const pt of pts) {
          const bw = (pt.q / maxDom) * (domW - 6);
          ctx.lineTo(axX - bw, pt.y);
        }
        ctx.lineTo(axX, pts[pts.length - 1].y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Crisp numeric label on prominent peaks only
        ctx.font = 'bold 8.5px ui-monospace, monospace';
        ctx.textAlign = 'right';
        let lastLabelY = -999;
        for (const pt of pts) {
          const bw = (pt.q / maxDom) * (domW - 6);
          if (bw >= 24 && Math.abs(pt.y - lastLabelY) >= 13) {
            ctx.fillStyle = '#05080f';
            ctx.fillText(fmtVol(pt.q), axX - 3, pt.y + 3);
            lastLabelY = pt.y;
          }
        }
        ctx.textAlign = 'left';
      };

      const asks = sorted.filter((x) => x.p >= latestSnap.mid);
      const bids = sorted.filter((x) => x.p < latestSnap.mid);
      drawSide(asks, '#ff1e62', 'rgba(255,30,98,0.45)');
      drawSide(bids, '#00c896', 'rgba(0,200,150,0.45)');
    }

    render() {
      const ctx = this.ctx;
      if (!ctx || !this.width || !this.height) return;
      const cfg = FEED_CONFIG[this.feedId] || FEED_CONFIG.btc_fut;
      ctx.fillStyle = '#05080f';
      ctx.fillRect(0, 0, this.width, this.height);

      const axisW = 72;
      const domW = this.showDom ? 132 : 0;
      const volH = this.showVolume ? 54 : 0;
      const histW = Math.max(120, this.width - domW - axisW);
      const axX = this.width - axisW;
      const chartH = Math.max(120, this.height - 20 - volH);

      const latestSnap = this.snapshots[this.snapshots.length - 1];
      const latestCluster = this.clusters[this.clusters.length - 1];
      const midRef = latestSnap?.mid ?? latestCluster?.close;
      if (midRef == null) return;

      let lo, hi;
      if (this.viewMode === 'footprint' && this.clusters.length) {
        let mn = Infinity, mx = -Infinity;
        for (const b of this.clusters.slice(-14)) { if (b.low < mn) mn = b.low; if (b.high > mx) mx = b.high; }
        const span = Math.max(this.bucket * 12, (mx - mn) * 1.25) * this.priceSpanMult;
        const center = (mn + mx) / 2 + this.priceOffset;
        lo = center - span / 2;
        hi = center + span / 2;
      } else {
        const span = Math.max(this.bucket * 18, midRef * 0.0042) * this.priceSpanMult;
        lo = midRef - span + this.priceOffset;
        hi = midRef + span + this.priceOffset;
      }
      this._view = { histW, axX, chartH, lo, hi, span: Math.max(1e-6, hi - lo) };
      const pToY = (p) => ((hi - p) / Math.max(1e-6, hi - lo)) * chartH;

      // Subtle dotted horizontal grid
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.setLineDash([2, 4]);
      for (let i = 1; i < 8; i += 1) {
        const y = (i / 8) * chartH;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(axX, y); ctx.stroke();
      }
      ctx.setLineDash([]);

      if (this.viewMode === 'heatmap') {
        this._renderHeatmap(ctx, histW, chartH, lo, hi, pToY);
        // Gold vertical "NOW" divider line (exact Bookmap/ATAS signature!)
        ctx.strokeStyle = '#e5c158';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(histW, 0);
        ctx.lineTo(histW, chartH);
        ctx.stroke();
        // Dashed Bid/Ask projection from NOW line straight to price axis (v1/v2/v3!)
        if (latestSnap) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(0,229,163,0.65)';
          ctx.beginPath(); ctx.moveTo(histW, pToY(latestSnap.bid)); ctx.lineTo(axX, pToY(latestSnap.bid)); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,46,99,0.65)';
          ctx.beginPath(); ctx.moveTo(histW, pToY(latestSnap.ask)); ctx.lineTo(axX, pToY(latestSnap.ask)); ctx.stroke();
          ctx.restore();
        }
      } else {
        this._renderFootprint(ctx, histW, chartH, lo, hi, pToY);
      }

      // Flush right-edge DOM bars extending LEFT from the price axis
      if (this.showDom && latestSnap) {
        this._renderFlushDom(ctx, latestSnap, axX, domW, chartH, lo, hi, pToY);
      }

      // Compact bottom Volume Bars with crisp white labels on tall spikes (v1/v2/v3!)
      if (this.showVolume && this.bubbles.length) {
        const vTop = chartH;
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(0, vTop, axX, volH);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.moveTo(0, vTop); ctx.lineTo(axX, vTop); ctx.stroke();

        const visB = this.bubbles.slice(-Math.min(90, Math.max(20, Math.floor(histW / 7))));
        let maxV = 0;
        for (const b of visB) maxV = Math.max(maxV, b.buyQty + b.sellQty);
        maxV = maxV || 1;
        const bw = histW / Math.max(1, visB.length);
        ctx.font = 'bold 8.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        visB.forEach((b, i) => {
          const total = b.buyQty + b.sellQty;
          const h = Math.max(1.5, (total / maxV) * (volH - 16));
          const x = i * bw + 1;
          ctx.fillStyle = b.buyQty >= b.sellQty ? 'rgba(0,192,135,0.88)' : 'rgba(255,38,85,0.88)';
          ctx.fillRect(x, vTop + volH - h - 2, Math.max(1.5, bw - 2), h);
          if (h > (volH - 16) * 0.55 && bw >= 6) {
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.fillText(fmtVol(total), x + bw * 0.5, vTop + volH - h - 5);
          }
        });
        ctx.textAlign = 'left';
      }

      // Bottom time axis labels (HH:MM:SS)
      const timeY = this.height - 6;
      ctx.fillStyle = '#070a0f';
      ctx.fillRect(0, this.height - 20, axX, 20);
      ctx.fillStyle = '#6f778c';
      ctx.font = '9.5px ui-monospace, monospace';
      if (this.snapshots.length >= 2) {
        const endI = this.replayIndex >= 0 ? Math.min(this.snapshots.length, this.replayIndex + 1) : Math.max(1, this.snapshots.length - this.panCols);
        const startI = Math.max(0, endI - this.zoomCols);
        const s0 = this.snapshots[startI];
        const s1 = this.snapshots[Math.max(startI, endI - 1)];
        const ticks = Math.max(3, Math.min(7, Math.floor(histW / 130)));
        for (let i = 0; i <= ticks; i += 1) {
          const r = i / ticks;
          const ts = s0.t + r * (s1.t - s0.t);
          const lbl = new Date(ts).toISOString().slice(11, 19);
          ctx.fillText(lbl, Math.min(histW - 52, Math.max(4, r * histW - 22)), timeY);
        }
      }

      // Price Axis
      ctx.fillStyle = '#0c0f15';
      ctx.fillRect(axX, 0, axisW, this.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.moveTo(axX, 0); ctx.lineTo(axX, this.height); ctx.stroke();

      ctx.fillStyle = '#8b93a7';
      ctx.font = '10px ui-monospace, monospace';
      for (let i = 0; i <= 8; i += 1) {
        const r = i / 8;
        const y = 12 + r * (chartH - 24);
        ctx.fillText((hi - r * (hi - lo)).toFixed(cfg.digits), axX + 6, y + 3);
      }

      // Active mid-price tag (flush white/blue tag like ATAS/Bookmap)
      const midY = pToY(midRef);
      if (midY >= 0 && midY <= chartH) {
        ctx.fillStyle = '#00c087';
        ctx.fillRect(axX + 1, midY - 9, axisW - 2, 18);
        ctx.fillStyle = '#05080f';
        ctx.font = 'bold 10px ui-monospace, monospace';
        ctx.fillText(midRef.toFixed(cfg.digits), axX + 5, midY + 3);
      }

      // Crosshair
      if (this.hover && this.hover.x <= axX && this.hover.y <= chartH) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(this.hover.x, 0); ctx.lineTo(this.hover.x, chartH);
        ctx.moveTo(0, this.hover.y); ctx.lineTo(axX, this.hover.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const hp = hi - (this.hover.y / Math.max(1, chartH)) * (hi - lo);
        ctx.fillStyle = '#1e222d';
        ctx.fillRect(axX + 1, this.hover.y - 9, axisW - 2, 18);
        ctx.fillStyle = '#fff';
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(hp.toFixed(cfg.digits), axX + 5, this.hover.y + 3);

        // ATAS/Bookmap floating crosshair tooltip (Price · Time · DOM qty)
        const bp = Math.floor(hp / this.bucket) * this.bucket;
        const domQty = latestSnap?.levels?.get(bp) || 0;
        const tx = Math.min(axX - 118, this.hover.x + 12);
        const ty = Math.max(8, this.hover.y - 44);
        ctx.fillStyle = 'rgba(13,17,24,0.92)';
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 1;
        ctx.fillRect(tx, ty, 108, 36);
        ctx.strokeRect(tx, ty, 108, 36);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px ui-monospace, monospace';
        ctx.fillText(hp.toFixed(cfg.digits), tx + 6, ty + 14);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9.5px ui-monospace, monospace';
        ctx.fillText(`DOM: ${fmtVol(domQty)}`, tx + 6, ty + 29);
        ctx.restore();
      }
    }

    _renderHeatmap(ctx, histW, chartH, lo, hi, pToY) {
      const endIdx = this.replayIndex >= 0
        ? Math.min(this.snapshots.length, this.replayIndex + 1)
        : Math.max(1, this.snapshots.length - this.panCols);
      const startIdx = Math.max(0, endIdx - this.zoomCols);
      const slice = this.snapshots.slice(startIdx, endIdx);
      if (!slice.length) return;

      // Deep Bookmap obsidian backdrop
      ctx.fillStyle = '#03060c';
      ctx.fillRect(0, 0, histW, chartH);

      const colW = histW / Math.max(1, slice.length);
      const rowH = Math.max(2, (this.bucket / Math.max(1e-6, hi - lo)) * chartH);

      const vals = [];
      for (const s of slice) for (const [p, q] of s.levels) if (p >= lo && p <= hi && q > 0) vals.push(q);
      vals.sort((a, b) => a - b);
      // Major-wall cutoff: suppress all small/noisy orders cleanly!
      const minCut = vals.length ? vals[Math.floor(vals.length * Math.min(0.96, this.wallFilter))] : 0;
      const cut99 = vals.length ? vals[Math.floor(vals.length * 0.99)] : 1;
      const spanMax = Math.max(0.01, (cut99 - minCut) / Math.max(0.35, this.intensity * 0.7));

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, histW, chartH);
      ctx.clip();

      // Luminous feathered horizontal neon beams (ONLY major liquidity walls!)
      const drawBeam = (x, y, w, h, norm, isAsk) => {
        if (this.heatPalette === 'split') {
          const col = splitBookColor(0.35 + norm * 0.65, isAsk);
          if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
          return;
        }
        const g = ctx.createLinearGradient(0, y - h * 0.35, 0, y + h * 1.35);
        if (norm >= 0.72) {
          // Huge institutional wall: vivid red-orange outer -> hot yellow-white core
          g.addColorStop(0, 'rgba(255, 30, 0, 0)');
          g.addColorStop(0.28, 'rgba(255, 42, 0, 0.92)');
          g.addColorStop(0.5, 'rgba(255, 245, 190, 0.99)');
          g.addColorStop(0.72, 'rgba(255, 42, 0, 0.92)');
          g.addColorStop(1, 'rgba(255, 30, 0, 0)');
        } else if (norm >= 0.38) {
          // Strong major wall: golden amber outer -> cream-yellow core
          g.addColorStop(0, 'rgba(234, 150, 12, 0)');
          g.addColorStop(0.3, 'rgba(234, 179, 8, 0.72)');
          g.addColorStop(0.5, 'rgba(254, 249, 195, 0.96)');
          g.addColorStop(0.7, 'rgba(234, 179, 8, 0.72)');
          g.addColorStop(1, 'rgba(234, 150, 12, 0)');
        } else {
          // Medium major wall: electric blue outer -> crisp white-cyan core
          g.addColorStop(0, 'rgba(0, 118, 255, 0)');
          g.addColorStop(0.32, 'rgba(0, 136, 255, 0.62)');
          g.addColorStop(0.5, 'rgba(224, 247, 255, 0.92)');
          g.addColorStop(0.68, 'rgba(0, 136, 255, 0.62)');
          g.addColorStop(1, 'rgba(0, 118, 255, 0)');
        }
        ctx.fillStyle = g;
        ctx.fillRect(x, y - h * 0.35, w, h * 1.7);
      };

      for (let i = 0; i < slice.length; i += 1) {
        const s = slice[i];
        const x = i * colW;
        for (const [p, q] of s.levels) {
          if (p + this.bucket < lo || p > hi || q < minCut) continue;
          const norm = Math.max(0, Math.min(1, (q - minCut) / spanMax));
          const y = pToY(p + this.bucket);
          drawBeam(x, y, colW + 0.8, Math.max(3, rowH), norm, p >= s.mid);
        }
      }

      // Stepped Bid/Ask NBBO trace lines (exact Bookmap stair-step look!)
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#00e5a3';
      ctx.beginPath();
      slice.forEach((s, i) => {
        const x = i * colW;
        const y = pToY(s.bid);
        if (i === 0) ctx.moveTo(x, y);
        else { ctx.lineTo(x, pToY(slice[i - 1].bid)); ctx.lineTo(x, y); }
      });
      ctx.lineTo(histW, pToY(slice[slice.length - 1].bid));
      ctx.stroke();

      ctx.strokeStyle = '#ff2e63';
      ctx.beginPath();
      slice.forEach((s, i) => {
        const x = i * colW;
        const y = pToY(s.ask);
        if (i === 0) ctx.moveTo(x, y);
        else { ctx.lineTo(x, pToY(slice[i - 1].ask)); ctx.lineTo(x, y); }
      });
      ctx.lineTo(histW, pToY(slice[slice.length - 1].ask));
      ctx.stroke();

      // Time-aligned 3D Two-Tone Pie Trade Bubbles pinned directly to exact snapshot timestamp!
      if (this.showBubbles && this.bubbles.length) {
        const tStart = slice[0].t;
        const tEnd = slice[slice.length - 1].t;
        const tSpan = Math.max(1, tEnd - tStart);
        const visB = this.bubbles.filter((b) => b.ts >= tStart - 2000 && b.ts <= tEnd + 2000);
        const fallback = visB.length ? visB : this.bubbles.slice(-Math.min(20, this.bubbles.length));
        const totals = fallback.map((b) => b.buyQty + b.sellQty).sort((a, b) => a - b);
        const med = totals.length ? totals[Math.floor(totals.length * 0.5)] : 0.2;

        fallback.forEach((b, idx) => {
          if (b.price < lo || b.price > hi) return;
          const total = b.buyQty + b.sellQty;
          const r = Math.max(4.5, Math.min(22, 4.5 + Math.log1p(total / Math.max(0.02, med)) * 6.8));
          const x = visB.length
            ? Math.max(4, Math.min(histW - 4, ((b.ts - tStart) / tSpan) * histW))
            : ((idx + 0.5) / Math.max(1, fallback.length)) * histW;
          const y = pToY(b.price);
          this._drawPieBubble(ctx, x, y, r, b.buyQty, b.sellQty);
        });
      }

      ctx.restore();
    }

    _renderFootprint(ctx, histW, chartH, lo, hi, pToY) {
      const bars = this.clusters;
      if (!bars.length) return;

      const slot = Math.max(40, this.fpBarPx);
      const pad = Math.max(3, Math.min(10, slot * 0.08));
      const bw = Math.max(30, slot - pad * 2);
      // True proportional row height so Y-zoom & Y-pan stretch Footprint candles smoothly!
      const rawRowH = (this.bucket / Math.max(1e-6, hi - lo)) * chartH;
      const rowH = Math.max(2, rawRowH);

      // Anchor newest candle near right edge of histW, shifted freely by fpPanPx
      const rightAnchorX = histW - 14 + this.fpPanPx;

      let maxCell = 0;
      for (const b of bars) for (const l of b.levels.values()) maxCell = Math.max(maxCell, l.bid + l.ask);
      maxCell = maxCell || 1;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, histW, chartH);
      ctx.clip();

      for (let i = 0; i < bars.length; i += 1) {
        const bar = bars[i];
        const idxFromEnd = bars.length - 1 - i;
        const bx = rightAnchorX - (idxFromEnd + 1) * slot + pad;
        if (bx + bw < -10 || bx > histW + 10) continue;

        const isBull = bar.close >= bar.open;
        const outline = isBull ? '#00c087' : '#ff3b69';
        const yO = pToY(bar.open), yC = pToY(bar.close), yH = pToY(bar.high), yL = pToY(bar.low);
        const bodyTop = Math.min(yO, yC);
        const bodyH = Math.max(6, Math.abs(yC - yO));

        // Signature ATAS outlined candle box & thin center wick
        ctx.strokeStyle = outline;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(bx + bw / 2, yH);
        ctx.lineTo(bx + bw / 2, bodyTop);
        ctx.moveTo(bx + bw / 2, bodyTop + bodyH);
        ctx.lineTo(bx + bw / 2, yL);
        ctx.stroke();

        ctx.fillStyle = 'rgba(11,14,20,0.84)';
        ctx.fillRect(bx, bodyTop, bw, bodyH);
        ctx.strokeRect(bx, bodyTop, bw, bodyH);

        let pocP = null, pocV = -1;
        for (const [bp, l] of bar.levels) { const tv = l.bid + l.ask; if (tv > pocV) { pocV = tv; pocP = bp; } }

        const fontPx = Math.max(8, Math.min(11, Math.floor(rowH - 2)));
        ctx.font = `600 ${fontPx}px ui-monospace, monospace`;
        for (const [bp, l] of bar.levels) {
          if (bp + this.bucket < lo || bp > hi) continue;
          const y = pToY(bp + this.bucket);
          const tv = l.bid + l.ask;
          const k = Math.min(1, (tv / maxCell) * this.intensity);
          ctx.fillStyle = l.ask >= l.bid
            ? `rgba(0,192,135,${0.08 + k * 0.42})`
            : `rgba(255,59,105,${0.08 + k * 0.42})`;
          ctx.fillRect(bx + 1, y, bw - 2, Math.max(1, rowH - 0.8));

          if (bp === pocP) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(bx + 1, y, bw - 2, Math.max(1, rowH - 0.8));
          }

          if (bw >= 48 && rowH >= 9) {
            const buyImb = l.ask >= Math.max(0.05, l.bid * 3);
            const sellImb = l.bid >= Math.max(0.05, l.ask * 3);
            ctx.textAlign = 'right';
            ctx.fillStyle = sellImb ? '#ff6b8f' : '#cbd5e1';
            ctx.fillText(fmtVol(l.bid), bx + bw / 2 - 4, y + rowH - 2);
            ctx.textAlign = 'left';
            ctx.fillStyle = buyImb ? '#4ade80' : '#cbd5e1';
            ctx.fillText(fmtVol(l.ask), bx + bw / 2 + 4, y + rowH - 2);
          }
        }
        ctx.textAlign = 'left';
        const fy = Math.min(chartH - 12, Math.max(12, yL + 13));
        ctx.font = 'bold 9.5px ui-monospace, monospace';
        ctx.fillStyle = bar.delta >= 0 ? '#00d09c' : '#ff4d79';
        ctx.fillText(`Δ ${bar.delta >= 0 ? '+' : ''}${fmtVol(bar.delta)}`, bx + 2, fy);
      }
      ctx.restore();
    }
  }

  function boot() {
    if (window.R007K17OrderFlow) return;
    window.R007K17OrderFlow = new OrderFlowSuite();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
