/* Unified Data Provider Manager for R007K17 Trading Terminal.
 * Manages Exness MT5 (Demo read-only bridge via /api/mt5/*) and Biquote as
 * interchangeable market-data providers. Never places orders, never mixes
 * candles from different providers in the same series, and preserves UI layout.
 */
(() => {
  "use strict";

  const STORAGE_KEY = "r007k17.dataProviderSettings.v1";
  const MT5_TF_MAP = { "1m": "M1", "5m": "M5", "15m": "M15", "1H": "H1", "4H": "H4", "1D": "D1" };
  const MT5_TF_MS = { M1: 60000, M5: 300000, M15: 900000, H1: 3600000, H4: 14400000, D1: 86400000 };
  const VALID_PROVIDERS = new Set(["biquote", "mt5"]);

  const DEFAULT_SETTINGS = {
    activeProvider: "biquote",
    primaryProvider: "mt5",
    autoFailover: true,
    staleAfterSeconds: 30,
    recoveryStabilitySeconds: 15,
    historyLimit: 5000,
    historyStart: "",
    historyEnd: "",
  };

  function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }

  function formatAge(ageSec) {
    if (!Number.isFinite(ageSec)) return "—";
    if (ageSec < 60) return `${ageSec.toFixed(1)}s`;
    if (ageSec < 3600) return `${Math.floor(ageSec / 60)}m ${Math.floor(ageSec % 60)}s`;
    return `${(ageSec / 3600).toFixed(1)}h`;
  }

  function formatUtcTime(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[ch]);
  }

  function badgeClass(status) {
    if (status === "CONNECTED") return "tv-badge ok";
    if (status === "STALE" || status === "RECONNECTING" || status === "CLOSED") return "tv-badge mock";
    return "tv-badge bad";
  }

  class DataProviderManager {
    constructor(opts = {}) {
      this.apiBase = (opts.apiBase || "/api/mt5").replace(/\/$/, "");
      this.onProviderChange = typeof opts.onProviderChange === "function" ? opts.onProviderChange : () => {};
      this.onNotify = typeof opts.onNotify === "function" ? opts.onNotify : () => {};
      this.onHistoryOptionChange = typeof opts.onHistoryOptionChange === "function" ? opts.onHistoryOptionChange : () => {};
      this.getSelectedMarket = typeof opts.getSelectedMarket === "function" ? opts.getSelectedMarket : () => null;
      this.getTimeframe = typeof opts.getTimeframe === "function" ? opts.getTimeframe : () => "15m";

      this.settings = this._loadSettings();
      this.providers = {
        mt5: {
          id: "mt5",
          label: "Exness MT5",
          status: "DISCONNECTED",
          connected: false,
          accountType: "NOT CONFIRMED",
          server: null,
          company: null,
          maxbars: null,
          lastUpdateAt: 0,
          providerTime: null,
          ageSeconds: Infinity,
          stale: false,
          message: "Checking MT5 bridge...",
          reconnecting: false,
          healthySince: 0,
        },
        biquote: {
          id: "biquote",
          label: "Biquote",
          status: "DISCONNECTED",
          connected: false,
          lastUpdateAt: 0,
          providerTime: null,
          ageSeconds: Infinity,
          stale: false,
          message: "Waiting for Biquote status...",
          reconnecting: false,
          healthySince: 0,
        },
      };
      this.historyMeta = null;
      this.depthReport = null;
      this.lastFailoverReason = "";
      this.manualOverride = false;
      this.panelEl = null;
      this._pollTimer = null;
      this._failoverTimer = null;
      this._inFlightStatus = false;
    }

    _loadSettings() {
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        const s = { ...DEFAULT_SETTINGS, ...raw };
        if (!VALID_PROVIDERS.has(s.activeProvider)) s.activeProvider = DEFAULT_SETTINGS.activeProvider;
        if (!VALID_PROVIDERS.has(s.primaryProvider)) s.primaryProvider = DEFAULT_SETTINGS.primaryProvider;
        s.autoFailover = Boolean(s.autoFailover);
        s.staleAfterSeconds = clampNumber(s.staleAfterSeconds, 5, 600, DEFAULT_SETTINGS.staleAfterSeconds);
        s.recoveryStabilitySeconds = clampNumber(s.recoveryStabilitySeconds, 5, 300, DEFAULT_SETTINGS.recoveryStabilitySeconds);
        s.historyLimit = clampNumber(s.historyLimit, 50, 100000, DEFAULT_SETTINGS.historyLimit);
        // One-time upgrade from legacy 500/2000 defaults to 5000 without overriding custom values.
        if (!raw.historyLimitMigrated5000 && (s.historyLimit === 500 || s.historyLimit === 2000)) {
          s.historyLimit = DEFAULT_SETTINGS.historyLimit;
          s.historyLimitMigrated5000 = true;
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
        } else if (!raw.historyLimitMigrated5000) {
          s.historyLimitMigrated5000 = true;
        }
        s.historyStart = typeof s.historyStart === "string" ? s.historyStart.trim() : "";
        s.historyEnd = typeof s.historyEnd === "string" ? s.historyEnd.trim() : "";
        return s;
      } catch {
        return { ...DEFAULT_SETTINGS };
      }
    }

    _saveSettings() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
      } catch {
        // Ignore storage quota/privacy restrictions.
      }
    }

    get activeProvider() {
      return this.settings.activeProvider;
    }

    get backupProvider() {
      return this.settings.primaryProvider === "mt5" ? "biquote" : "mt5";
    }

    getActiveLabel() {
      return this.activeProvider === "mt5" ? "Exness MT5" : "Biquote";
    }

    isMt5Active() {
      return this.activeProvider === "mt5";
    }

    mt5Timeframe(tf) {
      return MT5_TF_MAP[tf] || "M15";
    }

    mount(containerEl) {
      this.panelEl = containerEl;
      this.renderPanel();
      if (!this._pollTimer) {
        this.checkMt5Status();
        this._pollTimer = setInterval(() => this.checkMt5Status(), 3000);
      }
      if (!this._failoverTimer) {
        this._failoverTimer = setInterval(() => this._evaluateFailover(), 2000);
      }
    }

    setActiveProvider(provider, reason = "manual switch") {
      if (!VALID_PROVIDERS.has(provider)) return;
      const previous = this.settings.activeProvider;
      if (previous === provider && reason === "manual switch") {
        this.renderPanel();
        return;
      }
      this.settings.activeProvider = provider;
      this.manualOverride = reason === "manual switch" && provider !== this.settings.primaryProvider;
      this.historyMeta = null;
      this.lastFailoverReason = reason;
      this._saveSettings();
      this.renderPanel();
      const label = provider === "mt5" ? "Exness MT5" : "Biquote";
      this.onNotify(`Data provider switched to ${label} (${reason})`);
      this.onProviderChange(provider, previous, reason);
    }

    setPrimaryProvider(provider) {
      if (!VALID_PROVIDERS.has(provider)) return;
      this.settings.primaryProvider = provider;
      this.manualOverride = false;
      this._saveSettings();
      this.renderPanel();
      this.onNotify(`Primary provider set to ${provider === "mt5" ? "Exness MT5" : "Biquote"}`);
    }

    setAutoFailover(enabled) {
      this.settings.autoFailover = Boolean(enabled);
      this._saveSettings();
      this.renderPanel();
    }

    setStaleAfter(seconds) {
      this.settings.staleAfterSeconds = clampNumber(seconds, 5, 600, DEFAULT_SETTINGS.staleAfterSeconds);
      this._saveSettings();
      this.renderPanel();
    }

    setRecoveryStability(seconds) {
      this.settings.recoveryStabilitySeconds = clampNumber(seconds, 5, 300, DEFAULT_SETTINGS.recoveryStabilitySeconds);
      this._saveSettings();
      this.renderPanel();
    }

    setHistoryOptions(opts = {}) {
      if (opts.historyLimit !== undefined) {
        const cap = this.providers.mt5.maxbars || 100000;
        this.settings.historyLimit = clampNumber(opts.historyLimit, 50, cap, DEFAULT_SETTINGS.historyLimit);
      }
      if (opts.historyStart !== undefined) this.settings.historyStart = String(opts.historyStart || "").trim();
      if (opts.historyEnd !== undefined) this.settings.historyEnd = String(opts.historyEnd || "").trim();
      this._saveSettings();
      this.renderPanel();
      this.onHistoryOptionChange({ ...this.settings });
    }

    _updateHealthTimer(stateObj, isHealthy) {
      const now = Date.now();
      if (isHealthy) {
        if (!stateObj.healthySince) stateObj.healthySince = now;
      } else {
        stateObj.healthySince = 0;
      }
    }

    reportBiquoteState({ connected, reconnecting, stale, marketClosed, providerTime, ageSeconds, message }) {
      const p = this.providers.biquote;
      p.connected = Boolean(connected);
      p.reconnecting = Boolean(reconnecting);
      p.stale = Boolean(stale);
      if (providerTime) p.providerTime = providerTime;
      if (Number.isFinite(ageSeconds)) p.ageSeconds = ageSeconds;
      if (connected && !stale) p.lastUpdateAt = Date.now();
      if (message) p.message = message;
      if (p.reconnecting && !p.connected) p.status = "RECONNECTING";
      else if (!p.connected) p.status = "DISCONNECTED";
      else if (p.stale && !marketClosed) p.status = "STALE";
      else p.status = "CONNECTED";
      this._updateHealthTimer(p, p.status === "CONNECTED");
      this.renderPanel();
    }

    reportMt5Tick(tick) {
      const p = this.providers.mt5;
      if (!tick || !tick.ok) return;
      p.providerTime = tick.provider_time || null;
      p.ageSeconds = Number.isFinite(Number(tick.age_seconds)) ? Number(tick.age_seconds) : Infinity;
      p.stale = Boolean(tick.stale) || p.ageSeconds > this.settings.staleAfterSeconds;
      p.lastUpdateAt = Date.now();
      if (p.connected) {
        const sel = this.getSelectedMarket();
        const isClosedMarket = p.stale && p.ageSeconds > 1800 && sel && !/BTC|ETH|SOL|XRP|LTC|BNB|247/i.test(sel.symbol || "");
        p.status = isClosedMarket ? "CLOSED" : (p.stale ? "STALE" : "CONNECTED");
        p.message = isClosedMarket
          ? `Market closed (${formatAge(p.ageSeconds)} since last tick)`
          : (p.stale ? `STALE (${formatAge(p.ageSeconds)} old)` : "Live Demo feed healthy");
        this._updateHealthTimer(p, p.status === "CONNECTED");
      }
      this.renderPanel();
    }

    async checkMt5Status() {
      if (this._inFlightStatus) return this.providers.mt5;
      this._inFlightStatus = true;
      const p = this.providers.mt5;
      try {
        const res = await fetch(`${this.apiBase}/status`, { cache: "no-store" });
        const data = await res.json();
        const confirmed = data.connected === true && data.account_type === "DEMO";
        p.connected = confirmed;
        p.accountType = data.account_type || "NOT CONFIRMED";
        p.server = data.server || null;
        p.company = data.company || null;
        if (Number.isFinite(Number(data.maxbars_setting))) p.maxbars = Number(data.maxbars_setting);
        p.message = data.message || (confirmed ? "Exness Demo confirmed" : "Disconnected");
        p.reconnecting = false;
        if (!confirmed) {
          p.status = "DISCONNECTED";
          p.stale = false;
        } else if (p.stale && p.ageSeconds > this.settings.staleAfterSeconds) {
          p.status = "STALE";
        } else {
          p.status = "CONNECTED";
          if (!p.lastUpdateAt) p.lastUpdateAt = Date.now();
        }
        this._updateHealthTimer(p, p.status === "CONNECTED");
      } catch (err) {
        p.connected = false;
        p.status = "DISCONNECTED";
        p.accountType = "NOT CONFIRMED";
        p.message = `MT5 bridge unreachable: ${err.message}`;
        p.reconnecting = false;
        this._updateHealthTimer(p, false);
      } finally {
        this._inFlightStatus = false;
        this.renderPanel();
      }
      return p;
    }

    async connectMt5() {
      const p = this.providers.mt5;
      p.status = "RECONNECTING";
      p.reconnecting = true;
      p.message = "Connecting to Exness Demo...";
      this.renderPanel();
      try {
        const res = await fetch(`${this.apiBase}/connect`, { method: "POST", cache: "no-store" });
        const data = await res.json();
        p.reconnecting = false;
        const confirmed = data.connected === true && data.account_type === "DEMO";
        p.connected = confirmed;
        p.accountType = data.account_type || "NOT CONFIRMED";
        p.server = data.server || null;
        p.company = data.company || null;
        if (Number.isFinite(Number(data.maxbars_setting))) p.maxbars = Number(data.maxbars_setting);
        p.message = data.message || (confirmed ? "Exness Demo confirmed" : "Connection failed");
        p.status = confirmed ? "CONNECTED" : "DISCONNECTED";
        if (confirmed) p.lastUpdateAt = Date.now();
        this._updateHealthTimer(p, confirmed);
        this.onNotify(confirmed ? `Exness MT5 Demo connected (${p.server})` : `MT5 connect failed: ${p.message}`);
      } catch (err) {
        p.reconnecting = false;
        p.connected = false;
        p.status = "DISCONNECTED";
        p.message = `Connect failed: ${err.message}`;
        this._updateHealthTimer(p, false);
        this.onNotify(`MT5 connect failed: ${err.message}`);
      }
      this.renderPanel();
      return p;
    }

    async disconnectMt5() {
      const p = this.providers.mt5;
      try {
        const res = await fetch(`${this.apiBase}/disconnect`, { method: "POST", cache: "no-store" });
        const data = await res.json();
        p.connected = false;
        p.status = "DISCONNECTED";
        p.reconnecting = false;
        p.accountType = data.account_type || "NOT CONFIRMED";
        p.message = data.message || "Disconnected by user";
        p.stale = false;
        this._updateHealthTimer(p, false);
        this.onNotify("Exness MT5 disconnected");
        if (this.activeProvider === "mt5" && this.settings.autoFailover && this.providers.biquote.status === "CONNECTED") {
          this.setActiveProvider("biquote", "auto-failover: MT5 disconnected");
        }
      } catch (err) {
        p.message = `Disconnect failed: ${err.message}`;
      }
      this.renderPanel();
      return p;
    }

    _evaluateFailover() {
      if (!this.settings.autoFailover) return;
      const activeId = this.settings.activeProvider;
      const primaryId = this.settings.primaryProvider;
      const backupId = this.backupProvider;
      const active = this.providers[activeId];
      const primary = this.providers[primaryId];
      const backup = this.providers[backupId];
      const now = Date.now();

      // Active provider down or stale -> failover to healthy backup ONLY if backup maps this symbol
      const sel = this.getSelectedMarket();
      const backupSupports = backupId === "mt5" ? Boolean(sel?.mt5) : Boolean(sel?.api);
      if (activeId === primaryId && (active.status === "DISCONNECTED" || active.status === "STALE")) {
        if (backup.status === "CONNECTED" && backupSupports) {
          this.setActiveProvider(backupId, `auto-failover: ${active.label} ${active.status}`);
          return;
        }
      }

      // Active is backup while primary is healthy for recoveryStabilitySeconds -> stable failback
      // Respect explicit manual override to backup unless backup fails.
      if (activeId === backupId && !this.manualOverride && primary.status === "CONNECTED" && primary.healthySince > 0) {
        const stableMs = now - primary.healthySince;
        if (stableMs >= this.settings.recoveryStabilitySeconds * 1000) {
          this.setActiveProvider(primaryId, `stable failback after ${Math.round(stableMs / 1000)}s`);
          return;
        }
      }

      // If currently on backup and backup died while primary is connected -> return immediately
      if (activeId === backupId && (backup.status === "DISCONNECTED" || backup.status === "STALE") && primary.status === "CONNECTED") {
        this.setActiveProvider(primaryId, `auto-failover: ${backup.label} ${backup.status}`);
      }
    }

    async fetchMt5Tick(mt5Symbol, opts = {}) {
      if (!mt5Symbol) throw new Error("Symbol not mapped for Exness MT5");
      const q = new URLSearchParams({ symbol: mt5Symbol });
      const res = await fetch(`${this.apiBase}/tick?${q}`, { cache: "no-store" });
      const data = await res.json();
      if (!data.ok) {
        if (!opts.passive && /not connected|disconnected|not set|unreachable/i.test(data.message || "")) {
          this.providers.mt5.connected = false;
          this.providers.mt5.status = "DISCONNECTED";
          this._updateHealthTimer(this.providers.mt5, false);
          this.renderPanel();
        }
        throw new Error(data.message || "MT5 tick unavailable");
      }
      if (!opts.passive) this.reportMt5Tick(data);
      return data;
    }

    async fetchMt5Candles(mt5Symbol, tf, options = {}) {
      if (!mt5Symbol) throw new Error("Symbol not mapped for Exness MT5");
      const mt5Tf = this.mt5Timeframe(tf);
      const qs = new URLSearchParams({ symbol: mt5Symbol, timeframe: mt5Tf });
      const start = options.start ?? this.settings.historyStart;
      const end = options.end ?? this.settings.historyEnd;
      const limit = options.limit ?? this.settings.historyLimit;
      if (start) qs.set("start", start);
      if (end) qs.set("end", end);
      if (options.limit || (!start && !end && limit)) qs.set("limit", String(options.limit || limit));
      const res = await fetch(`${this.apiBase}/candles?${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (!data.ok || !Array.isArray(data.candles)) {
        throw new Error(data.message || "MT5 historical candles unavailable");
      }
      this.historyMeta = {
        symbol: mt5Symbol,
        timeframe: mt5Tf,
        mode: data.mode,
        count: data.count,
        earliest_time: data.earliest_time,
        latest_time: data.latest_time,
        chunks_fetched: data.chunks_fetched,
        maxbars_setting: data.maxbars_setting,
        capped_by_maxbars: Boolean(data.capped_by_maxbars),
      };
      if (Number.isFinite(Number(data.maxbars_setting))) {
        this.providers.mt5.maxbars = Number(data.maxbars_setting);
      }
      // Deduplicate by timestamp and normalize to R007K17 candle shape.
      const seen = new Set();
      const bars = [];
      for (const row of data.candles) {
        const t = row.time;
        if (!t || seen.has(t)) continue;
        const o = Number(row.open), h = Number(row.high), l = Number(row.low), c = Number(row.close);
        if (!(Number.isFinite(o) && Number.isFinite(h) && Number.isFinite(l) && Number.isFinite(c) && h >= Math.max(o, c) && l <= Math.min(o, c))) continue;
        seen.add(t);
        bars.push({
          openTime: t,
          open: o,
          high: h,
          low: l,
          close: c,
          volume: Number(row.tick_volume) || 0,
          tickVolume: Number(row.tick_volume) || 0,
          spreadPoints: Number(row.spread_points) || 0,
          provider: "mt5",
        });
      }
      bars.sort((a, b) => Date.parse(a.openTime) - Date.parse(b.openTime));
      if (bars.length) {
        const tfMs = MT5_TF_MS[mt5Tf] || 900000;
        const lastBar = bars[bars.length - 1];
        const openMs = Date.parse(lastBar.openTime);
        lastBar.isOpen = Number.isFinite(openMs) && Date.now() < openMs + tfMs;
      }
      this.renderPanel();
      return { bars, meta: this.historyMeta };
    }

    async fetchMt5HistoryDepth(mt5Symbol, tf = null) {
      if (!mt5Symbol) throw new Error("Symbol not mapped for Exness MT5");
      const qs = new URLSearchParams({ symbol: mt5Symbol });
      if (tf) qs.set("timeframe", this.mt5Timeframe(tf));
      const res = await fetch(`${this.apiBase}/history-depth?${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (!data.ok) throw new Error(data.message || "History depth check failed");
      this.depthReport = data;
      this.renderPanel();
      return data;
    }

    renderPanel() {
      if (!this.panelEl) return;
      const mt5 = this.providers.mt5;
      const bq = this.providers.biquote;
      const s = this.settings;
      const selectedMarket = this.getSelectedMarket();
      const activeSymMap = selectedMarket
        ? (this.isMt5Active() ? (selectedMarket.mt5 || "Not mapped") : (selectedMarket.api || "Not mapped"))
        : "—";
      const meta = this.historyMeta;
      const depth = this.depthReport;
      const primaryLabel = s.primaryProvider === "mt5" ? "Exness MT5" : "Biquote";
      const backupLabel = this.backupProvider === "mt5" ? "Exness MT5" : "Biquote";
      const mt5Up = String(mt5.status || "").toUpperCase();
      const mt5Led = mt5Up === "CONNECTED" ? "green" : (/CONNECT|RECONNECT/.test(mt5Up) ? "yellow" : "red");
      const mt5LedsHtml = `<span class="mt5-leds" title="Green: Connected · Yellow: Connecting · Red: Disconnected"><span class="mt5-led green ${mt5Led === "green" ? "on" : ""}"><span class="mt5-led-core"></span></span><span class="mt5-led yellow ${mt5Led === "yellow" ? "on blink" : ""}"><span class="mt5-led-core"></span></span><span class="mt5-led red ${mt5Led === "red" ? "on" : ""}"><span class="mt5-led-core"></span></span></span>`;

      this.panelEl.innerHTML = `
        <div class="tv-section">
          <div class="tv-section-head">
            <h3>Active Data Feed</h3>
            <span class="tv-badge ${this.isMt5Active() ? "ok" : "mock"}">${escapeHtml(this.getActiveLabel().toUpperCase())}</span>
          </div>
          <div class="diagnostic-grid">
            <div class="diagnostic-row"><span>Active provider</span><strong>${escapeHtml(this.getActiveLabel())}</strong></div>
            <div class="diagnostic-row"><span>Primary / Backup</span><strong>${escapeHtml(primaryLabel)} / ${escapeHtml(backupLabel)}</strong></div>
            <div class="diagnostic-row"><span>Mapped symbol</span><strong>${escapeHtml(activeSymMap)}</strong></div>
            <div class="diagnostic-row"><span>Last transition</span><strong>${escapeHtml(this.lastFailoverReason || "Initial")}</strong></div>
          </div>
          <div class="diagnostic-actions" style="margin-top:8px">
            <button type="button" class="tv-btn ${s.activeProvider === "mt5" ? "primary" : "secondary"}" id="dsUseMt5">Use MT5</button>
            <button type="button" class="tv-btn ${s.activeProvider === "biquote" ? "primary" : "secondary"}" id="dsUseBiquote">Use Biquote</button>
          </div>
        </div>

        <div class="tv-section">
          <div class="tv-section-head">
            <h3>Exness MT5 (Demo · Read-Only)</h3>
            <div style="display:flex;align-items:center;gap:6px">${mt5LedsHtml}<span class="${badgeClass(mt5.status)}">${escapeHtml(mt5.status)}</span></div>
          </div>
          <div class="diagnostic-grid">
            <div class="diagnostic-row"><span>Account type</span><strong>${escapeHtml(mt5.accountType)}</strong></div>
            <div class="diagnostic-row"><span>Server</span><strong>${escapeHtml(mt5.server || "—")}</strong></div>
            <div class="diagnostic-row"><span>Tick freshness</span><strong>${escapeHtml(formatAge(mt5.ageSeconds))}</strong></div>
            <div class="diagnostic-row"><span>Last update</span><strong>${escapeHtml(formatUtcTime(mt5.lastUpdateAt || mt5.providerTime))}</strong></div>
            <div class="diagnostic-row"><span>Terminal maxbars</span><strong>${mt5.maxbars ? mt5.maxbars.toLocaleString() : "—"}</strong></div>
            <div class="diagnostic-row"><span>Status</span><strong>${escapeHtml(mt5.message)}</strong></div>
          </div>
          <div class="diagnostic-actions" style="margin-top:8px">
            <button type="button" class="tv-btn secondary" id="dsConnectMt5" ${mt5.connected ? "disabled" : ""}>Connect MT5</button>
            <button type="button" class="tv-btn secondary" id="dsDisconnectMt5" ${!mt5.connected ? "disabled" : ""}>Disconnect</button>
          </div>
        </div>

        <div class="tv-section">
          <div class="tv-section-head">
            <h3>Biquote</h3>
            <span class="${badgeClass(bq.status)}">${escapeHtml(bq.status)}</span>
          </div>
          <div class="diagnostic-grid">
            <div class="diagnostic-row"><span>Tick freshness</span><strong>${escapeHtml(formatAge(bq.ageSeconds))}</strong></div>
            <div class="diagnostic-row"><span>Last update</span><strong>${escapeHtml(formatUtcTime(bq.lastUpdateAt || bq.providerTime))}</strong></div>
            <div class="diagnostic-row"><span>Status</span><strong>${escapeHtml(bq.message)}</strong></div>
          </div>
        </div>

        <div class="tv-section">
          <div class="tv-section-head"><h3>Failover &amp; History</h3><span class="tv-badge">SETTINGS</span></div>
          <div style="display:grid;gap:6px;font-size:11px">
            <label style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span>Primary provider</span>
              <select id="dsPrimarySel" class="tv-input" style="width:128px;height:26px">
                <option value="mt5" ${s.primaryProvider === "mt5" ? "selected" : ""}>Exness MT5</option>
                <option value="biquote" ${s.primaryProvider === "biquote" ? "selected" : ""}>Biquote</option>
              </select>
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span>Automatic failover</span>
              <input type="checkbox" id="dsAutoFailover" ${s.autoFailover ? "checked" : ""}>
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span>Stale threshold (sec)</span>
              <input type="number" id="dsStaleSec" class="tv-input" min="5" max="600" value="${s.staleAfterSeconds}" style="width:84px;height:26px">
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span>Failback stability (sec)</span>
              <input type="number" id="dsStabilitySec" class="tv-input" min="5" max="300" value="${s.recoveryStabilitySeconds}" style="width:84px;height:26px">
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span>MT5 bar count</span>
              <input type="number" id="dsHistoryLimit" class="tv-input" min="50" max="${mt5.maxbars || 100000}" value="${s.historyLimit}" style="width:96px;height:26px">
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span>Range start (UTC)</span>
              <input type="date" id="dsHistoryStart" class="tv-input" value="${escapeHtml(s.historyStart ? s.historyStart.slice(0, 10) : "")}" style="width:128px;height:26px">
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span>Range end (UTC)</span>
              <input type="date" id="dsHistoryEnd" class="tv-input" value="${escapeHtml(s.historyEnd ? s.historyEnd.slice(0, 10) : "")}" style="width:128px;height:26px">
            </label>
          </div>
          <div class="diagnostic-actions" style="margin-top:8px">
            <button type="button" class="tv-btn secondary" id="dsApplyHistory">Apply History</button>
            <button type="button" class="tv-btn secondary" id="dsClearRange">Clear Range</button>
            <button type="button" class="tv-btn secondary" id="dsCheckDepth" ${!mt5.connected || !selectedMarket?.mt5 ? "disabled" : ""}>Check Depth</button>
          </div>
          ${meta ? `
            <div class="diagnostic-grid" style="margin-top:8px">
              <div class="diagnostic-row"><span>Loaded (${escapeHtml(meta.symbol)} ${escapeHtml(meta.timeframe)})</span><strong>${meta.count.toLocaleString()} bars · ${meta.chunks_fetched}ch</strong></div>
              <div class="diagnostic-row"><span>Earliest → Latest</span><strong>${escapeHtml((meta.earliest_time || "").slice(0, 10))} → ${escapeHtml((meta.latest_time || "").slice(0, 10))}</strong></div>
              <div class="diagnostic-row"><span>Cap status</span><strong>${meta.capped_by_maxbars ? "Hit maxbars cap" : "Full available depth"}</strong></div>
            </div>
          ` : ""}
          ${depth && depth.ok && depth.timeframes ? `
            <div class="diagnostic-grid" style="margin-top:8px">
              ${Object.entries(depth.timeframes).map(([tf, info]) => `
                <div class="diagnostic-row"><span>${escapeHtml(depth.symbol)} ${escapeHtml(tf)}</span><strong>${info.available ? `${info.count.toLocaleString()} · ${(info.earliest_time || "").slice(0, 10)}${info.capped_by_maxbars ? " (cap)" : ""}` : "No data"}</strong></div>
              `).join("")}
            </div>
          ` : ""}
        </div>
      `;

      const byId = (id) => this.panelEl.querySelector(`#${id}`);
      byId("dsUseMt5")?.addEventListener("click", () => this.setActiveProvider("mt5", "manual switch"));
      byId("dsUseBiquote")?.addEventListener("click", () => this.setActiveProvider("biquote", "manual switch"));
      byId("dsConnectMt5")?.addEventListener("click", () => this.connectMt5());
      byId("dsDisconnectMt5")?.addEventListener("click", () => this.disconnectMt5());
      byId("dsPrimarySel")?.addEventListener("change", (e) => this.setPrimaryProvider(e.target.value));
      byId("dsAutoFailover")?.addEventListener("change", (e) => this.setAutoFailover(e.target.checked));
      byId("dsStaleSec")?.addEventListener("change", (e) => this.setStaleAfter(e.target.value));
      byId("dsStabilitySec")?.addEventListener("change", (e) => this.setRecoveryStability(e.target.value));
      byId("dsApplyHistory")?.addEventListener("click", () => {
        const startVal = byId("dsHistoryStart")?.value || "";
        const endVal = byId("dsHistoryEnd")?.value || "";
        this.setHistoryOptions({
          historyLimit: byId("dsHistoryLimit")?.value || 5000,
          historyStart: startVal ? `${startVal}T00:00:00Z` : "",
          historyEnd: endVal ? `${endVal}T23:59:59Z` : "",
        });
      });
      byId("dsClearRange")?.addEventListener("click", () => {
        this.setHistoryOptions({ historyStart: "", historyEnd: "" });
      });
      byId("dsCheckDepth")?.addEventListener("click", async () => {
        const m = this.getSelectedMarket();
        if (!m?.mt5) return;
        this.onNotify(`Checking MT5 historical depth for ${m.mt5}...`);
        try {
          await this.fetchMt5HistoryDepth(m.mt5);
          this.onNotify(`Depth loaded for ${m.mt5}`);
        } catch (err) {
          this.onNotify(`Depth check failed: ${err.message}`);
        }
      });
    }
  }

  window.R007K17DataManager = DataProviderManager;
})();
