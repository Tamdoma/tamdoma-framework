// Review repro 2: two-swap repair assembly checks only the first swap.
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WT = '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch';
const SK = WT + '/.claude/skills/write-satellite-content/scripts';
const root = mkdtempSync(join(tmpdir(), 'review-repro2-'));
const C = join(root, 'site-1/04-content');
for (const d of [C + '/briefs', C + '/bodies', C + '/evidence', C + '/pages']) mkdirSync(d, { recursive: true });

const m = await import(SK + '/content-weaver-contract.ts');
const OLD1 = 'https://old.example/one';
const NEW1 = 'https://new.example/one';
const OLD2 = 'https://old.example/two';
const NEW2 = 'https://new.example/two';

// Published body links both replace_urls; worker fixes only the FIRST.
const published = 'See [Guide One](' + OLD1 + ') and [Guide Two](' + OLD2 + ') for details.\n';
const partial = 'See [Fresh One](' + NEW1 + ') and [Guide Two](' + OLD2 + ') for details.\n';
const brief = { _schema_version: '1.0.0', site_id: 'site-1', slug: 'page-8', page_kind: 'article', url_path: '/page-8', title: 'Page 8', schema_payload_path: '02-schema/schema.json', client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Co', position: 'footer' }, dilutors: [], proper_noun_allowlist: ['Client Co', 'Tucson'], banned_tokens: ['delve'], provider_context: null,
  update: { cycle_id: 'cycle-1', bound_body_sha256: null, ideas: [
    { idea: { kind: 'dilutor_refresh', idea_id: 'd1', replace_url: OLD1, candidate_urls: [NEW1] }, outcome: { status: 'applied', slugs: ['page-8'], dilutor_url: NEW1 }, planned_slug: null },
    { idea: { kind: 'dilutor_refresh', idea_id: 'd2', replace_url: OLD2, candidate_urls: [NEW2] }, outcome: { status: 'applied', slugs: ['page-8'], dilutor_url: NEW2 }, planned_slug: null },
  ], sources: [{ slug: 'page-8', body_sha256: m.sha256(published), body: published }] } };
writeFileSync(C + '/briefs/page-8.json', JSON.stringify(brief));
writeFileSync(C + '/bodies/page-8.body.md', partial);
const finalBody = '\n' + partial;
const J = (a: string, u: string) => ({ anchor_text: a, target_url: u, verdict: 'YES', rationale: 'fits', session_id: 's', tool_use_id: 't' });
writeFileSync(C + '/evidence/page-8.json', JSON.stringify({ _schema_version: '1.0.0', slug: 'page-8', meta_description: 'Notes.', anchor_judgments_body_sha256: m.sha256(finalBody), anchor_judgments: [J('Fresh One', NEW1), J('Guide Two', OLD2)], applied_ideas: [], session_id: 's', tool_use_id: 't' }));
// On-disk page holds the published (pre-repair) body.
writeFileSync(C + '/pages/page-8.md', m.serializeMarkdownDocument({ slug: 'page-8', kind: 'article', _schema_version: '2.0.0', title: 'Page 8', meta_description: 'Notes.', schema_payload_path: '02-schema/schema.json', url_path: '/page-8', _weaver_seed: 's', _weaver_skill_version: '1.0.0', _weave_run_id: 'r' }, published));

const p = Bun.spawnSync({ cmd: [process.execPath, SK + '/assemble-page.ts', C + '/briefs/page-8.json', C + '/bodies/page-8.body.md'], stdout: 'pipe', stderr: 'pipe' });
console.log('assembly exit:', p.exitCode);
console.log((p.stdout.toString() + p.stderr.toString()).trim().slice(0, 300));
console.log('residual OLD2 links in written page:', (p.exitCode === 0) ? (await (async () => {
  const written = m.parseMarkdownDocument((await import('node:fs')).readFileSync(C + '/pages/page-8.md', 'utf8')).body;
  return m.bodyLinks(written).filter((l: { target_url: string }) => l.target_url === OLD2).length;
})()) : 'n/a (refused)');
