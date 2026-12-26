import { EconomicCalendarPanel } from './calendar.js';
import { CandleChart, generatePreviewCandles } from './chart.js';
import { INDICATOR_CATALOG } from './indicators.js';
import { DataProviderManager } from './providers.js';
import { store } from './store.js';

const runtimeConfig = window.__APP_CONFIG__ || {};

const state = {
  markets: [],
  group: 'All',
  query: '',
  prefs: store.getPrefs({
    symbol: runtimeConfig.defaultSymbol || 'EURUSD',
    timeframe: runtimeConfig.defaultTimeframe || 'M15',
  }),
  historyLimit: store.getHistoryLimit(runtimeConfig.historyLimit || 300),
  alerts: store.getAlerts(),
  lastCandle: null,
  prevCandle: null,
  lastPrice: null,
  liveTimer: null,
};

let chart = null;
let loadSeq = 0;

const els = {
  workspace: document.getElementById('workspace'),
  activeSymbol: document.getElementById('active-symbol'),
  activePrice: document.getElementById('active-price'),
  stageHeading: document.getElementById('stage-heading'),
  dataModeBadge: document.getElementById('data-mode-badge'),
  btnToggleLive: document.getElementById('btn-toggle-live'),
  timeframeGroup: document.getElementById('timeframe-group'),
  chartTypeSelect: document.getElementById('chart-type-select'),
  btnOpenIndicators: document.getElementById('btn-open-indicators'),
  indicatorsModal: document.getElementById('indicators-modal'),
  indicatorsList: document.getElementById('indicators-list'),
  activeIndicatorsBar: document.getElementById('active-indicators-bar'),
  btnQuickAlert: document.getElementById('btn-quick-alert'),
  btnScreenshot: document.getElementById('btn-screenshot'),
  btnThemeToggle: document.getElementById('btn-theme-toggle'),
  btnFullscreen: document.getElementById('btn-fullscreen'),
  btnOpenSettings: document.getElementById('btn-open-settings'),
  btnToggleDock: document.getElementById('btn-toggle-dock'),
  btnSymbolPicker: document.getElementById('btn-symbol-picker'),
  toolRail: document.querySelector('.toolrail'),
  chartCanvas: document.getElementById('price-chart'),
  ohlcO: document.getElementById('ohlc-o'),
  ohlcH: document.getElementById('ohlc-h'),
  ohlcL: document.getElementById('ohlc-l'),
  ohlcC: document.getElementById('ohlc-c'),
  ohlcChg: document.getElementById('ohlc-chg'),
  toastStack: document.getElementById('toast-stack'),
  dockTabs: document.querySelectorAll('.dock-tab'),
  dockPanes: {
    watchlist: document.getElementById('pane-watchlist'),
    calendar: document.getElementById('pane-calendar'),
    alerts: document.getElementById('pane-alerts'),
  },
  marketSearch: document.getElementById('market-search'),
  marketGroups: document.getElementById('market-groups'),
  marketList: document.getElementById('market-list'),
  calendarRoot: document.getElementById('calendar-root'),
  btnRefreshCalendar: document.getElementById('btn-refresh-calendar'),
  alertsCount: document.getElementById('alerts-count'),
  alertForm: document.getElementById('alert-form'),
  alertCondition: document.getElementById('alert-condition'),
  alertPrice: document.getElementById('alert-price'),
  alertSymbolLabel: document.getElementById('alert-symbol-label'),
  alertList: document.getElementById('alert-list'),
  rangeGroup: document.getElementById('range-group'),
  btnResetZoom: document.getElementById('btn-reset-zoom'),
  btnLogScale: document.getElementById('btn-log-scale'),
  drawingsCountLabel: document.getElementById('drawings-count-label'),
  bstClock: document.getElementById('bst-clock'),
  healthDot: document.getElementById('health-dot'),
  healthText: document.getElementById('health-text'),
  settingsModal: document.getElementById('settings-modal'),
  settingHistoryLimit: document.getElementById('setting-history-limit'),
  settingDefaultProvider: document.getElementById('setting-default-provider'),
  settingAutoFailover: document.getElementById('setting-auto-failover'),
  btnResetStore: document.getElementById('btn-reset-store'),
};

function showToast(message) {
  if (!els.toastStack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  els.toastStack.append(el);
  setTimeout(() => el.remove(), 4500);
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

function updateBstClock() {
  if (!els.bstClock) return;
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: runtimeConfig.timezone || 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
  els.bstClock.textContent = `${formatted} BST`;
}

function applyTheme(theme) {
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safeTheme);
  chart?.setOptions({ theme: safeTheme });
}

function renderOhlc(candle, prev) {
  const c = candle || state.lastCandle;
  const p = prev || state.prevCandle;
  if (!c) return;
  const digits = getSelectedMarket().digits ?? 5;
  if (els.ohlcO) els.ohlcO.textContent = c.open.toFixed(digits);
  if (els.ohlcH) els.ohlcH.textContent = c.high.toFixed(digits);
  if (els.ohlcL) els.ohlcL.textContent = c.low.toFixed(digits);
  if (els.ohlcC) els.ohlcC.textContent = c.close.toFixed(digits);
  if (els.ohlcChg) {
    const ref = p?.close ?? c.open;
    const diff = c.close - ref;
    const pct = ref ? (diff / ref) * 100 : 0;
    els.ohlcChg.textContent = `${diff >= 0 ? '+' : ''}${diff.toFixed(digits)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;
    els.ohlcChg.className = `ohlc-change ${diff >= 0 ? 'is-up' : 'is-down'}`;
  }
}

function renderIndicatorChips() {
  if (!els.activeIndicatorsBar) return;
  const active = state.prefs.activeIndicators || [];
  els.activeIndicatorsBar.replaceChildren(
    ...active.map((id) => {
      const meta = INDICATOR_CATALOG.find((item) => item.id === id);
      const chip = document.createElement('span');
      chip.className = 'ind-chip';
      chip.textContent = meta ? meta.label : id.toUpperCase();
      return chip;
    })
  );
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

function switchDockTab(tabName) {
  state.prefs = store.savePrefs({ rightTab: tabName, rightDockOpen: true });
  els.workspace?.classList.remove('is-dock-closed');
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

function renderAlerts() {
  const activeCount = state.alerts.filter((a) => !a.triggered).length;
  if (els.alertsCount) els.alertsCount.textContent = String(activeCount);
  if (els.alertSymbolLabel) els.alertSymbolLabel.textContent = getSelectedMarket().id;
  if (!els.alertList) return;

  if (!state.alerts.length) {
    const empty = document.createElement('li');
    empty.className = 'cal-empty';
    empty.textContent = 'No price alerts yet. Add one above to get notified when crossed.';
    els.alertList.replaceChildren(empty);
    return;
  }

  els.alertList.replaceChildren(
    ...state.alerts.map((alert) => {
      const li = document.createElement('li');
      li.className = `alert-row${alert.triggered ? ' is-triggered' : ''}`;
      const info = document.createElement('span');
      info.textContent = `${alert.symbol} ${alert.condition === 'above' ? '≥' : '≤'} ${alert.price}`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn-xs';
      del.textContent = alert.triggered ? 'Done' : 'Remove';
      del.addEventListener('click', () => {
        state.alerts = store.saveAlerts(state.alerts.filter((a) => a.id !== alert.id));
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
  for (const alert of state.alerts) {
    if (alert.triggered || alert.symbol !== symbolId) continue;
    const hit =
      (alert.condition === 'above' && price >= alert.price) ||
      (alert.condition === 'below' && price <= alert.price);
    if (hit) {
      alert.triggered = true;
      changed = true;
      showToast(`Alert triggered: ${alert.symbol} ${alert.condition} ${alert.price} (now ${price})`);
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
  if (els.drawingsCountLabel) els.drawingsCountLabel.textContent = String(store.countAllDrawings());
  if (els.chartTypeSelect) els.chartTypeSelect.value = state.prefs.chartType || 'candles';
  if (els.btnLogScale) els.btnLogScale.classList.toggle('is-active', Boolean(state.prefs.logScale));
  if (els.btnToggleLive) els.btnToggleLive.classList.toggle('is-live', Boolean(state.prefs.livePolling));
  if (els.alertSymbolLabel) els.alertSymbolLabel.textContent = market.id;

  for (const btn of els.timeframeGroup?.querySelectorAll('.tb-btn') || []) {
    btn.classList.toggle('is-active', btn.dataset.tf === state.prefs.timeframe);
  }
}

function renderMarkets() {
  if (!els.marketList) return;
  const q = state.query.trim().toLowerCase();
  const filtered = state.markets.filter((m) => {
    const groupOk = state.group === 'All' || m.group === state.group;
    const queryOk = !q || m.id.toLowerCase().includes(q) || m.display.toLowerCase().includes(q);
    return groupOk && queryOk;
  });

  const frag = document.createDocumentFragment();
  for (const item of filtered) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `market-row${item.id === state.prefs.symbol ? ' is-selected' : ''}`;

    const left = document.createElement('div');
    const sym = document.createElement('div');
    sym.className = 'market-row__sym';
    sym.textContent = item.display;
    const grp = document.createElement('div');
    grp.className = 'market-row__group';
    grp.textContent = `${item.group} · ${item.mt5}`;
    left.append(sym, grp);

    const price = document.createElement('span');
    price.className = 'market-row__price';
    price.textContent = item.id === state.prefs.symbol && state.lastPrice != null
      ? Number(state.lastPrice).toFixed(item.digits ?? 5)
      : '—';

    btn.append(left, price);
    btn.addEventListener('click', () => {
      state.prefs = store.savePrefs({ symbol: item.id });
      renderStageHeader();
      renderMarkets();
      renderAlerts();
      loadActiveChart({ resetZoom: true });
    });

    li.append(btn);
    frag.append(li);
  }
  els.marketList.replaceChildren(frag);
}

async function loadActiveChart({ resetZoom = false } = {}) {
  if (!chart) return;
  const seq = ++loadSeq;
  const market = getSelectedMarket();
  const digits = market.digits ?? 5;
  const count = Math.min(state.historyLimit, 400);
  const drawings = resetZoom ? store.getDrawings(market.id) : null;

  const applyPayload = (payload, label) => {
    if (seq !== loadSeq) return;
    const candles = payload.candles;
    state.lastCandle = candles[candles.length - 1];
    state.prevCandle = candles[candles.length - 2] || state.lastCandle;
    state.lastPrice = payload.price ?? state.lastCandle?.close ?? null;
    chart.setData(candles, { digits, drawings, livePrice: state.lastPrice, resetZoom });
    renderOhlc(state.lastCandle, state.prevCandle);
    if (state.lastPrice != null && els.activePrice) {
      els.activePrice.textContent = Number(state.lastPrice).toFixed(digits);
    }
    if (els.dataModeBadge) els.dataModeBadge.textContent = label;
    checkAlerts(market.id, state.lastPrice);
  };

  // 1. MT5 Bridge (primary when configured)
  if (runtimeConfig.providers?.mt5Configured && state.prefs.preferredProvider !== 'public') {
    try {
      const mt5Url = `/api/mt5/candles?symbol=${encodeURIComponent(market.mt5 || market.id)}&timeframe=${encodeURIComponent(state.prefs.timeframe)}&count=${count}`;
      const res = await fetch(mt5Url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      if (Array.isArray(payload.candles) && payload.candles.length) {
        applyPayload(payload, `MT5 Live · ${payload.mt5Symbol || market.mt5}`);
        return;
      }
    } catch {
      if (seq !== loadSeq) return;
    }
  }

  // 2. Yahoo Finance public proxy (automatic failover)
  try {
    const pubUrl = `/api/market/candles?symbol=${encodeURIComponent(market.id)}&timeframe=${encodeURIComponent(state.prefs.timeframe)}&limit=${count}`;
    const res = await fetch(pubUrl, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    if (Array.isArray(payload.candles) && payload.candles.length) {
      applyPayload(payload, `Live · ${payload.source || 'Public'}`);
      return;
    }
  } catch {
    if (seq !== loadSeq) return;
  }

  // 3. Offline preview fallback
  const candles = generatePreviewCandles(market.id, Math.min(count, 180), digits);
  applyPayload({ candles, price: candles[candles.length - 1]?.close }, 'Preview Data');
}

function scheduleLivePolling() {
  if (state.liveTimer) {
    clearInterval(state.liveTimer);
    state.liveTimer = null;
  }
  if (!state.prefs.livePolling) return;
  state.liveTimer = setInterval(() => {
    if (!document.hidden) loadActiveChart({ resetZoom: false });
  }, 3000);
}

async function checkHealth() {
  try {
    const res = await fetch('/api/health', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    els.healthDot?.classList.add('is-ok');
    if (els.healthText) {
      els.healthText.textContent = `OK · MT5 ${data.providers.mt5Configured ? 'live' : 'off'}`;
    }
  } catch {
    els.healthDot?.classList.add('is-error');
    if (els.healthText) els.healthText.textContent = 'Server offline';
  }
}

async function bootstrap() {
  updateBstClock();
  setInterval(updateBstClock, 1000);

  let providerDefaults = {};
  try {
    const [marketsRes, defaultsRes] = await Promise.all([
      fetch('/config/markets.json'),
      fetch('/config/providers.defaults.json'),
    ]);
    if (marketsRes.ok) {
      const data = await marketsRes.json();
      state.markets = Array.isArray(data.symbols) ? data.symbols : [];
    }
    if (defaultsRes.ok) providerDefaults = await defaultsRes.json();
  } catch {
    // Graceful fallback
  }

  const providerManager = new DataProviderManager({
    defaults: providerDefaults,
    runtimeConfig,
    preferredProvider: state.prefs.preferredProvider,
    autoFailover: state.prefs.autoFailover,
  });

  const calendarPanel = new EconomicCalendarPanel(els.calendarRoot, {
    endpoint: runtimeConfig.endpoints?.calendar || '/api/calendar',
  });

  chart = els.chartCanvas
    ? new CandleChart(els.chartCanvas, {
        timezone: runtimeConfig.timezone || 'Asia/Dhaka',
        theme: state.prefs.theme,
        chartType: state.prefs.chartType,
        logScale: state.prefs.logScale,
        activeIndicators: state.prefs.activeIndicators,
        onDrawingsChange: (drawings) => {
          store.saveDrawings(state.prefs.symbol, drawings);
          renderStageHeader();
        },
        onHoverCandle: (candle, prev) => {
          renderOhlc(candle, prev);
        },
      })
    : null;

  applyTheme(state.prefs.theme);
  renderIndicatorChips();
  renderIndicatorsModal();
  renderStageHeader();
  renderMarkets();
  renderAlerts();
  switchDockTab(state.prefs.rightTab || 'watchlist');
  if (state.prefs.rightDockOpen === false) {
    els.workspace?.classList.add('is-dock-closed');
    els.btnToggleDock?.setAttribute('aria-expanded', 'false');
  }

  // Event bindings
  els.marketSearch?.addEventListener('input', (e) => {
    state.query = e.target.value;
    renderMarkets();
  });

  els.marketGroups?.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill');
    if (!btn) return;
    state.group = btn.dataset.group || 'All';
    for (const pill of els.marketGroups.querySelectorAll('.pill')) {
      pill.classList.toggle('is-active', pill === btn);
    }
    renderMarkets();
  });

  els.timeframeGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('.tb-btn');
    if (!btn) return;
    state.prefs = store.savePrefs({ timeframe: btn.dataset.tf });
    renderStageHeader();
    loadActiveChart({ resetZoom: true });
  });

  els.chartTypeSelect?.addEventListener('change', (e) => {
    state.prefs = store.savePrefs({ chartType: e.target.value });
    chart?.setOptions({ chartType: state.prefs.chartType });
  });

  els.btnOpenIndicators?.addEventListener('click', () => {
    renderIndicatorsModal();
    els.indicatorsModal?.showModal();
  });

  els.btnQuickAlert?.addEventListener('click', () => {
    switchDockTab('alerts');
    if (els.alertPrice && state.lastPrice != null) {
      els.alertPrice.value = Number(state.lastPrice).toFixed(getSelectedMarket().digits ?? 5);
    }
    els.alertPrice?.focus();
  });

  els.btnToggleLive?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ livePolling: !state.prefs.livePolling });
    renderStageHeader();
    scheduleLivePolling();
    showToast(state.prefs.livePolling ? 'Live auto-refresh enabled (3s).' : 'Live auto-refresh paused.');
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
    const closed = els.workspace?.classList.toggle('is-dock-closed');
    state.prefs = store.savePrefs({ rightDockOpen: !closed });
    els.btnToggleDock.setAttribute('aria-expanded', String(!closed));
  });

  els.btnSymbolPicker?.addEventListener('click', () => {
    switchDockTab('watchlist');
    els.marketSearch?.focus();
  });

  for (const btn of els.dockTabs) {
    btn.addEventListener('click', () => switchDockTab(btn.dataset.tab));
  }

  els.toolRail?.addEventListener('click', (e) => {
    const btn = e.target.closest('.tool-btn');
    if (!btn || !chart) return;
    const tool = btn.dataset.tool;
    if (tool === 'clear') {
      chart.clearDrawings();
      showToast(`Cleared drawings for ${state.prefs.symbol}`);
      return;
    }
    for (const item of els.toolRail.querySelectorAll('.tool-btn')) {
      item.classList.toggle('is-active', item === btn);
    }
    chart.setTool(tool || 'select');
  });

  els.alertForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const target = Number.parseFloat(els.alertPrice?.value);
    if (!Number.isFinite(target)) return;
    const alert = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      symbol: state.prefs.symbol,
      condition: els.alertCondition?.value || 'above',
      price: target,
      triggered: false,
    };
    state.alerts = store.saveAlerts([alert, ...state.alerts]);
    if (els.alertPrice) els.alertPrice.value = '';
    renderAlerts();
    showToast(`Alert saved: ${alert.symbol} ${alert.condition} ${alert.price}`);
  });

  els.rangeGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('.rb-btn');
    if (!btn || !chart) return;
    for (const item of els.rangeGroup.querySelectorAll('.rb-btn')) {
      item.classList.toggle('is-active', item === btn);
    }
    chart.setVisibleCount(Number.parseInt(btn.dataset.bars, 10) || 120);
  });

  els.btnResetZoom?.addEventListener('click', () => chart?.resetView());

  els.btnLogScale?.addEventListener('click', () => {
    state.prefs = store.savePrefs({ logScale: !state.prefs.logScale });
    els.btnLogScale.classList.toggle('is-active', state.prefs.logScale);
    chart?.setOptions({ logScale: state.prefs.logScale });
  });

  els.btnRefreshCalendar?.addEventListener('click', () => calendarPanel.load({ forceRefresh: true }));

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
    providerManager.setPreferences({
      preferredProvider: state.prefs.preferredProvider,
      autoFailover: state.prefs.autoFailover,
    });
    loadActiveChart({ resetZoom: false });
  });

  els.btnResetStore?.addEventListener('click', () => {
    store.reset();
    state.prefs = store.getPrefs();
    state.historyLimit = store.getHistoryLimit();
    state.alerts = store.getAlerts();
    applyTheme(state.prefs.theme);
    chart?.setOptions({
      chartType: state.prefs.chartType,
      logScale: state.prefs.logScale,
      activeIndicators: state.prefs.activeIndicators,
    });
    renderIndicatorChips();
    renderStageHeader();
    renderAlerts();
    loadActiveChart({ resetZoom: true });
    showToast('Local preferences, drawings, and alerts reset.');
  });

  await Promise.all([
    checkHealth(),
    providerManager.probeHealth(),
    loadActiveChart({ resetZoom: true }),
    calendarPanel.load(),
  ]);
  scheduleLivePolling();
}

bootstrap();
