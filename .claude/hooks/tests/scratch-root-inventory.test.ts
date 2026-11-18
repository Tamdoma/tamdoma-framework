// Scans every script reachable from the shared test drivers for fs writes
// whose destination is anchored at the checkout. Test-run scratch must live
// under os.tmpdir(); a write under repoRoot(), process.cwd(), the source dir
// or a relative path mutates the working tree from parallel lanes and
// re-creates the checkout-guard / dirty-worktree races. Fails naming each site.
import { describe, expect, test } from 'bun:test';
import { spawn, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { repoRoot } from '../../skills/_shared/libraries/repo-paths';

const ROOT = repoRoot();
const TEST_DIR = path.join(ROOT, '.claude', 'hooks', 'tests');

const EXCLUDED = (abs: string): boolean =>
  abs.includes(`${path.sep}node_modules${path.sep}`) ||
  abs.includes(`${path.sep}fixtures${path.sep}`) ||
  abs.includes(`${path.sep}fixture-network${path.sep}`) ||
  abs.includes('.e2e-evidence');

const read = (p: string): string => fs.readFileSync(p, 'utf8');

const scriptNames = (text: string): string[] => text.match(/\b(?:test|hooks|framework|validators|sections|skills|integrations):[\w:-]+/g) ?? [];

const shellWords = (cmd: string): string[] => cmd.match(/"[^"]*"|'[^']*'|\S+/g)?.map((w) => w.replace(/^['"]|['"]$/g, '')) ?? [];

function* walkDir(dir: string): Generator<string> {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    if (EXCLUDED(abs)) continue;
    if (e.isDirectory()) yield* walkDir(abs);
    else if (/\.(ts|js|mjs|cjs)$/.test(e.name)) yield abs;
  }
}

// Expand "bun run [--sequential] [--no-exit-on-error] <scripts...>" blocks.
const expandScripts = (pkg: Record<string, string>, seed: string[], seen = new Set<string>()): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const name of seed) {
    const cmd = pkg[name];
    if (!cmd || seen.has(name)) continue;
    seen.add(name);
    const m = cmd.match(/^bun run(?: --sequential| --no-exit-on-error)*\s+(.+)$/);
    if (m) {
      const nested = scriptNames(m[1]);
      if (nested.length > 0) {
        Object.assign(out, expandScripts(pkg, nested, seen));
        continue;
      }
    }
    out[name] = cmd;
  }
  return out;
};

// Entry files of a leaf script: bun test <globs>, bun|node <path>, a Playwright `test` subcommand with a path.
const entryFilesOf = (command: string): string[] => {
  const args = shellWords(command);
  const files: string[] = [];
  if (args[0] === 'bun' && args[1] === 'test') {
    for (const a of args.slice(2)) {
      if (a.startsWith('-') || (!a.includes('/') && !a.endsWith('.ts'))) continue;
      const abs = path.resolve(ROOT, a);
      if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) files.push(...walkDir(abs));
      else if (fs.existsSync(abs)) files.push(abs);
    }
    return files;
  }
  const execIdx = args.findIndex((a) => a === 'bun' || a === 'node');
  if (execIdx >= 0 && args[execIdx + 1]?.includes('/')) {
    const abs = path.resolve(ROOT, args[execIdx + 1]);
    if (fs.existsSync(abs)) files.push(abs);
  }
  if (args[0] === 'playwright' && args[1] === 'test' && args[2]?.includes('/')) {
    const abs = path.resolve(ROOT, args[2]);
    if (fs.existsSync(abs)) files.push(abs);
  }
  return files;
};

const localImports = (file: string, seen: Set<string>): void => {
  if (seen.has(file) || seen.size > 4000 || !fs.existsSync(file) || !fs.statSync(file).isFile()) return;
  seen.add(file);
  const src = read(file);
  for (const m of src.matchAll(/from\s+['"](\.[^'"]+)['"]|import\s*\(\s*['"](\.[^'"]+)['"]/g)) {
    const spec = m[1] ?? m[2];
    if (!spec) continue;
    for (const ext of ['', '.ts', '.js', '.mjs', '/index.ts', '/index.js', '/index.mjs']) {
      const cand = path.resolve(path.dirname(file), spec + ext);
      if (fs.existsSync(cand) && fs.statSync(cand).isFile() && !EXCLUDED(cand)) {
        localImports(cand, seen);
        break;
      }
    }
  }
};

// ---- destination classification ------------------------------------------

type AnchorClass = 'sanctioned' | 'checkout' | 'review';

// A destination is judged by its base, never by its name: only an os temp base
// is private, and only these bases are the checkout. Anything else is review.
const TEMP_BASE = /^(?:os\.)?tmpdir\(\)$|^process\.env\.TMPDIR$/;
const CHECKOUT_BASE = /^(?:process\.cwd\(\)|repoRoot\(\)|import\.meta\.dirname|import\.meta\.dir|__dirname|fileURLToPath\(import\.meta\.url\))$/;

// Top-level arguments of a call, given the text after its `(`.
const callArgs = (rest: string): string[] => {
  const args: string[] = [];
  let depth = 0;
  let cur = '';
  let quote = '';
  for (const ch of rest) {
    if (quote) {
      cur += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) {
      if (depth === 0) break;
      depth--;
    } else if (ch === ',' && depth === 0) {
      args.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
};

interface ScopedBinding {
  name: string;
  cls: AnchorClass;
  // Scope-stack path from file scope to the scope owning the declaration,
  // snapped at the `const` keyword so an object literal on the same line
  // does not push the binding a level too deep.
  stack: number[];
  line: number;
}

// `cwd` is the class of a relative path: the checkout, unless the file chdirs.
const classify = (raw: string, ctx: BindCtx, cwd: AnchorClass, line: number, stack: number[]): AnchorClass => {
  const e = raw.trim().replace(/^await\s+/, '').replace(/\s+as\s+[\w.]+$/, '').replace(/[;,]$/, '');
  if (/\?\?|\|\||\?\s|\s:\s/.test(e)) return 'review'; // fallbacks and ternaries: the base is caller-chosen.
  if (TEMP_BASE.test(e)) return 'sanctioned';
  // A file that defines repoRoot to honor an env pin (CLAUDE_PROJECT_DIR) binds
  // its anchor at runtime, so the same call is temp-based under a pinned test
  // and checkout-based unpinned: judged like an opaque helper, not a literal.
  if (e === 'repoRoot()' && ctx.envPinnedRoot) return 'review';
  if (CHECKOUT_BASE.test(e) || /^resolveIn(?:Repo|Claude)\(/.test(e)) return 'checkout';
  const call = e.match(/^(?:path\.|fs\.|fsp\.|os\.)?(?:join|resolve|mkdtempSync|mkdtemp|realpathSync|dirname)\(([\s\S]*)$/);
  if (call) {
    const first = callArgs(call[1])[0];
    return first === undefined ? 'review' : classify(first, ctx, cwd, line, stack);
  }
  const tpl = e.match(/^`\$\{([^}]+)\}/);
  if (tpl) return classify(tpl[1], ctx, cwd, line, stack);
  const lit = e.match(/^(['"`])([^'"`$]*)\1$/);
  if (lit) return lit[2].startsWith('/') ? 'sanctioned' : cwd;
  const id = e.match(/^[A-Za-z_$][\w$]*/);
  return id ? (ctx.resolve(id[0], line, stack) ?? 'review') : 'review';
};

// Bindings resolved against the use site's lexical scope: the innermost
// visible declaration wins, and nothing outside the use's scope path applies.
interface BindCtx {
  resolve: (name: string, line: number, stack: number[]) => AnchorClass | undefined;
  // True when the file declares a `function repoRoot` whose body reads
  // process.env: an env-pinned root resolver, so `repoRoot()` is not a fixed
  // checkout anchor (it binds under os.tmpdir() when the test pins the env).
  envPinnedRoot?: boolean;
}

// The initializer from line i, extended over following lines only while the
// statement is unterminated: open brackets, a trailing operator, or a next
// line that continues it.
const initializer = (lines: string[], i: number, first: string): string => {
  let text = first;
  for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
    const open = (text.match(/[([{]/g) ?? []).length - (text.match(/[)\]}]/g) ?? []).length;
    if (open <= 0 && !/[=,(+?:]\s*$/.test(text) && !/^\s*(?:\?\?|\|\||[?:.])/.test(lines[j])) break;
    text += ` ${lines[j]}`;
  }
  return text;
};

// Per-line lexical scope state from a quote/comment/regex-aware char walk.
// `{`/`}` inside strings, comments, template text and regex literals do not
// open scopes; `const`/`let` bind to the block that owns them and parameters
// never bind, so a same-name const in a sibling function cannot judge an
// unresolved parameter write (the file-wide map did exactly that).
interface ScopeScan {
  // Scope-id path at the end of each line; index 0 is the file scope id.
  endStacks: number[][];
  // Scope transitions on each line as (column, push, id) triples, for
  // snapshotting a column mid-line such as the `const` keyword before a
  // literal opens. Pop events carry id 0.
  events: Array<Array<{ col: number; push: boolean; id: number }>>;
  balanced: boolean;
}

const REGEX_AFTER_WORD = /^(?:return|case|typeof|in|of|else|do|yield|await|delete|void|instanceof|new|throw|=>)$/;
const REGEX_AFTER_CHAR = /[=(:,[!&|?{;><+*%^~\-]/;

const scanScopes = (lines: string[]): ScopeScan => {
  const endStacks: number[][] = [];
  const events: ScopeScan['events'] = [];
  const stack: number[] = [0];
  let nextId = 1;
  let quote = '';
  let blockComment = false;
  let prevChar = '';
  let prevWord = '';
  let word = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineEvents: ScopeScan['events'][number] = [];
    let lineComment = false;
    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      if (lineComment) break;
      if (blockComment) {
        if (ch === '*' && line[j + 1] === '/') {
          blockComment = false;
          j++;
        }
        continue;
      }
      if (quote) {
        if (ch === '\\') j++;
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '/' && line[j + 1] === '/') {
        lineComment = true;
        break;
      }
      if (ch === '/' && line[j + 1] === '*') {
        blockComment = true;
        j++;
        continue;
      }
      if (ch === '/' && (prevChar === '' || REGEX_AFTER_CHAR.test(prevChar) || REGEX_AFTER_WORD.test(prevWord))) {
        quote = '/';
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch;
        continue;
      }
      if (ch === '{') {
        stack.push(nextId++);
        lineEvents.push({ col: j, push: true, id: stack[stack.length - 1] });
      } else if (ch === '}' && stack.length > 1) {
        stack.pop();
        lineEvents.push({ col: j, push: false, id: 0 });
      }
      if (/[A-Za-z0-9_$]/.test(ch)) {
        word += ch;
      } else {
        if (word) prevWord = word;
        word = '';
        prevChar = ch;
      }
    }
    if (word) prevWord = word;
    word = '';
    endStacks.push(stack.slice());
    events.push(lineEvents);
  }
  return { endStacks, events, balanced: stack.length === 1 && quote === '' && !blockComment };
};

const scopeStackAt = (scan: ScopeScan, line: number, col: number): number[] => {
  const stack = (line > 0 ? scan.endStacks[line - 1] : [0]).slice();
  for (const ev of scan.events[line] ?? []) {
    if (ev.col >= col) break;
    if (ev.push) stack.push(ev.id);
    else if (stack.length > 1) stack.pop();
  }
  return stack;
};

// `const <id> = <expr>` bindings, resolved in file order within lexical
// scopes. A name reassigned anywhere is review, never a guess. When the
// scope scan cannot balance (unterminated quote/comment or braces), fall
// back to the historical file-wide map rather than judging blind.
const bindingContext = (lines: string[], cwd: AnchorClass, envPinnedRoot = false): BindCtx => {
  const reassigned = new Set(lines.flatMap((line) => line.match(/^\s*([A-Za-z_$][\w$]*)\s*=(?!=)/)?.[1] ?? []));
  const scan = scanScopes(lines);
  if (!scan.balanced) {
    const flat = new Map<string, AnchorClass>();
    const flatCtx: BindCtx = { resolve: (name) => flat.get(name), envPinnedRoot };
    lines.forEach((line, i) => {
      const m = line.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(.+)/);
      if (!m) return;
      const cls = reassigned.has(m[1]) ? 'review' : classify(initializer(lines, i, m[2]), flatCtx, cwd, i, [0]);
      const prev = flat.get(m[1]);
      flat.set(m[1], prev === undefined || prev === cls ? cls : 'review');
    });
    return flatCtx;
  }

  const bindings: ScopedBinding[] = [];
  const ctx: BindCtx = {
    envPinnedRoot,
    resolve: (name, line, stack) => {
      const visible = bindings.filter((b) => b.name === name && b.line <= line && stack.includes(b.stack[b.stack.length - 1]));
      if (visible.length === 0) return undefined;
      visible.sort((a, b) => b.stack.length - a.stack.length || b.line - a.line);
      return visible[0].cls;
    }
  };
  lines.forEach((line, i) => {
    const m = line.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(.+)/);
    if (!m) return;
    const stack = scopeStackAt(scan, i, m.index ?? 0);
    const cls = reassigned.has(m[1]) ? 'review' : classify(initializer(lines, i, m[2]), ctx, cwd, i, stack);
    bindings.push({ name: m[1], cls, stack, line: i });
  });
  return ctx;
};

// True while inside a `...` template literal: those lines are spawned-script
// source or fixture text, not local path expressions.
const templateSpans = (lines: string[]): boolean[] => {
  let depth = 0;
  return lines.map((line) => {
    const inTemplate = depth > 0;
    const ticks = (line.replace(/\\`/g, '').match(/`/g) ?? []).length;
    if (ticks % 2 === 1) depth = depth === 0 ? 1 : 0;
    return inTemplate || (ticks % 2 === 1 && depth === 1 && ticks > 0 ? true : inTemplate);
  });
};

// fs mutations; the destination is the second argument for copy, move and link.
const WRITE_CALL = /(?:\b(?:fs|fsp|promises)\.|(?<![\w.]))(mkdirSync|mkdtempSync|writeFileSync|appendFileSync|rmSync|cpSync|renameSync|symlinkSync|copyFileSync|linkSync|chmodSync)\(|\b(?:fs|fsp|promises)\.(mkdir|mkdtemp|writeFile|appendFile|rm|cp|rename|symlink|copyFile)\(|\bBun\.write\(/g;
const SECOND_ARG = /^(?:cp|rename|symlink|copyFile|link)/;

// ---- finding rules ---------------------------------------------------------

interface Finding {
  file: string;
  line: number;
  text: string;
  kind: string;
}

// Unresolved destinations (parameters, fallbacks) are not judged: only a
// checkout-anchored base fails.
const scanSource = (file: string, src: string): Finding[] => {
  const findings: Finding[] = [];
  const lines = src.split('\n');
  const cwd: AnchorClass = /\bprocess\.chdir\(/.test(src) ? 'review' : 'checkout';
  // A `function repoRoot` declaration whose body (up to its top-level close)
  // reads process.env is an env-pinned resolver: repoRoot() calls in this file
  // classify as review instead of checkout. Files importing repoRoot get no
  // such exemption, keeping the checkout verdict where no pin exists.
  const repoRootDecl = src.search(/function\s+repoRoot\s*\(/);
  const repoRootBodyEnd = repoRootDecl === -1 ? -1 : src.indexOf('\n}', repoRootDecl);
  const envPinnedRoot =
    repoRootBodyEnd !== -1 && /process\.env\./.test(src.slice(repoRootDecl, repoRootBodyEnd));
  const ctx = bindingContext(lines, cwd, envPinnedRoot);
  const scan = scanScopes(lines);
  const stackAt = (i: number): number[] => (scan.balanced ? (scan.endStacks[i] ?? [0]) : [0]);
  const inTemplate = templateSpans(lines);
  lines.forEach((line, i) => {
    if (inTemplate[i] || /^\s*(?:\/\/|\*)/.test(line)) return;
    const push = (kind: string): void => {
      findings.push({ file, line: i + 1, text: line.trim().slice(0, 150), kind });
    };
    const text = [line, ...lines.slice(i + 1, i + 4)].join(' ');
    // A write gated on the same line by process.argv is an operator CLI mode.
    for (const m of /\bprocess\.argv\b/.test(line) ? [] : line.matchAll(WRITE_CALL)) {
      // A call inside a string is child-script source, not a write by this file.
      if (((line.slice(0, m.index).match(/(?<!\\)['"`]/g) ?? []).length % 2) === 1) continue;
      const verb = m[1] ?? m[2] ?? 'write';
      const args = callArgs(text.slice(text.indexOf(m[0]) + m[0].length));
      const dest = args[SECOND_ARG.test(verb) ? 1 : 0];
      if (dest === undefined) continue;
      if (classify(dest, ctx, cwd, i, stackAt(i)) === 'checkout') push('checkout-write');
    }

    // Playwright --output under the committed tree.
    const outM = line.match(/--output[=\s]+(\S+)/);
    if (outM) {
      const target = outM[1].replace(/['"`]/g, '');
      if (/\$\{?\w+\}?|tmpdir|TMPDIR|mktemp/.test(target)) return;
      if (target.startsWith('.claude/')) push('checkout-output-dir');
      else if (/^test-results/.test(target)) {
        // A relative --output resolves against the spawn cwd: `cwd: X` or the argument after the args array.
        const cwdM = line.match(/cwd:\s*([A-Za-z_$][\w$.()]*)/) ?? line.match(/\]\s*,\s*([A-Za-z_$][\w$.()]*)/);
        if ((cwdM ? classify(cwdM[1], ctx, cwd, i, stackAt(i)) : cwd) === 'checkout') push('checkout-output-dir');
      }
    }
  });
  return findings;
};

describe('scratch-root inventory', () => {
  test('no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout', () => {
    const pkg = JSON.parse(read(path.join(ROOT, 'package.json'))) as { scripts: Record<string, string> };
    const entryFiles = new Set<string>();

    // hooks:selftest runs this whole directory.
    for (const f of walkDir(TEST_DIR)) entryFiles.add(f);

    // framework:verify:core -> leaf scripts -> entry files.
    const scripts = expandScripts(pkg.scripts, ['framework:verify:core']);
    for (const cmd of Object.values(scripts)) {
      for (const f of entryFilesOf(cmd)) entryFiles.add(f);
    }

    const scanned = new Set<string>();
    for (const f of entryFiles) {
      if (!EXCLUDED(f)) localImports(f, scanned);
    }
    // Remove this audit file itself; its rules only mention `.temp` inside regex strings.
    scanned.delete(path.join(TEST_DIR, 'scratch-root-inventory.test.ts'));

    // A CLI-guarded script reached only by import runs none of its CLI writes.
    const cliOnly = (f: string): boolean => !entryFiles.has(f) && /\bimport\.meta\.main\b|require\.main === module/.test(read(f));
    const violations: Finding[] = [...scanned].filter((f) => !cliOnly(f)).flatMap((f) => scanSource(f, read(f)));

    // package.json --output args are entry points, not files.
    for (const [name, cmd] of Object.entries(scripts)) {
      for (const m of cmd.matchAll(/--output[=\s]+(\S+)/g)) {
        const target = m[1].replace(/['"]/g, '');
        if (/\$\{?\w+\}?/.test(target)) continue; // env-pinned outputs are operator-owned.
        if (target.startsWith('.claude/')) {
          violations.push({ file: 'package.json', line: 0, text: `${name} ${m[0]}`, kind: 'checkout-output-dir' });
        }
      }
    }

    const fmt = (f: Finding): string => `${f.kind} ${path.relative(ROOT, f.file)}:${f.line} | ${f.text}`;
    expect(violations.map(fmt).join('\n'), `scanned ${scanned.size} files`).toBe('');
    // ~1.2s quiet; ~88s measured inside a saturated selftest lane.
  }, { timeout: 120000 });

  test('a source-dir root bound before further statements still fails its write', () => {
    // Base bytes of the .wrangler purge removed from emdash-kit/e2e.spec.ts:30-34,194-197.
    const src = [
      'const HERE = __dirname;',
      'const SOURCE = path.join(HERE, "site");',
      '// SITE is rebound to the per-run fixture copy in beforeAll.',
      'let SITE = SOURCE;',
      'const ENTRY_IDS_PATH = path.join(SOURCE, "src/emdash/entry-ids.json");',
      '      // Miniflare persists local D1/KV under .wrangler across runs; a stale',
      '      // database would carry prior mutations into baseline assertions. Leftover',
      '      // guard on the committed tree; the fresh copy cannot contain one.',
      '      rmSync(path.join(SOURCE, ".wrangler"), { recursive: true, force: true });',
    ].join('\n');
    expect(scanSource('e2e.spec.ts', src).map((f) => `${f.kind}:${f.line}`)).toEqual(['checkout-write:9']);
  });

  test('a file-defined env-pinned repoRoot is not judged a checkout anchor', () => {
    // Merge F1: integrations/seo-spider/shared.ts writes scratch under
    // repoRoot()/.temp; its own repoRoot() honors CLAUDE_PROJECT_DIR, which the
    // pull tests pin under os.tmpdir(). A file whose repoRoot has no env read
    // keeps the checkout verdict.
    const pinned = [
      'export function repoRoot(): string {',
      '  const fromEnv = process.env.CLAUDE_PROJECT_DIR?.trim();',
      '  if (fromEnv) {',
      '    return path.resolve(fromEnv);',
      '  }',
      '  return process.cwd();',
      '}',
      'const scratchRoot = path.join(repoRoot(), ".temp", "x");',
      'await fsp.mkdir(scratchRoot, { recursive: true });',
    ].join('\n');
    expect(scanSource('shared.ts', pinned).map((f) => `${f.kind}:${f.line}`)).toEqual([]);

    const unpinned = [
      'export function repoRoot(): string {',
      '  return process.cwd();',
      '}',
      'const scratchRoot = path.join(repoRoot(), ".temp", "x");',
      'await fsp.mkdir(scratchRoot, { recursive: true });',
    ].join('\n');
    expect(scanSource('shared.ts', unpinned).map((f) => `${f.kind}:${f.line}`)).toEqual(['checkout-write:5']);
  });

  test('a same-name const in a sibling function does not judge a parameter write', () => {
    // File-wide binding regression: a `const localRootPath` inside one function
    // used to judge writes to an unrelated helper's parameter of the same name.
    const src = [
      'const writeMeta = (localRootPath: string): void => {',
      '  fs.mkdirSync(localRootPath, { recursive: true });',
      '};',
      'function derive(): void {',
      '  const localRootPath = resolveInRepo("a");',
      '  fs.mkdirSync(path.join(localRootPath, "x"), { recursive: true });',
      '}',
    ].join('\n');
    expect(scanSource('src.ts', src).map((f) => `${f.kind}:${f.line}`)).toEqual(['checkout-write:6']);
  });

  test('an inner block shadow resolves locally instead of the outer binding', () => {
    const src = [
      'const ROOT_A = resolveInRepo("a");',
      'function outer(): void {',
      '  {',
      '    const ROOT_B = resolveInRepo("b");',
      '    fs.mkdirSync(path.join(ROOT_B, "x"), { recursive: true });',
      '  }',
      '  fs.mkdirSync(path.join(ROOT_A, "y"), { recursive: true });',
      '  fs.mkdirSync(path.join(ROOT_B, "z"), { recursive: true });',
      '}',
    ].join('\n');
    expect(scanSource('src.ts', src).map((f) => `${f.kind}:${f.line}`)).toEqual(['checkout-write:5', 'checkout-write:7']);
  });

  test('run-fixtures.ts does not expose a symlinked .claude escape into the checkout', () => {
    const file = path.join(ROOT, '.claude', 'skills', 'test-audit-satellite-network', 'test', 'run-fixtures.ts');
    const wholeDirLink = read(file)
      .split('\n')
      .map((l, i) => ({ l, i: i + 1 }))
      .filter(({ l }) => /linkSync\(/.test(l) && /join\(\s*scratchRoot\s*,\s*['"]\.claude['"]\s*\)/.test(l));
    expect(
      wholeDirLink.map((w) => `${file}:${w.i} ${w.l.trim()}`).join('\n'),
      '.claude must not be a whole-directory symlink into the checkout scratch',
    ).toBe('');
  });

  // selftest-in-core: both coverage fixture drivers wrote per-fixture .tmp dirs
  // (plus report files) inside the committed fixture tree. Parallel members
  // copying .claude/skills or snapshotting git status raced those transient
  // dirs (ENOENT mid-cpSync; 'checkout gained entries'). Runs must leave the
  // fixture trees byte-identical — no .tmp creation at all.
  test('coverage fixture drivers leave no .tmp or generated files inside the committed fixture trees', async () => {
    const tree = '.claude/skills/_shared/libraries';
    const commands: string[][] = [
      ['bun', 'test', './.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts'],
      ['bun', '.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts'],
    ];
    // Play the role client-voice-spine's landing-chain describe played on head-6:
    // a parallel member copying the shared library tree while the driver runs.
    const copyScript = [
      `const fs=require('fs'),os=require('os'),path=require('path');`,
      `const stop=process.argv[1];`,
      `const src=${JSON.stringify(path.join(ROOT, tree))};`,
      `try{while(!fs.existsSync(stop)){const d=fs.mkdtempSync(path.join(os.tmpdir(),'par-copy-'));fs.cpSync(src,path.join(d,'tree'),{recursive:true});fs.rmSync(d,{recursive:true,force:true})}}`,
      `catch(e){console.error('COPIER_ERROR '+e.message);process.exit(2)}`,
    ].join('');
    for (const [cmd, ...args] of commands) {
      const sentinel = fs.mkdtempSync(path.join(os.tmpdir(), 'repro-stop-'));
      const stopFile = path.join(sentinel, 'stop');
      const copier = spawn('node', ['-e', copyScript, stopFile], { stdio: ['ignore', 'ignore', 'pipe'] });
      let copierStderr = '';
      copier.stderr.on('data', (chunk) => { copierStderr += chunk.toString(); });
      try {
        const result = spawnSync(cmd, args, { cwd: ROOT, env: process.env, encoding: 'utf8', timeout: 180_000 });
        expect(result.status, `${args.join(' ')} exit: ${result.stderr?.slice(-500)}`).toBe(0);
      } finally {
        fs.writeFileSync(stopFile, 'done');
        await new Promise((resolve) => copier.once('exit', resolve));
        fs.rmSync(sentinel, { recursive: true, force: true });
      }
      expect(copierStderr, `concurrent tree copy of ${tree}`).toBe('');
    }
  }, { timeout: 240_000 });

  // selftest-in-core: the gate's --self-test wrote .script-execution-report.json
  // into the committed fixture dirs; parallel selftest members snapshotting git
  // status saw them as checkout drift. The self-test must run against a temp
  // copy, never the committed tree.
  test('script-execution gate self-test writes no report files under the committed fixture tree', () => {
    const fixturesRoot = path.join(
      ROOT,
      '.claude', 'skills', 'dev-build-astro', 'scripts', 'fixtures', 'script-execution-gate',
    );
    const reports = (): string[] => fs.readdirSync(fixturesRoot)
      .map((entry) => path.join(fixturesRoot, entry, '.script-execution-report.json'))
      .filter((p) => fs.existsSync(p));
    const env = { ...process.env };
    delete env.SCRIPT_EXECUTION_GATE_FIXTURE_ROOT;
    const before = reports();
    try {
      const result = spawnSync(
        'node',
        [path.join(ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-script-execution.js'), '--self-test'],
        { cwd: ROOT, env, encoding: 'utf8', timeout: 180_000 },
      );
      expect(result.status, `gate self-test exit: ${result.stderr?.slice(-500)}`).toBe(0);
      expect(reports(), 'report files left under the committed fixture tree').toEqual(before);
    } finally {
      for (const p of reports()) if (!before.includes(p)) fs.rmSync(p, { force: true });
    }
  }, { timeout: 120_000 });
});
