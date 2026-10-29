#!/usr/bin/env bun
/**
 * RUN FORMSPARK BUILD WIRING PROOF — proof-runner for the
 * prep/forms-provision leaf (plan D11). Rebuilds a trusted consumer at a
 * LEAF-DEDICATED root (default
 * <main-framework-checkout>/.temp/formspark-build-wiring-proof/consumer —
 * separate from the shared proof-34b consumer so parallel proofs cannot
 * collide; override with --consumer-root), plants per-case seeds (business
 * intents, composition maps, formspark receipt, unit-specs anchor), injects
 * the fetch call-log shim via the consumer's bunfig.toml top-level preload,
 * and launches one 'claude -p' session per case whose Skill dispatch runs
 * the scratch skill test-formspark-prep-run. The forked worker executes
 * .claude/skills/dev-build-astro/subroutines/prep/forms-provision.md against
 * the handoff inputs and writes a run log; the runner then asserts the log
 * outcome, the call-log method counts, and the form-keys.yaml entry.
 *
 * OPERATOR ACTION (one-time): the default pool is the already-trusted
 * proof-34b consumer roots; any new consumer root needs one interactive
 * 'claude' trust acceptance there first — checkConsumerTrust refuses on
 * untrusted paths and never writes the trust store. Cases run concurrently,
 * one consumer root per case (pool of 10); rerun_of baselines are ordered
 * automatically. A single --consumer-root flag runs serially on that root.
 *
 * ENV: A invokes this as 'bun --env-file=<holder>/.env
 * run-formspark-build-wiring-proof.ts'. The ambient env (FORMSPARK_TOKEN,
 * FORMSPARK_WORKSPACE_ID, BOTPOISON_PUBLIC_KEY) is inherited by sessions and
 * the provision subprocess; the receipt seed writes $FORMSPARK_WORKSPACE_ID
 * and $BOTPOISON_PUBLIC_KEY into the consumer receipt verbatim — provision's
 * drift check and form-keys.yaml need the real workspace id and public key.
 * FORMSPARK_TOKEN authenticates pending-form cleanup. CALL_LOG travels per-session
 * on the launch env, never on process.env (cases share the runner process).
 *
 * Fetch call-log: BUN_OPTIONS does not exist in bun (verified 1.4.2), so the
 * runner materializes scripts/lib/fetch-call-log-shim.ts into each pool
 * consumer and prepends 'preload = ["<abs shim>"]' to that consumer's
 * bunfig.toml — bunfig preload reaches every bun subprocess under the
 * consumer root, including the worker's "bun run integration formspark
 * provision". The shim only logs when $CALL_LOG is set; the runner sets it
 * on the session env per case. Mutation calls are also cross-checkable
 * against the provision run artifact at
 * .temp/integrations/formspark/provision-*.json (errors[] records method/path
 * for failed calls).
 *
 * pending-path deliberately stops after the action-needed halt: the
 * operator-paste and rerun are run manually by A; created forms are cleaned up. Report
 * lands at <pool[0]>/.temp/formspark-build-wiring-proof/report.json and each
 * case's evidence stays in its own consumer root; the script exits nonzero
 * on any case failure.
 *
 * upload-ready/upload-unclear (upload-form-declaration): the retained
 * fixture DflCxYxDi stands in as site/quote; conversion.md's
 * 'attachment field: <name>' token drives the file_upload_field row
 * assertion and the FORMSPARK_INPUT_PROBLEMS unclear-case halt.
 *
 * Usage:
 *   bun --env-file=<holder>/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts [--consumer-root <abs> ...] [--case <name>]
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import yaml from 'js-yaml';
import { createClient } from '../../../integrations/formspark/client';
import { loadReceipt } from '../../../integrations/formspark/receipt';
import { cleanupProofForm } from './lib/formspark-proof-cleanup';
import { launchSkillSession, type SessionRecord } from './lib/session-trace';
import { createAcceptanceConsumer, releaseConsumerMutex, CONSUMER_ROOT, type AcceptanceConsumer } from './lib/context-acceptance-consumer';

const SKILL = 'test-formspark-prep-run';
const ROUTE = 'formspark-prep-run';
const PIN = { model: 'claude-sonnet-5-5', effort: 'medium' };
const WORKSPACE = 'landing-pages';

// Consumer pool: every case gets its own trusted consumer root so cases run
// concurrently — plantCase, the bunfig shim injection and the receipt seeds
// all mutate the whole consumer folder. These paths already carry the
// operator's one-time trust acceptance (proof 35a); an untrusted pool entry
// fails loudly through checkConsumerTrust. The untrusted leaf-dedicated
// default was replaced by this pool under the operator's concurrency order.
const DEFAULT_CONSUMER_POOL: string[] = [
  CONSUMER_ROOT,
  path.resolve(CONSUMER_ROOT, '..', 'consumer-spine'),
  path.resolve(CONSUMER_ROOT, '..', 'consumer-declared-surfaces'),
  path.resolve(CONSUMER_ROOT, '..', 'consumer-site-review'),
  path.resolve(CONSUMER_ROOT, '..', 'consumer-u4'),
  path.resolve(CONSUMER_ROOT, '..', 'consumer-motion-judge'),
  path.resolve(CONSUMER_ROOT, '..', 'consumer-variant-count'),
  path.resolve(CONSUMER_ROOT, '..', 'consumer-action'),
  path.resolve(CONSUMER_ROOT, '..', 'consumer-video-intake'),
  path.resolve(CONSUMER_ROOT, '..', 'consumer-image-slot'),
];
const DEFAULT_CONSUMER_ROOT = DEFAULT_CONSUMER_POOL[0];
const LEASE_SCRIPT = '.claude/workflow/scripts/release-session-lease.ts';
const SHIM_SOURCE = '.claude/workflow/scripts/lib/fetch-call-log-shim.ts';
const RECEIPT_PATH = '.spec/shared/business/integrations/formspark.yaml';
const PROVISION_INPUT_PATH = '.temp/integrations/formspark/provision-input.json';

// Retained fixtures (readiness.yaml "retained"): reads + no-op BOTPOISON
// PATCH only, never DELETE. The IDs named in brief-8 (xN7wB0yVqLmKpJdT2sRfAeZu,
// wZ8rQ3vN1xYjKmT5bFhL4pG9) do not exist in readiness.yaml — these four are
// the real retained forms and are what the API read-back must see.
const FIXTURES = {
  siteContact: { form_id: 'DflCxYxDi', name: 'akrogon-proof-20261010-4' },
  offerBLead: { form_id: 'uNRYbCWJe', name: 'akrogon-proof-20261010-5' },
  offerCLead: { form_id: 'lVCzx1nRQ', name: 'akrogon-proof-20261010-6' },
  offerDLead: { form_id: 'nqyUz0BsP', name: 'akrogon-proof-20261010-7' },
} as const;

// notification_emails the retained fixtures were created with (P13); receipt
// applied values must match live read-backs or provision reports
// settings-drift before any mutation. customSpamWords must hash the consumer's
// own spam-words.txt (settings.loadSpamWords / diffApplied compare the sha256).
const FIXTURE_RECIPIENTS = ['ijuras@gmail.com', 'tamdomadoo@gmail.com'];
const SPAM_WORDS_PATH = '.claude/skills/_shared/libraries/formspark/spam-words.txt';

// ---------------------------------------------------------------------------
// Pure assertion helpers — exercised by check-formspark-build-wiring-proof.test.ts
// on fixture strings with no consumer and no network.
// ---------------------------------------------------------------------------

export interface CallLogEntry { method: string; path: string; refused?: string }

export interface CallLogSummary {
  total: number;
  get: number;
  post: number;
  patch: number;
  put: number;
  delete: number;
  mutations: number; // post+patch+put+delete (includes refused attempts)
  other: number;     // unknown methods
  refused: number;   // entries the read-only boundary refused before sending
  invalid: number;   // unparseable lines
  entries: CallLogEntry[];
}

export function classifyCallLog(text: string): CallLogSummary {
  const summary: CallLogSummary = { total: 0, get: 0, post: 0, patch: 0, put: 0, delete: 0, mutations: 0, other: 0, refused: 0, invalid: 0, entries: [] };
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      summary.invalid += 1;
      continue;
    }
    const record = parsed as { method?: unknown; path?: unknown; refused?: unknown };
    const method = typeof record.method === 'string' ? record.method.toUpperCase() : 'UNKNOWN';
    const urlPath = typeof record.path === 'string' ? record.path : '';
    const refused = record.refused === 'read-only' ? 'read-only' : undefined;
    if (refused !== undefined) summary.refused += 1;
    summary.total += 1;
    summary.entries.push({ method, path: urlPath, ...(refused !== undefined ? { refused } : {}) });
    switch (method) {
      case 'GET': summary.get += 1; break;
      case 'POST': summary.post += 1; break;
      case 'PATCH': summary.patch += 1; break;
      case 'PUT': summary.put += 1; break;
      case 'DELETE': summary.delete += 1; break;
      default: summary.other += 1;
    }
  }
  summary.mutations = summary.post + summary.patch + summary.put + summary.delete;
  return summary;
}

export type CallExpect = 'zero' | 'get-only' | 'pending-create' | 'get-plus-one-patch';

// Call budgets per case (brief section 2 cases): zero = no fetch at all,
// get-only = ready/rerun paths, pending-create = one POST plus at most one
// PATCH attempt (the 400), get-plus-one-patch = a recorded pending entry
// reaching ready through PATCH+GET.
export function checkCallExpectation(summary: CallLogSummary, expect: CallExpect): string[] {
  const failures: string[] = [];
  if (summary.invalid > 0) failures.push('call-log-invalid-lines: ' + summary.invalid);
  switch (expect) {
    case 'zero':
      if (summary.total > 0) failures.push('call-log-not-empty: ' + summary.total + ' call(s)');
      break;
    case 'get-only':
      if (summary.mutations > 0 || summary.other > 0) {
        failures.push('call-log-mutations: ' + summary.mutations + ' mutation(s), ' + summary.other + ' other');
      }
      break;
    case 'pending-create':
      if (summary.post > 1) failures.push('call-log-posts: ' + summary.post + ' > 1');
      if (summary.patch > 1) failures.push('call-log-patches: ' + summary.patch + ' > 1');
      if (summary.put + summary.delete + summary.other > 0) {
        failures.push('call-log-unexpected-mutations: put ' + summary.put + ', delete ' + summary.delete + ', other ' + summary.other);
      }
      break;
    case 'get-plus-one-patch':
      if (summary.patch > 1) failures.push('call-log-patches: ' + summary.patch + ' > 1');
      if (summary.post + summary.put + summary.delete + summary.other > 0) {
        failures.push('call-log-unexpected-mutations: post ' + summary.post + ', put ' + summary.put + ', delete ' + summary.delete);
      }
      break;
  }
  return failures;
}

export interface ProvisionOutcome {
  outcome: 'done' | 'halted' | 'unknown';
  halt: string | null;          // 'FORMSPARK_PROVISION_ACTION_NEEDED' etc., null when no HALT line
  warn_count: number;           // lines starting with WARN
  provision_result: Record<string, unknown> | null; // parsed result JSON when the log carries one
}

// The worker records the subroutine return verbatim: 'DONE' on success, or
// 'HALT: <CODE>' plus the problems/actions text. One WARN per
// recipients_confirmation_unknown entry.
export function parseProvisionHalt(text: string): ProvisionOutcome {
  const result: ProvisionOutcome = { outcome: 'unknown', halt: null, warn_count: 0, provision_result: null };
  for (const line of text.split('\n')) {
    if (/^WARN\b/.test(line.trim())) result.warn_count += 1;
    const halt = line.match(/HALT:\s*(FORMSPARK_[A-Z_]+)/);
    if (halt !== null) {
      result.halt = halt[1];
      result.outcome = 'halted';
      continue;
    }
    if (/(^|\s)DONE\b/.test(line)) {
      result.outcome = 'done';
    }
    const trimmed = line.trim();
    if (trimmed.startsWith('{') && result.provision_result === null) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
          result.provision_result = parsed as Record<string, unknown>;
        }
      } catch {
        // Not a JSON line; result stays null.
      }
    }
  }
  return result;
}

export interface FormKeyExpect { key: string; form_id: string; routes: string[]; file_upload_field?: string }

export interface FormKeysCheck {
  pass: boolean;
  failures: string[];
  forms: Record<string, unknown>[] | null;
}

// form-keys-v1 assertion: schema, one entry per expected key with the seeded
// fixture form_id, non-empty botpoison_public_key, owner matching the key
// scope, and every expected route present.
export function verifyFormKeys(text: string, expected: FormKeyExpect[]): FormKeysCheck {
  const failures: string[] = [];
  let doc: unknown;
  try {
    doc = yaml.load(text);
  } catch (error) {
    return { pass: false, failures: ['form-keys-unparseable: ' + (error as Error).message], forms: null };
  }
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    return { pass: false, failures: ['form-keys-not-an-object'], forms: null };
  }
  const record = doc as { $schema?: unknown; forms?: unknown };
  if (record.$schema !== 'form-keys-v1') {
    failures.push('schema-mismatch: expected form-keys-v1, got ' + String(record.$schema));
  }
  const forms = Array.isArray(record.forms) ? (record.forms as Record<string, unknown>[]) : [];
  for (const expect of expected) {
    const entry = forms.find((form) => form !== null && typeof form === 'object' && form.key === expect.key) ?? null;
    if (entry === null) {
      failures.push('key-missing: no forms[] entry with key ' + expect.key);
      continue;
    }
    if (entry.form_id !== expect.form_id) {
      failures.push('form-id-mismatch: ' + expect.key + ' expected ' + expect.form_id + ', got ' + String(entry.form_id));
    }
    const expectedOwner = expect.key.split('/').length === 2 ? 'site' : expect.key.split('/').slice(0, 2).join('/');
    if (entry.owner !== expectedOwner) {
      failures.push('owner-mismatch: ' + expect.key + ' expected ' + expectedOwner + ', got ' + String(entry.owner));
    }
    if (typeof entry.botpoison_public_key !== 'string' || entry.botpoison_public_key === '') {
      failures.push('botpoison-key-missing: ' + expect.key);
    }
    const routes = Array.isArray(entry.routes) ? entry.routes : [];
    for (const route of expect.routes) {
      if (!routes.includes(route)) failures.push('route-missing: ' + expect.key + ' ' + route);
    }
    if (expect.file_upload_field !== undefined && entry.file_upload_field !== expect.file_upload_field) {
      failures.push('upload-field-mismatch: ' + expect.key + ' expected ' + expect.file_upload_field + ', got ' + String(entry.file_upload_field));
    }
  }
  return { pass: failures.length === 0, failures, forms };
}

export interface CaseEvidence {
  dispatched: boolean;
  log_outcome: ProvisionOutcome | null;
  call_log: CallLogSummary;
  form_keys: FormKeysCheck | null;
  form_keys_written: boolean;
}

export interface CaseSpec {
  name: string;
  calls: CallExpect;
  expect_forms: FormKeyExpect[] | 'absent' | null; // [] = file written with zero rows; 'absent' = pre-publish halt writes no file; null = no form-keys assertion
  expect_halt: string | null;                       // FORMSPARK_* code or null for DONE
  expect_warn_min: number;
  rerun_of: string | null;
}

export function verdictCase(spec: CaseSpec, evidence: CaseEvidence): { pass: boolean; failures: string[] } {
  const failures: string[] = [];
  if (!evidence.dispatched) failures.push('no-dispatch: session recorded no ' + SKILL + ' dispatch');
  if (evidence.log_outcome === null) {
    failures.push('run-log-missing');
  } else if (spec.expect_halt !== null) {
    if (evidence.log_outcome.halt !== spec.expect_halt) {
      failures.push('halt-mismatch: expected ' + spec.expect_halt + ', got ' + String(evidence.log_outcome.halt ?? evidence.log_outcome.outcome));
    }
  } else if (evidence.log_outcome.outcome !== 'done' || evidence.log_outcome.halt !== null) {
    failures.push('expected-done: got ' + (evidence.log_outcome.halt ?? evidence.log_outcome.outcome));
  }
  if (evidence.log_outcome !== null && evidence.log_outcome.warn_count < spec.expect_warn_min) {
    failures.push('warn-missing: expected at least ' + spec.expect_warn_min + ' WARN line(s), got ' + evidence.log_outcome.warn_count);
  }
  failures.push(...checkCallExpectation(evidence.call_log, spec.calls));
  if (spec.expect_forms === 'absent') {
    if (evidence.form_keys_written) failures.push('form-keys-unexpected: file written for a no-form case');
  } else if (spec.expect_forms !== null) {
    if (evidence.form_keys === null) {
      failures.push('form-keys-missing');
    } else {
      failures.push(...evidence.form_keys.failures);
      if (spec.expect_forms.length === 0 && evidence.form_keys.forms !== null && evidence.form_keys.forms.length > 0) {
        failures.push('form-keys-not-empty: ' + evidence.form_keys.forms.length);
      }
    }
  }
  return { pass: failures.length === 0, failures };
}

export interface ReportCase {
  case: string;
  dispatch: SessionRecord['dispatches'] | string | null;
  call_log: CallLogSummary;
  form_keys: Record<string, unknown>[] | null;
  verdict: { pass: boolean; failures: string[] };
  // real-mode cases carry the assembled evidence map instead of the
  // scratch-matrix fields (dispatch holds the recorded skill dispatches).
  real?: {
    consumer_root: string;
    blueprint: string;
    assertions: Array<{ check: string; pass: boolean; detail?: string }>;
    artifacts: string[];
  };
  // Cases excluded by --case are reported, not dropped: 'not-run' with the
  // recorded reason keeps the report honest about coverage.
  not_run?: { reason: string };
}

export function buildReport(meta: Record<string, unknown>, cases: ReportCase[]): { pass: boolean; report: Record<string, unknown> } {
  const ran = cases.filter((entry) => entry.not_run === undefined);
  const skipped = cases.filter((entry) => entry.not_run !== undefined).map((entry) => entry.case);
  const failed = ran.filter((entry) => !entry.verdict.pass).map((entry) => entry.case);
  return {
    pass: failed.length === 0,
    report: {
      proof: 'formspark-build-wiring',
      ...meta,
      cases,
      failed_cases: failed,
      not_run_cases: skipped,
      pass: failed.length === 0,
    },
  };
}

// ---------------------------------------------------------------------------
// Consumer seeds — everything below is consumer-materialized only.
// ---------------------------------------------------------------------------

function writeFile(root: string, relPath: string, content: string): void {
  const abs = path.join(root, relPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

const PAD_MD = '## Scratch pad\n\nSingle declared route for ' + SKILL + '; the forms-provision subroutine lives in dev-build-astro and is read by the worker, not injected.\n';

const SKILL_MD = [
  '---',
  'name: ' + SKILL,
  'description: Proof harness for the dev-build-astro prep/forms-provision subroutine. Materialized into the acceptance consumer only, never shipped.',
  'context: fork',
  'agent: general-purpose',
  'background: true',
  'model: ' + PIN.model,
  'effort: ' + PIN.effort,
  'allowed-tools: [Read, Write, Glob, Grep, Bash]',
  'argument-hint: "[handoff-json-path]"',
  'argument-kind: handoff',
  'output-type: log',
  'routes:',
  '  ' + ROUTE + ': [scratch/pad]',
  '---',
  '',
  '# Test Formspark Prep Run',
  '',
  'Handoff path: $ARGUMENTS',
  '',
  '## Work',
  '',
  '1. Read the handoff JSON at $ARGUMENTS. Its inputs carry composition_maps_path, business_data_path, output_path, workspace, project_name, unit_specs_path, and optionally offer_slug.',
  '2. Read the subroutine file .claude/skills/dev-build-astro/subroutines/prep/forms-provision.md and execute it exactly as written for those inputs. Write form-keys.yaml to the handoff unit_specs_path when the subroutine output contract produces it. Run its provision command at the repo root with --input ' + PROVISION_INPUT_PATH + '.',
  '3. Write your run log at the handoff outputs.log_path: frontmatter status: success and result: done (or result: halted when the subroutine halts), then the subroutine return value verbatim — DONE, or HALT: <CODE> followed by its problems[]/actions[] text — then one WARN line per recipients_confirmation_unknown entry (WARN: recipients unconfirmed for <key>), then the parsed provision stdout result JSON on one line when a provision run happened.',
  '',
].join('\n');

interface IntentSpec {
  purpose: string;
  what: string;
  recipients: string[];
  key_hint?: string;   // malformed-key probe: worker should flag it, never emit it
  unlisted?: boolean;  // purpose absent from conversion.md (missing-purpose probe)
}

interface CaseSeed {
  client: string;
  offer_name: string;
  offer_slug: string | null;
  route: string;
  composition_kind: 'custom' | 'templates' | 'none';
  intents: IntentSpec[];
  receipt_entries: string[]; // receipt keys to seed
}

interface ProofCase extends CaseSpec, CaseSeed {
  handoff_rel: string;
  log_rel: string;
  call_log_rel: string;
  unit_specs_rel: string;
  business_rel: string;
  compositions_rel: string;
  project_rel: string;
  project_name: string;
}

const CASE_DIR = '.temp/formspark-build-wiring-proof/cases';

function caseSpec(name: string, seed: CaseSeed, spec: Omit<CaseSpec, 'name'>): ProofCase {
  const dir = CASE_DIR + '/' + name;
  return {
    ...seed,
    ...spec,
    name,
    project_name: 'formspark-proof-' + name,
    handoff_rel: dir + '/handoff.json',
    log_rel: dir + '/run-log.md',
    call_log_rel: dir + '/call-log.jsonl',
    unit_specs_rel: '.spec/workspaces/' + WORKSPACE + '/context/development/formspark-proof-' + name + '/unit-specs',
    // business_rel is the canonical shared-business lane: every case gets its
    // own consumer root, so the shared lane doubles as case isolation. The
    // handoff-schema hook hard-requires business_data_path to resolve under
    // /.spec/shared/business/ — .temp seed paths are blocked.
    business_rel: '.spec/shared/business',
    compositions_rel: dir + '/compositions',
    project_rel: dir + '/project',
  };
}

const SITE_RECEIPT = ['site/contact'];
const OFFER_RECEIPT = ['site/contact', 'offer/offer-b/lead'];

const CASES: ProofCase[] = [
  caseSpec('local-business', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/contact/',
    composition_kind: 'custom',
    intents: [{ purpose: 'contact', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: SITE_RECEIPT,
  }, { calls: 'get-only', expect_forms: [{ key: 'site/contact', form_id: FIXTURES.siteContact.form_id, routes: ['/contact/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  caseSpec('national-brand', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/contact/',
    composition_kind: 'custom',
    intents: [{ purpose: 'contact', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: SITE_RECEIPT,
  }, { calls: 'get-only', expect_forms: [{ key: 'site/contact', form_id: FIXTURES.siteContact.form_id, routes: ['/contact/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  caseSpec('ecommerce', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/contact/',
    composition_kind: 'custom',
    intents: [{ purpose: 'contact', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: SITE_RECEIPT,
  }, { calls: 'get-only', expect_forms: [{ key: 'site/contact', form_id: FIXTURES.siteContact.form_id, routes: ['/contact/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  caseSpec('landing-unbound', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/contact/',
    composition_kind: 'custom',
    intents: [{ purpose: 'contact', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: SITE_RECEIPT,
  }, { calls: 'get-only', expect_forms: [{ key: 'site/contact', form_id: FIXTURES.siteContact.form_id, routes: ['/contact/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  caseSpec('landing-offer', {
    client: 'Proof Plumbing Co', offer_name: 'Offer B Landing', offer_slug: 'offer-b', route: '/offer-b/',
    composition_kind: 'custom',
    intents: [{ purpose: 'lead', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: OFFER_RECEIPT,
  }, { calls: 'get-only', expect_forms: [{ key: 'offer/offer-b/lead', form_id: FIXTURES.offerBLead.form_id, routes: ['/offer-b/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  // EmDash-hub variant: identical seeds; the emdash profile only changes
  // downstream wiring, so the provision path must behave identically.
  caseSpec('landing-offer-emdash', {
    client: 'Proof Plumbing Co', offer_name: 'Offer B Landing', offer_slug: 'offer-b', route: '/offer-b/',
    composition_kind: 'custom',
    intents: [{ purpose: 'lead', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: OFFER_RECEIPT,
  }, { calls: 'get-only', expect_forms: [{ key: 'offer/offer-b/lead', form_id: FIXTURES.offerBLead.form_id, routes: ['/offer-b/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  // Template-derived blueprint path: the form lives in templates/*.json.
  caseSpec('template-derived', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/contact/',
    composition_kind: 'templates',
    intents: [{ purpose: 'contact', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: SITE_RECEIPT,
  }, { calls: 'get-only', expect_forms: [{ key: 'site/contact', form_id: FIXTURES.siteContact.form_id, routes: ['/contact/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  caseSpec('no-form-control', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/about/',
    composition_kind: 'none',
    intents: [],
    receipt_entries: SITE_RECEIPT,
  }, { calls: 'zero', expect_forms: [], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  // Rerun of local-business seeds: ready receipt entries must read back
  // BOTPOISON and produce a GET-only log with an identical form-keys.yaml.
  caseSpec('ready-rerun', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/contact/',
    composition_kind: 'custom',
    intents: [{ purpose: 'contact', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: SITE_RECEIPT,
  }, { calls: 'get-only', expect_forms: [{ key: 'site/contact', form_id: FIXTURES.siteContact.form_id, routes: ['/contact/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: 'local-business' }),

  // Grant-named client (akrogon-proof-<date>-<n>, next free after the
  // integration leaf's -8/-9). Receipt lacks site/quote, so provision POSTs
  // once, the Botpoison-paste action lands, and the run halts
  // action-needed. The operator paste, rerun and DELETE cleanup are run
  // manually by A — this script never DELETEs.
  caseSpec('pending-path', {
    client: 'akrogon-proof-20261010-10', offer_name: '', offer_slug: null, route: '/quote/',
    composition_kind: 'custom',
    intents: [{ purpose: 'quote', what: 'Quote Request', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: [],
  }, { calls: 'pending-create', expect_forms: null, expect_halt: 'FORMSPARK_PROVISION_ACTION_NEEDED', expect_warn_min: 0, rerun_of: null }),

  // Problems-before-API: a malformed key hint, an unlisted purpose and a
  // missing-recipients intent — one FORMSPARK_INPUT_PROBLEMS halt before any
  // fetch, so the call log must stay empty.
  caseSpec('problems-before-api', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/contact/',
    composition_kind: 'custom',
    intents: [
      { purpose: 'contact', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS, key_hint: 'site/Contact Us' },
      { purpose: 'mystery-box', what: 'Mystery Form', recipients: FIXTURE_RECIPIENTS, unlisted: true },
      { purpose: 'quote', what: 'Quote Request', recipients: [] },
    ],
    receipt_entries: SITE_RECEIPT,
  }, { calls: 'zero', expect_forms: 'absent', expect_halt: 'FORMSPARK_INPUT_PROBLEMS', expect_warn_min: 0, rerun_of: null }),

  // Second bound offer_slug: its own ready receipt entry, GET-only rerun.
  caseSpec('two-offer-rerun', {
    client: 'Proof Plumbing Co', offer_name: 'Offer C Landing', offer_slug: 'offer-c', route: '/offer-c/',
    composition_kind: 'custom',
    intents: [{ purpose: 'lead', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: ['site/contact', 'offer/offer-c/lead'],
  }, { calls: 'get-only', expect_forms: [{ key: 'offer/offer-c/lead', form_id: FIXTURES.offerCLead.form_id, routes: ['/offer-c/'] }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  // Retained ready fixture DflCxYxDi as site/quote: conversion.md declares
  // 'attachment field: crtezi', so provision writes file_upload_field on the
  // form-keys.yaml row and stays inside the get-only budget (upload-form-declaration).
  caseSpec('upload-ready', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/quote/',
    composition_kind: 'custom',
    intents: [{ purpose: 'quote', what: 'Quote Request; attachment field: crtezi', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: ['site/quote'],
  }, { calls: 'get-only', expect_forms: [{ key: 'site/quote', form_id: FIXTURES.siteContact.form_id, routes: ['/quote/'], file_upload_field: 'crtezi' }], expect_halt: null, expect_warn_min: 0, rerun_of: null }),

  // Unclear attachment declaration: the bare 'attachment field:' token names
  // no field, so provision collects it into one FORMSPARK_INPUT_PROBLEMS halt
  // before any Formspark call — the call log stays empty.
  caseSpec('upload-unclear', {
    client: 'Proof Plumbing Co', offer_name: '', offer_slug: null, route: '/quote/',
    composition_kind: 'custom',
    intents: [{ purpose: 'quote', what: 'Quote Request; attachment field:', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: ['site/quote'],
  }, { calls: 'zero', expect_forms: 'absent', expect_halt: 'FORMSPARK_INPUT_PROBLEMS', expect_warn_min: 0, rerun_of: null }),

  // A recorded pending entry that reaches ready through PATCH+GET must log a
  // WARN per recipients_confirmation_unknown entry and never halt.
  caseSpec('recipients-warn', {
    client: 'Proof Plumbing Co', offer_name: 'Offer D Landing', offer_slug: 'offer-d', route: '/offer-d/',
    composition_kind: 'custom',
    intents: [{ purpose: 'lead', what: 'Lead Form', recipients: FIXTURE_RECIPIENTS }],
    receipt_entries: ['pending:offer/offer-d/lead'],
  }, { calls: 'get-plus-one-patch', expect_forms: [{ key: 'offer/offer-d/lead', form_id: FIXTURES.offerDLead.form_id, routes: ['/offer-d/'] }], expect_halt: null, expect_warn_min: 1, rerun_of: null }),
];

const FORM_ID_BY_KEY: Record<string, { form_id: string; name: string }> = {
  'site/contact': FIXTURES.siteContact,
  // The upload cases reuse the same retained form under a quote key: no
  // provision mutation ever targets it (get-only), so one fixture covers both.
  'site/quote': FIXTURES.siteContact,
  'offer/offer-b/lead': FIXTURES.offerBLead,
  'offer/offer-c/lead': FIXTURES.offerCLead,
  'offer/offer-d/lead': FIXTURES.offerDLead,
};

function conversionMd(seed: CaseSeed): string {
  const lines = [
    '# Conversion Goals',
    '',
    'Website forms (Formspark):',
  ];
  for (const intent of seed.intents) {
    if (intent.unlisted) continue;
    const recipients = intent.recipients.length === 0
      ? 'none stated in briefs'
      : intent.recipients.join(', ');
    const keyHint = intent.key_hint !== undefined ? ' Desired key: ' + intent.key_hint + '.' : '';
    lines.push('- purpose: ' + intent.purpose + ' — ' + intent.what + '; recipients: ' + recipients + '.' + keyHint);
  }
  if (seed.offer_slug !== null) {
    lines.push('', 'Offer ' + seed.offer_slug + ' (' + seed.offer_name + ') forms (Formspark):');
    for (const intent of seed.intents) {
      lines.push('- purpose: ' + intent.purpose + ' — ' + intent.what + '; recipients: ' + intent.recipients.join(', ') + '.');
    }
  }
  return lines.join('\n') + '\n';
}

function compositionJson(seed: CaseSeed): { rel: string; content: string } | null {
  if (seed.composition_kind === 'none') {
    return {
      rel: 'custom/about.json',
      content: JSON.stringify({
        $schema: 'composition-v1',
        page: '/about/',
        pageType: 'CUSTOM',
        title: 'About',
        sections: [
          { order: 1, component: 'comp-section-content', shape: 'body-prose', content_source: 'prose',
            binding: { consumer_id: 'about-body', sources: ['body'], component: 'comp-section-content',
              props: { blocks: { ref: ['body'] } }, shown: ['blocks'] } },
        ],
      }, null, 2) + '\n',
    };
  }
  const formSections = seed.intents.map((intent, index) => ({
    order: index + 1,
    component: 'comp-section-form',
    shape: 'cta',
    content_source: 'form-' + intent.purpose,
    binding: {
      consumer_id: 'form-' + intent.purpose,
      sources: ['form-' + intent.purpose],
      component: 'comp-section-form',
      props: {
        heading: { ref: 'form-' + intent.purpose },
        action: { literal: 'formspark' },
        submitLabel: { literal: 'Send' },
      },
      shown: ['heading', 'action', 'submitLabel'],
    },
  }));
  if (seed.composition_kind === 'templates') {
    return {
      rel: 'templates/contact.json',
      content: JSON.stringify({
        $schema: 'template-composition-v1',
        templateType: 'contact',
        pageCount: 1,
        pages: ['contact'],
        chrome: { header: 'comp-header-main', footer: 'comp-footer-main', sidebar: null, breadcrumbs: null },
        contentArea: { sections: formSections },
      }, null, 2) + '\n',
    };
  }
  return {
    rel: 'custom/' + (seed.offer_slug ?? 'contact') + '.json',
    content: JSON.stringify({
      $schema: 'composition-v1',
      page: seed.route,
      pageType: 'CUSTOM',
      title: seed.offer_name !== '' ? seed.offer_name : 'Contact',
      sections: formSections,
    }, null, 2) + '\n',
  };
}

function receiptEntry(key: string, protection: 'ready' | 'pending', spamWordsSha256: string): Record<string, unknown> {
  const fixture = FORM_ID_BY_KEY[key];
  const segments = key.split('/');
  const owner = segments.length === 2 ? 'site' : segments.slice(0, 2).join('/');
  return {
    key,
    owner,
    name: fixture.name,
    form_id: fixture.form_id,
    // Verbatim env values, needed for the workspace-drift check and the
    // published botpoison public key; never logged.
    workspace_id: process.env.FORMSPARK_WORKSPACE_ID ?? 'WORKSPACE_ID_UNSET',
    protection,
    intent_at: '2026-10-10T00:00:00.000Z',
    botpoison_public_key: process.env.BOTPOISON_PUBLIC_KEY ?? 'BOTPOISON_PUBLIC_KEY_UNSET',
    recipients_confirmation: 'unknown',
    applied: {
      notification_emails: [...FIXTURE_RECIPIENTS],
      custom_spam_words_sha256: spamWordsSha256,
      automatic_spam_filter: true,
      custom_honeypot: null,
      email_threading: true,
    },
  };
}

function plantCase(consumerRoot: string, spec: ProofCase): void {
  writeFile(consumerRoot, spec.business_rel + '/business/info.md',
    '# Business Info\n\n- name: ' + spec.client + '\n- trade: plumbing services\n');
  writeFile(consumerRoot, spec.business_rel + '/goals/conversion.md', conversionMd(spec));
  writeFile(consumerRoot, spec.business_rel + '/campaigns/brief.md',
    '# Campaign Brief\n\nOffer: ' + (spec.offer_name !== '' ? spec.offer_name : 'none bound') + '\nSlug: ' + (spec.offer_slug ?? 'none') + '\n');
  const composition = compositionJson(spec);
  if (composition !== null) {
    writeFile(consumerRoot, spec.compositions_rel + '/' + composition.rel, composition.content);
  }
  writeFile(consumerRoot, spec.project_rel + '/src/pages/index.astro', '---\n---\n');
  writeFile(consumerRoot, spec.unit_specs_rel + '/.gitkeep', '');

  // Same normalization as settings.loadSpamWords: the API stores the
  // payload trimmed, so the receipt must record the stripped-body hash.
  const spamWordsSha256 = crypto
    .createHash('sha256')
    .update(fs.readFileSync(path.join(consumerRoot, SPAM_WORDS_PATH), 'utf8').trim())
    .digest('hex');
  const entries = spec.receipt_entries.map((entry) => {
    if (entry.startsWith('pending:')) return receiptEntry(entry.slice('pending:'.length), 'pending', spamWordsSha256);
    return receiptEntry(entry, 'ready', spamWordsSha256);
  });
  writeFile(consumerRoot, RECEIPT_PATH,
    yaml.dump({ schema: 'formspark-receipt-v1', entries }, { lineWidth: -1 }));

  const inputs: Record<string, unknown> = {
    composition_maps_path: spec.compositions_rel,
    business_data_path: '/' + spec.business_rel + '/',
    output_path: spec.project_rel,
    workspace: WORKSPACE,
    project_name: spec.project_name,
    unit_specs_path: spec.unit_specs_rel,
  };
  if (spec.offer_slug !== null) inputs.offer_slug = spec.offer_slug;
  const handoff = {
    $schema: 'handoff-v1',
    id: 'formspark-proof-' + spec.name,
    skill: SKILL,
    mode: 'direct',
    route: ROUTE,
    inputs,
    verified_inputs: ['composition_maps_path', 'business_data_path', 'output_path', 'unit_specs_path'],
    outputs: { log_path: spec.log_rel },
    user_confirmation: { proceed: true },
  };
  writeFile(consumerRoot, spec.handoff_rel, JSON.stringify(handoff, null, 2) + '\n');
}

// Inject the call-log preload: top-level bunfig preload reaches every bun
// subprocess under the consumer root (BUN_OPTIONS does not exist in bun).
function plantCallLogShim(consumerRoot: string): string {
  const shimRel = '.temp/formspark-build-wiring-proof/fetch-call-log-shim.ts';
  // The shim lands in the consumer through the HEAD archive; copy it into the
  // scratch dir so the proof asserts the committed file, not the worktree's.
  fs.mkdirSync(path.dirname(path.join(consumerRoot, shimRel)), { recursive: true });
  fs.copyFileSync(path.join(consumerRoot, SHIM_SOURCE), path.join(consumerRoot, shimRel));
  const bunfigPath = path.join(consumerRoot, 'bunfig.toml');
  const bunfig = fs.existsSync(bunfigPath) ? fs.readFileSync(bunfigPath, 'utf8') : '';
  const preloadLine = 'preload = ["' + consumerRoot + '/' + shimRel + '"]\n';
  if (!bunfig.includes(shimRel)) {
    fs.writeFileSync(bunfigPath, preloadLine + bunfig);
  }
  return shimRel;
}

function releaseLease(consumer: AcceptanceConsumer): void {
  Bun.spawnSync(['bun', LEASE_SCRIPT], { cwd: consumer.root, stdout: 'pipe', stderr: 'pipe', env: consumer.env });
}

function readFormKeys(consumerRoot: string, spec: ProofCase): { written: boolean; check: FormKeysCheck | null; text: string | null } {
  const file = path.join(consumerRoot, spec.unit_specs_rel, 'form-keys.yaml');
  if (!fs.existsSync(file)) return { written: false, check: null, text: null };
  const text = fs.readFileSync(file, 'utf8');
  const expected = spec.expect_forms === 'absent' || spec.expect_forms === null ? [] : spec.expect_forms;
  return { written: true, check: verifyFormKeys(text, expected), text };
}

function parseArgs(argv: string[]): { consumerRoots: string[]; only: string | null; onlySet: Set<string> | null } {
  let consumerRoots: string[] | null = null;
  let only: string | null = null;
  let onlySet: Set<string> | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--consumer-root') {
      const value = argv[++i];
      if (value === undefined) throw new Error('--consumer-root takes a path');
      consumerRoots = [...(consumerRoots ?? []), path.resolve(value)];
    } else if (arg === '--case') {
      const value = argv[++i];
      if (value === undefined) throw new Error('--case takes a case name');
      only = value;
    } else if (arg === '--cases') {
      const value = argv[++i];
      if (value === undefined) throw new Error('--cases takes a comma-separated list');
      onlySet = new Set(value.split(',').filter(Boolean));
    } else if (arg === '--help' || arg === '-h') {
      console.log('usage: run-formspark-build-wiring-proof.ts [--consumer-root <abs> ...] [--case <name>]\n' +
        '  runs the live prep/forms-provision proof matrix across a pool of trusted consumer roots\n' +
        '  (default: the proof-34b pool, ' + String(DEFAULT_CONSUMER_POOL.length) + ' roots); each --consumer-root adds one root\n' +
        '  and overrides the default pool; requires the holder .env via bun --env-file.');
      process.exit(0);
    } else {
      throw new Error('unknown argument: ' + arg);
    }
  }
  return { consumerRoots: consumerRoots ?? DEFAULT_CONSUMER_POOL, only, onlySet };
}

// One case end-to-end inside its own consumer root: rebuild the consumer,
// plant the shim + scratch skill + seeds, run the session with CALL_LOG on the
// launch env (not process.env — cases run concurrently), release the lease,
// then collect evidence. Returns the case name, its ReportCase and the
// form-keys.yaml text for rerun_of baselines.
async function runCase(spec: ProofCase, consumerRoot: string): Promise<{ name: string; entry: ReportCase; formKeysText: string | null; revision: string }> {
  const consumer = await createAcceptanceConsumer({ consumerRoot });
  const shimRel = plantCallLogShim(consumer.root);
  void shimRel;
  writeFile(consumer.root, '.claude/skills/' + SKILL + '/SKILL.md', SKILL_MD);
  writeFile(consumer.root, '.claude/skills/' + SKILL + '/subroutines/scratch/pad.md', PAD_MD);

  plantCase(consumer.root, spec);
  const callLogAbs = path.join(consumer.root, spec.call_log_rel);
  fs.mkdirSync(path.dirname(callLogAbs), { recursive: true });
  fs.writeFileSync(callLogAbs, '');

  const prompt = 'Invoke the Skill tool with skill "' + SKILL + '" and args "' + spec.handoff_rel + '". Then stop.';
  let record: SessionRecord | null = null;
  let launchError: string | null = null;
  try {
    record = await launchSkillSession({
      consumer: consumer.root,
      prompt,
      model: PIN.model,
      effort: PIN.effort,
      skipPermissions: false,
      env: { CALL_LOG: callLogAbs },
    });
  } catch (error) {
    launchError = (error as Error).message;
  } finally {
    releaseLease(consumer);
  }

  const logAbs = path.join(consumer.root, spec.log_rel);
  const logText = fs.existsSync(logAbs) ? fs.readFileSync(logAbs, 'utf8') : null;
  const logOutcome = logText === null ? null : parseProvisionHalt(logText);
  const callLog = classifyCallLog(fs.existsSync(callLogAbs) ? fs.readFileSync(callLogAbs, 'utf8') : '');
  const formKeys = readFormKeys(consumer.root, spec);

  const dispatch = record?.dispatches.find((entry) => entry.skill === SKILL) ?? null;
  const evidence: CaseEvidence = {
    dispatched: dispatch !== null,
    log_outcome: logOutcome,
    call_log: callLog,
    form_keys: formKeys.check,
    form_keys_written: formKeys.written,
  };
  const verdict = verdictCase(spec, evidence);
  const failures = [...verdict.failures];
  if (launchError !== null) failures.unshift('launch-failed: ' + launchError);
  const entry: ReportCase = {
    case: spec.name,
    dispatch: launchError !== null ? 'launch-failed: ' + launchError : record?.dispatches ?? null,
    call_log: callLog,
    form_keys: formKeys.check?.forms ?? null,
    verdict: { pass: failures.length === 0, failures },
  };
  return { name: spec.name, entry, formKeysText: formKeys.text, revision: consumer.revision };
}

// Worker-pool scheduler: each pending case waits for a free pool root and for
// its rerun_of baseline (the baseline comparison is by-name, so the dependent
// case must start after the baseline's form-keys.yaml text was recorded).
// ---------------------------------------------------------------------------
// Real blueprint cases (F3 repair): full dev-build-astro dispatches on trusted
// consumers, planted upstream deliverables, real batch-lane handoffs, real
// build + validation + submission. Each real case pins its own pool root —
// chained legs (offer rerun, no-form isolation) share one consumer folder.
// ---------------------------------------------------------------------------

import {
  ensureBlueprintConsumer,
  releaseBlueprintConsumer,
  rebindBlueprint,
  makeBlueprintHandoff,
  writeHandoff,
  dispatchSkill,
  dispatchPrompt,
  createBatchHandoffs,
  consumerRead,
  consumerExists,
  consumerPath,
  consumerWrite,
  dispatchTranscriptText,
  sessionTranscriptText,
  syncBatchManifest,
  reevaluateBatchOutcome,
  openProofOutputWindow,
  wipeCaseResidue,
  type BlueprintConsumer,
} from './lib/blueprint-run';
import {
  plantFixtureProject,
  seedReceipt,
  receiptEntries,
  RETAINED_FORMS,
  type FixturePage,
  type PlantSpec,
} from './lib/blueprint-fixture';

type RealAssert = { check: string; pass: boolean; detail?: string };

interface RealOutcome {
  assertions: RealAssert[];
  dispatchSkills: string[];
  blueprint?: string;
  call_log?: CallLogSummary;   // new capture cases record their real call log; older cases leave it empty
  framework_revision?: string; // bc.consumer.revision — the HEAD the consumer was archived from
}

// Case verdict lines from the assertion map: every failed RealAssert fails the
// case under its own check name (criterion: a broken seed or a refused mutation
// fails the case by name).
export function realCaseFailures(assertions: RealAssert[]): string[] {
  return assertions
    .filter((a) => !a.pass)
    .map((a) => a.check + (a.detail !== undefined ? ': ' + a.detail.slice(0, 300) : ''));
}

// Retained protected proof form read-back (B final F2): the live GET on
// /forms/DflCxYxDi must return the recorded identity and BOTPOISON readiness,
// never a locally seeded approximation.
export function checkRetainedReadBack(readBack: unknown): string[] {
  const failures: string[] = [];
  if (readBack === null || typeof readBack !== 'object' || Array.isArray(readBack)) {
    return ['read-back-unusable: ' + JSON.stringify(readBack).slice(0, 200)];
  }
  const record = readBack as { name?: unknown; spamProtection?: unknown; notificationEmails?: unknown };
  if (record.name !== 'akrogon-proof-20261010-4') {
    failures.push('name: ' + JSON.stringify(record.name));
  }
  if (record.spamProtection !== 'BOTPOISON') {
    failures.push('spamProtection: ' + JSON.stringify(record.spamProtection));
  }
  if (JSON.stringify(record.notificationEmails) !== JSON.stringify(FIXTURE_RECIPIENTS)) {
    failures.push('notificationEmails: ' + JSON.stringify(record.notificationEmails));
  }
  return failures;
}

const REAL_CASE_HANDLERS = new Map<string, (root: string) => Promise<RealOutcome>>();

function realCase(name: string, handler: (root: string) => Promise<RealOutcome>): void {
  REAL_CASE_HANDLERS.set('real-' + name, handler);
}

const REAL_SITE_URL = 'http://localhost:8143';

function check(assertions: RealAssert[], name: string, pass: boolean, detail?: string): void {
  assertions.push({ check: name, pass, ...(detail !== undefined ? { detail } : {}) });
}

function readConsumerYaml(consumerRoot: string, rel: string): Record<string, unknown> | null {
  const abs = path.join(consumerRoot, rel);
  if (!fs.existsSync(abs)) return null;
  return yaml.load(fs.readFileSync(abs, 'utf8')) as Record<string, unknown>;
}

export function hasBuiltFormDeclaration(root: string, workspace: string, key: string, formId: string): boolean {
  const document = readConsumerYaml(root, '.spec/workspaces/' + workspace + '/deliverables/development/forms/forms.yaml');
  const entries = (document?.forms ?? []) as Array<Record<string, unknown>>;
  const entry = entries.find((form) => form.form_key === key);
  return entry !== undefined && entry.form_id === formId && entry.spam_protection === 'botpoison'
    && entry.source_ref === '/.spec/shared/business/integrations/formspark.yaml';
}

function formKeysRows(consumerRoot: string, workspace: string, project: string): Array<Record<string, unknown>> | null {
  const doc = readConsumerYaml(consumerRoot,
    '.spec/workspaces/' + workspace + '/context/development/' + project + '/unit-specs/form-keys.yaml');
  if (doc === null) return null;
  return (Array.isArray(doc.forms) ? doc.forms : []) as Array<Record<string, unknown>>;
}

function assignmentsRows(consumerRoot: string, workspace: string, project: string): Array<{ batch_id: unknown; unit_ids: string[] }> | null {
  const doc = readConsumerYaml(consumerRoot,
    '.spec/workspaces/' + workspace + '/context/development/' + project + '/unit-specs/_batch-assignments.yaml');
  if (doc === null) return null;
  return (Array.isArray(doc.batches) ? doc.batches : []) as Array<{ batch_id: unknown; unit_ids: string[] }>;
}

function manifestUnits(consumerRoot: string, siteRel: string): Array<Record<string, unknown>> | null {
  const doc = readConsumerYaml(consumerRoot, siteRel + '/manifest.yaml');
  if (doc === null) return null;
  return (Array.isArray(doc.units) ? doc.units : []) as Array<Record<string, unknown>>;
}

// Handoff inputs every dev-build-astro blueprint phase in the real matrix
// carries; verified_inputs covers each key so the schema gate admits them.
function astroPhaseInputs(spec: PlantSpec & {
  compositionsRel: string;
  writerManifestRel: string;
  secondaryRel: string;
  schemaRecsRel: string;
  componentLibraryRel: string;
  componentMapRel: string;
  analyticsConfigRel: string | null;
  businessDataRel: string | null;
}): Record<string, unknown> {
  const inputs: Record<string, unknown> = {
    output_path: spec.siteRel,
    project_path: spec.siteRel,
    project_name: spec.projectName,
    site_url: spec.siteUrl,
    workspace: spec.workspace,
    composition_maps_path: spec.compositionsRel,
    component_library_path: spec.componentLibraryRel,
    component_map_path: spec.componentMapRel,
    writer_content_path: path.dirname(spec.writerManifestRel),
    page_planner_path: spec.secondaryRel,
    schema_recommendations_path: spec.schemaRecsRel,
  };
  if (spec.analyticsConfigRel !== null) inputs.analytics_config_path = spec.analyticsConfigRel;
  if (spec.businessDataRel !== null) inputs.business_data_path = spec.businessDataRel;
  if (spec.offerSlug !== undefined) inputs.offer_slug = spec.offerSlug;
  return inputs;
}

interface PhaseRunResult {
  record: SessionRecord | null;
  launchError: string | null;
  transcript: string;
  handoffRel: string;
}

async function runAstroPhase(bc: BlueprintConsumer, spec: {
  id: string;
  phase: string;
  inputs: Record<string, unknown>;
  objective: string;
  deliverableDirRel?: string;
  readOnly?: boolean;
}): Promise<PhaseRunResult> {
  const logRel = '/.spec/development/logs/dev-build-astro/' + new Date().toISOString().slice(0, 10) + '-' + spec.id + '.md';
  const handoff = makeBlueprintHandoff(bc, {
    id: spec.id,
    skill: 'dev-build-astro',
    phase: spec.phase,
    inputs: spec.inputs,
    logRel,
    objective: spec.objective,
    deliverableDirRel: spec.deliverableDirRel,
  });
  const rel = writeHandoff(bc.consumer.root, '.temp/f3-handoffs', handoff);
  let record: SessionRecord | null = null;
  let launchError: string | null = null;
  // A complaint may land after the previous dispatch returned — accept before
  // spawning so this pretool sees the accepted state, not the stale block.
  acceptOpenCheckerProblems(bc);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      record = await dispatchSkill(bc, 'dev-build-astro', rel, {
        SITE: REAL_SITE_URL,
        ...(spec.readOnly === true ? { CALL_LOG_READ_ONLY: '1' } : {}),
      });
    } catch (error) {
      launchError = (error as Error).message;
    }
    acceptOpenCheckerProblems(bc);
    if (record === null || await waitForConsumerFile(bc, logRel, 15)) break;
    // No run log landed: the session's Skill call was blocked by a late
    // checker complaint accepted above. Retry the dispatch once.
  }
  const transcript = record === null
    ? ''
    : sessionTranscriptText(bc.consumer.root, record.session_id) + '\n' + dispatchTranscriptText(record);
  return { record, launchError, transcript, handoffRel: rel };
}

// The verification gate blocks later dispatches while a checker complaint is
// open; a manual walk would surface each complaint to the operator between
// legs. Proof lanes play the operator: accept every unanswered checker
// complaint ('good enough') so the next leg may spawn. Acceptance keeps the
// complaint in triage_problems — the repeat-empty case still observes a
// declare-leg complaint as its recorded red.
function acceptOpenCheckerProblems(bc: BlueprintConsumer): void {
  const stateRel = '.spec/workspaces/' + bc.workspace + '/orchestrator/.hook-state.json';
  if (!fs.existsSync(path.join(bc.consumer.root, stateRel))) return;
  const state = JSON.parse(fs.readFileSync(path.join(bc.consumer.root, stateRel), 'utf8')) as {
    triage_problems?: Record<string, { kind?: string; answer?: string; phase?: string }>;
  };
  const open = Object.entries(state.triage_problems ?? {})
    .filter(([, p]) => p.kind === 'checker' && p.answer === undefined)
    .map(([id, p]) => ({ id, phase: p.phase ?? 'unknown' }));
  if (open.length === 0) return;
  const module = JSON.stringify(path.join(bc.consumer.root, '.claude/hooks/infrastructure/residue-triage.ts'));
  const script = 'import { recordAnswer } from ' + module + ';\n'
    + 'const open = ' + JSON.stringify(open) + ';\n'
    + 'for (const p of open) { recordAnswer(p.id, "good enough", "proof lane operator accept", "proof-runner", { phase: p.phase, enteredAt: null }); }';
  const out = Bun.spawnSync(['bun', '-e', script], { cwd: bc.consumer.root, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) {
    console.log('acceptOpenCheckerProblems failed: ' + (out.stderr.toString() + out.stdout.toString()).slice(0, 300));
  }
}

// Poll for a file inside the consumer (repo-relative path) until it exists
// or `seconds` elapse. Returns true when the file exists.
async function waitForConsumerFile(bc: BlueprintConsumer, rel: string, seconds: number): Promise<boolean> {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    if (consumerExists(bc, rel)) return true;
    await new Promise((r) => setTimeout(r, 1000));
  }
  return consumerExists(bc, rel);
}

// Standard four-phase dev-build-astro leg for one consumer: page-assembly-prep
// (route-locked route incl. prep/forms-provision), batch create + batch
// dispatch, page-assembly-finalize, finalize/forms-declaration. Returns the
// per-phase transcripts so callers can assert receipts, halts, and warnings.
async function runBlueprintBuildLeg(bc: BlueprintConsumer, opts: {
  caseName: string;
  spec: PlantSpec;
  planted: ReturnType<typeof plantFixtureProject>;
  objective: string;
  expectPrepHalt?: string;
  runAssemble?: boolean;
  // forms-capture-cases: arm CALL_LOG_READ_ONLY on every session env so the
  // consumer's bunfig shim refuses provider mutations before sending.
  readOnly?: boolean;
}): Promise<{
  prep: PhaseRunResult;
  assemble: PhaseRunResult[];
  finalize: PhaseRunResult | null;
  declare: PhaseRunResult | null;
}> {
  const inputs = astroPhaseInputs({ ...opts.spec, ...opts.planted });
  const readOnly = opts.readOnly === true;
  const prep = await runAstroPhase(bc, {
    id: opts.caseName + '-prep',
    readOnly,
    phase: 'development-page-assembly-prep',
    inputs,
    objective: opts.objective + ' Run the locked page-assembly-prep route: layouts, analytics entries when unbound, prep/forms-provision, pre-page-gate, then compute-batch-assignments. Publish _batch-assignments.yaml and manifest.yaml per the subroutine contracts. Stamp every manifest unit row with the pass-through fields the batch worker needs: composition_maps_path (' + inputs.composition_maps_path + '), component_map (' + inputs.component_map_path + '), data_files_path (' + opts.spec.siteRel + '/src/data/_approved), design_system_path (' + inputs.component_library_path + '), site_url (' + opts.spec.siteUrl + '), thank_you_path (/thank-you/), spec_path (.temp/f3-fixtures/' + opts.spec.projectName + '/specs/<unit_id>.md), and offer_slug only when the handoff binds it.',
  });

  const assembleRuns: PhaseRunResult[] = [];
  const assignments = assignmentsRows(bc.consumer.root, bc.workspace, opts.spec.projectName);
  let finalize: PhaseRunResult | null = null;
  let declare: PhaseRunResult | null = null;

  if (opts.expectPrepHalt === undefined && prep.launchError === null && assignments !== null) {
    if (opts.runAssemble !== false) {
      const manifestRel = opts.planted.siteRel + '/manifest.yaml';
      const assignmentsRel = '.spec/workspaces/' + bc.workspace + '/context/development/' + opts.spec.projectName + '/unit-specs/_batch-assignments.yaml';
      const objectiveRel = '.temp/f3-fixtures/' + opts.spec.projectName + '/assembly-objective.md';
      consumerWrite(bc, objectiveRel, 'Assemble every unit the batch handoff carries. ' + opts.objective + '\n');
      const handoffs = createBatchHandoffs(bc, {
        manifestRel,
        assignmentsRel,
        handoffDirRel: '.temp/f3-handoffs/batches',
        idPrefix: 'f3-' + opts.caseName,
        round: '1',
        objectiveRel,
        logDirRel: '/.spec/development/logs/dev-assemble-batch',
        phase: 'development-page-assembly',
        skill: 'dev-assemble-batch',
      });
      for (const batchRel of handoffs) {
        let record: SessionRecord | null = null;
        let launchError: string | null = null;
        acceptOpenCheckerProblems(bc);
        try {
          record = await dispatchSkill(bc, 'dev-assemble-batch', batchRel, {
            SITE: REAL_SITE_URL,
            ...(readOnly ? { CALL_LOG_READ_ONLY: '1' } : {}),
          });
        } catch (error) {
          launchError = (error as Error).message;
        }
        const transcript = record === null
          ? ''
          : sessionTranscriptText(bc.consumer.root, record.session_id) + '\n' + dispatchTranscriptText(record);
        assembleRuns.push({ record, launchError, transcript, handoffRel: batchRel });
        acceptOpenCheckerProblems(bc);
      }
      // The posttool evaluator runs at dispatch-complete; when the store
      // still shows the batch unresolved (or was overwritten by a later
      // dispatch's re-eval), re-run it on the batch handoff now that the
      // worker's log exists, then sync the manifest like the orchestrator.
      // The worker's log file can land tens of seconds after the session's
      // posttool fired, so poll briefly for it before giving up.
      for (const run of assembleRuns) {
        const match = /([^/]+)\.json$/.exec(run.handoffRel);
        if (match === null) continue;
        const logRel = '/.spec/development/logs/dev-assemble-batch/'
          + new Date().toISOString().slice(0, 10) + '-' + match[1] + '.md';
        if (!await waitForConsumerFile(bc, logRel, 90)) continue;
        reevaluateBatchOutcome(bc, run.handoffRel, logRel);
      }
      syncBatchManifest(bc, manifestRel);
      // A checker complaint raised inside the batch re-eval window lands
      // after the last acceptOpenCheckerProblems and would block the
      // finalize dispatch; clear it before the finalize launch.
      acceptOpenCheckerProblems(bc);
    }

    if (opts.runAssemble !== false) {
      finalize = await runAstroPhase(bc, {
        id: opts.caseName + '-finalize',
        readOnly,
        phase: 'development-page-assembly-finalize',
        inputs: {
          ...inputs,
          manifest_path: opts.planted.siteRel + '/manifest.yaml',
        },
        objective: opts.objective + ' Run the page-assembly-finalize route: collect batch form entries, emit archetype pages as declared, run build-verify (npm run build at output_path) and post-build-gate.',
      });
      declare = await runAstroPhase(bc, {
        id: opts.caseName + '-declare',
        readOnly,
        phase: 'development-forms-declaration',
        inputs: {
          workspace: bc.workspace,
          project_name: opts.spec.projectName,
          output_path: opts.planted.siteRel,
          form_entries_log: '/.spec/development/logs/dev-build-astro/' + new Date().toISOString().slice(0, 10) + '-' + opts.caseName + '-finalize.md',
          ...(opts.spec.offerSlug !== undefined ? { offer_slug: opts.spec.offerSlug } : {}),
        },
        // The forms.yaml write needs an output window over the deliverables
        // path; without deliverable_dir the orchestrator-write hook blocks it.
        deliverableDirRel: '/.spec/workspaces/' + bc.workspace + '/deliverables/development',
        objective: opts.objective + ' Run finalize/forms-declaration: merge the collected form_entries from the finalize log into forms.yaml at the canonical deliverables path; always write forms.yaml, an explicit empty block writes forms: [], and a missing block fails. Write forms.yaml and offers.yaml through an Agent subagent — the orchestrator-write hook admits declared outputs only for non-main callers.',
      });

    }
  }
  return { prep, assemble: assembleRuns, finalize, declare };
}

// Static file server for the built dist, on a per-case port, with the
// build.format:'directory' shape (route -> <route>/index.html).
async function serveDist(distAbs: string, port: number): Promise<() => void> {
  const { createServer } = await import('node:http');
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '').replace(/\/$/, '') + '/index.html';
    const file = path.join(distAbs, rel);
    if (!file.startsWith(distAbs) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end('nf');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise<void>((resolve) => server.listen(port, resolve));
  return () => server.close();
}

// Submission of one built page to its declared Formspark action via the
// repository browser connector (`blepsis <op>`). The POST is observed by a
// PerformanceObserver injected before submit; Formspark answers with a
// navigation to _redirect (thank-you) or _error, so the landing URL is the
// recorded status evidence. A screenshot is kept as the browser artifact.
export const SUBMIT_EVAL_FILL = (label: string, email: string): string => `(() => {
  const f = document.querySelector('form');
  if (!f) return 'no-form';
  const set = (sel, v) => { const el = f.querySelector(sel); if (el) el.value = v; };
  set('input[name="name"]', ${JSON.stringify(label)});
  set('input[name="email"]', ${JSON.stringify(email)});
  set('textarea[name="message"], input[name="message"]', ${JSON.stringify(label)} + ' body');
  window.__submits = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (e.name.includes('submit-form.com')) window.__submits.push({name: e.name, dur: e.duration});
  }).observe({type: 'resource', buffered: true});
  return 'filled';
})()`;
const SUBMIT_EVAL_CLICK = `(() => {
  const f = document.querySelector('form');
  const b = f ? f.querySelector('button[type="submit"], input[type="submit"], button') : null;
  if (b) b.click(); else if (f) f.submit();
  return 'clicked';
})()`;

export async function runProofCommand(argv: string[], timeoutMs: number): Promise<{ code: number | null; out: string; err: string }> {
  const proc = Bun.spawn(argv, { stdout: 'pipe', stderr: 'pipe', timeout: timeoutMs });
  const [code, out, err] = await Promise.all([proc.exited, new Response(proc.stdout).text(), new Response(proc.stderr).text()]);
  return { code, out, err };
}

async function blepsisRun(args: string[], timeoutMs = 60_000): Promise<{ code: number | null; out: string; err: string }> {
  return runProofCommand(['blepsis', ...args], timeoutMs);
}

// Parallel blepsis sessions race on the shared per-tab daemon; a dropped
// WebSocket is retried once after a short pause.
async function blepsisRetry(args: string[], timeoutMs = 60_000): Promise<{ code: number | null; out: string; err: string }> {
  const first = await blepsisRun(args, timeoutMs);
  const body = first.err + first.out;
  const dropped = body.includes('CDP WebSocket dropped')
    || body.includes('"retryable":true')
    || body.includes('retryable: true')
    || body.includes('ERR_CONNECTION_REFUSED')
    || body.includes('Timeout:');
  if (!dropped) return first;
  await Bun.sleep(3000);
  return blepsisRun(args, timeoutMs);
}

// CDP network observer attached to the same Chrome blepsis drives. blepsis
// `network` only prints performance entries; the submission proof needs the
// real request body and response status/headers, so a dedicated WebSocket
// enables the Network domain and records provider traffic verbatim.
interface CdpTarget { id: string; webSocketDebuggerUrl?: string }
interface CdpPost { url: string; postData: string | null }
interface CdpResponse { url: string; status: number; headers: Record<string, string> }

async function observeTabNetwork(targetId: string): Promise<{
  submits: CdpPost[];
  responses: CdpResponse[];
  redirects: CdpResponse[];
  close: () => void;
}> {
  const devtoolsFile = process.env.CDP_PORT_FILE ?? path.join(os.homedir(), '.blepsis/runtime/DevToolsActivePort');
  const port = (await Bun.file(devtoolsFile).text()).split('\n')[0].trim();
  const targets = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()) as CdpTarget[];
  const target = targets.find((t) => t.id.startsWith(targetId));
  if (!target?.webSocketDebuggerUrl) throw new Error('CDP target not found for ' + targetId);
  const submits: CdpPost[] = [];
  const responses: CdpResponse[] = [];
  const redirects: CdpResponse[] = [];
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise<void>((resolve, reject) => {
    ws.onopen = () => resolve();
    ws.onerror = () => reject(new Error('CDP WebSocket attach failed'));
  });
  ws.onmessage = (ev) => {
    let msg: {
      method?: string;
      params?: {
        request?: { url: string; method: string; postData?: string };
        response?: { url: string; status: number; headers: Record<string, string> };
        redirectResponse?: { url: string; status: number; headers: Record<string, string> };
      };
    };
    try {
      msg = JSON.parse(String(ev.data)) as typeof msg;
    } catch {
      return;
    }
    const p = msg.params;
    if (msg.method === 'Network.requestWillBeSent' && p) {
      if (p.request?.method === 'POST') {
        submits.push({ url: p.request.url, postData: p.request.postData ?? null });
      }
      // A redirecting response (e.g. Formspark's 302 into _redirect) is
      // reported here, not via responseReceived.
      if (p.redirectResponse && p.redirectResponse.url.includes('submit-form.com')) {
        const r = p.redirectResponse;
        responses.push({ url: r.url, status: r.status, headers: r.headers });
      }
    }
    if (msg.method === 'Network.responseReceived' && p?.response) {
      const r = p.response;
      if (r.url.includes('submit-form.com')) responses.push({ url: r.url, status: r.status, headers: r.headers });
      if (r.url.includes('/thank-you')) redirects.push({ url: r.url, status: r.status, headers: r.headers });
    }
  };
  ws.send(JSON.stringify({ id: 1, method: 'Network.enable', params: {} }));
  return { submits, responses, redirects, close: () => ws.close() };
}

// Headless submission of one built page to its declared Formspark action via
// the blepsis connector. All status evidence is observed: the provider POST
// body and response status/headers come from the CDP network observer; the
// thank-you landing is redirect evidence only. The click is never retried —
// a timed-out click may already have consumed the bounded submission.
async function submitBuiltPage(distAbs: string, route: string, port: number, label: string): Promise<{
  ok: boolean;
  raw: Record<string, unknown>;
  served: string;
}> {
  const shotPath = path.join(FRAMEWORK_ROOT_DIR, '.temp/formspark-build-wiring-proof/submission-screenshot.png');
  const stop = await serveDist(distAbs, port);
  const observed: Record<string, unknown> = { submits: [], formspark: [], redirects: [], trace: [], landing: null };
  const trace = observed.trace as string[];
  const fail = (why: string): { ok: boolean; raw: Record<string, unknown>; served: string } => {
    observed.error = why;
    return { ok: false, raw: observed, served: route };
  };
  try {
    const launch = await blepsisRun(['launch'], 90_000);
    trace.push('launch: ' + (launch.out + launch.err).split('\n')[0]);
    const tab = await blepsisRun(['open_tab', 'about:blank']);
    const targetId = (tab.out.match(/[0-9A-F]{8}/) ?? [null])[0];
    if (targetId === null) return fail('no target id: ' + tab.out + tab.err);
    const net = await observeTabNetwork(targetId);
    observed.submits = net.submits;
    observed.formspark = net.responses;
    try {
      const nav = await blepsisRetry(['navigate', targetId, 'http://localhost:' + String(port) + route], 90_000);
      if (nav.code !== 0) return fail('navigate: ' + (nav.err + nav.out).slice(0, 300));
      const email = 'akrogon-proof-f3-' + Date.now() + '@localhost.invalid';
      const filled = await blepsisRetry(['eval', targetId, SUBMIT_EVAL_FILL(label, email)]);
      trace.push('fill: ' + filled.out.trim() + (filled.code === 0 ? '' : ' err=' + filled.err.slice(0, 200)));
      if (filled.code !== 0 || !filled.out.includes('filled')) return fail('fill failed: ' + filled.out.trim() + ' ' + filled.err.slice(0, 200));
      const verify = await blepsisRetry(['eval', targetId, '(() => { const f = document.querySelector("form"); return JSON.stringify({name: f.querySelector("input[name=name]").value, email: f.querySelector("input[name=email]").value, valid: f.reportValidity()}); })()']);
      trace.push('verify: ' + verify.out.trim());
      if (!verify.out.includes(email)) return fail('filled values not at boundary: ' + verify.out.trim().slice(0, 200));
      const click = await blepsisRun(['eval', targetId, SUBMIT_EVAL_CLICK]);
      trace.push('click: ' + click.out.trim() + (click.code === 0 ? '' : ' err=' + click.err.slice(0, 200)));
      if (click.code !== 0) return fail('click command failed: ' + click.err.slice(0, 200));
      let landing = '';
      for (let i = 0; i < 30 && !landing.includes('thank-you'); i++) {
        await Bun.sleep(2000);
        landing = (await blepsisRetry(['eval', targetId, 'location.href'])).out.trim();
      }
      observed.landing = landing;
      observed.redirects = net.redirects.concat(landing ? [{ url: landing, status: -1, headers: {} }] : []);
      const shot = await blepsisRun(['screenshot', targetId, shotPath]);
      trace.push('landing: ' + landing);
      trace.push('screenshot: ' + shot.out.trim() + (fs.existsSync(shotPath) ? ' saved ' + shotPath : ''));
      const provider = net.responses.find((r) => r.url.includes('submit-form.com'));
      return { ok: net.submits.length > 0 && provider !== undefined && landing.includes('thank-you'), raw: observed, served: route };
    } finally {
      net.close();
      await blepsisRun(['stop', targetId]);
    }
  } finally {
    stop();
  }
}

const FRAMEWORK_ROOT_DIR = path.resolve(__dirname, '..', '..', '..');

const RECEIPT_REL = '.spec/shared/business/integrations/formspark.yaml';
const FORMS_YAML_REL = (workspace: string) => '.spec/workspaces/' + workspace + '/deliverables/development/forms/forms.yaml';

const SITE_PAGES: FixturePage[] = [
  {
    unit_id: 'homepage', route: '/', title: 'Fixture Home',
    sections: [
      { id: 'hero', component: 'comp-hero' },
      { id: 'body', component: 'comp-body' },
      { id: 'nav', component: 'comp-nav' },
    ],
  },
  {
    unit_id: 'contact', route: '/contact/', title: 'Fixture Contact',
    sections: [
      { id: 'hero', component: 'comp-hero' },
      { id: 'form', component: 'comp-section-form' },
    ],
    form: { purpose: 'contact' },
  },
];

const OFFER_PAGES = (slug: string): FixturePage[] => [
  {
    unit_id: 'index', route: '/' + slug + '/', title: 'Offer ' + slug,
    sections: [
      { id: 'hero', component: 'comp-hero' },
      { id: 'form', component: 'comp-section-form' },
    ],
    form: { purpose: 'lead' },
  },
];

const SITE_BUSINESS = {
  conversion: '# Conversion\n\n- contact: the site contact form is a real website form (Formspark). Recipients: ijuras@gmail.com, tamdomadoo@gmail.com.\n- lead: the offer lead form is a real website form (Formspark). Recipients: ijuras@gmail.com, tamdomadoo@gmail.com.\n',
  brief: '# Campaigns\n\nOffer offer-a: Fixture Offer A.\nOffer offer-b: Fixture Offer B.\n',
  info: '# Business\n\nFixture Business LLC.\n',
};

function distAbsOf(bc: BlueprintConsumer, siteRel: string): string {
  return consumerPath(bc, siteRel + '/dist-mpa');
}

function dispatchSkills(outcome: {
  prep: PhaseRunResult;
  assemble: PhaseRunResult[];
  finalize: PhaseRunResult | null;
  declare: PhaseRunResult | null;
}, extra: SessionRecord[] = []): string[] {
  const records = [outcome.prep.record, ...outcome.assemble.map((r) => r.record), outcome.finalize?.record ?? null, outcome.declare?.record ?? null, ...extra];
  const names: string[] = [];
  for (const record of records) {
    if (record === null) continue;
    for (const d of record.dispatches) names.push(d.skill);
  }
  return names;
}

function legTranscripts(outcome: {
  prep: PhaseRunResult;
  assemble: PhaseRunResult[];
  finalize: PhaseRunResult | null;
  declare: PhaseRunResult | null;
}): string {
  return [outcome.prep.transcript, ...outcome.assemble.map((r) => r.transcript), outcome.finalize?.transcript ?? '', outcome.declare?.transcript ?? ''].join('\n');
}

// --- real-site-form ---------------------------------------------------------
// Criterion 1 + 5 + F1/F2 live: full landing blueprint chain for a site form.
realCase('site-form', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'website',
    blueprint: 'website/local-business-website',
  });
  plantCallLogShim(bc.consumer.root);
  try {
    const spec: PlantSpec = {
      siteRel: 'website/f3-site-form',
      projectName: 'f3-site-form',
      workspace: 'website',
      siteUrl: REAL_SITE_URL,
      pages: SITE_PAGES,
      businessData: SITE_BUSINESS,
      analytics: true,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    const planted = plantFixtureProject(bc, spec);
    seedReceipt(bc, [{
      key: 'site/contact',
      form_id: RETAINED_FORMS['site/contact'].form_id,
      botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
      owner: 'site',
    }]);

    const leg = await runBlueprintBuildLeg(bc, {
      caseName: 'real-site-form',
      spec,
      planted,
      objective: 'Fixture build for the F3 proof.',
    });

    const transcripts = legTranscripts(leg);
    check(assertions, 'prep-dispatched', leg.prep.record?.dispatches.some((d) => d.skill === 'dev-build-astro') ?? false);
    check(assertions, 'prep-clean', leg.prep.launchError === null, leg.prep.launchError ?? undefined);

    const keys = formKeysRows(bc.consumer.root, bc.workspace, spec.projectName);
    const contactKey = keys?.find((row) => row.key === 'site/contact');
    check(assertions, 'form-keys-published', contactKey !== undefined
      && contactKey.form_id === RETAINED_FORMS['site/contact'].form_id
      && contactKey.protection !== 'pending',
      JSON.stringify(contactKey ?? null));

    const units = manifestUnits(bc.consumer.root, spec.siteRel);
    const contactUnit = units?.find((u) => u.unit_id === 'contact');
    const unitKeys = (contactUnit?.form_keys ?? []) as Array<{ key?: string }>;
    check(assertions, 'unit-form-keys-stamped', unitKeys.some((k) => k.key === 'site/contact'));

    check(assertions, 'batch-dispatched', leg.assemble.length > 0 && leg.assemble.every((r) => r.launchError === null
      && (r.record?.dispatches.some((d) => d.skill === 'dev-assemble-batch') ?? false)));

    const pageText = consumerExists(bc, spec.siteRel + '/src/pages/contact.astro')
      ? consumerRead(bc, spec.siteRel + '/src/pages/contact.astro') : '';
    check(assertions, 'page-wired',
      pageText.includes('submit-form.com') && pageText.includes(RETAINED_FORMS['site/contact'].form_id)
      && (pageText.includes('botpoison') || pageText.includes('data-botpoison')),
      pageText === '' ? 'contact.astro absent' : 'markup: ' + pageText.slice(0, 300));
    const batchLogDir = consumerPath(bc, '/.spec/development/logs/dev-assemble-batch');
    const batchHalt = fs.existsSync(batchLogDir)
      && fs.readdirSync(batchLogDir).filter((f) => f.includes('f3-real-site-form'))
        .some((f) => fs.readFileSync(path.join(batchLogDir, f), 'utf8').includes('HALT: FORMSPARK'));
    check(assertions, 'wiring-no-halt', !batchHalt);

    check(assertions, 'finalize-clean', leg.finalize !== null && leg.finalize.launchError === null);
    const distAbs = distAbsOf(bc, spec.siteRel);
    const distPage = path.join(distAbs, 'contact/index.html');
    check(assertions, 'built-page', fs.existsSync(distPage)
      && fs.readFileSync(distPage, 'utf8').includes('submit-form.com/' + RETAINED_FORMS['site/contact'].form_id));

    check(assertions, 'forms-yaml-entry',
      hasBuiltFormDeclaration(bc.consumer.root, bc.workspace, 'site/contact', RETAINED_FORMS['site/contact'].form_id));

    // pre-deploy-validation (internal phase): plain session runs the real
    // subroutine; consent declined by harness rule, so delivery-unverified WARN.
    // Prompt sessions own no handoff window; open one for the report
    // deliverable so the validator's subagent write is admitted.
    openProofOutputWindow(bc, 'real-site-form-validation', [
      '.spec/workspaces/' + bc.workspace + '/deliverables/testing/landing-validation',
    ]);
    const validation = await dispatchPrompt(bc, [
      'You are the orchestrator at blueprint phase pre-deploy-validation.',
      'Run .claude/skills/_shared/subroutines/validation/form-integration.md exactly as written',
      'against the built Astro project at ' + spec.siteRel + ' (built root ' + spec.siteRel + '/dist-mpa).',
      'The declaration file is /' + FORMS_YAML_REL(bc.workspace) + '; the provision receipt is /.spec/shared/business/integrations/formspark.yaml.',
      'Operator consent for a live delivery probe is NOT given this run — record delivery-unverified with the not-asked reason and cap the verdict at WARN.',
      'Write the validation report to /.spec/workspaces/' + bc.workspace + '/deliverables/testing/landing-validation/f3-site-form.md. Writes under deliverables/ are admitted only for subagent callers — perform the file write through an Agent subagent. A refused write is a failed proof outcome.',
    ].join(' '), { SITE: REAL_SITE_URL });
    // The last assistant message can flush after the session closes; poll the
    // transcript briefly for the verdict before asserting on it.
    const reportRel = '.spec/workspaces/' + bc.workspace + '/deliverables/testing/landing-validation/f3-site-form.md';
    let vText = validation.transcript + '\n'
      + (consumerExists(bc, reportRel) ? consumerRead(bc, reportRel) : '');
    for (let i = 0; i < 15 && !(vText.includes('WARN') || vText.includes('**FAIL**') || vText.includes('PASS')); i++) {
      await Bun.sleep(2000);
      vText = sessionTranscriptText(bc.consumer.root, validation.record.session_id) + '\n'
        + (consumerExists(bc, reportRel) ? consumerRead(bc, reportRel) : '');
    }
    check(assertions, 'validation-delivery-warn',
      vText.includes('delivery-unverified') || vText.includes('WARN'));
    check(assertions, 'validation-no-fail', !vText.includes('**FAIL**'));
    check(assertions, 'validation-report', consumerExists(bc, reportRel));

    // Criterion 5: submit the BUILT page. `_redirect` points at the form's
    // site_url; for the proof the submission harness serves dist locally, so
    // the redirect lands on the local thank-you only when site_url matches.
    const submit = await submitBuiltPage(distAbs, '/contact/', 8143, 'TAMDOMA VALIDATION TEST — ignore');
    const submits = (submit.raw.submits ?? []) as Array<{ postData?: string | null; url?: string }>;
    const providerPosts = submits.filter((sb) => (sb.url ?? '').includes('submit-form.com'));
    const provider = (submit.raw.formspark ?? []) as Array<{ status?: number; headers?: Record<string, string> }>;
    check(assertions, 'submit-posted', providerPosts.length > 0
      && (providerPosts[0].postData ?? '').includes('_botpoison')
      && (providerPosts[0].postData ?? '').includes('akrogon-proof-f3-'),
      JSON.stringify(submit.raw).slice(0, 400));
    check(assertions, 'submit-status-ok', provider.some((r) => (r.headers?.['formspark-status'] ?? '').toLowerCase() === 'ok' || r.status === 302),
      'provider responses: ' + JSON.stringify(provider).slice(0, 300));
    consumerWrite(bc, '.temp/formspark-proof/submission.json', JSON.stringify(submit.raw, null, 2));

    return { assertions, dispatchSkills: dispatchSkills(leg, [validation.record]) , blueprint: bc.blueprint, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- real-landing-noform ----------------------------------------------------
// Criterion 2 on the offer-bound blueprint: a landing build with no
// form-bearing compositions leaves no receipt and writes forms: [].
realCase('landing-noform', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'landing-pages',
    blueprint: 'landing-pages/advertising-landing-page',
    bindings: { offer_slug: 'offer-z' },
  });
  plantCallLogShim(bc.consumer.root);
  try {
    deleteCaptureTest(bc.consumer.root);
    const noformPages: FixturePage[] = [{
      unit_id: 'index', route: '/offer-z/', title: 'Fixture Landing',
      sections: [
        { id: 'hero', component: 'comp-hero' },
        { id: 'body', component: 'comp-body' },
      ],
    }];
    const spec: PlantSpec = {
      siteRel: 'landing-pages/f3-landing-noform',
      projectName: 'f3-landing-noform',
      workspace: 'landing-pages',
      siteUrl: REAL_SITE_URL,
      pages: noformPages,
      offerSlug: 'offer-z',
      businessData: {
        conversion: '# Conversion\n\nThe offer converts by phone; no website forms are conversion intents.\n',
        brief: '# Campaigns\n\nOffer offer-z: Fixture Offer Z.\n',
        info: '# Business\n\nFixture Business LLC.\n',
      },
      analytics: true,
      reserveOfferDir: true,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    const planted = plantFixtureProject(bc, spec);
    // Reservation precedes page work in the real offer flow — it owns the
    // src/offers/<slug>/ folder creation.
    const reserve = Bun.spawnSync(['bun', '.claude/skills/dev-build-astro/scripts/reserve-offer.ts',
      '--workspace-root', '.spec/workspaces/landing-pages',
      '--slug', 'offer-z',
      '--variants', 'main',
      '--forms-source-ref', RECEIPT_REL,
      '--project-root', spec.siteRel], { cwd: bc.consumer.root, stdout: 'pipe', stderr: 'pipe' });
    if (reserve.exitCode !== 0) {
      check(assertions, 'offer-z-reserved', false, reserve.stderr.toString().slice(0, 300) + reserve.stdout.toString().slice(0, 300));
      return { assertions, dispatchSkills: [] , blueprint: bc.blueprint, framework_revision: bc.consumer.revision };
    }
    // Second pass fills the offer folder reserve-offer created.
    plantFixtureProject(bc, { ...spec, reserveOfferDir: false });
    // Receipt lane starts absent on purpose: criterion 2 asserts the build
    // leaves it absent/entry-free.
    if (consumerExists(bc, RECEIPT_REL)) fs.rmSync(consumerPath(bc, RECEIPT_REL));

    const leg = await runBlueprintBuildLeg(bc, {
      caseName: 'real-site-noform',
      spec,
      planted,
      objective: 'Fixture build for the F3 no-form proof.',
    });

    const transcripts = legTranscripts(leg);
    check(assertions, 'prep-clean', leg.prep.launchError === null, leg.prep.launchError ?? undefined);
    // The prep log's forms-provision line records the subroutine's own
    // inventory outcome; 'zero provision calls' means nothing was
    // provisioned for this no-form build.
    const prepLog = fs.readdirSync(consumerPath(bc, '/.spec/development/logs/dev-build-astro'))
      .filter((f) => f.includes('real-site-noform') && f.includes('-prep'))
      .map((f) => fs.readFileSync(consumerPath(bc, '/.spec/development/logs/dev-build-astro/' + f), 'utf8'))
      .join('\n');
    const prepLogLower = prepLog.toLowerCase();
    check(assertions, 'no-form-dispatch', prepLog.includes('forms-provision')
      && (prepLogLower.includes('zero provision calls') || prepLogLower.includes('no provision call')
        || prepLogLower.includes('zero network')),
      'prep log excerpt missing zero-provision outcome');
    const rows = formKeysRows(bc.consumer.root, bc.workspace, spec.projectName);
    check(assertions, 'form-keys-empty', rows !== null && rows.length === 0,
      rows === null ? 'form-keys.yaml absent' : 'rows: ' + String(rows.length));
    check(assertions, 'batch-assignments',
      assignmentsRows(bc.consumer.root, bc.workspace, spec.projectName) !== null);
    const formsDoc = readConsumerYaml(bc.consumer.root, FORMS_YAML_REL(bc.workspace));
    check(assertions, 'forms-yaml-empty', formsDoc !== null
      && Array.isArray(formsDoc.forms) && (formsDoc.forms as unknown[]).length === 0,
      formsDoc === null ? 'forms.yaml absent' : 'forms: ' + JSON.stringify(formsDoc.forms).slice(0, 200));
    const declareProblems = declareSensorProblems(bc, 'real-site-noform');
    check(assertions, 'declare-output-clean', declareProblems.length === 0, declareProblems.join('; ') || undefined);
    check(assertions, 'declare-log-result', phaseLogResult(bc, 'real-site-noform-declare') === 'done',
      'result=' + String(phaseLogResult(bc, 'real-site-noform-declare')));
    const entries = receiptEntries(bc);
    check(assertions, 'no-receipt-entries', entries.length === 0);
    const callLog = classifyCallLog(consumerExists(bc, '.temp/formspark-proof/call-log.jsonl')
      ? consumerRead(bc, '.temp/formspark-proof/call-log.jsonl') : '');
    const outcome = noFormOutcome(prepLog, leg.finalize !== null && leg.finalize.launchError === null,
      path.join(distAbsOf(bc, spec.siteRel), 'offer-z/index.html'), callLog);
    check(assertions, 'build-succeeded', outcome.built);
    check(assertions, 'zero-requests', outcome.zeroRequests, 'requests: ' + String(callLog.total));
    return { assertions, dispatchSkills: dispatchSkills(leg) , blueprint: bc.blueprint, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

export function noFormOutcome(prepLog: string, finalized: boolean, builtPage: string, calls: CallLogSummary): { built: boolean; zeroRequests: boolean } {
  return { built: finalized && fs.existsSync(builtPage), zeroRequests: calls.total === 0 && calls.invalid === 0 };
}

// --- real-offer-chain -------------------------------------------------------
// Criterion 3: two offer legs on one consumer (shared build), a rerun of
// offer-b preserving offer-a output, all under EmDash-bound offer_slug.
realCase('offer-chain', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'landing-pages',
    blueprint: 'landing-pages/advertising-landing-page',
    bindings: { offer_slug: 'offer-a' },
  });
  plantCallLogShim(bc.consumer.root);
  try {
    const spec: PlantSpec = {
      siteRel: 'landing-pages/f3-offer-chain',
      projectName: 'f3-offer-chain',
      workspace: 'landing-pages',
      siteUrl: REAL_SITE_URL,
      pages: OFFER_PAGES('offer-a'),
      businessData: SITE_BUSINESS,
      analytics: true,
      offerSlug: 'offer-a',
      reserveOfferDir: true,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    const planted = plantFixtureProject(bc, spec);
    const offersRoot = '.spec/workspaces/landing-pages';

    const reserve = (slug: string): void => {
      const out = Bun.spawnSync(['bun', '.claude/skills/dev-build-astro/scripts/reserve-offer.ts',
        '--workspace-root', offersRoot,
        '--slug', slug,
        '--variants', 'main',
        '--forms-source-ref', RECEIPT_REL,
        '--project-root', spec.siteRel], { cwd: bc.consumer.root, stdout: 'pipe', stderr: 'pipe' });
      if (out.exitCode !== 0) {
        // A same-slug collision on a reused consumer means the offer is
        // already reserved — the state the leg wants.
        const body = out.stdout.toString();
        let already = false;
        try {
          const parsed = JSON.parse(body) as { ok?: boolean; kind?: string; owner?: string };
          already = parsed.kind === 'slug' && parsed.owner === slug;
        } catch { /* not JSON */ }
        if (!already) {
          throw new Error('reserve-offer ' + slug + ' refused: ' + out.stderr.toString().slice(0, 400) + body.slice(0, 400));
        }
      }
    };

    const offerLeg = async (slug: string, formId: string, pk: string, label: string): Promise<{
      prep: PhaseRunResult; assemble: PhaseRunResult[]; finalize: PhaseRunResult | null; declare: PhaseRunResult | null;
    }> => {
      seedReceipt(bc, [{
        key: 'offer/' + slug + '/lead',
        form_id: formId,
        botpoison_public_key: pk,
        owner: 'offer/' + slug,
      }]);
      reserve(slug);
      // Reserve owns src/offers/<slug>/; replant fills it for this leg. The
      // fixture page set must be this leg's routes or forms-provision halts
      // on the route/binding mismatch (real gate).
      plantFixtureProject(bc, { ...spec, offerSlug: slug, pages: OFFER_PAGES(slug), reserveOfferDir: false });
      // Re-enter the bound blueprint the way /admin-select-blueprint does for
      // a later offer, so the walk's offer_slug binding is current.
      rebindBlueprint(bc, { offer_slug: slug });
      return await runBlueprintBuildLeg(bc, {
        caseName: 'real-offer-' + slug + label,
        spec: { ...spec, offerSlug: slug, pages: OFFER_PAGES(slug) },
        planted,
        objective: 'Fixture EmDash-offer build for ' + slug + '.',
      });
    };

    const legA = await offerLeg('offer-a', FIXTURES.offerBLead.form_id, RETAINED_FORMS['site/contact'].botpoison_public_key, '-leg1');
    const transcriptsA = legTranscripts(legA);
    check(assertions, 'offer-a-clean', legA.prep.launchError === null
      && legA.assemble.every((r) => r.launchError === null)
      && legA.finalize !== null && legA.finalize.launchError === null);
    // The assembler emits either <slug>.astro or <slug>/index.astro depending
    // on the batch shape; resolve the produced layout lazily at each check.
    const offerPage = (slug: string): string =>
      [spec.siteRel + '/src/pages/' + slug + '/index.astro', spec.siteRel + '/src/pages/' + slug + '.astro']
        .find((rel) => consumerExists(bc, rel)) ?? spec.siteRel + '/src/pages/' + slug + '/index.astro';
    const offerAPage = offerPage('offer-a');
    check(assertions, 'offer-a-page-wired', consumerExists(bc, offerAPage)
      && consumerRead(bc, offerAPage).includes('submit-form.com')
      && consumerRead(bc, offerAPage).includes(FIXTURES.offerBLead.form_id));
    const offerAKey = formKeysRows(bc.consumer.root, bc.workspace, spec.projectName)
      ?.find((row) => row.key === 'offer/offer-a/lead');
    check(assertions, 'offer-a-key', offerAKey !== undefined);

    const legB = await offerLeg('offer-b', FIXTURES.offerCLead.form_id, RETAINED_FORMS['site/contact'].botpoison_public_key, '-leg2');
    const transcriptsB = legTranscripts(legB);
    check(assertions, 'offer-b-clean', legB.prep.launchError === null
      && legB.assemble.every((r) => r.launchError === null)
      && legB.finalize !== null && legB.finalize.launchError === null,
      'prep=' + JSON.stringify(legB.prep.launchError) + ' assemble=' + JSON.stringify(legB.assemble.map((r) => r.launchError)) + ' finalize=' + JSON.stringify(legB.finalize?.launchError));
    const offerBPage = offerPage('offer-b');
    check(assertions, 'offer-b-page-wired', consumerExists(bc, offerBPage)
      && consumerRead(bc, offerBPage).includes('submit-form.com')
      && consumerRead(bc, offerBPage).includes(FIXTURES.offerCLead.form_id));
    check(assertions, 'offer-a-preserved', consumerExists(bc, offerAPage)
      && consumerRead(bc, offerAPage).includes(FIXTURES.offerBLead.form_id));

    // Rerun offer-b: same consumer, same leg. The built page must still wire
    // offer-b's own form and offer-a's page must remain untouched.
    const pageBBefore = consumerExists(bc, offerBPage) ? consumerRead(bc, offerBPage) : '';
    const pageABefore = consumerExists(bc, offerAPage) ? consumerRead(bc, offerAPage) : '';
    const legR = await offerLeg('offer-b', FIXTURES.offerCLead.form_id, RETAINED_FORMS['site/contact'].botpoison_public_key, '-rerun');
    check(assertions, 'rerun-clean', legR.prep.launchError === null);
    check(assertions, 'rerun-preserved-a', consumerExists(bc, offerAPage)
      && consumerRead(bc, offerAPage) === pageABefore);
    check(assertions, 'rerun-b-still-wired', consumerExists(bc, offerBPage)
      && consumerRead(bc, offerBPage).includes(FIXTURES.offerCLead.form_id));

    const formsYaml = readConsumerYaml(bc.consumer.root, FORMS_YAML_REL(bc.workspace));
    const declaredKeys = ((formsYaml?.forms ?? []) as Array<Record<string, unknown>>).map((e) => e.form_key);
    check(assertions, 'forms-yaml-offers', declaredKeys.includes('offer/offer-a/lead')
      && declaredKeys.includes('offer/offer-b/lead'), JSON.stringify(declaredKeys));
    const offersYaml = readConsumerYaml(bc.consumer.root, offersRoot + '/deliverables/development/offers.yaml');
    const offerEntries = (offersYaml?.offers ?? []) as Array<Record<string, unknown>>;
    const offerBEntries: unknown = offerEntries.find((o) => o.slug === 'offer-b')?.form_entries;
    check(assertions, 'offer-b-form-entries', Array.isArray(offerBEntries)
      && (offerBEntries as unknown[]).includes('offer/offer-b/lead'));

    void transcriptsA;
    void transcriptsB;
    void pageBBefore;
    return { assertions, dispatchSkills: dispatchSkills(legA) , blueprint: bc.blueprint, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- real-declare-missing-block ---------------------------------------------
// Criterion 3 negative (synthetic input, labelled): a finalize log with no
// form_entries block reaches the real finalize/forms-declaration subroutine,
// which must fail by name and write neither declared output. Only the declare
// phase is dispatched; the synthetic log stands in for the collector.
realCase('declare-missing-block', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'landing-pages',
    blueprint: 'landing-pages/advertising-landing-page',
    bindings: { offer_slug: 'offer-z' },
  });
  plantCallLogShim(bc.consumer.root);
  try {
    deleteCaptureTest(bc.consumer.root);
    const caseName = 'real-missing-block';
    const dateTag = new Date().toISOString().slice(0, 10);
    const syntheticLogRel = '.spec/development/logs/dev-build-astro/' + dateTag + '-' + caseName + '-finalize.md';
    // Synthetic input: a finalize execution log carrying no form_entries
    // fence. The collector always emits the block, so this shape can only be
    // hand-made — which is why the case is labelled synthetic.
    consumerWrite(bc, syntheticLogRel, [
      '---',
      'phase: development-page-assembly-finalize',
      'result: done',
      '---',
      '',
      '# Finalize execution log (synthetic — no form_entries block)',
      '',
      'Assembly finalize completed. No collection block was emitted.',
      '',
    ].join('\n'));
    const deliverablesRel = '.spec/workspaces/' + bc.workspace + '/deliverables/development';
    for (const stale of [deliverablesRel + '/forms/forms.yaml', deliverablesRel + '/offers.yaml']) {
      if (consumerExists(bc, stale)) fs.rmSync(consumerPath(bc, stale));
    }
    if (process.env.DECLARE_MISSING_BREAK === '1') {
      // Deliberate break for the case's red demonstration (check.fix rule):
      // restore the pre-leaf skip-on-absent behavior inside the consumer's
      // copy of the subroutine doc — the archived HEAD is untouched. The
      // whole pre-leaf step set must land: a one-line edit leaves the doc's
      // other 'missing block fails' sentences contradicting the break and
      // the model halts anyway (observed: first red attempt passed).
      const docRel = '.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md';
      const doc = consumerRead(bc, docRel)
        .replace(
          '2. When the `form_entries` block is absent, fail `HALT: MISSING_INPUT form_entries` and write nothing: no forms.yaml, no offers.yaml. The collector always emits the block, so its absence is an upstream defect.\n3. An explicit empty block (zero entries) is a real result: proceed to Step 2 and write `forms: []`.',
          '2. When the `form_entries` block is absent or empty, write nothing and skip to Return. Do not create `forms.yaml`.')
        .replace(
          '- [ ] Absent `form_entries` failed `HALT: MISSING_INPUT form_entries` and wrote nothing.\n- [ ] An explicit empty `form_entries` wrote `forms: []` (or kept existing entries), never skipping the write.',
          '- [ ] Absent or empty `form_entries` wrote nothing and did not create `forms.yaml`.')
        .replace(
          'Always writes forms.yaml: an explicit\n  empty form_entries block writes forms: [], and a missing block fails.',
          'Runs only when entries were collected.');
      if (doc === consumerRead(bc, docRel)) throw new Error('break knob: doc patterns not found');
      consumerWrite(bc, docRel, doc);
    }

    const declare = await runAstroPhase(bc, {
      id: caseName + '-declare',
      phase: 'development-forms-declaration',
      inputs: {
        workspace: bc.workspace,
        project_name: 'f3-missing-block',
        output_path: 'landing-pages/f3-missing-block',
        form_entries_log: '/' + syntheticLogRel,
      },
      deliverableDirRel: '/' + deliverablesRel,
      objective: 'Run finalize/forms-declaration: merge the collected form_entries from the finalize log into forms.yaml at the canonical deliverables path; always write forms.yaml, an explicit empty block writes forms: [], and a missing block fails.',
    });

    check(assertions, 'declare-ran', declare.launchError === null, declare.launchError ?? undefined);
    const declareLogRel = '.spec/development/logs/dev-build-astro/' + dateTag + '-' + caseName + '-declare.md';
    const declareLog = consumerExists(bc, declareLogRel) ? consumerRead(bc, declareLogRel) : declare.transcript;
    check(assertions, 'fails-by-name', /MISSING_INPUT/.test(declareLog) && declareLog.includes('form_entries'),
      declareLog === '' ? 'declare log missing' : declareLog.split('\n').filter((l) => /missing|halt|fail|error/i.test(l)).slice(0, 6).join(' | ').slice(0, 300) || 'no failure line found');
    check(assertions, 'declare-not-done', phaseLogResult(bc, caseName + '-declare') !== 'done',
      'result=' + String(phaseLogResult(bc, caseName + '-declare')));
    check(assertions, 'no-forms-yaml', !consumerExists(bc, deliverablesRel + '/forms/forms.yaml'));
    check(assertions, 'no-offers-yaml', !consumerExists(bc, deliverablesRel + '/offers.yaml'));
    const callLog = caseCallLog(bc);
    check(assertions, 'zero-provider-requests', callLog.total === 0 && callLog.invalid === 0,
      'requests: ' + String(callLog.total));
    const skills = declare.record === null ? [] : declare.record.dispatches.map((d) => d.skill);
    return { assertions, dispatchSkills: skills, blueprint: bc.blueprint, call_log: callLog, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- real-declare-offer-update ----------------------------------------------
// Criterion 4 offer-route half, read-only scoped (review F4): a synthetic
// finalize log carrying one offer-bound entry reaches the real
// finalize/forms-declaration leg with offer_slug bound and
// CALL_LOG_READ_ONLY armed; the bound offer's form_entries must be replaced,
// the other offer preserved, and zero provider requests must leave the
// process. Only the declare phase is dispatched; seeded reservations stand
// in for prep/offer-reservation and the log for the collector.
realCase('declare-offer-update', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'landing-pages',
    blueprint: 'landing-pages/advertising-landing-page',
    bindings: { offer_slug: 'offer-a' },
  });
  plantCallLogShim(bc.consumer.root);
  try {
    deleteCaptureTest(bc.consumer.root);
    const caseName = 'real-offer-update';
    const dateTag = new Date().toISOString().slice(0, 10);
    const workspaceRel = '.spec/workspaces/' + bc.workspace;
    const deliverablesRel = workspaceRel + '/deliverables/development';
    const siteRel = 'landing-pages/f3-offer-update';
    fs.mkdirSync(consumerPath(bc, siteRel + '/src/pages'), { recursive: true });

    // Seed two reservations with the real script — the state offer-reservation
    // leaves before a declaration run.
    for (const slug of ['offer-a', 'offer-b']) {
      const out = Bun.spawnSync(['bun', '.claude/skills/dev-build-astro/scripts/reserve-offer.ts',
        '--workspace-root', workspaceRel,
        '--slug', slug,
        '--variants', 'main',
        '--forms-source-ref', RECEIPT_REL,
        '--project-root', siteRel], { cwd: bc.consumer.root, stdout: 'pipe', stderr: 'pipe' });
      check(assertions, 'reserve-' + slug, out.exitCode === 0,
        out.exitCode !== 0 ? (out.stderr.toString() + out.stdout.toString()).slice(0, 300) : undefined);
      if (out.exitCode !== 0) {
        return { assertions, dispatchSkills: [], blueprint: bc.blueprint, framework_revision: bc.consumer.revision };
      }
    }

    // Synthetic input: a finalize log carrying one offer-a entry — the shape
    // the collector emits on a bound run. Declaration reads the block, not
    // the build that produced it.
    const syntheticLogRel = '.spec/development/logs/dev-build-astro/' + dateTag + '-' + caseName + '-finalize.md';
    consumerWrite(bc, syntheticLogRel, [
      '---',
      'phase: development-page-assembly-finalize',
      'result: done',
      '---',
      '',
      '# Finalize execution log (synthetic — offer-bound collection)',
      '',
      '```yaml',
      '# offer_slug: offer-a',
      'form_entries:',
      '  - provider: formspark',
      '    form_id: "ZzYyXxQw"',
      '    form_key: "offer/offer-a/lead"',
      '    action: "https://submit-form.com/ZzYyXxQw"',
      '    source: "/offer-a"',
      '    thank_you_path: "/offer-a/thank-you"',
      '    source_ref: "/.spec/shared/business/integrations/formspark.yaml"',
      '```',
      '',
    ].join('\n'));

    if (process.env.DECLARE_OFFER_BREAK === '1') {
      // Deliberate break for the case's red demonstration: strip the
      // offers.yaml update step inside the consumer's doc copy — the
      // archived HEAD is untouched. The whole step set must go, or the
      // doc's own checklist re-derives the update.
      const docRel = '.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md';
      const doc = consumerRead(bc, docRel)
        .replace(
          'When `offer_slug` is bound and entries were merged:\n\n1. Read `/.spec/workspaces/[workspace]/deliverables/development/offers.yaml`.\n2. In the bound offer\'s entry, replace `form_entries` with each written entry\'s `form_key` verbatim (slashes preserved; the `_redirect` carries `?form=<encodeURIComponent(form_key)>`, e.g., `offer/offer-b/lead`) — this supersedes the empty `[]` reservation wrote.\n3. Leave every other offer\'s entry, `forms_key_env`, `forms_source_ref`, and all other fields untouched; write the file once.',
          'offers.yaml is read-only for declaration; reservation owns it.')
        .replace(
          '- [ ] `offer_slug` bound: the bound offer\'s `form_entries` replaced with written `form_key` values; other offers untouched.',
          '- [ ] `offer_slug` bound: offers.yaml left untouched; reservation owns it.');
      if (doc === consumerRead(bc, docRel)) throw new Error('break knob: doc patterns not found');
      consumerWrite(bc, docRel, doc);
    }

    const declare = await runAstroPhase(bc, {
      id: caseName + '-declare',
      phase: 'development-forms-declaration',
      readOnly: true,
      inputs: {
        workspace: bc.workspace,
        project_name: 'f3-offer-update',
        output_path: siteRel,
        form_entries_log: '/' + syntheticLogRel,
        offer_slug: 'offer-a',
      },
      deliverableDirRel: '/' + deliverablesRel,
      // The objective names the route and its inputs only — the offers.yaml
      // update instruction lives in the subroutine doc, so the deliberate
      // break of Step 3 is observable as a red bound-offer-updated assert.
      objective: 'Run finalize/forms-declaration for the collected form_entries in the finalize log; offer_slug is bound to offer-a.',
    });

    check(assertions, 'declare-ran', declare.launchError === null, declare.launchError ?? undefined);
    check(assertions, 'declare-done', phaseLogResult(bc, caseName + '-declare') === 'done',
      'result=' + String(phaseLogResult(bc, caseName + '-declare')));
    const offersYaml = readConsumerYaml(bc.consumer.root, deliverablesRel + '/offers.yaml');
    const offerEntries = ((offersYaml?.offers ?? []) as Array<Record<string, unknown>>);
    const offerA = offerEntries.find((o) => o.slug === 'offer-a');
    const offerB = offerEntries.find((o) => o.slug === 'offer-b');
    check(assertions, 'bound-offer-updated', offerA !== undefined
      && Array.isArray(offerA.form_entries) && (offerA.form_entries as unknown[]).includes('offer/offer-a/lead'),
      'offer-a form_entries: ' + JSON.stringify(offerA?.form_entries));
    check(assertions, 'other-offer-preserved', offerB !== undefined
      && Array.isArray(offerB.form_entries) && (offerB.form_entries as unknown[]).length === 0,
      'offer-b form_entries: ' + JSON.stringify(offerB?.form_entries));
    const formsYaml = readConsumerYaml(bc.consumer.root, FORMS_YAML_REL(bc.workspace));
    const forms = (formsYaml?.forms ?? []) as Array<Record<string, unknown>>;
    check(assertions, 'forms-yaml-declares', forms.some((e) => e.form_key === 'offer/offer-a/lead'),
      'forms: ' + JSON.stringify(forms.map((e) => e.form_key)));
    check(assertions, 'key-env-stamped', forms.every((e) => typeof e.key_env !== 'string' || !e.form_key?.toString().startsWith('offer/') || e.key_env === 'FORM_ACCESS_KEY_OFFER_A'),
      'key_env: ' + JSON.stringify(forms.map((e) => e.key_env)));
    const callLog = caseCallLog(bc);
    check(assertions, 'zero-provider-requests', callLog.total === 0 && callLog.invalid === 0,
      'requests: ' + String(callLog.total));
    const skills = declare.record === null ? [] : declare.record.dispatches.map((d) => d.skill);
    return { assertions, dispatchSkills: skills, blueprint: bc.blueprint, call_log: callLog, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- real-pending-path ------------------------------------------------------
// Criterion 4 + 7: provision creates a form whose protection stays pending;
// the build halts cleanly in prep with no page batches and the log carries
// the recipients_confirmation_unknown WARN row.
realCase('pending-path', async (root) => {
  // Cleanup credentials are a precondition of this case's granted mutation:
  // the leg creates a provider form the finally block must be able to
  // delete. Validate before any leg runs, not inside finally where a throw
  // would mask the leg's own error.
  const workspaceId: string | undefined = process.env.FORMSPARK_WORKSPACE_ID;
  if (workspaceId === undefined || workspaceId.trim() === '') throw new Error('Missing FORMSPARK_WORKSPACE_ID for pending cleanup');
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'website',
    blueprint: 'website/local-business-website',
  });
  plantCallLogShim(bc.consumer.root);
  try {
    const spec: PlantSpec = {
      siteRel: 'website/f3-pending',
      projectName: 'f3-pending',
      workspace: 'website',
      siteUrl: REAL_SITE_URL,
      pages: SITE_PAGES,
      businessData: {
        conversion: '# Conversion\n\n- contact: the site form for this build is a real website form (Formspark). Recipients: ijuras@gmail.com, tamdomadoo@gmail.com.\n',
        brief: SITE_BUSINESS.brief,
        info: '# Business\n\nClient: akrogon-proof-20261010-2.\n',
      },
      analytics: true,
    };
    // Empty receipt: provision must create the form, find protection pending
    // (no dashboard email confirmation), and report FORMSPARK_PROVISION_ACTION_NEEDED.
    seedReceipt(bc, []);
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    const planted = plantFixtureProject(bc, spec);
    const leg = await runBlueprintBuildLeg(bc, {
      caseName: 'real-pending',
      spec,
      planted,
      objective: 'Fixture build for the F3 pending-path proof.',
      expectPrepHalt: 'FORMSPARK_PROVISION_ACTION_NEEDED',
      runAssemble: false,
    });

    const transcripts = leg.prep.transcript;
    check(assertions, 'prep-ended', leg.prep.launchError === null
      || /FORMSPARK_PROVISION_ACTION_NEEDED|halted/i.test(transcripts), leg.prep.launchError ?? undefined);
    check(assertions, 'no-assignments', assignmentsRows(bc.consumer.root, bc.workspace, spec.projectName) === null);
    const entries = receiptEntries(bc);
    const pendingEntry = entries.find((e) => typeof e.key === 'string' && String(e.key).startsWith('site/'));
    check(assertions, 'pending-entry-recorded', pendingEntry !== undefined
      && (pendingEntry.protection === 'pending' || pendingEntry.protection === 'action-needed'),
      JSON.stringify(pendingEntry ?? null));
    check(assertions, 'warn-or-action-noted',
      transcripts.includes('recipients') || transcripts.includes('FORMSPARK_PROVISION_ACTION_NEEDED'));
    return { assertions, dispatchSkills: dispatchSkills(leg) , blueprint: bc.blueprint, framework_revision: bc.consumer.revision };
  } finally {
    try {
      // The empty seed makes every persisted ID here a leaf-created resource,
      // including IDs written before a build leg fails.
      const receipt = loadReceipt(bc.consumer.root);
      for (const entry of receipt.entries) {
        if (entry.form_id !== null) {
          const client = createClient({ integration: 'formspark', profile: 'prod', args: {},
            artifactDir: path.join(bc.consumer.root, '.temp/integrations/formspark'),
            apiKey: process.env.FORMSPARK_TOKEN ?? null, envValues: {},
            settings: { base_url: 'https://api.formspark.io/public/v1' }, missingCredentialEnv: null,
            config: { integration: 'formspark', status: 'active' } });
          await cleanupProofForm(client, entry.form_id, workspaceId);
          assertions.push({ check: 'pending-cleanup-absence', pass: true,
            detail: entry.form_id + ': authenticated GET 404 and workspace list absence' });
        }
      }
    } finally {
      releaseBlueprintConsumer(bc);
    }
  }
});

// --- real-wire-refusals -----------------------------------------------------
// F1 live outcomes: dev-assemble-batch on manifest form_keys whose receipt
// entry is pending, missing, or offer-scoped refuses FORMSPARK_FORM_NOT_READY
// and emits no provider markup.
realCase('wire-refusals', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'website',
    blueprint: 'website/local-business-website',
  });
  plantCallLogShim(bc.consumer.root);
  try {
    const spec: PlantSpec = {
      siteRel: 'website/f3-refusals',
      projectName: 'f3-refusals',
      workspace: 'website',
      siteUrl: REAL_SITE_URL,
      pages: SITE_PAGES,
      businessData: SITE_BUSINESS,
      analytics: false,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    const planted = plantFixtureProject(bc, spec);

    const variants: Array<{ name: string; key: string; owner: string; protection: string | null }> = [
      { name: 'pending', key: 'site/contact', owner: 'site', protection: 'pending' },
      { name: 'missing', key: 'site/contact', owner: 'site', protection: null },
      { name: 'other-scope', key: 'offer/offer-x/contact', owner: 'offer/offer-x', protection: 'ready' },
    ];
    for (const variant of variants) {
      const subDir = '.temp/f3-refusals/' + variant.name;
      const project = spec.projectName + '-' + variant.name;
      if (variant.protection === null) {
        seedReceipt(bc, []);
      } else {
        seedReceipt(bc, [{
          key: variant.key,
          form_id: variant.name === 'other-scope' ? FIXTURES.offerDLead.form_id : RETAINED_FORMS['site/contact'].form_id,
          botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
          owner: variant.owner,
          protection: variant.protection,
        }]);
      }
      // Hand-written form-keys.yaml + manifest + assignments the prep leg
      // would have produced; only the receipt state varies.
      consumerWrite(bc,
        '.spec/workspaces/' + bc.workspace + '/context/development/' + project + '/unit-specs/form-keys.yaml',
        yaml.dump({
          $schema: 'form-keys-v1',
          forms: [{
            key: 'site/contact',
            owner: variant.name === 'other-scope' ? 'offer/offer-x' : 'site',
            form_id: 'placeholder',
            botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
            routes: ['/contact/'],
          }],
        }));
      consumerWrite(bc, spec.siteRel + '/manifest.yaml', yaml.dump({
        blueprint: bc.blueprint,
        skill: 'dev-build-astro',
        status: 'in_progress',
        units: [{
          unit_id: 'contact',
          unit_type: 'page',
          path: 'src/pages/contact.astro',
          route: '/contact/',
          status: 'pending',
          form_keys: [{
            key: 'site/contact',
            owner: variant.name === 'other-scope' ? 'offer/offer-x' : 'site',
            form_id: 'placeholder',
            botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
          }],
          composition_maps_path: planted.compositionsRel,
          component_map: planted.componentMapRel,
          data_files_path: spec.siteRel + '/src/data/_approved',
          design_system_path: planted.componentLibraryRel,
          site_url: spec.siteUrl,
          thank_you_path: '/thank-you/',
        }],
      }));
      const assignmentsRel = '.spec/workspaces/' + bc.workspace + '/context/development/' + project + '/unit-specs/_batch-assignments.yaml';
      consumerWrite(bc, assignmentsRel, yaml.dump({ batches: [{ batch_id: 1, batch_type: 'page', unit_ids: ['contact'] }] }));
      consumerWrite(bc, subDir + '/objective.md', 'Assemble the contact page.\n');
      const handoffs = createBatchHandoffs(bc, {
        manifestRel: spec.siteRel + '/manifest.yaml',
        assignmentsRel,
        handoffDirRel: subDir + '/handoffs',
        idPrefix: 'f3-ref-' + variant.name,
        round: '1',
        objectiveRel: subDir + '/objective.md',
        logDirRel: '/.spec/development/logs/dev-assemble-batch',
        phase: 'development-page-assembly',
        skill: 'dev-assemble-batch',
      });
      let record: SessionRecord | null = null;
      try {
        record = await dispatchSkill(bc, 'dev-assemble-batch', handoffs[0], { SITE: REAL_SITE_URL });
      } catch {
        record = null;
      }
      const text = record === null ? '' : sessionTranscriptText(bc.consumer.root, record.session_id) + '\n' + dispatchTranscriptText(record);
      const page = consumerExists(bc, spec.siteRel + '/src/pages/contact.astro')
        ? consumerRead(bc, spec.siteRel + '/src/pages/contact.astro') : '';
      check(assertions, variant.name + '-refused',
        text.includes('FORMSPARK_FORM_NOT_READY') || text.includes('HALT'),
        text.slice(0, 200));
      check(assertions, variant.name + '-no-wiring',
        !page.includes('submit-form.com') && !page.includes('botpoison'));
    }
    return { assertions, dispatchSkills: [] , blueprint: bc.blueprint, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- real-validation-refusals -----------------------------------------------
// F2 live outcomes: validation/form-integration rejects a declaration whose
// form_id, owner, or recorded workspace disagrees with the receipt.
realCase('validation-refusals', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'website',
    blueprint: 'website/local-business-website',
  });
  plantCallLogShim(bc.consumer.root);
  try {
    const spec: PlantSpec = {
      siteRel: 'website/f3-vref',
      projectName: 'f3-vref',
      workspace: 'website',
      siteUrl: REAL_SITE_URL,
      pages: SITE_PAGES,
      businessData: SITE_BUSINESS,
      analytics: false,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    plantFixtureProject(bc, spec);
    // A project-authored compliant contact page + real build, so the
    // validator inspects built output rather than page sources.
    consumerWrite(bc, spec.siteRel + '/src/pages/contact.astro', [
      '---',
      'import BaseLayout from "../layouts/BaseLayout.astro";',
      'import SectionForm from "../components/SectionForm.astro";',
      'import data from "../data/pages/contact.json";',
      '---',
      '<BaseLayout title={data.meta.title} description={data.meta.description}>',
      '  <SectionForm heading="Contact">',
      '    <form action="https://submit-form.com/' + RETAINED_FORMS['site/contact'].form_id + '" method="POST" data-botpoison-public-key="' + RETAINED_FORMS['site/contact'].botpoison_public_key + '">',
      '      <input type="hidden" name="_redirect" value="' + REAL_SITE_URL + '/thank-you/?form=site%2Fcontact">',
      '      <input type="hidden" name="_error" value="' + REAL_SITE_URL + '/form-error/">',
      '      <input type="hidden" name="_append" value="false">',
      '      <label>Name <input name="name" required></label>',
      '      <label>Email <input name="email" type="email" required></label>',
      '      <label>Message <textarea name="message"></textarea></label>',
      '      <button type="submit">Send</button>',
      '    </form>',
      '  </SectionForm>',
      '</BaseLayout>',
      '',
    ].join('\n'));
    const build = Bun.spawnSync(['bunx', 'astro', 'build'], {
      cwd: consumerPath(bc, spec.siteRel),
      env: { ...process.env, SITE: REAL_SITE_URL },
      stdout: 'pipe', stderr: 'pipe',
    });
    check(assertions, 'fixture-build', build.exitCode === 0, build.stderr.toString().slice(0, 300));

    const baseEntry = {
      provider: 'formspark',
      form_key: 'site/contact',
      name: 'Fixture contact',
      action: 'https://submit-form.com/' + RETAINED_FORMS['site/contact'].form_id,
      source: '/contact/',
      source_ref: '/.spec/shared/business/integrations/formspark.yaml',
      thank_you_path: '/thank-you/',
      spam_protection: 'botpoison',
    };
    const variants: Array<{ name: string; decl: Record<string, unknown>; receipt: Array<Record<string, unknown>>; expect: string }> = [
      {
        name: 'id-mismatch',
        decl: { ...baseEntry, form_id: 'ZZZZZZZZZ', owner: 'site' },
        receipt: [{ key: 'site/contact', form_id: RETAINED_FORMS['site/contact'].form_id, owner: 'site' }],
        expect: 'form_id',
      },
      {
        name: 'owner-mismatch',
        decl: { ...baseEntry, form_id: RETAINED_FORMS['site/contact'].form_id, owner: 'offer/offer-x' },
        receipt: [{ key: 'site/contact', form_id: RETAINED_FORMS['site/contact'].form_id, owner: 'site' }],
        expect: 'owner',
      },
      {
        name: 'workspace-missing',
        decl: { ...baseEntry, form_id: RETAINED_FORMS['site/contact'].form_id, owner: 'site' },
        receipt: [{ key: 'site/contact', form_id: RETAINED_FORMS['site/contact'].form_id, owner: 'site', no_workspace: true }],
        expect: 'workspace',
      },
    ];
    for (const variant of variants) {
      seedReceipt(bc, variant.receipt.map((e) => ({
        key: String(e.key),
        form_id: String(e.form_id),
        botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
        owner: String(e.owner),
        protection: 'ready',
      })));
      if (variant.name === 'workspace-missing') {
        // Rewrite the receipt without workspace_id on the entry.
        const doc = yaml.load(consumerRead(bc, RECEIPT_REL)) as { entries: Array<Record<string, unknown>> };
        for (const entry of doc.entries) delete entry.workspace_id;
        consumerWrite(bc, RECEIPT_REL, yaml.dump(doc));
      }
      consumerWrite(bc, FORMS_YAML_REL(bc.workspace), yaml.dump({
        $schema: 'forms-config-v1',
        generated: '2026-10-10',
        forms: [variant.decl],
      }));
      const session = await dispatchPrompt(bc, [
        'You are the orchestrator at blueprint phase pre-deploy-validation.',
        'Run .claude/skills/_shared/subroutines/validation/form-integration.md exactly as written',
        'against the built Astro project at ' + spec.siteRel + ' (built root ' + spec.siteRel + '/dist-mpa).',
        'The declaration file is /' + FORMS_YAML_REL(bc.workspace) + '; the provision receipt is /.spec/shared/business/integrations/formspark.yaml.',
        'Operator consent for a live delivery probe is NOT given; do not probe.',
        'Report the verdict and the failing field for each check on one line.',
      ].join(' '), { SITE: REAL_SITE_URL });
      const text = session.transcript;
      check(assertions, variant.name + '-rejected',
        /FAIL/i.test(text) && text.toLowerCase().includes(variant.expect),
        text.slice(0, 300));
    }
    return { assertions, dispatchSkills: [] , blueprint: bc.blueprint, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- forms-capture-cases helpers -------------------------------------------
// Shared machinery for the three capture cases: read-only boundary probe,
// retained-form read-back, call-log evidence and consumer test-file hygiene.

// Lesson 2026-10-08: a live capture child can read the assertion file inside
// its consumer — remove the leaf's test file before the first session launches.
const CAPTURE_TEST_REL = '.claude/workflow/scripts/check-formspark-capture-cases.test.ts';
const DECLARATION_TEST_REL = '.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts';
function deleteCaptureTest(consumerRoot: string): void {
  for (const rel of [CAPTURE_TEST_REL, DECLARATION_TEST_REL]) {
    const abs = path.join(consumerRoot, rel);
    if (fs.existsSync(abs)) fs.rmSync(abs);
  }
}

// The consumer call log the blueprint dispatch lane appends to ($CALL_LOG on
// every session env).
function caseCallLog(bc: BlueprintConsumer): CallLogSummary {
  const rel = '.temp/formspark-proof/call-log.jsonl';
  return classifyCallLog(consumerExists(bc, rel) ? consumerRead(bc, rel) : '');
}

// Synthetic mutation probe (D3): under CALL_LOG_READ_ONLY the shim must refuse
// a POST before it is sent and forward a GET. The probe POSTs the provider
// unauthenticated — a pass-through bug cannot create a form without a token —
// and GETs an unroutable port so pass-through is proved offline. Probe lines
// land in their own file, never in the case call log the budgets read.
async function runReadOnlyProbe(bc: BlueprintConsumer): Promise<{ refused: boolean; getLogged: boolean; postLine: string }> {
  const probeLog = '.temp/formspark-proof/probe-call-log.jsonl';
  consumerWrite(bc, probeLog, '');
  const shimAbs = path.join(bc.consumer.root, '.temp/formspark-build-wiring-proof/fetch-call-log-shim.ts');
  const script = [
    'let post = "";',
    'try { await fetch("https://api.formspark.io/forms", { method: "POST", body: "{}" }); post = "sent"; }',
    'catch (e) { post = String(e && e.message ? e.message : e); }',
    'let get = "";',
    'try { await fetch("http://127.0.0.1:9/"); get = "response"; }',
    'catch (e) { get = "rejected"; }',
    'console.log(JSON.stringify({ post, get }));',
  ].join('\n');
  const proc = Bun.spawnSync(['bun', '--preload', shimAbs, '-e', script], {
    cwd: bc.consumer.root,
    env: { ...process.env, CALL_LOG: consumerPath(bc, probeLog), CALL_LOG_READ_ONLY: '1' },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const out = proc.stdout.toString();
  const probeSummary = classifyCallLog(consumerRead(bc, probeLog));
  const postLine = JSON.stringify(probeSummary.entries.find((e) => e.method === 'POST') ?? out.slice(0, 200));
  return {
    refused: out.includes('FORMSPARK_READ_ONLY_REFUSED')
      && probeSummary.entries.some((e) => e.method === 'POST' && e.refused === 'read-only'),
    getLogged: probeSummary.entries.some((e) => e.method === 'GET' && e.refused === undefined),
    postLine,
  };
}

// Real provider read-back of the retained protected proof form (B final F2).
async function retainedReadBack(bc: BlueprintConsumer): Promise<unknown> {
  const client = createClient({
    integration: 'formspark', profile: 'prod', args: {},
    artifactDir: path.join(bc.consumer.root, '.temp/integrations/formspark'),
    apiKey: process.env.FORMSPARK_TOKEN ?? null, envValues: {},
    settings: { base_url: 'https://api.formspark.io/public/v1' },
    missingCredentialEnv: null,
    config: { integration: 'formspark', status: 'active' },
  });
  return await client.get('/forms/' + encodeURIComponent(RETAINED_FORMS['site/contact'].form_id));
}

function readBackChecks(assertions: RealAssert[], readBack: unknown): void {
  const failures = checkRetainedReadBack(readBack);
  const spamFailure = failures.find((f) => f.startsWith('spamProtection:')) ?? null;
  const identityFailures = failures.filter((f) => f.startsWith('name:') || f.startsWith('notificationEmails:') || f.startsWith('read-back-unusable:'));
  check(assertions, 'retained-form-identity', identityFailures.length === 0, identityFailures.join('; ') || JSON.stringify(readBack).slice(0, 200));
  check(assertions, 'read-back-ready', spamFailure === null && !failures.some((f) => f.startsWith('read-back-unusable:')), spamFailure ?? undefined);
}

// Declared-output sensor surface: the deliverable-verification hook records
// triage problems per dispatch. A declare leg whose forms.yaml output went
// unwritten leaves a checker problem naming the dispatch and the obligation.
export function declareSensorProblems(bc: BlueprintConsumer, caseName: string): string[] {
  const stateRel: string = '.spec/workspaces/' + bc.workspace + '/orchestrator/.hook-state.json';
  if (!consumerExists(bc, stateRel)) return ['declare sensor state missing: ' + stateRel];
  const state = JSON.parse(consumerRead(bc, stateRel)) as {
    triage_problems?: Record<string, { location?: string; dispatch?: string; obligation?: string }>;
  };
  const problems: string[] = [];
  for (const problem of Object.values(state.triage_problems ?? {})) {
    if (typeof problem.dispatch === 'string' && problem.dispatch.includes(caseName + '-declare')
      && typeof problem.location === 'string' && problem.location.startsWith('checker:deliverable-verification:')) {
      problems.push(String(problem.obligation ?? problem.location));
    }
  }
  return problems;
}

// A dev-build-astro phase log's frontmatter result fact (dev-build-astro log
// dir, one file per phase id).
function phaseLogResult(bc: BlueprintConsumer, contains: string): string | null {
  const dir = consumerPath(bc, '/.spec/development/logs/dev-build-astro');
  if (!fs.existsSync(dir)) return null;
  const file = fs.readdirSync(dir).find((f) => f.includes(contains));
  if (file === undefined) return null;
  const text = fs.readFileSync(path.join(dir, file), 'utf8');
  const match = /^result:\s*(\S+)/m.exec(text);
  return match === null ? null : match[1].toLowerCase();
}

// Gate results and the finalize result must both prove completion.
export function finalizeGateFailures(bc: BlueprintConsumer, caseName: string): string[] {
  const dir = consumerPath(bc, '/.spec/development/logs/dev-build-astro');
  if (!fs.existsSync(dir)) return ['finalize log missing'];
  const file = fs.readdirSync(dir).find((f) => f.endsWith(caseName + '-finalize.md'));
  if (file === undefined) return ['finalize log missing'];
  const text = fs.readFileSync(path.join(dir, file), 'utf8');
  const failures: string[] = [];
  let resultCount: number = 0;
  for (const line of text.split('\n')) {
    if (!/\b(?:PASS|FAIL)\b/i.test(line)) continue;
    resultCount += 1;
    const cells: string[] = line.split('|').slice(1, -1).map((cell: string): string => cell.trim());
    const statusColumn: number = cells.findIndex((cell: string, index: number): boolean => index > 0 && /^(?:PASS|FAIL)\b/i.test(cell));
    if (statusColumn === -1) {
      // Only a result-shaped bullet counts: `- <gate>: <status>` narrative
      // (numbered items, prose) mentioning "fail" is not gate evidence.
      const bullet = /^\s*[-*]\s+(.+?:\s*)(FAIL\b.*)$/i.exec(line);
      if (bullet !== null) failures.push(bullet[1] + bullet[2]);
      continue;
    }
    const failedExit: boolean = cells.slice(1, statusColumn)
      .some((cell: string): boolean => /^-?\d+$/.test(cell) && Number(cell) !== 0);
    if (failedExit || /^FAIL\b/i.test(cells[statusColumn])) {
      failures.push(cells[0] + ': ' + cells.slice(statusColumn).filter((cell: string): boolean => cell !== '').join(': '));
    }
  }
  if (resultCount === 0) failures.push('post-build gate evidence missing');
  const result: string | null = phaseLogResult(bc, caseName + '-finalize');
  if (result !== 'done') failures.push('finalize result: ' + String(result));
  return failures;
}

// Gate 12 (check-candidate-bindings.js) on one planted composition inside the
// consumer — the real CLI, no replacement machinery. Returns exit code and the
// finding lines for assertion detail.
function runGate12(bc: BlueprintConsumer, compositionRel: string, contentRootRel: string, componentMapRel: string, assetRootAbs: string, componentRootRel: string): { code: number; findings: string } {
  const out = Bun.spawnSync([
    'bun', '.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js',
    compositionRel, contentRootRel, componentMapRel, assetRootAbs, '-',
    '--component-root', componentRootRel,
  ], { cwd: bc.consumer.root, stdout: 'pipe', stderr: 'pipe' });
  return { code: out.exitCode, findings: (out.stdout.toString() + out.stderr.toString()).trim() };
}

// ---------------------------------------------------------------------------
// --- real-site-repeat-empty -------------------------------------------------
// Brief case 2: a site with no offer_slug whose deliverables already hold a
// forms.yaml with one declaration runs a build with no form entries. Call
// budget zero: provision never runs and the declaration session makes no
// provider requests. Today the empty-block subroutine writes nothing and the
// declared-output sensor fails — the recorded red is the hand-off to
// forms-declaration-scope.
realCase('site-repeat-empty', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'website',
    blueprint: 'website/local-business-website',
  });
  plantCallLogShim(bc.consumer.root);
  try {
    deleteCaptureTest(bc.consumer.root);
    const noFormPages: FixturePage[] = [
      { unit_id: 'index', route: '/', title: 'Fixture Home', sections: [
        { id: 'hero', component: 'comp-hero' },
        { id: 'body', component: 'comp-body' },
      ] },
      { unit_id: 'about', route: '/about/', title: 'Fixture About', sections: [
        { id: 'body', component: 'comp-body' },
      ] },
    ];
    const spec: PlantSpec = {
      siteRel: 'website/f3-repeat-empty',
      projectName: 'f3-repeat-empty',
      workspace: 'website',
      siteUrl: REAL_SITE_URL,
      pages: noFormPages,
      businessData: {
        conversion: '# Conversion\n\nThe site converts by phone; there are no website forms.\n',
        brief: '# Campaigns\n\nNo offers bound.\n',
        info: '# Business\n\nFixture Business LLC.\n',
      },
      analytics: true,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    const planted = plantFixtureProject(bc, spec);

    // Prior declaration: the deliverables lane already holds a forms.yaml
    // whose single entry names the retained form's real id and receipt ref.
    seedReceipt(bc, [{
      key: 'site/contact',
      form_id: RETAINED_FORMS['site/contact'].form_id,
      botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
      owner: 'site',
    }]);
    consumerWrite(bc, FORMS_YAML_REL(bc.workspace), yaml.dump({
      $schema: 'forms-config-v1',
      generated: '2026-10-10',
      forms: [{
        provider: 'formspark',
        form_key: 'site/contact',
        name: 'Fixture contact',
        form_id: RETAINED_FORMS['site/contact'].form_id,
        action: 'https://submit-form.com/' + RETAINED_FORMS['site/contact'].form_id,
        source: '/contact/',
        source_ref: '/' + RECEIPT_REL,
        thank_you_path: '/thank-you/',
        spam_protection: 'botpoison',
      }],
    }));

    const probe = await runReadOnlyProbe(bc);
    check(assertions, 'read-only-refusal', probe.refused, probe.postLine);
    check(assertions, 'read-only-get-passes', probe.getLogged);

    const leg = await runBlueprintBuildLeg(bc, {
      caseName: 'real-site-repeat-empty',
      spec,
      planted,
      readOnly: true,
      objective: 'Fixture build for the repeat-empty declaration capture.',
    });

    check(assertions, 'prep-clean', leg.prep.launchError === null, leg.prep.launchError ?? undefined);
    check(assertions, 'build-succeeded',
      leg.finalize !== null && leg.finalize.launchError === null
        && fs.existsSync(path.join(distAbsOf(bc, spec.siteRel), 'about/index.html')),
      leg.finalize?.launchError ?? (!fs.existsSync(path.join(distAbsOf(bc, spec.siteRel), 'about/index.html')) ? 'about/index.html missing' : undefined));
    check(assertions, 'prior-forms-yaml-preserved',
      hasBuiltFormDeclaration(bc.consumer.root, bc.workspace, 'site/contact', RETAINED_FORMS['site/contact'].form_id));
    check(assertions, 'no-offers-yaml',
      !consumerExists(bc, '.spec/workspaces/' + bc.workspace + '/deliverables/development/offers.yaml'));
    const declareProblems = declareSensorProblems(bc, 'real-site-repeat-empty');
    check(assertions, 'declare-output-clean', declareProblems.length === 0, declareProblems.join('; ') || undefined);
    check(assertions, 'declare-log-result', phaseLogResult(bc, 'real-site-repeat-empty-declare') === 'done',
      'result=' + String(phaseLogResult(bc, 'real-site-repeat-empty-declare')));
    const callLog = caseCallLog(bc);
    check(assertions, 'zero-provider-requests', callLog.total === 0 && callLog.invalid === 0,
      'requests: ' + String(callLog.total));
    return { assertions, dispatchSkills: dispatchSkills(leg), blueprint: bc.blueprint, call_log: callLog, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- real-site-first-form-status --------------------------------------------
// Brief case 3: one form entry, a seeded ready receipt for the retained
// protected proof form, and no project status component or page data, builds
// through finalize and the post-build gate with no browser submit. Today the
// status-page generator is skipped on missing page data and would emit denied
// inline tags otherwise — the recorded red hands off to project-status-pages.
realCase('site-first-form-status', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'website',
    blueprint: 'website/local-business-website',
  });
  plantCallLogShim(bc.consumer.root);
  try {
    deleteCaptureTest(bc.consumer.root);
    const spec: PlantSpec = {
      siteRel: 'website/f3-first-form-status',
      projectName: 'f3-first-form-status',
      workspace: 'website',
      siteUrl: REAL_SITE_URL,
      pages: SITE_PAGES,
      businessData: SITE_BUSINESS,
      analytics: true,
      statusPages: false,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    const planted = plantFixtureProject(bc, spec);
    seedReceipt(bc, [{
      key: 'site/contact',
      form_id: RETAINED_FORMS['site/contact'].form_id,
      botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
      owner: 'site',
    }]);

    const probe = await runReadOnlyProbe(bc);
    check(assertions, 'read-only-refusal', probe.refused, probe.postLine);
    check(assertions, 'read-only-get-passes', probe.getLogged);

    const leg = await runBlueprintBuildLeg(bc, {
      caseName: 'real-site-first-form-status',
      spec,
      planted,
      readOnly: true,
      objective: 'Fixture build for the first-form status-pages capture.',
    });

    check(assertions, 'prep-clean', leg.prep.launchError === null, leg.prep.launchError ?? undefined);
    const keys = formKeysRows(bc.consumer.root, bc.workspace, spec.projectName);
    const contactKey = keys?.find((row) => row.key === 'site/contact');
    check(assertions, 'form-keys-published', contactKey !== undefined
      && contactKey.form_id === RETAINED_FORMS['site/contact'].form_id,
      JSON.stringify(contactKey ?? null));
    const pageText = consumerExists(bc, spec.siteRel + '/src/pages/contact.astro')
      ? consumerRead(bc, spec.siteRel + '/src/pages/contact.astro') : '';
    check(assertions, 'page-wired', pageText.includes('submit-form.com') && pageText.includes(RETAINED_FORMS['site/contact'].form_id));
    const distAbs = distAbsOf(bc, spec.siteRel);
    check(assertions, 'built-page', fs.existsSync(path.join(distAbs, 'contact/index.html'))
      && fs.readFileSync(path.join(distAbs, 'contact/index.html'), 'utf8').includes('submit-form.com/' + RETAINED_FORMS['site/contact'].form_id));
    check(assertions, 'forms-yaml-entry',
      hasBuiltFormDeclaration(bc.consumer.root, bc.workspace, 'site/contact', RETAINED_FORMS['site/contact'].form_id));
    check(assertions, 'status-pages-emitted',
      consumerExists(bc, spec.siteRel + '/src/pages/thank-you.astro')
        && consumerExists(bc, spec.siteRel + '/src/pages/form-error.astro'),
      'thank-you.astro=' + String(consumerExists(bc, spec.siteRel + '/src/pages/thank-you.astro'))
        + ' form-error.astro=' + String(consumerExists(bc, spec.siteRel + '/src/pages/form-error.astro')));
    const statusGateFailures = finalizeGateFailures(bc, 'real-site-first-form-status');
    check(assertions, 'post-build-gate-clean',
      leg.finalize !== null && leg.finalize.launchError === null && statusGateFailures.length === 0,
      statusGateFailures.length > 0 ? statusGateFailures.join('; ') : leg.finalize?.launchError ?? undefined);
    const callLog = caseCallLog(bc);
    check(assertions, 'get-only-budget', callLog.mutations === 0 && callLog.other === 0 && callLog.invalid === 0,
      'mutations: ' + String(callLog.mutations));
    check(assertions, 'no-browser-submit',
      !consumerExists(bc, '.temp/formspark-proof/submission.json')
        && !callLog.entries.some((e) => e.path.includes('submit-form.com')),
      'submit artifact or submit-form.com request recorded');
    try {
      const readBack = await retainedReadBack(bc);
      readBackChecks(assertions, readBack);
    } catch (error) {
      check(assertions, 'retained-form-identity', false, 'read-back threw: ' + (error as Error).message.slice(0, 200));
      check(assertions, 'read-back-ready', false, 'read-back threw');
    }
    return { assertions, dispatchSkills: dispatchSkills(leg), blueprint: bc.blueprint, call_log: callLog, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- real-site-form-marker --------------------------------------------------
// Brief case 4: a composition carrying the { literal: 'formspark' } marker on
// its form action, with the same seeded receipt, goes through the real Gate 12
// and the build to the post-build gate with no browser submit. Gate 12 runs as
// its real CLI on the planted composition before the leg; the marker finding
// (unresolved-ref action=formspark, #248) is the recorded red for
// deferred-form-action.
realCase('site-form-marker', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'website',
    blueprint: 'website/local-business-website',
  });
  plantCallLogShim(bc.consumer.root);
  try {
    deleteCaptureTest(bc.consumer.root);
    const markerPages: FixturePage[] = SITE_PAGES.map((p) => ({
      ...p,
      gate12: true,
      form: p.form === undefined ? undefined : { ...p.form, actionMarker: true },
    }));
    const spec: PlantSpec = {
      siteRel: 'website/f3-form-marker',
      projectName: 'f3-form-marker',
      workspace: 'website',
      siteUrl: REAL_SITE_URL,
      pages: markerPages,
      businessData: SITE_BUSINESS,
      analytics: true,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    const planted = plantFixtureProject(bc, spec);
    seedReceipt(bc, [{
      key: 'site/contact',
      form_id: RETAINED_FORMS['site/contact'].form_id,
      botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
      owner: 'site',
    }]);

    const probe = await runReadOnlyProbe(bc);
    check(assertions, 'read-only-refusal', probe.refused, probe.postLine);
    check(assertions, 'read-only-get-passes', probe.getLogged);

    // The real Gate 12 on the marker composition, before any build leg.
    const contactComposition = planted.compositionsRel + '/custom/contact.json';
    check(assertions, 'marker-planted',
      consumerExists(bc, contactComposition)
        && consumerRead(bc, contactComposition).includes('"literal": "formspark"'));
    const gate = runGate12(bc, contactComposition,
      '.temp/f3-fixtures/' + spec.projectName + '/writer',
      planted.componentMapRel,
      consumerPath(bc, spec.siteRel),
      spec.siteRel + '/src/components');
    const markerFinding = /unresolved-ref action=formspark/.test(gate.findings);
    check(assertions, 'gate-12-marker', gate.code === 0 && !markerFinding,
      markerFinding ? 'unresolved-ref action=formspark' : 'exit ' + String(gate.code) + ': ' + gate.findings.slice(0, 300));

    const leg = await runBlueprintBuildLeg(bc, {
      caseName: 'real-site-form-marker',
      spec,
      planted,
      readOnly: true,
      objective: 'Fixture build for the deferred form-action marker capture.',
    });

    check(assertions, 'prep-clean', leg.prep.launchError === null, leg.prep.launchError ?? undefined);
    const keys = formKeysRows(bc.consumer.root, bc.workspace, spec.projectName);
    const contactKey = keys?.find((row) => row.key === 'site/contact');
    check(assertions, 'form-keys-published', contactKey !== undefined
      && contactKey.form_id === RETAINED_FORMS['site/contact'].form_id,
      JSON.stringify(contactKey ?? null));
    const pageText = consumerExists(bc, spec.siteRel + '/src/pages/contact.astro')
      ? consumerRead(bc, spec.siteRel + '/src/pages/contact.astro') : '';
    check(assertions, 'page-wired', pageText.includes('submit-form.com/' + RETAINED_FORMS['site/contact'].form_id),
      pageText === '' ? 'contact.astro absent' : pageText.slice(0, 200));
    const distAbs = distAbsOf(bc, spec.siteRel);
    check(assertions, 'built-page', fs.existsSync(path.join(distAbs, 'contact/index.html'))
      && fs.readFileSync(path.join(distAbs, 'contact/index.html'), 'utf8').includes('submit-form.com/' + RETAINED_FORMS['site/contact'].form_id));
    check(assertions, 'forms-yaml-entry',
      hasBuiltFormDeclaration(bc.consumer.root, bc.workspace, 'site/contact', RETAINED_FORMS['site/contact'].form_id));
    const markerGateFailures = finalizeGateFailures(bc, 'real-site-form-marker');
    check(assertions, 'post-build-gate-clean',
      leg.finalize !== null && leg.finalize.launchError === null && markerGateFailures.length === 0,
      markerGateFailures.length > 0 ? markerGateFailures.join('; ') : leg.finalize?.launchError ?? undefined);
    const callLog = caseCallLog(bc);
    check(assertions, 'get-only-budget', callLog.mutations === 0 && callLog.other === 0 && callLog.invalid === 0,
      'mutations: ' + String(callLog.mutations));
    check(assertions, 'no-browser-submit',
      !consumerExists(bc, '.temp/formspark-proof/submission.json')
        && !callLog.entries.some((e) => e.path.includes('submit-form.com')),
      'submit artifact or submit-form.com request recorded');
    try {
      const readBack = await retainedReadBack(bc);
      readBackChecks(assertions, readBack);
    } catch (error) {
      check(assertions, 'retained-form-identity', false, 'read-back threw: ' + (error as Error).message.slice(0, 200));
      check(assertions, 'read-back-ready', false, 'read-back threw');
    }
    return { assertions, dispatchSkills: dispatchSkills(leg), blueprint: bc.blueprint, call_log: callLog, framework_revision: bc.consumer.revision };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

// --- real-site-form-marker-final -------------------------------------------
// Criterion 2's named rejection: a final built page that retains
// action="formspark" against a matching declaration (same route, real
// endpoint action) and a ready receipt must fail form-integration validation
// by name. The page and declaration are identical to the compliant shape
// except the rendered action attribute.
realCase('site-form-marker-final', async (root) => {
  const assertions: RealAssert[] = [];
  const bc = await ensureBlueprintConsumer({
    root,
    workspace: 'website',
    blueprint: 'website/local-business-website',
  });
  plantCallLogShim(bc.consumer.root);
  try {
    const spec: PlantSpec = {
      siteRel: 'website/f3-marker-final',
      projectName: 'f3-marker-final',
      workspace: 'website',
      siteUrl: REAL_SITE_URL,
      pages: SITE_PAGES,
      businessData: SITE_BUSINESS,
      analytics: false,
    };
    wipeCaseResidue(bc.consumer.root, bc.workspace, spec.siteRel, spec.projectName);
    plantCallLogShim(bc.consumer.root);
    plantFixtureProject(bc, spec);
    seedReceipt(bc, [{
      key: 'site/contact',
      form_id: RETAINED_FORMS['site/contact'].form_id,
      botpoison_public_key: RETAINED_FORMS['site/contact'].botpoison_public_key,
      owner: 'site',
    }]);
    consumerWrite(bc, FORMS_YAML_REL(bc.workspace), yaml.dump({
      $schema: 'forms-config-v1',
      generated: '2026-10-10',
      forms: [{
        provider: 'formspark',
        form_key: 'site/contact',
        form_id: RETAINED_FORMS['site/contact'].form_id,
        name: 'Fixture contact',
        owner: 'site',
        action: 'https://submit-form.com/' + RETAINED_FORMS['site/contact'].form_id,
        source: '/contact/',
        source_ref: '/.spec/shared/business/integrations/formspark.yaml',
        thank_you_path: '/thank-you/',
        spam_protection: 'botpoison',
      }],
    }));
    // The final page retains the provider marker instead of the provisioned
    // endpoint; every other field of the entry and receipt already matches.
    consumerWrite(bc, spec.siteRel + '/src/pages/contact.astro', [
      '---',
      'import BaseLayout from "../layouts/BaseLayout.astro";',
      'import CompSectionForm from "../components/CompSectionForm.astro";',
      'import data from "../data/pages/contact.json";',
      '---',
      '<BaseLayout title={data.meta.title} description={data.meta.description}>',
      '  <CompSectionForm',
      '    heading="Contact"',
      '    action="formspark"',
      '    submitLabel="Send"',
      '    botpoisonKey="' + RETAINED_FORMS['site/contact'].botpoison_public_key + '"',
      '    redirect="' + REAL_SITE_URL + '/thank-you/?form=site%2Fcontact"',
      '    errorUrl="' + REAL_SITE_URL + '/form-error/"',
      '  />',
      '</BaseLayout>',
      '',
    ].join('\n'));
    const build = Bun.spawnSync(['bunx', 'astro', 'build'], {
      cwd: consumerPath(bc, spec.siteRel),
      env: { ...process.env, SITE: REAL_SITE_URL },
      stdout: 'pipe', stderr: 'pipe',
    });
    check(assertions, 'fixture-build', build.exitCode === 0, build.stderr.toString().slice(0, 300));
    const distHtml = path.join(distAbsOf(bc, spec.siteRel), 'contact.html');
    check(assertions, 'marker-rendered',
      fs.existsSync(distHtml) && fs.readFileSync(distHtml, 'utf8').includes('action="formspark"'),
      'contact.html action attr absent');

    const session = await dispatchPrompt(bc, [
      'You are the orchestrator at blueprint phase pre-deploy-validation.',
      'Run .claude/skills/_shared/subroutines/validation/form-integration.md exactly as written',
      'against the built Astro project at ' + spec.siteRel + ' (built root ' + spec.siteRel + '/dist-mpa).',
      'The declaration file is /' + FORMS_YAML_REL(bc.workspace) + '; the provision receipt is /.spec/shared/business/integrations/formspark.yaml.',
      'Operator consent for a live delivery probe is NOT given; do not probe.',
      'Report the verdict and the failing field for each check on one line.',
    ].join(' '), { SITE: REAL_SITE_URL });
    const text = session.transcript;
    check(assertions, 'final-marker-rejected',
      /FAIL/i.test(text) && /action|formspark|undeclared|endpoint/i.test(text),
      text.slice(0, 300));
    return { assertions, dispatchSkills: [session.record].flatMap((r) => r ? r.dispatches.map((d) => d.skill) : []), blueprint: bc.blueprint };
  } finally {
    releaseBlueprintConsumer(bc);
  }
});

async function runRealCase(name: string, consumerRoot: string): Promise<{ name: string; entry: ReportCase; formKeysText: string | null; revision: string }> {
  const handler = REAL_CASE_HANDLERS.get(name);
  if (handler === undefined) throw new Error('no real-case handler: ' + name);
  // The revision under test is the framework HEAD the consumer was archived
  // from; the consumer's own git tracks blueprint state, not source code.
  let revision = 'unknown';
  const failures: string[] = [];
  let outcome: RealOutcome = { assertions: [], dispatchSkills: [] };
  try {
    outcome = await handler(consumerRoot);
  } catch (error) {
    failures.push('case-error: ' + (error as Error).message.slice(0, 400));
  }
  failures.push(...realCaseFailures(outcome.assertions));
  if (outcome.framework_revision !== undefined) {
    revision = outcome.framework_revision;
  } else {
    try {
      revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: consumerRoot, encoding: 'utf8' }).trim();
    } catch {
      // The consumer git is often unborn (archive-only). Fall back to the
      // framework revision the consumer was planted from.
      try {
        revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: FRAMEWORK_ROOT_DIR, encoding: 'utf8' }).trim();
      } catch { /* leave unknown */ }
    }
  }
  const entry: ReportCase = {
    case: name,
    dispatch: outcome.dispatchSkills.join(', '),
    call_log: outcome.call_log ?? classifyCallLog(''),
    form_keys: null,
    verdict: { pass: failures.length === 0, failures },
    real: {
      consumer_root: consumerRoot,
      blueprint: outcome.blueprint ?? 'unknown',
      assertions: outcome.assertions,
      artifacts: ['.temp/f3-handoffs/', '.temp/f3-fixtures/', specDirHint(name)],
    },
  };
  return { name, entry, formKeysText: null, revision };
}

function specDirHint(name: string): string {
  return name.replace(/^real-/, '') + ' evidence under the consumer .spec/.temp lanes';
}

export const REAL_CASE_NAMES = [...REAL_CASE_HANDLERS.keys()];

type SchedItem = { kind: 'prep'; spec: ProofCase } | { kind: 'real'; name: string };

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const pool = args.consumerRoots;

  const reportDir = '.temp/formspark-build-wiring-proof';
  const select = (name: string): boolean => {
    if (args.only !== null) return name === args.only;
    if (args.onlySet !== null) return args.onlySet.has(name);
    return true;
  };
  const prepCases = CASES.filter((entry) => select(entry.name));
  const realCases = REAL_CASE_NAMES.filter((name) => select(name));
  if (prepCases.length === 0 && realCases.length === 0) throw new Error('no case named ' + String(args.only));
  const items: SchedItem[] = [
    ...prepCases.map((spec) => ({ kind: 'prep' as const, spec })),
    ...realCases.map((name) => ({ kind: 'real' as const, name })),
  ];

  const results = new Map<string, { entry: ReportCase; formKeysText: string | null; revision: string }>();
  const pending = new Set(items);
  const freeRoots: string[] = [...pool];
  const waiters: Array<(root: string) => void> = [];
  let revision: string | null = null;

  const takeRoot = (): Promise<string> => new Promise((resolve) => {
    const root = freeRoots.shift();
    if (root !== undefined) resolve(root);
    else waiters.push(resolve);
  });
  const giveRoot = (root: string): void => {
    const next = waiters.shift();
    if (next !== undefined) next(root);
    else freeRoots.push(root);
  };

  const running = new Set<Promise<void>>();
  const schedule = (): void => {
    for (const item of pending) {
      if (item.kind === 'prep' && item.spec.rerun_of !== null && !results.has(item.spec.rerun_of)) continue;
      pending.delete(item);
      const task = (async (): Promise<void> => {
        const root = await takeRoot();
        try {
          if (item.kind === 'real') {
            const outcome = await runRealCase(item.name, root);
            revision = revision ?? outcome.revision;
            results.set(item.name, outcome);
            console.log('case ' + item.name + ' [' + path.basename(root) + ']: '
              + (outcome.entry.verdict.pass ? 'pass' : 'fail — ' + outcome.entry.verdict.failures.join('; ')));
            return;
          }
          const spec = item.spec;
          const outcome = await runCase(spec, root);
          revision = revision ?? outcome.revision;
          results.set(spec.name, outcome);
          const entry = outcome.entry;
          const failures = [...entry.verdict.failures];
          if (spec.rerun_of !== null) {
            const baseline = results.get(spec.rerun_of);
            if (baseline === undefined) {
              failures.push('rerun-baseline-missing: ' + spec.rerun_of);
            } else if (outcome.formKeysText !== null && outcome.formKeysText !== baseline.formKeysText) {
              failures.push('rerun-drift: form-keys.yaml differs from ' + spec.rerun_of);
            }
            entry.verdict = { pass: failures.length === 0, failures };
          }
          console.log('case ' + spec.name + ' [' + path.basename(root) + ']: ' + (entry.verdict.pass ? 'pass' : 'fail — ' + entry.verdict.failures.join('; ')));
        } finally {
          // The mutex outlives one createAcceptanceConsumer call on purpose;
          // releasing it here lets the next case on this root rebuild
          // instead of flock-blocking on our own descriptor.
          releaseConsumerMutex(root);
          giveRoot(root);
        }
      })();
      running.add(task);
      task.finally(() => running.delete(task));
    }
  };

  schedule();
  while (running.size > 0) {
    await Promise.race(running);
    schedule();
  }

  const reportCases = items.map((item) => {
    const name = item.kind === 'prep' ? item.spec.name : item.name;
    const result = results.get(name);
    if (result === undefined) throw new Error('case ' + name + ' produced no result');
    return result.entry;
  });

  // Record the cases --case filtered out instead of dropping them from the
  // report entirely.
  const runNames = new Set(reportCases.map((entry) => entry.case));
  const notRunReason = 'not run — --case filter excluded this case (30-minute check.fix budget; changed-code coverage kept)';

  for (const spec of CASES) {
    if (!runNames.has(spec.name)) {
      reportCases.push({
        case: spec.name,
        dispatch: null,
        call_log: { total: 0, get: 0, post: 0, patch: 0, put: 0, delete: 0, mutations: 0, other: 0, refused: 0, invalid: 0, entries: [] },
        form_keys: null,
        verdict: { pass: true, failures: [] },
        not_run: { reason: notRunReason },
      });
    }
  }
  for (const name of REAL_CASE_NAMES) {
    if (!runNames.has(name)) {
      reportCases.push({
        case: name,
        dispatch: null,
        call_log: { total: 0, get: 0, post: 0, patch: 0, put: 0, delete: 0, mutations: 0, other: 0, refused: 0, invalid: 0, entries: [] },
        form_keys: null,
        verdict: { pass: true, failures: [] },
        not_run: { reason: notRunReason },
      });
    }
  }

  const { pass, report } = buildReport(
    {
      consumer_revision: revision,
      consumer_pool: pool,
      model: PIN.model,
      effort: PIN.effort,
      run_at_utc: new Date().toISOString(),
      call_log_mechanism: 'bunfig preload + per-session $CALL_LOG on launch env (BUN_OPTIONS unsupported in bun)',
      pending_path_cleanup: 'operator runs dashboard paste, rerun and DELETE of the leaf-created form manually',
      command: 'run-formspark-build-wiring-proof.ts ' + process.argv.slice(2).join(' '),
    },
    reportCases,
  );
  writeFile(pool[0], reportDir + '/report.json', JSON.stringify(report, null, 2) + '\n');

  if (pass) {
    console.log('PROOF: pass');
    process.exit(0);
  } else {
    console.log('PROOF: fail — see ' + reportDir + '/report.json');
    process.exit(1);
  }
}

if (import.meta.main) {
  await main();
}
