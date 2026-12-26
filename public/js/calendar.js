/**
 * EconomicCalendarPanel
 * FMP + Fed/BoE/BoJ RSS normalized to BST (UTC+6).
 * Features Red (default) / Org / Yel filters, 20px mini-calendar with red-date
 * click-to-filter, single-line expandable rows, and 30-min countdown bar + 20px 3D LEDs.
 */
export class EconomicCalendarPanel {
  constructor(rootEl, options = {}) {
    this.rootEl = rootEl;
    this.endpoint = options.endpoint || '/api/calendar';
    this.events = [];
    this.sources = {};
    this.timezoneLabel = 'BST (UTC+6)';
    this.filters = new Set(['high']); // Red default
    this.selectedDate = null;
    this.expandedId = null;
    this._renderShell();
  }

  _renderShell() {
    if (!this.rootEl) return;
    this.rootEl.innerHTML = `
      <div class="cal-countdown" data-role="countdown"></div>
      <div class="cal-sources" data-role="sources"></div>
      <div class="cal-filters" data-role="filters">
        <button type="button" class="cal-flt is-red is-active" data-impact="high">Red</button>
        <button type="button" class="cal-flt is-org" data-impact="medium">Org</button>
        <button type="button" class="cal-flt is-yel" data-impact="low">Yel</button>
        <button type="button" class="cal-flt" data-role="clear-date" hidden>All Days</button>
      </div>
      <div class="mini-cal" data-role="mini-cal"></div>
      <ul class="cal-list" data-role="events" aria-label="Economic calendar events">
        <li class="cal-empty">Loading economic calendar…</li>
      </ul>
    `;
    this.countdownEl = this.rootEl.querySelector('[data-role="countdown"]');
    this.sourcesEl = this.rootEl.querySelector('[data-role="sources"]');
    this.filtersEl = this.rootEl.querySelector('[data-role="filters"]');
    this.clearDateBtn = this.rootEl.querySelector('[data-role="clear-date"]');
    this.miniCalEl = this.rootEl.querySelector('[data-role="mini-cal"]');
    this.eventsEl = this.rootEl.querySelector('[data-role="events"]');

    this.filtersEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn === this.clearDateBtn) {
        this.selectedDate = null;
        this.clearDateBtn.hidden = true;
        this._renderMiniCalendar();
        this._renderEvents();
        return;
      }
      const impact = btn.dataset.impact;
      if (!impact) return;
      if (this.filters.has(impact) && this.filters.size > 1) {
        this.filters.delete(impact);
        btn.classList.remove('is-active');
      } else {
        this.filters.add(impact);
        btn.classList.add('is-active');
      }
      this._renderEvents();
    });

    this._renderMiniCalendar();
    this._renderCountdown();
    setInterval(() => this._renderCountdown(), 10_000);
  }

  _normalizeImpact(ev) {
    const raw = String(ev.impact || 'low').toLowerCase();
    if (raw === 'high' || raw === 'red') return 'high';
    if (raw === 'medium' || raw === 'orange' || raw === 'org') return 'medium';
    return 'low';
  }

  _ledClass(impact) {
    if (impact === 'high') return 'led--high';
    if (impact === 'medium') return 'led--medium';
    return 'led--ok';
  }

  _renderCountdown() {
    if (!this.countdownEl) return;
    const now = Date.now();
    const upcomingHigh = this.events
      .filter((e) => this._normalizeImpact(e) === 'high' && e.iso)
      .map((e) => ({ ev: e, diffMin: Math.round((Date.parse(e.iso) - now) / 60_000) }))
      .filter((x) => x.diffMin >= -15 && x.diffMin <= 30)
      .sort((a, b) => a.diffMin - b.diffMin)[0];

    const led = document.createElement('span');
    led.className = `led led--20 ${upcomingHigh ? 'led--high is-blink' : 'led--ok'}`;
    led.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    if (upcomingHigh) {
      const label = upcomingHigh.diffMin >= 0 ? `in ${upcomingHigh.diffMin}m` : `${Math.abs(upcomingHigh.diffMin)}m ago`;
      text.textContent = `HIGH IMPACT ${label}: ${upcomingHigh.ev.currency} ${upcomingHigh.ev.title.slice(0, 26)}`;
    } else {
      text.textContent = 'No red-folder event within 30m';
    }
    this.countdownEl.replaceChildren(led, text);
  }

  _renderSources() {
    if (!this.sourcesEl) return;
    const defs = [['fmp', 'FMP'], ['fed', 'Fed'], ['boe', 'BoE'], ['boj', 'BoJ']];
    this.sourcesEl.replaceChildren(
      ...defs.map(([key, label]) => {
        const info = this.sources[key] || { status: 'idle', count: 0 };
        const chip = document.createElement('span');
        chip.className = 'cal-source-chip';
        const led = document.createElement('span');
        led.className = `led ${info.status === 'ok' ? 'led--ok' : info.status === 'unconfigured' ? 'led--idle' : 'led--medium'}`;
        led.setAttribute('aria-hidden', 'true');
        const txt = document.createElement('span');
        txt.textContent = `${label}${info.count ? ` (${info.count})` : ''}`;
        chip.append(led, txt);
        chip.title = info.detail || `${label}: ${info.status}`;
        return chip;
      })
    );
  }

  _renderMiniCalendar() {
    if (!this.miniCalEl) return;
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const today = now.getDate();
    const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(now);
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const redDays = new Set();
    const eventDays = new Set();
    for (const ev of this.events) {
      if (!ev.dateBst) continue;
      const d = Number.parseInt(ev.dateBst.slice(8, 10), 10);
      if (!Number.isFinite(d)) continue;
      eventDays.add(d);
      if (this._normalizeImpact(ev) === 'high') redDays.add(d);
    }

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
      grid.append(spacer);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'mini-cal__cell';
      cell.textContent = String(day);
      if (day === today) cell.classList.add('is-today');
      if (eventDays.has(day)) cell.classList.add('is-event');
      if (redDays.has(day)) cell.classList.add('is-red-date');
      if (this.selectedDate === dateStr) cell.classList.add('is-selected');
      cell.addEventListener('click', () => {
        this.selectedDate = this.selectedDate === dateStr ? null : dateStr;
        if (this.clearDateBtn) this.clearDateBtn.hidden = !this.selectedDate;
        this._renderMiniCalendar();
        this._renderEvents();
      });
      grid.append(cell);
    }

    this.miniCalEl.replaceChildren(header, grid);
  }

  _renderEvents() {
    if (!this.eventsEl) return;
    const filtered = this.events.filter((ev) => {
      const impOk = this.filters.has(this._normalizeImpact(ev));
      const dateOk = !this.selectedDate || ev.dateBst === this.selectedDate;
      return impOk && dateOk;
    });

    if (!filtered.length) {
      const empty = document.createElement('li');
      empty.className = 'cal-empty';
      empty.textContent = this.selectedDate
        ? `No matching events for ${this.selectedDate}.`
        : 'No events match the active Red/Org/Yel filter.';
      this.eventsEl.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const ev of filtered.slice(0, 60)) {
      const impact = this._normalizeImpact(ev);
      const isExpanded = this.expandedId === ev.id;

      const li = document.createElement('li');
      li.className = `cal-item${isExpanded ? ' is-expanded' : ''}`;

      const rowBtn = document.createElement('button');
      rowBtn.type = 'button';
      rowBtn.className = 'cal-item__row';
      rowBtn.addEventListener('click', () => {
        this.expandedId = isExpanded ? null : ev.id;
        this._renderEvents();
      });

      const led = document.createElement('span');
      led.className = `led ${this._ledClass(impact)}`;
      led.setAttribute('aria-hidden', 'true');

      const summary = document.createElement('span');
      summary.className = 'cal-item__summary';
      summary.textContent = `${ev.timeBst || '--:--'} · ${ev.currency || 'ALL'} · ${ev.title || 'Event'}`;

      rowBtn.append(led, summary);
      li.append(rowBtn);

      if (isExpanded) {
        const detail = document.createElement('div');
        detail.className = 'cal-item__detail';
        detail.innerHTML = `
          <div><strong>Source:</strong> ${ev.sourceName || ev.source || 'Feed'} (${ev.dateBst || 'TBD'} ${ev.timeBst || ''} BST)</div>
          <div class="cal-item__stats">
            <span>Prev: <b>${ev.previous ?? '—'}</b></span>
            <span>Fcst: <b>${ev.estimate ?? '—'}</b></span>
            <span>Act: <b>${ev.actual ?? '—'}</b></span>
          </div>
          ${ev.url ? `<a href="${ev.url}" target="_blank" rel="noopener noreferrer" class="cal-link">Open Link ↗</a>` : ''}
        `;
        li.append(detail);
      }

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
      this._renderSources();
      this._renderCountdown();
      this._renderMiniCalendar();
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
