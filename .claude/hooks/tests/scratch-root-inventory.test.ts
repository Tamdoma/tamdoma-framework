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

// `cwd` is the class of a relative path: the checkout, unless the file chdirs.
const classify = (raw: string, bindings: Map<string, AnchorClass>, cwd: AnchorClass): AnchorClass => {
  const e = raw.trim().replace(/^await\s+/, '').replace(/\s+as\s+[\w.]+$/, '').replace(/[;,]$/, '');
  if (/\?\?|\|\||\?\s|\s:\s/.test(e)) return 'review'; // fallbacks and ternaries: the base is caller-chosen.
  if (TEMP_BASE.test(e)) return 'sanctioned';
  if (CHECKOUT_BASE.test(e) || /^resolveIn(?:Repo|Claude)\(/.test(e)) return 'checkout';
  const call = e.match(/^(?:path\.|fs\.|fsp\.|os\.)?(?:join|resolve|mkdtempSync|mkdtemp|realpathSync|dirname)\(([\s\S]*)$/);
  if (call) {
    const first = callArgs(call[1])[0];
    return first === undefined ? 'review' : classify(first, bindings, cwd);
  }
  const tpl = e.match(/^`\$\{([^}]+)\}/);
  if (tpl) return classify(tpl[1], bindings, cwd);
  const lit = e.match(/^(['"`])([^'"`$]*)\1$/);
  if (lit) return lit[2].startsWith('/') ? 'sanctioned' : cwd;
  const id = e.match(/^[A-Za-z_$][\w$]*/);
  return id ? (bindings.get(id[0]) ?? 'review') : 'review';
};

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

// `const <id> = <expr>` bindings, resolved in file order. A name bound twice
// with different bases (separate scopes) or reassigned later is review, never a guess.
const bindingClasses = (lines: string[], cwd: AnchorClass): Map<string, AnchorClass> => {
  const map = new Map<string, AnchorClass>();
  const reassigned = new Set(lines.flatMap((line) => line.match(/^\s*([A-Za-z_$][\w$]*)\s*=(?!=)/)?.[1] ?? []));
  lines.forEach((line, i) => {
    const m = line.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(.+)/);
    if (!m) return;
    const cls = reassigned.has(m[1]) ? 'review' : classify(initializer(lines, i, m[2]), map, cwd);
    const prev = map.get(m[1]);
    map.set(m[1], prev === undefined || prev === cls ? cls : 'review');
  });
  return map;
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
  const bindings = bindingClasses(lines, cwd);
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
      if (classify(dest, bindings, cwd) === 'checkout') push('checkout-write');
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
        if ((cwdM ? classify(cwdM[1], bindings, cwd) : cwd) === 'checkout') push('checkout-output-dir');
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
