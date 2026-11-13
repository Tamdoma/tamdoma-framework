// Shared machinery for the recorded-fixture replay: stage the 04-content
// population plus a reconstituted contact evidence draft, extract the
// assembler's source closure per revision, and run the real assemble-page.ts
// subprocess on base and head. Plain module — the no-test-respawn guard
// forbids spawning test files, so both the criterion case and the cleanup
// regression call runReplay in-process.
import { spawnSync, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { load } from 'js-yaml';
import { rebuildSessionBodies } from '../../../workspaces/seo/satellite-network/lib/session-bodies';

const REPO_ROOT = join(import.meta.dir, '..', '..', '..', '..');
const FIXTURE_SITES = join(REPO_ROOT, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'sites');
const ASSEMBLE_REL = '.claude/skills/write-satellite-content/scripts/assemble-page.ts';
const BASE_REV = 'c660cdb05e64008553943247b36b8910a64e7198'; // leaf merge-base with main
const REPLAY_RELS = ['pages/contact.md', 'evidence/contact.json', 'weave-manifest.json'];
// The replayable slice: site-2 and site-4 contact pages carry no body-level
// h1, so the body_h1 finding gate (present on base and head) does not abort
// them. Site-1 and site-3 contact pages were recorded before that gate and
// carry an h1, so neither revision can re-assemble them.
const REPLAY_SITES = ['site-2', 'site-4'];

// The assembler's transitive local imports plus the data files it reads,
// copied per revision so the spawned assemble script runs against that
// revision's sources alone. The import closure is discovered inside the
// revision's own sources — a removed module still present at BASE_REV must
// stage with the base tree. node_modules is resolved from this repo's
// install.
function assembleClosure(rev: string): string[] {
  const readSource = (rel: string): string => rev === 'HEAD'
    ? readFileSync(join(REPO_ROOT, rel), 'utf8')
    : execFileSync('git', ['show', rev + ':' + rel], { cwd: REPO_ROOT, encoding: 'utf8' });
  const sourceExists = (rel: string): boolean => rev === 'HEAD'
    ? existsSync(join(REPO_ROOT, rel))
    : spawnSync('git', ['cat-file', '-e', rev + ':' + rel], { cwd: REPO_ROOT }).status === 0;
  const seen = new Set<string>();
  const queue = [ASSEMBLE_REL];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readSource(file);
    for (const match of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      const spec = match[1];
      if (!spec.startsWith('.')) continue;
      const resolved = join(file, '..', spec).replaceAll('\\', '/');
      for (const cand of [resolved, resolved + '.ts', join(resolved, 'index.ts')]) {
        if (sourceExists(cand) && cand.endsWith('.ts')) { queue.push(cand); break; }
      }
    }
  }
  return [...seen,
    '.claude/skills/write-satellite-content/data/page-brief.schema.json',
    '.claude/skills/write-satellite-content/data/page-evidence.schema.json',
    '.claude/skills/write-satellite-content/data/page-frontmatter.schema.json',
    '.claude/skills/write-satellite-content/data/weave-manifest.schema.json',
    '.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json',
    '.claude/skills/arch-differentiate-satellite-anatomy/data/providers.schema.json',
    '.claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json',
    '.claude/skills/write-network-link-plan/dilutors.schema.json',
    // topic-ownership.ts (in the closure from the lane on) reads its schema at import.
    ...['.claude/workspaces/seo/satellite-network/schemas/topic-ownership.schema.json'].filter(sourceExists)];
}

function stageSite(runRoot: string, site: string): string {
  const srcDir = join(FIXTURE_SITES, site, '04-content');
  const dest = join(runRoot, 'sites', site, '04-content');
  cpSync(srcDir, dest, { recursive: true });
  rebuildSessionBodies(dest);
  const manifest = JSON.parse(readFileSync(join(dest, 'weave-manifest.json'), 'utf8')) as {
    pages: { slug: string; generation: Record<string, unknown>; anchor_judgments: Record<string, unknown>[] }[];
  };
  const row = manifest.pages.find((page) => page.slug === 'contact')!;
  const frontmatter = (readFileSync(join(dest, 'pages', 'contact.md'), 'utf8').match(/^---\n([\s\S]*?)\n---\n/) ?? [])[1] ?? '';
  const metaDescription = (load(frontmatter) as Record<string, unknown>).meta_description;
  mkdirSync(join(dest, 'evidence'), { recursive: true });
  writeFileSync(
    join(dest, 'evidence', 'contact.json'),
    JSON.stringify({
      _schema_version: '1.0.0',
      slug: 'contact',
      meta_description: metaDescription,
      anchor_judgments_body_sha256: row.generation.body_sha256 as string,
      anchor_judgments: row.anchor_judgments,
      claim_bindings: [],
      applied_ideas: [],
      session_id: row.generation.session_id,
      tool_use_id: row.generation.tool_use_id,
    }, null, 2) + '\n',
  );
  return dest;
}

// Runs the replay under an mkdtemp root (inside `tempParent` when given) and
// removes the root in finally, success or failure. `bunBin` names the spawned
// executable so a caller can force a mid-replay failure (a nonexistent binary
// never resolves) while extraction and staging still run. Throws naming the
// revision and site when an assemble run exits non-zero; returns every file
// the two revisions emitted keyed `site/rel`.
export function runReplay(tempParent?: string, bunBin = 'bun'): Map<string, Map<string, string>> {
  const root = realpathSync(mkdtempSync(join(tempParent ?? tmpdir(), 'optional-ids-replay-')));
  try {
    const revisions = [BASE_REV, 'HEAD'] as const;
    const outputs = new Map<string, Map<string, string>>();
    for (const rev of revisions) {
      const tree = join(root, rev === 'HEAD' ? 'head' : 'base');
      mkdirSync(tree, { recursive: true });
      for (const rel of assembleClosure(rev)) {
        const content = rev === 'HEAD'
          ? readFileSync(join(REPO_ROOT, rel), 'utf8')
          : execFileSync('git', ['show', rev + ':' + rel], { cwd: REPO_ROOT, encoding: 'utf8' });
        const target = join(tree, rel);
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, content);
      }
      symlinkSync(join(REPO_ROOT, 'node_modules'), join(tree, 'node_modules'), 'dir');
      const files = new Map<string, string>();
      for (const site of REPLAY_SITES) {
        const contentDir = stageSite(tree, site);
        const proc = spawnSync(bunBin, [join(tree, ASSEMBLE_REL), join(contentDir, 'briefs', 'contact.json'), join(contentDir, 'bodies', 'contact.body.md')], { encoding: 'utf8', cwd: tree });
        if (proc.status !== 0) {
          throw new Error(rev + ' ' + site + ' assemble failed: ' + proc.stdout + proc.stderr);
        }
        for (const rel of REPLAY_RELS) {
          files.set(site + '/' + rel, readFileSync(join(contentDir, rel), 'utf8'));
        }
      }
      outputs.set(rev, files);
    }
    return outputs;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export { BASE_REV, REPLAY_RELS };
