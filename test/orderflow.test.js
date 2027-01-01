import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { OrderBookEngine } from '../server/orderflow/orderBook.js';
import { OrderFlowStorage } from '../server/orderflow/storage.js';

test('OrderBookEngine validates Binance Spot U/u sequence, drops duplicates, and detects gaps', () => {
  const book = new OrderBookEngine({
    sourceId: 'binance_spot_btc',
    label: 'BTC Binance Spot',
    mode: 'binance_spot',
    staleMs: 5000,
  });

  // Buffered before snapshot
  const pre = book.applyDelta({ U: 100, u: 102, b: [['100', '1.5']], a: [] }, 1000);
  assert.equal(pre.applied, false);

  const snapRes = book.applySnapshot({ lastUpdateId: 100, bids: [['99', '2']], asks: [['101', '3']] }, 1000);
  assert.equal(snapRes.ok, true);
  assert.equal(book.state, 'LIVE');
  assert.equal(book.updatesApplied, 1);

  // Duplicate event dropped
  const dup = book.applyDelta({ U: 100, u: 102, b: [['100', '9']], a: [] }, 1100);
  assert.equal(dup.duplicate, true);
  assert.equal(book.duplicatesDropped, 1);

  // Valid sequential update
  const ok = book.applyDelta({ U: 103, u: 104, b: [['100', '2.5']], a: [['101', '0']] }, 1200);
  assert.equal(ok.applied, true);
  assert.equal(book.asks.size, 0);

  // Sequence gap triggers DESYNCED + needsResync
  const gap = book.applyDelta({ U: 110, u: 112, b: [['100', '5']], a: [] }, 1300);
  assert.equal(gap.needsResync, true);
  assert.equal(book.state, 'DESYNCED');
  assert.equal(book.gapsDetected, 1);
});

test('OrderBookEngine validates Binance Futures pu continuity and detects stale books', () => {
  const book = new OrderBookEngine({
    sourceId: 'binance_futures_btc',
    label: 'BTC Binance Futures',
    mode: 'binance_futures',
    staleMs: 2000,
  });

  book.applySnapshot({ lastUpdateId: 500, bids: [['50000', '1']], asks: [['50010', '2']] }, 1000);
  const first = book.applyDelta({ U: 499, u: 505, pu: 498, b: [['50001', '1.2']], a: [] }, 1200);
  assert.equal(first.applied, true);

  const next = book.applyDelta({ U: 506, u: 508, pu: 505, b: [['50002', '0.5']], a: [] }, 1300);
  assert.equal(next.applied, true);

  assert.equal(book.checkStale(1500), false);
  assert.equal(book.checkStale(5000), true);
  assert.equal(book.state, 'STALE');

  const broken = book.applyDelta({ U: 509, u: 510, pu: 999, b: [], a: [] }, 5100);
  assert.equal(broken.needsResync, true);
});

test('OrderBookEngine produces compact source-isolated snapshots without mixing books', () => {
  const spot = new OrderBookEngine({ sourceId: 'binance_spot_btc', isProxy: false, mode: 'binance_spot' });
  const paxg = new OrderBookEngine({ sourceId: 'binance_spot_paxg', isProxy: true, mode: 'binance_spot' });
  spot.applySnapshot({ lastUpdateId: 10, bids: [['50000', '2']], asks: [['50010', '3']] }, 1000);
  paxg.applySnapshot({ lastUpdateId: 20, bids: [['3600', '5']], asks: [['3601', '4']] }, 1000);

  const sSnap = spot.toCompactSnapshot({ bucketSize: 10 });
  const pSnap = paxg.toCompactSnapshot({ bucketSize: 1 });
  assert.equal(sSnap.sourceId, 'binance_spot_btc');
  assert.equal(sSnap.isProxy, false);
  assert.equal(pSnap.sourceId, 'binance_spot_paxg');
  assert.equal(pSnap.isProxy, true);
  assert.notEqual(sSnap.mid, pSnap.mid);
});

test('OrderFlowStorage writes/reads gzip JSONL segments and enforces retention pruning', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'r007-of-'));
  try {
    const storage = new OrderFlowStorage({ dataDir: tmpDir, retentionDays: 2, maxDiskMb: 10 });
    const oldTs = Date.now() - 5 * 86_400_000;
    const nowTs = Date.now();

    storage.appendSnapshot({ sourceId: 'binance_futures_btc', receivedTsMs: oldTs, mid: 49000, bids: [], asks: [] });
    storage.appendSnapshot({ sourceId: 'binance_futures_btc', receivedTsMs: nowTs, mid: 49500, bids: [[49490, 1.5]], asks: [[49510, 2.0]] });

    const allBefore = storage.readHistory('binance_futures_btc', { fromMs: 0, toMs: nowTs + 1000 });
    assert.equal(allBefore.length, 2);

    const pruned = storage.prune(nowTs);
    assert.equal(pruned.deleted, 1);

    const after = storage.readHistory('binance_futures_btc', { fromMs: 0, toMs: nowTs + 1000 });
    assert.equal(after.length, 1);
    assert.equal(after[0].mid, 49500);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('OrderBookEngine validates Bybit v5 u sequence and reset', () => {
  const book = new OrderBookEngine({ sourceId: 'bybit_linear_btc', mode: 'bybit' });
  book.applySnapshot({ lastUpdateId: 10, bids: [['50000', '1']], asks: [['50010', '2']] }, 1000);
  book.hasBridgedFirst = true;

  assert.equal(book.applyDelta({ U: 11, u: 11, b: [['50001', '2']], a: [] }, 1100).applied, true);
  assert.equal(book.applyDelta({ U: 11, u: 11, b: [], a: [] }, 1200).duplicate, true);
  assert.equal(book.applyDelta({ U: 15, u: 15, b: [], a: [] }, 1300).needsResync, true);
  assert.equal(book.state, 'DESYNCED');
});

test('OrderBookEngine validates OKX v5 prevSeqId/seqId continuity', () => {
  const book = new OrderBookEngine({ sourceId: 'okx_swap_btc', mode: 'okx' });
  book.applySnapshot({ lastUpdateId: 100, bids: [['50000', '1']], asks: [['50010', '2']] }, 1000);
  book.hasBridgedFirst = true;

  assert.equal(book.applyDelta({ U: 101, u: 101, pu: 100, b: [['50002', '3']], a: [] }, 1100).applied, true);
  assert.equal(book.applyDelta({ U: 103, u: 103, pu: 99, b: [], a: [] }, 1200).needsResync, true);
  assert.equal(book.state, 'DESYNCED');
});
