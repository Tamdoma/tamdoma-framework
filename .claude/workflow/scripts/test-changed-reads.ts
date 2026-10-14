#!/usr/bin/env bun
/**
 * test:changed read-set resolver and reference check.
 *
 * For every framework:verify leaf script, computes which repo paths its code
 * can read (files, directories, or the whole repo). The committed
 * test-changed-paths.json records which leaf scripts cover each shared read
 * root; the reference check keeps that map honest as scripts change.
 *
 * Analysis is regex/scanner-based over .ts/.mts/.js/.mjs/.cjs sources. It
 * resolves const-bound path.join/resolve/dirname chains and quoted literals
 * (a const declared inside the read's enclosing functions wins over a
 * same-named one elsewhere in the file), follows relative imports, and binds
 * function path parameters at resolvable in-closure call sites. An
 * unresolvable read counts under the longest repo-dir prefix the expression
 * resolves, else the union of repo dirs the same file resolves, else repoAll.
 */

import * as fs from 'fs';
import * as path from 'path';
import { leafScriptNames, loadOwnership, type OwnershipMap } from './run-test-changed';
import { assert, defaultRoot, normalizeRepoPath } from './shared-utils';

export interface ReadSet { files: string[]; dirs: string[]; repoAll: boolean }
export interface PathMap { skip: string[]; map: Record<string, string[]> }

type Res =
  | { t: 'path'; rel: string }
  | { t: 'ppath'; rel: string }
  | { t: 'punder'; rel: string }
  | { t: 'under'; rel: string }
  | { t: 'root' }
  | { t: 'external' }
  | { t: 'notpath' }
  | { t: 'pbound' }
  | { t: 'unknown' };

const UNKNOWN: Res = { t: 'unknown' };
const PBOUND: Res = { t: 'pbound' };

const SOURCE_EXTENSIONS = ['.ts', '.mts', '.js', '.mjs', '.cjs'];
const KNOWN_EXTENSIONS = [...SOURCE_EXTENSIONS, '.json', '.jsonc', '.md', '.txt', '.yaml', '.yml', '.css', '.html', '.py', '.sh', '.toml', '.xml', '.svg', '.png'];
const ROOT_NAMES = new Set(['root', 'repoRoot', 'repo', 'ROOT', 'repoDir', 'projectRoot', 'frameworkRoot', 'rootDir']);
const SKIP_CALL_NAMES = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'function', 'do', 'else', 'try', 'finally', 'new', 'await']);
// Zero-argument helpers that resolve to a fixed repo root or repo dir.
const ROOT_FUNC_NAMES = new Set(['repoRoot', 'detectRepoRoot', 'rootSpecDir', 'workspaceSpecDir', 'specDir', 'specRoot', 'rootSpec', 'projectRoot', 'repoDir']);
const DIR_FUNC_PATHS: Record<string, string> = { claudeDir: '.claude', claudePath: '.claude', businessDir: '.spec/shared/business', workflowDir: '.claude/workflow', hooksDir: '.claude/hooks', skillsDir: '.claude/skills', workspacesDir: '.claude/workspaces' };
const JOIN_BASE_FUNCS: Record<string, string> = { resolveInRepo: '', resolveInClaude: '.claude', resolveInWorkspace: '.claude/workspaces' };
// Point-check fs calls: a resolved arg records the exact path only. A dir arg
// records the dir itself, never its subtree; unresolvable args still widen.
const POINT_READ_NAMES = new Set([
  'existsSync', 'statSync', 'stat', 'lstatSync', 'lstat',
  'accessSync', 'access', 'realpathSync', 'realpath',
  'readlinkSync', 'readlink', 'readFileSync', 'readFile',
  'openSync', 'createReadStream', 'copyFileSync',
  'appendFileSync', 'writeFileSync', 'Bun.file'
]);

interface FuncDef {
  name: string;
  params: string[];
  bodyStart: number;
  bodyEnd: number;
}

interface CallSite {
  name: string;
  args: string[];
  scan: FileScan;
  scope: Scope;
  owner: string | null;
}

interface DeferredRead {
  func: string;
  expr: string;
  point: boolean;
  scope: Scope;
}

// Const bindings visible at a position: file consts overlaid with those
// declared inside each enclosing function, outermost first.
interface Scope {
  env: Map<string, string>;
  envCache: Map<string, Res>;
}

interface FileScan {
  dir: string;
  env: Map<string, string>;
  envCache: Map<string, Res>;
  resolvedFiles: Set<string>;
  claimedDirs: Set<string>;
  imports: string[];
  reads: Res[];
  deferredReads: DeferredRead[];
  funcs: FuncDef[];
  calls: CallSite[];
  decls: { name: string; expr: string; at: number }[];
  scopes: Map<FuncDef, Scope>;
}

function normalizeRel(value: string): string {
  const cleaned = normalizeRepoPath(value).replace(/^\.\//, '');
  const normalized = path.posix.normalize(cleaned);
  return normalized === '.' || normalized === '/' ? '' : normalized.replace(/\/+$/, '');
}

function isSource(filePath: string): boolean {
  return SOURCE_EXTENSIONS.includes(path.extname(filePath));
}

function stripComments(text: string): string {
  const out = text.split('');
  let i = 0;
  let quote = '';
  while (i < out.length) {
    const ch = out[i];
    if (quote !== '') {
      if (ch === '\\') { i += 2; continue; }
      if (ch === quote) quote = '';
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; i += 1; continue; }
    if (ch === '/' && out[i + 1] === '/') {
      while (i < out.length && out[i] !== '\n') { out[i] = ' '; i += 1; }
      continue;
    }
    if (ch === '/' && out[i + 1] === '*') {
      out[i] = ' '; out[i + 1] = ' ';
      i += 2;
      while (i < out.length && !(out[i] === '*' && out[i + 1] === '/')) { if (out[i] !== '\n') out[i] = ' '; i += 1; }
      if (i < out.length) { out[i] = ' '; out[i + 1] = ' '; i += 2; }
      continue;
    }
    if (ch === '/' && regexCanStart(out, i)) {
      const close = regexClose(out, i);
      if (close > 0) {
        for (let k = i + 1; k < close; k += 1) out[k] = ' ';
        i = close + 1;
        continue;
      }
    }
    i += 1;
  }
  return out.join('');
}

// A `/` starts a regex literal after an operator, an opening bracket, or a
// keyword; after an identifier, number or closing bracket it is division.
function regexCanStart(chars: string[], at: number): boolean {
  let p = at - 1;
  while (p >= 0 && /\s/.test(chars[p])) p -= 1;
  if (p < 0) return true;
  if ('(,=:[!&|?{};+-*%<>~^'.includes(chars[p])) return true;
  let w = p;
  while (w >= 0 && /[\w$]/.test(chars[w])) w -= 1;
  return /^(?:return|typeof|case|in|of|void|delete|throw|yield|await)$/.test(chars.slice(w + 1, p + 1).join(''));
}

// Index of the regex literal's closing `/`, or -1 when the line ends first.
function regexClose(chars: string[], at: number): number {
  let inClass = false;
  for (let i = at + 1; i < chars.length && chars[i] !== '\n'; i += 1) {
    if (chars[i] === '\\') { i += 1; continue; }
    if (chars[i] === '[') inClass = true;
    else if (chars[i] === ']') inClass = false;
    else if (chars[i] === '/' && !inClass) return i;
  }
  return -1;
}

function topLevelIndices(expr: string, wanted: Set<string>): number[] {
  const hits: number[] = [];
  const stack: string[] = [];
  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    const top = stack[stack.length - 1];
    if (top === "'" || top === '"' || top === '`') {
      if (ch === '\\') i += 1;
      else if (top === '`' && ch === '$' && expr[i + 1] === '{') { stack.push('${'); i += 1; }
      else if (ch === top) stack.pop();
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`' || ch === '(' || ch === '[' || ch === '{') { stack.push(ch); continue; }
    if (ch === ')' || ch === ']' || ch === '}') { stack.pop(); continue; }
    if (stack.length === 0 && wanted.has(ch)) hits.push(i);
  }
  return hits;
}

function splitTop(expr: string, ch: string): string[] {
  const idx = topLevelIndices(expr, new Set([ch]));
  const parts: string[] = [];
  let last = 0;
  for (const i of idx) { parts.push(expr.slice(last, i)); last = i + 1; }
  parts.push(expr.slice(last));
  return parts.map((part) => part.trim());
}

// The body `{` after a param list's `)`. Braces of a return annotation sit
// inside `<...>` or follow `:`, `|`, `&`, `,` and are skipped as types.
function bodyBrace(text: string, from: number): number {
  let angle = 0;
  for (let i = from; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '=' && text[i + 1] === '>') { i += 1; continue; }
    if (ch === '<') { angle += 1; continue; }
    if (ch === '>') { angle -= 1; continue; }
    if (ch === '(' || ch === '[' || (ch === '{' && (angle > 0 || /[:|&,]$/.test(text.slice(from, i).trimEnd())))) {
      const group = parenGroup(text, i);
      if (group === null) return -1;
      i = ch === '(' ? group.end - 1 : group.end;
      continue;
    }
    if (ch === '{') return i;
    if (ch === ';' || ch === '=') return -1;
  }
  return -1;
}

// One stack for brackets, quotes and template `${` frames: a closer inside a
// string never counts, and `}` closes the innermost open frame.
function parenGroup(text: string, openParen: number): { inner: string; end: number } | null {
  const stack: string[] = [];
  for (let i = openParen; i < text.length; i += 1) {
    const ch = text[i];
    const top = stack[stack.length - 1];
    if (top === "'" || top === '"' || top === '`') {
      if (ch === '\\') i += 1;
      else if (top === '`' && ch === '$' && text[i + 1] === '{') { stack.push('${'); i += 1; }
      else if (ch === top) stack.pop();
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`' || ch === '(' || ch === '[' || ch === '{') { stack.push(ch); continue; }
    if (ch === ')' || ch === ']' || ch === '}') {
      if (stack.length === 0) return null;
      stack.pop();
      if (stack.length === 0) return { inner: text.slice(openParen + 1, i), end: ch === ')' ? i + 1 : i };
    }
  }
  return null;
}

export function computeReadSets(scripts: Record<string, string>, repoRoot: string): Map<string, ReadSet> {
  const ctx = new Resolver(repoRoot);
  const leaves = leafScriptNames(scripts);
  const sets = new Map<string, ReadSet>();
  const visiting = new Set<string>();
  const memo = new Map<string, ReadSet>();

  const setFor = (name: string): ReadSet => {
    const cached = memo.get(name);
    if (cached !== undefined) return cached;
    const empty: ReadSet = { files: [], dirs: [], repoAll: false };
    if (visiting.has(name)) return empty;
    visiting.add(name);
    const merged = ctx.setForCommand(scripts[name] ?? '');
    for (const target of bunRunTargets(scripts[name] ?? '', scripts)) {
      const inner = setFor(target);
      for (const f of inner.files) merged.files.add(f);
      for (const d of inner.dirs) merged.dirs.add(d);
      merged.repoAll = merged.repoAll || inner.repoAll;
    }
    visiting.delete(name);
    const set: ReadSet = {
      files: [...merged.files].sort(),
      dirs: pruneDirs([...merged.dirs]).sort(),
      repoAll: merged.repoAll
    };
    memo.set(name, set);
    return set;
  };

  for (const leaf of leaves) sets.set(leaf, setFor(leaf));
  return sets;
}

function bunRunTargets(command: string, scripts: Record<string, string>): string[] {
  const targets: string[] = [];
  for (const match of command.matchAll(/\bbun\s+run\b([^&|;]*)/g)) {
    for (const token of match[1].split(/\s+/)) {
      if (token !== '' && !token.startsWith('--') && scripts[token] !== undefined) targets.push(token);
    }
  }
  return targets;
}

function pruneDirs(dirs: string[]): string[] {
  return dirs.filter((dir) => !dirs.some((other) => other !== dir && dir.startsWith(other)));
}

const SEED_TOKEN_RE = /['"]([^'"]+)['"]|([^\s'"&|;()]+)/g;
const SEG = '\u0001';

class Resolver {
  readonly repoRoot: string;
  private scans = new Map<string, FileScan | null>();

  constructor(repoRoot: string) {
    this.repoRoot = repoRoot;
  }

  setForCommand(command: string): { files: Set<string>; dirs: Set<string>; repoAll: boolean } {
    const out = { files: new Set<string>(), dirs: new Set<string>(), repoAll: false };
    const queue: { abs: string; dir: string }[] = [];
    const seen = new Set<string>();
    const enqueueAbs = (abs: string): void => {
      const key = path.resolve(abs);
      if (seen.has(key)) return;
      seen.add(key);
      queue.push({ abs: key, dir: normalizeRel(path.relative(this.repoRoot, path.dirname(key))) });
    };
    const enqueueDir = (rel: string): void => {
      const pending = [path.join(this.repoRoot, rel)];
      while (pending.length > 0) {
        const dir = pending.pop() as string;
        let entries: fs.Dirent[];
        try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
        for (const entry of entries) {
          const child = path.join(dir, entry.name);
          if (entry.isDirectory()) pending.push(child);
          else if (entry.isFile() && isSource(entry.name)) enqueueAbs(child);
        }
      }
    };

    for (const segment of command.split(/&&|;/)) {
      for (const match of segment.matchAll(SEED_TOKEN_RE)) {
        const raw = match[1] ?? match[2] ?? '';
        const eq = raw.indexOf('=');
        const candidate = eq >= 0 && !raw.startsWith('.') && !raw.startsWith('/') ? raw.slice(eq + 1) : raw;
        if (!this.looksRepoPath(candidate)) continue;
        const rel = normalizeRel(candidate);
        if (rel === '' || rel.startsWith('..') || rel.startsWith('/')) continue;
        const abs = path.join(this.repoRoot, rel);
        if (fs.existsSync(abs)) {
          if (fs.statSync(abs).isDirectory()) {
            out.dirs.add(`${rel}/`);
            enqueueDir(rel);
          } else {
            out.files.add(rel);
            if (isSource(rel)) enqueueAbs(abs);
          }
        } else {
          const dir = this.existingDirPrefix(rel);
          if (dir !== '') out.dirs.add(`${dir}/`);
          else out.repoAll = true;
        }
      }
    }

    const pendingParams: DeferredRead[] = [];
    const leafScans = new Set<FileScan>();
    while (queue.length > 0) {
      const item = queue.pop() as { abs: string; dir: string };
      const rel = normalizeRel(path.relative(this.repoRoot, item.abs));
      if (rel === '' || rel.startsWith('..')) continue;
      const scan = this.scanFile(item.abs, item.dir);
      if (scan === null) continue;
      leafScans.add(scan);
      for (const imp of scan.imports) {
        out.files.add(imp);
        if (isSource(imp)) enqueueAbs(path.join(this.repoRoot, imp));
      }
      for (const f of scan.resolvedFiles) { if (!f.startsWith('..')) out.files.add(f); }
      for (const res of scan.reads) this.record(res, scan, out);
      for (const deferred of scan.deferredReads) pendingParams.push(deferred);
    }
    const domains = pendingParams.length === 0 ? null : this.paramDomains(leafScans);
    for (const deferred of pendingParams) this.bindDeferred(deferred, leafScans, domains, out);
    return out;
  }

  private record(res: Res, scan: FileScan, out: { files: Set<string>; dirs: Set<string>; repoAll: boolean }): void {
    if (res.t === 'path') {
      if (res.rel === '' || res.rel.startsWith('/')) { out.repoAll = true; return; }
      const abs = path.join(this.repoRoot, res.rel);
      if (fs.existsSync(abs)) {
        if (fs.statSync(abs).isDirectory()) { out.dirs.add(`${res.rel}/`); scan.claimedDirs.add(res.rel); }
        else out.files.add(res.rel);
      } else {
        this.record({ t: 'under', rel: res.rel }, scan, out);
      }
      return;
    }
    if (res.t === 'ppath') {
      if (res.rel === '' || res.rel.startsWith('/')) { out.repoAll = true; return; }
      if (fs.existsSync(path.join(this.repoRoot, res.rel))) {
        out.files.add(res.rel);
      } else {
        this.record({ t: 'under', rel: res.rel }, scan, out);
      }
      return;
    }
    if ((res.t === 'under' || res.t === 'punder') && res.rel === '') { out.repoAll = true; return; }
    if ((res.t === 'under' || res.t === 'punder') && res.rel !== '' && !res.rel.startsWith('/')) {
      const dir = this.existingDirPrefix(res.rel);
      if (dir !== '') { out.dirs.add(`${dir}/`); scan.claimedDirs.add(dir); return; }
    }
    if (res.t === 'root' || res.t === 'pbound') { out.repoAll = true; return; }
    if (res.t === 'unknown' || res.t === 'under' || res.t === 'punder') {
      // Fallback union (unchanged): dirs this file resolved through reads.
      const dirs = new Set<string>([...scan.claimedDirs].filter((d) => !d.startsWith('..')));
      for (const f of scan.resolvedFiles) {
        const parent = path.posix.dirname(f);
        if (parent !== '.' && parent !== '' && !parent.startsWith('..')) dirs.add(parent);
      }
      if (scan.dir !== '') dirs.add(scan.dir);
      if (dirs.size === 0) { out.repoAll = true; return; }
      for (const d of dirs) out.dirs.add(`${d}/`);
    }
  }

  private bindDeferred(
    deferred: DeferredRead,
    closureScans: Set<FileScan>,
    domains: Map<string, { values: Map<string, Res[]>; bad: Set<string>; sites: number }> | null,
    out: { files: Set<string>; dirs: Set<string>; repoAll: boolean }
  ): void {
    const ownerScan = [...closureScans].find((s) => s.deferredReads.includes(deferred));
    if (ownerScan === undefined || domains === null) return;
    const def = [...closureScans].map((s) => s.funcs.find((f) => f.name === deferred.func)).find((f) => f !== undefined);
    if (def === undefined) { this.record(UNKNOWN, ownerScan, out); return; }
    const domain = domains.get(deferred.func);
    if (domain === undefined || domain.sites === 0) { this.record(UNKNOWN, ownerScan, out); return; }
    const exprParams = [...this.paramRefs(deferred.expr, def, deferred.scope.env)];
    const binds = new Map<string, Res>();
    let bad = false;
    for (const param of exprParams) {
      const values = domain.values.get(param) ?? [];
      if (domain.bad.has(param) || values.length === 0) { bad = true; break; }
      binds.set(param, this.combineRes(values));
    }
    if (bad) { this.record(UNKNOWN, ownerScan, out); return; }
    // A read reaching one param whose call sites all pass exact paths resolves
    // once per path, so they stay exact instead of widening to their common dir.
    const exact = exprParams.length === 1 ? (domain.values.get(exprParams[0]) as Res[]) : [];
    const bindSets: Map<string, Res>[] = exact.length > 0 && exact.every((value) => value.t === 'path')
      ? exact.map((value) => new Map([[exprParams[0], value]]))
      : [binds];
    for (const bindSet of bindSets) {
      const res = this.resolveExpr(deferred.expr, deferred.scope.env, deferred.scope.envCache, ownerScan.dir, bindSet, new Set());
      this.record(this.pointTag(res, deferred.point), ownerScan, out);
    }
  }

  // Fixpoint over call sites: a function's path parameter domain is the union
  // of resolvable argument values at every in-closure call site, where call
  // sites inside other functions use that function's own param domains.
  private paramDomains(closureScans: Set<FileScan>): Map<string, { values: Map<string, Res[]>; bad: Set<string>; sites: number }> {
    const defs = new Map<string, FuncDef>();
    for (const scan of closureScans) {
      for (const def of scan.funcs) if (!defs.has(def.name)) defs.set(def.name, def);
    }
    const domains = new Map<string, { values: Map<string, Res[]>; bad: Set<string>; sites: number }>();
    for (const [name, def] of defs) {
      const values = new Map<string, Res[]>();
      for (const param of def.params) values.set(param, []);
      domains.set(name, { values, bad: new Set(), sites: 0 });
    }
    const bindsFor = (owner: string | null): Map<string, Res> => {
      const binds = new Map<string, Res>();
      if (owner === null) return binds;
      const domain = domains.get(owner);
      if (domain === undefined) return binds;
      for (const [param, vals] of domain.values) {
        if (vals.length > 0) binds.set(param, this.combineRes(vals));
      }
      return binds;
    };
    for (let round = 0; round < 8; round++) {
      let grew = false;
      for (const scan of closureScans) {
        for (const site of scan.calls) {
          const def = defs.get(site.name);
          const domain = domains.get(site.name);
          if (def === undefined || domain === undefined) continue;
          if (round === 0) domain.sites += 1;
          const binds = bindsFor(site.owner);
          for (let index = 0; index < def.params.length; index++) {
            const param = def.params[index];
            const arg = site.args[index];
            if (arg === undefined || arg.trim() === '') continue;
            const res = this.resolveExpr(arg, site.scope.env, site.scope.envCache, site.scan.dir, binds, new Set());
            if (res.t === 'unknown' || res.t === 'pbound') continue;
            const vals = domain.values.get(param) as Res[];
            if (!vals.some((v) => JSON.stringify(v) === JSON.stringify(res))) { vals.push(res); grew = true; }
          }
        }
      }
      if (!grew) break;
    }
    // Post-convergence pass: a param is bad only if some call site still
    // cannot resolve its argument once all domains are filled.
    for (const scan of closureScans) {
      for (const site of scan.calls) {
        const def = defs.get(site.name);
        const domain = domains.get(site.name);
        if (def === undefined || domain === undefined) continue;
        const binds = bindsFor(site.owner);
        for (let index = 0; index < def.params.length; index++) {
          const param = def.params[index];
          const arg = site.args[index];
          if (arg === undefined || arg.trim() === '') { domain.bad.add(param); continue; }
          const res = this.resolveExpr(arg, site.scope.env, site.scope.envCache, site.scan.dir, binds, new Set());
          if (res.t === 'unknown') domain.bad.add(param);
        }
      }
    }
    return domains;
  }

  private looksRepoPath(token: string): boolean {
    if (token === '' || token.includes('${') || token.includes('://')) return false;
    const value = token.replace(/^['"]|['"]$/g, '');
    if (value.startsWith('-') && !value.includes('=')) return false;
    return value.includes('/') || KNOWN_EXTENSIONS.some((ext) => value.endsWith(ext));
  }

  existingDirPrefix(rel: string): string {
    if (rel === '' || rel.startsWith('/') || rel.startsWith('..')) return '';
    let dir = rel;
    const abs = path.join(this.repoRoot, rel);
    if (rel !== '' && fs.existsSync(abs) && fs.statSync(abs).isFile()) dir = path.posix.dirname(rel);
    while (dir !== '' && dir !== '.') {
      const absDir = path.join(this.repoRoot, dir);
      if (fs.existsSync(absDir) && fs.statSync(absDir).isDirectory()) return dir;
      dir = path.posix.dirname(dir);
    }
    return '';
  }

  private scanFile(abs: string, dir: string): FileScan | null {
    const cached = this.scans.get(abs);
    if (cached !== undefined) return cached;
    let raw: string;
    try { raw = fs.readFileSync(abs, 'utf8'); } catch { this.scans.set(abs, null); return null; }
    const text = stripComments(raw);
    const scan: FileScan = {
      dir,
      env: new Map(),
      envCache: new Map(),
      resolvedFiles: new Set(),
      claimedDirs: new Set(),
      imports: [],
      reads: [],
      deferredReads: [],
      funcs: [],
      calls: [],
      decls: [],
      scopes: new Map()
    };
    this.scans.set(abs, scan);
    this.scanImports(text, dir, scan);
    this.scanConsts(text, scan);
    this.scanFuncs(text, scan);
    return scan;
  }

  private markResolved(res: Res, scan: FileScan): void {
    if (res.t === 'path' && res.rel !== '' && !res.rel.startsWith('/')) {
      const abs = path.join(this.repoRoot, res.rel);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) scan.resolvedFiles.add(res.rel);
    }
  }

  private resolveImport(spec: string, dir: string): string | null {
    if (!spec.startsWith('.')) return null;
    const base = normalizeRel(path.posix.join(dir, spec));
    const candidates = [base, ...SOURCE_EXTENSIONS.map((e) => base + e), ...SOURCE_EXTENSIONS.map((e) => `${base}/index${e}`)];
    for (const rel of candidates) {
      if (rel === '' || rel.startsWith('..')) continue;
      const abs = path.join(this.repoRoot, rel);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return rel;
    }
    const dir2 = this.existingDirPrefix(base);
    return dir2 === '' ? null : dir2;
  }

  private scanImports(text: string, dir: string, scan: FileScan): void {
    const specifiers: string[] = [];
    for (const re of [
      /\bimport\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]/g,
      /\bexport\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]/g,
      /\bimport\s*['"]([^'"]+)['"]/g,
      /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
      /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g
    ]) {
      for (const match of text.matchAll(re)) specifiers.push(match[1]);
    }
    for (const spec of specifiers) {
      const rel = this.resolveImport(spec, dir);
      if (rel === null) continue;
      const abs = path.join(this.repoRoot, rel);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) scan.imports.push(rel);
    }
    for (const match of text.matchAll(/(['"])((?:(?!\1)[^'"\n])*)\1/g)) {
      const s = match[2];
      if (s === '' || s.startsWith('.') || !this.looksRepoPath(s)) continue;
      const rel = normalizeRel(s);
      if (rel === '' || rel.startsWith('..')) continue;
      const abs = path.join(this.repoRoot, rel);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) scan.resolvedFiles.add(rel);
    }
  }

  private scanConsts(text: string, scan: FileScan): void {
    const re = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;\n]+?)?=\s*([^;]+);/g;
    for (const match of text.matchAll(re)) {
      const expr = match[2].trim();
      if (expr.includes('=>')) continue;
      scan.decls.push({ name: match[1], expr, at: match.index ?? 0 });
      scan.env.set(match[1], expr);
      const res = this.resolveExpr(expr, scan.env, scan.envCache, scan.dir, new Map(), new Set());
      scan.envCache.set(match[1], res);
      this.markResolved(res, scan);
    }
  }

  private scanFuncs(text: string, scan: FileScan): void {
    const pushFunc = (name: string, paramsSrc: string, paramsEnd: number): void => {
      const bodyOpenBrace = bodyBrace(text, paramsEnd);
      if (bodyOpenBrace < 0) return;
      const group = parenGroup(text, bodyOpenBrace);
      const params = paramsSrc.split(',').map((p) => p.replace(/[=:].*$/s, '').replace(/^\.{3}/, '').trim()).filter((p) => /^[A-Za-z_$][\w$]*$/.test(p));
      scan.funcs.push({ name, params, bodyStart: bodyOpenBrace + 1, bodyEnd: group === null ? text.length : group.end });
    };
    for (const match of text.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(((?:[^()]|\([^()]*\))*)\)(?=\s*[^{;]*\{)/g)) {
      pushFunc(match[1], match[2], (match.index ?? 0) + match[0].length);
    }
    for (const match of text.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;\n]+?)?=\s*(?:async\s*)?(?:\(((?:[^()]|\([^()]*\))*)\)(?:\s*:[^=]*?)?|([A-Za-z_$][\w$]*))\s*=>\s*(\{)?/g)) {
      if (match[4] === '{') {
        pushFunc(match[1], match[2] ?? match[3] ?? '', (match.index ?? 0) + match[0].length - 1);
      } else {
        const params = (match[2] ?? match[3] ?? '').split(',').map((p) => p.replace(/[=:].*$/s, '').replace(/^\.{3}/, '').trim()).filter((p) => /^[A-Za-z_$][\w$]*$/.test(p));
        const start = (match.index ?? 0) + match[0].length;
        const rest = text.slice(start);
        const stop = rest.search(/;|,(?!\s*[\w$]+\s*=>)/);
        scan.funcs.push({ name: match[1], params, bodyStart: start, bodyEnd: stop < 0 ? start + rest.length : start + stop });
      }
    }
    for (const match of text.matchAll(/(?<![\w$.])(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(((?:[^()]|\([^()]*\))*)\)(?=\s*[^{;=]*\{)/g)) {
      const name = match[1];
      if (SKIP_CALL_NAMES.has(name)) continue;
      const before = text.slice(Math.max(0, (match.index ?? 0) - 12), match.index ?? 0);
      if (/\bfunction\s*$/.test(before)) continue;
      pushFunc(name, match[2], (match.index ?? 0) + match[0].length);
    }

    const readRe = /\b(Bun\.spawnSync|Bun\.spawn|Bun\.file|Bun\.resolveSync|spawnSync|execFileSync|execFile|execSync|spawn|exec|readFileSync|readdirSync|existsSync|statSync|lstatSync|readlinkSync|realpathSync|accessSync|opendirSync|copyFileSync|cpSync|readFile|readdir|stat|lstat|access|readlink|realpath|opendir|watch|createReadStream|Glob|scan)\s*\(/g;
    const spawnNames = new Set(['Bun.spawnSync', 'Bun.spawn', 'spawnSync', 'spawn', 'execFileSync', 'execFile', 'execSync', 'exec']);
    for (const match of text.matchAll(readRe)) {
      const name = match[1];
      const open = (match.index ?? 0) + match[0].lastIndexOf('(');
      const group = parenGroup(text, open);
      if (group === null) continue;
      const args = splitTop(group.inner, ',');
      if (spawnNames.has(name)) {
        if (name === 'exec' || name === 'execSync') this.scanShellArgs(args[0] ?? '', scan);
        else this.scanSpawnArgs(args, scan, this.scopeAt(scan, match.index ?? 0));
        continue;
      }
      const first = args[0];
      if (first === undefined) continue;
      // Innermost enclosing function whose params the argument reaches.
      const at = match.index ?? 0;
      const scope = this.scopeAt(scan, at);
      const owner = scan.funcs
        .filter((f) => at > f.bodyStart && at < f.bodyEnd)
        .sort((a, b) => b.bodyStart - a.bodyStart)
        .find((f) => this.paramRefs(first, f, scope.env).size > 0);
      this.readArg(first, scan, scope, owner ?? null, POINT_READ_NAMES.has(name));
    }
    for (const match of text.matchAll(/(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*\(/g)) {
      const name = match[1];
      if (SKIP_CALL_NAMES.has(name) || name === 'require' || name === 'import') continue;
      const open = (match.index ?? 0) + match[0].lastIndexOf('(');
      const group = parenGroup(text, open);
      if (group === null) continue;
      if (scan.funcs.some((func) => func.name === name && func.bodyStart > group.end
        && /^[^{;=]*\{$/.test(text.slice(group.end, func.bodyStart)))) continue;
      const owner = scan.funcs.find((f) => (match.index ?? 0) > f.bodyStart && (match.index ?? 0) < f.bodyEnd);
      scan.calls.push({ name, args: splitTop(group.inner, ','), scan, scope: this.scopeAt(scan, match.index ?? 0), owner: owner?.name ?? null });
    }
  }

  // Owner params an expression reaches, counting identifiers bound to const
  // chains that mention a param (let cur = start; path.join(cur, ...) still
  // defers). Cycles and depth are bounded.
  private paramRefs(expr: string, owner: FuncDef, env: Map<string, string>): Set<string> {
    const found = new Set<string>();
    const queue = [expr];
    const seen = new Set<string>();
    for (let depth = 0; depth < 6 && queue.length > 0; depth++) {
      const current = queue.shift() as string;
      for (const ident of current.matchAll(/\b[A-Za-z_$][\w$]*\b/g)) {
        const name = ident[0];
        if (seen.has(name)) continue;
        seen.add(name);
        if (owner.params.includes(name)) { found.add(name); continue; }
        const bound = env.get(name);
        if (bound !== undefined) queue.push(bound);
      }
    }
    return found;
  }

  private scopeAt(scan: FileScan, at: number): Scope {
    const enclosing = scan.funcs.filter((f) => at > f.bodyStart && at < f.bodyEnd).sort((a, b) => a.bodyStart - b.bodyStart);
    const inner = enclosing[enclosing.length - 1];
    if (inner === undefined) return { env: scan.env, envCache: scan.envCache };
    const cached = scan.scopes.get(inner);
    if (cached !== undefined) return cached;
    const env = new Map(scan.env);
    for (const f of enclosing) {
      for (const decl of scan.decls) if (decl.at > f.bodyStart && decl.at < f.bodyEnd) env.set(decl.name, decl.expr);
    }
    const scope: Scope = { env, envCache: new Map() };
    scan.scopes.set(inner, scope);
    return scope;
  }

  private readArg(argExpr: string, scan: FileScan, scope: Scope, owner: FuncDef | null, point: boolean): void {
    const expr = argExpr.trim();
    const params = owner === null ? new Set<string>() : this.paramRefs(expr, owner, scope.env);
    if (owner !== null && params.size > 0) {
      const res = this.resolveExpr(expr, scope.env, scope.envCache, scan.dir, new Map(), new Set());
      if (res.t === 'unknown' || res.t === 'pbound' || res.t === 'root' || res.t === 'under' || res.t === 'punder') {
        scan.deferredReads.push({ func: owner.name, expr, point, scope });
        return;
      }
      scan.reads.push(this.pointTag(res, point));
      return;
    }
    const res = this.resolveExpr(expr, scope.env, scope.envCache, scan.dir, new Map(), new Set());
    scan.reads.push(this.pointTag(res, point));
  }

  private pointTag(res: Res, point: boolean): Res {
    if (!point) return res;
    if (res.t === 'path') return { t: 'ppath', rel: res.rel };
    if (res.t === 'under') return { t: 'punder', rel: res.rel };
    return res;
  }

  private scanSpawnArgs(args: string[], scan: FileScan, scope: Scope): void {
    const exprs: string[] = [];
    if (args[0] !== undefined) exprs.push(args[0]);
    const list = args[1]?.trim();
    if (list?.startsWith('[')) {
      const inner = list.slice(1, list.lastIndexOf(']'));
      for (const item of splitTop(inner, ',')) exprs.push(item);
    }
    for (const expr of exprs) {
      if (expr.trim() === '') continue;
      const res = this.resolveExpr(expr, scope.env, scope.envCache, scan.dir, new Map(), new Set());
      if (res.t === 'path' || res.t === 'under' || res.t === 'root' || res.t === 'pbound') scan.reads.push(res);
    }
  }

  private scanShellArgs(argExpr: string, scan: FileScan): void {
    const m = /^(['"])((?:(?!\1).)*)\1$/s.exec(argExpr.trim());
    if (m === null) return;
    for (const token of m[2].split(/\s+/)) {
      const res = this.literalRes(token, scan.dir);
      if (res.t === 'path' || res.t === 'under' || res.t === 'root') scan.reads.push(res);
    }
  }

  resolveExpr(
    expr: string,
    env: Map<string, string>,
    envCache: Map<string, Res>,
    dir: string,
    binds: Map<string, Res>,
    resolving: Set<string>
  ): Res {
    const e = expr.trim();
    if (e === '') return UNKNOWN;
    if (e.startsWith('(') && e.endsWith(')')) {
      const group = parenGroup(e, 0);
      if (group !== null && group.end === e.length) return this.resolveExpr(group.inner, env, envCache, dir, binds, resolving);
    }
    const qMarks = topLevelIndices(e, new Set(['?']));
    if (qMarks.length === 1) {
      const arms = splitTop(e.slice(qMarks[0] + 1), ':');
      if (arms.length === 2) {
        return this.combineRes([
          this.resolveExpr(arms[0], env, envCache, dir, binds, resolving),
          this.resolveExpr(arms[1], env, envCache, dir, binds, resolving)
        ]);
      }
    }
    const orParts = this.splitOnToken(e, '||');
    if (orParts.length > 1) return this.combineRes(orParts.map((p) => this.resolveExpr(p, env, envCache, dir, binds, resolving)));
    const andParts = this.splitOnToken(e, '&&');
    if (andParts.length > 1) return this.resolveExpr(andParts[andParts.length - 1], env, envCache, dir, binds, resolving);
    const plus = splitTop(e, '+');
    if (plus.length > 1) return this.concatRes(plus.map((p) => this.segmentRes(p, env, envCache, dir, binds, resolving)));

    const lit = /^(['"])((?:(?!\1).)*)\1$/s.exec(e);
    if (lit !== null) return this.literalRes(lit[2], dir);
    if (e.startsWith('`') && e.endsWith('`')) return this.templateRes(e.slice(1, -1), env, envCache, dir, binds, resolving);

    const openIdx = e.indexOf('(');
    const head = openIdx < 0 ? '' : e.slice(0, openIdx).trim();
    if (/^(?:path\.(?:posix\.)?)?(join|resolve)$/.test(head) && e.endsWith(')')) {
      const group = parenGroup(e, openIdx);
      if (group !== null && group.end === e.length) {
        return this.concatRes(splitTop(group.inner, ',').filter((p) => p !== '').map((p) => this.segmentRes(p, env, envCache, dir, binds, resolving)));
      }
    }
    if (/^(?:path\.(?:posix\.)?)?(dirname|basename)$/.test(head) && e.endsWith(')')) {
      const group = parenGroup(e, openIdx);
      const inner = group === null ? UNKNOWN : this.resolveExpr(group.inner, env, envCache, dir, binds, resolving);
      if (/basename$/.test(head)) return { t: 'notpath' };
      if (inner.t === 'path' || inner.t === 'under') {
        const parent = path.posix.dirname(inner.rel);
        return { t: inner.t, rel: parent === '.' ? '' : parent };
      }
      return inner.t === 'pbound' ? PBOUND : UNKNOWN;
    }
    if (/^(?:path\.(?:posix\.)?)?relative\s*\(/.test(e)) return UNKNOWN;
    if (openIdx > 0 && e.endsWith(')')) {
      const base = Object.hasOwn(JOIN_BASE_FUNCS, head) ? JOIN_BASE_FUNCS[head] : undefined;
      if (base !== undefined) {
        const group = parenGroup(e, openIdx);
        if (group !== null && group.end === e.length) {
          const segs = splitTop(group.inner, ',').map((p) => this.segmentRes(p, env, envCache, dir, binds, resolving));
          return this.concatRes([{ t: 'under', rel: base }, ...segs]);
        }
      }
      if (ROOT_FUNC_NAMES.has(head)) {
        const group = parenGroup(e, openIdx);
        if (group !== null && group.inner.trim() === '') return { t: 'root' };
      }
      if (Object.hasOwn(DIR_FUNC_PATHS, head)) {
        const group = parenGroup(e, openIdx);
        if (group !== null && group.inner.trim() === '') return { t: 'path', rel: DIR_FUNC_PATHS[head] };
      }
    }
    if (e === '__dirname' || e === 'import.meta.dir' || e === 'import.meta.dirname') return { t: 'path', rel: dir };
    if (/^process\.cwd\s*\(\s*\)$/.test(e)) return { t: 'root' };
    if (/^(?:os\.)?(?:tmpdir|homedir)\s*\(|mkdtempSync|mkdtemp\s*\(/.test(e)) return { t: 'external' };
    if (/^process\.(?:env|argv|execPath)\b/.test(e)) return { t: 'external' };
    if (/^process\./.test(e)) return { t: 'notpath' };
    if (/^defaultRoot\s*\(\s*\)$/.test(e)) return { t: 'root' };
    if (/^[A-Za-z_$][\w$]*$/.test(e)) {
      const bound = binds.get(e);
      if (bound !== undefined) return bound;
      const declared = env.get(e);
      if (declared !== undefined) {
        if (binds.size === 0 && envCache.has(e)) return envCache.get(e) as Res;
        if (resolving.has(e)) return UNKNOWN;
        resolving.add(e);
        const res = this.resolveExpr(declared, env, envCache, dir, binds, resolving);
        resolving.delete(e);
        if (binds.size === 0) envCache.set(e, res);
        return res;
      }
      if (ROOT_NAMES.has(e)) return { t: 'root' };
      return UNKNOWN;
    }
    if (/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+$/.test(e)) {
      const parts = e.split('.');
      if (ROOT_NAMES.has(parts[parts.length - 1])) return { t: 'root' };
      const baseRes = this.resolveExpr(parts[0], env, envCache, dir, binds, resolving);
      if (baseRes.t === 'external' || baseRes.t === 'notpath' || baseRes.t === 'pbound') return baseRes;
      return UNKNOWN;
    }
    const indexed = /^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\[/.exec(e);
    if (indexed !== null) {
      const baseRes = this.resolveExpr(indexed[1], env, envCache, dir, binds, resolving);
      if (baseRes.t === 'external' || baseRes.t === 'notpath' || baseRes.t === 'pbound') return baseRes;
      return UNKNOWN;
    }
    if (/^~\//.test(e) || e.startsWith('/')) return { t: 'external' };
    return UNKNOWN;
  }

  private splitOnToken(expr: string, token: string): string[] {
    const parts: string[] = [];
    let i = 0;
    let last = 0;
    let quote = '';
    let depth = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (quote !== '') {
        if (ch === '\\') { i += 2; continue; }
        if (ch === quote) quote = '';
        i += 1;
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') { quote = ch; i += 1; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth += 1;
      if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
      if (depth === 0 && expr.startsWith(token, i)) {
        parts.push(expr.slice(last, i));
        i += token.length;
        last = i;
        continue;
      }
      i += 1;
    }
    parts.push(expr.slice(last));
    return parts.map((p) => p.trim());
  }

  private segmentRes(expr: string, env: Map<string, string>, envCache: Map<string, Res>, dir: string, binds: Map<string, Res>, resolving: Set<string>): Res {
    const e = expr.trim();
    const lit = /^(['"])((?:(?!\1).)*)\1$/s.exec(e);
    if (lit !== null) return { t: 'path', rel: SEG + lit[2] };
    if (e.startsWith('`') && e.endsWith('`')) return this.templateRes(e.slice(1, -1), env, envCache, dir, binds, resolving);
    return this.resolveExpr(e, env, envCache, dir, binds, resolving);
  }

  private templateRes(inner: string, env: Map<string, string>, envCache: Map<string, Res>, dir: string, binds: Map<string, Res>, resolving: Set<string>): Res {
    const parts: string[] = [];
    const exprs: string[] = [];
    let buf = '';
    let i = 0;
    while (i < inner.length) {
      if (inner[i] === '$' && inner[i + 1] === '{') {
        parts.push(buf);
        buf = '';
        let depth = 1;
        let j = i + 2;
        const start = j;
        while (j < inner.length && depth > 0) {
          if (inner[j] === '{') depth += 1;
          if (inner[j] === '}') depth -= 1;
          j += 1;
        }
        exprs.push(inner.slice(start, j - 1));
        i = j;
        continue;
      }
      if (inner[i] === '\\') { buf += inner[i + 1] ?? ''; i += 2; continue; }
      buf += inner[i];
      i += 1;
    }
    parts.push(buf);
    const segs: Res[] = [{ t: 'path', rel: SEG + parts[0] }];
    for (let k = 0; k < exprs.length; k++) {
      segs.push(this.resolveExpr(exprs[k], env, envCache, dir, binds, resolving));
      segs.push({ t: 'path', rel: SEG + parts[k + 1] });
    }
    return this.concatRes(segs);
  }

  private concatRes(segs: Res[]): Res {
    let acc = '';
    let uncertain = false;
    let sawConcrete = false;
    let sawBound = false;
    for (const seg of segs) {
      if (seg.t === 'notpath') continue;
      if (seg.t === 'external') return { t: 'external' };
      if (seg.t === 'pbound') { sawBound = true; uncertain = true; continue; }
      if (seg.t === 'root') { sawBound = true; continue; }
      if (seg.t === 'path' || seg.t === 'under') {
        const raw = seg.rel.startsWith(SEG);
        const rel = raw ? seg.rel.slice(SEG.length) : seg.rel;
        if (rel === '') continue;
        if (!raw || acc !== '') sawConcrete = true;
        acc = acc === '' ? rel : path.posix.join(acc, rel);
        if (seg.t === 'under') uncertain = true;
        continue;
      }
      uncertain = true;
    }
    if (acc === '' && sawBound && !sawConcrete) return PBOUND;
    acc = path.posix.normalize(acc === '' ? '.' : acc);
    if (acc === '.' || acc === '/') acc = '';
    if (acc === '..' || acc.startsWith('../')) return { t: 'external' };
    if (uncertain) {
      if (acc === '') return sawBound ? PBOUND : UNKNOWN;
      return { t: 'under', rel: this.existingDirPrefix(acc) };
    }
    if (acc === '') return sawBound ? { t: 'root' } : UNKNOWN;
    return { t: 'path', rel: acc };
  }

  private combineRes(arms: Res[]): Res {
    const rels = arms.filter((a): a is { t: 'path' | 'under'; rel: string } => a.t === 'path' || a.t === 'under').map((a) => a.rel);
    const unknownish = arms.some((a) => a.t === 'unknown' || a.t === 'pbound');
    if (arms.some((a) => a.t === 'root')) return { t: 'root' };
    if (rels.length === 0) {
      if (arms.some((a) => a.t === 'pbound')) return PBOUND;
      if (arms.length > 0 && arms.every((a) => a.t === 'external')) return { t: 'external' };
      if (arms.length > 0 && arms.every((a) => a.t === 'notpath')) return { t: 'notpath' };
      return UNKNOWN;
    }
    const dirs = rels.map((rel) => {
      if (rel === '') return '';
      const abs = path.join(this.repoRoot, rel);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return path.posix.dirname(rel);
      return rel;
    });
    let common = dirs[0];
    for (const d of dirs.slice(1)) {
      while (common !== '' && !(d === common || d.startsWith(`${common}/`))) {
        const parent = path.posix.dirname(common);
        if (parent === common || parent === '.') { common = ''; break; }
        common = parent;
      }
      if (common === '' && d !== '') break;
    }
    if (rels.length === 1 && !unknownish) {
      const single = arms.find((a) => a.t === 'path' || a.t === 'under');
      if (single !== undefined) return single;
    }
    if (common === '') return unknownish ? UNKNOWN : UNKNOWN;
    return { t: 'under', rel: this.existingDirPrefix(common) };
  }

  private literalRes(s: string, dir: string): Res {
    if (s === '') return { t: 'notpath' };
    if (s.includes('://') || s.includes('${') || s.includes('$(')) return { t: 'notpath' };
    if (s.startsWith('/') || /^~\//.test(s) || /^[A-Za-z]:/.test(s)) return { t: 'external' };
    const bases = s.startsWith('.') ? [dir, ''] : ['', dir];
    for (const base of bases) {
      const rel = normalizeRel(path.posix.join(base, s));
      if (rel === '' || rel.startsWith('..')) continue;
      const abs = path.join(this.repoRoot, rel);
      if (fs.existsSync(abs)) return { t: 'path', rel };
    }
    return { t: 'notpath' };
  }
}

export function loadPathMap(filePath: string): PathMap {
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  const skip = parsed.skip ?? [];
  const map = parsed.map ?? {};
  assert(Array.isArray(skip) && skip.every((s) => typeof s === 'string'), 'test-changed-paths: skip must be a string array');
  assert(typeof map === 'object' && map !== null && !Array.isArray(map), 'test-changed-paths: map must be an object');
  const out: PathMap = { skip: (skip as string[]).map(normalizeRepoPath), map: {} };
  for (const [key, value] of Object.entries(map as Record<string, unknown>)) {
    assert(Array.isArray(value) && value.every((v) => typeof v === 'string'), `test-changed-paths: map entry ${key} must be a string array`);
    out.map[normalizeRepoPath(key)] = value as string[];
  }
  return out;
}

// A leaf covers a map key when one of its read roots is the key itself or a
// dir key sits inside a claimed subtree. A leaf claiming a deeper subtree
// does not cover the shallower key: changes there do not reach it.
function coveredBy(rs: ReadSet, key: string): boolean {
  if (rs.repoAll) return true;
  const roots = [...rs.files, ...rs.dirs];
  return roots.some((root) => root === key
    || (root.endsWith('/') && key.startsWith(root)));
}

export function expectedPathMap(
  scripts: Record<string, string>,
  readSets: Map<string, ReadSet>,
  ownership: OwnershipMap
): Record<string, string[]> {
  const nonAlways = leafScriptNames(scripts).filter((name) => ownership[name] !== 'always');
  const keys = new Set<string>();
  for (const name of nonAlways) {
    const rs = readSets.get(name);
    if (rs === undefined) continue;
    for (const root of [...rs.files, ...rs.dirs]) keys.add(root);
  }
  const out: Record<string, string[]> = {};
  for (const key of [...keys].sort()) {
    out[key] = nonAlways.filter((name) => {
      const rs = readSets.get(name);
      return rs !== undefined && !rs.repoAll && coveredBy(rs, key);
    }).sort();
  }
  return out;
}

export function checkPathsFile(
  scripts: Record<string, string>,
  ownership: OwnershipMap,
  pathMap: PathMap,
  readSets: Map<string, ReadSet>,
  repoRoot: string
): string[] {
  const violations: string[] = [];
  const nonAlways = leafScriptNames(scripts).filter((name) => ownership[name] !== 'always');
  for (const name of nonAlways.slice().sort()) {
    const rs = readSets.get(name);
    if (rs?.repoAll === true) {
      violations.push(`${name}: resolves repoAll; mark it "always" in test-changed-ownership.json`);
    }
  }
  const expected = expectedPathMap(scripts, readSets, ownership);
  const covering = (key: string): string[] => nonAlways.filter((name) => {
    const rs = readSets.get(name);
    return rs !== undefined && !rs.repoAll && coveredBy(rs, key);
  }).sort();
  const allKeys = new Set<string>([...Object.keys(pathMap.map), ...Object.keys(expected)]);
  for (const key of [...allKeys].sort()) {
    const diskKey = key.replace(/\/$/, '');
    if (!fs.existsSync(path.join(repoRoot, diskKey))) {
      violations.push(`map key does not exist on disk: ${key}`);
    }
    const listed = [...(pathMap.map[key] ?? [])].sort();
    const computed = expected[key] ?? covering(key);
    if (JSON.stringify(listed) !== JSON.stringify(computed)) {
      violations.push(`map entry ${key}: listed [${listed.join(', ')}] but covering leaves are [${computed.join(', ')}]`);
    }
  }
  for (const skip of [...pathMap.skip].sort()) {
    for (const name of nonAlways) {
      const rs = readSets.get(name);
      if (rs !== undefined && (coveredBy(rs, skip)
        || [...rs.files, ...rs.dirs].some((root) => root.startsWith(`${skip.replace(/\/$/, '')}/`)))) {
        violations.push(`skip entry covered by leaf ${name}: ${skip}`);
      }
    }
  }
  return violations.sort();
}

function parseArgs(argv: string[]): { repo: string; ownership: string; paths: string; write: boolean } {
  let repo = defaultRoot();
  let ownership = path.join(__dirname, 'test-changed-ownership.json');
  let paths = path.join(__dirname, 'test-changed-paths.json');
  let write = false;
  for (let index = 0; index < argv.length; index++) {
    if (argv[index] === '--repo' && argv[index + 1] !== undefined) {
      repo = path.resolve(argv[++index]);
    } else if (argv[index] === '--ownership' && argv[index + 1] !== undefined) {
      ownership = path.resolve(argv[++index]);
    } else if (argv[index] === '--paths' && argv[index + 1] !== undefined) {
      paths = path.resolve(argv[++index]);
    } else if (argv[index] === '--write') {
      write = true;
    } else {
      throw new Error(`unknown argument: ${argv[index]}`);
    }
  }
  return { repo, ownership, paths, write };
}

function runCli(argv: string[]): number {
  let options: { repo: string; ownership: string; paths: string; write: boolean };
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`test:changed-reads: ${(error as Error).message}`);
    return 1;
  }
  const scripts = (JSON.parse(fs.readFileSync(path.join(options.repo, 'package.json'), 'utf8')) as { scripts: Record<string, string> }).scripts;
  const ownership = loadOwnership(options.ownership);
  const readSets = computeReadSets(scripts, options.repo);

  if (options.write) {
    const existing: PathMap = fs.existsSync(options.paths) ? loadPathMap(options.paths) : { skip: [], map: {} };
    const next: PathMap = { skip: existing.skip, map: expectedPathMap(scripts, readSets, ownership) };
    fs.writeFileSync(options.paths, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
    console.log(`test:changed-reads: wrote ${Object.keys(next.map).length} map entries to ${options.paths}`);
    return 0;
  }

  const pathMap = loadPathMap(options.paths);
  const violations = checkPathsFile(scripts, ownership, pathMap, readSets, options.repo);
  for (const line of violations) console.error(`test:changed-reads: ${line}`);
  if (violations.length === 0) console.log('test:changed-reads: ok');
  return violations.length === 0 ? 0 : 1;
}

if (require.main === module) {
  process.exit(runCli(process.argv.slice(2)));
}
