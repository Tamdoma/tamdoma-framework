import { test, expect, beforeAll, afterAll } from 'bun:test';
import { spawnSync } from 'child_process';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';

/**
 * select-mockup.ts import coverage: outside-path dependency-closure copy into
 * <mockups>/imported/<slug>-<hash8>/ (nested CSS url(), module import,
 * root-absolute ref, ?/# kept verbatim), unresolved-file abort leaving the
 * prior selection and the mockups dir byte-identical, non-local refs ignored,
 * in-dir refusal, and re-import reuse.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'selection-import-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const SELECT_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/select-mockup.ts');
const ROOT_STATE = path.join(TEST_SPEC_ROOT, 'orchestrator', 'state.md');
const WS_STATE = path.join(TEST_SPEC_ROOT, 'workspaces', 'website', 'orchestrator', 'state.md');
const MOCKUPS_DIR = path.join(TEST_SPEC_ROOT, 'workspaces', 'website', 'deliverables', 'design', 'mockups', 'fixture-site');
const OUTSIDE_ROOT = path.join(TEMP_ROOT, 'outside-site');
const OUTSIDE_BROKEN = path.join(TEMP_ROOT, 'outside-broken');
const OUTSIDE_REMOTE = path.join(TEMP_ROOT, 'outside-remote');
const OUTSIDE_NAV = path.join(TEMP_ROOT, 'outside-nav');
const OUTSIDE_SYMLINK = path.join(TEMP_ROOT, 'outside-symlink');
const RECORDED_CASES = path.join(SOURCE_ROOT, '.claude/workflow/scripts/recordings/variant-count-proofs/cases');

function childEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: TEMP_ROOT,
    TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT
  };
}

function runImport(outsidePath: string, sourceRoot: string, words = 'imported pick', variantsDir = MOCKUPS_DIR) {
  const args = ['import', outsidePath, '--source-root', sourceRoot, '--words', words];
  if (variantsDir !== '') args.push('--variants-dir', variantsDir);
  return spawnSync('bun', [SELECT_CLI, ...args], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
}

function runSelect(artifact: string, words = 'select pick') {
  return spawnSync('bun', [SELECT_CLI, 'select', artifact, '--words', words, '--variants-dir', MOCKUPS_DIR], {
    env: childEnv(),
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
}

const BASE_FRONTMATTER = [
  'mode: blueprint',
  'blueprint: local-business-website',
  'phase: mockups',
  'current_phase_index: 4',
  'phase_entered_at: 1000',
  'selected_artifact_path: null',
  'selected_artifact_hash: null',
  'selection_log: []'
].join(String.fromCharCode(10));

function seedWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE), { recursive: true });
  fs.writeFileSync(ROOT_STATE, '---' + String.fromCharCode(10) + 'workspace: website' + String.fromCharCode(10) + '---' + String.fromCharCode(10));
  fs.mkdirSync(path.dirname(WS_STATE), { recursive: true });
  fs.writeFileSync(WS_STATE, '---' + String.fromCharCode(10) + BASE_FRONTMATTER + String.fromCharCode(10) + '---' + String.fromCharCode(10) + '# state' + String.fromCharCode(10));
}

function seedMockups(): void {
  fs.mkdirSync(MOCKUPS_DIR, { recursive: true });
  fs.writeFileSync(path.join(MOCKUPS_DIR, 'variant-01-warm.html'), '<html><body>warm</body></html>');
}

function writeOutside(root: string, files: Record<string, string>): void {
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
}

function seedOutside(): void {
  writeOutside(OUTSIDE_ROOT, {
    'index.html': [
      '<html><head>',
      '<link rel="stylesheet" href="css/main.css?v=2#frag">',
      '<link rel="stylesheet" href="https://cdn.example.com/lib.css">',
      '<script src="js/app.js"></script>',
      '<script src="//cdn.example.com/sdk.js"></script>',
      '<style>body { background: url(/assets/bg.png); }</style>',
      '</head><body>',
      '<img src="assets/hero.png">',
      '<img srcset="assets/tiny.png 1x, assets/hero.png 2x">',
      '<img src="data:image/png;base64,AAAA">',
      '<a href="#section">jump</a>',
      '<a href="mailto:a@b.c">mail</a>',
      '<a href="tel:+1555">call</a>',
      '<a href="https://example.com/x">remote</a>',
      '</body></html>'
    ].join('\n'),
    'css/main.css': [
      '@import url("nested/more.css");',
      'body { background-image: url("../img/bg.png?w=1"); }',
      'x { background: url(data:image/svg+xml;base64,AA); }'
    ].join('\n'),
    'css/nested/more.css': 'more { font: serif; }',
    'img/bg.png': 'png-bytes',
    'js/app.js': [
      'import "./util.js";',
      'import { x } from "./lib.js";',
      'const m = import("./dyn.js");',
      'import type { t } from "./types.js";',
      'import "bare-specifier";',
      'import "https://cdn.example.com/mod.js";',
      'export * from "./re-export.js";'
    ].join('\n'),
    'js/util.js': 'export const u = 1;',
    'js/lib.js': 'import "../deep/leaf.css"; export const x = 1;',
    'js/dyn.js': 'export default 2;',
    'js/types.js': 'export type t = number;',
    'js/re-export.js': 'export const r = 1;',
    'deep/leaf.css': 'deep { color: red; }',
    'assets/hero.png': 'hero-bytes',
    'assets/tiny.png': 'tiny-bytes',
    'assets/bg.png': 'bg-bytes'
  });
  writeOutside(OUTSIDE_BROKEN, {
    'broken.html': '<html><body><img src="assets/missing.png"><img src="ok.png"></body></html>',
    'ok.png': 'ok-bytes'
  });
  writeOutside(OUTSIDE_REMOTE, {
    'remote.html': [
      '<html><body>',
      '<img src="https://cdn.example.com/a.png">',
      '<img src="//cdn.example.com/b.png">',
      '<img src="data:image/png;base64,AAAA">',
      '<a href="#top">top</a>',
      '<a href="mailto:x@y.z">x</a>',
      '<a href="tel:+1">t</a>',
      '<script>import("https://cdn.example.com/m.js")</script>',
      '</body></html>'
    ].join('\n'),
    'escape.html': '<html><body><img src="../escape.png"></body></html>',
    'escape.png': 'escape-bytes'
  });
  writeOutside(OUTSIDE_NAV, {
    'nav.html': [
      '<html><head>',
      '<base href="./">',
      '<link rel="canonical" href="./">',
      '<link rel="alternate" href="pages/alt.html">',
      '<link href="css/nav.css">',
      '<link rel="icon" href="assets/icon.png">',
      '<script src="js/nav.js"></script>',
      '<style>a { background: url(assets/dot.png); }</style>',
      '</head><body>',
      '<a href="./">self</a>',
      '<a href="pages/about.html">about</a>',
      '<a href="/top/">root-absolute page</a>',
      '<a href="https://example.com/x">remote</a>',
      '<a href="#frag">frag</a>',
      '<a href="mailto:a@b.c">mail</a>',
      '<form action="search"></form>',
      '<form action="team/staff.html"></form>',
      '<img src="assets/pic.png" srcset="assets/pic.png 1x, assets/pic2x.png 2x">',
      '<img src="/assets/pic.png">',
      '<img src="data/ext">',
      '<video poster="assets/poster.png"></video>',
      '</body></html>'
    ].join('\n'),
    'css/nav.css': 'a { background-image: url("../assets/css-bg.png"); }',
    'js/nav.js': 'import "./nav-dep.js";',
    'js/nav-dep.js': 'export const nd = 1;',
    'assets/icon.png': 'icon-bytes',
    'assets/dot.png': 'dot-bytes',
    'assets/css-bg.png': 'css-bg-bytes',
    'assets/pic.png': 'pic-bytes',
    'assets/pic2x.png': 'pic2x-bytes',
    'assets/poster.png': 'poster-bytes',
    'data/ext': 'extensionless-bytes'
  });
  writeOutside(OUTSIDE_SYMLINK, {
    's.html': '<html><body><img src="link.png"></body></html>'
  });
  fs.symlinkSync(path.join(OUTSIDE_NAV, 'assets', 'pic.png'), path.join(OUTSIDE_SYMLINK, 'link.png'));

  // Recorded real producer output: the two generated variants plus their
  // referenced asset, and one copy with synthetic page links injected.
  for (const [dir, variant] of [
    ['one-design', 'variant-01-dark-editorial.html'],
    ['mini-blueprint', 'variant-03-counter-and-trade.html']
  ] as const) {
    const plan = path.join(RECORDED_CASES, dir, 'plan');
    const out = path.join(TEMP_ROOT, 'recorded-' + dir);
    fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
    fs.copyFileSync(path.join(plan, variant), path.join(out, variant));
    fs.copyFileSync(path.join(plan, 'assets', 'logo.svg'), path.join(out, 'assets', 'logo.svg'));
  }
  const oneDesign = path.join(TEMP_ROOT, 'recorded-one-design', 'variant-01-dark-editorial.html');
  fs.writeFileSync(
    path.join(TEMP_ROOT, 'recorded-one-design', 'variant-04-synthetic-links.html'),
    fs.readFileSync(oneDesign, 'utf8').replace(
      '</body>',
      '<a href="other-page.html">page</a><a href="./">self</a><link rel="canonical" href="./"></body>'
    )
  );
}

function stateFrontmatter(): Record<string, unknown> {
  const content = fs.readFileSync(WS_STATE, 'utf8');
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  return loadYaml(match![1]) as Record<string, unknown>;
}

/** Sorted rel:sha256 manifest of every file under dir ('' when dir is absent). */
function treeManifest(dir: string): string {
  if (!fs.existsSync(dir)) return '';
  const rows: string[] = [];
  const walk = (current: string): void => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const abs = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
      } else {
        rows.push(path.relative(dir, abs) + ':' + createHash('sha256').update(fs.readFileSync(abs)).digest('hex'));
      }
    }
  };
  walk(dir);
  return rows.sort().join('\n');
}

function importedDirs(): string[] {
  const dir = path.join(MOCKUPS_DIR, 'imported');
  return fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
}

function stageDirs(): string[] {
  return fs.readdirSync(MOCKUPS_DIR).filter((name) => name.startsWith('.stage-'));
}

function selectedPath(): string {
  return String(stateFrontmatter().selected_artifact_path);
}

beforeAll(() => {
  seedWorkspace();
  seedMockups();
  seedOutside();
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('import: copies the full dependency closure into imported/<slug>-<hash8>/ and selects it', () => {
  const before = runImport(path.join(OUTSIDE_ROOT, 'index.html'), OUTSIDE_ROOT);
  expect(before.status).toBe(0);
  expect(before.stdout + before.stderr).toContain('source imported');

  const dirs = importedDirs();
  expect(dirs.length).toBe(1);
  const snapshot = path.join(MOCKUPS_DIR, 'imported', dirs[0]);
  expect(dirs[0]).toMatch(/^index-[0-9a-f]{8}$/);

  const expected = [
    'index.html',
    'css/main.css',
    'css/nested/more.css',
    'img/bg.png',
    'js/app.js',
    'js/util.js',
    'js/lib.js',
    'js/dyn.js',
    'js/types.js',
    'js/re-export.js',
    'deep/leaf.css',
    'assets/hero.png',
    'assets/tiny.png',
    'assets/bg.png'
  ];
  const actual = treeManifest(snapshot).split('\n').map((row) => row.split(':')[0]);
  expect(actual).toEqual(expected.sort());

  // Source-root URLs map into the snapshot; query and fragment suffixes stay intact.
  const copiedHtml = fs.readFileSync(path.join(snapshot, 'index.html'), 'utf8');
  expect(copiedHtml).toBe(fs.readFileSync(path.join(OUTSIDE_ROOT, 'index.html'), 'utf8').replace('url(/assets/bg.png)', 'url(./assets/bg.png)'));
  expect(copiedHtml).toContain('css/main.css?v=2#frag');

  const fm = stateFrontmatter();
  const artifactRel = 'imported/' + dirs[0] + '/index.html';
  expect(fm.selected_artifact_path).toBe(
    '.spec/workspaces/website/deliverables/design/mockups/fixture-site/' + artifactRel
  );
  const expectedHash = createHash('sha256')
    .update(fs.readFileSync(path.join(snapshot, 'index.html')))
    .digest('hex');
  expect(fm.selected_artifact_hash).toBe(expectedHash);
  const log = fm.selection_log as Array<Record<string, unknown>>;
  expect(log.length).toBe(1);
  expect(log[0].source).toBe('imported');
  expect(log[0].words).toBe('imported pick');
  expect(stageDirs()).toEqual([]);
});

test('import: unresolved local ref aborts with state and mockups dir byte-identical', () => {
  const stateBefore = fs.readFileSync(WS_STATE, 'utf8');
  const manifestBefore = treeManifest(MOCKUPS_DIR);

  const r = runImport(path.join(OUTSIDE_BROKEN, 'broken.html'), OUTSIDE_BROKEN);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('SELECT_MOCKUP_IMPORT_UNRESOLVED');
  expect(r.stderr).toContain('assets/missing.png');

  expect(fs.readFileSync(WS_STATE, 'utf8')).toBe(stateBefore);
  expect(treeManifest(MOCKUPS_DIR)).toBe(manifestBefore);
  expect(stageDirs()).toEqual([]);
});

test('import: non-local refs never fail admission; escapes and in-dir paths refuse', () => {
  const remote = runImport(path.join(OUTSIDE_REMOTE, 'remote.html'), OUTSIDE_REMOTE);
  expect(remote.status).toBe(0);

  const stateBefore = fs.readFileSync(WS_STATE, 'utf8');
  const manifestBefore = treeManifest(MOCKUPS_DIR);

  const escapeRun = runImport(path.join(OUTSIDE_REMOTE, 'escape.html'), OUTSIDE_REMOTE);
  expect(escapeRun.status).toBe(1);
  expect(escapeRun.stderr).toContain('SELECT_MOCKUP_IMPORT_ESCAPE');

  const inside = runImport(path.join(MOCKUPS_DIR, 'variant-01-warm.html'), TEST_SPEC_ROOT);
  expect(inside.status).toBe(1);
  expect(inside.stderr).toContain('SELECT_MOCKUP_ALREADY_INSIDE');

  const missingEntry = runImport(path.join(OUTSIDE_REMOTE, 'nope.html'), OUTSIDE_REMOTE);
  expect(missingEntry.status).toBe(1);
  expect(missingEntry.stderr).toContain('SELECT_MOCKUP_ARTIFACT_MISSING');

  // The remote-only import succeeded (one log row); the three refusals
  // changed nothing.
  expect(fs.readFileSync(WS_STATE, 'utf8')).toBe(stateBefore);
  expect(treeManifest(MOCKUPS_DIR)).toBe(manifestBefore);
  const log = stateFrontmatter().selection_log as Array<Record<string, unknown>>;
  expect(log.length).toBe(2);
  expect(log[1].source).toBe('imported');
  expect(stageDirs()).toEqual([]);
});

test('import: re-running the same source reuses the identical snapshot dir', () => {
  const before = importedDirs();
  const second = runImport(path.join(OUTSIDE_ROOT, 'index.html'), OUTSIDE_ROOT, 'imported again');
  expect(second.status).toBe(0);
  const after = importedDirs();
  expect(after).toEqual(before);
  expect(selectedPath()).toContain('imported/index-');
  const log = stateFrontmatter().selection_log as Array<Record<string, unknown>>;
  expect(log[log.length - 1].words).toBe('imported again');
  expect(stageDirs()).toEqual([]);
});

test('import: the active-set reader reports operator provenance for actual writer output', (): void => {
  expect(runImport(path.join(OUTSIDE_ROOT, 'index.html'), OUTSIDE_ROOT).status).toBe(0);
  const result: ReturnType<typeof spawnSync> = spawnSync('bun', [path.join(SOURCE_ROOT, '.claude/skills/_shared/scripts/active-set.ts'), '--variants-dir', MOCKUPS_DIR, '--state', WS_STATE], { env: childEnv(), encoding: 'utf8' });
  expect(result.status).toBe(0);
  const active: { artifacts: Array<{ provenance: string }> } = JSON.parse(result.stdout) as { artifacts: Array<{ provenance: string }> };
  expect(active.artifacts.map((artifact): string => artifact.provenance)).toEqual(['operator']);
});

test('import: navigation refs are neither dependencies nor rewritten', (): void => {
  const r = runImport(path.join(OUTSIDE_NAV, 'nav.html'), OUTSIDE_NAV);
  expect(r.status).toBe(0);

  const dirs = importedDirs().filter((name) => name.startsWith('nav-'));
  expect(dirs.length).toBe(1);
  const snapshot = path.join(MOCKUPS_DIR, 'imported', dirs[0]);

  // Exactly the resource closure was copied; no navigation target was required.
  const expected = [
    'nav.html',
    'css/nav.css',
    'js/nav.js',
    'js/nav-dep.js',
    'assets/icon.png',
    'assets/dot.png',
    'assets/css-bg.png',
    'assets/pic.png',
    'assets/pic2x.png',
    'assets/poster.png',
    'data/ext'
  ];
  const actual = treeManifest(snapshot).split('\n').map((row) => row.split(':')[0]);
  expect(actual).toEqual(expected.sort());

  // Only the root-absolute resource ref was rewritten; every navigation
  // attribute survives verbatim.
  const source = fs.readFileSync(path.join(OUTSIDE_NAV, 'nav.html'), 'utf8');
  const copied = fs.readFileSync(path.join(snapshot, 'nav.html'), 'utf8');
  expect(copied).toBe(source.replace('src="/assets/pic.png"', 'src="./assets/pic.png"'));
  for (const keep of [
    'href="./"',
    'href="pages/about.html"',
    'href="pages/alt.html"',
    'href="/top/"',
    'action="search"',
    'action="team/staff.html"',
    'rel="canonical"',
  ]) expect(copied).toContain(keep);

  // The selection boundary admits the same file: rewriting and closure
  // classify every reference the same way.
  const sel = runSelect(path.join('imported', dirs[0], 'nav.html'));
  expect(sel.status).toBe(0);
});

test('import: deleting a referenced resource fails naming it; extensionless enters closure', (): void => {
  const ext = path.join(OUTSIDE_NAV, 'data', 'ext');
  const bytes = fs.readFileSync(ext, 'utf8');
  fs.rmSync(ext);
  const r1 = runImport(path.join(OUTSIDE_NAV, 'nav.html'), OUTSIDE_NAV, 'ext gone');
  expect(r1.status).toBe(1);
  expect(r1.stderr).toContain('data/ext');
  fs.writeFileSync(ext, bytes);

  const pic = path.join(OUTSIDE_NAV, 'assets', 'pic.png');
  const picBytes = fs.readFileSync(pic);
  fs.rmSync(pic);
  const r2 = runImport(path.join(OUTSIDE_NAV, 'nav.html'), OUTSIDE_NAV, 'pic gone');
  expect(r2.status).toBe(1);
  expect(r2.stderr).toContain('assets/pic.png');
  fs.writeFileSync(pic, picBytes);
});

test('import: a symlink escaping the root refuses with ESCAPE', (): void => {
  const r = runImport(path.join(OUTSIDE_SYMLINK, 's.html'), OUTSIDE_SYMLINK, 'symlink');
  expect(r.status).toBe(1);
  expect(r.stderr).toContain('SELECT_MOCKUP_IMPORT_ESCAPE');
});

test('import: recorded generated variants import and select', (): void => {
  const r1 = runImport(
    path.join(TEMP_ROOT, 'recorded-one-design', 'variant-01-dark-editorial.html'),
    path.join(TEMP_ROOT, 'recorded-one-design'),
    'recorded variant'
  );
  expect(r1.status).toBe(0);
  const d1 = importedDirs().filter((name) => name.startsWith('variant-01-dark-editorial-'));
  expect(d1.length).toBe(1);
  expect(runSelect(path.join('imported', d1[0], 'variant-01-dark-editorial.html')).status).toBe(0);

  const r2 = runImport(
    path.join(TEMP_ROOT, 'recorded-mini-blueprint', 'variant-03-counter-and-trade.html'),
    path.join(TEMP_ROOT, 'recorded-mini-blueprint'),
    'recorded variant'
  );
  expect(r2.status).toBe(0);
  const d2 = importedDirs().filter((name) => name.startsWith('variant-03-counter-and-trade-'));
  expect(d2.length).toBe(1);
  expect(runSelect(path.join('imported', d2[0], 'variant-03-counter-and-trade.html')).status).toBe(0);

  // Labeled synthetic: same generated page plus injected local page links —
  // still imports, and the page links are not copied into the snapshot.
  const r3 = runImport(
    path.join(TEMP_ROOT, 'recorded-one-design', 'variant-04-synthetic-links.html'),
    path.join(TEMP_ROOT, 'recorded-one-design'),
    'recorded variant with links'
  );
  expect(r3.status).toBe(0);
  const d3 = importedDirs().filter((name) => name.startsWith('variant-04-synthetic-links-'));
  expect(d3.length).toBe(1);
  expect(fs.existsSync(path.join(MOCKUPS_DIR, 'imported', d3[0], 'other-page.html'))).toBe(false);
});
