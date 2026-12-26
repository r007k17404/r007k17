import { sendJson } from '../utils/http.js';

const BST_OFFSET_LABEL = 'BST (UTC+6)';
const BST_TIMEZONE = 'Asia/Dhaka';

const CENTRAL_BANK_FEEDS = Object.freeze([
  {
    id: 'fed',
    name: 'Federal Reserve',
    shortName: 'Fed',
    currency: 'USD',
    url: 'https://www.federalreserve.gov/feeds/press_all.xml',
  },
  {
    id: 'boe',
    name: 'Bank of England',
    shortName: 'BoE',
    currency: 'GBP',
    url: 'https://www.bankofengland.co.uk/rss/news',
  },
  {
    id: 'boj',
    name: 'Bank of Japan',
    shortName: 'BoJ',
    currency: 'JPY',
    url: 'https://www.boj.or.jp/en/rss/whatsnew.xml',
  },
]);

/**
 * Formats an ISO or Date value into BST (UTC+6 / Asia/Dhaka) display fields.
 */
export function formatToBst(input, timeZone = BST_TIMEZONE) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return { iso: null, dateBst: null, timeBst: null, labelBst: 'TBD' };
  }

  const dateFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const dateBst = dateFmt.format(date);
  const timeBst = timeFmt.format(date);

  return {
    iso: date.toISOString(),
    dateBst,
    timeBst,
    labelBst: `${dateBst} ${timeBst} BST`,
  };
}

function decodeXmlEntities(text = '') {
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
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]) : '';
}

/**
 * Lightweight RSS/Atom item parser (no external XML dependency).
 */
export function parseRssItems(xml, feedMeta, limit = 8) {
  const items = [];
  const itemMatches = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];

  for (const rawItem of itemMatches.slice(0, limit)) {
    const title = extractTag(rawItem, 'title');
    if (!title) continue;

    const pubDate =
      extractTag(rawItem, 'pubDate') ||
      extractTag(rawItem, 'dc:date') ||
      extractTag(rawItem, 'updated') ||
      extractTag(rawItem, 'published');

    const linkMatch = rawItem.match(/<link[^>]+href=["']([^"']+)["']/i);
    const link = extractTag(rawItem, 'link') || (linkMatch ? linkMatch[1] : '');
    const description = extractTag(rawItem, 'description') || extractTag(rawItem, 'summary');

    const impact = /rate|inflation|cpi|fomc|monetary|policy|statement|mpc|decision|minutes/i.test(title)
      ? 'high'
      : 'medium';

    items.push({
      id: `${feedMeta.id}-${items.length}-${Buffer.from(title).toString('base64url').slice(0, 12)}`,
      source: feedMeta.shortName,
      sourceName: feedMeta.name,
      kind: 'rss',
      currency: feedMeta.currency,
      title,
      description: description.slice(0, 220),
      url: link || null,
      impact,
      ...formatToBst(pubDate),
    });
  }

  return items;
}

async function fetchCentralBankFeed(feedMeta, timeoutMs = 6000) {
  try {
    const res = await fetch(feedMeta.url, {
      headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      return { id: feedMeta.id, status: 'error', error: `HTTP ${res.status}`, items: [] };
    }
    const xml = await res.text();
    const items = parseRssItems(xml, feedMeta);
    return { id: feedMeta.id, status: 'ok', count: items.length, items };
  } catch {
    return { id: feedMeta.id, status: 'offline', error: 'Feed unreachable', items: [] };
  }
}

async function fetchFmpCalendar(config) {
  if (!config.fmpApiKey) {
    return {
      id: 'fmp',
      status: 'unconfigured',
      detail: 'Set FMP_API_KEY in server environment to enable live macro releases.',
      items: [],
    };
  }

  const now = new Date();
  const from = formatToBst(now, config.calendarTimezone).dateBst;
  const future = new Date(now.getTime() + 7 * 86_400_000);
  const to = formatToBst(future, config.calendarTimezone).dateBst;

  const url = new URL('https://financialmodelingprep.com/api/v3/economic_calendar');
  url.searchParams.set('from', from);
  url.searchParams.set('to', to);
  url.searchParams.set('apikey', config.fmpApiKey);

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return { id: 'fmp', status: 'error', error: `HTTP ${res.status}`, items: [] };
    }

    const data = await res.json();
    if (!Array.isArray(data)) {
      return { id: 'fmp', status: 'error', error: 'Unexpected payload', items: [] };
    }

    const items = data.slice(0, 60).map((row, idx) => ({
      id: `fmp-${idx}-${row.currency || 'ALL'}`,
      source: 'FMP',
      sourceName: 'Financial Modeling Prep',
      kind: 'macro',
      currency: String(row.currency || 'ALL').toUpperCase(),
      title: String(row.event || 'Economic Release'),
      impact: String(row.impact || 'low').toLowerCase(),
      actual: row.actual ?? null,
      estimate: row.estimate ?? null,
      previous: row.previous ?? null,
      ...formatToBst(row.date, config.calendarTimezone),
    }));

    return { id: 'fmp', status: 'ok', count: items.length, items };
  } catch {
    return { id: 'fmp', status: 'offline', error: 'FMP unreachable', items: [] };
  }
}

export function createCalendarHandler(config) {
  let cache = null;

  return async function handleCalendar(req, res, urlObj) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { error: 'Method Not Allowed' }, { Allow: 'GET, HEAD, OPTIONS' });
      return;
    }

    const forceRefresh = urlObj.searchParams.get('refresh') === '1';
    const now = Date.now();

    if (!forceRefresh && cache && now - cache.fetchedAt < config.calendarCacheTtlMs) {
      sendJson(res, 200, { ...cache.payload, cached: true });
      return;
    }

    const [fmpResult, ...rssResults] = await Promise.all([
      fetchFmpCalendar(config),
      ...CENTRAL_BANK_FEEDS.map((feed) => fetchCentralBankFeed(feed)),
    ]);

    const events = [...fmpResult.items, ...rssResults.flatMap((r) => r.items)].sort((a, b) => {
      const ta = a.iso ? Date.parse(a.iso) : 0;
      const tb = b.iso ? Date.parse(b.iso) : 0;
      return tb - ta;
    });

    const payload = {
      timezone: config.calendarTimezone,
      timezoneLabel: BST_OFFSET_LABEL,
      updatedAt: formatToBst(new Date(now), config.calendarTimezone),
      cached: false,
      sources: {
        fmp: { status: fmpResult.status, count: fmpResult.items.length, detail: fmpResult.detail || fmpResult.error || null },
        fed: { status: rssResults[0].status, count: rssResults[0].items.length, detail: rssResults[0].error || null },
        boe: { status: rssResults[1].status, count: rssResults[1].items.length, detail: rssResults[1].error || null },
        boj: { status: rssResults[2].status, count: rssResults[2].items.length, detail: rssResults[2].error || null },
      },
      events,
    };

    cache = { fetchedAt: now, payload };
    sendJson(res, 200, payload);
  };
}
