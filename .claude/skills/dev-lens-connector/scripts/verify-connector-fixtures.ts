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
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { CONNECTOR_HALT_CODES, type ConnectorHaltCode } from './libraries/connector-halt-codes';
import {
  parseReviewSession,
  readReviewSession,
  scanRounds,
  writeReviewSession,
  writeRoundArtifact,
  type ReviewSession
} from './libraries/review-state';
import { deriveVariantDisplay, generateGalleryHtml, listVariantFiles, parsePresentation } from './generate-gallery';
import { classifyProbeFailure, probeMockupHost } from './probe-mockup-host';

const skillRoot = '.claude/skills/dev-lens-connector';
const fixtureRoot = `${skillRoot}/fixtures`;

export interface GateHalt {
  code: ConnectorHaltCode;
  message: string;
}

export type GateResult = { ok: true } | { ok: false; halt: GateHalt };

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

// --- Handoff envelope gate (SKILL.md Startup) ---

const CONNECTOR_TARGETS = [
  'connectors/doctor',
  'connectors/provision',
  'connectors/publish',
  'connectors/pull',
  'connectors/resolve'
] as const;

const REQUIRED_INPUTS_BY_TARGET: Record<string, string[]> = {
  'connectors/doctor': [],
  'connectors/provision': ['project_name', 'mockup_host'],
  'connectors/publish': ['variants_dir', 'deliverable_dir'],
  'connectors/pull': ['deliverable_dir'],
  'connectors/resolve': ['deliverable_dir', 'applied_annotations_path']
};

export function validateHandoff(raw: unknown): GateResult {
  const invalid = (message: string): GateResult => ({
    ok: false,
    halt: { code: 'INVALID_HANDOFF', message }
  });
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return invalid('handoff must be a JSON object');
  const handoff = raw as Record<string, unknown>;
  if (handoff.$schema !== 'handoff-v1') return invalid('missing or wrong $schema; expected "handoff-v1"');
  if (!handoff.inputs || typeof handoff.inputs !== 'object' || Array.isArray(handoff.inputs)) {
    return invalid('missing inputs object');
  }
  const outputs = handoff.outputs;
  if (!outputs || typeof outputs !== 'object' || Array.isArray(outputs)) return invalid('missing outputs object');
  const logPath = (outputs as Record<string, unknown>).log_path;
  if (typeof logPath !== 'string' || !logPath.trim()) return invalid('missing outputs.log_path');

  const subroutines = handoff.subroutines ?? [];
  if (!Array.isArray(subroutines)) return invalid('subroutines must be an array when present');
  const inputs = handoff.inputs as Record<string, unknown>;
  for (const target of subroutines) {
    if (typeof target !== 'string' || !(CONNECTOR_TARGETS as readonly string[]).includes(target)) {
      return invalid(`unknown subroutine target: ${String(target)}`);
    }
    for (const key of REQUIRED_INPUTS_BY_TARGET[target]) {
      const value = inputs[key];
      if (typeof value !== 'string' || !value.trim()) {
        return invalid(`target ${target} requires inputs.${key}`);
      }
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
      message: `resolve batch completed with failures: [${failed.join(', ')}]; re-running with the same manifest is safe (already-resolved ids are idempotent)`
    }
  };
}

// --- Runner ---

interface CaseResult {
  name: string;
  failures: string[];
}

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

async function run(): Promise<void> {
  const results: CaseResult[] = [];
  const record = (name: string, failures: string[]): void => {
    results.push({ name, failures });
  };

  // 1. Missing partner YAML
  record('missing-partner-yaml', expectHalt(validatePartnerIdentity(null), 'MISSING_PARTNER_IDENTITY', ['/admin-activate-partner']));

  // 2. Malformed partner YAML (+ valid fixture must pass)
  record('malformed-partner-yaml', expectHalt(validatePartnerIdentity(readFixture('partner-yaml/malformed.yaml')), 'INVALID_PARTNER_IDENTITY', ['name']));
  record('valid-partner-yaml', validatePartnerIdentity(readFixture('partner-yaml/valid.yaml')).ok ? [] : ['valid partner.yaml was rejected']);

  // 3. Dead mockup host: reserved .invalid TLD guarantees NXDOMAIN; classification must be dns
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

  // 4. Unprovisioned project
  record('unprovisioned-project', expectHalt(requireProjectId({}), 'LENS_RUNNER_COMMAND_FAILED', ['LENS_PROJECT_ID_PROD', 'ensure-project']));

  // 5. Upload availability: the halt fires only when the config declares no upload command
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

  // Publish identity round-trip: generated gallery passes, missing/mismatched content halts
  const variantFiles = listVariantFiles(join(fixtureRoot, 'gallery/variants'));
  const galleryFirst = generateGalleryHtml(variantFiles, 'Fixture Gallery', 1);
  const expectedPublishIdentity: ExpectedPublishIdentity = {
    url: 'https://mockups.fixture.example/fixture-client/',
    title: 'Fixture Gallery',
    linkMarker: `href="./${variantFiles[0]}"`
  };
  record('publish-identity-round-trip-valid', publishIdentityGate({
    status: 200,
    body: galleryFirst,
    missClass: null
  }, expectedPublishIdentity).ok ? [] : ['generated gallery was rejected by the identity gate']);
  record('publish-identity-round-trip-missing-content', expectHalt(publishIdentityGate({
    status: 404,
    body: null,
    missClass: null
  }, expectedPublishIdentity), 'MOCKUP_CONTENT_NOT_SERVED', ['404', 'Fixture Gallery', expectedPublishIdentity.linkMarker]));
  record('publish-identity-round-trip-mismatch', expectHalt(publishIdentityGate({
    status: 200,
    body: generateGalleryHtml(variantFiles, 'Unexpected Gallery', 1),
    missClass: 'no-object'
  }, expectedPublishIdentity), 'MOCKUP_CONTENT_NOT_SERVED', ['200', 'no-object', 'Fixture Gallery']));

  // 6. Missing manifest
  record('missing-manifest', expectHalt(enumerateResolvableIds(null), 'MISSING_APPLIED_ANNOTATIONS', ['refine']));

  // 7. Unconfirmed resolve (+ enumeration excludes non-applied dispositions)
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

  // 8. Partial resolve failure: continue-then-HALT naming failed ids
  const outcomesFixture = JSON.parse(readFixture('resolve/partial-failure-outcomes.json')) as { outcomes: ResolveOutcome[] };
  record('partial-resolve-failure', [
    ...(outcomesFixture.outcomes.filter((entry) => entry.outcome === 'resolved').length === 2
      ? []
      : ['fixture must show the batch continued past the failure']),
    ...expectHalt(partialFailureGate(outcomesFixture.outcomes), 'LENS_RUNNER_COMMAND_FAILED', ['ann_applied_2', 'idempotent'])
  ]);

  // Handoff envelope contract
  record('handoff-valid-client-review', validateHandoff(JSON.parse(readFixture('handoffs/client-review.json'))).ok ? [] : ['valid client-review handoff was rejected']);
  record('handoff-missing-schema', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-schema.json'))), 'INVALID_HANDOFF', ['$schema']));
  record('handoff-missing-log-path', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-log-path.json'))), 'INVALID_HANDOFF', ['log_path']));
  record('handoff-missing-inputs', expectHalt(validateHandoff(JSON.parse(readFixture('handoffs/invalid-missing-inputs.json'))), 'INVALID_HANDOFF', ['project_name']));

  // Gallery generator: deterministic, links every variant, zero artifact injection signatures, zero CSP meta
  const gallerySecond = generateGalleryHtml(variantFiles, 'Fixture Gallery', 1);
  const presentation = parsePresentation(JSON.parse(readFixture('gallery/presentation.json')), variantFiles);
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
  }, variantFiles);
  const presentationGallery = generateGalleryHtml(variantFiles, 'Fixture Gallery', 7, presentation);
  const presentationGalleryShuffled = generateGalleryHtml(variantFiles, 'Fixture Gallery', 7, presentationShuffled);
  const staticGallery = generateGalleryHtml(variantFiles, 'Fixture Gallery', 2, { preview: 'static' });
  const hostileFilenameGallery = generateGalleryHtml([...variantFiles, 'variant-03-bad"><script data-x.html'], 'Fixture Gallery', 1);
  const singleVariantFiles = listVariantFiles(join(fixtureRoot, 'gallery/single-variant'));
  const singleGallery = generateGalleryHtml(singleVariantFiles, 'Single Fixture Gallery', 1);
  record('gallery-generator', [
    ...(galleryFirst === gallerySecond ? [] : ['gallery output is not deterministic across runs']),
    ...(presentationGallery === presentationGalleryShuffled ? [] : ['presentation gallery output depends on JSON key order']),
    ...(variantFiles.length === 2 ? [] : [`expected 2 fixture variants, found ${variantFiles.length}`]),
    ...variantFiles.filter((file) => !galleryFirst.includes(`href="./${file}"`)).map((file) => `gallery does not link ${file}`),
    ...expectPrefixSafeGalleryReferences('multi-variant gallery', galleryFirst),
    ...(galleryFirst.includes('Fixture Gallery') ? [] : ['gallery title bytes missing from output']),
    ...expectNoArtifactSignature(galleryFirst),
    ...expectNoArtifactSignature(hostileFilenameGallery),
    ...expectPrefixSafeGalleryReferences('hostile-filename gallery', hostileFilenameGallery),
    ...(hostileFilenameGallery.includes('href="./variant-03-bad&quot;&gt;&lt;script data-x.html"')
      ? []
      : ['hostile filename href attribute was not escaped']),
    ...expectStructuralHooks(galleryFirst),
    ...(galleryFirst.match(/data-variant-card/g)?.length === variantFiles.length ? [] : ['gallery must render one card anchor per variant']),
    ...(presentationGallery.includes('Fixture Brand') ? [] : ['presentation gallery missing brand name']),
    ...(presentationGallery.includes('Classic Direction') && presentationGallery.includes('Luxury Direction') ? [] : ['presentation gallery missing display name overrides']),
    ...(presentationGallery.includes('Design Review &middot; Round 7') ? [] : ['presentation gallery missing round pill copy']),
    ...(generateGalleryHtml(variantFiles, 'Fixture Gallery', 4, { logo_path: 'assets/fixture-logo.svg', brand_name: 'Fixture Brand' }).includes('<img class="brand-logo"')
      ? []
      : ['presentation gallery missing logo markup when logo_path is present']),
    ...(staticGallery.includes('<iframe') ? ['static preview gallery contains iframe markup'] : []),
    ...(staticGallery.includes('data-preview-pane') ? [] : ['static preview gallery missing preview pane']),
    ...(singleVariantFiles.length === 1 ? [] : [`expected 1 single variant fixture, found ${singleVariantFiles.length}`]),
    ...expectPrefixSafeGalleryReferences('single-variant gallery', singleGallery),
    ...(singleGallery.includes('href="./variant-01-solo.html"') ? [] : ['single-variant gallery does not link its variant'])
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
    ...expectError(() => parsePresentation({ unknown: true }, variantFiles), ['gallery_presentation.unknown']),
    ...expectError(() => parsePresentation({ display_names: { 'missing.html': 'Missing' } }, variantFiles), ['display_names.missing.html']),
    ...expectError(() => parsePresentation({ brand_tokens: { accent: 'red}</style><script>' } }, variantFiles), ['brand_tokens.accent']),
    ...expectError(() => parsePresentation({ brand_tokens: { font_family: 'Fixture Sans; color:red' } }, variantFiles), ['font_family']),
    ...expectError(() => parsePresentation({ logo_path: '' }, variantFiles), ['logo_path']),
    ...expectError(() => parsePresentation({ logo_path: 'https://example.com/logo.svg' }, variantFiles), ['logo_path']),
    ...expectError(() => parsePresentation({ logo_path: '/logo.svg' }, variantFiles), ['logo_path']),
    ...expectError(() => parsePresentation({ logo_path: '../logo.svg' }, variantFiles), ['logo_path'])
  ]);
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

  // Review-state helpers: atomic round-trip + incomplete-round reporting (never repaired)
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
      ...(JSON.stringify(roundTrip) === JSON.stringify(session) ? [] : ['session round-trip mismatch']),
      ...(leftoverTemp.length === 0 ? [] : [`atomic write left temp files: ${leftoverTemp.join(', ')}`]),
      ...(rounds.length === 2 ? [] : [`expected 2 scanned rounds, got ${rounds.length}`]),
      ...(rounds[0]?.status === 'complete' ? [] : ['round-001 with publish.json must be complete']),
      ...(rounds[1]?.status === 'incomplete' ? [] : ['round-002 without publish.json must be reported incomplete']),
      ...(existsSync(join(tempDir, '_lens-review', 'round-002', 'annotations.json')) ? [] : ['incomplete round artifact was removed — rounds must be reported, never repaired']),
      ...(malformedRejected ? [] : ['malformed session.json was not rejected'])
    ]);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }

  // Halt-code inventory parity with SKILL.md
  const skillMd = readFileSync(join(skillRoot, 'SKILL.md'), 'utf8');
  record('halt-code-inventory', CONNECTOR_HALT_CODES.filter((code) => !skillMd.includes(code)).map((code) => `SKILL.md is missing halt code ${code}`));

  const failed = results.filter((result) => result.failures.length > 0);
  for (const result of results) {
    console.log(`${result.failures.length === 0 ? 'PASS' : 'FAIL'} ${result.name}`);
    for (const failure of result.failures) console.log(`  - ${failure}`);
  }
  console.log(`${results.length - failed.length}/${results.length} connector fixture cases passed`);
  if (failed.length > 0) process.exit(1);
}

if (import.meta.main) {
  await run();
}
