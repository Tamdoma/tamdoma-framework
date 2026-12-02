/**
 * check-satellite-live-replay Test
 *
 * Fixture coverage for the live-replay checker CLI:
 * - one passing temp evidence dir (consumer + receipt + transcripts + handoffs
 *   + envelopes + dist bytes + e2e traces) exits 0 with {"pass":true}
 * - each negative fixture in .claude/workflow/scripts/fixtures/satellite-live-replay/
 *   exits non-zero with its named failure
 *
 * Fixture JSONs are minimal diffs over the shared passing builder: {expect,
 * note, mutate}; they never carry a full receipt copy. Marker literals that a
 * repo-wide absence grep must not self-match are stored as joinable parts.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { execFileSync } from 'child_process';
import type { TraceReceipt } from '../../workflow/scripts/lib/session-trace';
import type { SatelliteReplayExtension } from '../../workflow/scripts/run-satellite-live-replay';
import { treeHashSync } from '../../skills/_shared/libraries/tree-hash';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const checker = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'check-satellite-live-replay.ts');
const fixturesDir = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'fixtures', 'satellite-live-replay');
const HEAD = execFileSync('git', ['-C', repoRoot, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const NETWORK_ID = 'fixture-network-2026-q1';
const MODEL = 'claude-opus-4-8';
const EFFORT = 'high';
const FAULT_PAGE = 'site-1/water-pressure-basics';

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const p of cleanupPaths) fs.rmSync(p, { recursive: true, force: true });
});

type Receipt = TraceReceipt<SatelliteReplayExtension>;

interface FixtureSpec {
  expect: string;
  note?: string;
  mutate: Record<string, unknown>;
}

interface Evidence {
  dir: string;
  consumer: string;
  receiptPath: string;
  receipt: Receipt;
  configPath: string;
  transcripts: string[];
  handoffs: { content: string[]; repair: string; review: string };
  save(): void;
}

function sha256File(p: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function writeJson(p: string, value: unknown): void {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(value, null, 2) + '\n');
}

function writeTranscript(p: string, agentId: string, sessionId: string, model = MODEL): void {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const entries = [
    { type: 'user', agentId, sessionId, version: '2.1.280', message: { role: 'user', content: 'x' } },
    { type: 'assistant', agentId, sessionId, version: '2.1.280', effort: EFFORT, message: { role: 'assistant', model, content: [] } },
  ];
  fs.writeFileSync(p, entries.map((e) => JSON.stringify(e)).join('\n') + '\n');
}

const SITES: { id: string; type: string; city: string }[] = [
  { id: 'site-1', type: 'partner_business', city: 'Tucson' },
  { id: 'site-2', type: 'review_or_comparison', city: 'Tucson' },
  { id: 'site-3', type: 'info_or_blog', city: 'Albuquerque' },
  { id: 'site-4', type: 'local_qa', city: 'Albuquerque' },
];

function headBlob(rel: string): Buffer {
  return execFileSync('git', ['-C', repoRoot, 'show', 'HEAD:' + rel]);
}

function ev(
  phase: string,
  event: 'dispatched' | 'completed' | 'failed',
  tool_use_id: string,
  at: string,
): { phase: string; event: 'dispatched' | 'completed' | 'failed'; at: string; tool_use_id: string } {
  return { phase, event, at, tool_use_id };
}

function buildEvidence(): Evidence {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'live-replay-check-'));
  cleanupPaths.push(dir);
  const consumer = path.join(dir, 'consumer');
  fs.mkdirSync(consumer, { recursive: true });

  // Every replay's trap spawns arm the log at preload load; the passing
  // evidence dir carries the armed line the checker requires.
  fs.writeFileSync(path.join(dir, 'trap.log'), JSON.stringify({ event: 'armed', at: '2026-09-28T10:00:00Z' }) + '\n');

  // tracked consumer bytes = HEAD bytes
  for (const rel of ['package.json', 'bun.lock']) {
    fs.writeFileSync(path.join(consumer, rel), headBlob(rel));
  }

  // fixture network config
  const controlRoot = path.join(consumer, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID);
  const configPath = path.join(controlRoot, 'satellite-network-config.json');
  writeJson(configPath, {
    network_id: NETWORK_ID,
    client: { industry: 'plumbing' },
    sites: SITES.map((s) => ({ site_id: s.id, site_type: s.type, target_city: s.city })),
  });

  // per-site build + review artifacts
  const networkRoot = path.join(consumer, 'seo', 'satellite-network', NETWORK_ID);
  const reviewResults: Record<string, unknown>[] = [];
  for (const site of SITES) {
    const siteRoot = path.join(networkRoot, site.id);
    const dist = path.join(siteRoot, '07-build', 'dist');
    fs.mkdirSync(path.join(dist, 'about'), { recursive: true });
    fs.writeFileSync(path.join(dist, 'index.html'), '<html>' + site.id + ' home</html>\n');
    fs.writeFileSync(path.join(dist, 'about', 'index.html'), '<html>' + site.id + ' about</html>\n');
    const distHash = treeHashSync(dist, []);
    const buildRecordPath = path.join(siteRoot, '07-build', 'build-record.json');
    writeJson(buildRecordPath, {
      _schema_version: '1.0.0',
      site_id: site.id,
      renderer_version: '1.0.0',
      site_url: 'https://' + site.id + '.example/',
      dist_tree_hash: distHash,
      input_hashes: {
        persona: 'a', sitemap: 'b', page_schema: 'c', link_plan: 'd', dilutors: 'e',
        content: 'f', weave_manifest: 'g', tokens: 'h', images: 'i', variant_assignment: 'j',
      },
    });
    const capturePath = path.join(siteRoot, '08-review', 'capture', 'manifest.json');
    writeJson(capturePath, { site_id: site.id, captures: [] });
    const buildRecordHash = sha256File(buildRecordPath);
    const captureHash = sha256File(capturePath);
    writeJson(path.join(siteRoot, '08-review', 'site-review.json'), {
      _schema_version: '1.0.0',
      site_id: site.id,
      build_record_hash: buildRecordHash,
      dist_tree_hash: distHash,
      capture_manifest_hash: captureHash,
      review_session_id: 'sess-review',
      p1: [{ url_path: '/', width: 360, result: 'pass', evidence: [] }],
      result: 'pass',
      findings: [],
    });
    reviewResults.push({
      site_id: site.id,
      result: 'pass',
      evidence_path: site.id + '/08-review/site-review.json',
      build_record_hash: buildRecordHash,
      dist_tree_hash: distHash,
      capture_manifest_hash: captureHash,
    });
  }

  // gate envelopes (receipt-stable copies under the control root)
  const verifyDir = path.join(controlRoot, 'content-verify');
  const failedEnv = path.join(verifyDir, 'repairs.failed.content-verify-gate-1.json');
  writeJson(failedEnv, {
    gate_handoff_id: 'content-verify-gate-1',
    repairs: [{ unit_id: FAULT_PAGE, kind: 'paragraphs', items: ['meta_jargon'], path: 'site-1/04-content/pages/water-pressure-basics.md' }],
  });
  const acceptedEnv = path.join(verifyDir, 'repairs.accepted.content-verify-gate-3.json');
  writeJson(acceptedEnv, { gate_handoff_id: 'content-verify-gate-3', repairs: [] });
  const reviewEnv = path.join(controlRoot, 'network-review-verify', 'repairs.network-review-verify-gate-1.json');
  writeJson(reviewEnv, {
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/' + NETWORK_ID,
    units_per_batch: 10,
    gate_handoff_id: 'network-review-verify-gate-1',
    repairs: [],
    review_results: reviewResults,
    p2_coverage: [],
  });

  // batch handoffs: two content batches (one site each), one repair, one review
  const contentHandoffs = [
    path.join(controlRoot, 'content-handoffs', 'round-1', 'content-r1-b1.json'),
    path.join(controlRoot, 'content-handoffs', 'round-1', 'content-r1-b2.json'),
  ];
  writeJson(contentHandoffs[0], {
    skill: 'write-satellite-batch',
    work: { items: ['home', 'about', 'services', FAULT_PAGE.split('/')[1]].map((s) => ({ unit_id: 'site-1/' + s })) },
  });
  writeJson(contentHandoffs[1], {
    skill: 'write-satellite-batch',
    work: { items: ['home', 'about', 'services', 'faq'].map((s) => ({ unit_id: 'site-2/' + s })) },
  });
  const repairHandoff = path.join(controlRoot, 'content-handoffs', 'round-2', 'content-r2-b1.json');
  writeJson(repairHandoff, { skill: 'write-satellite-batch', work: { items: [{ unit_id: FAULT_PAGE }] } });
  // verify-reviews-repairs check.fix F3: the re-review dispatch's handoff is
  // real evidence — the checker reads it and pins its scope to the pages the
  // repair rewrote (the faulted page in this recording).
  const reReviewHandoff = path.join(controlRoot, 'h-re-review-1.json');
  writeJson(reReviewHandoff, {
    skill: 'write-review-copy',
    inputs: { lane: 'satellite', unit_ids: [FAULT_PAGE], copy_review_record: 'seo/satellite-network/' + NETWORK_ID + '/00-network/copy-review.json' },
  });
  const judgmentHandoff = path.join(controlRoot, 'h-copy-judgment-1.json');
  writeJson(judgmentHandoff, {
    skill: 'write-satellite-content',
    inputs: { mode: 'verify', network_id: NETWORK_ID, copy_verdict_path: 'seo/satellite-network/' + NETWORK_ID + '/00-network/copy-verdict.json' },
  });
  const reviewHandoff = path.join(networkRoot, '08-review', 'handoffs', 'review-r1-b1.json');
  writeJson(reviewHandoff, { skill: 'test-rendered-satellite-batch', work: { items: SITES.map((s) => ({ unit_id: s.id })) } });

  // sessions: research + 2 content slots + repair + review + content review; transcripts per dispatch
  const transcripts: string[] = [];
  const dispatch = (sessionId: string, agentId: string, skill: string, handoffPath: string, toolUseId: string) => {
    const t = path.join(dir, 'transcripts', toolUseId + '.jsonl');
    writeTranscript(t, agentId, sessionId);
    transcripts.push(t);
    return {
      session_id: sessionId,
      skill,
      handoff_path: handoffPath,
      tool_use_id: toolUseId,
      agent_id: agentId,
      child_transcript_path: t,
      dispatched_at: '2026-09-28T10:00:00Z',
      stopped_at: '2026-09-28T10:01:00Z',
    };
  };
  const argv = ['claude', '-p', '--output-format', 'json', '--model', MODEL, '--effort', EFFORT, 'prompt', '--dangerously-skip-permissions'];
  const sessions = [
    { argv, cwd: consumer, session_id: 'sess-research', dispatches: [dispatch('sess-research', 'a-research', 'arch-discover-providers', path.join(controlRoot, 'h-research.json'), 'tu-research-1')] },
    { argv, cwd: consumer, session_id: 'sess-cw-1', dispatches: [dispatch('sess-cw-1', 'a-cw-1', 'meta-batch-slot-1', contentHandoffs[0], 'tu-cw-1')] },
    { argv, cwd: consumer, session_id: 'sess-cw-2', dispatches: [dispatch('sess-cw-2', 'a-cw-2', 'meta-batch-slot-2', contentHandoffs[1], 'tu-cw-2')] },
    { argv, cwd: consumer, session_id: 'sess-repair', dispatches: [dispatch('sess-repair', 'a-repair', 'meta-batch-slot-1', repairHandoff, 'tu-cw-repair')] },
    { argv, cwd: consumer, session_id: 'sess-review', dispatches: [dispatch('sess-review', 'a-review', 'meta-batch-slot-1', reviewHandoff, 'tu-rv-1')] },
    { argv, cwd: consumer, session_id: 'sess-content-review', dispatches: [dispatch('sess-content-review', 'a-content-review', 'write-review-copy', path.join(controlRoot, 'h-content-review.json'), 'tu-content-review-1')] },
    { argv, cwd: consumer, session_id: 'sess-re-review', dispatches: [dispatch('sess-re-review', 'a-re-review', 'write-review-copy', reReviewHandoff, 'tu-content-re-review-1')] },
    { argv, cwd: consumer, session_id: 'sess-copy-judgment', dispatches: [dispatch('sess-copy-judgment', 'a-copy-judgment', 'write-satellite-content', judgmentHandoff, 'tu-copy-judgment-1')] },
  ];

  // phase events: completed sequence equals the 14-phase executed prefix;
  // content-verify carries the failed gate, repair, finalize, accepted gate
  const at = (n: number) => '2026-09-28T10:' + String(n).padStart(2, '0') + ':00Z';
  const events = [
    ev('foundation-init', 'dispatched', 'script:foundation-init:run1', at(0)),
    ev('foundation-init', 'completed', 'script:foundation-init:run1', at(1)),
    ev('network-research', 'dispatched', 'tu-research-1', at(2)),
    ev('network-research', 'completed', 'tu-research-1', at(3)),
    ev('network-plan', 'dispatched', 'script:network-plan:run1', at(4)),
    ev('network-plan', 'completed', 'script:network-plan:run1', at(5)),
    ev('content-prep', 'dispatched', 'script:content-prep:run1', at(6)),
    ev('content-prep', 'completed', 'script:content-prep:run1', at(7)),
    ev('content-writing', 'dispatched', 'tu-cw-1', at(8)),
    ev('content-writing', 'dispatched', 'tu-cw-2', at(8)),
    ev('content-writing', 'completed', 'tu-cw-2', at(9)),
    ev('content-finalize', 'dispatched', 'script:content-finalize:run1', at(10)),
    ev('content-finalize', 'completed', 'script:content-finalize:run1', at(11)),
    ev('content-review', 'dispatched', 'tu-content-review-1', at(11)),
    ev('content-review', 'completed', 'tu-content-review-1', at(11)),
    ev('content-verify', 'dispatched', 'tu-content-verify-gate-1', at(12)),
    ev('content-verify', 'failed', 'tu-content-verify-gate-1', at(13)),
    ev('content-verify', 'dispatched', 'tu-cw-repair', at(14)),
    ev('content-verify', 'dispatched', 'script:content-finalize:run2', at(15)),
    // verify-reviews-repairs criterion 7: the rerun halts VERIFY_COPY_REVIEW_DUE
    // (no receipt gate), one write-review-copy session re-reviews the faulted
    // page under content-verify, and the third gate accepts.
    ev('content-verify', 'dispatched', 'tu-content-verify-gate-2', at(16)),
    ev('content-verify', 'failed', 'tu-content-verify-gate-2', at(16)),
    ev('content-verify', 'dispatched', 'tu-content-re-review-1', at(16)),
    // verify-reviews-repairs check.fix F1: the re-review rewrote the faulted
    // page's body, so the resealed record no longer blocks the gate — but no
    // copy verdict binds the post-review evidence. The third gate's first
    // in-phase run exits verdict-missing, the driver launches one judgment
    // session inside the gate-3 window, and the respawn accepts.
    ev('content-verify', 'dispatched', 'tu-content-verify-gate-3', at(17)),
    ev('content-verify', 'dispatched', 'tu-copy-judgment-1', at(17)),
    ev('content-verify', 'completed', 'tu-content-verify-gate-3', at(17)),
    ev('network-photo-gate', 'dispatched', 'script:network-photo-gate:run1', at(18)),
    ev('network-photo-gate', 'completed', 'script:network-photo-gate:run1', at(19)),
    ev('network-homepage-design', 'dispatched', 'tu-hd-1', at(19)),
    ev('network-homepage-design', 'completed', 'tu-hd-1', at(19)),
    ev('network-build', 'dispatched', 'script:network-build:run1', at(20)),
    ev('network-build', 'completed', 'script:network-build:run1', at(21)),
    ev('review-prep', 'dispatched', 'script:review-prep:run1', at(22)),
    ev('review-prep', 'completed', 'script:review-prep:run1', at(23)),
    ev('network-rendered-review', 'dispatched', 'tu-rv-1', at(24)),
    ev('network-rendered-review', 'completed', 'tu-rv-1', at(25)),
    ev('network-review-verify', 'dispatched', 'tu-network-review-verify-gate-1', at(26)),
    ev('network-review-verify', 'completed', 'tu-network-review-verify-gate-1', at(27)),
  ];

  // e2e evidence: one trace per site + one STATUS trace
  const e2eDir = path.join(dir, 'e2e');
  for (const name of [...SITES.map((s) => s.id), 'status']) {
    fs.mkdirSync(path.join(e2eDir, name), { recursive: true });
    fs.writeFileSync(path.join(e2eDir, name, 'trace.zip'), 'trace-bytes\n');
  }
  writeJson(path.join(dir, 'sites.json'), {
    sites: SITES.map((s) => ({ site_id: s.id, dist_dir: path.join(networkRoot, s.id, '07-build', 'dist'), depth2_path: '/about/' })),
    status_html: path.join(networkRoot, 'STATUS.html'),
  });

  const receipt: Receipt = {
    label: 'live',
    source_revision: HEAD,
    sessions,
    gates: [
      { gate_handoff_id: 'content-verify-gate-1', repairs_path: failedEnv, repairs_sha256: sha256File(failedEnv), repair_unit_ids: [FAULT_PAGE], accepted: false },
      { gate_handoff_id: 'content-verify-gate-3', repairs_path: acceptedEnv, repairs_sha256: sha256File(acceptedEnv), repair_unit_ids: [], accepted: true },
      { gate_handoff_id: 'network-review-verify-gate-1', repairs_path: reviewEnv, repairs_sha256: sha256File(reviewEnv), repair_unit_ids: [], accepted: true },
    ],
    extension: {
      phase_events: events,
      fault: { page_id: FAULT_PAGE, before_sha256: 'a'.repeat(64), after_sha256: 'b'.repeat(64) },
      tracked_bytes: ['package.json', 'bun.lock'].map((rel) => ({
        path: rel as 'package.json' | 'bun.lock',
        sha256: crypto.createHash('sha256').update(headBlob(rel)).digest('hex'),
      })),
    },
  };

  const receiptPath = path.join(dir, 'receipt.json');
  const evidence: Evidence = {
    dir,
    consumer,
    receiptPath,
    receipt,
    configPath,
    transcripts,
    handoffs: { content: contentHandoffs, repair: repairHandoff, review: reviewHandoff },
    save: () => writeJson(receiptPath, receipt),
  };
  evidence.save();
  return evidence;
}

function runChecker(e: Evidence): { code: number; result: { pass: boolean; failure: string | null } } {
  const proc = Bun.spawnSync([process.execPath, checker, '--receipt', e.receiptPath], {
    cwd: e.dir,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env },
  });
  const out = proc.stdout.toString().trim();
  const last = out.split('\n').pop() ?? '';
  return { code: proc.exitCode, result: JSON.parse(last) as { pass: boolean; failure: string | null } };
}

function readJson(p: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(p, 'utf8')) as Record<string, unknown>;
}

function joinParts(value: unknown): string {
  return Array.isArray(value) ? value.join('') : String(value);
}

function setDot(obj: Record<string, unknown>, dot: string, value: unknown): void {
  const keys = dot.split('.');
  let cur: Record<string, unknown> = obj;
  for (const key of keys.slice(0, -1)) {
    cur = cur[key] as Record<string, unknown>;
  }
  cur[keys[keys.length - 1]] = value;
}

function applyFixture(spec: FixtureSpec, e: Evidence): void {
  const m = spec.mutate as { kind: string; [k: string]: unknown };
  switch (m.kind) {
    case 'trap-log': {
      const hits = m.hits as { url: string; at: string }[];
      fs.appendFileSync(path.join(e.dir, 'trap.log'), hits.map((h) => JSON.stringify(h)).join('\n') + '\n');
      return;
    }
    case 'trap-log-rewrite': {
      const lines = m.lines as string[];
      fs.writeFileSync(path.join(e.dir, 'trap.log'), lines.length === 0 ? '' : lines.join('\n') + '\n');
      return;
    }
    case 'argv-push': {
      e.receipt.sessions[0].argv.push(String(m.value));
      return;
    }
    case 'handoff-add-unit': {
      const target = m.target === 'repair' ? e.handoffs.repair : e.handoffs.content[Number(m.target)];
      const doc = readJson(target) as { work: { items: { unit_id: string }[] } };
      doc.work.items.push({ unit_id: String(m.unit_id) });
      writeJson(target, doc);
      return;
    }
    case 'events-append': {
      const events = e.receipt.extension.phase_events;
      for (const item of m.events as { phase: string; event: 'dispatched' | 'completed' | 'failed'; tool_use_id?: string }[]) {
        events.push({ phase: item.phase, event: item.event, at: '2026-09-28T10:59:00Z', tool_use_id: item.tool_use_id ?? 'x-' + item.phase });
      }
      return;
    }
    case 'events-swap-completed': {
      const events = e.receipt.extension.phase_events;
      const ia = events.findIndex((x) => x.phase === m.a && x.event === 'completed');
      const ib = events.findIndex((x) => x.phase === m.b && x.event === 'completed');
      const tmp = events[ia];
      events[ia] = events[ib];
      events[ib] = tmp;
      return;
    }
    case 'config-set': {
      const cfg = readJson(e.configPath);
      setDot(cfg, String(m.dot), m.value);
      writeJson(e.configPath, cfg);
      return;
    }
    case 'receipt-set': {
      setDot(e.receipt as unknown as Record<string, unknown>, String(m.dot), m.value);
      return;
    }
    case 'events-swap-tool-use': {
      const events = e.receipt.extension.phase_events;
      const ia = events.findIndex((x) => x.tool_use_id === m.a);
      const ib = events.findIndex((x) => x.tool_use_id === m.b);
      const tmp = events[ia];
      events[ia] = events[ib];
      events[ib] = tmp;
      return;
    }
    case 'rm-file': {
      fs.rmSync(path.join(e.dir, joinParts(m.rel)), { force: true });
      return;
    }
    case 'json-set': {
      const target = path.join(e.dir, joinParts(m.rel));
      const doc = readJson(target);
      setDot(doc, String(m.dot), m.value);
      writeJson(target, doc);
      return;
    }
    case 'dist-append': {
      const dist = path.join(e.consumer, 'seo', 'satellite-network', NETWORK_ID, String(m.site), '07-build', 'dist', 'index.html');
      fs.appendFileSync(dist, joinParts(m.bytes));
      return;
    }
    case 'add-file': {
      const rel = joinParts(m.rel);
      const target = m.site
        ? path.join(e.consumer, 'seo', 'satellite-network', NETWORK_ID, String(m.site), rel)
        : path.join(e.dir, rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, joinParts(m.content));
      return;
    }
    case 'review-envelope': {
      const gate = e.receipt.gates[2];
      const doc = readJson(gate.repairs_path) as { review_results: Record<string, unknown>[] };
      const hit = doc.review_results.find((r) => r.site_id === m.site);
      doc.review_results.push({ ...hit });
      writeJson(gate.repairs_path, doc);
      gate.repairs_sha256 = sha256File(gate.repairs_path);
      return;
    }
    case 'review-result-fail': {
      // The envelope bytes change, so gates[2].repairs_sha256 must refresh or
      // checkGates rejects the edited envelope as shape-invalid before
      // checkReview runs.
      const gate = e.receipt.gates[2];
      const doc = readJson(gate.repairs_path) as { review_results: { site_id?: unknown; result?: unknown }[] };
      const hit = doc.review_results.find((r) => r.site_id === m.site)!;
      hit.result = 'fail';
      writeJson(gate.repairs_path, doc);
      gate.repairs_sha256 = sha256File(gate.repairs_path);
      return;
    }
    case 'transcript-model': {
      const t = e.transcripts[Number(m.index)];
      const entries = fs.readFileSync(t, 'utf8').split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l) as Record<string, unknown>);
      for (const entry of entries) {
        if (entry.type === 'assistant') (entry.message as Record<string, unknown>).model = m.model;
      }
      fs.writeFileSync(t, entries.map((x) => JSON.stringify(x)).join('\n') + '\n');
      return;
    }
    case 'revision': {
      e.receipt.source_revision = String(m.value);
      return;
    }
    case 'tracked-corrupt': {
      const entry = e.receipt.extension.tracked_bytes.find((b) => b.path === m.path);
      entry!.sha256 = '0'.repeat(64);
      return;
    }
    default:
      throw new Error('unknown fixture kind: ' + m.kind);
  }
}

// The receipt embeds absolute paths (gates, sites.json, cwd), so clones must
// keep the template's directory name: build once, snapshot to <dir>-template,
// then rm+cpSync the fixed dir per case.
const template = buildEvidence();
const TEMPLATE_DIR = template.dir + '-template';
fs.rmSync(TEMPLATE_DIR, { recursive: true, force: true });
fs.cpSync(template.dir, TEMPLATE_DIR, { recursive: true });
cleanupPaths.push(TEMPLATE_DIR);
const templateReceipt: Receipt = JSON.parse(fs.readFileSync(template.receiptPath, 'utf8')) as Receipt;

function cloneEvidence(): Evidence {
  fs.rmSync(template.dir, { recursive: true, force: true });
  fs.cpSync(TEMPLATE_DIR, template.dir, { recursive: true });
  const receipt: Receipt = structuredClone(templateReceipt);
  return {
    ...template,
    receipt,
    save: () => writeJson(template.receiptPath, receipt),
  };
}

test('passing evidence dir exits 0', () => {
  const e = cloneEvidence();
  const { code, result } = runChecker(e);
  expect(code).toBe(0);
  expect(result).toEqual({ pass: true, failure: null });
});

const fixtureFiles = fs.readdirSync(fixturesDir).filter((f) => f.endsWith('.json')).sort();
expect(fixtureFiles.length).toBeGreaterThanOrEqual(22);

for (const file of fixtureFiles) {
  const spec = JSON.parse(fs.readFileSync(path.join(fixturesDir, file), 'utf8')) as FixtureSpec;
  test(file + ' exits non-zero with ' + spec.expect, () => {
    const e = cloneEvidence();
    applyFixture(spec, e);
    e.save();
    const { code, result } = runChecker(e);
    expect(code).not.toBe(0);
    expect(result.pass).toBe(false);
    expect(result.failure).toBe(spec.expect);
  });
}

// verify-reviews-repairs criterion 7: the pre-change shape — no review-due
// halt, no re-review session, accepted gate directly after finalize — fails
// repair-round-order once the checker pins the new middle section.
test('the pre-change six-tag sequence fails repair-round-order', () => {
  const e = cloneEvidence();
  const events = e.receipt.extension.phase_events;
  const drop = new Set(['tu-content-verify-gate-2', 'tu-content-re-review-1', 'tu-copy-judgment-1']);
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].phase === 'content-verify' && drop.has(events[i].tool_use_id)) events.splice(i, 1);
  }
  for (const event of events) {
    if (event.phase === 'content-verify' && event.tool_use_id === 'tu-content-verify-gate-3') {
      event.tool_use_id = 'tu-content-verify-gate-2';
    }
  }
  e.receipt.gates[1].gate_handoff_id = 'content-verify-gate-2';
  const accepted = JSON.parse(fs.readFileSync(e.receipt.gates[1].repairs_path, 'utf8')) as Record<string, unknown>;
  accepted.gate_handoff_id = 'content-verify-gate-2';
  writeJson(e.receipt.gates[1].repairs_path, accepted);
  e.receipt.gates[1].repairs_sha256 = sha256File(e.receipt.gates[1].repairs_path);
  e.save();
  const { code, result } = runChecker(e);
  expect(code).not.toBe(0);
  expect(result.pass).toBe(false);
  expect(result.failure).toBe('repair-round-order');
});
