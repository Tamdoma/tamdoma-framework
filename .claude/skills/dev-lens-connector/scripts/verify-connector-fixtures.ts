#!/usr/bin/env bun
/**
 * Deterministic fixture runner for the dev-lens-connector halt-path contracts.
 *
 * Executable owner of the deterministic gates the subroutine documents cite:
 * partner-identity validation, handoff envelope validation, upload-command
 * availability, resolve enumeration/confirmation, and the continue-then-HALT
 * partial-failure contract. The prose in SKILL.md and subroutines/connectors/*
 * and the checks here must never diverge.
 *
 * Covered halt paths: missing partner YAML, malformed partner YAML, dead
 * mockup host, publish identity round-trip, unprovisioned project, upload
 * unavailable, missing manifest, unconfirmed resolve, partial resolve failure.
 */
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import { parse } from 'node-html-parser';
import {
  createHandoffValidationContext,
  getCanonicalSubroutines,
  validateHandoffSchema
} from '../../../hooks/validation/validate-handoff-schema';
import { CONNECTOR_HALT_CODES, type ConnectorHaltCode } from './libraries/connector-halt-codes';
import {
  parseReviewSession,
  readReviewSession,
  readSiteReviewSession,
  scanRounds,
  writeReviewSession,
  writeSiteRoundArtifact,
  writeSiteReviewSession,
  writeRoundArtifact,
  type ReviewSession,
  type SiteReviewSession
} from './libraries/review-state';
import { deriveVariantDisplay, generateGalleryHtml, listVariantFiles, parsePresentation } from './generate-gallery';
import { classifyProbeFailure, probeMockupHost } from './probe-mockup-host';
import {
  runReviewSiteVerification,
  verifyReviewCsp,
  verifyReviewPlacement,
  type ReviewFetch,
  type ReviewFetchOptions,
  type ReviewSiteFetchFailure,
  type ReviewSiteVerificationResult
} from './verify-review-csp';
import { REVIEW_CSP_CASES } from '../../dev-cf-workers-deploy/test/review-csp-cases';
import {
  REVIEW_RUNTIME_URL,
  REVIEW_SCRIPT_ORIGIN,
  REVIEW_WIDGET_URL,
  ReviewCspSyntaxError
} from '../../../../integrations/lens/review-csp-contract';

interface MetaSlice {
  route: string;
  title: string;
  description: string;
  h1_first_nonempty_text: string;
}

const { extractMetaSlice } = require('../../_shared/libraries/meta-slice/index.js') as {
  extractMetaSlice: (distPath: string) => MetaSlice[];
};

const skillRoot = '.claude/skills/dev-lens-connector';
const fixtureRoot = `${skillRoot}/fixtures`;
const fixtureDeliverableDir = '.temp/fixtures/lens-connector/deliverable';
const reviewStateSchema = JSON.parse(readFileSync(join(skillRoot, 'data/review-state.schema.json'), 'utf8')) as object;
const validateReviewState = new Ajv2020({ allErrors: true, strict: false, unicodeRegExp: false }).compile(reviewStateSchema);

export interface GateHalt {
  code: ConnectorHaltCode;
  message: string;
}

export type GateResult = { ok: true } | { ok: false; halt: GateHalt };

export function siteIdentityGate(localBuiltDist: string, status: number | null, servedHtml: string | null): GateResult {
  if (status === null) {
    return { ok: false, halt: { code: 'SITE_HOST_UNREACHABLE', message: 'site host did not produce an HTTP observation' } };
  }
  if (servedHtml === null) {
    return { ok: false, halt: { code: 'SITE_CONTENT_NOT_SERVED', message: `site host answered ${status} without HTML` } };
  }
  const servedDist = mkdtempSync(join(tmpdir(), 'lens-served-site-'));
  try {
    writeFileSync(join(servedDist, 'index.html'), servedHtml);
    const local = extractMetaSlice(localBuiltDist).find((entry) => entry.route === '/');
    const served = extractMetaSlice(servedDist).find((entry) => entry.route === '/');
    if (JSON.stringify(local) !== JSON.stringify(served)) {
      return { ok: false, halt: { code: 'SITE_CONTENT_NOT_SERVED', message: 'served title, description, or first H1 differs from the local built page' } };
    }
    return { ok: true };
  } finally {
    rmSync(servedDist, { recursive: true, force: true });
  }
}

// --- Partner YAML gate (connectors/doctor Step 1) ---

export function validatePartnerIdentity(rawYaml: string | null): GateResult {
  if (rawYaml === null) {
    return {
      ok: false,
      halt: {
        code: 'MISSING_PARTNER_IDENTITY',
        message: '.spec/shared/infrastructure/partner.yaml is absent; run /admin-activate-partner'
      }
    };
  }
  const schemaVersion = rawYaml.match(/^_schema_version:\s*"?([^"\r\n]+)"?\s*$/m)?.[1]?.trim();
  const name = rawYaml.match(/^name:\s*"?([^"\r\n]+)"?\s*$/m)?.[1]?.trim();
  if (!schemaVersion || !name) {
    return {
      ok: false,
      halt: {
        code: 'INVALID_PARTNER_IDENTITY',
        message: `partner.yaml failed schema: missing ${!schemaVersion ? '_schema_version' : 'name'}; repair via /admin-activate-partner`
      }
    };
  }
  return { ok: true };
}

interface PartnerRecordIdentity {
  id: unknown;
  name: unknown;
}

export function validatePartnerIdentityAgreement(
  storedPartnerId: string,
  partnerRecord: PartnerRecordIdentity
): GateResult {
  if (typeof partnerRecord.id === 'string' && partnerRecord.id === storedPartnerId) {
    return { ok: true };
  }
  return {
    ok: false,
    halt: {
      code: 'INVALID_PARTNER_IDENTITY',
      message: `partner identity mismatch: stored partner id ${JSON.stringify(storedPartnerId)} does not match partner record id ${JSON.stringify(partnerRecord.id)}`
    }
  };
}

// --- Handoff envelope gate (SKILL.md Startup) ---

const CONNECTOR_TARGETS = [
  'connectors/doctor',
  'connectors/provision',
  'connectors/publish',
  'connectors/register-site-host',
  'connectors/open-site-round',
  'connectors/pull',
  'connectors/resolve',
  'connectors/verify-closures'
] as const;

type FixtureHandoffValidationContext = ReturnType<typeof createHandoffValidationContext>;

export function validateHandoff(
  raw: unknown,
  context: FixtureHandoffValidationContext = createHandoffValidationContext()
): GateResult {
  const invalid = (message: string): GateResult => ({
    ok: false,
    halt: { code: 'INVALID_HANDOFF', message }
  });
  const canonical = validateHandoffSchema(raw, 'dev-lens-connector', context);
  if (!canonical.valid) {
    return invalid(canonical.errors.join('; '));
  }
  const subroutines = getCanonicalSubroutines(raw as { subroutines?: unknown });
  for (const target of subroutines.entries) {
    if (!(CONNECTOR_TARGETS as readonly string[]).includes(target)) {
      return invalid(`unknown subroutine target: ${target}`);
    }
  }
  return { ok: true };
}

// --- Unprovisioned project gate (connectors/provision env preconditions) ---

export function requireProjectId(envValues: Record<string, string>): GateResult {
  const value = envValues.LENS_PROJECT_ID_PROD;
  if (typeof value === 'string' && value.trim()) return { ok: true };
  return {
    ok: false,
    halt: {
      code: 'LENS_RUNNER_COMMAND_FAILED',
      message: 'LENS_PROJECT_ID_PROD is not set: run ensure-project first and paste the reported project id into the root .env'
    }
  };
}

// --- Upload composition gate (connectors/publish Step 3) ---

export function declaredLensCommands(configYaml: string): string[] {
  const lines = configYaml.split('\n');
  const start = lines.findIndex((line) => /^commands:\s*$/.test(line));
  if (start < 0) return [];
  const commands: string[] = [];
  for (let index = start + 1; index < lines.length; index++) {
    const match = lines[index].match(/^\s+-\s+(\S+)\s*$/);
    if (!match) break;
    commands.push(match[1]);
  }
  return commands;
}

export function uploadGate(configYaml: string): GateResult {
  if (declaredLensCommands(configYaml).includes('upload')) return { ok: true };
  return {
    ok: false,
    halt: {
      code: 'UPLOAD_COMMAND_UNAVAILABLE',
      message: 'the lens integration declares no upload command; publish halts at the upload composition point'
    }
  };
}

function uploadFailureGate(output: string): GateResult {
  const code: ConnectorHaltCode = output.startsWith('MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:')
    ? 'MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE'
    : 'LENS_RUNNER_COMMAND_FAILED';
  return { ok: false, halt: { code, message: output } };
}

// --- Publish identity gate (connectors/publish Step 5) ---

interface PublishIdentityObservation {
  status: number | null;
  body: string | null;
  missClass: string | null;
}

interface ExpectedPublishIdentity {
  url: string;
  title: string;
  linkMarker: string;
}

export function publishIdentityGate(
  served: PublishIdentityObservation,
  expected: ExpectedPublishIdentity
): GateResult {
  if (served.body !== null && served.body.includes(expected.title) && served.body.includes(expected.linkMarker)) {
    return { ok: true };
  }
  const status = served.status === null ? 'absent' : String(served.status);
  const missClass = served.missClass === null ? '' : `; miss_class=${served.missClass}`;
  return {
    ok: false,
    halt: {
      code: 'MOCKUP_CONTENT_NOT_SERVED',
      message: `mockup host answered ${expected.url} with status ${status}, but served content missed expected_title="${expected.title}" and expected_link_marker="${expected.linkMarker}"${missClass}`
    }
  };
}

// --- Resolve gates (connectors/resolve Steps 1-3, 5) ---

interface ManifestEntry {
  id: string;
  disposition: string;
}

export function enumerateResolvableIds(manifestText: string | null): { ids: string[] } | { halt: GateHalt } {
  if (manifestText === null) {
    return {
      halt: {
        code: 'MISSING_APPLIED_ANNOTATIONS',
        message: 'applied_annotations_path is absent or unreadable; run the refine round first'
      }
    };
  }
  const manifest = JSON.parse(manifestText) as { rounds: Array<{ entries: ManifestEntry[] }> };
  const latest = manifest.rounds[manifest.rounds.length - 1];
  return {
    ids: latest.entries
      .filter((entry) => entry.disposition === 'applied_design' || entry.disposition === 'applied_content')
      .map((entry) => entry.id)
  };
}

export function confirmationGate(
  enumeratedIds: string[],
  resolveConfirmed: boolean,
  confirmedIds: string[] | null
): GateResult {
  if (!resolveConfirmed) {
    return {
      ok: false,
      halt: {
        code: 'RESOLVE_CONFIRMATION_REQUIRED',
        message: `no operator confirmation covers the enumerated id set [${enumeratedIds.join(', ')}]; re-invoke with resolve_confirmed: true`
      }
    };
  }
  if (confirmedIds !== null) {
    const enumerated = [...enumeratedIds].sort().join(',');
    const confirmed = [...confirmedIds].sort().join(',');
    if (enumerated !== confirmed) {
      return {
        ok: false,
        halt: {
          code: 'RESOLVE_CONFIRMATION_REQUIRED',
          message: `confirmed_ids [${confirmed}] does not equal the enumerated set [${enumerated}]`
        }
      };
    }
  }
  return { ok: true };
}

interface ResolveOutcome {
  id: string;
  outcome: 'resolved' | 'failed';
}

export function partialFailureGate(outcomes: ResolveOutcome[]): GateResult {
  const failed = outcomes.filter((entry) => entry.outcome === 'failed').map((entry) => entry.id);
  if (failed.length === 0) return { ok: true };
  return {
    ok: false,
    halt: {
      code: 'LENS_RUNNER_COMMAND_FAILED',
      message: `resolve batch completed with failures: [${failed.join(', ')}]; retries revalidate proof for every id and every non-2xx remains a typed failure unless an exact already-resolved response code is live-verified and fixture-covered`
    }
  };
}

// --- Runner ---

interface CaseResult {
  name: string;
  failures: string[];
}

type RecordCase = (name: string, failures: string[]) => void;

function expectHalt(result: GateResult | { halt: GateHalt } | { ids: string[] }, code: ConnectorHaltCode, contains: string[]): string[] {
  const failures: string[] = [];
  const halt = 'halt' in result && result.halt ? result.halt : ('ok' in result && !result.ok ? result.halt : null);
  if (!halt) {
    failures.push(`expected halt ${code} but the gate passed`);
    return failures;
  }
  if (halt.code !== code) failures.push(`expected halt code ${code}, got ${halt.code}`);
  for (const needle of contains) {
    if (!halt.message.includes(needle)) failures.push(`halt message missing "${needle}": ${halt.message}`);
  }
  return failures;
}

function readFixture(relativePath: string): string {
  return readFileSync(join(fixtureRoot, relativePath), 'utf8');
}

function expectError(action: () => void, contains: string[]): string[] {
  try {
    action();
    return [`expected error containing ${contains.join(', ')}`];
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return contains.filter((needle) => !message.includes(needle)).map((needle) => `error message missing "${needle}": ${message}`);
  }
}

function failureIf(condition: boolean, message: string): string[] {
  return condition ? [message] : [];
}

function expectNoArtifactSignature(html: string): string[] {
  return [
    ...(/<script\b/i.test(html) ? ['gallery contains a script tag'] : []),
    ...(/http-equiv="Content-Security-Policy"/i.test(html) ? ['gallery contains a CSP meta tag'] : []),
    ...(html.includes('lens.tamdoma.ai/widget.js') ? ['gallery contains the Lens widget script URL'] : [])
  ];
}

function expectStructuralHooks(html: string): string[] {
  return ['data-gallery-header', 'data-round-pill', 'data-variant-card', 'data-preview-pane']
    .filter((hook) => !html.includes(hook))
    .map((hook) => `gallery is missing ${hook}`);
}

function expectPrefixSafeGalleryReferences(name: string, html: string): string[] {
  return parse(html).querySelectorAll('[href], [src]').flatMap((element) =>
    (['href', 'src'] as const).flatMap((attribute) => {
      const reference = element.getAttribute(attribute);
      return reference === undefined || reference.startsWith('./')
        ? []
        : [`${name} ${attribute} is not ./-prefixed: ${JSON.stringify(reference)}`];
    })
  );
}

async function recordPartnerAndProbeCases(record: RecordCase): Promise<void> {
  record('missing-partner-yaml', expectHalt(validatePartnerIdentity(null), 'MISSING_PARTNER_IDENTITY', ['/admin-activate-partner']));
  record('malformed-partner-yaml', expectHalt(validatePartnerIdentity(readFixture('partner-yaml/malformed.yaml')), 'INVALID_PARTNER_IDENTITY', ['name']));
  record('valid-partner-yaml', validatePartnerIdentity(readFixture('partner-yaml/valid.yaml')).ok ? [] : ['valid partner.yaml was rejected']);
  const matchingIdentity = JSON.parse(readFixture('partner-record/matching-id-display-name-differs.json')) as {
    stored_partner_id: string;
    record: PartnerRecordIdentity;
  };
  record('partner-identity-id-match-display-name-differs',
    validatePartnerIdentityAgreement(matchingIdentity.stored_partner_id, matchingIdentity.record).ok
      ? []
      : ['matching partner record id was rejected because the display name differs']);
  const mismatchedIdentity = JSON.parse(readFixture('partner-record/mismatched-id.json')) as {
    stored_partner_id: string;
    record: PartnerRecordIdentity;
  };
  record('partner-identity-id-mismatch', expectHalt(
    validatePartnerIdentityAgreement(mismatchedIdentity.stored_partner_id, mismatchedIdentity.record),
    'INVALID_PARTNER_IDENTITY',
    ['stored partner id', 'partner record id']
  ));
  const probe = await probeMockupHost('lens-connector-fixture-host.invalid', 15000);
  record('dead-mockup-host', probe.ok
    ? ['probe unexpectedly reached a .invalid host']
    : probe.cause === 'dns' ? [] : [`expected dns cause, got ${probe.cause}: ${probe.message}`]);
  const tlsClass = classifyProbeFailure(new Error('unable to verify: CERT_HAS_EXPIRED'));
  const timeoutError = new Error('The operation timed out');
  timeoutError.name = 'TimeoutError';
  const timeoutClass = classifyProbeFailure(timeoutError);
  record('probe-classification', [
    ...(tlsClass.cause === 'tls' ? [] : [`expected tls cause, got ${tlsClass.cause}`]),
    ...(timeoutClass.cause === 'timeout' ? [] : [`expected timeout cause, got ${timeoutClass.cause}`])
  ]);
}

function recordUploadCases(record: RecordCase): void {
  record('unprovisioned-project', expectHalt(requireProjectId({}), 'LENS_RUNNER_COMMAND_FAILED', ['LENS_PROJECT_ID_PROD', 'ensure-project']));
  record('upload-unavailable', expectHalt(uploadGate('commands:\n  - doctor\n  - pull\n'), 'UPLOAD_COMMAND_UNAVAILABLE', ['upload']));
  record('upload-available-when-declared', uploadGate('commands:\n  - upload\n').ok ? [] : ['declared upload command was not recognized']);
  record('upload-available-live-config', uploadGate(readFileSync('integrations/lens/config.yaml', 'utf8')).ok
    ? []
    : ['the live integrations/lens/config.yaml does not declare the upload command']);
  record('upload-subpath-failure-mapping', expectHalt(
    uploadFailureGate('MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE: upload pre-validation found 1 subpath-safety violation(s)'),
    'MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE',
    ['subpath-safety violation']
  ));
  record('upload-generic-failure-mapping', expectHalt(
    uploadFailureGate('Lens POST /projects/proj_123/mockups failed with 500'),
    'LENS_RUNNER_COMMAND_FAILED',
    ['POST', '500']
  ));
}

interface GalleryFixtureContext {
  variantFiles: string[];
  galleryFirst: string;
}

function createGalleryFixtureContext(): GalleryFixtureContext {
  const variantFiles = listVariantFiles(join(fixtureRoot, 'gallery/variants'));
  return { variantFiles, galleryFirst: generateGalleryHtml(variantFiles, 'Fixture Gallery', 1) };
}

function recordPublishIdentityCases(record: RecordCase, gallery: GalleryFixtureContext): void {
  const expectedPublishIdentity: ExpectedPublishIdentity = {
    url: 'https://mockups.fixture.example/fixture-client/',
    title: 'Fixture Gallery',
    linkMarker: `href="./${gallery.variantFiles[0]}"`
  };
  record('publish-identity-round-trip-valid', publishIdentityGate({
    status: 200,
    body: gallery.galleryFirst,
    missClass: null
  }, expectedPublishIdentity).ok ? [] : ['generated gallery was rejected by the identity gate']);
  record('publish-identity-round-trip-missing-content', expectHalt(publishIdentityGate({
    status: 404,
    body: null,
    missClass: null
  }, expectedPublishIdentity), 'MOCKUP_CONTENT_NOT_SERVED', ['404', 'Fixture Gallery', expectedPublishIdentity.linkMarker]));
  record('publish-identity-round-trip-mismatch', expectHalt(publishIdentityGate({
    status: 200,
    body: generateGalleryHtml(gallery.variantFiles, 'Unexpected Gallery', 1),
    missClass: 'no-object'
  }, expectedPublishIdentity), 'MOCKUP_CONTENT_NOT_SERVED', ['200', 'no-object', 'Fixture Gallery']));
}

function recordSiteIdentityCases(record: RecordCase): void {
  const localDist = mkdtempSync(join(tmpdir(), 'lens-local-site-'));
  const baseHtml = '<html><head><title>Fixture Site</title><meta name="description" content="Built page"></head><body><h1>Fixture Home</h1></body></html>';
  const injectedHtml = baseHtml.replace('</head>', `<script src="${REVIEW_RUNTIME_URL}"></script></head>`)
    .replace('</body>', `<script src="${REVIEW_WIDGET_URL}"></script></body>`);
  try {
    writeFileSync(join(localDist, 'index.html'), baseHtml);
    record('site-host-unreachable', expectHalt(siteIdentityGate(localDist, null, null), 'SITE_HOST_UNREACHABLE', ['HTTP observation']));
    record('site-content-not-served', expectHalt(siteIdentityGate(localDist, 200, injectedHtml.replace('Fixture Home', 'Wrong Home')), 'SITE_CONTENT_NOT_SERVED', ['first H1']));
    record('site-widget-not-injected', verifyReviewPlacement(baseHtml).allowed ? ['missing scripts passed placement proof'] : []);
    const deceptiveHtml = baseHtml.replace('</body>', `<!-- ${REVIEW_RUNTIME_URL} ${REVIEW_WIDGET_URL} --></body>`);
    record('site-widget-prose-not-injected', verifyReviewPlacement(deceptiveHtml).allowed ? ['URL prose passed placement proof'] : []);
    record('site-widget-placement-valid', verifyReviewPlacement(injectedHtml).allowed ? [] : ['canonical script placement was rejected']);
    record('site-identity-round-trip-valid', siteIdentityGate(localDist, 200, injectedHtml).ok ? [] : ['valid site identity was rejected']);
  } finally {
    rmSync(localDist, { recursive: true, force: true });
  }
}

function recordOpenSiteProcedureParity(record: RecordCase): void {
  const procedure = readFileSync(join(skillRoot, 'subroutines/connectors/open-site-round.md'), 'utf8');
  const verifier = readFileSync(join(skillRoot, 'scripts/verify-review-csp.ts'), 'utf8');
  record('open-site-round-canonical-placement-boundary', [
    ...(procedure.includes('scripts/verify-review-csp.ts --url') ? [] : ['open-site round does not invoke the runnable verifier']),
    ...(procedure.includes(REVIEW_RUNTIME_URL) || procedure.includes(REVIEW_WIDGET_URL) ? ['open-site round re-inlines canonical script URLs'] : []),
    ...(verifier.includes('REVIEW_RUNTIME_URL') && verifier.includes('REVIEW_WIDGET_URL') ? [] : ['runnable placement verifier does not consume canonical constants']),
    ...(procedure.includes('SITE_HOST_UNREACHABLE') && procedure.includes('WIDGET_NOT_INJECTED') && procedure.includes('WIDGET_CSP_REFUSED')
      ? [] : ['open-site round does not route every runnable verifier failure'])
  ]);
}

type ConnectorReviewCspCase = (typeof REVIEW_CSP_CASES)[number] & {
  connector: NonNullable<(typeof REVIEW_CSP_CASES)[number]['connector']>;
};

const reviewCspFixtureFailures = (fixture: ConnectorReviewCspCase): string[] => {
  const headerPolicies = fixture.inputPolicies.slice(0, fixture.connector.headerPolicyCount);
  const metaPolicies = fixture.inputPolicies.slice(fixture.connector.headerPolicyCount);
  const verifyFixture = () => verifyReviewCsp({
    headerPolicyList: headerPolicies.length === 0 ? null : headerPolicies.join(', '),
    html: `<html><head>${metaPolicies.map((policy) => `<meta http-equiv="Content-Security-Policy" content="${policy}">`).join('')}</head><body></body></html>`
  });
  if (fixture.connector.expectedSyntaxError) {
    try {
      verifyFixture();
      return ['malformed source expression did not throw'];
    } catch (error) {
      return error instanceof ReviewCspSyntaxError ? [] : [`unexpected error: ${String(error)}`];
    }
  }
  const verification = verifyFixture();
  const partnerLogoOrigin = fixture.partnerLogoUrl === undefined ? null : new URL(fixture.partnerLogoUrl).origin;
  return [
    ...(verification.allowed === fixture.connector.expectedAllowed ? [] : [`expected allowed=${fixture.connector.expectedAllowed}, got ${verification.allowed}`]),
    ...(verification.policies.length === fixture.inputPolicies.length ? [] : [`expected ${fixture.inputPolicies.length} enforced policies, got ${verification.policies.length}`]),
    ...(verification.verdicts.length === fixture.inputPolicies.length * 3 ? [] : [`expected three request-kind verdicts per policy, got ${verification.verdicts.length}`]),
    ...(partnerLogoOrigin === null || verification.verdicts.every((verdict) => verdict.required_origin !== partnerLogoOrigin)
      ? [] : [`partner logo origin ${partnerLogoOrigin} entered the required CSP origin set`])
  ];
};

function recordReviewCspCases(record: RecordCase): void {
  const fixtures = REVIEW_CSP_CASES.filter((candidate): candidate is ConnectorReviewCspCase => candidate.connector !== undefined);
  for (const fixture of fixtures) record(`review-csp-${fixture.name}`, reviewCspFixtureFailures(fixture));
  const contentlessMeta = verifyReviewCsp({
    headerPolicyList: null,
    html: '<meta http-equiv="Content-Security-Policy">'
  });
  record('review-csp-malformed-meta', [
    ...(contentlessMeta.allowed ? [] : ['content-less CSP meta should not restrict Lens requests']),
    ...(contentlessMeta.policies.length === 0 ? [] : ['content-less CSP meta should not create a policy occurrence'])
  ]);
}

const injectedFetchOptions = (
  fetcher: ReviewFetch,
  warnings: Array<Record<string, string | number | boolean | null>>
): ReviewFetchOptions => ({
  fetch: fetcher,
  sleep: async () => {},
  warn: (fields) => warnings.push(fields)
});

const reviewHtml = `<html><head><script src="${REVIEW_RUNTIME_URL}"></script></head><body><script src="${REVIEW_WIDGET_URL}"></script></body></html>`;

const siteFetchFailure = (result: ReviewSiteVerificationResult): ReviewSiteFetchFailure | null => {
  if (!result.ok && result.halt_code === 'SITE_HOST_UNREACHABLE') return result.failure;
  return null;
};

const cspFailureKind = (result: ReviewSiteVerificationResult): string | null => {
  if (!result.ok && result.halt_code === 'WIDGET_CSP_REFUSED') return result.failure.kind;
  return null;
};

const isBoundedThirdAttemptBody = (body: string | null | undefined): boolean => {
  if (body === null || body === undefined) return false;
  return body.length === 2048 && /^3+$/.test(body);
};

async function recordUnusableReviewResponseCase(record: RecordCase): Promise<void> {
  const unavailableWarnings: Array<Record<string, string | number | boolean | null>> = [];
  let unavailableCalls = 0;
  const unavailable = await runReviewSiteVerification('https://fixture.example/', injectedFetchOptions(async () => {
    unavailableCalls += 1;
    return new Response(String(unavailableCalls).repeat(3000), { status: 503 });
  }, unavailableWarnings));
  const failure = siteFetchFailure(unavailable);
  const responseBody = failure?.response_body;
  record('review-cli-retries-unusable-http', [
    ...failureIf(failure === null, '503 did not map to SITE_HOST_UNREACHABLE'),
    ...failureIf(unavailableCalls !== 3, `expected 3 attempts, got ${unavailableCalls}`),
    ...failureIf(unavailableWarnings.length !== 3, `expected 3 structured warnings, got ${unavailableWarnings.length}`),
    ...failureIf(failure?.status_code !== 503, '503 status context was not preserved'),
    ...failureIf(failure?.requested_url !== 'https://fixture.example/', 'requested URL context was not preserved'),
    ...failureIf(failure?.final_url !== 'https://fixture.example/', 'final URL context was not preserved'),
    ...failureIf(!isBoundedThirdAttemptBody(responseBody), 'final response body was not bounded to 2048 bytes of context')
  ]);
}

async function recordNonHtmlReviewResponseCase(record: RecordCase): Promise<void> {
  let calls = 0;
  const result = await runReviewSiteVerification('https://fixture.example/', injectedFetchOptions(async () => {
    calls += 1;
    return new Response(reviewHtml, { status: 200, headers: { 'content-type': 'text/plain' } });
  }, []));
  const failure = siteFetchFailure(result);
  record('review-cli-rejects-non-html-success', [
    ...failureIf(failure === null, '200 text/plain did not map to SITE_HOST_UNREACHABLE'),
    ...failureIf(calls !== 3, `expected 3 non-HTML attempts, got ${calls}`),
    ...failureIf(failure?.status_code !== 200, 'non-HTML status context was not preserved'),
    ...failureIf(failure?.response_body !== reviewHtml, 'non-HTML response body context was not preserved')
  ]);
}

async function recordRedirectReviewResponseCase(record: RecordCase): Promise<void> {
  let redirectCalls = 0;
  const redirect = await runReviewSiteVerification('https://fixture.example/', injectedFetchOptions(async () => {
    redirectCalls += 1;
    return new Response('redirect refused', { status: 302, headers: { location: 'https://other.example/review' } });
  }, []));
  const failure = siteFetchFailure(redirect);
  record('review-cli-rejects-cross-origin-redirect', [
    ...failureIf(failure === null, 'cross-origin redirect did not map to SITE_HOST_UNREACHABLE'),
    ...failureIf(redirectCalls !== 3, `expected 3 redirect attempts, got ${redirectCalls}`),
    ...failureIf(failure?.requested_url !== 'https://fixture.example/', 'redirect requested URL context was not preserved'),
    ...failureIf(failure?.status_code !== 302, 'redirect status context was not preserved'),
    ...failureIf(failure?.final_url !== 'https://fixture.example/', 'redirect final URL context was not preserved'),
    ...failureIf(failure?.location !== 'https://other.example/review', 'redirect location context was not preserved'),
    ...failureIf(failure?.response_body !== 'redirect refused', 'redirect response body context was not preserved')
  ]);
}

async function recordCspReviewResponseCases(record: RecordCase): Promise<void> {
  const malformed = await runReviewSiteVerification('https://fixture.example/', injectedFetchOptions(async () =>
    new Response(reviewHtml, { status: 200, headers: { 'content-type': 'text/html', 'content-security-policy': "script@src 'self'" } }), []));
  const sandbox = await runReviewSiteVerification('https://fixture.example/', injectedFetchOptions(async () =>
    new Response(reviewHtml, { status: 200, headers: { 'content-type': 'text/html', 'content-security-policy': `script-src ${REVIEW_SCRIPT_ORIGIN}; sandbox` } }), []));
  record('review-cli-maps-csp-failures', [
    ...failureIf(cspFailureKind(malformed) !== 'malformed-policy', 'malformed policy did not map to WIDGET_CSP_REFUSED'),
    ...failureIf(cspFailureKind(sandbox) !== 'refused-policy', 'sandbox refusal did not map to WIDGET_CSP_REFUSED')
  ]);
}

async function recordReviewRunnableCases(record: RecordCase): Promise<void> {
  await recordUnusableReviewResponseCase(record);
  await recordNonHtmlReviewResponseCase(record);
  await recordRedirectReviewResponseCase(record);
  await recordCspReviewResponseCases(record);
  recordReviewCspSubprocessCases(record);
}

const subprocessFailureMatches = (
  result: ReturnType<typeof spawnSync>,
  stream: 'stdout' | 'stderr',
  expected: readonly string[]
): boolean => result.status === 1 && expected.every((text) => result[stream].includes(text));

function recordReviewCspSubprocessCases(record: RecordCase): void {
  const scriptPath = '.claude/skills/dev-lens-connector/scripts/verify-review-csp.ts';
  const missingUrl = spawnSync(process.execPath, [scriptPath], { encoding: 'utf8' });
  const insecureUrl = spawnSync(process.execPath, [scriptPath, '--url', 'http://fixture.example/'], { encoding: 'utf8' });
  record('review-cli-validates-arguments-and-https', [
    ...failureIf(!subprocessFailureMatches(missingUrl, 'stderr', ['--url']), 'missing --url did not exit 1 with usage'),
    ...failureIf(!subprocessFailureMatches(insecureUrl, 'stderr', ['must use https']), 'HTTP URL did not exit 1 with HTTPS error')
  ]);

  const preloadDir = mkdtempSync(join(tmpdir(), 'lens-review-cli-'));
  try {
    const unavailablePreload = join(preloadDir, 'unavailable.ts');
    writeFileSync(unavailablePreload, `let attempt = 0; globalThis.fetch = async () => new Response('cli unavailable ' + (++attempt), { status: 503 });`);
    const unavailable = spawnSync(process.execPath, ['--preload', unavailablePreload, scriptPath, '--url', 'https://fixture.example/'], { encoding: 'utf8' });
    const nonHtmlPreload = join(preloadDir, 'non-html.ts');
    writeFileSync(nonHtmlPreload, `globalThis.fetch = async () => new Response('non-html review response', { status: 200, headers: { 'content-type': 'text/plain' } });`);
    const nonHtml = spawnSync(process.execPath, ['--preload', nonHtmlPreload, scriptPath, '--url', 'https://fixture.example/'], { encoding: 'utf8' });
    const redirectPreload = join(preloadDir, 'redirect.ts');
    writeFileSync(redirectPreload, `globalThis.fetch = async () => new Response('redirect refused', { status: 302, headers: { location: 'https://other.example/review' } });`);
    const redirect = spawnSync(process.execPath, ['--preload', redirectPreload, scriptPath, '--url', 'https://fixture.example/'], { encoding: 'utf8' });
    const malformedPreload = join(preloadDir, 'malformed.ts');
    writeFileSync(malformedPreload, `globalThis.fetch = async () => new Response(${JSON.stringify(reviewHtml)}, { status: 200, headers: { 'content-type': 'text/html', 'content-security-policy': "script@src 'self'" } });`);
    const malformed = spawnSync(process.execPath, ['--preload', malformedPreload, scriptPath, '--url', 'https://fixture.example/'], { encoding: 'utf8' });
    const refusedPreload = join(preloadDir, 'refused.ts');
    writeFileSync(refusedPreload, `globalThis.fetch = async () => new Response(${JSON.stringify(reviewHtml)}, { status: 200, headers: { 'content-type': 'text/html', 'content-security-policy': "default-src 'none'" } });`);
    const refused = spawnSync(process.execPath, ['--preload', refusedPreload, scriptPath, '--url', 'https://fixture.example/'], { encoding: 'utf8' });
    record('review-cli-subprocess-failure-contract', [
      ...failureIf(!subprocessFailureMatches(unavailable, 'stdout', ['SITE_HOST_UNREACHABLE']), 'CLI 503 result/exit contract failed'),
      ...failureIf(!unavailable.stdout.includes('cli unavailable 3'), 'CLI did not retry 503 three times or preserve final body'),
      ...failureIf(!subprocessFailureMatches(nonHtml, 'stdout', [
        'SITE_HOST_UNREACHABLE',
        'unusable-http',
        '"status_code": 200',
        'non-html review response'
      ]), 'CLI non-HTML result/context/exit contract failed'),
      ...failureIf(!subprocessFailureMatches(redirect, 'stdout', [
        'SITE_HOST_UNREACHABLE',
        'cross-origin-redirect',
        '"requested_url": "https://fixture.example/"',
        '"status_code": 302',
        '"final_url": "https://fixture.example/"',
        '"location": "https://other.example/review"',
        'redirect refused'
      ]), 'CLI cross-origin redirect result/context/exit contract failed'),
      ...failureIf(!subprocessFailureMatches(malformed, 'stdout', ['WIDGET_CSP_REFUSED', 'malformed-policy']), 'CLI malformed-policy result/exit contract failed'),
      ...failureIf(!subprocessFailureMatches(refused, 'stdout', ['WIDGET_CSP_REFUSED', 'refused-policy']), 'CLI refused-policy result/exit contract failed')
    ]);
  } finally {
    rmSync(preloadDir, { recursive: true, force: true });
  }
}

function recordResolveAndHandoffCases(record: RecordCase, context: FixtureHandoffValidationContext): void {
  record('missing-manifest', expectHalt(enumerateResolvableIds(null), 'MISSING_APPLIED_ANNOTATIONS', ['refine']));
  const enumeration = enumerateResolvableIds(readFixture('manifests/applied-annotations.json'));
  if ('halt' in enumeration) {
    record('resolve-enumeration', [`unexpected halt: ${enumeration.halt.code}`]);
  } else {
    record('resolve-enumeration', JSON.stringify(enumeration.ids) === JSON.stringify(['ann_applied_1', 'ann_applied_2'])
      ? []
      : [`expected applied_* ids only, got ${JSON.stringify(enumeration.ids)}`]);
    record('unconfirmed-resolve', expectHalt(confirmationGate(enumeration.ids, false, null), 'RESOLVE_CONFIRMATION_REQUIRED', ['ann_applied_1']));
    record('confirmed-id-mismatch', expectHalt(confirmationGate(enumeration.ids, true, ['ann_applied_1']), 'RESOLVE_CONFIRMATION_REQUIRED', ['does not equal']));
    record('confirmed-resolve-passes', confirmationGate(enumeration.ids, true, enumeration.ids).ok ? [] : ['confirmed batch was rejected']);
  }
  const outcomesFixture = JSON.parse(readFixture('resolve/partial-failure-outcomes.json')) as { outcomes: ResolveOutcome[] };
  record('partial-resolve-failure', [
    ...(outcomesFixture.outcomes.filter((entry) => entry.outcome === 'resolved').length === 2
      ? []
      : ['fixture must show the batch continued past the failure']),
    ...expectHalt(partialFailureGate(outcomesFixture.outcomes), 'LENS_RUNNER_COMMAND_FAILED', [
      'ann_applied_2',
      'every non-2xx remains a typed failure',
      'exact already-resolved response code is live-verified'
    ])
  ]);
  record('handoff-valid-client-review', validateHandoff(JSON.parse(readFixture('handoffs/client-review.json')), context).ok ? [] : ['valid client-review handoff was rejected']);
  const siteRoundHandoff = {
    $schema: 'handoff-v1',
    id: 'lens-open-site-round-fixture',
    skill: 'dev-lens-connector',
    mode: 'direct',
    objective: 'Open a deployed site review round.',
    subroutines: ['connectors/register-site-host', 'connectors/open-site-round'],
    inputs: {
      deliverable_dir: '.claude/skills/dev-lens-connector/fixtures',
      site_host: 'fixture-site.workers.dev',
      built_dist_path: '.claude/skills/dev-lens-connector/fixtures/gallery/variants',
      deployment_evidence_path: '.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json'
    },
    outputs: {
      log_path: '.spec/development/logs/open-site-round.md',
      deliverable_dir: '.temp/fixtures/lens-connector/site-review'
    },
    verified_inputs: ['deliverable_dir', 'built_dist_path', 'deployment_evidence_path'],
    user_confirmation: { proceed: true }
  };
  const siteRoundValidation = validateHandoff(siteRoundHandoff, context);
  record('handoff-valid-register-and-open-site-round', siteRoundValidation.ok ? [] : [`valid register-site-host → open-site-round handoff was rejected: ${siteRoundValidation.halt.message}`]);
  record('handoff-missing-schema', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-schema.json')), context), 'INVALID_HANDOFF', ['$schema']));
  record('handoff-missing-log-path', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-log-path.json')), context), 'INVALID_HANDOFF', ['log_path']));
  record('handoff-missing-inputs', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-inputs.json')), context), 'INVALID_HANDOFF', ['project_name']));
  record('handoff-valid-verify-closures', validateHandoff(JSON.parse(readFixture('handoffs/verify-closures.json')), context).ok
    ? []
    : ['valid verify-closures handoff was rejected']);
  record('handoff-verify-closures-missing-manifest', expectHalt(
    validateHandoff(JSON.parse(readFixture('handoffs/invalid-verify-closures-missing-manifest.json')), context),
    'INVALID_HANDOFF',
    ['applied_annotations_path']
  ));
}

interface GalleryOutputs extends GalleryFixtureContext {
  gallerySecond: string;
  presentationGallery: string;
  presentationGalleryShuffled: string;
  logoGallery: string;
  prefixedLogoGallery: string;
  staticGallery: string;
  hostileFilenameGallery: string;
  singleVariantFiles: string[];
  singleGallery: string;
}

function createGalleryOutputs(gallery: GalleryFixtureContext): GalleryOutputs {
  const presentation = parsePresentation(JSON.parse(readFixture('gallery/presentation.json')), gallery.variantFiles);
  const presentationShuffled = parsePresentation({
    preview: 'iframe',
    display_names: {
      'variant-02-luxury.html': 'Luxury Direction',
      'variant-01-classic.html': 'Classic Direction'
    },
    guidance: 'Open any card to inspect the full page.',
    intro: 'Review the prepared concepts below.',
    brand_tokens: {
      font_family: 'Fixture Sans, Arial, sans-serif',
      text: 'rgb(23, 32, 51)',
      surface: '#ffffff',
      background: 'hsl(210, 40%, 96%)',
      accent: '#2f6fed'
    },
    brand_name: 'Fixture Brand'
  }, gallery.variantFiles);
  const singleVariantFiles = listVariantFiles(join(fixtureRoot, 'gallery/single-variant'));
  return {
    ...gallery,
    gallerySecond: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 1),
    presentationGallery: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 7, presentation),
    presentationGalleryShuffled: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 7, presentationShuffled),
    logoGallery: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 4, { logo_path: 'assets/fixture-logo.svg', brand_name: 'Fixture Brand' }),
    prefixedLogoGallery: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 4, { logo_path: './assets/fixture-logo.svg' }),
    staticGallery: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 2, { preview: 'static' }),
    hostileFilenameGallery: generateGalleryHtml([...gallery.variantFiles, 'variant-03-bad"><script data-x.html'], 'Fixture Gallery', 1),
    singleVariantFiles,
    singleGallery: generateGalleryHtml(singleVariantFiles, 'Single Fixture Gallery', 1)
  };
}

function recordGalleryGeneratorCase(record: RecordCase, gallery: GalleryOutputs): void {
  record('gallery-generator', [
    ...failureIf(gallery.galleryFirst !== gallery.gallerySecond, 'gallery output is not deterministic across runs'),
    ...failureIf(gallery.presentationGallery !== gallery.presentationGalleryShuffled, 'presentation gallery output depends on JSON key order'),
    ...failureIf(gallery.variantFiles.length !== 2, `expected 2 fixture variants, found ${gallery.variantFiles.length}`),
    ...gallery.variantFiles.filter((file) => !gallery.galleryFirst.includes(`href="./${file}"`)).map((file) => `gallery does not link ${file}`),
    ...expectPrefixSafeGalleryReferences('multi-variant gallery', gallery.galleryFirst),
    ...failureIf(!gallery.galleryFirst.includes('Fixture Gallery'), 'gallery title bytes missing from output'),
    ...expectNoArtifactSignature(gallery.galleryFirst),
    ...expectNoArtifactSignature(gallery.hostileFilenameGallery),
    ...expectPrefixSafeGalleryReferences('hostile-filename gallery', gallery.hostileFilenameGallery),
    ...failureIf(!gallery.hostileFilenameGallery.includes('href="./variant-03-bad&quot;&gt;&lt;script data-x.html"'), 'hostile filename href attribute was not escaped'),
    ...expectStructuralHooks(gallery.galleryFirst),
    ...failureIf(gallery.galleryFirst.match(/data-variant-card/g)?.length !== gallery.variantFiles.length, 'gallery must render one card anchor per variant'),
    ...expectPrefixSafeGalleryReferences('logo presentation gallery', gallery.logoGallery),
    ...failureIf(!gallery.logoGallery.includes('src="./assets/fixture-logo.svg"'), 'presentation gallery logo is not ./-prefixed'),
    ...failureIf(!gallery.prefixedLogoGallery.includes('src="./assets/fixture-logo.svg"'), 'presentation gallery double-prefixed an existing ./ logo path'),
    ...failureIf(gallery.staticGallery.includes('<iframe'), 'static preview gallery contains iframe markup'),
    ...failureIf(!gallery.staticGallery.includes('data-preview-pane'), 'static preview gallery missing preview pane'),
    ...failureIf(gallery.singleVariantFiles.length !== 1, `expected 1 single variant fixture, found ${gallery.singleVariantFiles.length}`),
    ...expectPrefixSafeGalleryReferences('single-variant gallery', gallery.singleGallery),
    ...failureIf(!gallery.singleGallery.includes('href="./variant-01-solo.html"'), 'single-variant gallery does not link its variant')
  ]);
}

function recordGalleryPresentationCases(record: RecordCase, gallery: GalleryOutputs): void {
  record('gallery-presentation-content', [
    ...failureIf(!gallery.presentationGallery.includes('Fixture Brand'), 'presentation gallery missing brand name'),
    ...failureIf(!gallery.presentationGallery.includes('Classic Direction'), 'presentation gallery missing Classic Direction override'),
    ...failureIf(!gallery.presentationGallery.includes('Luxury Direction'), 'presentation gallery missing Luxury Direction override'),
    ...failureIf(!gallery.presentationGallery.includes('Design Review &middot; Round 7'), 'presentation gallery missing round pill copy'),
    ...failureIf(!gallery.logoGallery.includes('<img class="brand-logo"'), 'presentation gallery missing logo markup when logo_path is present')
  ]);
  record('gallery-display-derivation', [
    ...(JSON.stringify(deriveVariantDisplay('variant-07-bold-home.html', 0)) === JSON.stringify({ chip: '07', name: 'Bold Home' })
      ? []
      : ['variant-NN slug display derivation failed']),
    ...(JSON.stringify(deriveVariantDisplay('variant-07-bold-home.html', 0, { 'variant-07-bold-home.html': 'Homepage A' })) === JSON.stringify({ chip: '07', name: 'Homepage A' })
      ? []
      : ['exact filename display override failed']),
    ...(JSON.stringify(deriveVariantDisplay('custom-file.html', 2)) === JSON.stringify({ chip: '03', name: 'Custom File' })
      ? []
      : ['fallback display derivation failed'])
  ]);
  record('gallery-presentation-rejections', [
    ...expectError(() => parsePresentation({ unknown: true }, gallery.variantFiles), ['gallery_presentation.unknown']),
    ...expectError(() => parsePresentation({ display_names: { 'missing.html': 'Missing' } }, gallery.variantFiles), ['display_names.missing.html']),
    ...expectError(() => parsePresentation({ brand_tokens: { accent: 'red}</style><script>' } }, gallery.variantFiles), ['brand_tokens.accent']),
    ...expectError(() => parsePresentation({ brand_tokens: { font_family: 'Fixture Sans; color:red' } }, gallery.variantFiles), ['font_family']),
    ...expectError(() => parsePresentation({ logo_path: '' }, gallery.variantFiles), ['logo_path']),
    ...expectError(() => parsePresentation({ logo_path: 'https://example.com/logo.svg' }, gallery.variantFiles), ['logo_path']),
    ...expectError(() => parsePresentation({ logo_path: '/logo.svg' }, gallery.variantFiles), ['logo_path']),
    ...expectError(() => parsePresentation({ logo_path: '../logo.svg' }, gallery.variantFiles), ['logo_path'])
  ]);
}

function recordGalleryCliCases(record: RecordCase): void {
  const missingRound = spawnSync(process.execPath, [
    '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
    '--variants-dir',
    join(fixtureRoot, 'gallery/variants'),
    '--title',
    'Fixture Gallery'
  ], { encoding: 'utf8' });
  record('gallery-cli-requires-round', [
    ...(missingRound.status === 2 ? [] : [`expected missing --round exit 2, got ${missingRound.status ?? 'null'}`]),
    ...(missingRound.stderr.includes('--round') ? [] : [`missing --round usage did not name --round: ${missingRound.stderr}`])
  ]);
  record('gallery-cli-rejects-invalid-rounds', ['1.5', '1abc'].flatMap((roundText) => {
    const invalidRound = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
      '--variants-dir',
      join(fixtureRoot, 'gallery/variants'),
      '--title',
      'Fixture Gallery',
      '--round',
      roundText
    ], { encoding: 'utf8' });
    return invalidRound.status === 2 ? [] : [`expected --round ${roundText} exit 2, got ${invalidRound.status ?? 'null'}`];
  }));
}

function recordGalleryMaterializationCase(record: RecordCase, variantFiles: string[]): void {
  const publishTemp = mkdtempSync(join(tmpdir(), 'lens-gallery-publish-'));
  const presentationTemp = mkdtempSync(join(tmpdir(), 'lens-gallery-presentation-'));
  try {
    const variantsSource = join(fixtureRoot, 'gallery/variants');
    for (const file of variantFiles) copyFileSync(join(variantsSource, file), join(publishTemp, file));
    const presentationPath = join(presentationTemp, 'gallery-presentation.json');
    copyFileSync(join(fixtureRoot, 'gallery/presentation.json'), presentationPath);
    const generated = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
      '--variants-dir',
      publishTemp,
      '--title',
      'Fixture Gallery',
      '--round',
      '3',
      '--presentation',
      presentationPath
    ], { encoding: 'utf8' });
    const publishEntries = readdirSync(publishTemp).sort();
    record('gallery-materialized-publish-dir', [
      ...(generated.status === 0 ? [] : [`gallery CLI failed: ${generated.stderr}`]),
      ...(existsSync(join(publishTemp, 'index.html')) ? [] : ['generated publish dir missing index.html']),
      ...publishEntries.filter((entry) => entry.endsWith('.json')).map((entry) => `publish dir contains JSON artifact ${entry}`)
    ]);
  } finally {
    rmSync(publishTemp, { recursive: true, force: true });
    rmSync(presentationTemp, { recursive: true, force: true });
  }
}

function recordReviewStateCase(record: RecordCase): void {
  const tempDir = mkdtempSync(join(tmpdir(), 'lens-review-state-'));
  try {
    const session: ReviewSession = {
      $schema: 'lens-review-state-v1',
      project_id: 'proj_fixture',
      client_slug: 'fixture-client',
      mockup_host: 'mockups.fixture.example',
      active_round: 1,
      rounds: [{ round: 1, status: 'complete', publish_path: '_lens-review/round-001/publish.json' }]
    };
    writeReviewSession(tempDir, session);
    const roundTrip = readReviewSession(tempDir);
    const siteSession: SiteReviewSession = {
      $schema: 'lens-site-review-state-v1',
      project_id: 'proj_fixture',
      site_host: 'fixture-site.workers.dev',
      start_url: 'https://fixture-site.workers.dev/',
      review_link: {
        id: 'link_fixture',
        url: 'https://lens.tamdoma.ai/review/link_fixture',
        start_url: 'https://fixture-site.workers.dev/'
      },
      deployment_proof_path: '.spec/workspaces/website/logs/deploy/review-deploy.latest.json',
      active_round: 1,
      rounds: [{
        round: 1,
        status: 'complete' as const,
        deployment_path: '.spec/workspaces/website/logs/deploy/review-deploy.latest.json'
      }]
    };
    writeSiteReviewSession(tempDir, siteSession);
    const siteRoundTrip = readSiteReviewSession(tempDir);
    const mockupSchemaValid = validateReviewState(session);
    const siteSchemaValid = validateReviewState(siteSession);
    const linklessSiteSession = { ...siteSession, review_link: undefined };
    const linklessSiteSchemaRejected = !validateReviewState(linklessSiteSession);
    let linklessSiteParserRejected = false;
    try {
      parseReviewSession(JSON.stringify(linklessSiteSession), 'linkless-site-session.json');
    } catch {
      linklessSiteParserRejected = true;
    }
    const siteVerificationPath = writeSiteRoundArtifact({
      projectDevelopmentDir: tempDir,
      round: 1,
      artifact: 'verification',
      payload: { round: 1, verified: true }
    });
    writeRoundArtifact(tempDir, 1, 'publish', { round: 1, published: [] });
    writeRoundArtifact(tempDir, 2, 'annotations', { round: 2 });
    const rounds = scanRounds(tempDir);
    const leftoverTemp = readdirSync(join(tempDir, '_lens-review')).filter((name) => name.endsWith('.tmp'));
    let malformedRejected = false;
    try {
      parseReviewSession('{"$schema":"lens-review-state-v1"}', 'inline');
    } catch {
      malformedRejected = true;
    }
    record('review-state-helpers', [
      ...failureIf(JSON.stringify(roundTrip) !== JSON.stringify(session), 'session round-trip mismatch'),
      ...failureIf(JSON.stringify(siteRoundTrip) !== JSON.stringify(siteSession), 'site session round-trip mismatch'),
      ...failureIf(!mockupSchemaValid, 'mockup session without review_link must remain schema-valid'),
      ...failureIf(!siteSchemaValid, 'built-site session with review_link must be schema-valid'),
      ...failureIf(!linklessSiteSchemaRejected, 'built-site session without review_link passed the JSON Schema'),
      ...failureIf(!linklessSiteParserRejected, 'built-site session without review_link passed parseReviewSession'),
      ...failureIf(existsSync(join(tempDir, 'site-review', 'review-link.latest.json')), 'site review link must live only in site-review/session.json'),
      ...failureIf(!existsSync(siteVerificationPath), 'site round verification artifact was not written'),
      ...failureIf(leftoverTemp.length !== 0, `atomic write left temp files: ${leftoverTemp.join(', ')}`),
      ...failureIf(rounds.length !== 2, `expected 2 scanned rounds, got ${rounds.length}`),
      ...failureIf(rounds[0]?.status !== 'complete', 'round-001 with publish.json must be complete'),
      ...failureIf(rounds[1]?.status !== 'incomplete', 'round-002 without publish.json must be reported incomplete'),
      ...failureIf(!existsSync(join(tempDir, '_lens-review', 'round-002', 'annotations.json')), 'incomplete round artifact was removed — rounds must be reported, never repaired'),
      ...failureIf(!malformedRejected, 'malformed session.json was not rejected')
    ]);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function recordHaltInventoryCase(record: RecordCase): void {
  const skillMd = readFileSync(join(skillRoot, 'SKILL.md'), 'utf8');
  record('halt-code-inventory', CONNECTOR_HALT_CODES.filter((code) => !skillMd.includes(code)).map((code) => `SKILL.md is missing halt code ${code}`));
}

function reportResults(results: CaseResult[]): void {
  const failed = results.filter((result) => result.failures.length > 0);
  for (const result of results) {
    console.log(`${result.failures.length === 0 ? 'PASS' : 'FAIL'} ${result.name}`);
    for (const failure of result.failures) console.log(`  - ${failure}`);
  }
  console.log(`${results.length - failed.length}/${results.length} connector fixture cases passed`);
  if (failed.length > 0) process.exit(1);
}

async function run(): Promise<void> {
  mkdirSync(fixtureDeliverableDir, { recursive: true });
  const results: CaseResult[] = [];
  const record: RecordCase = (name, failures) => results.push({ name, failures });
  await recordPartnerAndProbeCases(record);
  recordUploadCases(record);
  recordSiteIdentityCases(record);
  recordOpenSiteProcedureParity(record);
  recordReviewCspCases(record);
  await recordReviewRunnableCases(record);
  const gallery = createGalleryFixtureContext();
  recordPublishIdentityCases(record, gallery);
  recordResolveAndHandoffCases(record, createHandoffValidationContext());
  const outputs = createGalleryOutputs(gallery);
  recordGalleryGeneratorCase(record, outputs);
  recordGalleryPresentationCases(record, outputs);
  recordGalleryCliCases(record);
  recordGalleryMaterializationCase(record, gallery.variantFiles);
  recordReviewStateCase(record);
  recordHaltInventoryCase(record);
  reportResults(results);
  rmSync(fixtureDeliverableDir, { recursive: true, force: true });
}

if (import.meta.main) {
  const startedAt = performance.now();
  await run();
  const elapsedMs = performance.now() - startedAt;
  const budgetMs = 20_000;
  if (elapsedMs > budgetMs) {
    console.error(`Lens connector fixtures exceeded the ${budgetMs} ms budget: ${elapsedMs.toFixed(1)} ms`);
    process.exitCode = 1;
  }
}
