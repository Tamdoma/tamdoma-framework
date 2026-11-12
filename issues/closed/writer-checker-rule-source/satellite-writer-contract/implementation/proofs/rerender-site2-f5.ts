// Criterion-10 substitute proof (review F5, corrected): one self-contained
// pass that runs BOTH cases through the same real comparisons and exits
// non-zero unless the deliberate break is rejected AND the restored
// recording is accepted.
//  1. rebuild the staged consumer tree with the real producers
//     (buildFixtureSites), copy committed variant/favicon assignments,
//     re-apply the coverage append;
//  2. BREAK: inject a marker line into staged home.md, render through
//     runFrozenBundle 1.11.3 — the content input hash must differ from
//     committed AND the rendered dist must differ from committed dist;
//  3. RESTORE: put back the file, re-render — dist must equal committed
//     dist byte-for-byte and every input-hash key must MATCH.
import { execSync } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO = '/home/ivan/.akrogon/worktrees/framework/satellite-writer-contract';
const RUN_ROOT = '/tmp/site2-rerender4';
const VERSION = '1.11.3';
const COMMITTED_SITE = join(REPO, '.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2');
const BREAK_MARKER = 'The deliberate F5 break sentence proves the comparisons reject wrong input.';

function fail(message: string): never {
  throw new Error('[f5-proof] ' + message);
}

const ctx = await import(join(REPO, '.claude/skills/dev-render-satellite/test/fixture-ctx.ts'));
const rec = await import(join(REPO, '.claude/skills/dev-render-satellite/scripts/render-sites.ts'));
const fbi = await import(join(REPO, '.claude/skills/_shared/libraries/frozen-bundle-inputs.ts'));
const buildRecord = await import(join(REPO, '.claude/skills/_shared/libraries/build-record.ts'));

rmSync(RUN_ROOT, { recursive: true, force: true });
mkdirSync(RUN_ROOT, { recursive: true });
const run = ctx.makeRunRoot(RUN_ROOT);
ctx.linkOrSandboxClaude(run, REPO, null);
const versionDir = join(REPO, '.claude/skills/dev-render-satellite/renderers', VERSION);
const halts = readFileSync(join(versionDir, 'render.js'), 'utf8').includes('BODY_H1_PRESENT');
await ctx.buildFixtureSites(run, REPO, ['site-1', 'site-2', 'site-3', 'site-4'], halts, false);
const siteRoot = join(run.artifactRoot, 'site-2');
const buildDir = join(siteRoot, '07-build');
mkdirSync(buildDir, { recursive: true });
for (const f of ['variant-assignment.json', 'favicon-assignment.json']) {
  const src = join(COMMITTED_SITE, '07-build', f);
  if (existsSync(src)) copyFileSync(src, join(buildDir, f));
}
ctx.coverSiteLinkGraph(run, ['site-2']);

const committed = JSON.parse(readFileSync(join(COMMITTED_SITE, '07-build/build-record.json'), 'utf8'));
const committedDist = join(COMMITTED_SITE, '07-build/dist');
const homePath = join(siteRoot, '04-content/pages/home.md');
const homeClean = readFileSync(homePath, 'utf8');
const fav = join(committedDist, 'favicon.png');

async function renderSite(): Promise<string> {
  const staged = fbi.stagePersonasFor(versionDir, [siteRoot]);
  try {
    const sitemap = JSON.parse(readFileSync(join(siteRoot, '03-ia/sitemap.json'), 'utf8')) as { seed?: string };
    const out = await rec.runFrozenBundle(VERSION, rec.versionDirFor(VERSION, 'site-2'), 'site-2', siteRoot, 'https://tucsonplumbingscout.example', sitemap.seed ?? 'site-2');
    return out.distDir;
  } finally {
    for (const [file, raw] of staged) writeFileSync(file, raw);
  }
}

function diffStatus(a: string, b: string): number {
  return execSync(`diff -r --brief ${JSON.stringify(a)} ${JSON.stringify(b)}; echo -n $?`, { encoding: 'utf8' }).trim().split('\n').pop() === '0' ? 0 : 1;
}

// --- break case: same frozen render + same comparisons must reject it ---
appendFileSync(homePath, `\n${BREAK_MARKER}\n`);
const brokenHashes = await buildRecord.currentBuildInputHashes(siteRoot);
const brokenDist = await renderSite();
if (existsSync(fav)) copyFileSync(fav, join(brokenDist, 'favicon.png'));
if (brokenHashes.content === committed.input_hashes.content) {
  fail('break rejected nowhere: content input hash still equals committed');
}
const breakDiff = diffStatus(brokenDist, committedDist);
if (breakDiff === 0) {
  fail('break produced a dist identical to committed — comparison failed to reject');
}
console.log(`BREAK rejected: content hash ${brokenHashes.content.slice(0, 12)} != committed ${committed.input_hashes.content.slice(0, 12)}; dist diff nonzero on the real frozen render`);
writeFileSync(homePath, homeClean);

// --- restored case: same comparisons must accept ---
const restoredDist = await renderSite();
if (existsSync(fav)) copyFileSync(fav, join(restoredDist, 'favicon.png'));
const restoredDiff = diffStatus(restoredDist, committedDist);
if (restoredDiff !== 0) {
  const detail = execSync(`diff -r --brief ${JSON.stringify(restoredDist)} ${JSON.stringify(committedDist)} || true`, { encoding: 'utf8' });
  fail('restored dist differs from committed:\n' + detail);
}
const hashes = await buildRecord.currentBuildInputHashes(siteRoot);
for (const [k, v] of Object.entries(hashes)) {
  const prev = (committed.input_hashes as Record<string, string>)[k];
  if (prev !== v) fail(`input hash ${k} differs on the restored case: ${v} != committed ${prev}`);
  console.log(`MATCH ${k}`);
}
console.log('RESTORED accepted: staged dist identical to committed dist; all input-hash keys match');
console.log(`base=${execSync('git -C ' + REPO + ' merge-base HEAD origin/main', { encoding: 'utf8' }).trim()} head=${execSync('git -C ' + REPO + ' rev-parse HEAD', { encoding: 'utf8' }).trim()}`);
