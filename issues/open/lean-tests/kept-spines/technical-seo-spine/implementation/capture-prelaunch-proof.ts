// F2 proof harness: exercises capture.ts's real pre-launch sequence
// (replay consumer build from HEAD, lease clear, workspace sentinel,
// crawl fixture staging, purge, handoff materialization) without the
// paid launchSkillSession step. Constants mirror capture.ts verbatim.
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { createReplayConsumer } from '/home/ivan/.akrogon/worktrees/framework/technical-seo-spine/.claude/workflow/scripts/lib/satellite-replay-consumer';
import { extractFrontmatter } from '/home/ivan/.akrogon/worktrees/framework/technical-seo-spine/.claude/hooks/infrastructure/frontmatter-utils';

const ROOT = '/home/ivan/.akrogon/worktrees/framework/technical-seo-spine';
const SKILL = 'test-audit-technical-seo';
const SITE_SLUG = 'mdconsultingny-com';
const CRAWL_ID = '2026.08.11.04.53.58';
const CRAWL_SOURCE = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'technical-seo-crawl', SITE_SLUG);
const SCRATCH_DIR = '.temp/pack-selection-capture';
const MANIFEST_REL = SCRATCH_DIR + '/crawl/' + SITE_SLUG + '/crawls/' + CRAWL_ID + '/manifest.json';
const CONSUMER_PURGE = [
  '.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts',
  '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection',
];

function copyDir(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-selection-proof-'));
const failures: string[] = [];
try {
  const consumer = await createReplayConsumer(evidenceDir, { root: ROOT });
  console.log('PASS consumer built from HEAD, revision', consumer.revision);

  fs.rmSync(path.join(consumer.root, '.spec', 'orchestrator', 'session-lease.json'), { force: true });
  const stateMd = path.join(consumer.root, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(stateMd), { recursive: true });
  fs.writeFileSync(stateMd, '---\nworkspace: seo\n---\n');
  console.log('PASS workspace sentinel written');

  copyDir(CRAWL_SOURCE, path.join(consumer.root, SCRATCH_DIR, 'crawl', SITE_SLUG));
  const stagedManifest = path.join(consumer.root, MANIFEST_REL);
  if (!fs.existsSync(stagedManifest)) failures.push('staged manifest missing: ' + stagedManifest);
  else {
    const m = JSON.parse(fs.readFileSync(stagedManifest, 'utf8')) as { files: Array<{ name: string }> };
    const missing = m.files.filter((f) => !fs.existsSync(path.join(path.dirname(stagedManifest), 'raw', f.name)));
    if (missing.length > 0) failures.push('staged raw files missing: ' + missing.map((f) => f.name).join(','));
    else console.log('PASS crawl fixture staged, all', m.files.length, 'manifest raw files present (incl. full all_inlinks/all_outlinks)');
  }

  // capture.ts is the operator-run recapture driver in the worktree; the
  // consumer archive deliberately excludes recordings (CONSUMER_EXCLUDED_DIRS),
  // and CONSUMER_PURGE removes them again for belt-and-braces. The recapture
  // invariant is that the command path exists in the worktree.
  const captureScript = path.join(ROOT, '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/scripts/capture.ts');
  if (!fs.existsSync(captureScript)) failures.push('capture.ts absent from worktree — README recapture command would not exist');
  else console.log('PASS capture.ts present at the README recapture command path');

  for (const rel of CONSUMER_PURGE) fs.rmSync(path.join(consumer.root, rel), { recursive: true, force: true });
  if (fs.existsSync(path.join(consumer.root, '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection'))) failures.push('purge incomplete');
  else console.log('PASS purge removed the recording tree (designed consumer-contamination guard)');

  const skillMd = fs.readFileSync(path.join(consumer.root, '.claude', 'skills', SKILL, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(skillMd) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== 'string' || typeof fm.effort !== 'string') failures.push('skillPin would fail');
  else console.log('PASS skillPin reads model', fm.model, 'effort', fm.effort);

  console.log(failures.length === 0 ? 'PROOF PASS: every pre-launch step of capture.ts succeeds on this worktree HEAD' : 'PROOF FAIL: ' + failures.join('; '));
} catch (error) {
  console.log('PROOF FAIL: consumer build threw:', error instanceof Error ? error.message : error);
  failures.push('build');
} finally {
  fs.rmSync(evidenceDir, { recursive: true, force: true });
}
process.exit(failures.length === 0 ? 0 : 1);
