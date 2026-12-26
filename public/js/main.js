import { CandleChart, generatePreviewCandles } from './chart.js';
import { EconomicCalendarPanel } from './calendar.js';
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
  historyLimit: store.getHistoryLimit(runtimeConfig.historyLimit || 500),
};

let renderChartForActiveSymbol = () => {};

const els = {
  appTitle: document.getElementById('app-title'),
  workspace: document.querySelector('.workspace'),
  activeSymbol: document.getElementById('active-symbol'),
  activePrice: document.getElementById('active-price'),
  activeProvider: document.getElementById('active-provider'),
  bstClock: document.getElementById('bst-clock'),
  marketsCount: document.getElementById('markets-count'),
  marketSearch: document.getElementById('market-search'),
  marketGroups: document.getElementById('market-groups'),
  marketList: document.getElementById('market-list'),
  timeframeGroup: document.getElementById('timeframe-group'),
  stageHeading: document.getElementById('stage-heading'),
  dataModeBadge: document.getElementById('data-mode-badge'),
  chartCanvas: document.getElementById('price-chart'),
  toolRail: document.querySelector('.rail--left'),
  providerLed: document.getElementById('provider-led'),
  providerStrip: document.getElementById('provider-status-strip'),
  historyLimitLabel: document.getElementById('history-limit-label'),
  drawingsCountLabel: document.getElementById('drawings-count-label'),
  calendarRoot: document.getElementById('calendar-root'),
  btnRefreshCalendar: document.getElementById('btn-refresh-calendar'),
  btnToggleMarkets: document.getElementById('btn-toggle-markets'),
  btnToggleCalendar: document.getElementById('btn-toggle-calendar'),
  btnOpenSettings: document.getElementById('btn-open-settings'),
  settingsModal: document.getElementById('settings-modal'),
  settingHistoryLimit: document.getElementById('setting-history-limit'),
  settingDefaultProvider: document.getElementById('setting-default-provider'),
  settingAutoFailover: document.getElementById('setting-auto-failover'),
  btnResetStore: document.getElementById('btn-reset-store'),
  healthDot: document.getElementById('health-dot'),
  healthText: document.getElementById('health-text'),
};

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

function getSelectedMarket() {
  return (
    state.markets.find((m) => m.id === state.prefs.symbol) || {
      id: state.prefs.symbol,
      display: state.prefs.symbol,
      mt5: state.prefs.symbol,
      biquote: state.prefs.symbol,
    }
  );
}

function renderStageHeader() {
  const market = getSelectedMarket();
  if (els.activeSymbol) els.activeSymbol.textContent = market.display;
  if (els.stageHeading) els.stageHeading.textContent = `${market.display} · ${state.prefs.timeframe}`;
  if (els.historyLimitLabel) els.historyLimitLabel.textContent = String(state.historyLimit);
  if (els.drawingsCountLabel) els.drawingsCountLabel.textContent = String(store.countAllDrawings());

  for (const btn of els.timeframeGroup?.querySelectorAll('.tf-btn') || []) {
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

  if (els.marketsCount) els.marketsCount.textContent = String(filtered.length);

  const frag = document.createDocumentFragment();
  for (const item of filtered) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `market-row${item.id === state.prefs.symbol ? ' is-selected' : ''}`;
    btn.dataset.symbol = item.id;

    const left = document.createElement('div');
    const sym = document.createElement('div');
    sym.className = 'market-row__sym';
    sym.textContent = item.display;
    const grp = document.createElement('div');
    grp.className = 'market-row__group';
    grp.textContent = `${item.group} · MT5: ${item.mt5}`;
    left.append(sym, grp);

    const price = document.createElement('span');
    price.className = 'market-row__price';
    price.textContent = '—';

    btn.append(left, price);
    btn.addEventListener('click', () => {
      state.prefs = store.savePrefs({ symbol: item.id });
      renderStageHeader();
      renderMarkets();
      renderChartForActiveSymbol();
    });

    li.append(btn);
    frag.append(li);
  }

  els.marketList.replaceChildren(frag);
}

function renderProviderSnapshot(snapshot) {
  if (els.activeProvider) {
    const active = snapshot.providers[snapshot.activeProvider];
    els.activeProvider.textContent = active ? `${active.label}: ${active.status}` : 'Idle';
  }

  if (els.providerLed) {
    const active = snapshot.providers[snapshot.activeProvider];
    els.providerLed.className = `led ${active?.status === 'ok' ? 'led--ok' : active?.status === 'error' ? 'led--high' : 'led--idle'}`;
  }

  if (els.providerStrip) {
    els.providerStrip.replaceChildren(
      ...Object.values(snapshot.providers).map((p) => {
        const card = document.createElement('div');
        card.className = 'provider-card';
        const led = document.createElement('span');
        led.className = `led ${p.status === 'ok' ? 'led--ok' : p.status === 'error' ? 'led--high' : 'led--idle'}`;
        led.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = `${p.label} · ${p.status}`;
        card.append(led, label);
        return card;
      })
    );
  }
}

async function checkHealth() {
  try {
    const res = await fetch('/api/health', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    els.healthDot?.classList.add('is-ok');
    if (els.healthText) {
      els.healthText.textContent = `Server OK · Node ${data.node} · MT5 ${data.providers.mt5Configured ? 'configured' : 'unconfigured'}`;
    }
  } catch {
    els.healthDot?.classList.add('is-error');
    if (els.healthText) els.healthText.textContent = 'Server health check failed';
  }
}

async function bootstrap() {
  if (runtimeConfig.appName && els.appTitle) {
    els.appTitle.textContent = runtimeConfig.appName;
    document.title = runtimeConfig.appName;
  }

  updateBstClock();
  setInterval(updateBstClock, 1000);

  let providerDefaults = {};
  try {
    const [marketsRes, defaultsRes] = await Promise.all([
      fetch('/config/markets.json'),
      fetch('/config/providers.defaults.json'),
    ]);
    if (marketsRes.ok) {
      const marketsData = await marketsRes.json();
      state.markets = Array.isArray(marketsData.symbols) ? marketsData.symbols : [];
    }
    if (defaultsRes.ok) {
      providerDefaults = await defaultsRes.json();
    }
  } catch {
    // Graceful fallback if config JSON fails
  }

  const providerManager = new DataProviderManager({
    defaults: providerDefaults,
    runtimeConfig,
    preferredProvider: state.prefs.preferredProvider,
    autoFailover: state.prefs.autoFailover,
  });
  providerManager.onStatusChange(renderProviderSnapshot);

  const calendarPanel = new EconomicCalendarPanel(els.calendarRoot, {
    endpoint: runtimeConfig.endpoints?.calendar || '/api/calendar',
  });

  const chart = els.chartCanvas
    ? new CandleChart(els.chartCanvas, {
        timezone: runtimeConfig.timezone || 'Asia/Dhaka',
        onDrawingsChange: (drawings) => {
          store.saveDrawings(state.prefs.symbol, drawings);
          renderStageHeader();
        },
      })
    : null;

  let activeLoadSeq = 0;

  renderChartForActiveSymbol = async function drawActiveChart() {
    if (!chart) return;
    const seq = ++activeLoadSeq;
    const market = getSelectedMarket();
    const digits = market.digits ?? 5;
    const count = Math.min(state.historyLimit, 180);
    const savedDrawings = store.getDrawings(market.id);

    if (els.dataModeBadge) {
      els.dataModeBadge.textContent = 'Loading…';
    }

    // 1. Try MT5 Bridge first when configured
    if (runtimeConfig.providers?.mt5Configured) {
      try {
        const mt5Sym = encodeURIComponent(market.mt5 || market.id);
        const mt5Url = `/api/mt5/candles?symbol=${mt5Sym}&timeframe=${encodeURIComponent(state.prefs.timeframe)}&count=${count}`;
        const res = await fetch(mt5Url, { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        if (seq !== activeLoadSeq) return;
        if (Array.isArray(payload.candles) && payload.candles.length > 0) {
          chart.setData(payload.candles, { digits, drawings: savedDrawings });
          const lastPrice = payload.price ?? payload.candles[payload.candles.length - 1].close;
          if (lastPrice != null && els.activePrice) {
            els.activePrice.textContent = Number(lastPrice).toFixed(digits);
          }
          if (els.dataModeBadge) {
            els.dataModeBadge.textContent = `Live · MT5 (${payload.mt5Symbol || market.mt5 || market.id})`;
          }
          if (els.activeProvider) {
            els.activeProvider.textContent = 'MT5: live';
          }
          if (els.providerLed) {
            els.providerLed.className = 'led led--ok';
          }
          return;
        }
      } catch {
        if (seq !== activeLoadSeq) return;
      }
    }

    // 2. Fallback to live public market candles (Yahoo Finance proxy)
    try {
      const url = `/api/market/candles?symbol=${encodeURIComponent(market.id)}&timeframe=${encodeURIComponent(state.prefs.timeframe)}&limit=${count}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      if (seq !== activeLoadSeq) return;
      if (Array.isArray(payload.candles) && payload.candles.length > 0) {
        chart.setData(payload.candles, { digits, drawings: savedDrawings });
        const lastPrice = payload.price ?? payload.candles[payload.candles.length - 1].close;
        if (lastPrice != null && els.activePrice) {
          els.activePrice.textContent = Number(lastPrice).toFixed(digits);
        }
        if (els.dataModeBadge) {
          els.dataModeBadge.textContent = `Live · ${payload.source || 'Public'}`;
        }
        if (els.activeProvider) {
          els.activeProvider.textContent = `${payload.source || 'Public'}: live`;
        }
        if (els.providerLed) {
          els.providerLed.className = 'led led--ok';
        }
        return;
      }
    } catch {
      if (seq !== activeLoadSeq) return;
    }

    // Fallback to deterministic preview candles if offline
    const candles = generatePreviewCandles(market.id, count, digits);
    chart.setData(candles, { digits, drawings: savedDrawings });
    const last = candles[candles.length - 1];
    if (last && els.activePrice) {
      els.activePrice.textContent = last.close.toFixed(digits);
    }
    if (els.dataModeBadge) {
      els.dataModeBadge.textContent = 'Preview Data';
    }
  };

  // Tool rail bindings
  els.toolRail?.addEventListener('click', (e) => {
    const btn = e.target.closest('.rail__btn');
    if (!btn || !chart) return;
    const tool = btn.dataset.tool;
    if (tool === 'clear') {
      chart.clearDrawings();
      return;
    }
    for (const item of els.toolRail.querySelectorAll('.rail__btn')) {
      item.classList.toggle('is-active', item === btn);
    }
    chart.setTool(tool || 'select');
  });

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
    const btn = e.target.closest('.tf-btn');
    if (!btn) return;
    state.prefs = store.savePrefs({ timeframe: btn.dataset.tf });
    renderStageHeader();
    renderChartForActiveSymbol();
  });

  els.btnToggleMarkets?.addEventListener('click', () => {
    const closed = els.workspace?.classList.toggle('is-left-closed');
    els.btnToggleMarkets.setAttribute('aria-expanded', String(!closed));
  });

  els.btnToggleCalendar?.addEventListener('click', () => {
    const closed = els.workspace?.classList.toggle('is-right-closed');
    els.btnToggleCalendar.setAttribute('aria-expanded', String(!closed));
  });

  els.btnRefreshCalendar?.addEventListener('click', () => {
    calendarPanel.load({ forceRefresh: true });
  });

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
    renderStageHeader();
  });

  els.btnResetStore?.addEventListener('click', () => {
    store.reset();
    state.prefs = store.getPrefs();
    state.historyLimit = store.getHistoryLimit();
    renderStageHeader();
    renderChartForActiveSymbol();
  });

  renderStageHeader();
  renderMarkets();
  renderChartForActiveSymbol();

  await Promise.all([checkHealth(), providerManager.probeHealth(), calendarPanel.load()]);
}

bootstrap();
