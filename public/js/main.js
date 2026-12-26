import { EconomicCalendarPanel } from './calendar.js';
import { CandleChart, generatePreviewCandles } from './chart.js';
import {
  DRAWING_CATEGORIES,
  DRAWING_TOOL_MAP,
  getToolsByCategory,
  GLOBAL_TIMEZONES,
} from './drawing-catalog.js';
import { INDICATOR_CATALOG } from './indicators.js';
import { store } from './store.js';

const runtimeConfig = window.__APP_CONFIG__ || {};
const MAX_BAR_CAP = 50_000;

const state = {
  markets: [],
  group: 'All',
  query: '',
  prefs: store.getPrefs({
    symbol: runtimeConfig.defaultSymbol || 'EURUSD',
    timeframe: runtimeConfig.defaultTimeframe || 'M15',
  }),
  historyLimit: store.getHistoryLimit(5000),
  favorites: store.getFavorites(),
  indicatorConfigs: store.getIndicatorConfigs(),
  alerts: store.getAlerts(),
  fullCandles: [],
  lastCandle: null,
  prevCandle: null,
  lastPrice: null,
  liveTimer: null,
  loadingOlder: false,
  hasMoreOlder: true,
  activeTool: 'select',
  replayActive: false,
  replayIndex: 0,
  replayTimer: null,
};

let chart = null;
let loadSeq = 0;

const $ = (id) => document.getElementById(id);

const els = {
  workspace: $('workspace'),
  activeSymbol: $('active-symbol'),
  activePrice: $('active-price'),
  stageHeading: $('stage-heading'),
  topbarLed: $('topbar-led'),
  dataModeBadge: $('data-mode-badge'),
  btnToggleLive: $('btn-toggle-live'),
  timeframeGroup: $('timeframe-group'),
  chartTypeSelect: $('chart-type-select'),
  layoutSelect: $('layout-select'),
  chartGrid: $('chart-grid'),
  tzSelect: $('tz-select'),
  btnUndo: $('btn-undo'),
  btnRedo: $('btn-redo'),
  btnToggleFavbar: $('btn-toggle-favbar'),
  favBar: $('fav-bar'),
  favBarItems: $('fav-bar-items'),
  btnOpenIndicators: $('btn-open-indicators'),
  indicatorsModal: $('indicators-modal'),
  indicatorsList: $('indicators-list'),
  activeIndicatorsBar: $('active-indicators-bar'),
  demaFastLen: $('dema-fast-len'),
  demaSlowLen: $('dema-slow-len'),
  demaFastColor: $('dema-fast-color'),
  demaSlowColor: $('dema-slow-color'),
  demaOpacity: $('dema-opacity'),
  demaWidth: $('dema-width'),
  btnToggleReplay: $('btn-toggle-replay'),
  replayBar: $('replay-bar'),
  replayCut: $('replay-cut'),
  replayPrev: $('replay-prev'),
  replayPlay: $('replay-play'),
  replayNext: $('replay-next'),
  replaySpeed: $('replay-speed'),
  replayStatus: $('replay-status'),
  replayExit: $('replay-exit'),
  btnScreenshot: $('btn-screenshot'),
  btnThemeToggle: $('btn-theme-toggle'),
  btnFullscreen: $('btn-fullscreen'),
  btnOpenSettings: $('btn-open-settings'),
  btnToggleDock: $('btn-toggle-dock'),
  btnSymbolPicker: $('btn-symbol-picker'),
  toolCatButtons: $('tool-cat-buttons'),
  toolPopover: $('tool-popover'),
  toolPopoverTitle: $('tool-popover-title'),
  toolPopoverList: $('tool-popover-list'),
  btnClosePopover: $('btn-close-popover'),
  btnMagnet: $('btn-magnet'),
  btnLockDrawings: $('btn-lock-drawings'),
  btnHideDrawings: $('btn-hide-drawings'),
  btnClearDrawings: $('btn-clear-drawings'),
  chartCanvas: $('price-chart'),
  ohlcO: $('ohlc-o'),
  ohlcH: $('ohlc-h'),
  ohlcL: $('ohlc-l'),
  ohlcC: $('ohlc-c'),
  ohlcChg: $('ohlc-chg'),
  dwO: $('dw-o'),
  dwH: $('dw-h'),
  dwL: $('dw-l'),
  dwC: $('dw-c'),
  dwV: $('dw-v'),
  dwBars: $('dw-bars'),
  toastStack: $('toast-stack'),
  dockTabs: document.querySelectorAll('.dock-tab'),
  dockPanes: {
    watchlist: $('pane-watchlist'),
    calendar: $('pane-calendar'),
    alerts: $('pane-alerts'),
    objects: $('pane-objects'),
    server: $('pane-server'),
  },
  watchlistTabs: $('watchlist-tabs'),
  watchlistModes: $('watchlist-modes'),
  marketSearch: $('market-search'),
  marketGroups: $('market-groups'),
  marketList: $('market-list'),
  calendarRoot: $('calendar-root'),
  btnRefreshCalendar: $('btn-refresh-calendar'),
  alertForm: $('alert-form'),
  alertCondition: $('alert-condition'),
  alertPrice: $('alert-price'),
  alertSymbolLabel: $('alert-symbol-label'),
  alertList: $('alert-list'),
  objectTreeList: $('object-tree-list'),
  drawingsCountLabel: $('drawings-count-label'),
  srvMt5Led: $('srv-mt5-led'),
  srvMt5Meta: $('srv-mt5-meta'),
  srvBqLed: $('srv-bq-led'),
  srvBqMeta: $('srv-bq-meta'),
  btnUseMt5: $('btn-use-mt5'),
  btnUsePublic: $('btn-use-public'),
  btnCheckDepth: $('btn-check-depth'),
  btnLoadOlder: $('btn-load-older'),
  depthResult: $('depth-result'),
  rangeGroup: $('range-group'),
  scaleGroup: $('scale-group'),
  btnResetZoom: $('btn-reset-zoom'),
  bstClock: $('bst-clock'),
  healthDot: $('health-dot'),
  healthText: $('health-text'),
  settingsModal: $('settings-modal'),
  settingHistoryLimit: $('setting-history-limit'),
  settingDefaultProvider: $('setting-default-provider'),
  settingAutoFailover: $('setting-auto-failover'),
  btnResetStore: $('btn-reset-store'),
};

function showToast(message) {
  if (!els.toastStack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  els.toastStack.append(el);
  setTimeout(() => el.remove(), 4000);
}

function setTopbarLed(status) {
  if (!els.topbarLed) return;
  const cls = status === 'ok' ? 'led--green' : status === 'fetching' ? 'led--yellow' : 'led--red';
  els.topbarLed.className = `led led--19 ${cls}`;
}

function getSelectedMarket() {
  return (
    state.markets.find((m) => m.id === state.prefs.symbol) || {
      id: state.prefs.symbol,
      display: state.prefs.symbol,
      mt5: state.prefs.symbol,
      biquote: state.prefs.symbol,
      digits: 5,
    }
  );
}

function updateClock() {
  if (!els.bstClock) return;
  const tz = state.prefs.timezone || 'Asia/Dhaka';
  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
  const shortLabel = tz === 'Asia/Dhaka' ? 'BST' : tz.split('/').pop().replaceAll('_', ' ');
  els.bstClock.textContent = `${timeStr} ${shortLabel}`;
}

function applyTheme(theme) {
  const safe = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safe);
  chart?.setOptions({ theme: safe });
}

function applyLayout(layout) {
  if (!els.chartGrid) return;
  const val = ['1', '2v', '2h', '4'].includes(layout) ? layout : '1';
  els.chartGrid.className = `chart-grid layout-${val}`;
  const needed = val === '4' ? 4 : val === '1' ? 1 : 2;
  for (const pane of els.chartGrid.querySelectorAll('.chart-pane')) {
    const idx = Number.parseInt(pane.dataset.pane, 10);
    pane.hidden = idx >= needed;
  }
  chart?.resize();
}

function renderOhlc(candle, prev) {
  const c = candle || state.lastCandle;
  const p = prev || state.prevCandle;
  if (!c) return;
  const digits = getSelectedMarket().digits ?? 5;
  const setTxt = (el, val) => { if (el) el.textContent = val; };
  setTxt(els.ohlcO, c.open.toFixed(digits));
  setTxt(els.ohlcH, c.high.toFixed(digits));
  setTxt(els.ohlcL, c.low.toFixed(digits));
  setTxt(els.ohlcC, c.close.toFixed(digits));
  setTxt(els.dwO, c.open.toFixed(digits));
  setTxt(els.dwH, c.high.toFixed(digits));
  setTxt(els.dwL, c.low.toFixed(digits));
  setTxt(els.dwC, c.close.toFixed(digits));
  setTxt(els.dwV, String(c.volume ?? 0));
  setTxt(els.dwBars, String(state.fullCandles.length));

  if (els.ohlcChg) {
    const ref = p?.close ?? c.open;
    const diff = c.close - ref;
    const pct = ref ? (diff / ref) * 100 : 0;
    els.ohlcChg.textContent = `${diff >= 0 ? '+' : ''}${diff.toFixed(digits)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;
    els.ohlcChg.className = `ohlc-change tabular ${diff >= 0 ? 'is-up' : 'is-down'}`;
  }
}

function renderIndicatorChips() {
  if (!els.activeIndicatorsBar) return;
  const hidden = new Set(state.prefs.hiddenIndicators || []);
  els.activeIndicatorsBar.replaceChildren(
    ...(state.prefs.activeIndicators || []).map((id) => {
      const meta = INDICATOR_CATALOG.find((x) => x.id === id);
      const isHidden = hidden.has(id);
      const chip = document.createElement('span');
      chip.className = `ind-chip${isHidden ? ' is-hidden' : ''}`;

      const lbl = document.createElement('span');
      lbl.textContent = meta ? meta.label : id;

      const eye = document.createElement('button');
      eye.type = 'button';
      eye.textContent = isHidden ? '○' : '●';
      eye.title = isHidden ? 'Show indicator' : 'Hide indicator';
      eye.addEventListener('click', () => {
        const nextHidden = new Set(state.prefs.hiddenIndicators || []);
        if (nextHidden.has(id)) nextHidden.delete(id);
        else nextHidden.add(id);
        state.prefs = store.savePrefs({ hiddenIndicators: [...nextHidden] });
        chart?.setOptions({ hiddenIndicators: state.prefs.hiddenIndicators });
        renderIndicatorChips();
      });

      const cfg = document.createElement('button');
      cfg.type = 'button';
      cfg.textContent = '⚙';
      cfg.title = 'Indicator settings';
      cfg.addEventListener('click', () => {
        syncDemaInputs();
        renderIndicatorsModal();
        els.indicatorsModal?.showModal();
      });

      const rm = document.createElement('button');
      rm.type = 'button';
      rm.textContent = '×';
      rm.title = 'Remove indicator';
      rm.addEventListener('click', () => {
        const next = (state.prefs.activeIndicators || []).filter((x) => x !== id);
        state.prefs = store.savePrefs({ activeIndicators: next });
        chart?.setOptions({ activeIndicators: next });
        renderIndicatorChips();
      });

      chip.append(lbl, eye, cfg, rm);
      return chip;
    })
  );
}

function syncDemaInputs() {
  const cfg = state.indicatorConfigs.dema915 || {};
  if (els.demaFastLen) els.demaFastLen.value = String(cfg.fastLength ?? 9);
  if (els.demaSlowLen) els.demaSlowLen.value = String(cfg.slowLength ?? 15);
  if (els.demaFastColor) els.demaFastColor.value = cfg.fastColor || '#22d3ee';
  if (els.demaSlowColor) els.demaSlowColor.value = cfg.slowColor || '#f59e0b';
  if (els.demaOpacity) els.demaOpacity.value = String(cfg.opacity ?? 90);
  if (els.demaWidth) els.demaWidth.value = String(cfg.width ?? 2);
}

function renderIndicatorsModal() {
  if (!els.indicatorsList) return;
  const active = new Set(state.prefs.activeIndicators || []);
  els.indicatorsList.replaceChildren(
    ...INDICATOR_CATALOG.map((item) => {
      const label = document.createElement('label');
      label.className = 'indicator-toggle';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = active.has(item.id);
      input.addEventListener('change', () => {
        const next = new Set(state.prefs.activeIndicators || []);
        if (input.checked) next.add(item.id);
        else next.delete(item.id);
        state.prefs = store.savePrefs({ activeIndicators: [...next] });
        chart?.setOptions({ activeIndicators: state.prefs.activeIndicators });
        renderIndicatorChips();
      });
      const text = document.createElement('span');
      text.textContent = item.label;
      label.append(input, text);
      return label;
    })
  );
}

function selectTool(toolId) {
  state.activeTool = toolId;
  chart?.setTool(toolId);
  if (els.toolPopover) els.toolPopover.hidden = true;
  renderFavoritesBar();
}

function renderToolRail() {
  if (!els.toolCatButtons) return;
  els.toolCatButtons.replaceChildren(
    ...DRAWING_CATEGORIES.map((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn';
      btn.textContent = cat.short;
      btn.title = `${cat.label} (${getToolsByCategory(cat.id).length})`;
      btn.addEventListener('click', () => openToolPopover(cat));
      return btn;
    })
  );
}

function openToolPopover(cat) {
  if (!els.toolPopover || !els.toolPopoverList || !els.toolPopoverTitle) return;
  const tools = getToolsByCategory(cat.id);
  els.toolPopoverTitle.textContent = `${cat.label} (${tools.length})`;
  const favs = new Set(state.prefs.favoriteTools || []);

  els.toolPopoverList.replaceChildren(
    ...tools.map((tool) => {
      const li = document.createElement('li');
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `tool-pop-item${state.activeTool === tool.id ? ' is-active' : ''}`;

      const badge = document.createElement('span');
      badge.textContent = tool.badge;
      const name = document.createElement('span');
      name.textContent = tool.name;

      const star = document.createElement('span');
      star.textContent = favs.has(tool.id) ? '★' : '☆';
      star.title = 'Toggle favorite tool';
      star.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = new Set(state.prefs.favoriteTools || []);
        if (next.has(tool.id)) next.delete(tool.id);
        else next.add(tool.id);
        state.prefs = store.savePrefs({ favoriteTools: [...next] });
        openToolPopover(cat);
        renderFavoritesBar();
      });

      row.append(badge, name, star);
      row.addEventListener('click', () => selectTool(tool.id));
      li.append(row);
      return li;
    })
  );
  els.toolPopover.hidden = false;
}

function renderFavoritesBar() {
  if (!els.favBar || !els.favBarItems) return;
  els.favBar.hidden = !state.prefs.favoritesBarOpen;
  els.favBarItems.replaceChildren(
    ...(state.prefs.favoriteTools || []).map((id) => {
      const meta = DRAWING_TOOL_MAP[id];
      if (!meta) return document.createTextNode('');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn-xs${state.activeTool === id ? ' is-active' : ''}`;
      btn.textContent = meta.badge;
      btn.title = meta.name;
      btn.addEventListener('click', () => selectTool(id));
      return btn;
    })
  );
}

function makeFavBarDraggable() {
  if (!els.favBar) return;
  const grip = els.favBar.querySelector('.fav-bar__grip');
  if (!grip) return;
  let dragging = false;
  let ox = 0;
  let oy = 0;
  grip.addEventListener('pointerdown', (e) => {
    dragging = true;
    const rect = els.favBar.getBoundingClientRect();
    ox = e.clientX - rect.left;
    oy = e.clientY - rect.top;
    grip.setPointerCapture?.(e.pointerId);
  });
  grip.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const parentRect = els.favBar.parentElement.getBoundingClientRect();
    els.favBar.style.left = `${Math.max(4, e.clientX - parentRect.left - ox)}px`;
    els.favBar.style.top = `${Math.max(4, e.clientY - parentRect.top - oy)}px`;
  });
  grip.addEventListener('pointerup', () => { dragging = false; });
}

function renderObjectTree() {
  const drawings = chart?.drawings || [];
  if (els.drawingsCountLabel) els.drawingsCountLabel.textContent = String(drawings.length);
  if (!els.objectTreeList) return;
  if (!drawings.length) {
    const empty = document.createElement('li');
    empty.className = 'cal-empty';
    empty.textContent = 'No drawings on this symbol.';
    els.objectTreeList.replaceChildren(empty);
    return;
  }
  els.objectTreeList.replaceChildren(
    ...drawings.map((d) => {
      const li = document.createElement('li');
      li.className = 'alert-row';
      const meta = DRAWING_TOOL_MAP[d.type];
      const label = document.createElement('span');
      label.textContent = `${meta?.name || d.type}`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-xs';
      del.textContent = 'Del';
      del.addEventListener('click', () => chart?.deleteDrawingById(d.id));
      li.append(label, del);
      return li;
    })
  );
}

function switchDockTab(tabName) {
  state.prefs = store.savePrefs({ rightTab: tabName, rightDockOpen: true });
  els.workspace?.classList.remove('right-hidden');
  els.btnToggleDock?.setAttribute('aria-expanded', 'true');
  for (const btn of els.dockTabs) {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  }
  for (const [key, pane] of Object.entries(els.dockPanes)) {
    if (pane) pane.hidden = key !== tabName;
  }
}

function renderMarkets() {
  if (!els.marketList) return;
  const wtab = state.prefs.watchlistTab || 'all';
  const wmode = state.prefs.watchlistMode || 'list';
  els.marketList.className = `market-list mode-${wmode}`;
  for (const b of els.watchlistTabs?.querySelectorAll('.subtab') || []) {
    b.classList.toggle('is-active', b.dataset.wtab === wtab);
  }
  for (const b of els.watchlistModes?.querySelectorAll('.btn-xs') || []) {
    b.classList.toggle('is-active', b.dataset.wmode === wmode);
  }

  const favSet = new Set(state.favorites);
  const q = state.query.trim().toLowerCase();
  const filtered = state.markets.filter((m) => {
    const tabOk = wtab === 'all' || favSet.has(m.id);
    const groupOk = state.group === 'All' || m.group === state.group;
    const queryOk = !q || m.id.toLowerCase().includes(q) || m.display.toLowerCase().includes(q);
    return tabOk && groupOk && queryOk;
  });

  const frag = document.createDocumentFragment();
  for (const item of filtered) {
    const li = document.createElement('li');
    const row = document.createElement('button');
    row.type = 'button';
    row.className = `market-row${item.id === state.prefs.symbol ? ' is-selected' : ''}`;

    const star = document.createElement('span');
    star.className = `market-row__star${favSet.has(item.id) ? ' is-fav' : ''}`;
    star.textContent = favSet.has(item.id) ? '★' : '☆';
    star.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = new Set(state.favorites);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      state.favorites = store.saveFavorites([...next]);
      renderMarkets();
    });

    const info = document.createElement('div');
    const sym = document.createElement('div');
    sym.className = 'market-row__sym';
    sym.textContent = item.display;
    const grp = document.createElement('div');
    grp.className = 'market-row__group';
    grp.textContent = `${item.group} · ${item.mt5}`;
    info.append(sym, grp);

    const price = document.createElement('span');
    price.className = 'market-row__price tabular';
    price.textContent = item.id === state.prefs.symbol && state.lastPrice != null
      ? Number(state.lastPrice).toFixed(item.digits ?? 5)
      : '—';

    row.append(star, info, price);
    row.addEventListener('click', () => {
      state.prefs = store.savePrefs({ symbol: item.id });
      state.hasMoreOlder = true;
      renderStageHeader();
      renderMarkets();
      renderAlerts();
      loadActiveChart({ resetZoom: true });
    });
    li.append(row);
    frag.append(li);
  }
  els.marketList.replaceChildren(frag);
}

function renderAlerts() {
  if (els.alertSymbolLabel) els.alertSymbolLabel.textContent = getSelectedMarket().id;
  if (!els.alertList) return;
  if (!state.alerts.length) {
    const empty = document.createElement('li');
    empty.className = 'cal-empty';
    empty.textContent = 'No alerts yet.';
    els.alertList.replaceChildren(empty);
    return;
  }
  els.alertList.replaceChildren(
    ...state.alerts.map((a) => {
      const li = document.createElement('li');
      li.className = `alert-row${a.triggered ? ' is-triggered' : ''}`;
      const info = document.createElement('span');
      info.textContent = `${a.symbol} ${a.condition === 'above' ? '≥' : '≤'} ${a.price}`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-xs';
      del.textContent = a.triggered ? 'Done' : 'Remove';
      del.addEventListener('click', () => {
        state.alerts = store.saveAlerts(state.alerts.filter((x) => x.id !== a.id));
        renderAlerts();
      });
      li.append(info, del);
      return li;
    })
  );
}

function checkAlerts(symbolId, price) {
  if (price == null) return;
  let changed = false;
  for (const a of state.alerts) {
    if (a.triggered || a.symbol !== symbolId) continue;
    const hit = (a.condition === 'above' && price >= a.price) || (a.condition === 'below' && price <= a.price);
    if (hit) {
      a.triggered = true;
      changed = true;
      showToast(`Alert triggered: ${a.symbol} ${a.condition} ${a.price}`);
    }
  }
  if (changed) {
    state.alerts = store.saveAlerts(state.alerts);
    renderAlerts();
  }
}

function renderStageHeader() {
  const market = getSelectedMarket();
  const tfLabels = { M1: '1m', M5: '5m', M15: '15m', M30: '30m', H1: '1h', H4: '4h', D1: '1D', W1: '1W' };
  if (els.activeSymbol) els.activeSymbol.textContent = market.display;
  if (els.stageHeading) els.stageHeading.textContent = `${market.display} · ${tfLabels[state.prefs.timeframe] || state.prefs.timeframe}`;
  if (els.chartTypeSelect) els.chartTypeSelect.value = state.prefs.chartType || 'candles';
  if (els.layoutSelect) els.layoutSelect.value = state.prefs.layout || '1';
  if (els.btnToggleLive) els.btnToggleLive.classList.toggle('is-live', Boolean(state.prefs.livePolling));
  if (els.btnMagnet) els.btnMagnet.classList.toggle('is-active', Boolean(state.prefs.magnet));
  if (els.btnLockDrawings) els.btnLockDrawings.classList.toggle('is-active', Boolean(state.prefs.lockDrawings));
  if (els.btnHideDrawings) els.btnHideDrawings.classList.toggle('is-active', Boolean(state.prefs.hideDrawings));

  for (const btn of els.timeframeGroup?.querySelectorAll('.tb-btn') || []) {
    btn.classList.toggle('is-active', btn.dataset.tf === state.prefs.timeframe);
  }
  for (const btn of els.scaleGroup?.querySelectorAll('.rb-btn') || []) {
    btn.classList.toggle('is-active', btn.dataset.scale === (state.prefs.scaleMode || 'auto'));
  }
}

async function loadOlderBars() {
  if (state.loadingOlder || !state.hasMoreOlder || state.fullCandles.length >= MAX_BAR_CAP) return;
  if (!runtimeConfig.providers?.mt5Configured) return;
  state.loadingOlder = true;
  const market = getSelectedMarket();
  const offset = state.fullCandles.length;
  try {
    const res = await fetch(
      `/api/mt5/candles?symbol=${encodeURIComponent(market.mt5 || market.id)}&timeframe=${encodeURIComponent(state.prefs.timeframe)}&count=5000&offset=${offset}`
    );
    if (!res.ok) return;
    const payload = await res.json();
    const added = chart?.prependOlderCandles(payload.candles || []) || 0;
    if (added > 0) {
      state.fullCandles = [...chart.candles];
      if (els.depthResult) els.depthResult.textContent = `Loaded ${state.fullCandles.length.toLocaleString()} bars (cap 50,000)`;
      showToast(`Loaded ${added} older bars from MT5`);
    } else {
      state.hasMoreOlder = false;
    }
  } finally {
    state.loadingOlder = false;
  }
}

async function loadActiveChart({ resetZoom = false } = {}) {
  if (!chart || state.replayActive) return;
  const seq = ++loadSeq;
  const market = getSelectedMarket();
  const digits = market.digits ?? 5;
  const count = Math.min(state.historyLimit, 5000);
  const drawings = resetZoom ? store.getDrawings(market.id) : null;

  if (resetZoom) setTopbarLed('fetching');

  const applyPayload = (payload, label, ledState = 'ok') => {
    if (seq !== loadSeq) return;
    state.fullCandles = payload.candles;
    state.lastCandle = payload.candles[payload.candles.length - 1];
    state.prevCandle = payload.candles[payload.candles.length - 2] || state.lastCandle;
    state.lastPrice = payload.price ?? state.lastCandle?.close ?? null;
    chart.setData(payload.candles, {
      digits,
      timeframe: state.prefs.timeframe,
      drawings,
      livePrice: state.lastPrice,
      resetZoom,
    });
    renderOhlc(state.lastCandle, state.prevCandle);
    renderObjectTree();
    if (state.lastPrice != null && els.activePrice) {
      els.activePrice.textContent = Number(state.lastPrice).toFixed(digits);
    }
    if (els.dataModeBadge) els.dataModeBadge.textContent = label;
    setTopbarLed(ledState);
    checkAlerts(market.id, state.lastPrice);
  };

  if (runtimeConfig.providers?.mt5Configured && state.prefs.preferredProvider !== 'public') {
    try {
      const res = await fetch(
        `/api/mt5/candles?symbol=${encodeURIComponent(market.mt5 || market.id)}&timeframe=${encodeURIComponent(state.prefs.timeframe)}&count=${resetZoom ? count : 300}&offset=0`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      if (Array.isArray(payload.candles) && payload.candles.length) {
        if (!resetZoom && state.fullCandles.length > payload.candles.length) {
          // Merge latest tail into full history without dropping scrolled older bars
          const firstNew = payload.candles[0].time;
          const prefix = state.fullCandles.filter((c) => c.time < firstNew);
          payload.candles = [...prefix, ...payload.candles].slice(-MAX_BAR_CAP);
        }
        applyPayload(payload, `MT5 · ${payload.mt5Symbol || market.mt5}`, 'ok');
        if (els.srvMt5Led) els.srvMt5Led.className = 'led led--20 led--green';
        if (els.srvMt5Meta) els.srvMt5Meta.textContent = `Connected · ${payload.candles.length.toLocaleString()} bars`;
        return;
      }
    } catch {
      if (els.srvMt5Led) els.srvMt5Led.className = 'led led--20 led--red';
      if (seq !== loadSeq) return;
    }
  }

  try {
    const res = await fetch(
      `/api/market/candles?symbol=${encodeURIComponent(market.id)}&timeframe=${encodeURIComponent(state.prefs.timeframe)}&limit=${Math.min(count, 400)}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    if (Array.isArray(payload.candles) && payload.candles.length) {
      applyPayload(payload, `Live · ${payload.source || 'Public'}`, 'ok');
      if (els.srvBqLed) els.srvBqLed.className = 'led led--20 led--green';
      return;
    }
  } catch {
    if (seq !== loadSeq) return;
  }

  const candles = generatePreviewCandles(market.id, 180, digits);
  applyPayload({ candles, price: candles[candles.length - 1]?.close }, 'Preview', 'red');
}

function scheduleLivePolling() {
  if (state.liveTimer) clearInterval(state.liveTimer);
  state.liveTimer = null;
  if (!state.prefs.livePolling || state.replayActive) return;
  state.liveTimer = setInterval(() => {
    if (!document.hidden && !state.replayActive) loadActiveChart({ resetZoom: false });
  }, 3000);
}

function renderReplaySlice() {
  if (!state.replayActive || !state.fullCandles.length) return;
  const slice = state.fullCandles.slice(0, Math.max(10, state.replayIndex));
  chart?.setData(slice, {
    digits: getSelectedMarket().digits ?? 5,
    timeframe: state.prefs.timeframe,
    livePrice: slice[slice.length - 1]?.close,
    resetZoom: false,
  });
  if (els.replayStatus) els.replayStatus.textContent = `Bar ${slice.length}/${state.fullCandles.length}`;
}

function stopReplayPlay() {
  if (state.replayTimer) clearInterval(state.replayTimer);
  state.replayTimer = null;
  if (els.replayPlay) els.replayPlay.textContent = '▶';
}

async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    els.healthDot?.classList.add('is-ok');
    if (els.healthText) els.healthText.textContent = `OK · MT5 ${data.providers.mt5Configured ? 'live' : 'off'}`;
  } catch {
    els.healthDot?.classList.add('is-error');
    if (els.healthText) els.healthText.textContent = 'Offline';
  }
}

async function bootstrap() {
  // Populate 35 global timezones
  if (els.tzSelect) {
    els.tzSelect.replaceChildren(
      ...GLOBAL_TIMEZONES.map((tz) => {
        const opt = document.createElement('option');
        opt.value = tz.id;
        opt.textContent = tz.label;
        opt.selected = tz.id === (state.prefs.timezone || 'Asia/Dhaka');
        return opt;
      })
    );
  }
  updateClock();
  setInterval(updateClock, 1000);

  try {
    const res = await fetch('/config/markets.json');
    if (res.ok) {
      const data = await res.json();
      state.markets = Array.isArray(data.symbols) ? data.symbols : [];
    }
  } catch { /* ignore */ }

  const calendarPanel = new EconomicCalendarPanel(els.calendarRoot, {
    endpoint: runtimeConfig.endpoints?.calendar || '/api/calendar',
  });

  chart = els.chartCanvas
    ? new CandleChart(els.chartCanvas, {
        timezone: state.prefs.timezone || 'Asia/Dhaka',
        theme: state.prefs.theme,
        chartType: state.prefs.chartType,
        scaleMode: state.prefs.scaleMode,
        activeIndicators: state.prefs.activeIndicators,
        hiddenIndicators: state.prefs.hiddenIndicators,
        indicatorConfigs: state.indicatorConfigs,
        magnet: state.prefs.magnet,
        lockDrawings: state.prefs.lockDrawings,
        hideDrawings: state.prefs.hideDrawings,
        onDrawingsChange: (drawings) => {
          store.saveDrawings(state.prefs.symbol, drawings);
          renderObjectTree();
        },
        onHoverCandle: (c, p) => renderOhlc(c, p),
        onNeedOlderBars: () => loadOlderBars(),
        onReplayCut: (idx) => {
          state.replayIndex = Math.max(10, idx + 1);
          renderReplaySlice();
          showToast(`Replay started at bar ${state.replayIndex}`);
        },
      })
    : null;

  renderToolRail();
  renderFavoritesBar();
  makeFavBarDraggable();
  applyTheme(state.prefs.theme);
  applyLayout(state.prefs.layout);
  syncDemaInputs();
  renderIndicatorChips();
  renderIndicatorsModal();
  renderStageHeader();
  renderMarkets();
  renderAlerts();
  switchDockTab(state.prefs.rightTab || 'watchlist');
  if (state.prefs.rightDockOpen === false) {
    els.workspace?.classList.add('right-hidden');
    els.btnToggleDock?.setAttribute('aria-expanded', 'false');
  }

  // Toolbar bindings
  els.btnClosePopover?.addEventListener('click', () => { if (els.toolPopover) els.toolPopover.hidden = true; });
  els.btnUndo?.addEventListener('click', () => chart?.undo());
  els.btnRedo?.addEventListener('click', () => chart?.redo());
  els.btnToggleFavbar?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ favoritesBarOpen: !state.prefs.favoritesBarOpen });
    renderFavoritesBar();
  });

  els.btnMagnet?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ magnet: !state.prefs.magnet });
    chart?.setOptions({ magnet: state.prefs.magnet });
    renderStageHeader();
  });
  els.btnLockDrawings?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ lockDrawings: !state.prefs.lockDrawings });
    chart?.setOptions({ lockDrawings: state.prefs.lockDrawings });
    renderStageHeader();
  });
  els.btnHideDrawings?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ hideDrawings: !state.prefs.hideDrawings });
    chart?.setOptions({ hideDrawings: state.prefs.hideDrawings });
    renderStageHeader();
  });
  els.btnClearDrawings?.addEventListener('click', () => {
    chart?.clearDrawings();
    showToast(`Cleared drawings for ${state.prefs.symbol}`);
  });

  els.timeframeGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('.tb-btn');
    if (!btn) return;
    state.prefs = store.savePrefs({ timeframe: btn.dataset.tf });
    state.hasMoreOlder = true;
    renderStageHeader();
    loadActiveChart({ resetZoom: true });
  });

  els.chartTypeSelect?.addEventListener('change', (e) => {
    state.prefs = store.savePrefs({ chartType: e.target.value });
    chart?.setOptions({ chartType: state.prefs.chartType });
  });

  els.layoutSelect?.addEventListener('change', (e) => {
    state.prefs = store.savePrefs({ layout: e.target.value });
    applyLayout(state.prefs.layout);
  });

  els.tzSelect?.addEventListener('change', (e) => {
    state.prefs = store.savePrefs({ timezone: e.target.value });
    chart?.setOptions({ timezone: state.prefs.timezone });
    updateClock();
  });

  els.btnOpenIndicators?.addEventListener('click', () => {
    syncDemaInputs();
    renderIndicatorsModal();
    els.indicatorsModal?.showModal();
  });

  // Live Double EMA (9 & 15) customization
  const updateDema = () => {
    state.indicatorConfigs = store.saveIndicatorConfig('dema915', {
      fastLength: Number.parseInt(els.demaFastLen?.value, 10) || 9,
      slowLength: Number.parseInt(els.demaSlowLen?.value, 10) || 15,
      fastColor: els.demaFastColor?.value || '#22d3ee',
      slowColor: els.demaSlowColor?.value || '#f59e0b',
      opacity: Number.parseInt(els.demaOpacity?.value, 10) || 90,
      width: Number.parseInt(els.demaWidth?.value, 10) || 2,
    });
    chart?.setOptions({ indicatorConfigs: state.indicatorConfigs });
  };
  for (const el of [els.demaFastLen, els.demaSlowLen, els.demaFastColor, els.demaSlowColor, els.demaOpacity, els.demaWidth]) {
    el?.addEventListener('input', updateDema);
  }

  // Bar Replay controls
  els.btnToggleReplay?.addEventListener('click', () => {
    state.replayActive = !state.replayActive;
    if (els.replayBar) els.replayBar.hidden = !state.replayActive;
    if (state.replayActive) {
      state.replayIndex = Math.max(20, state.fullCandles.length - 40);
      renderReplaySlice();
    } else {
      stopReplayPlay();
      loadActiveChart({ resetZoom: false });
    }
    scheduleLivePolling();
  });
  els.replayCut?.addEventListener('click', () => {
    chart?.enableReplayCut();
    showToast('Click any candle on the chart to start Replay there.');
  });
  els.replayPrev?.addEventListener('click', () => { state.replayIndex = Math.max(10, state.replayIndex - 1); renderReplaySlice(); });
  els.replayNext?.addEventListener('click', () => { state.replayIndex = Math.min(state.fullCandles.length, state.replayIndex + 1); renderReplaySlice(); });
  els.replayPlay?.addEventListener('click', () => {
    if (state.replayTimer) { stopReplayPlay(); return; }
    const speed = Number.parseInt(els.replaySpeed?.value, 10) || 2;
    els.replayPlay.textContent = '⏸';
    state.replayTimer = setInterval(() => {
      if (state.replayIndex >= state.fullCandles.length) { stopReplayPlay(); return; }
      state.replayIndex += 1;
      renderReplaySlice();
    }, Math.max(80, Math.round(900 / speed)));
  });
  els.replayExit?.addEventListener('click', () => {
    state.replayActive = false;
    stopReplayPlay();
    if (els.replayBar) els.replayBar.hidden = true;
    loadActiveChart({ resetZoom: false });
    scheduleLivePolling();
  });

  // Topbar actions
  els.btnToggleLive?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ livePolling: !state.prefs.livePolling });
    renderStageHeader();
    scheduleLivePolling();
  });
  els.btnScreenshot?.addEventListener('click', () => {
    if (!chart) return;
    const link = document.createElement('a');
    link.download = `${state.prefs.symbol}-${state.prefs.timeframe}.png`;
    link.href = chart.exportPng();
    link.click();
  });
  els.btnThemeToggle?.addEventListener('click', () => {
    const next = state.prefs.theme === 'dark' ? 'light' : 'dark';
    state.prefs = store.savePrefs({ theme: next });
    applyTheme(next);
  });
  els.btnFullscreen?.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });
  els.btnToggleDock?.addEventListener('click', () => {
    const closed = els.workspace?.classList.toggle('right-hidden');
    state.prefs = store.savePrefs({ rightDockOpen: !closed });
    els.btnToggleDock.setAttribute('aria-expanded', String(!closed));
  });
  els.btnSymbolPicker?.addEventListener('click', () => {
    switchDockTab('watchlist');
    els.marketSearch?.focus();
  });

  for (const btn of els.dockTabs) btn.addEventListener('click', () => switchDockTab(btn.dataset.tab));

  els.watchlistTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('.subtab');
    if (!btn) return;
    state.prefs = store.savePrefs({ watchlistTab: btn.dataset.wtab });
    renderMarkets();
  });
  els.watchlistModes?.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-xs');
    if (!btn) return;
    state.prefs = store.savePrefs({ watchlistMode: btn.dataset.wmode });
    renderMarkets();
  });
  els.marketSearch?.addEventListener('input', (e) => { state.query = e.target.value; renderMarkets(); });
  els.marketGroups?.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill');
    if (!btn) return;
    state.group = btn.dataset.group || 'All';
    for (const p of els.marketGroups.querySelectorAll('.pill')) p.classList.toggle('is-active', p === btn);
    renderMarkets();
  });

  els.btnRefreshCalendar?.addEventListener('click', () => calendarPanel.load({ forceRefresh: true }));

  els.alertForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const target = Number.parseFloat(els.alertPrice?.value);
    if (!Number.isFinite(target)) return;
    state.alerts = store.saveAlerts([
      { id: `${Date.now()}`, symbol: state.prefs.symbol, condition: els.alertCondition?.value || 'above', price: target, triggered: false },
      ...state.alerts,
    ]);
    if (els.alertPrice) els.alertPrice.value = '';
    renderAlerts();
  });

  // Data server panel
  els.btnUseMt5?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ preferredProvider: 'mt5' });
    loadActiveChart({ resetZoom: true });
    showToast('Switched provider to Exness MT5');
  });
  els.btnUsePublic?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ preferredProvider: 'public' });
    loadActiveChart({ resetZoom: true });
    showToast('Switched provider to Yahoo Finance fallback');
  });
  els.btnCheckDepth?.addEventListener('click', async () => {
    const market = getSelectedMarket();
    try {
      const res = await fetch(`/api/mt5/history-depth?symbol=${encodeURIComponent(market.mt5 || market.id)}&timeframe=${encodeURIComponent(state.prefs.timeframe)}`);
      const data = await res.json();
      if (els.depthResult) {
        els.depthResult.textContent = data.availableBars
          ? `${data.symbol}: ${data.availableBars.toLocaleString()} bars available in MT5`
          : data.error || 'No history depth reported';
      }
    } catch {
      if (els.depthResult) els.depthResult.textContent = 'MT5 bridge unreachable';
    }
  });
  els.btnLoadOlder?.addEventListener('click', () => loadOlderBars());

  // Range & Scale bar
  els.rangeGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('.rb-btn');
    if (!btn || !chart) return;
    for (const b of els.rangeGroup.querySelectorAll('.rb-btn')) b.classList.toggle('is-active', b === btn);
    chart.setVisibleCount(Number.parseInt(btn.dataset.bars, 10) || 120);
  });
  els.scaleGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('.rb-btn');
    if (!btn) return;
    state.prefs = store.savePrefs({ scaleMode: btn.dataset.scale });
    chart?.setOptions({ scaleMode: state.prefs.scaleMode });
    renderStageHeader();
  });
  els.btnResetZoom?.addEventListener('click', () => chart?.resetView());

  // Settings
  els.btnOpenSettings?.addEventListener('click', () => {
    if (els.settingHistoryLimit) els.settingHistoryLimit.value = String(state.historyLimit);
    if (els.settingDefaultProvider) els.settingDefaultProvider.value = state.prefs.preferredProvider;
    if (els.settingAutoFailover) els.settingAutoFailover.checked = Boolean(state.prefs.autoFailover);
    els.settingsModal?.showModal();
  });
  els.settingsModal?.addEventListener('close', () => {
    if (els.settingsModal.returnValue !== 'save') return;
    state.historyLimit = store.setHistoryLimit(els.settingHistoryLimit?.value);
    state.prefs = store.savePrefs({
      preferredProvider: els.settingDefaultProvider?.value || 'mt5',
      autoFailover: Boolean(els.settingAutoFailover?.checked),
    });
    loadActiveChart({ resetZoom: true });
  });
  els.btnResetStore?.addEventListener('click', () => {
    store.reset();
    state.prefs = store.getPrefs();
    state.favorites = store.getFavorites();
    state.alerts = store.getAlerts();
    state.indicatorConfigs = store.getIndicatorConfigs();
    applyTheme(state.prefs.theme);
    renderStageHeader();
    renderIndicatorChips();
    renderMarkets();
    renderAlerts();
    loadActiveChart({ resetZoom: true });
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); chart?.undo(); }
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); chart?.redo(); }
  });

  await Promise.all([checkHealth(), loadActiveChart({ resetZoom: true }), calendarPanel.load()]);
  scheduleLivePolling();
}

bootstrap();
