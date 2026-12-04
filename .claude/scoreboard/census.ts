/**
 * CENSUS - composable core plus CLI for the stop census. Consumers are
 * consumer git repos: transcript session cwds resolve their toplevel and
 * merge into one numbered consumer; gone cwds merge into one unresolved
 * consumer in the oldest group. Privacy is mechanical: no output line carries
 * a slash, so no consumer name, file path or transcript text can print.
 *
 * CLI: bun .claude/scoreboard/census.ts [--projects-root <dir>]
 *      [--ledger-root <dir>...] [--cache-out <file>]
 * Defaults: ~/.claude/projects, ledger repos auto-discovered as the resolved
 * consumer repos (repos without transcript consumers are out of scope for
 * discovery; pass --ledger-root for those).
 */

import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { scanSessionFile, scanLedgerFile, type ScanRow, type ScanStop } from './scan';
import { classify, CLASS_TABLE_VERSION, RETIRED_CODES } from './class-table';

export interface CensusStopEvent {
  code: string;
  ts: string;
  sessionId: string;
  toolUseId: string | null;
  file: string | null;
}

export interface CensusGroup {
  consumer: number;
  index: number;
  marker: string | null;
  stops: number;
  dispatches: number;
  repeats: number;
  batchRounds: number;
  nonHook: number;
  codes: Record<string, number>;
  nonHookKinds: Record<string, number>;
}

export interface CensusConsumer {
  index: number;
  events: number;
  groups: CensusGroup[];
}

export interface CensusResult {
  generatedAt: string;
  totals: { stops: number };
  groups: CensusGroup[];
  consumers: CensusConsumer[];
  stops: CensusStopEvent[];
}

export interface ScanCache {
  generatedAt: string;
  classTableVersion: string;
  nonHook: number;
  groups: CensusGroup[];
  stops: CensusStopEvent[];
}

const DEDUPE_WINDOW_MS = 2000;

function gitStdout(args: string[]): string | null {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.error || result.status !== 0) return null;
  return result.stdout;
}

function resolveToplevel(cwd: string): string | null {
  const out: string | null = gitStdout(['-C', cwd, 'rev-parse', '--show-toplevel']);
  return out === null || out.trim() === '' ? null : out.trim();
}

function resolveCommonDir(root: string): string | null {
  const out: string | null = gitStdout(['-C', root, 'rev-parse', '--path-format=absolute', '--git-common-dir']);
  return out === null || out.trim() === '' ? null : out.trim();
}

interface ReleaseMarker {
  sha8: string;
  dateMs: number;
}

function releaseMarkers(root: string): ReleaseMarker[] {
  const out: string | null = gitStdout(['-C', root, 'log', '--format=%H%x09%aI%x09%s', '-F', '--grep=framework: update to release ']);
  if (out === null) return [];
  const markers: ReleaseMarker[] = [];
  for (const line of out.split('\n')) {
    if (line.trim() === '') continue;
    const parts: string[] = line.split('\t');
    if (parts.length < 3) continue;
    const match: RegExpMatchArray | null = parts.slice(2).join('\t').match(/framework: update to release ([0-9a-fA-F]+)/);
    if (match === null) continue;
    const dateMs: number = Date.parse(parts[1]);
    if (Number.isNaN(dateMs)) continue;
    markers.push({ sha8: match[1].slice(0, 8), dateMs });
  }
  markers.sort((a, b) => a.dateMs - b.dateMs);
  return markers;
}

function transcriptFiles(projectsRoot: string): string[] {
  const files: string[] = [];
  let folders: fs.Dirent[];
  try {
    folders = fs.readdirSync(projectsRoot, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const folder of folders) {
    if (!folder.isDirectory()) continue;
    const folderPath: string = path.join(projectsRoot, folder.name);
    for (const entry of fs.readdirSync(folderPath, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.jsonl')) {
        files.push(path.join(folderPath, entry.name));
        continue;
      }
      if (!entry.isDirectory()) continue;
      const subagents: string = path.join(folderPath, entry.name, 'subagents');
      if (!fs.existsSync(subagents)) continue;
      for (const sub of fs.readdirSync(subagents, { withFileTypes: true })) {
        if (sub.isFile() && sub.name.endsWith('.jsonl')) files.push(path.join(subagents, sub.name));
      }
    }
  }
  return files;
}

interface ConsumerPool {
  key: string;
  root: string | null;
  stops: ScanStop[];
  ledgerRows: ScanRow[];
  dispatches: Map<string, { skill: string; args: string; ts: string; sessionId: string }>;
  sessionFiles: Map<string, string>;
}

const UNRESOLVED_KEY: string = 'unresolved';

export function collectCensus(opts: { projectsRoot: string; ledgerRoots: string[]; discoverLedgerRoots?: boolean }): CensusResult {
  const consumers: Map<string, ConsumerPool> = new Map();
  const poolFor = (key: string, root: string | null): ConsumerPool => {
    const existing: ConsumerPool | undefined = consumers.get(key);
    if (existing !== undefined) return existing;
    const pool: ConsumerPool = { key, root, stops: [], ledgerRows: [], dispatches: new Map(), sessionFiles: new Map() };
    consumers.set(key, pool);
    return pool;
  };

  // Transcript scan: every session file's cwd resolves its consumer git root,
  // cached per cwd; unresolvable cwds merge into the unresolved consumer.
  const rootByCwd: Map<string, string | null> = new Map();
  for (const file of transcriptFiles(opts.projectsRoot)) {
    const scan = scanSessionFile(file);
    let key: string = UNRESOLVED_KEY;
    let root: string | null = null;
    if (scan.cwd !== null) {
      if (!rootByCwd.has(scan.cwd)) rootByCwd.set(scan.cwd, resolveToplevel(scan.cwd));
      root = rootByCwd.get(scan.cwd) ?? null;
      if (root !== null) key = root;
    }
    const pool: ConsumerPool = poolFor(key, root);
    pool.stops.push(...scan.stops);
    for (const stop of scan.stops) {
      if (stop.sessionId !== '' && !pool.sessionFiles.has(stop.sessionId)) pool.sessionFiles.set(stop.sessionId, file);
    }
    if (scan.stops.length === 0 && scan.dispatches.length > 0) {
      for (const dispatch of scan.dispatches) {
        if (dispatch.sessionId !== '' && !pool.sessionFiles.has(dispatch.sessionId)) pool.sessionFiles.set(dispatch.sessionId, file);
      }
    }
    for (const dispatch of scan.dispatches) {
      if (!pool.dispatches.has(dispatch.toolUseId)) {
        pool.dispatches.set(dispatch.toolUseId, {
          skill: dispatch.skill,
          args: dispatch.args,
          ts: dispatch.ts,
          sessionId: dispatch.sessionId,
        });
      }
    }
  }

  // Ledger scan: explicit roots plus, at the CLI's request, every resolved
  // consumer repo. Roots sharing one git common dir (worktrees) scan once.
  const ledgerRoots: string[] = [...opts.ledgerRoots];
  if (opts.discoverLedgerRoots === true) {
    for (const pool of consumers.values()) {
      if (pool.root !== null && !ledgerRoots.includes(pool.root)) ledgerRoots.push(pool.root);
    }
  }
  const scannedCommonDirs: Set<string> = new Set();
  // Dedupe identity is global, D4: ledger stop rows dedupe by equal non-null
  // attempt across every ledger root once; the first occurrence counts and
  // stays attributed to its own ledger's consumer pool.
  const seenLedgerAttempts: Set<string> = new Set();
  for (const ledgerRoot of ledgerRoots) {
    const toplevel: string | null = resolveToplevel(ledgerRoot);
    if (toplevel === null) {
      throw new Error('collectCensus: ledger root is not inside a git repository: ' + ledgerRoot);
    }
    const commonDir: string | null = resolveCommonDir(toplevel);
    if (commonDir === null) {
      throw new Error('collectCensus: cannot resolve git common dir of ledger root: ' + ledgerRoot);
    }
    if (scannedCommonDirs.has(commonDir)) continue;
    scannedCommonDirs.add(commonDir);
    const ledgerFile: string = path.join(commonDir, 'tamdoma-blocks.jsonl');
    if (!fs.existsSync(ledgerFile)) continue;
    const rows: ScanRow[] = scanLedgerFile(ledgerFile).filter((row) => {
      if (row.kind !== 'stop' || row.attempt === null) return true;
      if (seenLedgerAttempts.has(row.attempt)) return false;
      seenLedgerAttempts.add(row.attempt);
      return true;
    });
    const pool: ConsumerPool = poolFor(toplevel, toplevel);
    pool.ledgerRows.push(...rows);
  }

  // The suppression set is global, D4: every pool's transcript stops dedupe
  // against every ledger root's deduped stop rows, not only their own, so a
  // transcript stop in a dead cwd still dedupes by its tool-use id.
  const globalLedgerStops: Array<Extract<ScanRow, { kind: 'stop' }>> = [];
  for (const pool of consumers.values()) {
    for (const row of pool.ledgerRows) {
      if (row.kind === 'stop') globalLedgerStops.push(row);
    }
  }

  // Dedupe, count and group per consumer.
  const generatedAt: string = new Date().toISOString();
  const allStops: CensusStopEvent[] = [];
  const numbered: CensusConsumer[] = [];
  const flatGroups: CensusGroup[] = [];

  interface ConsumerCount {
    pool: ConsumerPool;
    events: number;
    stops: number;
    groups: CensusGroup[];
  }
  const counted: ConsumerCount[] = [];

  for (const pool of consumers.values()) {
    const ledgerStops: Array<Extract<ScanRow, { kind: 'stop' }>> = [];
    const nonHookRows: Array<Extract<ScanRow, { kind: 'non-hook' }>> = [];
    for (const row of pool.ledgerRows) {
      if (row.kind === 'non-hook') nonHookRows.push(row);
      else ledgerStops.push(row);
    }

    // Cross-source dedupe: a ledger row suppresses its transcript twin by
    // tool-use id, or attempt-null rows by session, code and a 2 s window.
    const dedupedStops: CensusStopEvent[] = [];
    for (const stop of pool.stops) {
      const stopMs: number = Date.parse(stop.ts);
      const suppressed: boolean = globalLedgerStops.some((row) => {
        if (row.attempt !== null) return stop.toolUseId !== null && row.attempt === stop.toolUseId;
        if (row.session === null || row.session !== stop.sessionId) return false;
        if (row.code !== stop.code) return false;
        const rowMs: number = Date.parse(row.ts);
        return !Number.isNaN(stopMs) && !Number.isNaN(rowMs) && Math.abs(rowMs - stopMs) <= DEDUPE_WINDOW_MS;
      });
      if (suppressed) continue;
      dedupedStops.push({ code: stop.code, ts: stop.ts, sessionId: stop.sessionId, toolUseId: stop.toolUseId, file: stop.file });
    }
    for (const row of ledgerStops) {
      const sessionId: string = row.session ?? '';
      dedupedStops.push({
        code: row.code,
        ts: row.ts,
        sessionId,
        toolUseId: row.attempt,
        file: sessionId !== '' ? pool.sessionFiles.get(sessionId) ?? null : null,
      });
    }

    // Repeat dispatches per (sessionId, skill, normalized handoff): the
    // normalization strips the .json handoff extension, then a trailing
    // round segment, so batch rounds of one job normalize into one repeat
    // family while rounds above 1 still count separately under batch rounds.
    const dispatchList: Array<{ skill: string; args: string; ts: string; sessionId: string }> = [...pool.dispatches.values()];
    const normalizedOf = (args: string): string => {
      const trimmed: string = args.replace(/\/+$/, '');
      const basename: string = trimmed.includes('/') ? trimmed.slice(trimmed.lastIndexOf('/') + 1) : trimmed;
      return basename.replace(/\.json$/, '').replace(/-r\d+(-b\d+)?$/, '');
    };
    const repeatKeys: Set<string> = new Set();
    const repeatFlags: boolean[] = dispatchList.map((dispatch) => {
      const key: string = dispatch.sessionId + '\n' + dispatch.skill + '\n' + normalizedOf(dispatch.args);
      if (repeatKeys.has(key)) return true;
      repeatKeys.add(key);
      return false;
    });

    // Batch rounds above 1: distinct (sessionId, handoff family, round) round
    // values parsed by -r(\d+)-b, counted once per round at its earliest ts.
    const roundTs: Map<string, number> = new Map();
    dispatchList.forEach((dispatch) => {
      const trimmed: string = dispatch.args.replace(/\/+$/, '');
      const basename: string = trimmed.includes('/') ? trimmed.slice(trimmed.lastIndexOf('/') + 1) : trimmed;
      const match: RegExpMatchArray | null = basename.match(/-r(\d+)-b/);
      if (match === null) return;
      const round: number = Number(match[1]);
      if (round <= 1) return;
      const family: string = basename.slice(0, match.index);
      const key: string = dispatch.sessionId + '\n' + family + '\n' + String(round);
      const ms: number = Date.parse(dispatch.ts);
      if (Number.isNaN(ms)) return;
      const existing: number | undefined = roundTs.get(key);
      if (existing === undefined || ms < existing) roundTs.set(key, ms);
    });

    // Release grouping: group 0 before the first marker (and every event of
    // a markerless or unresolved consumer), group k in [markerK, markerK+1).
    const markers: ReleaseMarker[] = pool.root === null ? [] : releaseMarkers(pool.root);
    const groupIndexOf = (ts: string): number => {
      const ms: number = Date.parse(ts);
      if (Number.isNaN(ms)) return 0;
      let index: number = 0;
      for (let k: number = 0; k < markers.length; k += 1) {
        const marker: ReleaseMarker | undefined = markers[k];
        if (marker !== undefined && ms >= marker.dateMs) index = k + 1;
      }
      return index;
    };

    interface Slot {
      index: number;
      marker: string | null;
      stops: CensusStopEvent[];
      dispatches: number;
      repeats: number;
      batchRounds: number;
      nonHookKinds: Record<string, number>;
    }
    const slots: Map<number, Slot> = new Map();
    const slotFor = (index: number): Slot => {
      const existing: Slot | undefined = slots.get(index);
      if (existing !== undefined) return existing;
      const marker: ReleaseMarker | undefined = index === 0 ? undefined : markers[index - 1];
      const slot: Slot = {
        index,
        marker: index === 0 || marker === undefined ? null : marker.sha8,
        stops: [],
        dispatches: 0,
        repeats: 0,
        batchRounds: 0,
        nonHookKinds: {},
      };
      slots.set(index, slot);
      return slot;
    };

    for (const stop of dedupedStops) slotFor(groupIndexOf(stop.ts)).stops.push(stop);
    dispatchList.forEach((dispatch, position) => {
      const slot: Slot = slotFor(groupIndexOf(dispatch.ts));
      slot.dispatches += 1;
      if (repeatFlags[position] === true) slot.repeats += 1;
    });
    for (const ms of roundTs.values()) {
      const ts: string = new Date(ms).toISOString();
      slotFor(groupIndexOf(ts)).batchRounds += 1;
    }
    for (const row of nonHookRows) {
      const slot: Slot = slotFor(groupIndexOf(row.ts));
      slot.nonHookKinds[row.nonHookKind] = (slot.nonHookKinds[row.nonHookKind] ?? 0) + 1;
    }

    const stopCount: number = dedupedStops.length;
    const events: number = stopCount + dispatchList.length + nonHookRows.length;
    const groups: CensusGroup[] = [...slots.values()]
      .sort((a, b) => a.index - b.index)
      .map((slot) => {
        const codes: Record<string, number> = {};
        for (const stop of slot.stops) codes[stop.code] = (codes[stop.code] ?? 0) + 1;
        const nonHook: number = Object.values(slot.nonHookKinds).reduce((sum, n) => sum + n, 0);
        return {
          consumer: 0,
          index: slot.index,
          marker: slot.marker,
          stops: slot.stops.length,
          dispatches: slot.dispatches,
          repeats: slot.repeats,
          batchRounds: slot.batchRounds,
          nonHook,
          codes,
          nonHookKinds: slot.nonHookKinds,
        };
      });
    counted.push({ pool, events, stops: stopCount, groups });
    allStops.push(...dedupedStops);
  }

  // Consumers print only when holding at least one stop or dispatch, numbered
  // by event volume.
  const printable: ConsumerCount[] = counted
    .filter((entry) => entry.groups.some((group) => group.stops > 0 || group.dispatches > 0))
    .sort((a, b) => b.events - a.events);
  printable.forEach((entry, position) => {
    const index: number = position + 1;
    for (const group of entry.groups) group.consumer = index;
    numbered.push({ index, events: entry.events, groups: entry.groups });
    flatGroups.push(...entry.groups);
  });

  const totalStops: number = printable.reduce((sum, entry) => sum + entry.stops, 0);
  return { generatedAt, totals: { stops: totalStops }, groups: flatGroups, consumers: numbered, stops: allStops };
}

function rate(part: number, whole: number): string {
  return whole === 0 ? '-' : ((part * 100) / whole).toFixed(1);
}

export function renderCensus(result: CensusResult): string {
  const lines: string[] = [];
  const runDate: string = result.generatedAt.slice(0, 10);
  lines.push('run date: ' + runDate);
  lines.push('class table version: ' + CLASS_TABLE_VERSION);
  lines.push('retired list frozen at ' + CLASS_TABLE_VERSION + ': ' + RETIRED_CODES.join(' '));
  lines.push('');
  for (const consumer of result.consumers) {
    lines.push('consumer ' + String(consumer.index));
    for (const group of consumer.groups) {
      lines.push('release ' + String(group.index) + ' marker ' + (group.marker ?? 'none'));
      const codes: string[] = Object.keys(group.codes).sort((a, b) => {
        const byCount: number = (group.codes[b] ?? 0) - (group.codes[a] ?? 0);
        return byCount !== 0 ? byCount : a < b ? -1 : a > b ? 1 : 0;
      });
      const classes: Record<string, number> = { protection: 0, form: 0, mixed: 0, retired: 0, crash: 0, unlabelled: 0 };
      for (const code of codes) {
        const count: number = group.codes[code] ?? 0;
        const cls: string = classify(code) ?? 'unlabelled';
        classes[cls] = (classes[cls] ?? 0) + count;
        lines.push('  stops ' + code + ': ' + String(count) + ' (' + rate(count, group.dispatches) + ' per 100 dispatches)');
      }
      lines.push('  protection: ' + String(classes.protection) + ' (' + rate(classes.protection ?? 0, group.dispatches) + ' per 100 dispatches)');
      lines.push('  form: ' + String(classes.form) + ' (' + rate(classes.form ?? 0, group.dispatches) + ' per 100 dispatches)');
      lines.push('  mixed: ' + String(classes.mixed) + ' (' + rate(classes.mixed ?? 0, group.dispatches) + ' per 100 dispatches)');
      lines.push('  unlabelled: ' + String(classes.unlabelled) + ' (' + rate(classes.unlabelled ?? 0, group.dispatches) + ' per 100 dispatches)');
      lines.push('  retired: ' + String(classes.retired) + ' (' + rate(classes.retired ?? 0, group.dispatches) + ' per 100 dispatches)');
      lines.push('  crash: ' + String(classes.crash) + ' (' + rate(classes.crash ?? 0, group.dispatches) + ' per 100 dispatches)');
      lines.push('  non-hook: ' + String(group.nonHook));
      const kinds: string[] = Object.keys(group.nonHookKinds).sort();
      for (const kind of kinds) {
        lines.push('  non-hook ' + kind + ': ' + String(group.nonHookKinds[kind] ?? 0));
      }
      lines.push('  stops: ' + String(group.stops) + ' (' + rate(group.stops, group.dispatches) + ' per 100 dispatches)');
      lines.push('  dispatches: ' + String(group.dispatches));
      lines.push('  repeat dispatches: ' + String(group.repeats) + ' (' + rate(group.repeats, group.dispatches) + ' per 100 dispatches)');
      lines.push('  batch rounds above 1: ' + String(group.batchRounds) + ' (' + rate(group.batchRounds, group.dispatches) + ' per 100 dispatches)');
    }
    lines.push('');
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Scan cache: census.ts --cache-out writes it, sample-mixed.ts consumes it.
// ---------------------------------------------------------------------------

export function writeScanCache(file: string, result: CensusResult): ScanCache {
  const nonHook: number = result.groups.reduce((sum, group) => sum + group.nonHook, 0);
  const cache: ScanCache = {
    generatedAt: result.generatedAt,
    classTableVersion: CLASS_TABLE_VERSION,
    nonHook,
    groups: result.groups,
    stops: result.stops,
  };
  fs.writeFileSync(file, JSON.stringify(cache, null, 2) + '\n');
  return cache;
}

export function readScanCache(file: string): ScanCache {
  const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as ScanCache).stops)) {
    throw new Error('readScanCache: not a scan cache file: ' + file);
  }
  return parsed as ScanCache;
}

function cli(argv: string[]): void {
  let projectsRoot: string = path.join(os.homedir(), '.claude', 'projects');
  const ledgerRoots: string[] = [];
  let cacheOut: string | null = null;
  for (let i: number = 0; i < argv.length; i += 1) {
    const arg: string | undefined = argv[i];
    if (arg === '--projects-root') {
      const value: string | undefined = argv[i + 1];
      if (value === undefined) throw new Error('census: --projects-root needs a directory');
      projectsRoot = value;
      i += 1;
    } else if (arg === '--ledger-root') {
      const value: string | undefined = argv[i + 1];
      if (value === undefined) throw new Error('census: --ledger-root needs a directory');
      ledgerRoots.push(value);
      i += 1;
    } else if (arg === '--cache-out') {
      const value: string | undefined = argv[i + 1];
      if (value === undefined) throw new Error('census: --cache-out needs a file');
      cacheOut = value;
      i += 1;
    } else {
      throw new Error('census: unknown argument ' + String(arg));
    }
  }
  const result: CensusResult = collectCensus({
    projectsRoot,
    ledgerRoots,
    discoverLedgerRoots: ledgerRoots.length === 0,
  });
  if (cacheOut !== null) writeScanCache(cacheOut, result);
  process.stdout.write(renderCensus(result) + '\n');
}

if (import.meta.main) {
  cli(process.argv.slice(2));
}
