// Scans every script reachable from the shared test drivers for scratch-root
// creation sites that write inside the checkout. Test-run scratch must live
// under os.tmpdir(); a root anchored at the checkout (repoRoot(), REPO, ROOT,
// checkoutRoot, process.cwd(), committed test dirs) mutates the working tree
// from parallel lanes and re-creates the checkout-guard / dirty-worktree races
// this leaf removes. Fails naming each violating site; prints the inventory.
import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { repoRoot } from '../../skills/_shared/libraries/repo-paths';

const ROOT = repoRoot();
const TEST_DIR = path.join(ROOT, '.claude', 'hooks', 'tests');
const RUN_CHANGED = path.join(ROOT, '.claude', 'workflow', 'scripts', 'run-test-changed.ts');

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

// ---- anchor classification ------------------------------------------------

type AnchorClass = 'sanctioned' | 'checkout' | 'review';

// Identifier names that bind scratch space outside the checkout by convention.
const SANCTIONED_NAMES = new Set([
  'tmpdir', 'os.tmpdir()', 'tempRoot', 'TEMP_ROOT', 'tempRootName', 'scratchRoot', 'scratch', 'scratchParent',
  'fixtureRoot', 'fixtureDir', 'fx', 'tmpProject', 'tmpRoot', 'tmpDir', 'dir', 'root', 'base.root',
  'projectRoot', 'project.root', 'compRoot', 'compScratch.root', 'proofScratch.root',
  'consumer', 'f.consumer', 'consumer.root', 'CONSUMER', 'repo', 'repoRoot',
]);

// Collect `const <id> = <expr>` bindings in a file so `repoRoot` / `cwd` style
// anchors resolve to their real base instead of their name.
const bindingClasses = (lines: string[]): Map<string, AnchorClass> => {
  const map = new Map<string, AnchorClass>();
  const bindRe = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(.+)/;
  for (const line of lines) {
    const m = line.match(bindRe);
    if (!m) continue;
    const [, id, expr] = m;
    if (/mkdtemp|tmpdir|TMPDIR|makeTemp|createScratch|scratchParent|createFixtureRoot|createTempRepo|tempRoot|fixture/i.test(expr)) {
      map.set(id, 'sanctioned');
    } else if (/process\.cwd\(\)|repoRoot\(\)|REPO_ROOT|\bREPO\b|\bROOT\b|checkoutRoot|__dirname|SCRIPT_DIR|fileURLToPath|import\.meta\.url|process\.env\.PWD/.test(expr)) {
      map.set(id, /\?\?|\|\||options\./.test(expr) ? 'review' : 'checkout');
    }
  }
  return map;
};

// First path.join/resolve argument on the same line holding a `.temp`-family
// literal decides where the root is anchored.
const anchorOf = (line: string): { token: string | null; bare: boolean } => {
  const joinM = line.match(/(?:join|resolve)\(\s*([^,]+)/);
  if (!joinM) return { token: null, bare: true };
  return { token: joinM[1].trim(), bare: false };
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

const WRITE_VERB = /mkdtemp|mkdir|write|writeFile|appendFile|rmSync|rm -rf|cpSync|renameSync|emit|--output|outputDir/;

const classifyAnchor = (token: string | null, bare: boolean, bindings: Map<string, AnchorClass>, line: string): AnchorClass => {
  if (bare) {
    // Relative constants resolved elsewhere (*_REL) and lines without a join are review-level.
    if (/=\s*path\.join\(\s*['"]\.temp['"]/.test(line) && /_REL|RELATIVE|CAPTURE_REL\b/.test(line)) return 'sanctioned';
    if (!/join|resolve|mkdtemp|mkdir/.test(line)) return 'review';
    return 'checkout';
  }
  const t = token as string;
  const idM = t.match(/^[A-Za-z_$][\w$.()]*/);
  const id = idM ? idM[0] : t;
  const bound = bindings.get(id);
  if (bound) return bound;
  if (SANCTIONED_NAMES.has(id) || /^tmp|fx\b|scratch|fixture|ensure/i.test(id)) return 'sanctioned';
  if (/\(\)$/.test(id)) return 'sanctioned'; // ensureRunRoot()-style helpers return scratch.
  if (/^['"][^'"]+['"]$/.test(t)) return 'sanctioned'; // literal base like '/repo' (outside the checkout).
  if (id === 'repoRoot') return 'review'; // convention: a parameter or fixture-bound root.
  if (/repoRoot\(\)|\bREPO\b|\bROOT\b|checkoutRoot|process\.cwd\(\)|__dirname|\bhere\b|REPO_ROOT|resolveInRepo|base\.root/.test(t)) return 'checkout';
  return 'review';
};

// ---- finding rules ---------------------------------------------------------

interface Finding {
  file: string;
  line: number;
  text: string;
  kind: string;
  tier: 'violation' | 'review';
}

const scanFile = (file: string, bindings: Map<string, AnchorClass>): Finding[] => {
  const findings: Finding[] = [];
  const lines = read(file).split('\n');
  const inTemplate = templateSpans(lines);
  // `const ID = <checkout-anchored temp path>` candidates; upgraded to
  // violations when ID later appears as a write target.
  const candidates: Array<{ id: string; i: number; line: string }> = [];
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    const push = (kind: string, tier: 'violation' | 'review'): void => {
      findings.push({ file, line: i + 1, text: trimmed.slice(0, 150), kind, tier });
    };

    // `.temp` (or results-ish dirs) anchored somewhere.
    if (/['"]\.temp['"]|['"]test-results['"]|['"]\.e2e-evidence['"]/.test(line)) {
      if (inTemplate[i]) return; // spawned-script source or fixture text.
      if (/mkdirSync\('\.temp|writeFileSync\('\.temp/.test(line)) return; // single-line stub source.
      if (/tmpdir|TMPDIR|scratchParent/.test(line)) return;
      // Exclusion / skip-dir sets are names, not roots.
      if (/new Set\(|SKIP_DIRS|skipDir|continue;|\.map\(/.test(line)) return;
      // Env / arg fallbacks: the `.temp` path is the operator-overridable default.
      if (/\?\?|\|\||outIdx|evidenceArg|TAMDOMA_|process\.env\./.test(line)) {
        push('overridable-root', 'review');
        return;
      }
      const ctx = lines.slice(Math.max(0, i - 2), i + 3).join('\n');
      if (/expect\(|\.toBe|\.toContain|assert/.test(ctx)) return;
      const { token, bare } = anchorOf(line);
      if (bare && !/join|resolve|mkdtemp|mkdir|write|output/.test(line)) {
        push('temp-literal', 'review');
        return;
      }
      const cls = classifyAnchor(token, bare, bindings, line);
      if (cls !== 'checkout') {
        if (cls === 'review') push('unresolved-root', 'review');
        return;
      }
      // Config keys (artifactDir:, output:,) are values, not roots.
      if (/^\s*[a-zA-Z_$][\w$]*\s*:/.test(trimmed)) {
        push('config-value', 'review');
        return;
      }
      // Checkout-anchored. A write on the same line is a direct violation; a
      // plain `const ID =` declaration is staged for write-target lookup.
      const declM = line.match(/(?:const|let)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(?:await\s+)?(?:path\.)?(?:join|resolve|mkdtemp|mkdtempSync)\(/);
      if (declM) {
        candidates.push({ id: declM[1], i, line });
        return;
      }
      push('checkout-anchored-root', WRITE_VERB.test(line) ? 'violation' : 'review');
      return;
    }

    // Playwright --output under the committed tree.
    const outM = line.match(/--output[=\s]+(\S+)/);
    if (outM && !inTemplate[i]) {
      const target = outM[1].replace(/['"`]/g, '');
      if (/\$\{?\w+\}?|tmpdir|TMPDIR|mktemp/.test(target)) return;
      if (target.startsWith('.claude/')) push('checkout-output-dir', 'violation');
      else if (/^test-results/.test(target)) {
        // A relative --output resolves against the spawn cwd: `cwd: X` or the argument after the args array.
        const cwdM = line.match(/cwd:\s*([A-Za-z_$][\w$.()]*)/) ?? line.match(/\]\s*,\s*([A-Za-z_$][\w$.()]*)/);
        const cls = cwdM ? classifyAnchor(cwdM[1], false, bindings, line) : 'checkout';
        if (cls === 'checkout') push('checkout-output-dir', 'violation');
        else if (cls === 'review') push('unresolved-output-dir', 'review');
      }
    }
  });

  // A checkout-anchored `.temp`-family path declaration is itself the defect:
  // test-run scratch has no legitimate anchor inside the checkout.
  for (const cand of candidates) {
    findings.push({
      file,
      line: cand.i + 1,
      text: cand.line.trim().slice(0, 150),
      kind: 'checkout-anchored-root',
      tier: 'violation',
    });
  }
  return findings;
};

describe('scratch-root inventory', () => {
  test('no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout', () => {
    const pkg = JSON.parse(read(path.join(ROOT, 'package.json'))) as { scripts: Record<string, string> };
    const entryFiles = new Set<string>();

    // hooks:selftest runs this whole directory.
    for (const f of walkDir(TEST_DIR)) entryFiles.add(f);

    // framework:verify:core -> leaf scripts -> entry files.
    const seed = scriptNames(read(RUN_CHANGED).split('\n').find((l) => l.includes('framework:verify:core')) ?? "'framework:verify:core'");
    const scripts = expandScripts(pkg.scripts, seed.length > 0 ? seed : ['framework:verify:core']);
    for (const cmd of Object.values(scripts)) {
      for (const f of entryFilesOf(cmd)) entryFiles.add(f);
    }

    const scanned = new Set<string>();
    for (const f of entryFiles) {
      if (!EXCLUDED(f)) localImports(f, scanned);
    }
    // Remove this audit file itself; its rules only mention `.temp` inside regex strings.
    scanned.delete(path.join(TEST_DIR, 'scratch-root-inventory.test.ts'));

    const violations: Finding[] = [];
    const review: Finding[] = [];
    for (const f of scanned) {
      const bindings = bindingClasses(read(f).split('\n'));
      for (const finding of scanFile(f, bindings)) {
        (finding.tier === 'violation' ? violations : review).push(finding);
      }
    }

    // package.json --output args are entry points, not files.
    for (const [name, cmd] of Object.entries(scripts)) {
      for (const m of cmd.matchAll(/--output[=\s]+(\S+)/g)) {
        const target = m[1].replace(/['"]/g, '');
        if (/\$\{?\w+\}?/.test(target)) continue; // env-pinned outputs are operator-owned.
        if (target.startsWith('.claude/')) {
          violations.push({ file: 'package.json', line: 0, text: `${name} ${m[0]}`, kind: 'checkout-output-dir', tier: 'violation' });
        }
      }
    }

    const fmt = (f: Finding): string => `${f.kind} ${path.relative(ROOT, f.file)}:${f.line} | ${f.text}`;
    const report = [
      `scanned ${scanned.size} files`,
      '--- violations ---',
      ...violations.map(fmt),
      '--- review (unresolved anchors, verify by hand) ---',
      ...review.map(fmt),
    ].join('\n');
    expect(violations.map(fmt).join('\n'), report).toBe('');
    // ~1.2s quiet; ~88s measured inside a saturated selftest lane.
  }, { timeout: 120000 });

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
});
