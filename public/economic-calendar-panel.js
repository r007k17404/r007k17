/* R007K17 Dedicated Economic Calendar Panel (Phase 01)
 * - Separate from AI features and chart UI.
 * - Primary provider: FMP (via backend FMP_API_KEY env var).
 * - Verified official RSS: Fed, BoE, BoJ.
 * - ForexFactory mirror strictly disabled pending licensing verification.
 * - Default filter: High impact only; Medium/Low toggled manually.
 * - Timestamps in Bangladesh Standard Time (UTC+6).
 */
(() => {
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function injectStyles() {
    if (document.getElementById('r007k17-cal-css')) return;
    const style = document.createElement('style');
    style.id = 'r007k17-cal-css';
    style.textContent = `
      .ec-wrap{display:flex;flex-direction:column;gap:6px;padding-bottom:12px}
      .ec-top{display:flex;align-items:center;justify-content:space-between;gap:4px}
      .ec-filters{display:flex;gap:4px}
      .ec-chip{appearance:none;border:1px solid #2b3a4f;background:#111a26;color:#94a3b8;font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;cursor:pointer;line-height:1.4}
      .ec-chip.high.active{background:rgba(239,68,68,.2);border-color:rgba(239,68,68,.6);color:#f87171}
      .ec-chip.medium.active{background:rgba(249,115,22,.2);border-color:rgba(249,115,22,.6);color:#fb923c}
      .ec-chip.low.active{background:rgba(234,179,8,.18);border-color:rgba(234,179,8,.55);color:#facc15}
      .ec-ref{appearance:none;border:1px solid #2b3a4f;background:#111a26;color:#94a3b8;border-radius:5px;padding:2px 7px;font-size:10px;cursor:pointer}
      .ec-ref:hover{color:#e2e8f0;background:#1a2636}
      .ec-countdown{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;border-radius:6px;border:1px solid rgba(239,68,68,.35);background:rgba(239,68,68,.09);font-size:11px}
      .ec-countdown-time{font-weight:800;color:#f87171;font-variant-numeric:tabular-nums}
      .ec-cal{border:1px solid #1f2e42;border-radius:7px;background:#0d1520;padding:5px 6px}
      .ec-cal-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}
      .ec-cal-title{font-size:10.5px;font-weight:700;color:#e5edf7}
      .ec-cal-nav{appearance:none;border:0;background:#162232;color:#cbd5e1;border-radius:4px;width:20px;height:18px;cursor:pointer;font-size:9px;line-height:1}
      .ec-cal-nav:hover{background:#23354c;color:#fff}
      .ec-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
      .ec-cal-dow{font-size:8.5px;font-weight:700;color:#64748b;padding:1px 0}
      .ec-day{appearance:none;border:1px solid transparent;background:#111a26;color:#cbd5e1;border-radius:4px;height:20px;font-size:9.5px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:0;line-height:1}
      .ec-day:hover{border-color:#3b5373;background:#1a283a}
      .ec-day.empty{background:transparent;border:0;cursor:default}
      .ec-day.today{border-color:#60a5fa}
      .ec-day.selected{outline:1.5px solid #93c5fd;outline-offset:-1px}
      .ec-day.has-high{background:rgba(239,68,68,.24);border-color:rgba(239,68,68,.65);color:#fca5a5;font-weight:800}
      .ec-day.has-med{background:rgba(249,115,22,.18);border-color:rgba(249,115,22,.5);color:#fdba74}
      .ec-day.has-low{background:rgba(234,179,8,.14);border-color:rgba(234,179,8,.42);color:#fde047}
      .ec-day-dots{display:flex;align-items:center;justify-content:center;gap:2px;margin-top:1px;line-height:1}
      .ec-day-dot{width:4px;height:4px;border-radius:999px;display:inline-block}
      .ec-day-dot.high{background:#ef4444;box-shadow:0 0 4px rgba(239,68,68,.8)}
      .ec-day-dot.med{background:#f97316;box-shadow:0 0 4px rgba(249,115,22,.75)}
      .ec-day-dot.low{background:#eab308;box-shadow:0 0 4px rgba(234,179,8,.7)}
      .ec-cal-foot{display:flex;align-items:center;justify-content:space-between;margin-top:4px;font-size:9px;color:#64748b}
      .ec-list{display:flex;flex-direction:column;gap:3px}
      details.ec-ev{border:1px solid #1c293a;border-radius:5px;background:#0f1722;overflow:hidden}
      details.ec-ev>summary{list-style:none;cursor:pointer;padding:5px 8px;display:grid;grid-template-columns:10px 44px 1fr auto;align-items:center;gap:6px;user-select:none;font-size:11px}
      details.ec-ev>summary::-webkit-details-marker{display:none}
      details.ec-ev>summary:hover{background:#142030}
      .ec-ball{width:7px;height:7px;border-radius:999px;display:inline-block}
      .ec-ball.High{background:#ef4444;box-shadow:0 0 6px rgba(239,68,68,.55)}
      .ec-ball.Medium{background:#f97316;box-shadow:0 0 5px rgba(249,115,22,.45)}
      .ec-ball.Low{background:#eab308}
      .ec-ccy{font-weight:700;color:#e5edf7;font-size:10.5px}
      .ec-name{color:#94a3b8;font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ec-time{color:#cbd5e1;font-size:10px;font-variant-numeric:tabular-nums;white-space:nowrap}
      .ec-detail{padding:6px 8px;border-top:1px solid #1c2a3c;background:#0b1119;font-size:10.5px;display:flex;flex-direction:column;gap:4px}
      .ec-detail-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
      .ec-detail .k{font-size:9px;color:#64748b;text-transform:uppercase}
      .ec-detail .v{font-weight:700;color:#f1f5f9}
      .ec-foot{font-size:9.5px;color:#64748b;text-align:center;padding-top:4px;border-top:1px solid rgba(148,163,184,.08)}
      .ec-empty{font-size:11px;color:#64748b;text-align:center;padding:10px 4px}
      @keyframes ecBlink{0%,100%{opacity:1;filter:brightness(1.25);box-shadow:0 0 12px rgba(255,40,40,.95),0 0 20px rgba(255,20,20,.55)}50%{opacity:.4;filter:brightness(.7);box-shadow:0 0 2px rgba(239,68,68,.2)}}
      .ec-leds{display:flex;align-items:center;gap:5px;flex-shrink:0}
      .ec-led{width:20px;height:20px;border-radius:50%;padding:2px;box-sizing:border-box;background:linear-gradient(145deg,#6f757e 0%,#14171c 48%,#4f565f 100%);box-shadow:0 2px 5px rgba(0,0,0,.75),inset 0 1px 1px rgba(255,255,255,.35);display:flex;align-items:center;justify-content:center;position:relative;transition:all .2s}
      .ec-led-core{width:100%;height:100%;border-radius:50%;position:relative;overflow:hidden;box-shadow:inset 0 -2px 4px rgba(0,0,0,.55)}
      .ec-led-core::before{content:"";position:absolute;top:1px;left:2px;right:4px;height:48%;border-radius:50%;background:linear-gradient(180deg,rgba(255,255,255,.88) 0%,rgba(255,255,255,.15) 75%,rgba(255,255,255,0) 100%);pointer-events:none}
      .ec-led.red .ec-led-core{background:radial-gradient(circle at 48% 62%,#4b1313 0%,#260707 75%,#140303 100%);opacity:.42}
      .ec-led.green .ec-led-core{background:radial-gradient(circle at 48% 62%,#133b10 0%,#071f06 75%,#031102 100%);opacity:.42}
      .ec-led.red.on .ec-led-core{background:radial-gradient(circle at 48% 58%,#ff6b6b 0%,#e51c1c 46%,#7e0000 100%);opacity:1;box-shadow:0 0 8px rgba(255,40,40,.85),inset 0 -2px 4px rgba(90,0,0,.7)}
      .ec-led.green.on .ec-led-core{background:radial-gradient(circle at 48% 58%,#d9ff4d 0%,#63d600 48%,#1d6e00 100%);opacity:1;box-shadow:0 0 8px rgba(102,235,0,.85),inset 0 -2px 4px rgba(10,60,0,.65)}
      .ec-led.red.blink{animation:ecBlink .85s infinite}
      .ec-led.red.blink .ec-led-core{background:radial-gradient(circle at 48% 58%,#ff7a7a 0%,#ff1a1a 46%,#8a0000 100%);opacity:1}
      .ec-cdbar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:7px;font-size:11px;font-weight:700;letter-spacing:.03em;border:1px solid #1e3142;background:#0b151e;color:#94a3b8}
      .ec-cdbar.safe{background:rgba(16,185,129,.1);border-color:rgba(16,185,129,.35);color:#34d399}
      .ec-cdbar.warn{background:rgba(239,68,68,.14);border-color:rgba(239,68,68,.48);color:#fca5a5}
      .ec-cdbar.blink{background:rgba(239,68,68,.24);border-color:#ef4444;color:#fee2e2;animation:ecBlink 1s infinite}
      .ec-cdbar-val{font-variant-numeric:tabular-nums;font-size:12px;font-weight:900;letter-spacing:.05em}
      .tv-rail-btn[data-open-pane="calendar"]{position:relative}
      .tv-rail-btn[data-open-pane="calendar"] .ec-rail-dot{position:absolute;top:5px;right:5px;width:7px;height:7px;border-radius:999px;background:#10b981;border:1px solid #0b1119;pointer-events:none}
      .tv-rail-btn[data-open-pane="calendar"] .ec-rail-dot.red{background:#ef4444;box-shadow:0 0 6px rgba(239,68,68,.75)}
      .tv-rail-btn[data-open-pane="calendar"] .ec-rail-dot.blink{background:#ff3b3b;animation:ecBlink .85s infinite}
    `;
    document.head.appendChild(style);
  }

  function formatCountdown(targetIso) {
    if (!targetIso) return null;
    const ms = Date.parse(targetIso) - Date.now();
    if (!Number.isFinite(ms)) return null;
    if (ms <= 0) return 'NOW / RELEASED';
    const sec = Math.floor(ms / 1000);
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const p = (x) => String(x).padStart(2, '0');
    return (d > 0 ? `${d}d ` : '') + `${p(h)}:${p(m)}:${p(s)}`;
  }

  function createEconomicCalendarPanel() {
    injectStyles();
    let container = null;
    let data = null;
    let loading = false;
    let error = null;
    let timerId = null;
    // Default strictly to High impact only; Medium and Low enabled manually.
    const activeImpacts = new Set(['High']);
    let activePairOnly = false;
    const nowBst = new Date(Date.now() + 6 * 3600 * 1000);
    let viewYear = nowBst.getUTCFullYear();
    let viewMonth = nowBst.getUTCMonth(); // 0..11
    let viewScope = 'month'; // 'month' (default) | 'year'
    let selectedDate = null; // 'YYYY-MM-DD' in BST or null for all

    function dateKeyOf(ev) {
      const tb = String(ev?.time_bst || '');
      const m = tb.match(/^(\d{4}-\d{2}-\d{2})/);
      return m ? m[1] : null;
    }

    function buildMiniCalendarHtml(allEvents) {
      const byDate = {};
      for (const ev of allEvents) {
        const dk = dateKeyOf(ev);
        if (!dk) continue;
        if (!byDate[dk]) byDate[dk] = { High: 0, Medium: 0, Low: 0 };
        if (ev.impact === 'High') byDate[dk].High += 1;
        else if (ev.impact === 'Medium') byDate[dk].Medium += 1;
        else byDate[dk].Low += 1;
      }
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const firstDow = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
      const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
      const todayKey = `${nowBst.getUTCFullYear()}-${String(nowBst.getUTCMonth() + 1).padStart(2, '0')}-${String(nowBst.getUTCDate()).padStart(2, '0')}`;
      const cells = [];
      for (let i = 0; i < firstDow; i++) cells.push('<div class="ec-day empty"></div>');
      for (let d = 1; d <= daysInMonth; d++) {
        const dk = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const info = byDate[dk];
        let cls = 'ec-day';
        const dots = [];
        let title = dk;
        if (info) {
          if (info.High > 0 && activeImpacts.has('High')) {
            cls += ' has-high';
            dots.push('<span class="ec-day-dot high"></span>');
          }
          if (info.Medium > 0 && activeImpacts.has('Medium')) {
            if (!cls.includes('has-high')) cls += ' has-med';
            dots.push('<span class="ec-day-dot med"></span>');
          }
          if (info.Low > 0 && activeImpacts.has('Low')) {
            if (!cls.includes('has-high') && !cls.includes('has-med')) cls += ' has-low';
            dots.push('<span class="ec-day-dot low"></span>');
          }
          title = `${dk}: ${info.High} High, ${info.Medium} Med, ${info.Low} Low`;
        }
        const dotHtml = dots.length ? `<span class="ec-day-dots">${dots.join('')}</span>` : '';
        if (dk === todayKey) cls += ' today';
        if (dk === selectedDate) cls += ' selected';
        cells.push(`<button type="button" class="${cls}" data-ec-date="${dk}" title="${esc(title)}"><span>${d}</span>${dotHtml}</button>`);
      }
      return `
        <div class="ec-cal" aria-label="Monthly calendar">
          <div class="ec-cal-head">
            <button type="button" class="ec-cal-nav" id="ecPrevMonth" aria-label="Previous month">◀</button>
            <span class="ec-cal-title">${monthNames[viewMonth]} ${viewYear} · BST</span>
            <button type="button" class="ec-cal-nav" id="ecNextMonth" aria-label="Next month">▶</button>
          </div>
          <div class="ec-cal-grid">
            ${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w) => `<div class="ec-cal-dow">${w}</div>`).join('')}
            ${cells.join('')}
          </div>
          <div class="ec-cal-foot">
            <span><span style="color:#f87171">●</span> High &nbsp;<span style="color:#fb923c">●</span> Med &nbsp;<span style="color:#facc15">●</span> Low</span>
            ${selectedDate ? `<button type="button" class="ec-chip" id="ecClearDate" style="padding:2px 7px;font-size:10px">Clear (${esc(selectedDate)})</button>` : '<span>Click date to filter</span>'}
          </div>
        </div>
      `;
    }

    async function load(force = false) {
      loading = true;
      error = null;
      render();
      try {
        const res = await fetch(`/api/calendar?refresh=${force ? '1' : '0'}`, { headers: { Accept: 'application/json' } });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
        data = json;
      } catch (err) {
        error = String(err?.message || err);
      } finally {
        loading = false;
        render();
      }
    }

    function todayBstKey() {
      const nb = new Date(Date.now() + 6 * 3600 * 1000);
      return `${nb.getUTCFullYear()}-${String(nb.getUTCMonth() + 1).padStart(2, '0')}-${String(nb.getUTCDate()).padStart(2, '0')}`;
    }

    function computeAlertState() {
      const allEvents = Array.isArray(data?.events) ? data.events : [];
      const todayKey = todayBstKey();
      const todayHigh = allEvents.filter((e) => e.impact === 'High' && dateKeyOf(e) === todayKey);
      const nowMs = Date.now();
      // Find nearest upcoming High-impact event within 30 minutes (or any upcoming today)
      // Red light blinks from 30 minutes BEFORE High-impact news until 10 minutes AFTER release
      const PRE_MS = 30 * 60 * 1000;
      const POST_MS = 10 * 60 * 1000;
      const activeOrSoon = allEvents
        .filter((e) => {
          if (e.impact !== 'High' || !e.time_utc) return false;
          const delta = Date.parse(e.time_utc) - nowMs;
          return delta <= PRE_MS && delta >= -POST_MS;
        })
        .sort((a, b) => Date.parse(a.time_utc) - Date.parse(b.time_utc));

      if (activeOrSoon.length > 0) {
        const ev = activeOrSoon[0];
        const delta = Date.parse(ev.time_utc) - nowMs;
        const isPost = delta < 0;
        const postEndIso = new Date(Date.parse(ev.time_utc) + POST_MS).toISOString();
        return {
          mode: 'blink',
          label: isPost ? `${ev.currency} NEWS LIVE` : `${ev.currency} NEWS SOON`,
          countdown: isPost ? formatCountdown(postEndIso) : formatCountdown(ev.time_utc),
          title: `${ev.currency} · ${ev.event} (${ev.time_bst})${isPost ? ' — clearing 10m post-news' : ' — starts within 30m'}`
        };
      }
      if (todayHigh.length > 0) {
        const nextToday = todayHigh.find((e) => e.time_utc && Date.parse(e.time_utc) > nowMs);
        return {
          mode: 'red',
          label: `NEWS TODAY (${todayHigh.length})`,
          countdown: nextToday ? formatCountdown(nextToday.time_utc) : null,
          title: `${todayHigh.length} High-impact event(s) today`
        };
      }
      return {
        mode: 'green',
        label: 'NO NEWS TODAY',
        countdown: null,
        title: 'No High-impact news scheduled today (BST)'
      };
    }

    function updateRailDot(st) {
      const railBtn = document.querySelector('.tv-rail-btn[data-open-pane="calendar"]');
      if (!railBtn) return;
      let dot = railBtn.querySelector('.ec-rail-dot');
      if (!dot) {
        dot = document.createElement('span');
        dot.className = 'ec-rail-dot';
        railBtn.appendChild(dot);
      }
      dot.className = 'ec-rail-dot' + (st.mode === 'blink' ? ' blink' : (st.mode === 'red' ? ' red' : ''));
      railBtn.title = `Economic Calendar · ${st.label}${st.countdown ? ' · ' + st.countdown : ''}`;
    }

    function updateCountdownEl() {
      const st = computeAlertState();
      updateRailDot(st);
      const redCls = 'ec-led red' + (st.mode === 'blink' ? ' on blink' : (st.mode === 'red' ? ' on' : ''));
      const greenCls = 'ec-led green' + (st.mode === 'green' ? ' on' : '');
      // Always update topbar news LEDs even when calendar drawer is closed
      const dRed = document.getElementById('dockEcLedRed');
      const dGreen = document.getElementById('dockEcLedGreen');
      if (dRed) dRed.className = `${redCls} sm`;
      if (dGreen) dGreen.className = `${greenCls} sm`;
      const dWrap = document.getElementById('dockNewsLeds');
      if (dWrap && st.title) dWrap.title = st.title;
      if (!container) return;
      const ledRed = container.querySelector('#ecLedRed');
      const ledGreen = container.querySelector('#ecLedGreen');
      if (ledRed) ledRed.className = redCls;
      if (ledGreen) ledGreen.className = greenCls;
      const cdBar = container.querySelector('#ecCdBar');
      if (cdBar) {
        cdBar.className = `ec-cdbar ${st.mode === 'blink' ? 'blink' : (st.mode === 'red' ? 'warn' : 'safe')}`;
        cdBar.title = st.title;
        const lbl = cdBar.querySelector('#ecCdLbl');
        const val = cdBar.querySelector('#ecCdVal');
        if (lbl) lbl.textContent = st.mode === 'green' ? 'NEXT NEWS' : st.label;
        if (val) val.textContent = st.countdown || '--:--:--';
      }
      if (data?.next_high_impact?.time_utc) {
        const el = container.querySelector('#ecCountdownVal');
        if (el) el.textContent = formatCountdown(data.next_high_impact.time_utc) || '—';
      }
    }

    function render() {
      if (!container) return;
      const fmp = data?.providers?.fmp || {};
      const rss = data?.providers?.official_rss || {};
      const allEvents = Array.isArray(data?.events) ? data.events : [];
      const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
      const scopedEvents = viewScope === 'month'
        ? allEvents.filter((e) => {
            const dk = dateKeyOf(e);
            return dk ? dk.startsWith(monthPrefix) : false;
          })
        : allEvents;
      const counts = {
        high: scopedEvents.filter((e) => e.impact === 'High').length,
        medium: scopedEvents.filter((e) => e.impact === 'Medium').length,
        low: scopedEvents.filter((e) => e.impact === 'Low').length,
        total: scopedEvents.length,
      };
      const nowIso = new Date().toISOString();
      const activeSym = (document.getElementById('symLabel')?.textContent || document.getElementById('activeSymbol')?.textContent || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      const filtered = scopedEvents
        .filter((e) => {
          if (!activeImpacts.has(e.impact)) return false;
          if (selectedDate && dateKeyOf(e) !== selectedDate) return false;
          if (activePairOnly && activeSym) {
            const rel = Array.isArray(e.related_pairs) ? e.related_pairs.map((x) => String(x).toUpperCase()) : [];
            const matchDirect = rel.includes(activeSym) || activeSym.includes(String(e.currency || '').toUpperCase());
            if (!matchDirect) return false;
          }
          return true;
        })
        .sort((a, b) => {
          const aFut = (a.time_utc || '') >= nowIso;
          const bFut = (b.time_utc || '') >= nowIso;
          if (aFut && !bFut) return -1;
          if (!aFut && bFut) return 1;
          return aFut
            ? (a.time_utc || '').localeCompare(b.time_utc || '')
            : (b.time_utc || '').localeCompare(a.time_utc || '');
        });
      const nextHigh = data?.next_high_impact || null;
      const cdText = nextHigh ? formatCountdown(nextHigh.time_utc) : null;
      const calHtml = buildMiniCalendarHtml(allEvents);

      const shortTime = (tb) => {
        const m = String(tb || '').match(/^\d{4}-(\d{2})-(\d{2}) (\d{2}:\d{2})/);
        if (!m) return '—';
        const mn = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(m[1]) - 1] || m[1];
        return `${mn} ${Number(m[2])} · ${m[3]}`;
      };
      const updTime = String(data?.updated_at_bst || '').match(/(\d{2}:\d{2})/);
      const al = computeAlertState();
      updateRailDot(al);
      const alCls = al.mode === 'blink' ? 'blink' : (al.mode === 'red' ? 'warn' : 'safe');
      const redCls = 'ec-led red' + (al.mode === 'blink' ? ' on blink' : (al.mode === 'red' ? ' on' : ''));
      const greenCls = 'ec-led green' + (al.mode === 'green' ? ' on' : '');

      container.innerHTML = `
        <div class="tv-section" style="padding:10px">
          <div class="ec-wrap">
            <div class="ec-cdbar ${alCls}" id="ecCdBar" title="${esc(al.title)}">
              <span id="ecCdLbl">${esc(al.mode === 'green' ? 'NEXT NEWS' : al.label)}</span>
              <span class="ec-cdbar-val" id="ecCdVal">${esc(al.countdown || '--:--:--')}</span>
            </div>
            <div class="ec-filters" role="group" aria-label="View scope" style="margin-bottom:2px">
              <button type="button" class="ec-chip ${viewScope === 'month' ? 'active' : ''}" data-ec-scope="month" style="flex:1;text-align:center">Monthly (${esc(viewScope === 'month' ? counts.total : allEvents.filter((e) => (dateKeyOf(e) || '').startsWith(monthPrefix)).length)})</button>
              <button type="button" class="ec-chip ${viewScope === 'year' ? 'active' : ''}" data-ec-scope="year" style="flex:1;text-align:center">Yearly (${esc(allEvents.length)})</button>
              <button type="button" class="ec-chip ${activePairOnly ? 'active' : ''}" id="ecPairOnlyBtn" title="Filter to active chart symbol">Pair</button>
            </div>
            <div class="ec-top">
              <div class="ec-filters" role="group" aria-label="Impact filter">
                <button type="button" class="ec-chip high ${activeImpacts.has('High') ? 'active' : ''}" data-ec-imp="High">Red (${esc(counts.high)})</button>
                <button type="button" class="ec-chip medium ${activeImpacts.has('Medium') ? 'active' : ''}" data-ec-imp="Medium">Org (${esc(counts.medium)})</button>
                <button type="button" class="ec-chip low ${activeImpacts.has('Low') ? 'active' : ''}" data-ec-imp="Low">Yel (${esc(counts.low)})</button>
              </div>
              <div style="display:flex;align-items:center;gap:5px">
                <div class="ec-leds" title="${esc(al.title)}">
                  <div class="${redCls}" id="ecLedRed" aria-label="High impact news alert"><div class="ec-led-core"></div></div>
                  <div class="${greenCls}" id="ecLedGreen" aria-label="No high impact news"><div class="ec-led-core"></div></div>
                </div>
                <button type="button" class="ec-ref" id="ecRefreshBtn" ${loading ? 'disabled' : ''}>${loading ? '…' : '↻'}</button>
              </div>
            </div>

            ${error ? `<div class="ec-empty" style="color:#f87171">${esc(error)}</div>` : ''}

            ${calHtml}

            ${nextHigh ? `
              <div class="ec-countdown">
                <span style="color:#fca5a5;font-weight:700">${esc(nextHigh.currency)} · ${esc(nextHigh.event.slice(0, 22))}</span>
                <span class="ec-countdown-time" id="ecCountdownVal">${esc(cdText || '—')}</span>
              </div>
            ` : ''}

            <div class="ec-list">
              ${!data && !loading ? `<div class="ec-empty">Press ↻ to load events</div>` : ''}
              ${data && !filtered.length ? `<div class="ec-empty">No events</div>` : ''}
              ${filtered.slice(0, 200).map((ev) => `
                <details class="ec-ev">
                  <summary title="${esc(ev.event)}">
                    <span class="ec-ball ${esc(ev.impact)}"></span>
                    <span class="ec-ccy">${esc(ev.currency)}</span>
                    <span class="ec-name">${esc(ev.event)}</span>
                    <span class="ec-time">${esc(shortTime(ev.time_bst))}</span>
                  </summary>
                  <div class="ec-detail">
                    <div style="color:#e5edf7;font-weight:600">${esc(ev.event)}</div>
                    ${(ev.related_pairs || []).length ? `<div style="color:#7dd3fc;font-size:10px">${esc(ev.related_pairs.slice(0, 6).join(', '))}</div>` : ''}
                    <div class="ec-detail-grid">
                      <div><div class="k">Prev</div><div class="v">${esc(ev.previous)}</div></div>
                      <div><div class="k">Fcst</div><div class="v">${esc(ev.forecast)}</div></div>
                      <div><div class="k">Act</div><div class="v">${esc(ev.actual)}</div></div>
                    </div>
                    <div style="display:flex;justify-content:space-between;color:#64748b;font-size:9.5px">
                      <span>${esc(ev.source)}</span>
                      ${ev.url ? `<a href="${esc(ev.url)}" target="_blank" rel="noopener noreferrer" style="color:#60a5fa">Link ↗</a>` : ''}
                    </div>
                  </div>
                </details>
              `).join('')}
            </div>

            ${data ? `<div class="ec-foot">FMP: ${esc(fmp.status)} · RSS: ${esc(rss.count ?? 0)} · ${esc(updTime ? updTime[1] : '—')} BST</div>` : ''}
          </div>
        </div>
      `;

      const refBtn = container.querySelector('#ecRefreshBtn');
      if (refBtn) refBtn.onclick = () => load(true);
      const prevBtn = container.querySelector('#ecPrevMonth');
      if (prevBtn) prevBtn.onclick = () => {
        viewMonth -= 1;
        if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
        selectedDate = null;
        render();
      };
      const nextBtn = container.querySelector('#ecNextMonth');
      if (nextBtn) nextBtn.onclick = () => {
        viewMonth += 1;
        if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
        selectedDate = null;
        render();
      };
      const pairBtn = container.querySelector('#ecPairOnlyBtn');
      if (pairBtn) pairBtn.onclick = () => { activePairOnly = !activePairOnly; render(); };
      container.querySelectorAll('[data-ec-scope]').forEach((btn) => {
        btn.onclick = () => {
          viewScope = btn.dataset.ecScope === 'year' ? 'year' : 'month';
          selectedDate = null;
          render();
        };
      });
      const clrBtn = container.querySelector('#ecClearDate');
      if (clrBtn) clrBtn.onclick = () => { selectedDate = null; render(); };
      container.querySelectorAll('[data-ec-date]').forEach((btn) => {
        btn.onclick = () => {
          const dk = btn.dataset.ecDate;
          selectedDate = selectedDate === dk ? null : dk;
          render();
        };
      });
      container.querySelectorAll('[data-ec-imp]').forEach((btn) => {
        btn.onclick = () => {
          const imp = btn.dataset.ecImp;
          if (activeImpacts.has(imp)) activeImpacts.delete(imp);
          else activeImpacts.add(imp);
          render();
        };
      });
    }

    return {
      mount(el) {
        container = el;
        render();
        load(false); // quietly load once so the right-rail green/red alert dot is accurate immediately
        if (!timerId) timerId = setInterval(updateCountdownEl, 1000);
      },
      ensureLoaded() {
        if (!data && !loading) load(false);
      },
      refresh: () => load(true)
    };
  }

  window.R007K17Calendar = { createEconomicCalendarPanel };
})();
