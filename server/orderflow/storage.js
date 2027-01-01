import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function utcParts(tsMs) {
  const d = new Date(tsMs);
  const dateStr = d.toISOString().slice(0, 10); // YYYY-MM-DD
  const hourStr = String(d.getUTCHours()).padStart(2, '0');
  return { dateStr, hourStr };
}

export class OrderFlowStorage {
  constructor({
    dataDir = path.resolve(process.cwd(), 'data', 'orderflow'),
    retentionDays = 7,
    maxDiskMb = 1024,
  } = {}) {
    this.dataDir = dataDir;
    this.retentionDays = Math.max(1, Number(retentionDays) || 7);
    this.maxDiskBytes = Math.max(10, Number(maxDiskMb) || 1024) * 1024 * 1024;
    fs.mkdirSync(this.dataDir, { recursive: true });
  }

  segmentPath(sourceId, tsMs) {
    const { dateStr, hourStr } = utcParts(tsMs);
    return path.join(this.dataDir, sourceId, dateStr, `${hourStr}.jsonl.gz`);
  }

  appendSnapshot(snapshot) {
    if (!snapshot?.sourceId) return false;
    const tsMs = snapshot.receivedTsMs || Date.now();
    const filePath = this.segmentPath(snapshot.sourceId, tsMs);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const line = `${JSON.stringify(snapshot)}\n`;
    const gzChunk = zlib.gzipSync(Buffer.from(line, 'utf8'));
    fs.appendFileSync(filePath, gzChunk);
    return true;
  }

  writeStatus(statusPayload) {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const statusFile = path.join(this.dataDir, 'status.json');
    fs.writeFileSync(statusFile, JSON.stringify(statusPayload, null, 2), 'utf8');
  }

  readStatus() {
    const statusFile = path.join(this.dataDir, 'status.json');
    try {
      if (fs.existsSync(statusFile)) {
        return JSON.parse(fs.readFileSync(statusFile, 'utf8'));
      }
    } catch { /* ignore */ }
    return null;
  }

  listSegments(sourceId = null) {
    const segments = [];
    if (!fs.existsSync(this.dataDir)) return segments;

    const sources = sourceId
      ? [sourceId]
      : fs.readdirSync(this.dataDir).filter((name) => {
          const full = path.join(this.dataDir, name);
          return fs.existsSync(full) && fs.statSync(full).isDirectory();
        });

    for (const src of sources) {
      const srcDir = path.join(this.dataDir, src);
      if (!fs.existsSync(srcDir) || !fs.statSync(srcDir).isDirectory()) continue;
      for (const day of fs.readdirSync(srcDir)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
        const dayDir = path.join(srcDir, day);
        if (!fs.statSync(dayDir).isDirectory()) continue;
        for (const file of fs.readdirSync(dayDir)) {
          if (!file.endsWith('.jsonl.gz')) continue;
          const full = path.join(dayDir, file);
          const stat = fs.statSync(full);
          segments.push({
            sourceId: src,
            date: day,
            hour: file.slice(0, 2),
            filePath: full,
            sizeBytes: stat.size,
            mtimeMs: stat.mtimeMs,
          });
        }
      }
    }
    return segments.sort((a, b) => `${a.date}T${a.hour}`.localeCompare(`${b.date}T${b.hour}`));
  }

  getDiskUsageBytes() {
    return this.listSegments().reduce((sum, s) => sum + s.sizeBytes, 0);
  }

  /**
   * Reads concatenated gzip JSONL frames for a source within [fromMs, toMs].
   */
  readHistory(sourceId, { fromMs = 0, toMs = Date.now(), limit = 600 } = {}) {
    const out = [];
    const segments = this.listSegments(sourceId);
    for (const seg of segments) {
      const segStart = Date.parse(`${seg.date}T${seg.hour}:00:00Z`);
      const segEnd = segStart + 3_600_000;
      if (segEnd < fromMs || segStart > toMs) continue;

      try {
        const rawBuf = fs.readFileSync(seg.filePath);
        const text = zlib.gunzipSync(rawBuf).toString('utf8');
        for (const line of text.split('\n')) {
          if (!line.trim()) continue;
          const obj = JSON.parse(line);
          const t = obj.receivedTsMs || obj.exchangeTsMs || 0;
          if (t < fromMs || t > toMs) continue;
          out.push(obj);
        }
      } catch {
        // Skip corrupted segment gracefully
      }
    }
    return out.slice(-Math.max(1, Math.min(5000, limit)));
  }

  /**
   * Enforces retentionDays and maxDiskMb caps by pruning oldest segments first.
   */
  prune(nowMs = Date.now()) {
    const cutoffMs = nowMs - this.retentionDays * 86_400_000;
    let segments = this.listSegments();
    let deleted = 0;
    let freedBytes = 0;

    // 1. Prune by retentionDays
    const remaining = [];
    for (const seg of segments) {
      const segTime = Date.parse(`${seg.date}T${seg.hour}:00:00Z`);
      if (segTime < cutoffMs) {
        try {
          fs.unlinkSync(seg.filePath);
          deleted += 1;
          freedBytes += seg.sizeBytes;
        } catch { /* ignore */ }
      } else {
        remaining.push(seg);
      }
    }

    // 2. Prune oldest first if disk usage exceeds maxDiskBytes
    let totalBytes = remaining.reduce((sum, s) => sum + s.sizeBytes, 0);
    for (const seg of remaining) {
      if (totalBytes <= this.maxDiskBytes) break;
      try {
        fs.unlinkSync(seg.filePath);
        totalBytes -= seg.sizeBytes;
        deleted += 1;
        freedBytes += seg.sizeBytes;
      } catch { /* ignore */ }
    }

    return { deleted, freedBytes, totalBytes };
  }
}
