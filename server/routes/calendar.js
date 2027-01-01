import { sendJson } from '../utils/http.js';

const BST_TIMEZONE = 'Asia/Dhaka';
const FF_MIRROR_ENABLED = process.env.FF_MIRROR_ENABLED !== 'false';
const FF_CALENDAR_URLS = Object.freeze([
  'https://nfs.faireconomy.media/ff_calendar_thisweek.json',
]);

const OFFICIAL_RSS_FEEDS = Object.freeze([
  { name: 'Fed Press Releases', currency: 'USD', url: 'https://www.federalreserve.gov/feeds/press_all.xml' },
  { name: 'Fed Monetary (FOMC)', currency: 'USD', url: 'https://www.federalreserve.gov/feeds/press_monetary.xml' },
  { name: 'European Central Bank (ECB)', currency: 'EUR', url: 'https://www.ecb.europa.eu/rss/press.html' },
  { name: 'Bank of England News', currency: 'GBP', url: 'https://www.bankofengland.co.uk/rss/news' },
  { name: "Bank of Japan What's New", currency: 'JPY', url: 'https://www.boj.or.jp/en/rss/whatsnew.xml' },
  { name: 'Swiss National Bank (SNB)', currency: 'CHF', url: 'https://www.snb.ch/public/en/rss/pressrel' },
  { name: 'Bank of Canada (BoC)', currency: 'CAD', url: 'https://www.bankofcanada.ca/content_type/press-releases/feed/' },
  { name: 'Reserve Bank of New Zealand (RBNZ)', currency: 'NZD', url: 'https://www.rbnz.govt.nz/feeds/news' },
]);

const CURRENCY_PAIRS_MAP = Object.freeze({
  USD: ['XAUUSD', 'XAGUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'US30', 'NASDAQ', 'SPX500', 'BTCUSD'],
  EUR: ['EURUSD', 'EURGBP', 'EURJPY', 'XAUUSD'],
  GBP: ['GBPUSD', 'EURGBP', 'GBPJPY', 'GBPAUD'],
  JPY: ['USDJPY', 'EURJPY', 'GBPJPY', 'CADJPY', 'JP225'],
  AUD: ['AUDUSD', 'GBPAUD', 'AUDCHF'],
  CAD: ['USDCAD', 'CADJPY', 'OIL', 'WTI'],
  CHF: ['USDCHF', 'AUDCHF'],
  CNY: ['XAUUSD', 'JP225', 'OIL'],
  NZD: ['NZDUSD'],
});

const HIGH_KEYWORDS = [
  'fomc', 'monetary policy', 'interest rate', 'rate decision', 'cpi', 'inflation',
  'nfp', 'nonfarm', 'payroll', 'pce', 'gdp', 'powell', 'bank rate', 'policy statement',
];
const MED_KEYWORDS = [
  'minutes', 'speech', 'pmi', 'retail sales', 'ppi', 'employment', 'bond', 'auction', 'schedule', 'report',
];

function toIsoUtc(date) {
  if (!date || Number.isNaN(date.getTime())) return null;
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function formatToBst(input, timeZone = BST_TIMEZONE) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return { iso: null, dateBst: null, timeBst: null, labelBst: '—' };

  const dateBst = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

  const timeBst = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);

  return {
    iso: toIsoUtc(date),
    dateBst,
    timeBst,
    labelBst: `${dateBst} ${timeBst} BST (UTC+6)`,
  };
}

function normalizeImpact(rawImpact, title = '') {
  const s = String(rawImpact || '').trim().toLowerCase();
  if (['high', '3', 'red'].includes(s)) return 'High';
  if (['medium', 'med', 'moderate', '2', 'orange'].includes(s)) return 'Medium';
  if (['low', '1', 'yellow'].includes(s)) return 'Low';
  const low = title.toLowerCase();
  if (HIGH_KEYWORDS.some((k) => low.includes(k))) return 'High';
  if (MED_KEYWORDS.some((k) => low.includes(k))) return 'Medium';
  return 'Low';
}

function decodeXml(text = '') {
  return text
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function extractTag(block, tagName) {
  const m = block.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i'));
  return m ? decodeXml(m[1]) : '';
}

export function parseRssItems(xml, feedMeta, limit = 15) {
  const items = [];
  const blocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  for (const raw of blocks.slice(0, limit)) {
    const title = extractTag(raw, 'title');
    if (!title) continue;
    const pubRaw =
      extractTag(raw, 'pubDate') ||
      extractTag(raw, 'dc:date') ||
      extractTag(raw, 'updated') ||
      extractTag(raw, 'published');
    const linkMatch = raw.match(/<link[^>]+href=["']([^"']+)["']/i);
    const link = extractTag(raw, 'link') || (linkMatch ? linkMatch[1] : '');
    const bst = formatToBst(pubRaw);
    const ccy = feedMeta.currency || 'USD';
    items.push({
      id: `rss:${ccy}:${title.toLowerCase().slice(0, 80)}:${bst.iso || ''}`,
      kind: 'official_release',
      event: title,
      title,
      currency: ccy,
      related_pairs: CURRENCY_PAIRS_MAP[ccy] || [],
      impact: normalizeImpact('', title),
      time_utc: bst.iso,
      time_bst: bst.labelBst,
      previous: '—',
      forecast: '—',
      actual: 'Released',
      source: feedMeta.name || feedMeta.shortName || 'Official RSS',
      url: link || null,
    });
  }
  return items;
}

const MONTH_MAP = Object.freeze({
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
});

export function parseFomcScheduleHtml(html, targetYear = new Date().getUTCFullYear()) {
  const marker = `${targetYear} FOMC Meetings`;
  const idx = html.indexOf(marker);
  if (idx < 0) return [];
  const nextYearIdx = html.indexOf(`${targetYear - 1} FOMC Meetings`, idx + marker.length);
  const section = html.slice(idx, nextYearIdx > idx ? nextYearIdx : idx + 20_000);

  const items = [];
  const regex = /fomc-meeting__month[^>]*><strong>([A-Za-z]+)<\/strong><\/div>[\s\S]*?fomc-meeting__date[^>]*>([^<]+)<\/div>/gi;
  let match;
  while ((match = regex.exec(section)) !== null) {
    const monthName = match[1].trim().toLowerCase();
    const dateRange = match[2].trim();
    const monthIdx = MONTH_MAP[monthName];
    if (monthIdx === undefined) continue;
    const nums = dateRange.match(/\d+/g);
    if (!nums || !nums.length) continue;
    const decisionDay = Number.parseInt(nums[nums.length - 1], 10);
    // FOMC statement is released at 14:00 ET (19:00 UTC in standard time / 18:00 UTC in DST)
    const isDst = monthIdx >= 2 && monthIdx <= 10;
    const dt = new Date(Date.UTC(targetYear, monthIdx, decisionDay, isDst ? 18 : 19, 0, 0));
    const bst = formatToBst(dt);
    const hasSep = dateRange.includes('*');
    const title = hasSep ? 'FOMC Rate Decision & Economic Projections (SEP)' : 'FOMC Interest Rate Decision & Statement';
    items.push({
      id: `fomc:${targetYear}-${monthIdx + 1}-${decisionDay}`,
      kind: 'scheduled_policy',
      event: title,
      title,
      currency: 'USD',
      related_pairs: CURRENCY_PAIRS_MAP.USD,
      impact: 'High',
      time_utc: bst.iso,
      time_bst: bst.labelBst,
      previous: '—',
      forecast: '—',
      actual: dt.getTime() > Date.now() ? 'Scheduled' : 'Released',
      source: 'Federal Reserve FOMC Calendar',
      url: 'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm',
    });
  }
  return items;
}

async function fetchOfficialFomcSchedule() {
  try {
    const res = await fetch('https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm', {
      headers: { Accept: 'text/html', 'User-Agent': 'R007K17-Terminal/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, items: [], error: `HTTP ${res.status}` };
    const html = await res.text();
    const year = new Date().getUTCFullYear();
    const items = parseFomcScheduleHtml(html, year);
    return { ok: true, items, error: null };
  } catch (err) {
    return { ok: false, items: [], error: err?.message || 'FOMC schedule unreachable' };
  }
}

let ffCache = { at: 0, items: [], status: 'IDLE', error: null };
const FF_CACHE_TTL_MS = 15 * 60_000; // 15 min cache prevents HTTP 429 rate-limits

async function fetchForexFactoryFeed() {
  if (!FF_MIRROR_ENABLED) {
    return { enabled: false, status: 'DISABLED', count: 0, error: null, items: [] };
  }
  const now = Date.now();
  if (ffCache.items.length && now - ffCache.at < FF_CACHE_TTL_MS) {
    return { enabled: true, status: 'LIVE', count: ffCache.items.length, error: null, items: ffCache.items };
  }
  const items = [];
  let lastError = null;
  for (const url of FF_CALENDAR_URLS) {
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'R007K17-Terminal/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
        continue;
      }
      const data = await res.json();
      if (!Array.isArray(data)) continue;
      for (const row of data) {
        const title = String(row?.title || '').trim();
        if (!title) continue;
        const rawImpact = String(row?.impact || '').trim();
        if (rawImpact.toLowerCase() === 'holiday') continue;
        const ccy = String(row?.country || '').trim().toUpperCase() || '—';
        const bst = formatToBst(row?.date);
        const impact = normalizeImpact(rawImpact, title);
        items.push({
          id: `ff:${ccy}:${title.toLowerCase().slice(0, 60)}:${bst.iso || ''}`,
          kind: 'economic_event',
          event: title,
          title,
          currency: ccy,
          related_pairs: CURRENCY_PAIRS_MAP[ccy] || [],
          impact,
          time_utc: bst.iso,
          time_bst: bst.labelBst,
          previous: row?.previous ? String(row.previous) : '—',
          forecast: row?.forecast ? String(row.forecast) : '—',
          actual: row?.actual ? String(row.actual) : (bst.iso && bst.iso > new Date().toISOString() ? 'Scheduled' : 'Released'),
          source: 'ForexFactory Calendar',
          url: 'https://www.forexfactory.com/calendar',
        });
      }
    } catch (err) {
      lastError = err?.message || 'FF feed unreachable';
    }
  }
  if (items.length) {
    ffCache = { at: now, items, status: 'LIVE', error: null };
    return { enabled: true, status: 'LIVE', count: items.length, error: null, items };
  }
  // Keep previous good items on HTTP 429 so UI never goes blank
  if (ffCache.items.length) {
    return { enabled: true, status: 'LIVE_CACHED', count: ffCache.items.length, error: lastError, items: ffCache.items };
  }
  return { enabled: true, status: 'ERROR', count: 0, error: lastError, items: [] };
}

async function fetchRss(feedMeta) {
  try {
    const res = await fetch(feedMeta.url, {
      headers: { Accept: 'application/xml,text/xml,*/*', 'User-Agent': 'R007K17-Terminal/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, name: feedMeta.name, error: `HTTP ${res.status}`, items: [] };
    const xml = await res.text();
    return { ok: true, name: feedMeta.name, error: null, items: parseRssItems(xml, feedMeta) };
  } catch (err) {
    return { ok: false, name: feedMeta.name, error: `${feedMeta.name}: ${err?.message || 'unreachable'}`, items: [] };
  }
}

async function fetchFmp(config) {
  if (!config.fmpApiKey) {
    return {
      configured: false,
      status: 'UNCONFIGURED',
      error: 'FMP_API_KEY is not set in backend environment. Set it to load scheduled economic calendar events (no fake events shown).',
      items: [],
    };
  }
  const now = new Date();
  const from = formatToBst(new Date(now.getTime() - 86_400_000), config.calendarTimezone).dateBst;
  const to = formatToBst(new Date(now.getTime() + 14 * 86_400_000), config.calendarTimezone).dateBst;
  const url = new URL('https://financialmodelingprep.com/api/v3/economic_calendar');
  url.searchParams.set('from', from);
  url.searchParams.set('to', to);
  url.searchParams.set('apikey', config.fmpApiKey);

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'R007K17-Terminal/1.0' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { configured: true, status: 'ERROR', error: `HTTP ${res.status}`, items: [] };
    const data = await res.json();
    if (!Array.isArray(data)) return { configured: true, status: 'ERROR', error: 'Unexpected FMP payload', items: [] };

    const items = [];
    for (const row of data.slice(0, 200)) {
      const name = String(row?.event || '').trim();
      if (!name) continue;
      const ccy = String(row?.currency || '').trim().toUpperCase();
      const bst = formatToBst(row?.date, config.calendarTimezone);
      items.push({
        id: `fmp:${ccy}:${name.toLowerCase()}:${bst.iso || ''}`,
        kind: 'economic_event',
        event: name,
        title: name,
        currency: ccy || '—',
        related_pairs: CURRENCY_PAIRS_MAP[ccy] || [],
        impact: normalizeImpact(row?.impact, name),
        time_utc: bst.iso,
        time_bst: bst.labelBst,
        previous: row?.previous == null || row.previous === '' ? '—' : String(row.previous),
        forecast: row?.estimate == null || row.estimate === '' ? '—' : String(row.estimate),
        actual: row?.actual == null || row.actual === '' ? 'Pending' : String(row.actual),
        source: 'FMP Economic Calendar',
        url: null,
      });
    }
    return { configured: true, status: 'LIVE', error: null, items };
  } catch (err) {
    return { configured: true, status: 'ERROR', error: err?.message || 'FMP request failed', items: [] };
  }
}

export function createCalendarService(config) {
  let cache = null;

  async function getCalendar({ forceRefresh = false } = {}) {
    const now = Date.now();
    if (!forceRefresh && cache && now - cache.at < config.calendarCacheTtlMs) {
      return { ...cache.payload, cached: true };
    }

    const [fmpRes, ffRes, fomcRes, ...rssRes] = await Promise.all([
      fetchFmp(config),
      fetchForexFactoryFeed(),
      fetchOfficialFomcSchedule(),
      ...OFFICIAL_RSS_FEEDS.map(fetchRss),
    ]);

    const seen = new Set();
    const combined = [];
    for (const item of [...fmpRes.items, ...ffRes.items, ...fomcRes.items, ...rssRes.flatMap((r) => r.items)]) {
      const key = `${item.currency}|${(item.event || '').toLowerCase()}|${(item.time_utc || '').slice(0, 16)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
    combined.sort((a, b) => (b.time_utc || '').localeCompare(a.time_utc || ''));

    const nowBst = formatToBst(new Date(now), config.calendarTimezone);
    const upcomingHigh = [...fmpRes.items, ...ffRes.items, ...fomcRes.items]
      .filter((e) => e.impact === 'High' && (e.time_utc || '') > (nowBst.iso || ''))
      .sort((a, b) => (a.time_utc || '').localeCompare(b.time_utc || ''));

    const sourcesOk = rssRes.filter((r) => r.ok).map((r) => r.name);
    const rssErrors = rssRes.filter((r) => !r.ok).map((r) => r.error);

    const payload = {
      ok: true,
      cached: false,
      ff_mirror_enabled: FF_MIRROR_ENABLED,
      updated_at_utc: nowBst.iso,
      updated_at_bst: nowBst.labelBst,
      timezone: 'UTC+6 (BST)',
      providers: {
        fmp: {
          configured: fmpRes.configured,
          status: fmpRes.status,
          count: fmpRes.items.length,
          error: fmpRes.error,
        },
        official_rss: {
          status: sourcesOk.length ? 'LIVE' : 'UNAVAILABLE',
          sources_ok: sourcesOk,
          count: rssRes.reduce((s, r) => s + r.items.length, 0),
          errors: rssErrors,
        },
        forexfactory_mirror: {
          enabled: ffRes.enabled,
          status: ffRes.status,
          count: ffRes.count,
          error: ffRes.error,
        },
      },
      next_high_impact: upcomingHigh[0] || null,
      counts: {
        total: combined.length,
        high: combined.filter((e) => e.impact === 'High').length,
        medium: combined.filter((e) => e.impact === 'Medium').length,
        low: combined.filter((e) => e.impact === 'Low').length,
      },
      events: combined,
    };

    cache = { at: now, payload };
    return payload;
  }

  async function handleCalendar(req, res, urlObj) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { ok: false, error: 'Method Not Allowed' }, { Allow: 'GET, HEAD, OPTIONS' });
      return;
    }
    const refresh = ['1', 'true', 'yes'].includes((urlObj.searchParams.get('refresh') || '').toLowerCase());
    sendJson(res, 200, await getCalendar({ forceRefresh: refresh }));
  }

  return { getCalendar, handleCalendar };
}
