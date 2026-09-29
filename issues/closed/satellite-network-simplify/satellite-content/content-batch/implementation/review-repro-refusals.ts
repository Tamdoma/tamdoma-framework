// Review repro: refused client links and NO verdicts across finalize/verify.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WT = '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch';
const SK = WT + '/.claude/skills/write-satellite-content/scripts';
const root = mkdtempSync(join(tmpdir(), 'review-repro-'));
Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
const ART = join(root, 'seo/satellite-network/repro-net-2026-01');
const C = join(ART, 'site-1/04-content');
const CTL = join(root, '.spec/workspaces/seo/satellite-network/repro-net-2026-01');
for (const d of [C + '/briefs', C + '/bodies', C + '/evidence', C + '/pages', CTL]) mkdirSync(d, { recursive: true });
mkdirSync(join(root, '.claude/skills/_shared/constants'), { recursive: true });
writeFileSync(join(root, '.claude/skills/_shared/constants/batch-slot-pool.json'), '{"size":5}');

const m = await import(SK + '/content-weaver-contract.ts');
const env = { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: join(root, '.spec') } as Record<string, string>;
const run = (script: string, args: string[]) => {
  const p = Bun.spawnSync({ cmd: [process.execPath, script, ...args], cwd: root, env, stdout: 'pipe', stderr: 'pipe' });
  return { code: p.exitCode, out: p.stdout.toString() + p.stderr.toString() };
};

// ---- Case A: body-position client link refused by the worker ----
const briefA = { _schema_version: '1.0.0', site_id: 'site-1', slug: 'page-a', page_kind: 'article', url_path: '/page-a', title: 'Page A', schema_payload_path: '02-schema/schema.json', client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Co', position: 'body' }, dilutors: [], proper_noun_allowlist: ['Client Co', 'Tucson'], banned_tokens: ['delve'], provider_context: null };
writeFileSync(C + '/briefs/page-a.json', JSON.stringify(briefA));
const bodyA = 'Plain prose with no host sentence here.\n\nSecond paragraph stays simple.\n';
writeFileSync(C + '/bodies/page-a.body.md', bodyA);
const finalA = m.parseMarkdownDocument(m.serializeMarkdownDocument({ slug: 'page-a' }, bodyA)).body;
writeFileSync(C + '/evidence/page-a.json', JSON.stringify({ _schema_version: '1.0.0', slug: 'page-a', meta_description: 'Notes on A.', anchor_judgments_body_sha256: m.sha256(finalA), anchor_judgments: [], applied_ideas: [], session_id: 's', tool_use_id: 't', refusals: [{ page_slug: 'page-a', planned_anchor: 'Client Co', planned_position: 'body', planned_target_url: 'https://client.example/', reason: 'no_natural_host', candidate_section_excerpt: 'Plain prose', probe_response: null, weaver_recommended_action: 'Replan.' }] }));
const aAsm = run(SK + '/assemble-page.ts', [C + '/briefs/page-a.json', C + '/bodies/page-a.body.md']);
console.log('A assembly exit:', aAsm.code, aAsm.out.trim().slice(0, 60));

// ---- Case B: NO verdict on footer link ----
const briefB = { ...briefA, slug: 'page-b', title: 'Page B', client_link: { ...briefA.client_link, position: 'footer' } };
writeFileSync(C + '/briefs/page-b.json', JSON.stringify(briefB));
const bodyB = 'Plain prose for the second page here.\n\nSecond paragraph stays simple.\n';
writeFileSync(C + '/bodies/page-b.body.md', bodyB);
const injB = m.injectClientLink(bodyB, { slug: 'page-b', page_kind: 'article', client_link: briefB.client_link, cross_links: [] }).body;
const finalB = m.parseMarkdownDocument(m.serializeMarkdownDocument({ slug: 'page-b' }, injB)).body;
writeFileSync(C + '/evidence/page-b.json', JSON.stringify({ _schema_version: '1.0.0', slug: 'page-b', meta_description: 'Notes on B.', anchor_judgments_body_sha256: m.sha256(finalB), anchor_judgments: [{ anchor_text: 'Client Co', target_url: 'https://client.example/', verdict: 'NO', rationale: 'Anchor truly incompatible.', session_id: 's', tool_use_id: 't' }], applied_ideas: [], session_id: 's', tool_use_id: 't' }));
const bAsm = run(SK + '/assemble-page.ts', [C + '/briefs/page-b.json', C + '/bodies/page-b.body.md']);
console.log('B assembly exit:', bAsm.code, bAsm.out.trim().slice(0, 60));

// finalize needs manifest + config + ledger + providers + persona/sitemap/link-plan/dilutors? finalize reads evidence/pages/briefs + link-plan/dilutors optionally; config+ledger via satellite-ledger (needs files).
writeFileSync(join(ART, '_content-manifest.yaml'), 'blueprint: satellite-network-v2\noutput_dir: /seo/satellite-network/repro-net-2026-01\nunits_per_batch: 8\nupdated: x\nunits:\n- unit_id: site-1/page-a\n  path: site-1/04-content/pages/page-a.md\n  status: pending\n- unit_id: site-1/page-b\n  path: site-1/04-content/pages/page-b.md\n  status: pending\n');
mkdirSync(join(ART, '00-network'), { recursive: true });
writeFileSync(join(ART, '00-network/providers.json'), JSON.stringify({ _schema_version: '1.0.0', network_id: 'repro-net-2026-01', active: false, client: { name: 'Client Co', website: 'https://client.example/' }, geographies: [] }));
const tpl = JSON.parse(readFileSync(WT + '/.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json', 'utf8'));
const siteTpl = tpl.sites[0];
writeFileSync(join(CTL, 'satellite-network-config.json'), JSON.stringify({ ...tpl, network_id: 'repro-net-2026-01', sites: [{ ...siteTpl, site_id: 'site-1', target_city: 'Tucson', region: 'AZ' }], per_site_overrides: [] }));
writeFileSync(join(CTL, 'ledger.json'), JSON.stringify({ _schema_version: '0.4.0', network_id: 'repro-net-2026-01', config_hash: 'x', current_state: 'live', created_at: '2026-09-01T00:00:00Z', updated_at: '2026-09-01T00:00:00Z', sites: [{ site_id: 'site-1', site_type: 'info_or_blog', current_state: 'live', artifact_root: 'seo/satellite-network/repro-net-2026-01/site-1', domain: { mode: 'new', name: 'site1.example', status: 'purchased' }, drip_state: 'pending', drip_last_run_ts: null, last_updated_at: '2026-09-01T00:00:00Z' }], phase_log: [], drip_history: null, teardown: null, indexing: null, operator_intents: null, update_cycles: [] }));
const fin = run(SK + '/finalize-network.ts', ['repro-net-2026-01']);
console.log('finalize exit:', fin.code, fin.out.trim().split('\n').pop()?.slice(0, 80));
if (existsSync(C + '/weave-manifest.json')) {
  const man = JSON.parse(readFileSync(C + '/weave-manifest.json', 'utf8'));
  for (const p of man.pages) console.log('manifest', p.slug, 'links:', JSON.stringify(p.links.map((l: { kind: string; target_url: string }) => l.kind + ':' + l.target_url)));
}
// verify
mkdirSync(join(root, 'vrun'), { recursive: true });
writeFileSync(join(root, 'gate.json'), JSON.stringify({ id: 'g1', outputs: { run_dir: 'vrun' } }));
const ver = run(SK + '/verify-network.ts', ['repro-net-2026-01', join(root, 'gate.json')]);
console.log('verify exit:', ver.code, ver.out.trim().split('\n').pop()?.slice(0, 80));
if (existsSync(join(root, 'vrun/repairs.json'))) {
  const r = JSON.parse(readFileSync(join(root, 'vrun/repairs.json'), 'utf8'));
  for (const e of r.repairs) { console.log('repair', e.unit_id, e.kind); for (const i of e.items) console.log('  -', i); }
}
console.log('ROOT', root);
