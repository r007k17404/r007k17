import path from 'node:path';
import { loadConfig, ROOT_DIR } from '../config.js';
import { BINANCE_FEED_DEFS, BinanceDepthFeed } from './feeds/binance.js';
import { BYBIT_FEED_DEFS, BybitDepthFeed } from './feeds/bybit.js';
import { OKX_FEED_DEFS, OkxDepthFeed } from './feeds/okx.js';
import { OrderFlowStorage } from './storage.js';

function intEnv(name, fallback) {
  const n = Number.parseInt(process.env[name] || '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function main() {
  loadConfig();

  const dataDir = process.env.ORDERFLOW_DATA_DIR?.trim()
    ? path.resolve(ROOT_DIR, process.env.ORDERFLOW_DATA_DIR.trim())
    : path.join(ROOT_DIR, 'data', 'orderflow');

  const sampleMs = Math.max(250, intEnv('ORDERFLOW_SAMPLE_MS', 1000));
  const retentionDays = intEnv('ORDERFLOW_RETENTION_DAYS', 7);
  const maxDiskMb = intEnv('ORDERFLOW_MAX_DISK_MB', 1024);
  const staleMs = intEnv('ORDERFLOW_STALE_MS', 5000);
  const enablePaxg = /^(1|true|yes)$/i.test(process.env.ORDERFLOW_ENABLE_PAXG_PROXY || '');

  const storage = new OrderFlowStorage({ dataDir, retentionDays, maxDiskMb });
  const log = (msg) => console.log(`[orderflow] ${new Date().toISOString()} ${msg}`);

  const feeds = [
    new BinanceDepthFeed(BINANCE_FEED_DEFS.binance_spot_btc, { staleMs, onLog: log }),
    new BinanceDepthFeed(BINANCE_FEED_DEFS.binance_futures_btc, { staleMs, onLog: log }),
    new BybitDepthFeed(BYBIT_FEED_DEFS.bybit_linear_btc, { staleMs, onLog: log }),
    new OkxDepthFeed(OKX_FEED_DEFS.okx_swap_btc, { staleMs, onLog: log }),
    new OkxDepthFeed(OKX_FEED_DEFS.okx_spot_btc, { staleMs, onLog: log }),
  ];
  if (enablePaxg) {
    feeds.push(new BinanceDepthFeed(BINANCE_FEED_DEFS.binance_spot_paxg, { staleMs, onLog: log }));
  }

  console.log(`[orderflow] Starting persistent collector (${feeds.length} feeds, sample=${sampleMs}ms, retention=${retentionDays}d, cap=${maxDiskMb}MB)`);
  console.log(`[orderflow] Data dir: ${dataDir}`);

  for (const feed of feeds) feed.start();

  const writeAll = () => {
    const now = Date.now();
    for (const feed of feeds) {
      const snap = feed.book.toCompactSnapshot({ bucketSize: feed.def.bucketSize });
      if (snap) storage.appendSnapshot(snap);
    }
    const diskBytes = storage.getDiskUsageBytes();
    storage.writeStatus({
      updatedAt: new Date(now).toISOString(),
      pid: process.pid,
      running: true,
      sampleMs,
      retentionDays,
      maxDiskMb,
      diskUsedMb: Number((diskBytes / (1024 * 1024)).toFixed(2)),
      sources: feeds.map((f) => f.book.getStatus(now)),
    });
  };

  const sampleTimer = setInterval(writeAll, sampleMs);
  const pruneTimer = setInterval(() => {
    const res = storage.prune();
    if (res.deleted > 0) {
      console.log(`[orderflow] pruned ${res.deleted} old segments (${(res.freedBytes / 1024).toFixed(1)} KB freed)`);
    }
  }, 5 * 60_000);

  const shutdown = (sig) => {
    console.log(`[orderflow] received ${sig}, shutting down cleanly...`);
    clearInterval(sampleTimer);
    clearInterval(pruneTimer);
    for (const feed of feeds) feed.stop();
    storage.writeStatus({
      updatedAt: new Date().toISOString(),
      pid: process.pid,
      running: false,
      sources: feeds.map((f) => f.book.getStatus()),
    });
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main();
