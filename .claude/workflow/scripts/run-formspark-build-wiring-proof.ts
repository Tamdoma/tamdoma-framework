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
 * FORMSPARK_TOKEN is never read by this script. CALL_LOG travels per-session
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
 * operator-paste, rerun and DELETE cleanup are run manually by A. Report
 * lands at <pool[0]>/.temp/formspark-build-wiring-proof/report.json and each
 * case's evidence stays in its own consumer root; the script exits nonzero
 * on any case failure.
 *
 * Usage:
 *   bun --env-file=<holder>/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts [--consumer-root <abs> ...] [--case <name>]
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import yaml from 'js-yaml';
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

export interface CallLogEntry { method: string; path: string }

export interface CallLogSummary {
  total: number;
  get: number;
  post: number;
  patch: number;
  put: number;
  delete: number;
  mutations: number; // post+patch+put+delete
  other: number;     // unknown methods
  invalid: number;   // unparseable lines
  entries: CallLogEntry[];
}

export function classifyCallLog(text: string): CallLogSummary {
  const summary: CallLogSummary = { total: 0, get: 0, post: 0, patch: 0, put: 0, delete: 0, mutations: 0, other: 0, invalid: 0, entries: [] };
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      summary.invalid += 1;
      continue;
    }
    const record = parsed as { method?: unknown; path?: unknown };
    const method = typeof record.method === 'string' ? record.method.toUpperCase() : 'UNKNOWN';
    const urlPath = typeof record.path === 'string' ? record.path : '';
    summary.total += 1;
    summary.entries.push({ method, path: urlPath });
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

export interface FormKeyExpect { key: string; form_id: string; routes: string[] }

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
  expect_forms: FormKeyExpect[] | 'absent' | null; // null = no form-keys assertion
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
}

export function buildReport(meta: Record<string, unknown>, cases: ReportCase[]): { pass: boolean; report: Record<string, unknown> } {
  const failed = cases.filter((entry) => !entry.verdict.pass).map((entry) => entry.case);
  return {
    pass: failed.length === 0,
    report: {
      proof: 'formspark-build-wiring',
      ...meta,
      cases,
      failed_cases: failed,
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
  }, { calls: 'zero', expect_forms: 'absent', expect_halt: null, expect_warn_min: 0, rerun_of: null }),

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

function parseArgs(argv: string[]): { consumerRoots: string[]; only: string | null } {
  let consumerRoots: string[] | null = null;
  let only: string | null = null;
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
  return { consumerRoots: consumerRoots ?? DEFAULT_CONSUMER_POOL, only };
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
async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const pool = args.consumerRoots;

  const reportDir = '.temp/formspark-build-wiring-proof';
  const cases = args.only === null ? CASES : CASES.filter((entry) => entry.name === args.only);
  if (cases.length === 0) throw new Error('no case named ' + String(args.only));

  const results = new Map<string, { entry: ReportCase; formKeysText: string | null; revision: string }>();
  const pending = new Set(cases);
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
    for (const spec of pending) {
      if (spec.rerun_of !== null && !results.has(spec.rerun_of)) continue;
      pending.delete(spec);
      const task = (async (): Promise<void> => {
        const root = await takeRoot();
        try {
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

  const reportCases = cases.map((spec) => results.get(spec.name)?.entry ?? (() => { throw new Error('case ' + spec.name + ' produced no result'); })());

  const { pass, report } = buildReport(
    {
      consumer_revision: revision,
      consumer_pool: pool,
      model: PIN.model,
      effort: PIN.effort,
      run_at_utc: new Date().toISOString(),
      call_log_mechanism: 'bunfig preload + per-session $CALL_LOG on launch env (BUN_OPTIONS unsupported in bun)',
      pending_path_cleanup: 'operator runs dashboard paste, rerun and DELETE of the leaf-created form manually',
    },
    reportCases,
  );
  writeFile(pool[0], reportDir + '/report.json', JSON.stringify(report, null, 2) + '\n');

  if (pass) {
    console.log('PROOF: pass');
  } else {
    console.log('PROOF: fail — see ' + reportDir + '/report.json');
    process.exit(1);
  }
}

if (import.meta.main) {
  await main();
}
