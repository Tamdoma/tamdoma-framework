#!/usr/bin/env bun

// verify-scope-gate.ts — the log-only scope gate. After cheap it computes
// which area lanes of framework:verify:core the diff from AKROGON_BASE
// reaches, following TS imports, spawned-script paths and file-path reads,
// and prints the lanes it would skip; it skips nothing. After core it prints
// one record line per land so "50 lands with no wrong skip" can be read from
// the check-verify logs later.
//
// Semantics (leaf brief): a lane is would-skip when no changed path is in
// its set. Its set is: the test files under its lane roots, every tracked
// file under its area folder, the TS import closure of those seeds, and the
// files named by literal repo paths in spawned commands and file reads,
// followed the same way. A lane unit also holds the custom runner members of
// core whose entry files live in the lane's area folder, so a lane's
// measured failure covers what a future skip would silence. Deletes and
// renames are found by comparing both trees (the merge base and HEAD);
// anything the gate cannot resolve prints `run all` with reason `unresolved`.
// Every failure of the run is run-all: an empty, unset or failed diff,
// HEAD equal to the base, and any change under .claude/hooks/,
// .claude/skills/_shared/, .claude/workflow/, package.json or bun.lock.

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import ts from 'typescript';
import { laneRoots } from './verify-lanes';

// ---------------------------------------------------------------------------
// Public types

export interface GateLaneUnit {
  lane: string;
  areaFolder: string | null;
  roots: string[];
  ignorePatterns: string[];
  runners: string[];
}

export interface GateDecision {
  runAllReason: string | null;
  wouldSkip: string[];
  unplaced: string[];
  unresolved: string[];
  base: string | null;
  head: string | null;
  scanMs: number;
}

export interface GateAttribution {
  laneExits: Map<string, number>;
  unattributed: string[];
  attributable: boolean;
  wrongSkip: boolean;
}

// ---------------------------------------------------------------------------
// Small shell helpers

function git(root: string, args: string[]): { ok: boolean; stdout: string } {
  const out = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return { ok: !out.error && out.status === 0, stdout: out.stdout ?? '' };
}

function shquote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

// Base-tree contents, lazily read one file at a time. Only files missing at
// HEAD (deletions, renamed-away paths) take this path, so per-file `git
// show` invocations stay rare in practice.
class CatFile {
  constructor(private root: string, private ref: string) {}

  read(repoPath: string): string | null {
    const out = spawnSync('git', ['-C', this.root, 'show', `${this.ref}:${repoPath}`], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    return !out.error && out.status === 0 ? (out.stdout ?? '') : null;
  }

  close(): void {}
}

// ---------------------------------------------------------------------------
// Lane units

const TRAILING_TEST_SEGMENTS = /^(test|tests|kit|scripts)$/;

function stripTrailingTestSegments(parts: string[]): string[] {
  const out = [...parts];
  while (out.length > 0 && TRAILING_TEST_SEGMENTS.test(out[out.length - 1])) out.pop();
  return out;
}

function commonPrefixPath(paths: string[]): string | null {
  if (paths.length === 0) return null;
  const split = paths.map((entry) => entry.split('/'));
  const first = split[0];
  let depth = first.length;
  for (const rest of split.slice(1)) {
    depth = Math.min(depth, rest.length);
    while (depth > 0 && rest.slice(0, depth).join('/') !== first.slice(0, depth).join('/')) depth -= 1;
  }
  return depth === 0 ? null : first.slice(0, depth).join('/');
}

// The area folder of a repo path: the skill folder, the integrations root,
// or null outside any lane area (.claude/hooks, .claude/workflow, repo
// root): those run everything anyway.
function areaOfEntry(entry: string): string | null {
  const parts = entry.split('/');
  if (entry.startsWith('.claude/skills/') && parts.length >= 3) return parts.slice(0, 3).join('/');
  if (entry.startsWith('integrations/')) return 'integrations';
  if (entry.startsWith('packages/') && parts.length >= 2) return parts.slice(0, 2).join('/');
  return null;
}

// Lane units of core: one unit per area folder any member touches. A unit
// carries the lane-shaped member (a single bun test invocation over ./
// roots) whose roots strip to that folder, plus the custom runner members
// whose entry files live in the folder. Runner-only areas are units too: a
// future skip of the lane would silence them, so the wrong-skip measurement
// must cover them. Members whose entries sit outside every lane area
// (.claude/hooks, .claude/workflow) join no unit: those folders run
// everything anyway.
export function parseLaneUnits(scripts: Record<string, string>): GateLaneUnit[] {
  const coreBody = scripts['framework:verify:core'];
  if (typeof coreBody !== 'string') return [];
  const tokens = coreBody.split(/\s+/).filter((token) => token !== '' && token in scripts);
  const laneNames = tokens.filter((token) => laneRoots(scripts[token]) !== null);
  const laneNameSet = new Set(laneNames);
  const units: GateLaneUnit[] = [];
  const byArea = new Map<string, GateLaneUnit>();
  for (const lane of laneNames) {
    const shape = laneRoots(scripts[lane]);
    if (shape === null) continue;
    const folderCandidates: string[] = [];
    for (const root of shape.roots) {
      const parts = stripTrailingTestSegments(root.split('/').filter((part) => part !== ''));
      if (parts.length > 0) folderCandidates.push(parts.join('/'));
    }
    const areaFolder = commonPrefixPath(folderCandidates);
    const unit: GateLaneUnit = {
      lane,
      areaFolder,
      roots: shape.roots,
      ignorePatterns: shape.ignorePatterns,
      runners: [],
    };
    units.push(unit);
    if (areaFolder !== null && !byArea.has(areaFolder)) byArea.set(areaFolder, unit);
  }
  for (const token of tokens) {
    if (laneNameSet.has(token)) continue;
    const entries = runnerEntries(scripts[token]);
    if (entries.length === 0) continue;
    const area = areaOfEntry(entries[0]);
    if (area === null) continue;
    let unit = byArea.get(area);
    if (unit === undefined) {
      unit = { lane: token, areaFolder: area, roots: [], ignorePatterns: [], runners: [] };
      units.push(unit);
      byArea.set(area, unit);
    }
    unit.runners.push(token);
  }
  return units;
}

// The literal repo paths a custom runner body spawns or reads: its entry
// files. One level deep only; their own imports enter through the scan.
function runnerEntries(body: string): string[] {
  const entries: string[] = [];
  for (const match of body.matchAll(/(?<![\w./-])(?:\.?\/)?(?:\.claude|integrations|packages|shared)\/[\w./@+-]+\.(?:ts|tsx|js|mjs|mts|cjs|py)(?![\w.-])/g)) {
    entries.push(match[0].replace(/^\.\//, ''));
  }
  return [...new Set(entries)];
}

// ---------------------------------------------------------------------------
// Closure scan

const PARSEABLE = /\.(ts|tsx|js|mjs|mts|cjs|jsx)$/;
const PROBE_SUFFIXES = ['', '.ts', '.tsx', '.js', '.mjs', '.json', '/index.ts', '/index.js'];
const PATHISH = /^[\w./@-]+\.(?:ts|tsx|js|mjs|mts|cjs|jsx|json|ya?ml|md|py|sh|css|html?|txt|csv|png|jpe?g|webp|gif|svg|woff2?)$/;

interface ScanFile {
  lanes: Set<string>;
  scanned: boolean;
  edges: string[];
}

function probe(exists: (repoPath: string) => boolean, base: string): string | null {
  for (const suffix of PROBE_SUFFIXES) {
    const candidate = base + suffix;
    if (exists(candidate)) return candidate;
  }
  return null;
}

function scriptKindFor(file: string): ts.ScriptKind {
  if (file.endsWith('.js') || file.endsWith('.mjs') || file.endsWith('.cjs')) return ts.ScriptKind.JS;
  if (file.endsWith('.jsx')) return ts.ScriptKind.JSX;
  if (file.endsWith('.tsx')) return ts.ScriptKind.TSX;
  return ts.ScriptKind.TS;
}

function isJoinCallee(expression: ts.Expression): boolean {
  if (ts.isIdentifier(expression)) return expression.text === 'join' || expression.text === 'resolve';
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text === 'join' || expression.name.text === 'resolve';
  return false;
}

function literalTailOf(call: ts.CallExpression): string | null {
  const literals: string[] = [];
  for (const arg of call.arguments) {
    if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) literals.push(arg.text);
    else if (ts.isIdentifier(arg) && (/^[A-Z_]+$/.test(arg.text) || arg.text === '__dirname')) literals.push('');
    else return null;
  }
  return literals.length === 0 ? null : literals.join('/');
}

// Edges of one parseable file: relative imports, requires and dynamic-import
// literals resolved against the importing file; string literals resolving
// repo-root-first then walking up from the file's directory (the
// spawn/read-of-repo-path forms). Scan notes record what cannot be followed.
function edgesOf(
  file: string,
  content: string,
  exists: (repoPath: string) => boolean,
  notes: string[],
): string[] {
  const edges: string[] = [];
  const dir = path.posix.dirname(file);
  const addHit = (hit: string | null): void => {
    if (hit !== null && !edges.includes(hit)) edges.push(hit);
  };
  const addRelativeSpecifier = (specifier: string): void => {
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) return;
    addHit(probe(exists, path.posix.normalize(path.posix.join(dir, specifier))));
  };
  const addLiteralTail = (tail: string): void => {
    const cleaned = tail.replace(/^\.?\//, '');
    if (cleaned === '') return;
    if (cleaned.split('/').includes('..')) {
      const hit: string | null = probe(exists, path.posix.normalize(path.posix.join(dir, tail)));
      if (hit === null) notes.push(`unresolved literal path: ${file}`);
      else addHit(hit);
      return;
    }
    addHit(probe(exists, cleaned));
    let walk = dir;
    for (let depth = 0; depth <= 4 && walk !== '.'; depth += 1) {
      const hit = probe(exists, path.posix.normalize(path.posix.join(walk, tail)));
      if (hit !== null) {
        addHit(hit);
        return;
      }
      const parent = path.posix.dirname(walk);
      if (parent === walk) break;
      walk = parent;
    }
  };

  if (!PARSEABLE.test(file)) return edges;
  const parsed = ts.createSourceFile(file, content, ts.ScriptTarget.ES2022, true, scriptKindFor(file));
  const parseErrors = (parsed as ts.SourceFile & { parseDiagnostics?: ts.Diagnostic[] }).parseDiagnostics ?? [];
  if (parseErrors.length > 0) {
    notes.push(`unparseable: ${file}`);
    return edges;
  }

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      addRelativeSpecifier(node.moduleSpecifier.text);
    }
    if (ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined && ts.isStringLiteral(node.moduleSpecifier)) {
      addRelativeSpecifier(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node)) {
      const firstArg = node.arguments[0];
      if (ts.isIdentifier(node.expression) && node.expression.text === 'require' && firstArg !== undefined && ts.isStringLiteral(firstArg)) {
        addRelativeSpecifier(firstArg.text);
      } else if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        if (firstArg !== undefined && (ts.isStringLiteral(firstArg) || ts.isNoSubstitutionTemplateLiteral(firstArg))) {
          addRelativeSpecifier(firstArg.text);
        } else if (firstArg !== undefined && ts.isCallExpression(firstArg) && isJoinCallee(firstArg.expression)) {
          const tail = literalTailOf(firstArg);
          if (tail === null) notes.push(`dynamic import join() with non-literal arguments: ${file}`);
          else addLiteralTail(tail);
        } else {
          notes.push(`dynamic import with non-literal argument: ${file}`);
        }
      } else if (isJoinCallee(node.expression)) {
        const tail = literalTailOf(node);
        if (tail !== null && PATHISH.test(tail.split('/').pop() ?? '')) addLiteralTail(tail);
      }
    }
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && PATHISH.test(node.text) && node.text.includes('/')) {
      addLiteralTail(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(parsed);
  return edges;
}

// Scan the closure of every lane's seeds in one memoized walk. `contentOf`
// reads HEAD-first; the base tree enters through the same blobs for
// unchanged files, and changed files read at HEAD, which errs toward
// following edges the base tree also had (never the other way).
// `notes` carry the file they belong to; `laneNotes` attributes each note
// to the lanes whose scan hit it — a lane with unresolved edges is never
// clean-skipped, but other lanes are unaffected.
export function scanClosures(opts: {
  laneSeeds: Map<string, string[]>;
  exists: (repoPath: string) => boolean;
  contentOf: (repoPath: string) => string | null;
}): { laneSets: Map<string, Set<string>>; notes: string[]; laneNotes: Map<string, string[]> } {
  const files = new Map<string, ScanFile>();
  const notes: string[] = [];
  const noteFiles = new Set<string>();
  const claim = (file: string, lanes: Set<string>): boolean => {
    let entry = files.get(file);
    if (entry === undefined) {
      entry = { lanes: new Set(), scanned: false, edges: [] };
      files.set(file, entry);
    }
    let grew = false;
    for (const lane of lanes) {
      if (!entry.lanes.has(lane)) {
        entry.lanes.add(lane);
        grew = true;
      }
    }
    return grew;
  };
  const queue: string[] = [];
  for (const [lane, seeds] of opts.laneSeeds) {
    for (const seed of seeds) {
      if (claim(seed, new Set([lane]))) queue.push(seed);
    }
  }
  while (queue.length > 0) {
    const file = queue.shift() as string;
    const entry = files.get(file) as ScanFile;
    if (!entry.scanned) {
      entry.scanned = true;
      const content = opts.contentOf(file);
      const before = notes.length;
      if (content === null) {
        notes.push(`unreadable: ${file}`);
      } else {
        entry.edges = edgesOf(file, content, opts.exists, notes);
      }
      if (notes.length > before) noteFiles.add(file);
    }
    for (const edge of entry.edges) {
      if (claim(edge, entry.lanes)) queue.push(edge);
    }
  }
  const laneSets = new Map<string, Set<string>>();
  const laneNotes = new Map<string, string[]>();
  const notesByFile = new Map<string, string[]>();
  for (const note of notes) {
    const file = note.split(': ').slice(1).join(': ');
    const list = notesByFile.get(file) ?? [];
    list.push(note);
    notesByFile.set(file, list);
  }
  for (const [file, entry] of files) {
    for (const lane of entry.lanes) {
      let set = laneSets.get(lane);
      if (set === undefined) {
        set = new Set();
        laneSets.set(lane, set);
      }
      set.add(file);
      const fileNotes = notesByFile.get(file);
      if (fileNotes !== undefined) {
        const laneList = laneNotes.get(lane) ?? [];
        for (const note of fileNotes) {
          if (!laneList.includes(note)) laneList.push(note);
        }
        laneNotes.set(lane, laneList);
      }
    }
  }
  return { laneSets, notes, laneNotes };
}

// ---------------------------------------------------------------------------
// Diff, seeds and the decision

const RUN_ALL_ROOTS = ['.claude/hooks/', '.claude/skills/_shared/', '.claude/workflow/'];
const RUN_ALL_FILES = ['package.json', 'bun.lock'];

function listTreeFiles(root: string, ref: string | null): string[] | null {
  if (ref === null) {
    const listed = git(root, ['ls-files', '-z']);
    if (!listed.ok) return null;
    return listed.stdout.split('\0').filter((line) => line !== '');
  }
  const listed = git(root, ['ls-tree', '-r', '--name-only', '-z', ref]);
  if (!listed.ok) return null;
  return listed.stdout.split('\0').filter((line) => line !== '');
}

function testFilesUnder(list: string[], roots: string[], ignorePatterns: string[]): string[] {
  const found = new Set<string>();
  for (const file of list) {
    if (!/\.test\.[^.]+$/.test(file)) continue;
    if (file.startsWith('issues/')) continue;
    const under = roots.some((root) => file === root || file.startsWith(`${root}/`));
    if (!under) continue;
    const ignored = ignorePatterns.some((pattern) => new Bun.Glob(pattern).match(file));
    if (!ignored) found.add(file);
  }
  return [...found].sort();
}

// The scope decision: which core lane units no changed path reaches. Never
// throws for the diff/env cases. Scan notes exclude their lane from
// would-skip (a lane whose reach is unknown is never clean-skipped); a
// changed file inside such a lane escalates to `run all: unresolved`.
export function computeGateDecision(root: string): GateDecision {
  const started = performance.now();
  const empty: GateDecision = {
    runAllReason: null,
    wouldSkip: [],
    unplaced: [],
    unresolved: [],
    base: null,
    head: null,
    scanMs: 0,
  };
  const finish = (decision: Partial<GateDecision>): GateDecision => ({
    ...empty,
    ...decision,
    scanMs: (performance.now() - started) / 1000,
  });

  const scripts = (JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { scripts?: Record<string, string> }).scripts ?? {};
  const units = parseLaneUnits(scripts);

  const baseEnv = process.env.AKROGON_BASE;
  if (baseEnv === undefined) return finish({ runAllReason: 'base-unset' });
  if (baseEnv.trim() === '') return finish({ runAllReason: 'base-empty' });

  const baseRev = git(root, ['rev-parse', '--verify', `${baseEnv}^{commit}`]);
  const headRev = git(root, ['rev-parse', 'HEAD']);
  if (!headRev.ok) return finish({ runAllReason: 'diff-failed' });
  const head = headRev.stdout.trim();
  if (!baseRev.ok) return finish({ runAllReason: 'diff-failed', head });
  const base = baseRev.stdout.trim();
  if (base === head) return finish({ runAllReason: 'base-equals-head', base, head });

  const mergeBaseOut = git(root, ['merge-base', 'HEAD', base]);
  if (!mergeBaseOut.ok || mergeBaseOut.stdout.trim() === '') {
    return finish({ runAllReason: 'diff-failed', base, head });
  }
  const mergeBase = mergeBaseOut.stdout.trim();

  const diff = git(root, ['diff', '-M', '--name-status', '-z', mergeBase, 'HEAD']);
  if (!diff.ok) return finish({ runAllReason: 'diff-failed', base, head });
  if (diff.stdout === '') return finish({ runAllReason: 'diff-empty', base, head });

  const parts = diff.stdout.split('\0').filter((part) => part !== '');
  const changed: string[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const status = parts[index];
    if (/^[RC]/.test(status)) {
      const from = parts[index + 1];
      const to = parts[index + 2];
      if (typeof from === 'string') changed.push(from);
      if (typeof to === 'string') changed.push(to);
      index += 2;
    } else {
      const file = parts[index + 1];
      if (typeof file === 'string') changed.push(file);
      index += 1;
    }
  }
  const uniqueChanged = [...new Set(changed)];

  for (const file of uniqueChanged) {
    if (RUN_ALL_ROOTS.some((prefix) => file.startsWith(prefix)) || RUN_ALL_FILES.includes(file)) {
      return finish({ runAllReason: 'covered-root', base, head });
    }
  }

  const headFiles = listTreeFiles(root, null);
  const baseFiles = listTreeFiles(root, mergeBase);
  if (headFiles === null || baseFiles === null) return finish({ runAllReason: 'diff-failed', base, head });
  const allFiles = new Set<string>([...headFiles, ...baseFiles]);
  const headSet = new Set(headFiles);
  const baseSet = new Set(baseFiles);
  const exists = (repoPath: string): boolean => allFiles.has(repoPath);

  const catFile = new CatFile(root, mergeBase);
  const contentOf = (repoPath: string): string | null => {
    if (headSet.has(repoPath)) {
      try {
        return fs.readFileSync(path.join(root, repoPath), 'utf8');
      } catch {
        // fall through to the base read for files deleted in the working tree
      }
    }
    if (baseSet.has(repoPath)) return catFile.read(repoPath);
    return null;
  };

  // Seeds are the lane's test files and its runners' entry files, at both
  // trees. Every tracked file under the area folder joins the lane's set
  // directly (the folder rule): folder membership already covers intra-area
  // changes, so the scan only needs to follow edges out of the tests and
  // runners toward other areas. Scanning every folder file's imports would
  // cost minutes for no wrong-skip difference.
  const laneSeeds = new Map<string, string[]>();
  const folderFiles = new Map<string, string[]>();
  for (const unit of units) {
    const seeds = new Set<string>();
    for (const file of testFilesUnder(headFiles, unit.roots, unit.ignorePatterns)) seeds.add(file);
    for (const file of testFilesUnder(baseFiles, unit.roots, unit.ignorePatterns)) seeds.add(file);
    for (const runner of unit.runners) {
      for (const entry of runnerEntries(scripts[runner] ?? '')) seeds.add(entry);
    }
    laneSeeds.set(unit.lane, [...seeds]);
    if (unit.areaFolder !== null) {
      folderFiles.set(
        unit.lane,
        [...allFiles].filter((file) => file === (unit.areaFolder as string) || file.startsWith(`${unit.areaFolder}/`)),
      );
    }
  }

  const scan = scanClosures({ laneSeeds, exists, contentOf });
  catFile.close();

  // Lane sets = scan reach plus every tracked file under the area folder.
  const laneSetOf = new Map<string, Set<string>>();
  for (const unit of units) {
    const set = new Set<string>(scan.laneSets.get(unit.lane) ?? new Set<string>());
    for (const file of folderFiles.get(unit.lane) ?? []) set.add(file);
    laneSetOf.set(unit.lane, set);
  }

  const unresolved = [...new Set(scan.notes)].sort();
  const unresolvedLanes = new Set(scan.laneNotes.keys());
  const wouldSkip: string[] = [];
  const unplaced: string[] = [];
  for (const unit of units) {
    if (unresolvedLanes.has(unit.lane)) continue;
    const set = laneSetOf.get(unit.lane) as Set<string>;
    const reached = uniqueChanged.some((file) => set.has(file));
    if (!reached) wouldSkip.push(unit.lane);
  }
  for (const file of uniqueChanged) {
    const placed = units.some((unit) => (laneSetOf.get(unit.lane) as Set<string>).has(file));
    if (!placed) unplaced.push(file);
  }

  // `run all: unresolved` is for the cases the brief names: a changed path
  // whose lane membership the gate cannot evaluate at all. A changed file
  // inside a lane carrying unresolved scan notes counts: its true reach is
  // unknown. Changed files that scan cleanly never trigger this path.
  const changedUnresolvable = uniqueChanged.some((file) => {
    if (unresolvedLanes.size === 0) return false;
    return [...unresolvedLanes].some((lane) => (laneSetOf.get(lane) as Set<string>).has(file));
  });
  if (changedUnresolvable) {
    return finish({ runAllReason: 'unresolved', wouldSkip: [], unplaced: unplaced.sort(), unresolved, base, head });
  }
  return finish({ runAllReason: null, wouldSkip: wouldSkip.sort(), unplaced: unplaced.sort(), unresolved, base, head });
}

// ---------------------------------------------------------------------------
// Core output attribution

// `scriptsForTitle` from rerun-named-failures.ts, replicated read-only over
// the lane test files: the last ` > ` segment of the title must appear in a
// tracked test file under the lane's roots. A ` > (unnamed)` tail strips to
// the suite first (#1015), mirroring setupFailureSuite.
function titleOwners(
  title: string,
  units: GateLaneUnit[],
  root: string,
  filesOf: Map<string, string[]>,
): string[] {
  const effective = title.endsWith(' > (unnamed)') ? title.slice(0, -' > (unnamed)'.length) : title;
  const last = effective.split(' > ').at(-1);
  if (last === undefined || last === '') return [];
  const owners: string[] = [];
  for (const unit of units) {
    let files = filesOf.get(unit.lane);
    if (files === undefined) {
      files = [];
      for (const laneRoot of unit.roots) {
        const abs = path.join(root, laneRoot);
        const walk = (dir: string): void => {
          let children: fs.Dirent[];
          try {
            children = fs.readdirSync(dir, { withFileTypes: true });
          } catch {
            return;
          }
          for (const child of children) {
            if (child.name === 'node_modules') continue;
            const full = path.join(dir, child.name);
            if (child.isDirectory()) walk(full);
            else if (/\.test\.[^.]+$/.test(child.name)) files?.push(full);
          }
        };
        if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) walk(abs);
        else if (fs.existsSync(abs) && /\.test\.[^.]+$/.test(abs)) files.push(abs);
      }
      filesOf.set(unit.lane, files);
    }
    const ignored = (file: string): boolean => {
      const rel = path.relative(root, file).split(path.sep).join('/');
      return unit.ignorePatterns.some((pattern) => new Bun.Glob(pattern).match(rel));
    };
    for (const file of files) {
      if (ignored(file)) continue;
      let content: string;
      try {
        content = fs.readFileSync(file, 'utf8');
      } catch {
        continue;
      }
      if (content.includes(last)) {
        owners.push(unit.lane);
        break;
      }
    }
  }
  return owners;
}

const FAIL_RE = /^(?:\(fail\) |(.+?)\| \(fail\) )(.+?)(?: \[[\d.]+m?s\])?$/;
const EXIT_RE = /^(.+?)\| Exited with code (\d+)\s*$/;
const SIGNAL_RE = /^(.+?)\| Signaled: (\w+)\s*$/;
// `bun run <script>` prints this on a non-zero script exit. Inside the jobs
// lane expansion spawnLane prefixes it with the lane name; in plain parallel
// output it arrives bare. Either way it is the failure's own exit evidence.
const SCRIPT_ERROR_RE = /^(?:(.+?)\| )?error: script "([^"]+)" exited with code (\d+)\s*$/;

function chainTokens(prefix: string): string[] {
  return prefix.split('|').map((token) => token.trim()).filter((token) => token !== '');
}

// Attribute core's failures to lane units. Two paths, per the leaf brief:
// a failing title maps to one of the lane's scripts through the
// scriptsForTitle replication, or the log holds `<lane> | Exited with code
// N` (or Signaled). A core failure with no lane failure attributed makes the
// land unattributable: it does not count toward the 50.
export function scanGateAttribution(opts: {
  lines: string[];
  units: GateLaneUnit[];
  coreFailed: boolean;
  root: string;
}): GateAttribution {
  const { lines, units, coreFailed, root } = opts;
  const memberNames = new Set<string>();
  for (const unit of units) {
    memberNames.add(unit.lane);
    for (const runner of unit.runners) memberNames.add(runner);
  }
  const laneOfMember = new Map<string, string>();
  for (const unit of units) {
    laneOfMember.set(unit.lane, unit.lane);
    for (const runner of unit.runners) laneOfMember.set(runner, unit.lane);
  }

  const laneExits = new Map<string, number>();
  const failedLanes = new Set<string>();
  const unattributed: string[] = [];
  const filesOf = new Map<string, string[]>();

  for (const line of lines) {
    const exitMatch = EXIT_RE.exec(line);
    const signalMatch = exitMatch === null ? SIGNAL_RE.exec(line) : null;
    if (exitMatch !== null || signalMatch !== null) {
      const tokens = chainTokens(((exitMatch ?? signalMatch) as RegExpExecArray)[1]);
      const code = exitMatch !== null ? Number.parseInt(exitMatch[2], 10) : 1;
      const leaf = tokens[tokens.length - 1];
      if (leaf !== undefined && laneOfMember.has(leaf)) {
        const lane = laneOfMember.get(leaf) as string;
        failedLanes.add(lane);
        laneExits.set(lane, Math.max(laneExits.get(lane) ?? 0, code));
      } else if (leaf !== undefined && memberNames.size > 0 && tokens.length > 0) {
        unattributed.push(`exit-line:${leaf}`);
      }
      continue;
    }
    const scriptError = SCRIPT_ERROR_RE.exec(line);
    if (scriptError !== null) {
      const script = scriptError[2];
      if (laneOfMember.has(script)) {
        const lane = laneOfMember.get(script) as string;
        failedLanes.add(lane);
        laneExits.set(lane, Math.max(laneExits.get(lane) ?? 0, Number.parseInt(scriptError[3], 10)));
      }
      continue;
    }
    const failMatch = FAIL_RE.exec(line);
    if (failMatch !== null) {
      const title = failMatch[2].trim();
      for (const lane of titleOwners(title, units, root, filesOf)) {
        failedLanes.add(lane);
        laneExits.set(lane, Math.max(laneExits.get(lane) ?? 0, 1));
      }
    }
  }

  const attributable = !coreFailed || failedLanes.size > 0;
  return { laneExits, unattributed, attributable, wrongSkip: false };
}
