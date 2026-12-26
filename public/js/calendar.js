/**
 * EconomicCalendarPanel
 * Renders FMP + Fed/BoE/BoJ RSS events in BST (UTC+6) with 3D LED indicators
 * and a compact 20px-row mini-calendar strip.
 */
export class EconomicCalendarPanel {
  constructor(rootEl, options = {}) {
    this.rootEl = rootEl;
    this.endpoint = options.endpoint || '/api/calendar';
    this.events = [];
    this.sources = {};
    this.timezoneLabel = 'BST (UTC+6)';
    this._renderShell();
  }

  _renderShell() {
    if (!this.rootEl) return;
    this.rootEl.innerHTML = `
      <div class="cal-sources" data-role="sources"></div>
      <div class="mini-cal" data-role="mini-cal"></div>
      <ul class="cal-list" data-role="events" aria-label="Upcoming economic events">
        <li class="cal-empty">Loading economic calendar…</li>
      </ul>
    `;
    this.sourcesEl = this.rootEl.querySelector('[data-role="sources"]');
    this.miniCalEl = this.rootEl.querySelector('[data-role="mini-cal"]');
    this.eventsEl = this.rootEl.querySelector('[data-role="events"]');
    this._renderMiniCalendar(new Set());
  }

  _ledClass(impact = 'low') {
    const level = String(impact).toLowerCase();
    if (level === 'high' || level === 'error') return 'led--high';
    if (level === 'medium' || level === 'warning') return 'led--medium';
    if (level === 'ok' || level === 'low') return 'led--ok';
    return 'led--idle';
  }

  _renderSources() {
    if (!this.sourcesEl) return;
    const labels = [
      ['fmp', 'FMP'],
      ['fed', 'Fed'],
      ['boe', 'BoE'],
      ['boj', 'BoJ'],
    ];

    this.sourcesEl.replaceChildren(
      ...labels.map(([key, label]) => {
        const info = this.sources[key] || { status: 'idle', count: 0 };
        const chip = document.createElement('span');
        chip.className = 'cal-source-chip';
        const ledClass =
          info.status === 'ok'
            ? 'led--ok'
            : info.status === 'unconfigured'
              ? 'led--idle'
              : 'led--medium';

        const led = document.createElement('span');
        led.className = `led ${ledClass}`;
        led.setAttribute('aria-hidden', 'true');

        const text = document.createElement('span');
        text.textContent = `${label}${info.count ? ` (${info.count})` : ''}`;
        chip.append(led, text);
        chip.title = info.detail || `${label}: ${info.status}`;
        return chip;
      })
    );
  }

  _renderMiniCalendar(eventDays) {
    if (!this.miniCalEl) return;
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const today = now.getDate();
    const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(now);
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const header = document.createElement('div');
    header.className = 'mini-cal__header';
    const title = document.createElement('span');
    title.textContent = monthLabel;
    const tz = document.createElement('span');
    tz.textContent = this.timezoneLabel;
    header.append(title, tz);

    const grid = document.createElement('div');
    grid.className = 'mini-cal__grid';

    for (let i = 0; i < firstWeekday; i += 1) {
      const spacer = document.createElement('span');
      spacer.className = 'mini-cal__cell';
      spacer.textContent = '';
      grid.append(spacer);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const cell = document.createElement('span');
      cell.className = 'mini-cal__cell';
      cell.textContent = String(day);
      if (day === today) cell.classList.add('is-today');
      if (eventDays.has(day)) cell.classList.add('is-event');
      grid.append(cell);
    }

    this.miniCalEl.replaceChildren(header, grid);
  }

  _renderEvents() {
    if (!this.eventsEl) return;
    if (!this.events.length) {
      const empty = document.createElement('li');
      empty.className = 'cal-empty';
      empty.textContent = 'No events loaded yet. Configure FMP_API_KEY or check central bank RSS connectivity.';
      this.eventsEl.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const ev of this.events.slice(0, 40)) {
      const li = document.createElement('li');
      li.className = 'cal-item';

      const led = document.createElement('span');
      led.className = `led ${this._ledClass(ev.impact)}`;
      led.title = `Impact: ${ev.impact || 'low'}`;
      led.setAttribute('aria-hidden', 'true');

      const body = document.createElement('div');
      const meta = document.createElement('div');
      meta.className = 'cal-item__meta';
      meta.textContent = `${ev.source || 'FEED'} · ${ev.currency || 'ALL'} · ${ev.labelBst || 'TBD'}`;

      const title = document.createElement('div');
      title.className = 'cal-item__title';
      title.textContent = ev.title || 'Economic Event';

      body.append(meta, title);
      li.append(led, body);
      fragment.append(li);
    }

    this.eventsEl.replaceChildren(fragment);
  }

  async load({ forceRefresh = false } = {}) {
    const url = forceRefresh ? `${this.endpoint}?refresh=1` : this.endpoint;
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      this.events = Array.isArray(data.events) ? data.events : [];
      this.sources = data.sources || {};
      this.timezoneLabel = data.timezoneLabel || 'BST (UTC+6)';

      const eventDays = new Set();
      for (const ev of this.events) {
        if (ev.dateBst) {
          const dayNum = Number.parseInt(ev.dateBst.slice(8, 10), 10);
          if (Number.isFinite(dayNum)) eventDays.add(dayNum);
        }
      }

      this._renderSources();
      this._renderMiniCalendar(eventDays);
      this._renderEvents();
    } catch {
      this._renderSources();
      if (this.eventsEl) {
        const empty = document.createElement('li');
        empty.className = 'cal-empty';
        empty.textContent = 'Calendar API unreachable.';
        this.eventsEl.replaceChildren(empty);
      }
    }
  }
}
