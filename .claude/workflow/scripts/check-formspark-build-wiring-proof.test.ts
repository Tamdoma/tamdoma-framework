// CHECK FORMSPARK BUILD WIRING PROOF - unit half of the run/check pair for
// the live prep/forms-provision proof (plan D11). Exercises the exported
// assertion helpers from run-formspark-build-wiring-proof.ts on fixture
// strings only; it never spawns a consumer or a claude session and never
// touches the network.

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect, test } from 'bun:test';
import {
  hasBuiltFormDeclaration,
  classifyCallLog,
  checkCallExpectation,
  parseProvisionHalt,
  verifyFormKeys,
  verdictCase,
  buildReport,
  type CaseEvidence,
  type CaseSpec,
  type ReportCase,
} from './run-formspark-build-wiring-proof';

// ---------------------------------------------------------------------------
// classifyCallLog + checkCallExpectation
// ---------------------------------------------------------------------------

const GET_ONLY_LOG = [
  '{"method":"GET","path":"api.formspark.io/me"}',
  '{"method":"GET","path":"api.formspark.io/workspaces?limit=100"}',
  '{"method":"GET","path":"api.formspark.io/forms/DflCxYxDi"}',
  '',
].join('\n');

const PENDING_CREATE_LOG = [
  '{"method":"GET","path":"api.formspark.io/me"}',
  '{"method":"GET","path":"api.formspark.io/workspaces?limit=100"}',
  '{"method":"GET","path":"api.formspark.io/forms?workspaceId=ws1&limit=100"}',
  '{"method":"POST","path":"api.formspark.io/forms"}',
  '{"method":"GET","path":"api.formspark.io/forms/Ab1Cd2Ef3"}',
  '{"method":"PATCH","path":"api.formspark.io/forms/Ab1Cd2Ef3"}',
  '',
].join('\n');

test('classifyCallLog counts methods and collects entries', () => {
  const summary = classifyCallLog(PENDING_CREATE_LOG);
  expect(summary.total).toBe(6);
  expect(summary.get).toBe(4);
  expect(summary.post).toBe(1);
  expect(summary.patch).toBe(1);
  expect(summary.mutations).toBe(2);
  expect(summary.invalid).toBe(0);
  expect(summary.entries[3]).toEqual({ method: 'POST', path: 'api.formspark.io/forms' });
});

test('classifyCallLog flags unparseable lines', () => {
  const summary = classifyCallLog('{"method":"GET","path":"a"}\nnot json\n');
  expect(summary.total).toBe(1);
  expect(summary.invalid).toBe(1);
});

test('empty log satisfies the zero expectation', () => {
  const summary = classifyCallLog('');
  expect(summary.total).toBe(0);
  expect(checkCallExpectation(summary, 'zero')).toEqual([]);
});

test('zero expectation fails on any line', () => {
  const failures = checkCallExpectation(classifyCallLog(GET_ONLY_LOG), 'zero');
  expect(failures.some((failure) => failure.startsWith('call-log-not-empty'))).toBe(true);
});

test('get-only expectation passes on GETs and fails on mutations', () => {
  expect(checkCallExpectation(classifyCallLog(GET_ONLY_LOG), 'get-only')).toEqual([]);
  const failures = checkCallExpectation(classifyCallLog(PENDING_CREATE_LOG), 'get-only');
  expect(failures.some((failure) => failure.startsWith('call-log-mutations'))).toBe(true);
});

test('pending-create allows one POST and one PATCH only', () => {
  expect(checkCallExpectation(classifyCallLog(PENDING_CREATE_LOG), 'pending-create')).toEqual([]);
  const doublePost = PENDING_CREATE_LOG + '{"method":"POST","path":"api.formspark.io/forms"}\n';
  const failures = checkCallExpectation(classifyCallLog(doublePost), 'pending-create');
  expect(failures).toContain('call-log-posts: 2 > 1');
  const withDelete = PENDING_CREATE_LOG + '{"method":"DELETE","path":"api.formspark.io/forms/x"}\n';
  expect(checkCallExpectation(classifyCallLog(withDelete), 'pending-create')).toContain(
    'call-log-unexpected-mutations: put 0, delete 1, other 0',
  );
});

test('get-plus-one-patch allows a single PATCH with GETs', () => {
  const warnPathLog = [
    '{"method":"GET","path":"api.formspark.io/me"}',
    '{"method":"GET","path":"api.formspark.io/workspaces?limit=100"}',
    '{"method":"GET","path":"api.formspark.io/forms/nqyUz0BsP"}',
    '{"method":"PATCH","path":"api.formspark.io/forms/nqyUz0BsP"}',
    '{"method":"GET","path":"api.formspark.io/forms/nqyUz0BsP"}',
    '',
  ].join('\n');
  expect(checkCallExpectation(classifyCallLog(warnPathLog), 'get-plus-one-patch')).toEqual([]);
  const withPost = warnPathLog + '{"method":"POST","path":"api.formspark.io/forms"}\n';
  expect(
    checkCallExpectation(classifyCallLog(withPost), 'get-plus-one-patch').some((failure) =>
      failure.startsWith('call-log-unexpected-mutations'),
    ),
  ).toBe(true);
});

// ---------------------------------------------------------------------------
// parseProvisionHalt
// ---------------------------------------------------------------------------

const DONE_LOG = [
  '---',
  'status: success',
  'result: done',
  '---',
  'DONE',
  '{"ok":true,"status":"ready","entries":[{"key":"site/contact","form_id":"DflCxYxDi","protection":"ready"}],"actions":[],"problems":[],"info":[],"recipients_confirmation_unknown":[],"artifact":".temp/integrations/formspark/provision-x.json"}',
  '',
].join('\n');

const HALT_LOG = [
  '---',
  'status: success',
  'result: halted',
  '---',
  'HALT: FORMSPARK_PROVISION_ACTION_NEEDED',
  'problems: []',
  'actions: [{"type":"botpoison-paste","key":"site/quote"}]',
  '',
].join('\n');

const WARN_LOG = [
  '---',
  'status: success',
  'result: done',
  '---',
  'DONE',
  'WARN: recipients unconfirmed for offer/offer-d/lead',
  '',
].join('\n');

test('parseProvisionHalt reads a DONE log and captures the result JSON', () => {
  const outcome = parseProvisionHalt(DONE_LOG);
  expect(outcome.outcome).toBe('done');
  expect(outcome.halt).toBeNull();
  expect(outcome.warn_count).toBe(0);
  expect(outcome.provision_result).not.toBeNull();
  expect((outcome.provision_result as { status: string }).status).toBe('ready');
});

test('parseProvisionHalt reads a HALT line and its code', () => {
  const outcome = parseProvisionHalt(HALT_LOG);
  expect(outcome.outcome).toBe('halted');
  expect(outcome.halt).toBe('FORMSPARK_PROVISION_ACTION_NEEDED');
});

test('parseProvisionHalt counts WARN lines without halting', () => {
  const outcome = parseProvisionHalt(WARN_LOG);
  expect(outcome.outcome).toBe('done');
  expect(outcome.warn_count).toBe(1);
});

test('parseProvisionHalt reports unknown on an empty log', () => {
  expect(parseProvisionHalt('no outcome recorded').outcome).toBe('unknown');
});

// ---------------------------------------------------------------------------
// verifyFormKeys
// ---------------------------------------------------------------------------

const FORM_KEYS_YAML = [
  '$schema: form-keys-v1',
  'forms:',
  '  - key: site/contact',
  '    owner: site',
  '    form_id: DflCxYxDi',
  '    botpoison_public_key: pk_test123',
  '    routes: [/contact/]',
  '',
].join('\n');

test('verifyFormKeys accepts the written form-keys-v1 map', () => {
  const check = verifyFormKeys(FORM_KEYS_YAML, [{ key: 'site/contact', form_id: 'DflCxYxDi', routes: ['/contact/'] }]);
  expect(check.failures).toEqual([]);
  expect(check.pass).toBe(true);
  expect(check.forms).not.toBeNull();
});

test('verifyFormKeys fails on wrong form_id and missing route', () => {
  const check = verifyFormKeys(FORM_KEYS_YAML, [{ key: 'site/contact', form_id: 'other999', routes: ['/contact/', '/missing/'] }]);
  expect(check.pass).toBe(false);
  expect(check.failures.some((failure) => failure.startsWith('form-id-mismatch'))).toBe(true);
  expect(check.failures).toContain('route-missing: site/contact /missing/');
});

test('verifyFormKeys fails when a key entry is absent', () => {
  const check = verifyFormKeys(FORM_KEYS_YAML, [{ key: 'offer/offer-b/lead', form_id: 'uNRYbCWJe', routes: ['/offer-b/'] }]);
  expect(check.pass).toBe(false);
  expect(check.failures).toContain('key-missing: no forms[] entry with key offer/offer-b/lead');
});

test('verifyFormKeys enforces owner scope and botpoison_public_key', () => {
  const badOwner = FORM_KEYS_YAML.replace('owner: site', 'owner: offer/x');
  expect(verifyFormKeys(badOwner, [{ key: 'site/contact', form_id: 'DflCxYxDi', routes: [] }]).failures).toContain(
    'owner-mismatch: site/contact expected site, got offer/x',
  );
  const noKey = FORM_KEYS_YAML.replace('    botpoison_public_key: pk_test123\n', '');
  expect(verifyFormKeys(noKey, [{ key: 'site/contact', form_id: 'DflCxYxDi', routes: [] }]).failures).toContain(
    'botpoison-key-missing: site/contact',
  );
});

const EMPTY_FORM_KEYS = '$schema: form-keys-v1\nforms: []\n';

test('verifyFormKeys accepts the empty form-keys-v1 map', () => {
  const check = verifyFormKeys(EMPTY_FORM_KEYS, []);
  expect(check.failures).toEqual([]);
  expect(check.pass).toBe(true);
  expect(check.forms).toEqual([]);
});

test('verifyFormKeys fails on schema mismatch and unparseable text', () => {
  expect(verifyFormKeys('$schema: other\nforms: []\n', []).failures[0]).toContain('schema-mismatch');
  expect(verifyFormKeys(': [broken', []).failures[0]).toContain('form-keys-unparseable');
  expect(verifyFormKeys('[]\n', []).failures).toContain('form-keys-not-an-object');
});

const FORM_KEYS_YAML_UPLOAD = FORM_KEYS_YAML.replace('    routes: [/contact/]', '    file_upload_field: crtezi\n    routes: [/contact/]');

test('verifyFormKeys passes a row carrying the expected file_upload_field', () => {
  const check = verifyFormKeys(FORM_KEYS_YAML_UPLOAD, [{ key: 'site/contact', form_id: 'DflCxYxDi', routes: ['/contact/'], file_upload_field: 'crtezi' }]);
  expect(check.failures).toEqual([]);
  expect(check.pass).toBe(true);
});

test('verifyFormKeys fails when the expected file_upload_field is absent or different', () => {
  const missing = verifyFormKeys(FORM_KEYS_YAML, [{ key: 'site/contact', form_id: 'DflCxYxDi', routes: ['/contact/'], file_upload_field: 'crtezi' }]);
  expect(missing.pass).toBe(false);
  expect(missing.failures).toContain('upload-field-mismatch: site/contact expected crtezi, got undefined');
  const different = verifyFormKeys(FORM_KEYS_YAML_UPLOAD, [{ key: 'site/contact', form_id: 'DflCxYxDi', routes: ['/contact/'], file_upload_field: 'prilozi' }]);
  expect(different.pass).toBe(false);
  expect(different.failures).toContain('upload-field-mismatch: site/contact expected prilozi, got crtezi');
});

// ---------------------------------------------------------------------------
// verdictCase + buildReport
// ---------------------------------------------------------------------------

function evidence(overrides: Partial<CaseEvidence> = {}): CaseEvidence {
  return {
    dispatched: true,
    log_outcome: parseProvisionHalt(DONE_LOG),
    call_log: classifyCallLog(GET_ONLY_LOG),
    form_keys: verifyFormKeys(FORM_KEYS_YAML, [{ key: 'site/contact', form_id: 'DflCxYxDi', routes: ['/contact/'] }]),
    form_keys_written: true,
    ...overrides,
  };
}

const SITE_SPEC: CaseSpec = {
  name: 'local-business',
  calls: 'get-only',
  expect_forms: [{ key: 'site/contact', form_id: 'DflCxYxDi', routes: ['/contact/'] }],
  expect_halt: null,
  expect_warn_min: 0,
  rerun_of: null,
};

test('verdictCase passes a clean ready-path case', () => {
  expect(verdictCase(SITE_SPEC, evidence()).failures).toEqual([]);
});

test('verdictCase fails on missing dispatch, log and form-keys', () => {
  const { failures } = verdictCase(SITE_SPEC, evidence({ dispatched: false, log_outcome: null, form_keys: null }));
  expect(failures.some((failure) => failure.startsWith('no-dispatch'))).toBe(true);
  expect(failures).toContain('run-log-missing');
  expect(failures).toContain('form-keys-missing');
});

test('verdictCase enforces the expected halt code', () => {
  const spec: CaseSpec = { ...SITE_SPEC, name: 'pending-path', calls: 'pending-create', expect_forms: null, expect_halt: 'FORMSPARK_PROVISION_ACTION_NEEDED' };
  const pass = verdictCase(spec, evidence({ log_outcome: parseProvisionHalt(HALT_LOG), call_log: classifyCallLog(PENDING_CREATE_LOG) }));
  expect(pass.failures).toEqual([]);
  const wrongHalt = verdictCase(spec, evidence({ call_log: classifyCallLog(PENDING_CREATE_LOG) }));
  expect(wrongHalt.failures.some((failure) => failure.startsWith('halt-mismatch'))).toBe(true);
});

test('verdictCase expects the empty map on a no-form case: absent file or stray rows fail', () => {
  const noForm: CaseSpec = { ...SITE_SPEC, name: 'no-form-control', calls: 'zero', expect_forms: [] };

  const written = verdictCase(noForm, evidence({
    call_log: classifyCallLog(''),
    form_keys: verifyFormKeys(EMPTY_FORM_KEYS, []),
  }));
  expect(written.failures).toEqual([]);

  const missing = verdictCase(noForm, evidence({
    call_log: classifyCallLog(''),
    form_keys: null,
    form_keys_written: false,
  }));
  expect(missing.failures).toContain('form-keys-missing');

  const strayRows = verdictCase(noForm, evidence({
    call_log: classifyCallLog(''),
    form_keys: verifyFormKeys(FORM_KEYS_YAML, []),
  }));
  expect(strayRows.failures).toContain('form-keys-not-empty: 1');
});

test('verdictCase rejects a written map on a pre-publish halt case and enforces WARN minimum', () => {
  const halted: CaseSpec = { ...SITE_SPEC, name: 'problems-before-api', calls: 'zero', expect_forms: 'absent' };
  const { failures } = verdictCase(halted, evidence({ call_log: classifyCallLog('') }));
  expect(failures).toContain('form-keys-unexpected: file written for a no-form case');

  const warnSpec: CaseSpec = { ...SITE_SPEC, name: 'recipients-warn', calls: 'get-plus-one-patch', expect_warn_min: 1 };
  const warnVerdict = verdictCase(warnSpec, evidence({ call_log: classifyCallLog(GET_ONLY_LOG) }));
  expect(warnVerdict.failures.some((failure) => failure.startsWith('warn-missing'))).toBe(true);
});

test('buildReport aggregates verdicts into pass and failed_cases', () => {
  const cases: ReportCase[] = [
    { case: 'local-business', dispatch: [], call_log: classifyCallLog(GET_ONLY_LOG), form_keys: null, verdict: { pass: true, failures: [] } },
    { case: 'no-form-control', dispatch: [], call_log: classifyCallLog(''), form_keys: null, verdict: { pass: false, failures: ['expected-done: got unknown'] } },
  ];
  const { pass, report } = buildReport({ model: 'm' }, cases);
  expect(pass).toBe(false);
  expect(report.failed_cases).toEqual(['no-form-control']);
  expect(report.proof).toBe('formspark-build-wiring');
  const allPass = buildReport({}, cases.slice(0, 1));
  expect(allPass.pass).toBe(true);
});

test('a hook-refused declaration in the log cannot replace forms.yaml', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'formspark-declaration-'));
  try {
    const logs: string = path.join(root, '.spec/development/logs/dev-build-astro');
    fs.mkdirSync(logs, { recursive: true });
    fs.writeFileSync(path.join(logs, 'proof-declare.md'), 'Attempted merge: site/contact DflCxYxDi. Write refused by orchestrator-write.');
    expect(hasBuiltFormDeclaration(root, 'website', 'site/contact', 'DflCxYxDi')).toBe(false);
    const forms: string = path.join(root, '.spec/workspaces/website/deliverables/development/forms/forms.yaml');
    fs.mkdirSync(path.dirname(forms), { recursive: true });
    fs.writeFileSync(forms, 'forms:\n  - form_key: site/contact\n    form_id: DflCxYxDi\n    spam_protection: botpoison\n    source_ref: /.spec/shared/business/integrations/formspark.yaml\n');
    expect(hasBuiltFormDeclaration(root, 'website', 'site/contact', 'DflCxYxDi')).toBe(true);
    expect(hasBuiltFormDeclaration(root, 'website', 'site/contact', 'different-id')).toBe(false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
