/**
 * DataProviderManager
 * Manages MT5 read-only proxy + Biquote feed with automatic failover and health tracking.
 */
export class DataProviderManager {
  constructor(options = {}) {
    this.defaults = options.defaults || {};
    this.runtimeConfig = options.runtimeConfig || {};
    this.preferredProvider = options.preferredProvider || this.defaults.primaryProvider || 'mt5';
    this.autoFailover = options.autoFailover ?? true;
    this.maxFailures = this.defaults.failover?.maxConsecutiveFailures ?? 2;
    this.cooldownMs = this.defaults.failover?.cooldownMs ?? 30_000;
    this.timeoutMs = this.defaults.failover?.requestTimeoutMs ?? 5000;

    this.listeners = new Set();
    this.activeProvider = this.preferredProvider;
    this.state = {
      mt5: {
        id: 'mt5',
        label: this.defaults.providers?.mt5?.label || 'MT5 Bridge',
        enabled: Boolean(this.runtimeConfig.providers?.mt5Configured),
        status: this.runtimeConfig.providers?.mt5Configured ? 'idle' : 'unconfigured',
        failures: 0,
        lastError: null,
        cooldownUntil: 0,
      },
      biquote: {
        id: 'biquote',
        label: this.defaults.providers?.biquote?.label || 'Biquote Feed',
        enabled: Boolean(this.runtimeConfig.providers?.biquoteEnabled ?? true),
        status: this.runtimeConfig.providers?.biquoteBaseUrl ? 'idle' : 'standby',
        failures: 0,
        lastError: null,
        cooldownUntil: 0,
      },
    };
  }

  onStatusChange(listener) {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  emit() {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) listener(snap);
  }

  getSnapshot() {
    return {
      activeProvider: this.activeProvider,
      autoFailover: this.autoFailover,
      providers: {
        mt5: { ...this.state.mt5 },
        biquote: { ...this.state.biquote },
      },
    };
  }

  setPreferences({ preferredProvider, autoFailover }) {
    if (preferredProvider && this.state[preferredProvider]) {
      this.preferredProvider = preferredProvider;
      this.activeProvider = preferredProvider;
    }
    if (typeof autoFailover === 'boolean') {
      this.autoFailover = autoFailover;
    }
    this.emit();
  }

  _getOrder() {
    const fallback = this.preferredProvider === 'mt5' ? 'biquote' : 'mt5';
    return this.autoFailover ? [this.preferredProvider, fallback] : [this.preferredProvider];
  }

  _markSuccess(providerId) {
    const entry = this.state[providerId];
    entry.status = 'ok';
    entry.failures = 0;
    entry.lastError = null;
    entry.cooldownUntil = 0;
    this.activeProvider = providerId;
    this.emit();
  }

  _markFailure(providerId, message) {
    const entry = this.state[providerId];
    entry.failures += 1;
    entry.lastError = message;
    if (entry.failures >= this.maxFailures) {
      entry.status = 'error';
      entry.cooldownUntil = Date.now() + this.cooldownMs;
    } else {
      entry.status = 'degraded';
    }
    this.emit();
  }

  async _fetchJson(url) {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return res.json();
  }

  async fetchQuote(symbolMapping) {
    const symbolId = symbolMapping?.id || symbolMapping;
    const order = this._getOrder();

    for (const providerId of order) {
      const entry = this.state[providerId];
      if (!entry.enabled || Date.now() < entry.cooldownUntil) continue;

      try {
        if (providerId === 'mt5') {
          const mt5Symbol = encodeURIComponent(symbolMapping?.mt5 || symbolId);
          const data = await this._fetchJson(`/api/mt5/quote?symbol=${mt5Symbol}`);
          this._markSuccess('mt5');
          return { provider: 'mt5', symbol: symbolId, data };
        }

        if (providerId === 'biquote') {
          const base = this.runtimeConfig.providers?.biquoteBaseUrl;
          if (!base) continue;
          const bqSymbol = encodeURIComponent(symbolMapping?.biquote || symbolId);
          const data = await this._fetchJson(`${base}/quote?symbol=${bqSymbol}`);
          this._markSuccess('biquote');
          return { provider: 'biquote', symbol: symbolId, data };
        }
      } catch (err) {
        this._markFailure(providerId, err?.message || 'Request failed');
      }
    }

    return { provider: null, symbol: symbolId, data: null };
  }

  async probeHealth() {
    if (this.runtimeConfig.providers?.mt5Configured) {
      try {
        await this._fetchJson('/api/mt5/health');
        this._markSuccess('mt5');
      } catch (err) {
        this._markFailure('mt5', err?.message || 'Unreachable');
      }
    } else {
      this.emit();
    }
  }
}
