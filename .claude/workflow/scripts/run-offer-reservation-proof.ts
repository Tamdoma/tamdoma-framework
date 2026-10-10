#!/usr/bin/env bun
/**
 * RUN OFFER RESERVATION PROOF - criterion-5 run half of the offer-reservation
 * proof pair (plan D7). Rebuilds the trusted consumer at
 * .temp/proof-34b/consumer from this worktree's committed HEAD via
 * createAcceptanceConsumer (DirtyWorktreeError on a dirty lane,
 * ConsumerTrustError with the operator action when the path is untrusted;
 * deleted when the run ends), plants a scratch offer fixture plus the generated scratch skill
 * test-offer-reservation-run, then launches one live session
 * ('claude -p --model claude-sonnet-5-5 --effort medium --allowedTools Skill')
 * whose Skill dispatch runs the reconciled dev-build-astro
 * prep/offer-reservation subroutine end to end: the forked worker reads the
 * handoff, runs scripts/reserve-offer.ts itself, and writes the offers.yaml
 * reservation.
 *
 * Assertion: .spec/workspaces/landing-pages/deliverables/development/offers.yaml
 * parses as offers-v1 with the offer-proof entry carrying the expected
 * forms_key_env, forms_source_ref and route set. The proof report lands at
 * <consumer>/.temp/offer-reservation-proof/report.json and this script exits
 * nonzero on any failure.
 *
 * Usage: bun .claude/workflow/scripts/run-offer-reservation-proof.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import yaml from 'js-yaml';
import { launchSkillSession, type SessionRecord } from './lib/session-trace';
import { createAcceptanceConsumer, type AcceptanceConsumer } from './lib/context-acceptance-consumer';

const SKILL = 'test-offer-reservation-run';
const ROUTE = 'offer-reservation-run';
const PIN = { model: 'claude-sonnet-5-5', effort: 'medium' };
const WORKSPACE = 'landing-pages';
const SLUG = 'offer-proof';
const VARIANTS = ['a', 'b'];

// All scratch paths are consumer-relative.
const SCRATCH_DIR = '.temp/offer-reservation-proof';
const PROJECT_ROOT = SCRATCH_DIR + '/project';
const HANDOFF_PATH = SCRATCH_DIR + '/handoff.json';
const LOG_PATH = SCRATCH_DIR + '/run-log.md';
const REPORT_PATH = SCRATCH_DIR + '/report.json';
const INTAKE_PATH = '.spec/shared/business/integrations/offers/' + SLUG + '/form-access-key.txt';
const OFFERS_YAML = '.spec/workspaces/' + WORKSPACE + '/deliverables/development/offers.yaml';
const LEASE_SCRIPT = '.claude/workflow/scripts/release-session-lease.ts';

const EXPECTED_ROUTES = ['/' + SLUG, '/' + SLUG + '/v/a', '/' + SLUG + '/v/b', '/' + SLUG + '/disclaimer', '/' + SLUG + '/thank-you'];

const SKILL_MD = [
  '---',
  'name: ' + SKILL,
  'description: Proof harness for the dev-build-astro prep/offer-reservation subroutine. Materialized into the acceptance consumer only, never shipped.',
  'context: fork',
  'agent: general-purpose',
  'background: true',
  'model: ' + PIN.model,
  'effort: ' + PIN.effort,
  'allowed-tools: [Read, Write, Bash]',
  'argument-hint: "[handoff-json-path]"',
  'argument-kind: handoff',
  'output-type: log',
  'routes:',
  '  ' + ROUTE + ': [scratch/pad]',
  '---',
  '',
  '# Test Offer Reservation Run',
  '',
  'Handoff path: $ARGUMENTS',
  '',
  '## Work',
  '',
  '1. Read the handoff JSON at $ARGUMENTS.',
  '2. Read the subroutine file .claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md and execute it exactly as written for the handoff inputs.',
  '3. Write your run log at the handoff outputs.log_path with frontmatter carrying status: success and result: done, plus one sentence on what reserve-offer.ts printed.',
  '',
].join('\n');

const PAD_MD = '## Scratch pad\n\nSingle declared route for ' + SKILL + '; the reservation subroutine lives in dev-build-astro and is read by the worker, not injected.\n';

const HANDOFF = {
  $schema: 'handoff-v1',
  id: 'offer-reservation-proof',
  skill: SKILL,
  mode: 'direct',
  route: ROUTE,
  inputs: {
    workspace: WORKSPACE,
    offer_slug: SLUG,
    output_path: PROJECT_ROOT,
    form_intake_path: '/' + INTAKE_PATH,
    variants: VARIANTS,
  },
  verified_inputs: ['workspace', 'offer_slug', 'output_path', 'form_intake_path', 'variants'],
  outputs: { log_path: LOG_PATH },
  user_confirmation: { proceed: true },
} as const;

export interface OfferProofExpected {
  slug: string;
  forms_key_env: string;
  forms_source_ref: string;
  routes: string[];
}

export interface OfferProofCheck {
  pass: boolean;
  failures: string[];
  entry: Record<string, unknown> | null;
}

// The post-run assertion, kept pure so check-offer-reservation-proof.test.ts
// exercises it on fixture text without a live session.
export function verifyOffersYaml(text: string, expected: OfferProofExpected): OfferProofCheck {
  const failures: string[] = [];
  let doc: unknown;
  try {
    doc = yaml.load(text);
  } catch (error) {
    return { pass: false, failures: ['offers-yaml-unparseable: ' + (error as Error).message], entry: null };
  }
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    return { pass: false, failures: ['offers-yaml-not-an-object'], entry: null };
  }
  const record = doc as { $schema?: unknown; offers?: unknown };
  if (record.$schema !== 'offers-v1') {
    failures.push('schema-mismatch: expected offers-v1, got ' + String(record.$schema));
  }
  const offers = Array.isArray(record.offers) ? record.offers : [];
  const entry = offers.find(
    (offer): offer is Record<string, unknown> =>
      typeof offer === 'object' && offer !== null && (offer as { slug?: unknown }).slug === expected.slug,
  ) ?? null;
  if (entry === null) {
    failures.push('slug-missing: no offers[] entry with slug ' + expected.slug);
    return { pass: false, failures, entry: null };
  }
  if (entry.forms_key_env !== expected.forms_key_env) {
    failures.push('forms-key-env-mismatch: expected ' + expected.forms_key_env + ', got ' + String(entry.forms_key_env));
  }
  if (entry.forms_source_ref !== expected.forms_source_ref) {
    failures.push('forms-source-ref-mismatch: expected ' + expected.forms_source_ref + ', got ' + String(entry.forms_source_ref));
  }
  const routes = Array.isArray(entry.routes) ? (entry.routes as unknown[]) : [];
  for (const route of expected.routes) {
    if (!routes.includes(route)) {
      failures.push('route-missing: ' + route);
    }
  }
  return { pass: failures.length === 0, failures, entry };
}

function writeFile(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

// Scratch skill, project fixture and intake artifact all live under the
// consumer. The intake file is a placeholder; reserve-offer records its path
// as forms_source_ref and nothing reads a credential value.
function plantFixture(consumer: AcceptanceConsumer): void {
  writeFile(path.join(consumer.root, '.claude/skills', SKILL, 'SKILL.md'), SKILL_MD);
  writeFile(path.join(consumer.root, '.claude/skills', SKILL, 'subroutines/scratch/pad.md'), PAD_MD);
  writeFile(path.join(consumer.root, PROJECT_ROOT, 'src/pages/index.astro'), '---\n---\n');
  writeFile(path.join(consumer.root, INTAKE_PATH), 'offer-reservation proof fixture; not a real credential\n');
  writeFile(path.join(consumer.root, HANDOFF_PATH), JSON.stringify(HANDOFF, null, 2) + '\n');
}

function releaseLease(consumer: AcceptanceConsumer): void {
  Bun.spawnSync(['bun', LEASE_SCRIPT], { cwd: consumer.root, stdout: 'pipe', stderr: 'pipe', env: consumer.env });
}

async function main(): Promise<void> {
  const consumer = await createAcceptanceConsumer();
  try {
    plantFixture(consumer);
    const prompt = 'Invoke the Skill tool with skill "' + SKILL + '" and args "' + HANDOFF_PATH + '". Then stop.';

    const expected: OfferProofExpected = {
      slug: SLUG,
      forms_key_env: 'FORM_ACCESS_KEY_OFFER_PROOF',
      forms_source_ref: '/' + INTAKE_PATH,
      routes: EXPECTED_ROUTES,
    };

    let record: SessionRecord | null = null;
    let launchError: string | null = null;
    try {
      record = await launchSkillSession({
        consumer: consumer.root,
        prompt,
        model: PIN.model,
        effort: PIN.effort,
        skipPermissions: false,
      });
    } catch (error) {
      launchError = (error as Error).message;
    } finally {
      releaseLease(consumer);
    }

    const failures: string[] = [];
    if (launchError !== null) failures.push('launch-failed: ' + launchError);
    if (record !== null && record.dispatches.length === 0) {
      failures.push('no-skill-dispatch: session recorded no Skill dispatch');
    }
    const dispatch = record?.dispatches.find((d) => d.skill === SKILL) ?? null;
    if (record !== null && dispatch === null && record.dispatches.length > 0) {
      failures.push('scratch-skill-not-dispatched: ' + JSON.stringify(record.dispatches.map((d) => d.skill)));
    }

    const offersAbs = path.join(consumer.root, OFFERS_YAML);
    let check: OfferProofCheck = { pass: false, failures: ['offers-yaml-missing: ' + OFFERS_YAML], entry: null };
    if (fs.existsSync(offersAbs)) {
      check = verifyOffersYaml(fs.readFileSync(offersAbs, 'utf8'), expected);
    }
    failures.push(...check.failures);

    const report = {
      proof: 'offer-reservation',
      consumer_revision: consumer.revision,
      model: PIN.model,
      effort: PIN.effort,
      run_at_utc: new Date().toISOString(),
      argv: record?.argv ?? null,
      session_id: record?.session_id ?? null,
      launch_error: launchError,
      dispatches: record?.dispatches ?? [],
      handoff: HANDOFF,
      expected,
      verification: { pass: check.pass, failures },
      offers_yaml_entry: check.entry,
    };
    writeFile(path.join(consumer.root, REPORT_PATH), JSON.stringify(report, null, 2) + '\n');

    if (failures.length === 0) {
      console.log('PROOF: pass');
    } else {
      console.log('PROOF: fail\n' + failures.map((failure) => '  - ' + failure).join('\n'));
      process.exitCode = 1;
    }
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) {
  await main();
}
