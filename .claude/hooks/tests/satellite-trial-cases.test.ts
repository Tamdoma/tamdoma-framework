/**
 * satellite-trial-cases test (pilot-trials criterion 2, unit part)
 *
 * Built-in probe cases and a case file supplied at run time load through one
 * loader; plants mutate a scratch artifact root; judgeProbe decides caught or
 * escaped from ledger outcomes, never from wording.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import {
  BUILTIN_CASE_IDS,
  applyPlant,
  judgeProbe,
  loadCase,
} from '../../workflow/scripts/lib/satellite-trial-cases';
import type { LedgerLine } from '../../workflow/scripts/lib/satellite-trial-ledger';

const cleanup: string[] = [];
afterAll(() => {
  for (const dir of cleanup) fs.rmSync(dir, { recursive: true, force: true });
});

function tmp(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanup.push(dir);
  return dir;
}

function sha(abs: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

test('every built-in case loads, and the set is the six kinds plus the fault case', () => {
  expect([...BUILTIN_CASE_IDS].sort()).toEqual(['C1', 'C1b', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7']);
  for (const id of BUILTIN_CASE_IDS) {
    const c = loadCase({ builtin: id });
    expect(c.id).toBe(id);
    expect(c.trigger_phase.length).toBeGreaterThan(0);
    expect(c.observe_until.length).toBeGreaterThan(0);
  }
});

test('a case file supplied at run time loads through the same loader as a built-in case', () => {
  const builtin = loadCase({ builtin: 'C2' });
  const file = path.join(tmp('trial-case-'), 'held-out.json');
  fs.writeFileSync(file, JSON.stringify({ ...builtin, id: 'H1' }));
  expect(loadCase({ file })).toEqual({ ...builtin, id: 'H1' });
});

test('a malformed case file is refused at load', () => {
  const file = path.join(tmp('trial-case-'), 'bad.json');
  fs.writeFileSync(file, JSON.stringify({ id: 'H2', trigger_phase: 'content-prep', mutation: { op: 'rename-everything' } }));
  expect(() => loadCase({ file })).toThrow();
});

function artifactRoot(): string {
  const root = tmp('trial-plant-');
  fs.mkdirSync(path.join(root, '00-network'), { recursive: true });
  fs.writeFileSync(path.join(root, '00-network', 'providers.json'), JSON.stringify({ geographies: [{ target_city: 'Tucson', providers: [{ name: 'A' }] }] }));
  fs.writeFileSync(path.join(root, '00-network', 'citations.json'), JSON.stringify([{ url: 'https://example.com', title: 'x' }]));
  fs.mkdirSync(path.join(root, 'site-1', '03-ia'), { recursive: true });
  fs.writeFileSync(path.join(root, 'site-1', '03-ia', 'sitemap.json'), JSON.stringify({ pages: [{ slug: 'home', url_path: '/', depth: 1 }, { slug: 'drain-repair', url_path: '/drain-repair/', depth: 2 }] }));
  fs.mkdirSync(path.join(root, 'site-1', '04-content', 'pages'), { recursive: true });
  fs.writeFileSync(path.join(root, 'site-1', '04-content', 'pages', 'drain-repair.md'), '---\ntitle: Drain repair\n---\n# Drain repair\n\nWe clear drains fast. Call today.\n');
  return root;
}

test('plants change exactly their target and record before and after hashes', () => {
  const root = artifactRoot();
  const configSites = ['site-1'];

  const c1 = applyPlant(root, configSites, loadCase({ builtin: 'C1' }));
  const providers = JSON.parse(fs.readFileSync(path.join(root, '00-network', 'providers.json'), 'utf8')) as { geographies: Record<string, unknown>[] };
  expect(providers.geographies[0].providers).toBeUndefined();
  expect(providers.geographies[0].provider).toEqual([{ name: 'A' }]);
  expect(c1.after_sha256).toBe(sha(path.join(root, '00-network', 'providers.json')));
  expect(c1.before_sha256).not.toBe(c1.after_sha256);

  const c2 = applyPlant(root, configSites, loadCase({ builtin: 'C2' }));
  expect(fs.existsSync(path.join(root, '00-network', 'citations.json'))).toBe(false);
  expect(c2.after_sha256).toBeNull();

  const c7 = applyPlant(root, configSites, loadCase({ builtin: 'C7' }));
  expect(c7.target_rel).toBe('site-1/04-content/pages/drain-repair.md');
  const page = fs.readFileSync(path.join(root, c7.target_rel), 'utf8');
  expect(page).toContain('SERP strategy and conversion funnel');
  expect(page.startsWith('---\ntitle: Drain repair\n---\n')).toBe(true);
});

function line(over: Partial<LedgerLine>): LedgerLine {
  return {
    skill: 'write-satellite-content', phase: 'content-verify', session: 's', attempt: 'tu', tool_use_id: 'tu',
    admitted: true, rule: null, code: null, file: null, diagnostic: null, retries: 0, kind: 'dispatch', outcome: 'ok', cause: null, answers: null,
    ...over,
    findings: over.findings ?? [],
  };
}

test('judgeProbe: a failed attempt naming the planted target is caught with its step and code', () => {
  const plant = { case_id: 'C7', target_rel: 'site-1/04-content/pages/drain-repair.md', unit_id: 'site-1/drain-repair', before_sha256: 'a', after_sha256: 'b' };
  const outcome = judgeProbe({
    ledger: [line({ code: 'unknown_proper_noun', file: 'site-1/drain-repair', outcome: 'failed' })],
    plant,
    observeUntilCompleted: true,
    targetNowSha256: 'b',
  });
  expect(outcome).toEqual({ outcome: 'caught', step: 'content-verify', code: 'unknown_proper_noun', case_id: 'C7' });
});

test('judgeProbe: the observed phase completing with the plant intact and nothing naming it is escaped', () => {
  const plant = { case_id: 'C7', target_rel: 'site-1/04-content/pages/drain-repair.md', unit_id: 'site-1/drain-repair', before_sha256: 'a', after_sha256: 'b' };
  const outcome = judgeProbe({ ledger: [line({})], plant, observeUntilCompleted: true, targetNowSha256: 'b' });
  expect(outcome).toEqual({ outcome: 'escaped', step: null, code: null, case_id: 'C7' });
});

test('judgeProbe: a content-verify gate whose repairs.json lists the planted unit is caught with the finding code', async () => {
  const { buildLedger, collectAttempts } = await import('../../workflow/scripts/lib/satellite-trial-ledger');
  const consumerRoot = tmp('trial-gate-');
  const captureDir = path.join(consumerRoot, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  const runDir = 'seo/satellite-network/n/verify-run';
  fs.mkdirSync(path.join(consumerRoot, runDir), { recursive: true });
  fs.mkdirSync(path.join(consumerRoot, 'h'), { recursive: true });
  fs.writeFileSync(path.join(consumerRoot, 'h', 'verify-1.json'), JSON.stringify({ id: 'verify-1', outputs: { run_dir: runDir } }));
  // Finding shape as verify-network.ts writes it (unit_id, kind, path, items as "code: detail").
  fs.writeFileSync(path.join(consumerRoot, runDir, 'repairs.json'), JSON.stringify({
    gate_handoff_id: 'verify-1',
    repairs: [{ unit_id: 'site-1/drain-repair', kind: 'paragraphs', path: 'site-1/04-content/pages/drain-repair.md', items: ['unknown_proper_noun: paragraph-2: SERP'], group: 'site-1' }],
  }));
  fs.writeFileSync(path.join(captureDir, 'pretool-tu-v.json'), JSON.stringify({ session_id: 's', tool_use_id: 'tu-v', tool_name: 'Skill', tool_input: { skill: 'write-satellite-content', args: 'h/verify-1.json' } }));
  fs.writeFileSync(path.join(captureDir, 'posttool-tu-v.json'), JSON.stringify({ session_id: 's', tool_use_id: 'tu-v', tool_response: { status: 'forked', agentId: 'a' } }));
  const guardLogPath = path.join(consumerRoot, 'segment-guard.jsonl');
  fs.writeFileSync(guardLogPath, JSON.stringify({ tool_use_id: 'tu-v', session_id: 's', skill: 'write-satellite-content', phase: 'content-verify', decision: 'allow' }) + '\n');
  const { attempts } = collectAttempts({ consumerRoot, captureDir, blockLedgerPath: path.join(consumerRoot, 'none.jsonl'), guardLogPath, sessionIds: ['s'] });
  const plant = { case_id: 'C7', target_rel: 'site-1/04-content/pages/drain-repair.md', unit_id: 'site-1/drain-repair', before_sha256: 'a', after_sha256: 'b' };
  expect(judgeProbe({ ledger: buildLedger(attempts, null), plant, observeUntilCompleted: false, targetNowSha256: 'b' }))
    .toEqual({ outcome: 'caught', step: 'content-verify', code: 'unknown_proper_noun', case_id: 'C7' });
});

test('judgeProbe: a live gate handoff declaring only rooted deliverable_dir and log_path finds repairs.json under _variant-review', async () => {
  const { buildLedger, collectAttempts } = await import('../../workflow/scripts/lib/satellite-trial-ledger');
  const consumerRoot = tmp('trial-gate-live-');
  const captureDir = path.join(consumerRoot, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  const reviewDir = 'seo/satellite-network/n/_variant-review';
  fs.mkdirSync(path.join(consumerRoot, reviewDir), { recursive: true });
  fs.mkdirSync(path.join(consumerRoot, 'h'), { recursive: true });
  // Outputs as the live orchestrator writes them (content-verify-1.json in the 2026-10-16 C7 probe).
  fs.writeFileSync(path.join(consumerRoot, 'h', 'content-verify-1.json'), JSON.stringify({
    id: 'content-verify-1',
    outputs: { deliverable_dir: '/seo/satellite-network/n/', log_path: '/.spec/workspaces/seo/logs/writing/write-satellite-content/2026-10-16-content-verify.md' },
  }));
  fs.writeFileSync(path.join(consumerRoot, reviewDir, 'repairs.json'), JSON.stringify({
    gate_handoff_id: 'content-verify-1',
    repairs: [{ unit_id: 'site-1/rita-ranch', kind: 'paragraphs', path: 'site-1/04-content/pages/rita-ranch.md', items: ['unknown_proper_noun: paragraph-3: Our SERP'], group: 'site-1' }],
  }));
  fs.writeFileSync(path.join(captureDir, 'pretool-tu-v.json'), JSON.stringify({ session_id: 's', tool_use_id: 'tu-v', tool_name: 'Skill', tool_input: { skill: 'write-satellite-content', args: 'h/content-verify-1.json' } }));
  fs.writeFileSync(path.join(captureDir, 'posttool-tu-v.json'), JSON.stringify({ session_id: 's', tool_use_id: 'tu-v', tool_response: { status: 'forked', agentId: 'a' } }));
  const guardLogPath = path.join(consumerRoot, 'segment-guard.jsonl');
  fs.writeFileSync(guardLogPath, JSON.stringify({ tool_use_id: 'tu-v', session_id: 's', skill: 'write-satellite-content', phase: 'content-verify', decision: 'allow' }) + '\n');
  const { attempts } = collectAttempts({ consumerRoot, captureDir, blockLedgerPath: path.join(consumerRoot, 'none.jsonl'), guardLogPath, sessionIds: ['s'] });
  const plant = { case_id: 'C7', target_rel: 'site-1/04-content/pages/rita-ranch.md', unit_id: 'site-1/rita-ranch', before_sha256: 'a', after_sha256: 'b' };
  expect(judgeProbe({ ledger: buildLedger(attempts, null), plant, observeUntilCompleted: false, targetNowSha256: 'b' }))
    .toEqual({ outcome: 'caught', step: 'content-verify', code: 'unknown_proper_noun', case_id: 'C7' });
});

test('judgeProbe: a gate rerun overwriting the shared repairs.json keeps the first run caught', async () => {
  const { buildLedger, collectAttempts } = await import('../../workflow/scripts/lib/satellite-trial-ledger');
  const consumerRoot = tmp('trial-gate-rerun-');
  const captureDir = path.join(consumerRoot, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  const reviewDir = path.join(consumerRoot, 'seo/satellite-network/n/_variant-review');
  fs.mkdirSync(reviewDir, { recursive: true });
  fs.mkdirSync(path.join(consumerRoot, 'h'), { recursive: true });
  const guardLogPath = path.join(consumerRoot, 'segment-guard.jsonl');
  // Two gate runs share one run dir (gateRunDir: <deliverable_dir>/_variant-review), as in the 2026-10-16 C7 probe at d5c645fdf.
  const gate = (id: string, tu: string, repairs: unknown[]): void => {
    fs.writeFileSync(path.join(consumerRoot, 'h', id + '.json'), JSON.stringify({ id, outputs: { deliverable_dir: '/seo/satellite-network/n', log_path: '/.spec/writing/logs/write-satellite-content/2026-11-12-' + id + '.md' } }));
    fs.writeFileSync(path.join(reviewDir, 'repairs.json'), JSON.stringify({ gate_handoff_id: id, repairs }));
    fs.writeFileSync(path.join(captureDir, 'pretool-' + tu + '.json'), JSON.stringify({ session_id: 's', tool_use_id: tu, tool_name: 'Skill', tool_input: { skill: 'write-satellite-content', args: 'h/' + id + '.json' } }));
    fs.writeFileSync(path.join(captureDir, 'posttool-' + tu + '.json'), JSON.stringify({ session_id: 's', tool_use_id: tu, tool_response: { status: 'forked', agentId: 'a' } }));
    fs.appendFileSync(guardLogPath, JSON.stringify({ tool_use_id: tu, session_id: 's', skill: 'write-satellite-content', phase: 'content-verify', decision: 'allow' }) + '\n');
  };
  const collect = (): ReturnType<typeof collectAttempts> => collectAttempts({ consumerRoot, captureDir, blockLedgerPath: path.join(consumerRoot, 'none.jsonl'), guardLogPath, sessionIds: ['s'] });
  gate('content-verify-1', 'tu-v1', [{ unit_id: 'site-1/rita-ranch', kind: 'paragraphs', path: 'site-1/04-content/pages/rita-ranch.md', items: ['unknown_proper_noun: paragraph-3: Our SERP'], group: 'site-1' }]);
  collect(); // a poll while the first gate run's receipt is on disk
  gate('content-verify-2', 'tu-v2', []);
  const plant = { case_id: 'C7', target_rel: 'site-1/04-content/pages/rita-ranch.md', unit_id: 'site-1/rita-ranch', before_sha256: 'a', after_sha256: 'b' };
  expect(judgeProbe({ ledger: buildLedger(collect().attempts, null), plant, observeUntilCompleted: true, targetNowSha256: 'c' }))
    .toEqual({ outcome: 'caught', step: 'content-verify', code: 'unknown_proper_noun', case_id: 'C7' });
});

test('a repair dispatched from the first gate run answers it after a gate rerun overwrites the shared repairs.json', async () => {
  const { buildLedger, collectAttempts, countRounds } = await import('../../workflow/scripts/lib/satellite-trial-ledger');
  const consumerRoot = tmp('trial-repair-rerun-');
  const captureDir = path.join(consumerRoot, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  const reviewDir = path.join(consumerRoot, 'seo/satellite-network/n/_variant-review');
  fs.mkdirSync(reviewDir, { recursive: true });
  fs.mkdirSync(path.join(consumerRoot, 'h'), { recursive: true });
  const guardLogPath = path.join(consumerRoot, 'segment-guard.jsonl');
  const rita = { unit_id: 'site-1/rita-ranch', kind: 'paragraphs', path: 'site-1/04-content/pages/rita-ranch.md', items: ['unknown_proper_noun: paragraph-3: Our SERP'], group: 'site-1' };
  const dispatch = (skill: string, id: string, tu: string, doc: Record<string, unknown>): void => {
    fs.writeFileSync(path.join(consumerRoot, 'h', id + '.json'), JSON.stringify({ id, ...doc }));
    fs.writeFileSync(path.join(captureDir, 'pretool-' + tu + '.json'), JSON.stringify({ session_id: 's', tool_use_id: tu, tool_name: 'Skill', tool_input: { skill, args: 'h/' + id + '.json' } }));
    fs.writeFileSync(path.join(captureDir, 'posttool-' + tu + '.json'), JSON.stringify({ session_id: 's', tool_use_id: tu, tool_response: { status: 'forked', agentId: 'a' } }));
    fs.appendFileSync(guardLogPath, JSON.stringify({ tool_use_id: tu, session_id: 's', skill, phase: 'content-verify', decision: 'allow' }) + '\n');
  };
  const gate = (id: string, tu: string): void => {
    fs.writeFileSync(path.join(reviewDir, 'repairs.json'), JSON.stringify({ gate_handoff_id: id, repairs: [rita] }));
    dispatch('write-satellite-content', id, tu, { outputs: { deliverable_dir: '/seo/satellite-network/n', log_path: '/.spec/writing/logs/write-satellite-content/2026-11-12-' + id + '.md' } });
  };
  const collect = (): ReturnType<typeof collectAttempts> => collectAttempts({ consumerRoot, captureDir, blockLedgerPath: path.join(consumerRoot, 'none.jsonl'), guardLogPath, sessionIds: ['s'] });
  // As in the 2026-10-16 C7 probe at 285d7aa34: batch-lane repair points the repair handoff at the shared repairs.json, and the second gate run rewrites it.
  gate('content-verify-1', 'tu-v1');
  collect();
  dispatch('meta-batch-slot-6', 'repair-r1-b1', 'tu-r1', { inputs: { manifest_path: '/seo/satellite-network/n/_variant-review/repairs.json' }, work: { items: [{ unit_id: 'site-1/rita-ranch', repair: { kind: 'paragraphs' } }] } });
  collect(); // a poll while the repair handoff's envelope still names the first gate run
  gate('content-verify-2', 'tu-v2');
  const ledger = buildLedger(collect().attempts, null);
  expect(ledger.find((l) => l.tool_use_id === 'tu-r1')?.answers).toBe('tu-v1');
  expect(countRounds(ledger)).toBe(1);
});
