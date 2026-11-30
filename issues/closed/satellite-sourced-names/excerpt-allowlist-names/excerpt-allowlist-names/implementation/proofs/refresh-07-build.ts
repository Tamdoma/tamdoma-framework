// U3 refresh: stage the fixture network from REPO's committed tree with the real
// producers, render each site through runFrozenBundle at its recorded pin, and
// either compare to REPO's committed 07-build (check) or write it back (write).
import { execSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const [REPO, MODE, RUN_ROOT] = process.argv.slice(2) as [string, 'check' | 'write', string];
const SITES = ['site-1', 'site-2', 'site-3', 'site-4'];
const FIX = join(REPO, '.claude/workspaces/seo/satellite-network/test/fixture-network/sites');
const ctx = await import(join(REPO, '.claude/skills/dev-render-satellite/test/fixture-ctx.ts'));
const rec = await import(join(REPO, '.claude/skills/dev-render-satellite/scripts/render-sites.ts'));
const fbi = await import(join(REPO, '.claude/skills/_shared/libraries/frozen-bundle-inputs.ts'));
const br = await import(join(REPO, '.claude/skills/_shared/libraries/build-record.ts'));
const th = await import(join(REPO, '.claude/skills/_shared/libraries/tree-hash.ts'));

rmSync(RUN_ROOT, { recursive: true, force: true });
mkdirSync(RUN_ROOT, { recursive: true });
const run = ctx.makeRunRoot(RUN_ROOT);
ctx.linkOrSandboxClaude(run, REPO, null);
const versions = new Set(SITES.map((s) => JSON.parse(readFileSync(join(FIX, s, '07-build/build-record.json'), 'utf8')).renderer_version as string));
if (versions.size !== 1) throw new Error('mixed renderer pins: ' + [...versions].join(','));
const VERSION = [...versions][0] as string;
const versionDir = join(REPO, '.claude/skills/dev-render-satellite/renderers', VERSION);
const halts = readFileSync(join(versionDir, 'render.js'), 'utf8').includes('BODY_H1_PRESENT');
await ctx.buildFixtureSites(run, REPO, SITES, halts, false);
for (const s of SITES) {
  const buildDir = join(run.artifactRoot, s, '07-build');
  mkdirSync(buildDir, { recursive: true });
  for (const f of ['variant-assignment.json', 'favicon-assignment.json']) {
    const src = join(FIX, s, '07-build', f);
    if (existsSync(src)) copyFileSync(src, join(buildDir, f));
  }
}
ctx.coverSiteLinkGraph(run, SITES);
// Each committed build record names the chrome input it was rendered over
// (canned staging labels or the recorded chrome.json); keep that input per site.
for (const s of SITES) {
  const siteRoot = join(run.artifactRoot, s);
  const want = JSON.parse(readFileSync(join(FIX, s, '07-build/build-record.json'), 'utf8')).input_hashes.chrome;
  if ((await br.currentBuildInputHashes(siteRoot)).chrome !== want) {
    copyFileSync(join(FIX, s, '04-content/chrome.json'), join(siteRoot, '04-content/chrome.json'));
    if ((await br.currentBuildInputHashes(siteRoot)).chrome !== want) throw new Error(s + ': neither canned nor recorded chrome matches the committed chrome input');
    console.log(JSON.stringify({ site: s, chrome: 'recorded' }));
  } else console.log(JSON.stringify({ site: s, chrome: 'canned' }));
}

let bad = 0;
for (const s of SITES) {
  const siteRoot = join(run.artifactRoot, s);
  const committed = JSON.parse(readFileSync(join(FIX, s, '07-build/build-record.json'), 'utf8'));
  const staged = fbi.stagePersonasFor(versionDir, [siteRoot]);
  let distDir: string;
  try {
    const sitemap = JSON.parse(readFileSync(join(siteRoot, '03-ia/sitemap.json'), 'utf8')) as { seed?: string };
    distDir = (await rec.runFrozenBundle(VERSION, rec.versionDirFor(VERSION, s), s, siteRoot, committed.site_url, sitemap.seed ?? s)).distDir;
  } finally {
    for (const [file, raw] of staged) (await import('node:fs')).writeFileSync(file, raw);
  }
  const fav = join(FIX, s, '07-build/dist/favicon.png');
  if (existsSync(fav)) copyFileSync(fav, join(distDir, 'favicon.png'));
  const hashes = await br.currentBuildInputHashes(siteRoot);
  const distHash: string = await th.treeHash(distDir, []);
  const diff = execSync(`diff -r --brief ${JSON.stringify(distDir)} ${JSON.stringify(join(FIX, s, '07-build/dist'))} || true`, { encoding: 'utf8' }).trim();
  const keyDiff = Object.keys(hashes).filter((k) => hashes[k] !== committed.input_hashes[k]);
  console.log(JSON.stringify({ site: s, version: VERSION, dist_diff_lines: diff ? diff.split('\n').length : 0, input_hash_keys_differing: keyDiff, dist_hash_matches: distHash === committed.dist_tree_hash }));
  if (MODE === 'check' && (diff || keyDiff.length || distHash !== committed.dist_tree_hash)) { bad += 1; if (diff) console.log(diff.split('\n').slice(0, 10).join('\n')); }
  if (MODE === 'write') {
    rmSync(join(FIX, s, '07-build/dist'), { recursive: true, force: true });
    cpSync(distDir, join(FIX, s, '07-build/dist'), { recursive: true });
    // 870fb05087 removed built_at from the build-record schema; the committed
    // records predate it, so the rewrite drops the key exactly as
    // render-sites.ts's own record shape does.
    const { built_at: _dropped, ...recordShape } = committed as Record<string, unknown>;
    await br.writeBuildRecord(join(FIX, s), { ...recordShape, input_hashes: hashes, dist_tree_hash: distHash });
  }
}
if (bad) { console.log(`CHECK FAIL: ${bad} site(s) differ`); process.exit(1); }
console.log(MODE === 'check' ? 'CHECK OK: staged render reproduces committed 07-build' : 'WRITE done');
