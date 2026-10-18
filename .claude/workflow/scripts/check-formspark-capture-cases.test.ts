// CHECK FORMSPARK CAPTURE CASES — unit half for the forms-capture-cases leaf.
// Proves the read-only request boundary (lib/fetch-call-log-shim.ts +
// CALL_LOG_READ_ONLY), the marker composition plant, the retained-form
// read-back helper, real-case call-log recording, and named-case failure
// propagation. Spawns one `bun --preload` probe process for the refusal;
// never builds a consumer, never launches claude, and the only network
// targets are unroutable/unauthenticated by construction.

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect, test } from 'bun:test';
import * as runner from './run-formspark-build-wiring-proof';
import * as fixture from './lib/blueprint-fixture';
import type { BlueprintConsumer } from './lib/blueprint-run';
import {
  classifyCallLog,
  checkCallExpectation,
  buildReport,
  hasBuiltFormDeclaration,
} from './run-formspark-build-wiring-proof';

const SHIM = path.resolve(import.meta.dir, 'lib/fetch-call-log-shim.ts');

function testConsumer(root: string): BlueprintConsumer {
  return {
    consumer: { root, revision: 'capture-regression', env: {}, dispose(): void {} },
    workspace: 'website',
    blueprint: 'website/local-business-website',
    phases: [],
  };
}

test('declaration sensor reads accepted checker problems from the active workspace', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-declare-'));
  const bc: BlueprintConsumer = testConsumer(root);
  const state: string = path.join(root, '.spec/workspaces/website/orchestrator/.hook-state.json');
  const obligation: string = '/.spec/workspaces/website/deliverables/development/offers.yaml';
  try {
    fs.mkdirSync(path.dirname(state), { recursive: true });
    fs.writeFileSync(state, JSON.stringify({ triage_problems: {
      '1de92510d8ee973d': {
        kind: 'checker',
        location: 'checker:deliverable-verification:9477a9605dfd2e5a',
        dispatch: '.temp/f3-handoffs/real-site-repeat-empty-declare.json',
        obligation,
        answer: 'good enough',
      },
    } }));
    expect(runner.declareSensorProblems(bc, 'real-site-repeat-empty')).toEqual([obligation]);
    expect(runner.declareSensorProblems(bc, 'real-site-form-marker')).toEqual([]);
    fs.writeFileSync(state, JSON.stringify({ triage_problems: {} }));
    expect(runner.declareSensorProblems(bc, 'real-site-repeat-empty')).toEqual([]);
    fs.rmSync(state);
    expect(runner.declareSensorProblems(bc, 'real-site-repeat-empty')).not.toEqual([]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('finalize gate evidence reads the status column in the recorded form-case layouts', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-gate-layouts-'));
  const bc: BlueprintConsumer = testConsumer(root);
  const logDir: string = path.join(root, '.spec/development/logs/dev-build-astro');
  const log: string = path.join(logDir, '2026-10-18-real-site-form-marker-finalize.md');
  const tables: string[] = [
    '| Gate | Result | Output |\n|---|---|---|\n| default-404 | PASS | |\n| nav-closure | FAIL | NAV_CLOSURE_SPEC_INVALID: _navigation-spec.json desktop.items must be an array |',
    '| gate | result |\n|---|---|\n| default-404 | PASS |\n| nav-closure | FAIL |',
    '- default-404: PASS.\n- nav-closure: FAIL. `NAV_CLOSURE_SPEC_INVALID: desktop.items must be an array` in the fixture _navigation-spec.json.',
  ];
  try {
    fs.mkdirSync(logDir, { recursive: true });
    for (const table of tables) {
      fs.writeFileSync(log, '---\nresult: FAILED\n---\n' + table);
      const failures: string[] = runner.finalizeGateFailures(bc, 'real-site-form-marker');
      expect(failures.some((failure: string): boolean => failure.startsWith('nav-closure: FAIL'))).toBe(true);
      expect(failures).not.toContain('post-build gate table missing');
      fs.writeFileSync(log, '---\nresult: done\n---\n' + table.replace(/\bFAIL\b/g, 'PASS'));
      expect(runner.finalizeGateFailures(bc, 'real-site-form-marker')).toEqual([]);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('finalize gate evidence ignores a recovered-failure narrative in a passing log', () => {
  // F3: fix-bf2-live-rerun7's finalize recovered a first-build
  // PAGE_MAP_SHAPE_MISMATCH and logged the retry prose in the same log that
  // recorded PASS on every gate. The pre-2242b1089 parser counted any
  // non-table line containing "fail" as a gate failure, rejecting the real
  // proof; the result-shaped bullet rule must admit it.
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-recovered-'));
  const bc: BlueprintConsumer = testConsumer(root);
  const logDir: string = path.join(root, '.spec/development/logs/dev-build-astro');
  const log: string = path.join(logDir, '2026-10-18-real-site-first-form-status-finalize.md');
  try {
    fs.mkdirSync(logDir, { recursive: true });
    fs.writeFileSync(log, [
      '---', 'result: done', '---',
      '11. .page-bindings.json: 5 bindings (/, /contact/, /404, /thank-you/, /form-error/). Paths are project-relative. The batch returned workspace-relative paths, which made page-map fail with PAGE_MAP_SHAPE_MISMATCH on the first build. Normalized and rebuilt.',
      '| gate | exit | result |', '|---|---|---|',
      '| default-404 | 0 | PASS |',
      '| page-map | 0 | PASS |',
      '| nav-closure | 0 | PASS |',
      '',
      'Final Status: PASS',
    ].join('\n'));
    expect(runner.finalizeGateFailures(bc, 'real-site-first-form-status')).toEqual([]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('finalize gate evidence rejects the real three-column failure table and missing evidence', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-gates-'));
  const bc: BlueprintConsumer = testConsumer(root);
  const logDir: string = path.join(root, '.spec/development/logs/dev-build-astro');
  const log: string = path.join(logDir, '2026-10-18-real-site-first-form-status-finalize.md');
  try {
    fs.mkdirSync(logDir, { recursive: true });
    fs.writeFileSync(log, [
      '---', 'result: FAILED', '---',
      '| gate | exit | result |', '|---|---|---|',
      '| architecture-compliance | 1 | FAIL: Check 16 composition parity, 7 violations |',
      '| h1-meta-content | 1 | FAIL: `META_H1_EMPTY:/about.html` |',
      '| default-404 | 0 | PASS |',
    ].join('\n'));
    const failures: string[] | null = runner.finalizeGateFailures(bc, 'real-site-first-form-status');
    expect(failures).toContain('architecture-compliance: FAIL: Check 16 composition parity, 7 violations');
    expect(failures).toContain('h1-meta-content: FAIL: `META_H1_EMPTY:/about.html`');
    fs.writeFileSync(log, '---\nresult: done\n---\n| gate | exit | result |\n|---|---|---|\n| default-404 | 0 | PASS |\n');
    expect(runner.finalizeGateFailures(bc, 'real-site-first-form-status')).toEqual([]);
    fs.writeFileSync(log, '---\nresult: done\n---\n');
    expect(runner.finalizeGateFailures(bc, 'real-site-first-form-status')).not.toEqual([]);
    fs.rmSync(log);
    expect(runner.finalizeGateFailures(bc, 'real-site-first-form-status')).not.toEqual([]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Case registration — the three new --case names resolve under the real prefix.
// ---------------------------------------------------------------------------

test('the three capture cases register under the runner real- prefix', () => {
  const names = (runner as unknown as { REAL_CASE_NAMES: string[] }).REAL_CASE_NAMES;
  expect(names).toContain('real-site-repeat-empty');
  expect(names).toContain('real-site-first-form-status');
  expect(names).toContain('real-site-form-marker');
  // Existing cases stay registered and unchanged in name.
  expect(names).toContain('real-site-form');
  expect(names).toContain('real-landing-noform');
});

// ---------------------------------------------------------------------------
// Read-only boundary — armed by CALL_LOG_READ_ONLY on the preload shim.
// ---------------------------------------------------------------------------

test('armed shim refuses a POST before sending and forwards a GET', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'formspark-ro-'));
  const probeLog = path.join(dir, 'probe.jsonl');
  const script = [
    'let post = "";',
    'try { await fetch("https://api.formspark.io/forms", { method: "POST", body: "{}" }); post = "sent"; }',
    'catch (e) { post = String(e && e.message ? e.message : e); }',
    'let get = "";',
    'try { await fetch("http://127.0.0.1:9/"); get = "response"; }',
    'catch (e) { get = "rejected:" + String(e && e.name ? e.name : e); }',
    'console.log(JSON.stringify({ post, get }));',
  ].join('\n');
  const proc = Bun.spawnSync(['bun', '--preload', SHIM, '-e', script], {
    env: { ...process.env, CALL_LOG: probeLog, CALL_LOG_READ_ONLY: '1' },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  try {
    expect(proc.exitCode).toBe(0);
    const out = JSON.parse(proc.stdout.toString()) as { post: string; get: string };
    // Refused before send: the shim's named error, never a network failure.
    expect(out.post).toContain('FORMSPARK_READ_ONLY_REFUSED');
    // The GET crosses the boundary and dies at the socket, which is the proof
    // it was forwarded: the boundary never raised for a read method.
    expect(out.get.startsWith('rejected:')).toBe(true);

    const lines = fs.readFileSync(probeLog, 'utf8').split('\n').filter((l) => l.trim() !== '');
    const entries = lines.map((l) => JSON.parse(l) as { method: string; path: string; refused?: string });
    const postEntry = entries.find((e) => e.method === 'POST');
    const getEntry = entries.find((e) => e.method === 'GET');
    expect(postEntry?.refused).toBe('read-only');
    expect(postEntry?.path).toContain('api.formspark.io/forms');
    expect(getEntry).toBeDefined();
    expect(getEntry?.refused).toBeUndefined();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('unarmed shim logs and forwards mutations (existing cases unchanged)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'formspark-ro-off-'));
  const probeLog = path.join(dir, 'probe.jsonl');
  const script = [
    'let post = "";',
    'try { await fetch("https://api.formspark.io/forms", { method: "POST", body: "{}" }); post = "sent"; }',
    'catch (e) { post = "rejected:" + String(e && e.name ? e.name : e); }',
    'console.log(JSON.stringify({ post }));',
  ].join('\n');
  const proc = Bun.spawnSync(['bun', '--preload', SHIM, '-e', script], {
    env: { ...process.env, CALL_LOG: probeLog },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  try {
    expect(proc.exitCode).toBe(0);
    const out = JSON.parse(proc.stdout.toString()) as { post: string };
    // Whatever the outcome, the refusal error name must not appear.
    expect(out.post).not.toContain('FORMSPARK_READ_ONLY_REFUSED');
    const entry = JSON.parse(
      fs.readFileSync(probeLog, 'utf8').split('\n').filter((l) => l.trim() !== '')[0],
    ) as { method: string; refused?: string };
    expect(entry.method).toBe('POST');
    expect(entry.refused).toBeUndefined();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('classifyCallLog counts refused entries and still flags their method', () => {
  const log = [
    '{"method":"GET","path":"api.formspark.io/me"}',
    '{"method":"POST","path":"api.formspark.io/forms","refused":"read-only"}',
    '',
  ].join('\n');
  const summary = classifyCallLog(log);
  expect(summary.refused).toBe(1);
  // A refused mutation still counts as a mutation attempt, so the case that
  // attempted it fails by name under a get-only or zero budget.
  expect(summary.mutations).toBe(1);
  const failures = checkCallExpectation(summary, 'get-only');
  expect(failures.some((f) => f.startsWith('call-log-mutations'))).toBe(true);
  expect(checkCallExpectation(summary, 'zero').some((f) => f.startsWith('call-log-not-empty'))).toBe(true);
});

// ---------------------------------------------------------------------------
// Marker composition — FixturePage.form.actionMarker plants the literal marker.
// ---------------------------------------------------------------------------

test('compositionJson emits the formspark action marker only when actionMarker is set', () => {
  const compositionJson = (fixture as unknown as {
    compositionJson: (page: {
      unit_id: string; route: string; title: string;
      sections: Array<{ id: string; component: string }>;
      form?: { purpose: string; actionMarker?: boolean };
    }) => string;
  }).compositionJson;
  const page = {
    unit_id: 'contact', route: '/contact/', title: 'Fixture Contact',
    sections: [{ id: 'form', component: 'comp-section-form' }],
    form: { purpose: 'contact' as const, actionMarker: true as const },
  };
  const marked = JSON.parse(compositionJson(page)) as {
    sections: Array<{ binding?: { props?: { action?: { literal?: string } } } }>;
  };
  const action = marked.sections[0].binding?.props?.action;
  expect(action?.literal).toBe('formspark');

  const resolved = JSON.parse(compositionJson({ ...page, form: { purpose: 'contact' } })) as typeof marked;
  expect(resolved.sections[0].binding?.props?.action?.literal).toContain('submit-form.com/');
});

// ---------------------------------------------------------------------------
// Retained-form read-back readiness (B final F2).
// ---------------------------------------------------------------------------

const GOOD_READBACK = {
  name: 'akrogon-proof-20261010-4',
  spamProtection: 'BOTPOISON',
  notificationEmails: ['ijuras@gmail.com', 'tamdomadoo@gmail.com'],
};

test('checkRetainedReadBack accepts a ready retained form and rejects drift', () => {
  const checkRetainedReadBack = (runner as unknown as {
    checkRetainedReadBack: (readBack: unknown) => string[];
  }).checkRetainedReadBack;
  expect(checkRetainedReadBack(GOOD_READBACK)).toEqual([]);
  expect(checkRetainedReadBack({ ...GOOD_READBACK, spamProtection: 'NONE' })).not.toEqual([]);
  expect(checkRetainedReadBack({ ...GOOD_READBACK, name: 'other-form' })).not.toEqual([]);
  expect(
    checkRetainedReadBack({ ...GOOD_READBACK, notificationEmails: ['only@example.com'] }),
  ).not.toEqual([]);
});

// ---------------------------------------------------------------------------
// Named-case failure propagation — criterion 4 (repeat-empty missing seed).
// ---------------------------------------------------------------------------

test('a failed seed assertion fails the repeat-empty case by name', () => {
  const realCaseFailures = (runner as unknown as {
    realCaseFailures: (assertions: Array<{ check: string; pass: boolean; detail?: string }>) => string[];
  }).realCaseFailures;
  const failures = realCaseFailures([
    { check: 'prep-clean', pass: true },
    { check: 'prior-forms-yaml-preserved', pass: false, detail: 'forms.yaml absent' },
  ]);
  expect(failures).toHaveLength(1);
  expect(failures[0]).toMatch(/^prior-forms-yaml-preserved/);

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'repeat-empty-'));
  try {
    // Missing prior forms.yaml: the seed assertion is what the case runs.
    expect(hasBuiltFormDeclaration(root, 'website', 'site/contact', 'DflCxYxDi')).toBe(false);
    const forms = path.join(root, '.spec/workspaces/website/deliverables/development/forms/forms.yaml');
    fs.mkdirSync(path.dirname(forms), { recursive: true });
    fs.writeFileSync(
      forms,
      '$schema: forms-config-v1\nforms:\n  - form_key: site/contact\n    form_id: DflCxYxDi\n    spam_protection: botpoison\n    source_ref: /.spec/shared/business/integrations/formspark.yaml\n',
    );
    expect(hasBuiltFormDeclaration(root, 'website', 'site/contact', 'DflCxYxDi')).toBe(true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }

  const { pass, report } = buildReport({}, [
    {
      case: 'real-site-repeat-empty',
      dispatch: null,
      call_log: classifyCallLog(''),
      form_keys: null,
      verdict: { pass: false, failures },
    },
  ]);
  expect(pass).toBe(false);
  expect(report.failed_cases).toEqual(['real-site-repeat-empty']);
});
