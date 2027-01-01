import path from 'node:path';
import { ROOT_DIR } from '../config.js';
import { OrderFlowStorage } from '../orderflow/storage.js';
import { sendJson } from '../utils/http.js';

const SOURCE_REGISTRY = Object.freeze([
  {
    sourceId: 'binance_spot_btc',
    market: 'BTC',
    label: 'BTC Binance Spot Direct',
    type: 'DIRECT',
    maxDepth: 5000,
    status: 'SUPPORTED',
  },
  {
    sourceId: 'binance_futures_btc',
    market: 'BTC',
    label: 'BTC Binance Futures Direct',
    type: 'DIRECT',
    maxDepth: 1000,
    status: 'SUPPORTED',
  },
  {
    sourceId: 'bybit_linear_btc',
    market: 'BTC',
    label: 'BTC Bybit Linear Direct',
    type: 'DIRECT',
    maxDepth: 500,
    status: 'SUPPORTED',
  },
  {
    sourceId: 'okx_swap_btc',
    market: 'BTC',
    label: 'BTC OKX SWAP Direct',
    type: 'DIRECT',
    maxDepth: 400,
    status: 'SUPPORTED',
  },
  {
    sourceId: 'okx_spot_btc',
    market: 'BTC',
    label: 'BTC OKX Spot Direct',
    type: 'DIRECT',
    maxDepth: 400,
    status: 'SUPPORTED',
  },
  {
    sourceId: 'binance_spot_paxg',
    market: 'XAUUSD',
    label: 'XAUUSD PAXGUSDT Proxy',
    type: 'PROXY',
    maxDepth: 1000,
    status: 'OPT_IN',
  },
  { sourceId: 'jp225_unavail', market: 'JP225', label: 'JP225 L2 Unavailable ($0)', type: 'NONE', maxDepth: 0, status: 'UNAVAILABLE' },
  { sourceId: 'nasdaq_unavail', market: 'Nasdaq', label: 'Nasdaq L2 Unavailable ($0)', type: 'NONE', maxDepth: 0, status: 'UNAVAILABLE' },
  { sourceId: 'us30_unavail', market: 'US30', label: 'US30 L2 Unavailable ($0)', type: 'NONE', maxDepth: 0, status: 'UNAVAILABLE' },
  { sourceId: 'usoil_unavail', market: 'USOil', label: 'USOil L2 Unavailable ($0)', type: 'NONE', maxDepth: 0, status: 'UNAVAILABLE' },
  { sourceId: 'gbpusd_unavail', market: 'GBPUSD', label: 'GBPUSD L2 Unavailable ($0)', type: 'NONE', maxDepth: 0, status: 'UNAVAILABLE' },
]);

export function createOrderFlowHandler() {
  const dataDir = process.env.ORDERFLOW_DATA_DIR?.trim()
    ? path.resolve(ROOT_DIR, process.env.ORDERFLOW_DATA_DIR.trim())
    : path.join(ROOT_DIR, 'data', 'orderflow');

  const storage = new OrderFlowStorage({ dataDir });

  return async function handleOrderFlow(req, res, urlObj) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, { ok: false, error: 'Method Not Allowed (read-only)' });
      return;
    }

    const route = urlObj.pathname;

    if (route === '/api/orderflow/sources') {
      sendJson(res, 200, { ok: true, sources: SOURCE_REGISTRY });
      return;
    }

    if (route === '/api/orderflow/status') {
      const status = storage.readStatus();
      const diskBytes = storage.getDiskUsageBytes();
      sendJson(res, 200, {
        ok: true,
        collectorRunning: Boolean(status?.running),
        diskUsedMb: Number((diskBytes / (1024 * 1024)).toFixed(2)),
        status,
      });
      return;
    }

    if (route === '/api/orderflow/history' || route === '/api/orderflow/replay') {
      const sourceId = (urlObj.searchParams.get('source') || 'binance_futures_btc').trim();
      if (!/^[a-z0-9_]+$/.test(sourceId)) {
        sendJson(res, 400, { ok: false, error: 'Invalid source parameter' });
        return;
      }
      const fromMs = Number.parseInt(urlObj.searchParams.get('from') || '0', 10) || 0;
      const toMs = Number.parseInt(urlObj.searchParams.get('to') || String(Date.now()), 10) || Date.now();
      const limit = Math.min(2000, Math.max(10, Number.parseInt(urlObj.searchParams.get('limit') || '600', 10) || 600));
      const snapshots = storage.readHistory(sourceId, { fromMs, toMs, limit });
      sendJson(res, 200, {
        ok: true,
        sourceId,
        count: snapshots.length,
        snapshots,
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Orderflow route not found' });
  };
}
