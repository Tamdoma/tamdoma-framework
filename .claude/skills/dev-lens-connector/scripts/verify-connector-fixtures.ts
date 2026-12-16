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
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import { parse } from 'node-html-parser';
import {
  createHandoffValidationContext,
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
import { deriveVariantDisplay, generateGalleryHtml, listVariantFiles, parsePresentation, type BrandTokens, type GalleryPresentation } from './generate-gallery';
import { classifyProbeFailure, probeMockupHost } from './probe-mockup-host';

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
const galleryPresentationFixturePath = join(fixtureRoot, 'gallery/presentation.json');

const MIN_BRAND_TOKENS: BrandTokens = {
  accent: '#2f6fed',
  on_accent: '#ffffff',
  background: '#f8fafc',
  surface: '#ffffff',
  text: '#172033',
  font_family: 'Fixture Sans, Arial, sans-serif'
};

const MIN_PRESENTATION: GalleryPresentation = { brand_tokens: MIN_BRAND_TOKENS };

const writeMinimalPresentation = (dir: string): string => {
  const presentationPath = join(dir, 'presentation.json');
  writeFileSync(presentationPath, JSON.stringify({ brand_tokens: MIN_BRAND_TOKENS }));
  return presentationPath;
};
const fixtureDeliverableDir = mkdtempSync(join(tmpdir(), 'lens-connector-deliverable-'));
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
    const document = parse(servedHtml);
    const runtimeCount = document.querySelectorAll('head script[src="https://lens.tamdoma.ai/widget-runtime.js"]').length;
    const widgetCount = document.querySelectorAll('body script[src="https://lens.tamdoma.ai/widget.js"]').length;
    const allRuntimeCount = document.querySelectorAll('script[src="https://lens.tamdoma.ai/widget-runtime.js"]').length;
    const allWidgetCount = document.querySelectorAll('script[src="https://lens.tamdoma.ai/widget.js"]').length;
    if (runtimeCount !== 1 || widgetCount !== 1 || allRuntimeCount !== 1 || allWidgetCount !== 1) {
      return { ok: false, halt: { code: 'WIDGET_NOT_INJECTED', message: `expected one runtime and widget marker; got ${runtimeCount}/${widgetCount}` } };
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
  return { variantFiles, galleryFirst: generateGalleryHtml(variantFiles, 'Fixture Gallery', 1, MIN_PRESENTATION) };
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
    body: generateGalleryHtml(gallery.variantFiles, 'Unexpected Gallery', 1, MIN_PRESENTATION),
    missClass: 'no-object'
  }, expectedPublishIdentity), 'MOCKUP_CONTENT_NOT_SERVED', ['200', 'no-object', 'Fixture Gallery']));
}

function recordSiteIdentityCases(record: RecordCase): void {
  const localDist = mkdtempSync(join(tmpdir(), 'lens-local-site-'));
  const baseHtml = '<html><head><title>Fixture Site</title><meta name="description" content="Built page"></head><body><h1>Fixture Home</h1></body></html>';
  const injectedHtml = baseHtml.replace('</head>', '<script src="https://lens.tamdoma.ai/widget-runtime.js"></script></head>')
    .replace('</body>', '<script src="https://lens.tamdoma.ai/widget.js"></script></body>');
  try {
    writeFileSync(join(localDist, 'index.html'), baseHtml);
    record('site-host-unreachable', expectHalt(siteIdentityGate(localDist, null, null), 'SITE_HOST_UNREACHABLE', ['HTTP observation']));
    record('site-content-not-served', expectHalt(siteIdentityGate(localDist, 200, injectedHtml.replace('Fixture Home', 'Wrong Home')), 'SITE_CONTENT_NOT_SERVED', ['first H1']));
    record('site-widget-not-injected', expectHalt(siteIdentityGate(localDist, 200, baseHtml), 'WIDGET_NOT_INJECTED', ['0/0']));
    const deceptiveHtml = baseHtml.replace('</body>', '<!-- https://lens.tamdoma.ai/widget-runtime.js https://lens.tamdoma.ai/widget.js --></body>');
    record('site-widget-prose-not-injected', expectHalt(siteIdentityGate(localDist, 200, deceptiveHtml), 'WIDGET_NOT_INJECTED', ['0/0']));
    record('site-identity-round-trip-valid', siteIdentityGate(localDist, 200, injectedHtml).ok ? [] : ['valid site identity was rejected']);
  } finally {
    rmSync(localDist, { recursive: true, force: true });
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
  record('handoff-subroutines-field-rejected', expectHalt(validateHandoff({
    $schema: 'handoff-v1',
    id: 'lens-subroutines-field-fixture',
    skill: 'dev-lens-connector',
    mode: 'direct',
    inputs: {},
    outputs: { log_path: '.temp/fixtures/lens-connector/subroutines.log.md' },
    subroutines: ['connectors/publish']
  }, context), 'INVALID_HANDOFF', ['handoff-subroutines-removed']));
  record('handoff-missing-schema', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-schema.json')), context), 'INVALID_HANDOFF', ['$schema']));
  record('handoff-missing-log-path', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-log-path.json')), context), 'INVALID_HANDOFF', ['log_path']));
  record('handoff-missing-inputs', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-inputs.json')), context), 'INVALID_HANDOFF', ['site_host']));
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
    font_delivery: {
      assets_root: 'assets/fonts',
      fonts: [
        {
          family: 'Fixture Sans',
          source: 'local',
          files: [{ path: 'fixture-sans.woff2', weight_min: 400, weight_max: 400, style: 'normal' }],
          embed_url: null,
          license_evidence: 'Fixture OFL license on file',
          access: { status: 'not-needed', owner: 'operator' }
        },
        {
          family: 'Arial',
          source: 'system',
          files: [],
          embed_url: null,
          license_evidence: 'system font',
          access: { status: 'not-needed', owner: 'operator' }
        }
      ]
    },
    brand_tokens: {
      font_family: 'Fixture Sans, Arial, sans-serif',
      text: 'rgb(23, 32, 51)',
      surface: '#ffffff',
      background: 'hsl(210, 40%, 96%)',
      on_accent: '#ffffff',
      accent: '#2f6fed'
    },
    brand_name: 'Fixture Brand'
  }, gallery.variantFiles);
  const singleVariantFiles = listVariantFiles(join(fixtureRoot, 'gallery/single-variant'));
  const withTokens = (extra: Omit<GalleryPresentation, 'brand_tokens'>): GalleryPresentation => ({ ...extra, brand_tokens: MIN_BRAND_TOKENS });
  return {
    ...gallery,
    gallerySecond: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 1, MIN_PRESENTATION),
    presentationGallery: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 7, presentation),
    presentationGalleryShuffled: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 7, presentationShuffled),
    logoGallery: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 4, withTokens({ logo_path: 'assets/fixture-logo.svg', brand_name: 'Fixture Brand' })),
    prefixedLogoGallery: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 4, withTokens({ logo_path: './assets/fixture-logo.svg' })),
    staticGallery: generateGalleryHtml(gallery.variantFiles, 'Fixture Gallery', 2, withTokens({ preview: 'static' })),
    hostileFilenameGallery: generateGalleryHtml([...gallery.variantFiles, 'variant-03-bad"><script data-x.html'], 'Fixture Gallery', 1, MIN_PRESENTATION),
    singleVariantFiles,
    singleGallery: generateGalleryHtml(singleVariantFiles, 'Single Fixture Gallery', 1, MIN_PRESENTATION)
  };
}

function recordGalleryGeneratorCase(record: RecordCase, gallery: GalleryOutputs): void {
  const generatorSource: string = readFileSync(join(skillRoot, 'scripts', 'generate-gallery.ts'), 'utf8');
  const cssTokenLinesBody: string = generatorSource.slice(
    generatorSource.indexOf('function cssTokenLines'),
    generatorSource.indexOf('function renderBrandRow')
  );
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
  record('gallery-brand-token-values', [
    ...failureIf(!gallery.presentationGallery.includes('--gallery-accent:#2f6fed;'), 'gallery accent is not the presentation accent'),
    ...failureIf(!gallery.presentationGallery.includes('--gallery-on-accent:#ffffff;'), 'gallery on_accent is not the presentation on_accent'),
    ...failureIf(!gallery.presentationGallery.includes('--gallery-background:hsl(210, 40%, 96%);'), 'gallery background is not the presentation background'),
    ...failureIf(!gallery.presentationGallery.includes('--gallery-surface:#ffffff;'), 'gallery surface is not the presentation surface'),
    ...failureIf(!gallery.presentationGallery.includes('--gallery-text:rgb(23, 32, 51);'), 'gallery text is not the presentation text'),
    ...failureIf(!gallery.presentationGallery.includes('--gallery-font:Fixture Sans, Arial, sans-serif;'), 'gallery font is not the presentation font_family'),
    ...failureIf(!gallery.presentationGallery.includes('background:var(--gallery-accent);color:var(--gallery-on-accent)'), 'variant chip does not paint text with --gallery-on-accent'),
    ...['#2563eb', '#f8fafc', '#172033', 'Inter, ui-sans-serif']
      .filter((literal) => cssTokenLinesBody.includes(literal))
      .map((literal) => `generator source still holds a brand fallback ${literal}`),
    ...(cssTokenLinesBody.includes('??') ? ['cssTokenLines still defaults a brand token with ??'] : []),
    ...(generatorSource.includes('color:white') || generatorSource.includes('color: white')
      ? ['generator source still hard-codes white chip text']
      : [])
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
    ...expectError(() => parsePresentation({ logo_path: '../logo.svg' }, gallery.variantFiles), ['logo_path']),
    ...expectError(() => parsePresentation({ brand_tokens: { accent: '#fff' } }, gallery.variantFiles), ['on_accent', 'background', 'surface', 'text', 'font_family']),
    ...expectError(() => parsePresentation({ brand_tokens: { ...MIN_BRAND_TOKENS, surface: undefined } }, gallery.variantFiles), ['surface']),
    ...expectError(() => parsePresentation({ brand_tokens: MIN_BRAND_TOKENS, font_delivery: { fonts: 'nope' } }, gallery.variantFiles), ['font_delivery'])
  ]);
}

function recordGalleryCliCases(record: RecordCase): void {
  const missingRound = spawnSync(process.execPath, [
    '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
    '--variants-dir',
    join(fixtureRoot, 'gallery/variants'),
    '--title',
    'Fixture Gallery',
    '--presentation',
    galleryPresentationFixturePath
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
      roundText,
      '--presentation',
      galleryPresentationFixturePath
    ], { encoding: 'utf8' });
    return invalidRound.status === 2 ? [] : [`expected --round ${roundText} exit 2, got ${invalidRound.status ?? 'null'}`];
  }));
  const cliTemp = mkdtempSync(join(tmpdir(), 'lens-gallery-cli-'));
  try {
    writeFileSync(join(cliTemp, 'variant-01-a.html'), '<html>one</html>');
    writeFileSync(join(cliTemp, '_variant-assignments.yaml'), 'variants:\n  - {path: variant-01-a.html}\n');
    const noPresentation = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
      '--variants-dir',
      cliTemp,
      '--title',
      'Fixture Gallery',
      '--round',
      '1'
    ], { encoding: 'utf8' });
    record('gallery-cli-requires-presentation', [
      ...(noPresentation.status !== null && noPresentation.status !== 0
        ? []
        : [`expected missing --presentation non-zero exit, got ${noPresentation.status ?? 'null'}`]),
      ...(noPresentation.stderr.includes('--presentation') ? [] : [`missing --presentation refusal did not name --presentation: ${noPresentation.stderr}`]),
      ...['accent', 'on_accent', 'background', 'surface', 'text', 'font_family']
        .filter((field) => !noPresentation.stderr.includes(field))
        .map((field) => `missing --presentation refusal did not name ${field}: ${noPresentation.stderr}`),
      ...(existsSync(join(cliTemp, 'index.html')) ? ['refused run still wrote index.html'] : [])
    ]);
    const partialTokens = { ...MIN_BRAND_TOKENS } as Record<string, string | undefined>;
    delete partialTokens.on_accent;
    delete partialTokens.surface;
    writeFileSync(join(cliTemp, 'partial.json'), JSON.stringify({ brand_tokens: partialTokens }));
    const partial = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
      '--variants-dir',
      cliTemp,
      '--title',
      'Fixture Gallery',
      '--round',
      '1',
      '--presentation',
      join(cliTemp, 'partial.json')
    ], { encoding: 'utf8' });
    record('gallery-cli-refuses-partial-presentation', [
      ...(partial.status !== null && partial.status !== 0
        ? []
        : [`expected partial presentation non-zero exit, got ${partial.status ?? 'null'}`]),
      ...['on_accent', 'surface']
        .filter((field) => !partial.stderr.includes(field))
        .map((field) => `partial presentation refusal did not name ${field}: ${partial.stderr}`),
      ...(existsSync(join(cliTemp, 'index.html')) ? ['refused run still wrote index.html'] : [])
    ]);
  } finally {
    rmSync(cliTemp, { recursive: true, force: true });
  }
}

function recordGalleryMaterializationCase(record: RecordCase, variantFiles: string[]): void {
  const publishTemp = mkdtempSync(join(tmpdir(), 'lens-gallery-publish-'));
  const presentationTemp = mkdtempSync(join(tmpdir(), 'lens-gallery-presentation-'));
  try {
    const variantsSource = join(fixtureRoot, 'gallery/variants');
    for (const file of variantFiles) copyFileSync(join(variantsSource, file), join(publishTemp, file));
    writeFileSync(join(publishTemp, '_variant-assignments.yaml'), 'variants:\n' + variantFiles.map((file) => '  - {path: ' + file + '}').join('\n'));
    const presentationPath = join(presentationTemp, 'gallery-presentation.json');
    copyFileSync(join(fixtureRoot, 'gallery/presentation.json'), presentationPath);
    const generated = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
      '--variants-dir',
      publishTemp,
      '--title',
      'Fixture Gallery',
      '--round',
      '1',
      '--presentation',
      presentationPath
    ], { encoding: 'utf8' });
    const publishEntries = readdirSync(publishTemp).sort();
    record('gallery-materialized-publish-dir', [
      ...(generated.status === 0 ? [] : [`gallery CLI failed: ${generated.stderr}`]),
      ...(existsSync(join(publishTemp, 'index.html')) ? [] : ['generated publish dir missing index.html']),
      ...publishEntries
        .filter((entry) => entry.endsWith('.json') && entry !== '_font-delivery.json')
        .map((entry) => `publish dir contains JSON artifact ${entry}`)
    ]);
  } finally {
    rmSync(publishTemp, { recursive: true, force: true });
    rmSync(presentationTemp, { recursive: true, force: true });
  }
}

// --- Gallery font-delivery case (connectors/publish Steps 2/2.5/2.9) ---

function runFontGate(dir: string): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(process.execPath, [
    '.claude/skills/_shared/scripts/check-font-delivery.ts',
    '--dir',
    dir
  ], { encoding: 'utf8' });
}

function recordGalleryFontDeliveryCase(record: RecordCase, variantFiles: string[]): void {
  const variantsTemp = mkdtempSync(join(tmpdir(), 'lens-gallery-fonts-'));
  try {
    const variantsSource = join(fixtureRoot, 'gallery/variants');
    for (const file of variantFiles) copyFileSync(join(variantsSource, file), join(variantsTemp, file));
    mkdirSync(join(variantsTemp, 'assets', 'fonts'), { recursive: true });
    copyFileSync(
      join(variantsSource, 'assets', 'fonts', 'fixture-sans.woff2'),
      join(variantsTemp, 'assets', 'fonts', 'fixture-sans.woff2')
    );
    writeFileSync(join(variantsTemp, '_variant-assignments.yaml'), 'variants:\n' + variantFiles.map((file) => '  - {path: ' + file + '}').join('\n'));
    const generated = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
      '--variants-dir',
      variantsTemp,
      '--title',
      'Fixture Gallery',
      '--round',
      '1',
      '--presentation',
      galleryPresentationFixturePath
    ], { encoding: 'utf8' });
    const indexHtml = existsSync(join(variantsTemp, 'index.html')) ? readFileSync(join(variantsTemp, 'index.html'), 'utf8') : '';
    const stagedDir = join(variantsTemp, 'staged');
    const staged = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts',
      '--variants-dir',
      variantsTemp,
      '--round',
      '1',
      '--out',
      stagedDir
    ], { encoding: 'utf8' });
    const gateClean = runFontGate(stagedDir);
    record('gallery-font-delivery-covered', [
      ...(generated.status === 0 ? [] : [`gallery CLI failed: ${generated.stderr}`]),
      ...(indexHtml.includes('@font-face') ? [] : ['gallery does not emit @font-face for a local delivered family']),
      ...(indexHtml.includes('./assets/fonts/fixture-sans.woff2') ? [] : ['gallery @font-face does not name the ./-prefixed delivered file']),
      ...expectNoArtifactSignature(indexHtml),
      ...(existsSync(join(variantsTemp, '_font-delivery.json'))
        ? []
        : ['generator did not write _font-delivery.json beside index.html']),
      ...(existsSync(join(variantsTemp, '_font-delivery.json')) &&
        JSON.stringify(JSON.parse(readFileSync(join(variantsTemp, '_font-delivery.json'), 'utf8'))) ===
          JSON.stringify(JSON.parse(readFixture('gallery/presentation.json')).font_delivery)
        ? []
        : ['_font-delivery.json does not carry the presentation font_delivery verbatim']),
      ...(staged.status === 0 ? [] : [`staging failed: ${staged.stderr}`]),
      ...(existsSync(join(stagedDir, '_font-delivery.json')) ? [] : ['staged publish set is missing _font-delivery.json']),
      ...(existsSync(join(stagedDir, 'assets', 'fonts', 'fixture-sans.woff2')) ? [] : ['staged publish set is missing the referenced font file']),
      ...(gateClean.status === 0 ? [] : [`font-delivery gate failed a delivered gallery: ${gateClean.stdout} ${gateClean.stderr}`])
    ]);

    const bareDir = join(variantsTemp, 'staged-bare');
    const stagedBare = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts',
      '--variants-dir',
      variantsTemp,
      '--round',
      '1',
      '--out',
      bareDir
    ], { encoding: 'utf8' });
    if (stagedBare.status === 0) rmSync(join(bareDir, '_font-delivery.json'), { force: true });
    const gateBare = runFontGate(bareDir);
    record('gallery-font-delivery-uncovered', [
      ...(stagedBare.status === 0 ? [] : [`bare staging failed: ${stagedBare.stderr}`]),
      ...(gateBare.status !== 0
        ? []
        : ['font-delivery gate passed a gallery naming a non-system family with no note']),
      ...(gateBare.stdout.includes('FONT_INPUT_MISSING') && gateBare.stdout.includes('Fixture Sans')
        ? []
        : [`gate output missing FONT_INPUT_MISSING for Fixture Sans: ${gateBare.stdout}`])
    ]);

    const presentation = JSON.parse(readFixture('gallery/presentation.json')) as Record<string, unknown>;
    writeFileSync(join(variantsTemp, 'system-presentation.json'), JSON.stringify({
      ...presentation,
      font_delivery: undefined,
      brand_tokens: { ...(presentation.brand_tokens as Record<string, unknown>), font_family: 'ui-sans-serif, system-ui, sans-serif' }
    }));
    const generatedSystem = spawnSync(process.execPath, [
      '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts',
      '--variants-dir',
      variantsTemp,
      '--title',
      'Fixture Gallery',
      '--round',
      '1',
      '--presentation',
      join(variantsTemp, 'system-presentation.json'),
      '--out',
      join(variantsTemp, 'system-index.html')
    ], { encoding: 'utf8' });
    const systemIndex = existsSync(join(variantsTemp, 'system-index.html')) ? readFileSync(join(variantsTemp, 'system-index.html'), 'utf8') : '';
    const systemDir = join(variantsTemp, 'staged-system');
    mkdirSync(systemDir, { recursive: true });
    copyFileSync(join(variantsTemp, 'system-index.html'), join(systemDir, 'index.html'));
    const gateSystem = runFontGate(systemDir);
    record('gallery-font-delivery-system-stack', [
      ...(generatedSystem.status === 0 ? [] : [`system-stack gallery CLI failed: ${generatedSystem.stderr}`]),
      ...expectNoArtifactSignature(systemIndex),
      ...(gateSystem.status === 0 ? [] : [`font-delivery gate failed a system-stack gallery: ${gateSystem.stdout} ${gateSystem.stderr}`])
    ]);
  } finally {
    rmSync(variantsTemp, { recursive: true, force: true });
  }
}

// --- Publish-set staging + review-evidence cases (connectors/publish Steps 2.5/2.6) ---

interface PublishFixture {
  dir: string;
  outDir: string;
  summaryPath: string;
  selectionStatePath: string;
  variantFiles: string[];
}

function sha256Hex(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function createPublishFixture(): PublishFixture {
  const dir = mkdtempSync(join(tmpdir(), 'lens-publish-'));
  const variantFiles = ['variant-01-alpha.html', 'variant-02-beta.html'];
  mkdirSync(join(dir, 'assets'), { recursive: true });
  mkdirSync(join(dir, '_variant-review'), { recursive: true });
  writeFileSync(join(dir, 'assets', 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  writeFileSync(join(dir, 'assets', 'style.css'), 'body{margin:0}');
  for (const file of variantFiles) {
    writeFileSync(join(dir, file),
      '<!doctype html><html><head><link href="assets/style.css" rel="stylesheet"></head>' +
      '<body><img src="assets/logo.svg"><p>' + file + '</p></body></html>');
  }
  writeFileSync(join(dir, 'index.html'), generateGalleryHtml(variantFiles, 'Fixture Gallery', 1, MIN_PRESENTATION));
  writeFileSync(join(dir, 'variant-01-brief.md'), '# brief');
  writeFileSync(join(dir, '_variant-assignments.yaml'), 'variants:\n' + variantFiles.map((file) => '  - {path: ' + file + '}').join('\n'));
  writeFileSync(join(dir, '_variant-review', 'variant-01.json'), '{}');
  return {
    dir,
    outDir: join(dir, 'out'),
    summaryPath: join(dir, '_variant-review', 'summary.json'),
    selectionStatePath: join(dir, 'workspace-state.md'),
    variantFiles
  };
}

function writeSummary(fixture: PublishFixture, accepted: boolean): void {
  const sharedAssets = ['assets/logo.svg', 'assets/style.css'].map((path) => ({ path, sha256: sha256Hex(join(fixture.dir, path)) }));
  writeFileSync(fixture.summaryPath, JSON.stringify({
    schema: 'variant-review-summary-v1',
    accepted,
    variants: fixture.variantFiles.map((file, index) => ({
      id: 'variant-0' + (index + 1),
      file,
      files: [{ path: file, sha256: sha256Hex(join(fixture.dir, file)) }, ...sharedAssets],
      p1: 'pass',
      p2: 'distinct',
      repair: 'none',
      evidence: '_variant-review/variant-0' + (index + 1) + '.json'
    })),
    recheck: { repaired: null, p1: [], p2: [] }
  }));
}

function runConnectorScript(script: string, args: string[]): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(process.execPath, [join(skillRoot, 'scripts', script), ...args], { encoding: 'utf8' });
}

function stage(fixture: PublishFixture, round: number, statePath?: string): { status: number | null; stdout: string; stderr: string } {
  const args = ['--variants-dir', fixture.dir, '--round', String(round), '--out', fixture.outDir];
  if (statePath !== undefined) args.push('--state', statePath);
  return runConnectorScript('stage-publish-set.ts', args);
}

function writeSelectionState(fixture: PublishFixture, artifactPath: string | null): void {
  const selectionLine = artifactPath === null
    ? 'selected_artifact_path: null'
    : 'selected_artifact_path: ' + JSON.stringify(artifactPath);
  writeFileSync(fixture.selectionStatePath, ['---', selectionLine, 'selected_artifact_hash: null', 'selection_log: []', '---', ''].join('\n'));
}

// --- Selection-aware publish cases (connectors/publish Steps 2/2.5, selection-active-set) ---

function recordSelectionPublishCases(record: RecordCase): void {
  const selected = createPublishFixture();
  try {
    writeFileSync(join(selected.dir, 'operator-pick.html'),
      '<!doctype html><html><head><link href="assets/style.css" rel="stylesheet"></head>' +
      '<body><img src="assets/logo.svg"><p>operator pick</p></body></html>');
    writeSelectionState(selected, 'operator-pick.html');
    const presentationPath = writeMinimalPresentation(selected.dir);
    const generated = runConnectorScript('generate-gallery.ts', [
      '--variants-dir', selected.dir,
      '--title', 'Fixture Gallery',
      '--round', '1',
      '--state', selected.selectionStatePath,
      '--presentation', presentationPath
    ]);
    const indexHtml = readFileSync(join(selected.dir, 'index.html'), 'utf8');
    record('selection-gallery-links-selected-only', [
      ...failureIf(generated.status !== 0, 'gallery CLI exited ' + String(generated.status) + ': ' + generated.stderr),
      ...failureIf(!indexHtml.includes('href="./operator-pick.html"'), 'selected gallery does not link operator-pick.html'),
      ...failureIf(indexHtml.includes('href="./variant-01-alpha.html"'), 'selected gallery still links variant-01-alpha.html'),
      ...failureIf(indexHtml.includes('href="./variant-02-beta.html"'), 'selected gallery still links variant-02-beta.html'),
      ...failureIf((indexHtml.match(/data-variant-card/g) ?? []).length !== 1, 'selected gallery must render exactly one card')
    ]);
    const staged = stage(selected, 1, selected.selectionStatePath);
    const stagedNames = existsSync(selected.outDir) ? readdirSync(selected.outDir, { recursive: true }).map(String) : [];
    record('selection-staging-selected-only', [
      ...failureIf(staged.status !== 0, 'staging exited ' + String(staged.status) + ': ' + staged.stderr),
      ...failureIf(!stagedNames.includes('index.html'), 'staged set missing index.html'),
      ...failureIf(!stagedNames.includes('operator-pick.html'), 'staged set missing the selected operator-pick.html'),
      ...failureIf(!stagedNames.includes('assets/logo.svg'), 'staged set missing referenced asset assets/logo.svg'),
      ...stagedNames.filter((name) => /^variant-.*.html$/i.test(name)).map((name) => 'staged set contains unselected variant ' + name)
    ]);
  } finally {
    rmSync(selected.dir, { recursive: true, force: true });
  }

  const missingSelection = createPublishFixture();
  try {
    writeSelectionState(missingSelection, 'variant-99-gone.html');
    const staged = stage(missingSelection, 1, missingSelection.selectionStatePath);
    record('selection-staging-missing-artifact', [
      ...failureIf(staged.status === 0 || staged.status === null, 'expected non-zero exit, got ' + String(staged.status)),
      ...failureIf(!staged.stderr.includes('variant-99-gone.html'), 'stderr missing the selected filename: ' + staged.stderr)
    ]);
  } finally {
    rmSync(missingSelection.dir, { recursive: true, force: true });
  }

  const nullSelection = createPublishFixture();
  try {
    writeFileSync(join(nullSelection.dir, 'operator-pick.html'),
      '<!doctype html><html><body><p>operator pick</p></body></html>');
    writeSelectionState(nullSelection, null);
    const presentationPath = writeMinimalPresentation(nullSelection.dir);
    const generated = runConnectorScript('generate-gallery.ts', [
      '--variants-dir', nullSelection.dir,
      '--title', 'Fixture Gallery',
      '--round', '1',
      '--state', nullSelection.selectionStatePath,
      '--presentation', presentationPath
    ]);
    const indexHtml = readFileSync(join(nullSelection.dir, 'index.html'), 'utf8');
    const staged = stage(nullSelection, 1, nullSelection.selectionStatePath);
    const stagedNames = existsSync(nullSelection.outDir) ? readdirSync(nullSelection.outDir, { recursive: true }).map(String) : [];
    record('selection-null-state-keeps-declared-plan', [
      ...failureIf(generated.status !== 0, 'gallery CLI exited ' + String(generated.status) + ': ' + generated.stderr),
      ...failureIf(!indexHtml.includes('href="./variant-01-alpha.html"'), 'null-selection gallery does not link variant-01-alpha.html'),
      ...failureIf(!indexHtml.includes('href="./variant-02-beta.html"'), 'null-selection gallery does not link variant-02-beta.html'),
      ...failureIf(staged.status !== 0, 'staging exited ' + String(staged.status) + ': ' + staged.stderr),
      ...nullSelection.variantFiles.filter((file) => !stagedNames.includes(file)).map((file) => 'null-selection staged set missing ' + file),
      ...failureIf(stagedNames.includes('operator-pick.html'), 'null-selection staged set contains non-variant operator-pick.html')
    ]);
  } finally {
    rmSync(nullSelection.dir, { recursive: true, force: true });
  }
}

function evidence(fixture: PublishFixture, round: number, statePath?: string): { status: number | null; stdout: string; stderr: string } {
  const args = ['--variants-dir', fixture.dir, '--publish-dir', fixture.outDir, '--summary', fixture.summaryPath, '--round', String(round)];
  if (statePath !== undefined) args.push('--state', statePath);
  return runConnectorScript('check-review-evidence.ts', args);
}

function expectHaltProcess(result: { status: number | null; stderr: string }, code: string, contains: string[]): string[] {
  const failures: string[] = [];
  if (result.status === 0 || result.status === null) failures.push('expected non-zero exit, got ' + String(result.status));
  if (!result.stderr.includes('HALT: ' + code)) failures.push('stderr missing HALT: ' + code + ': ' + result.stderr);
  for (const needle of contains) {
    if (!result.stderr.includes(needle)) failures.push('stderr missing "' + needle + '": ' + result.stderr);
  }
  return failures;
}

function recordStagingAndEvidenceCases(record: RecordCase): void {
  const clean = createPublishFixture();
  try {
    writeSummary(clean, true);
    const staged = stage(clean, 1);
    const stagedNames = existsSync(clean.outDir) ? readdirSync(clean.outDir, { recursive: true }).map(String) : [];
    const checked = evidence(clean, 1);
    let checkedJson: { files?: Array<{ path: string; sha256: string }>; review?: string } | null = null;
    try {
      checkedJson = JSON.parse(checked.stdout) as { files?: Array<{ path: string; sha256: string }>; review?: string };
    } catch {
      checkedJson = null;
    }
    record('publish-staging-clean-set', [
      ...failureIf(staged.status !== 0, 'staging exited ' + String(staged.status) + ': ' + staged.stderr),
      ...failureIf(!stagedNames.includes('index.html'), 'staged set missing index.html'),
      ...clean.variantFiles.filter((file) => !stagedNames.includes(file)).map((file) => 'staged set missing ' + file),
      ...['assets/logo.svg', 'assets/style.css'].filter((file) => !stagedNames.includes(file)).map((file) => 'staged set missing ' + file),
      ...stagedNames.filter((name) => /\.(md|ya?ml|json)$/i.test(name) || String(name).startsWith('_variant-review')).map((name) => 'staged set contains excluded file ' + name)
    ]);
    record('publish-evidence-clean-set', [
      ...failureIf(checked.status !== 0, 'evidence check exited ' + String(checked.status) + ': ' + checked.stderr),
      ...failureIf(checkedJson === null, 'evidence check did not print JSON: ' + checked.stdout),
      ...failureIf(checkedJson?.review !== 'accepted', 'evidence check did not record review accepted'),
      ...failureIf(checkedJson?.files?.find((file) => file.path === 'index.html')?.sha256 !== sha256Hex(join(clean.outDir, 'index.html')), 'checked hash list missing index.html sha256')
    ]);
  } finally {
    rmSync(clean.dir, { recursive: true, force: true });
  }

  const changedAsset = createPublishFixture();
  try {
    writeSummary(changedAsset, true);
    stage(changedAsset, 1);
    writeFileSync(join(changedAsset.outDir, 'assets', 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg">changed</svg>');
    record('publish-evidence-changed-asset', expectHaltProcess(evidence(changedAsset, 1), 'REVIEW_EVIDENCE_STALE', ['assets/logo.svg']));
  } finally {
    rmSync(changedAsset.dir, { recursive: true, force: true });
  }

  const missingSummary = createPublishFixture();
  try {
    stage(missingSummary, 1);
    record('publish-evidence-missing-summary', expectHaltProcess(evidence(missingSummary, 1), 'REVIEW_EVIDENCE_MISSING', ['summary']));
  } finally {
    rmSync(missingSummary.dir, { recursive: true, force: true });
  }

  const failedReview = createPublishFixture();
  try {
    writeSummary(failedReview, false);
    stage(failedReview, 1);
    record('publish-evidence-failed-review', expectHaltProcess(evidence(failedReview, 1), 'REVIEW_EVIDENCE_STALE', ['not accepted']));
  } finally {
    rmSync(failedReview.dir, { recursive: true, force: true });
  }

  const staleHtml = createPublishFixture();
  try {
    writeSummary(staleHtml, true);
    stage(staleHtml, 1);
    writeFileSync(join(staleHtml.outDir, 'variant-01-alpha.html'), '<!doctype html><html><body>edited after review</body></html>');
    record('publish-evidence-stale-html', expectHaltProcess(evidence(staleHtml, 1), 'REVIEW_EVIDENCE_STALE', ['variant-01-alpha.html']));
  } finally {
    rmSync(staleHtml.dir, { recursive: true, force: true });
  }

  const emptyGlob = createPublishFixture();
  try {
    for (const file of emptyGlob.variantFiles) rmSync(join(emptyGlob.dir, file));
    const staged = stage(emptyGlob, 1);
    record('publish-staging-missing-planned-output', [
      ...failureIf(staged.status === 0 || staged.status === null, 'expected non-zero exit, got ' + String(staged.status)),
      ...failureIf(!staged.stderr.includes('variant-01-alpha.html'), 'stderr missing the missing planned artifact: ' + staged.stderr)
    ]);
  } finally {
    rmSync(emptyGlob.dir, { recursive: true, force: true });
  }

  const refine = createPublishFixture();
  try {
    writeFileSync(join(refine.dir, 'final.html'), '<!doctype html><html><head><link href="assets/style.css" rel="stylesheet"></head><body>final</body></html>');
    // The loop round repaints the gallery for its own set before staging;
    // staging the round-1 cards would stage a gallery linking unstaged pages.
    const statePath = writeHashedSelectionState(refine, refine.variantFiles[0]);
    const presentationPath = writeMinimalPresentation(refine.dir);
    const generated = runConnectorScript('generate-gallery.ts', [
      '--variants-dir', refine.dir, '--state', statePath,
      '--title', 'Fixture Gallery',
      '--round', '2',
      '--presentation', presentationPath
    ]);
    const staged = stage(refine, 2, statePath);
    const checked = evidence(refine, 2, statePath);
    record('publish-evidence-refine-round', [
      ...failureIf(generated.status !== 0, 'refine gallery exited ' + String(generated.status) + ': ' + generated.stderr),
      ...failureIf(staged.status !== 0, 'refine staging exited ' + String(staged.status) + ': ' + staged.stderr),
      ...failureIf(!existsSync(join(refine.outDir, 'final.html')), 'refine staged set missing final.html'),
      ...failureIf(existsSync(join(refine.outDir, 'variant-01-alpha.html')), 'refine staged set contains a round-1 variant'),
      ...failureIf(checked.status !== 0, 'refine evidence check exited ' + String(checked.status) + ': ' + checked.stderr),
      ...failureIf(!checked.stdout.includes('none (refine round)'), 'refine evidence check did not record review: none (refine round)')
    ]);
  } finally {
    rmSync(refine.dir, { recursive: true, force: true });
  }

  const refineMissing = createPublishFixture();
  try {
    const staged = stage(refineMissing, 2, writeHashedSelectionState(refineMissing, refineMissing.variantFiles[0]));
    record('publish-staging-refine-missing-final', [
      ...failureIf(staged.status === 0 || staged.status === null, 'expected non-zero exit, got ' + String(staged.status)),
      ...failureIf(!staged.stderr.includes('final.html'), 'stderr missing final.html: ' + staged.stderr)
    ]);
  } finally {
    rmSync(refineMissing.dir, { recursive: true, force: true });
  }

  const noVariant = createPublishFixture();
  try {
    mkdirSync(noVariant.outDir, { recursive: true });
    copyFileSync(join(noVariant.dir, 'index.html'), join(noVariant.outDir, 'index.html'));
    writeSummary(noVariant, true);
    record('publish-evidence-no-variant-html', expectHaltProcess(evidence(noVariant, 1), 'REVIEW_EVIDENCE_STALE', ['no variant HTML']));
  } finally {
    rmSync(noVariant.dir, { recursive: true, force: true });
  }

  const noVariantNoSummary = createPublishFixture();
  try {
    mkdirSync(noVariantNoSummary.outDir, { recursive: true });
    copyFileSync(join(noVariantNoSummary.dir, 'index.html'), join(noVariantNoSummary.outDir, 'index.html'));
    record('publish-evidence-missing-summary-empty-set', expectHaltProcess(evidence(noVariantNoSummary, 1), 'REVIEW_EVIDENCE_MISSING', ['summary']));
  } finally {
    rmSync(noVariantNoSummary.dir, { recursive: true, force: true });
  }
}

// --- Selection freshness cases (connectors/publish Step 2.6, round-1 selection record) ---

// Summary over the staged bytes as they currently exist (post-tamper): keeps
// the staged-vs-summary comparison satisfied so only the selection-hash check
// can call the staged artifact stale.
function writeSelectedSummary(fixture: PublishFixture): void {
  const sharedAssets = ['assets/logo.svg', 'assets/style.css'].map((path) => ({ path, sha256: sha256Hex(join(fixture.outDir, path)) }));
  writeFileSync(fixture.summaryPath, JSON.stringify({
    schema: 'variant-review-summary-v1',
    accepted: true,
    variants: fixture.variantFiles.map((file, index) => ({
      id: 'variant-0' + (index + 1),
      file,
      files: [{ path: file, sha256: sha256Hex(join(fixture.outDir, file)) }, ...sharedAssets],
      p1: 'pass',
      p2: 'distinct',
      repair: 'none',
      evidence: '_variant-review/variant-0' + (index + 1) + '.json'
    })),
    recheck: { repaired: null, p1: [], p2: [] }
  }));
}

function writeHashedSelectionState(fixture: PublishFixture, selectedFile: string): string {
  const statePath = join(fixture.dir, 'state.md');
  const hash = sha256Hex(join(fixture.dir, selectedFile));
  writeFileSync(statePath, [
    '---',
    'selected_artifact_path: ' + selectedFile,
    'selected_artifact_hash: ' + hash,
    'selection_log:',
    '  - words: "fixture pick"',
    '    date: "2026-10-07"',
    '    source: "operator"',
    '---',
    ''
  ].join('\n'));
  return statePath;
}

function recordSelectionFreshnessCases(record: RecordCase): void {
  const cleanSelected = createPublishFixture();
  try {
    writeSummary(cleanSelected, true);
    const statePath = writeHashedSelectionState(cleanSelected, 'variant-01-alpha.html');
    const staged = stage(cleanSelected, 1);
    const checked = evidence(cleanSelected, 1, statePath);
    record('publish-evidence-selection-clean', [
      ...failureIf(staged.status !== 0, 'staging exited ' + String(staged.status) + ': ' + staged.stderr),
      ...failureIf(checked.status !== 0, 'evidence check exited ' + String(checked.status) + ': ' + checked.stderr)
    ]);
  } finally {
    rmSync(cleanSelected.dir, { recursive: true, force: true });
  }

  const tamperedArtifact = createPublishFixture();
  try {
    const statePath = writeHashedSelectionState(tamperedArtifact, 'variant-01-alpha.html');
    stage(tamperedArtifact, 1);
    writeFileSync(join(tamperedArtifact.outDir, 'variant-01-alpha.html'), '<!doctype html><html><body>edited after selection</body></html>');
    // Re-reviewed summary hashes the tampered bytes, so only the recorded
    // selected_artifact_hash can still call the staged artifact stale.
    writeSelectedSummary(tamperedArtifact);
    record('publish-evidence-selection-tampered-artifact', expectHaltProcess(evidence(tamperedArtifact, 1, statePath), 'REVIEW_EVIDENCE_STALE', ['variant-01-alpha.html']));
  } finally {
    rmSync(tamperedArtifact.dir, { recursive: true, force: true });
  }

  const tamperedAsset = createPublishFixture();
  try {
    writeSummary(tamperedAsset, true);
    const statePath = writeHashedSelectionState(tamperedAsset, 'variant-01-alpha.html');
    stage(tamperedAsset, 1);
    writeFileSync(join(tamperedAsset.outDir, 'assets', 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg">tampered</svg>');
    record('publish-evidence-selection-tampered-asset', expectHaltProcess(evidence(tamperedAsset, 1, statePath), 'REVIEW_EVIDENCE_STALE', ['assets/logo.svg']));
  } finally {
    rmSync(tamperedAsset.dir, { recursive: true, force: true });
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
  if (failed.length > 0) process.exitCode = 1;
}

async function run(): Promise<void> {
  mkdirSync(fixtureDeliverableDir, { recursive: true });
  const results: CaseResult[] = [];
  const record: RecordCase = (name, failures) => results.push({ name, failures });
  const guard = async (name: string, body: () => void | Promise<void>): Promise<void> => {
    try {
      await body();
    } catch (error) {
      record(name, ['unexpected error: ' + (error instanceof Error ? error.message : String(error))]);
    }
  };
  await guard('partner-and-probe-cases', () => recordPartnerAndProbeCases(record));
  await guard('upload-cases', () => recordUploadCases(record));
  await guard('site-identity-cases', () => recordSiteIdentityCases(record));
  const gallery = createGalleryFixtureContext();
  await guard('publish-identity-cases', () => recordPublishIdentityCases(record, gallery));
  await guard('resolve-and-handoff-cases', () => recordResolveAndHandoffCases(record, createHandoffValidationContext()));
  await guard('gallery-cases', () => {
    const outputs = createGalleryOutputs(gallery);
    recordGalleryGeneratorCase(record, outputs);
    recordGalleryPresentationCases(record, outputs);
    recordGalleryCliCases(record);
    recordGalleryMaterializationCase(record, gallery.variantFiles);
    recordGalleryFontDeliveryCase(record, gallery.variantFiles);
  });
  await guard('staging-and-evidence-cases', () => recordStagingAndEvidenceCases(record));
  await guard('selection-freshness-cases', () => recordSelectionFreshnessCases(record));
  await guard('selection-publish-cases', () => recordSelectionPublishCases(record));
  await guard('review-state-case', () => recordReviewStateCase(record));
  await guard('halt-inventory-case', () => recordHaltInventoryCase(record));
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
