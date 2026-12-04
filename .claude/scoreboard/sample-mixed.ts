/**
 * SAMPLE MIXED - deterministic even-spaced selection of mixed-class stops for
 * the one-time labelled read, plus the CLI that writes one sample file per
 * selected stop from a census scan cache.
 *
 * CLI: bun .claude/scoreboard/sample-mixed.ts --cache <scan-cache.json> --out <dir>
 * writes <out>/<code>/<NN>.json per sampled stop { code, ts, sessionId, file, toolUseId }.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';

import type { ScanStop } from './scan';
import { classTableMixedCodes } from './class-table';
import { readScanCache, type ScanCache } from './census';

// Deterministic even spacing over the stop list's timestamp order: for n >
// cap pick index round(i*(n-1)/(cap-1)) for i in 0..cap-1, deduping index
// collisions by scanning forward. (For n > cap >= 2 the step is strictly
// increasing so collisions never occur; the scan-forward keeps the rule total.)
export function selectMixedStops(stops: ScanStop[], code: string, cap: number = 30): ScanStop[] {
  const pool: ScanStop[] = stops
    .filter((stop) => stop.code === code)
    .sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
  const n: number = pool.length;
  if (n <= cap) return pool;
  const picked: ScanStop[] = [];
  const used: Set<number> = new Set();
  for (let i: number = 0; i < cap; i += 1) {
    let index: number = Math.round((i * (n - 1)) / (cap - 1));
    while (used.has(index) && index + 1 < n) index += 1;
    if (used.has(index)) continue;
    used.add(index);
    const stop: ScanStop | undefined = pool[index];
    if (stop !== undefined) picked.push(stop);
  }
  return picked;
}

function cli(argv: string[]): void {
  let cacheFile: string | null = null;
  let outDir: string | null = null;
  for (let i: number = 0; i < argv.length; i += 1) {
    const arg: string | undefined = argv[i];
    if (arg === '--cache') {
      const value: string | undefined = argv[i + 1];
      if (value === undefined) throw new Error('sample-mixed: --cache needs a file');
      cacheFile = value;
      i += 1;
    } else if (arg === '--out') {
      const value: string | undefined = argv[i + 1];
      if (value === undefined) throw new Error('sample-mixed: --out needs a directory');
      outDir = value;
      i += 1;
    } else {
      throw new Error('sample-mixed: unknown argument ' + String(arg));
    }
  }
  if (cacheFile === null || outDir === null) {
    throw new Error('sample-mixed: usage: bun .claude/scoreboard/sample-mixed.ts --cache <scan-cache.json> --out <dir>');
  }
  const cache: ScanCache = readScanCache(cacheFile);
  const stops: ScanStop[] = cache.stops.map((stop) => ({
    code: stop.code,
    sessionId: stop.sessionId,
    ts: stop.ts,
    toolUseId: stop.toolUseId,
    file: stop.file ?? '',
  }));
  for (const code of classTableMixedCodes()) {
    const picked: ScanStop[] = selectMixedStops(stops, code);
    if (picked.length === 0) continue;
    const dir: string = path.join(outDir, code);
    fs.mkdirSync(dir, { recursive: true });
    picked.forEach((stop, position) => {
      const file: string = path.join(dir, String(position + 1).padStart(2, '0') + '.json');
      fs.writeFileSync(file, JSON.stringify({
        code: stop.code,
        ts: stop.ts,
        sessionId: stop.sessionId,
        file: stop.file,
        toolUseId: stop.toolUseId,
      }, null, 2) + '\n');
    });
  }
}

if (import.meta.main) {
  cli(process.argv.slice(2));
}
