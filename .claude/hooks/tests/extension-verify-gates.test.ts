
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { readExtensionRegistry, validateExtensionManifest, type ExtensionDefinition, type ExtensionPhase } from '../infrastructure/extension-registry';
import { composeEffectivePhases, parseAllSelectablePhases, type ParsedPhase } from '../infrastructure/phase-actor';
import { getSkillByName } from '../infrastructure/skill-registry';
import { resetWorkspaceCache } from '../infrastructure/paths';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths';
import { afterAll, expect, spyOn, test } from 'bun:test';

interface BlueprintPhase {
  name: string;
  skill: string;
  inputs?: Record<string, unknown>;
  route?: string;
}

interface BlueprintExtensionPoint {
  after_phase: unknown;
  extension_ids: unknown;
  index: number;
}

interface BlueprintInfo {
  qualifiedName: string;
  filePath: string;
  phases: BlueprintPhase[];
  extensionPoints: BlueprintExtensionPoint[];
}

type ExtensionVerifyCheck = 'attach-point' | 'extension-schema' | 'merge-conflict' | 'subroutine';

interface ExtensionVerifyFinding {
  check: ExtensionVerifyCheck;
  file: string;
  field: string;
  extension_id: string;
  reason: string;
  blueprint?: string;
  phase?: string;
  skill?: string;
  subroutine?: string;
  resolved_path?: string;
}

interface FixtureTree {
  [relativePath: string]: string;
}

const cleanupPaths: string[] = [];

function normalizePath(root: string, filePath: string): string {
  return path.relative(root, filePath).replace(/\\/g, '/');
}

function copyDir(src: string, dst: string): void {
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(dstPath, { recursive: true });
      copyDir(srcPath, dstPath);
    } else {
      fs.mkdirSync(path.dirname(dstPath), { recursive: true });
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function setupFixture(name: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `extension-verify-gates-${name}-`));
  cleanupPaths.push(root);
  const fixtureRoot = path.join(process.cwd(), '.claude', 'hooks', 'tests', 'fixtures', 'extension-verify-gates', name);
  copyDir(fixtureRoot, root);
  const schemaSource = path.join(process.cwd(), '.claude', 'schemas', 'extension.schema.yaml');
  const schemaTarget = path.join(root, '.claude', 'schemas', 'extension.schema.yaml');
  fs.mkdirSync(path.dirname(schemaTarget), { recursive: true });
  fs.copyFileSync(schemaSource, schemaTarget);
  return root;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readBlueprint(filePath: string, root: string): BlueprintInfo | null {
  const content = fs.readFileSync(filePath, 'utf8');
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    return null;
  }

  const phases = Array.isArray(frontmatter.phases)
    ? frontmatter.phases
        .filter((entry): entry is Record<string, unknown> => isRecord(entry))
        .filter((entry) => typeof entry.name === 'string' && typeof entry.skill === 'string')
        .map((entry) => ({
          name: String(entry.name),
          skill: String(entry.skill),
          inputs: isRecord(entry.inputs) ? entry.inputs : undefined,
          route: typeof entry.route === 'string' ? entry.route : undefined
        }))
    : [];
  const extensionPoints = Array.isArray(frontmatter.extension_points)
    ? frontmatter.extension_points
        .map((entry, index) => ({ entry, index }))
        .filter((entry): entry is { entry: Record<string, unknown>; index: number } => isRecord(entry.entry))
        .map(({ entry, index }) => ({
          after_phase: entry.after_phase,
          extension_ids: entry.extension_ids,
          index
        }))
    : [];
  const workspace = normalizePath(root, filePath).split('/')[2] ?? '<workspace>';
  const blueprintName = path.basename(filePath, '.md');

  return {
    qualifiedName: `${workspace}/${blueprintName}`,
    filePath,
    phases,
    extensionPoints
  };
}

function listBlueprints(root: string): BlueprintInfo[] {
  const workspacesRoot = path.join(root, '.claude', 'workspaces');
  if (!fs.existsSync(workspacesRoot)) return [];

  return fs.readdirSync(workspacesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((workspace) => {
      const blueprintsRoot = path.join(workspacesRoot, workspace.name, 'blueprints');
      if (!fs.existsSync(blueprintsRoot)) return [];
      return fs.readdirSync(blueprintsRoot, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.md') && !entry.name.startsWith('_'))
        .map((entry) => readBlueprint(path.join(blueprintsRoot, entry.name), root))
        .filter((entry): entry is BlueprintInfo => entry !== null);
    })
    .sort((left, right) => left.qualifiedName.localeCompare(right.qualifiedName));
}

function attachPointFindings(root: string, blueprints: BlueprintInfo[], extensionIds: Set<string>): ExtensionVerifyFinding[] {
  const findings: ExtensionVerifyFinding[] = [];
  const idPattern = /^[a-z][a-z0-9-]*$/;

  for (const blueprint of blueprints) {
    const phaseNames = new Set(blueprint.phases.map((phase) => phase.name));
    const afterPhases = new Set<string>();
    for (const point of blueprint.extensionPoints) {
      const field = `extension_points[${point.index}]`;
      const afterPhase = typeof point.after_phase === 'string' ? point.after_phase : '';
      if (!phaseNames.has(afterPhase)) {
        findings.push({
          check: 'attach-point',
          file: normalizePath(root, blueprint.filePath),
          field: `${field}.after_phase`,
          extension_id: '<n/a>',
          reason: `after_phase "${afterPhase}" does not exist in blueprint phases`,
          blueprint: blueprint.qualifiedName
        });
      }
      if (afterPhases.has(afterPhase)) {
        findings.push({
          check: 'attach-point',
          file: normalizePath(root, blueprint.filePath),
          field: `${field}.after_phase`,
          extension_id: '<n/a>',
          reason: `duplicate after_phase "${afterPhase}"`,
          blueprint: blueprint.qualifiedName
        });
      }
      afterPhases.add(afterPhase);

      if (!Array.isArray(point.extension_ids) || point.extension_ids.length === 0) {
        findings.push({
          check: 'attach-point',
          file: normalizePath(root, blueprint.filePath),
          field: `${field}.extension_ids`,
          extension_id: '<n/a>',
          reason: 'extension_ids must contain at least one extension id',
          blueprint: blueprint.qualifiedName
        });
        continue;
      }

      for (let index = 0; index < point.extension_ids.length; index++) {
        const extensionId = String(point.extension_ids[index]);
        if (!idPattern.test(extensionId)) {
          findings.push({
            check: 'attach-point',
            file: normalizePath(root, blueprint.filePath),
            field: `${field}.extension_ids[${index}]`,
            extension_id: extensionId,
            reason: `extension id must match pattern ${idPattern.source}`,
            blueprint: blueprint.qualifiedName
          });
          continue;
        }
        if (!extensionIds.has(extensionId)) {
          findings.push({
            check: 'attach-point',
            file: normalizePath(root, blueprint.filePath),
            field: `${field}.extension_ids[${index}]`,
            extension_id: extensionId,
            reason: 'extension id is not registered',
            blueprint: blueprint.qualifiedName
          });
        }
      }
    }
  }

  return findings;
}

function phaseSubroutineFindings(root: string, extension: ExtensionDefinition): ExtensionVerifyFinding[] {
  const findings: ExtensionVerifyFinding[] = [];
  for (let phaseIndex = 0; phaseIndex < extension.manifest.phases.length; phaseIndex++) {
    const phase = extension.manifest.phases[phaseIndex];
    if (phase.route !== undefined) {
      const routes = getSkillByName(phase.skill)?.routes;
      if (routes !== null && routes !== undefined && !Object.prototype.hasOwnProperty.call(routes, phase.route)) {
        findings.push({
          check: 'subroutine',
          file: extension.manifestPath,
          field: `phases[${phaseIndex}].route`,
          extension_id: extension.id,
          reason: 'extension phase route is absent from the skill routes map',
          phase: phase.name,
          skill: phase.skill,
          subroutine: phase.route
        });
      }
    }
  }
  return findings;
}

function contributionTargetFindings(root: string, extension: ExtensionDefinition, blueprints: BlueprintInfo[]): ExtensionVerifyFinding[] {
  const findings: ExtensionVerifyFinding[] = [];
  const attachingBlueprints = blueprints.filter((blueprint) => (
    blueprint.extensionPoints.some((point) => Array.isArray(point.extension_ids) && point.extension_ids.includes(extension.id))
  ));

  for (let contributionIndex = 0; contributionIndex < extension.manifest.contributions.length; contributionIndex++) {
    const contribution = extension.manifest.contributions[contributionIndex];
    const heldByAttachingBlueprint = attachingBlueprints.some((blueprint) => (
      blueprint.phases.some((phase) => phase.name === contribution.target_phase)
    ));
    if (!heldByAttachingBlueprint) {
      findings.push({
        check: 'subroutine',
        file: extension.manifestPath,
        field: `contributions[${contributionIndex}].target_phase`,
        extension_id: extension.id,
        reason: `target_phase "${contribution.target_phase}" does not exist in attaching blueprint`,
        phase: contribution.target_phase
      });
    }
  }

  return findings;
}

function mergeConflictFindings(root: string, blueprints: BlueprintInfo[], extensions: ExtensionDefinition[]): ExtensionVerifyFinding[] {
  const findings: ExtensionVerifyFinding[] = [];
  const extensionsById = new Map(extensions.map((extension) => [extension.id, extension]));

  for (const blueprint of blueprints) {
    const orderedExtensions: ExtensionDefinition[] = [];
    const seenIds = new Set<string>();
    for (const point of blueprint.extensionPoints) {
      if (!Array.isArray(point.extension_ids)) continue;
      for (const rawId of point.extension_ids) {
        const extension = extensionsById.get(String(rawId));
        if (!extension || seenIds.has(extension.id)) continue;
        seenIds.add(extension.id);
        orderedExtensions.push(extension);
      }
    }
    if (orderedExtensions.length === 0) continue;

    for (const phase of blueprint.phases) {
      const inputOwners = new Map<string, { owner: string; value: unknown }>();
      for (const [key, value] of Object.entries(phase.inputs ?? {})) {
        inputOwners.set(key, { owner: `phase "${phase.name}"`, value });
      }
      for (const extension of orderedExtensions) {
        for (let contributionIndex = 0; contributionIndex < extension.manifest.contributions.length; contributionIndex++) {
          const contribution = extension.manifest.contributions[contributionIndex];
          if (contribution.target_phase !== phase.name) continue;

          for (const [key, value] of Object.entries(contribution.inputs ?? {})) {
            const prior = inputOwners.get(key);
            if (prior === undefined) {
              inputOwners.set(key, { owner: `extension "${extension.id}"`, value });
              continue;
            }
            if (Bun.deepEquals(prior.value, value, true)) continue;
            findings.push({
              check: 'merge-conflict',
              file: extension.manifestPath,
              field: `contributions[${contributionIndex}].inputs.${key}`,
              extension_id: extension.id,
              reason: `contributed inputs key "${key}" collides with a differing value owned by ${prior.owner}`,
              blueprint: blueprint.qualifiedName,
              phase: phase.name
            });
          }
        }
      }
    }
  }

  return findings;
}

function collectExtensionVerifyFindings(root: string): ExtensionVerifyFinding[] {
  const registry = readExtensionRegistry(root);
  const blueprints = listBlueprints(root);
  const extensionIds = new Set(registry.extensions.map((extension) => extension.id));
  return [
    ...registry.findings.map((finding) => ({
      check: 'extension-schema' as const,
      file: finding.file,
      field: finding.field,
      extension_id: finding.extension_id,
      reason: finding.reason
    })),
    ...attachPointFindings(root, blueprints, extensionIds),
    ...registry.extensions.flatMap((extension) => phaseSubroutineFindings(root, extension)),
    ...registry.extensions.flatMap((extension) => contributionTargetFindings(root, extension, blueprints)),
    ...mergeConflictFindings(root, blueprints, registry.extensions)
  ].sort((left, right) => (
    left.check.localeCompare(right.check)
    || left.file.localeCompare(right.file)
    || left.field.localeCompare(right.field)
    || left.extension_id.localeCompare(right.extension_id)
    || left.reason.localeCompare(right.reason)
  ));
}

function hasCheck(findings: ExtensionVerifyFinding[], check: ExtensionVerifyCheck): boolean {
  return findings.some((finding) => finding.check === check);
}

function fixtureFindings(name: string): ExtensionVerifyFinding[] {
  return collectExtensionVerifyFindings(setupFixture(name));
}

function renderFinding(finding: ExtensionVerifyFinding): string {
  return [
    finding.file,
    finding.field,
    `[${finding.check}]`,
    `extension_id=${finding.extension_id}`,
    finding.blueprint ? `blueprint=${finding.blueprint}` : '',
    finding.phase ? `phase=${finding.phase}` : '',
    finding.skill ? `skill=${finding.skill}` : '',
    finding.subroutine ? `subroutine=${finding.subroutine}` : '',
    finding.resolved_path ? `resolved_path=${finding.resolved_path}` : '',
    finding.reason
  ].filter((part) => part !== '').join(' ');
}

console.log('\nExtension Verify Gates Tests');
console.log('='.repeat(50));

test('pass fixture produces no findings', () => {
  const findings = fixtureFindings('pass');
  expect(findings.length === 0, `expected no findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
});

test('attach-point fixture proves bad id, missing registry, unknown phase, duplicate phase, and empty list', () => {
  const findings = fixtureFindings('fail-attach');
  expect(hasCheck(findings, 'attach-point'), `expected attach-point findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.some((finding) => finding.field.endsWith('.after_phase') && finding.reason.includes('does not exist')), 'expected unknown after_phase finding').toBe(true);
  expect(findings.some((finding) => finding.reason.includes('duplicate after_phase')), 'expected duplicate after_phase finding').toBe(true);
  expect(findings.some((finding) => finding.field.endsWith('.extension_ids') && finding.reason.includes('at least one')), 'expected empty extension_ids finding').toBe(true);
  expect(findings.some((finding) => finding.reason.includes('must match pattern')), 'expected bad id-pattern finding').toBe(true);
  expect(findings.some((finding) => finding.reason.includes('not registered')), 'expected missing registry finding').toBe(true);
});

test('schema fixture proves manifest validation is blocking', () => {
  const findings = fixtureFindings('fail-schema');
  expect(hasCheck(findings, 'extension-schema'), `expected schema findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.some((finding) => finding.field === 'version'), 'expected version schema finding').toBe(true);
});

test('missing doc fixture reports structured schema finding without phase-contract read', () => {
  const findings = fixtureFindings('fail-missing-doc');
  expect(hasCheck(findings, 'extension-schema'), `expected schema findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.some((finding) => (
    finding.extension_id === 'quality-audit'
    && finding.file.endsWith('.claude/extensions/quality-audit/extension.md')
    && finding.field === 'extension.md'
    && finding.reason.includes('extension.md doc is required')
  )), 'expected structured missing extension.md finding').toBe(true);
});

test('schema fixture rejects subroutines keys on phases and contributions', () => {
  const findings = fixtureFindings('fail-subroutines-key');
  const schemaFindings = findings.filter((finding) => finding.check === 'extension-schema');
  expect(schemaFindings.length === 2, `expected exactly two extension-schema findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(schemaFindings.some((finding) => (
    finding.field === 'phases[0].subroutines'
    && finding.reason.includes('key "subroutines" is not allowed')
    && finding.reason.includes('phase "quality-prep"')
  )), 'expected rejected phase subroutines key finding').toBe(true);
  expect(schemaFindings.some((finding) => (
    finding.field === 'contributions[0].subroutines'
    && finding.reason.includes('key "subroutines" is not allowed')
    && finding.reason.includes('contribution target_phase "build"')
  )), 'expected rejected contribution subroutines key finding').toBe(true);
});

test('subroutine fixture proves phase-level routes resolve', () => {
  const findings = fixtureFindings('fail-subroutine');
  expect(hasCheck(findings, 'subroutine'), `expected subroutine findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.some((finding) => finding.field.includes('phases[0].route')), 'expected phase-level unknown route finding').toBe(true);
});

test('merge-conflict fixture proves phase-vs-extension inputs collision is blocking', () => {
  const findings = fixtureFindings('fail-merge-input-phase');
  expect(hasCheck(findings, 'merge-conflict'), `expected merge-conflict findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.length === 1, `expected exactly one finding, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings[0].field === 'contributions[0].inputs.evidence_path', 'expected colliding inputs key field').toBe(true);
  expect(findings[0].extension_id === 'quality-audit', 'expected contributing extension attribution').toBe(true);
  expect(findings[0].reason.includes('phase "build"'), 'expected prior phase owner in reason').toBe(true);
});

test('merge-conflict fixture proves extension-vs-extension inputs collision across attach points is blocking', () => {
  const findings = fixtureFindings('fail-merge-input-ext');
  expect(hasCheck(findings, 'merge-conflict'), `expected merge-conflict findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.length === 1, `expected exactly one finding, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings[0].field === 'contributions[0].inputs.report_path', 'expected colliding inputs key field').toBe(true);
  expect(findings[0].extension_id === 'quality-extra', 'expected later-union contributor attribution').toBe(true);
  expect(findings[0].reason.includes('extension "quality-audit"'), 'expected earlier-union prior owner in reason').toBe(true);
});

test('merge-conflict fixture proves self-conflict inputs collision is blocking', () => {
  const findings = fixtureFindings('fail-merge-input-self');
  expect(hasCheck(findings, 'merge-conflict'), `expected merge-conflict findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.length === 1, `expected exactly one finding, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings[0].field === 'contributions[1].inputs.report_path', 'expected second contribution inputs key field').toBe(true);
  expect(findings[0].extension_id === 'quality-audit', 'expected self-conflicting extension attribution').toBe(true);
  expect(findings[0].reason.includes('extension "quality-audit"'), 'expected same extension as prior owner in reason').toBe(true);
});

test('identical-value inputs collision dedupes cleanly with zero findings', () => {
  const findings = fixtureFindings('pass-input-dedupe');
  expect(findings.length === 0, `expected no findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
});

test('contribution target passes when one attaching blueprint holds it and fails when none does', () => {
  const mixed = fixtureFindings('pass-mixed-attach');
  expect(mixed.length === 0, `a target phase present in one of two attaching blueprints should produce no findings, got ${JSON.stringify(mixed, null, 2)}`).toBe(true);
  const absent = fixtureFindings('fail-target-absent');
  expect(absent.some((finding) => (
    finding.check === 'subroutine'
    && finding.field === 'contributions[0].target_phase'
    && finding.reason.includes('does not exist in attaching blueprint')
  )), `a target phase absent from every attaching blueprint must still be flagged, got ${JSON.stringify(absent, null, 2)}`).toBe(true);
});

test('production extension registry and blueprint attach points verify cleanly', () => {
  const findings = collectExtensionVerifyFindings(process.cwd());
  expect(findings.length === 0, `production extension verify findings:${findings.map((finding) => `\n  - ${renderFinding(finding)}`).join('')}`).toBe(true);
});

test('production redirect-continuity dispatches redirect-rebuild to the rebuild route with project_path only', () => {
  // #676: the extension phase every attaching blueprint inserts resolves to
  // dev-build-astro route rebuild carrying project_path as its only input.
  const extension = readExtensionRegistry(process.cwd()).extensions.find((candidate) => candidate.id === 'redirect-continuity');
  expect(extension, 'expected redirect-continuity in the registry').toBeDefined();
  const phase = extension!.manifest.phases.find((candidate) => candidate.name === 'redirect-rebuild');
  expect(phase, 'expected redirect-rebuild in the manifest').toBeDefined();
  expect(phase!.skill).toBe('dev-build-astro');
  expect(phase!.route).toBe('rebuild');
  expect(Object.keys(phase!.inputs ?? {})).toEqual(['project_path']);
});

const PAGE_ASSEMBLY_FINALIZE_ROUTE = 'page-assembly-finalize';

interface RedirectOrderViolation {
  blueprint: string;
  finalizePhase: string;
  redirectPhase: string;
}

interface RedirectOrderCheck {
  status: 'checked' | 'unresolved';
  firstRedirectIndex: number | null;
  violations: RedirectOrderViolation[];
}

function redirectContinuityPhaseNames(root: string): Set<string> {
  const extension = readExtensionRegistry(root).extensions.find((candidate) => candidate.id === 'redirect-continuity');
  expect(extension, 'expected redirect-continuity in the registry').toBeDefined();
  return new Set(extension!.manifest.phases.map((phase) => phase.name));
}

function redirectOrderViolations(qualifiedName: string, baselinePhases: BlueprintPhase[], redirectPhaseNames: Set<string>): RedirectOrderCheck {
  const baselineNames = new Set(baselinePhases.map((phase) => phase.name));
  const resolution = parseAllSelectablePhases(qualifiedName);
  if (resolution.status !== 'resolved') {
    return { status: 'unresolved', firstRedirectIndex: null, violations: [] };
  }
  const firstRedirectIndex = resolution.phases.findIndex((phase) => redirectPhaseNames.has(phase.name));
  const violations = resolution.phases.flatMap((phase, index) => (
    baselineNames.has(phase.name)
    && phase.route === PAGE_ASSEMBLY_FINALIZE_ROUTE
    && (firstRedirectIndex === -1 || firstRedirectIndex <= index)
      ? [{ blueprint: qualifiedName, finalizePhase: phase.name, redirectPhase: firstRedirectIndex === -1 ? '<none composed>' : resolution.phases[firstRedirectIndex].name }]
      : []
  ));
  return { status: 'checked', firstRedirectIndex: firstRedirectIndex === -1 ? null : firstRedirectIndex, violations };
}

function redirectOfferingBlueprints(root: string): BlueprintInfo[] {
  return listBlueprints(root).filter((blueprint) => (
    blueprint.extensionPoints.some((point) => Array.isArray(point.extension_ids) && point.extension_ids.includes('redirect-continuity'))
  ));
}

function writeEarlyAnchoredFixture(root: string): void {
  const workspaceDir = path.join(root, '.claude', 'workspaces', 'early');
  fs.mkdirSync(path.join(workspaceDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(path.join(workspaceDir, 'manifest.yaml'), [
    'name: early',
    'scope: named',
    'default_artifact_root: early/',
    'default_planning_root: .spec/workspaces/early/',
    ''
  ].join('\n'));
  fs.writeFileSync(path.join(workspaceDir, 'blueprints', 'early-anchored.md'), [
    '---',
    'name: early-anchored',
    'version: "1.0.0"',
    'type: blueprint',
    'workspace_package: early',
    'workspace_scope: named',
    'artifact_root: early/',
    'planning_root: .spec/workspaces/early/',
    'phases:',
    '  - name: development-page-assembly',
    '    skill: dev-assemble-batch',
    '    checkpoint: false',
    '    route: page-assembly',
    '  - name: development-page-assembly-finalize',
    '    skill: dev-build-astro',
    '    checkpoint: false',
    '    route: page-assembly-finalize',
    'extension_points:',
    '  - after_phase: development-page-assembly',
    '    extension_ids:',
    '      - redirect-continuity',
    '---',
    '',
    '# Early Anchored',
    ''
  ].join('\n'));
  const extensionDir = path.join(root, '.claude', 'extensions', 'redirect-continuity');
  fs.mkdirSync(extensionDir, { recursive: true });
  for (const file of ['extension.yaml', 'extension.md']) {
    fs.copyFileSync(path.join(process.cwd(), '.claude', 'extensions', 'redirect-continuity', file), path.join(extensionDir, file));
  }
  const schemaDir = path.join(root, '.claude', 'schemas');
  fs.mkdirSync(schemaDir, { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), '.claude', 'schemas', 'extension.schema.yaml'), path.join(schemaDir, 'extension.schema.yaml'));
}

test('redirect-continuity phases compose after every page-assembly-finalize baseline phase', () => {
  const offering = redirectOfferingBlueprints(process.cwd());
  const names = offering.map((blueprint) => blueprint.qualifiedName).sort();
  expect(names, 'redirect-continuity must be offered by the four website blueprints').toEqual([
    'website/ecommerce-website',
    'website/local-business-website',
    'website/national-brand-website',
    'website/technical-seo-fix'
  ]);

  const redirectPhaseNames = redirectContinuityPhaseNames(process.cwd());
  const failures: string[] = [];
  for (const blueprint of offering) {
    const check = redirectOrderViolations(blueprint.qualifiedName, blueprint.phases, redirectPhaseNames);
    if (check.status !== 'checked') {
      failures.push(`${blueprint.qualifiedName}: effective phases did not resolve`);
      continue;
    }
    for (const violation of check.violations) {
      failures.push(`${violation.blueprint}: baseline phase "${violation.finalizePhase}" (route ${PAGE_ASSEMBLY_FINALIZE_ROUTE}) composes at or after redirect-continuity phase "${violation.redirectPhase}"`);
    }
  }
  expect(failures, `redirect-continuity must compose after ${PAGE_ASSEMBLY_FINALIZE_ROUTE}:\n${failures.join('\n')}`).toEqual([]);

  const seoFix = offering.find((blueprint) => blueprint.qualifiedName === 'website/technical-seo-fix')!;
  const seoFixCheck = redirectOrderViolations(seoFix.qualifiedName, seoFix.phases, redirectPhaseNames);
  expect(seoFixCheck.status, 'technical-seo-fix must compose').toBe('checked');
  const seoFixPoints = seoFix.extensionPoints.filter((point) => Array.isArray(point.extension_ids) && point.extension_ids.includes('redirect-continuity'));
  expect(seoFixPoints.length === 1 && seoFixPoints[0].after_phase === 'apply-approved-fixes', `technical-seo-fix must declare after_phase: apply-approved-fixes for redirect-continuity, got ${JSON.stringify(seoFixPoints)}`).toBe(true);
  const seoFixPhases = (parseAllSelectablePhases(seoFix.qualifiedName) as { status: 'resolved'; phases: ParsedPhase[] }).phases;
  expect(seoFixPhases.some((phase) => phase.route === PAGE_ASSEMBLY_FINALIZE_ROUTE), 'technical-seo-fix must carry no page-assembly-finalize phase').toBe(false);
});

test('the redirect order check fails a fixture anchored before page-assembly-finalize', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'extension-verify-gates-early-anchor-'));
  cleanupPaths.push(root);
  writeEarlyAnchoredFixture(root);
  resetRepoRootCache();
  setRepoRootOverride(root);
  resetWorkspaceCache();
  try {
    const content = fs.readFileSync(path.join(root, '.claude', 'workspaces', 'early', 'blueprints', 'early-anchored.md'), 'utf8');
    const frontmatter = extractFrontmatter(content);
    expect(frontmatter && !isFrontmatterError(frontmatter), 'fixture blueprint must parse').toBe(true);
    const baselinePhases = ((frontmatter as Record<string, unknown>).phases as Record<string, unknown>[])
      .map((entry) => ({ name: String(entry.name), skill: String(entry.skill), route: typeof entry.route === 'string' ? entry.route : undefined }));
    const check = redirectOrderViolations('early/early-anchored', baselinePhases, redirectContinuityPhaseNames(root));
    expect(check.status, 'fixture composition must resolve').toBe('checked');
    expect(check.violations.length, `expected the early-anchored fixture to violate, got ${JSON.stringify(check)}`).toBeGreaterThan(0);
    expect(check.violations[0].finalizePhase).toBe('development-page-assembly-finalize');
  } finally {
    resetRepoRootCache();
    resetWorkspaceCache();
  }
});

function validManifestYaml(id: string): string {
  return [
    `id: ${id}`,
    `version: "1.0.0"`,
    `description: Test extension ${id}.`,
    `activation_mode: insert-or-skip`,
    `nesting: forbidden`,
    `phases:`,
    `  - name: prep`,
    `    skill: test-verify`,
    `    checkpoint: false`,
    `contributions: []`,
    ``
  ].join('\n');
}

test('extension schema loads once per registry read', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'extension-schema-reuse-spy-'));
  cleanupPaths.push(root);
  const schemaSource = path.join(process.cwd(), '.claude', 'schemas', 'extension.schema.yaml');
  const schemaTarget = path.join(root, '.claude', 'schemas', 'extension.schema.yaml');
  fs.mkdirSync(path.dirname(schemaTarget), { recursive: true });
  fs.copyFileSync(schemaSource, schemaTarget);
  for (const id of ['ext-one', 'ext-two']) {
    const dir = path.join(root, '.claude', 'extensions', id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'extension.yaml'), validManifestYaml(id), 'utf8');
    fs.writeFileSync(path.join(dir, 'extension.md'), '# Test\n', 'utf8');
  }
  const spy = spyOn(fs, 'readFileSync');
  try {
    const result = readExtensionRegistry(root);
    expect(result.extensions.length).toBe(2);
    const schemaReads = spy.mock.calls.filter((call) => typeof call[0] === 'string' && call[0].endsWith('extension.schema.yaml'));
    expect(schemaReads.length).toBe(1);
  } finally {
    spy.mockRestore();
  }
});

test('no extensions with missing schema does not throw', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'extension-schema-reuse-empty-'));
  cleanupPaths.push(root);
  const result = readExtensionRegistry(root);
  expect(result.extensions.length).toBe(0);
  expect(result.findings.length).toBe(0);
});

test('non-object manifest with missing schema reports mapping finding', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'extension-schema-reuse-nonobject-'));
  cleanupPaths.push(root);
  const dir = path.join(root, '.claude', 'extensions', 'bad-ext');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'extension.yaml'), '- just\n- a\n- list\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'extension.md'), '# Bad\n', 'utf8');
  const result = readExtensionRegistry(root);
  expect(result.findings.some((finding) => finding.reason.includes('manifest must be a YAML mapping')), `expected mapping finding, got ${JSON.stringify(result.findings, null, 2)}`).toBe(true);
});

test('valid manifest with missing schema throws', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'extension-schema-reuse-missing-'));
  cleanupPaths.push(root);
  const dir = path.join(root, '.claude', 'extensions', 'ext-one');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'extension.yaml'), validManifestYaml('ext-one'), 'utf8');
  fs.writeFileSync(path.join(dir, 'extension.md'), '# Test\n', 'utf8');
  expect(() => readExtensionRegistry(root)).toThrow('Could not load extension schema');
});

test('validateExtensionManifest direct four-arg call handles non-record', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'extension-schema-reuse-direct-'));
  cleanupPaths.push(root);
  const findings = validateExtensionManifest(['not', 'object'], root, path.join(root, 'extension.yaml'), 'bad-ext');
  expect(findings.length).toBe(1);
  expect(findings[0].field).toBe('<root>');
  expect(findings[0].reason.includes('manifest must be a YAML mapping')).toBe(true);
});

function manifestYamlWithPhases(id: string, phaseYaml: string): string {
  return [
    `id: ${id}`,
    `version: "1.0.0"`,
    `description: Manual checkpoint fixture ${id}.`,
    `activation_mode: insert-or-skip`,
    `nesting: forbidden`,
    `phases:`,
    phaseYaml,
    `contributions: []`,
    ``
  ].join('\n');
}

function writeExtensionFixture(id: string, phaseYaml: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `extension-manual-checkpoint-${id}-`));
  cleanupPaths.push(root);
  const schemaTarget = path.join(root, '.claude', 'schemas', 'extension.schema.yaml');
  fs.mkdirSync(path.dirname(schemaTarget), { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), '.claude', 'schemas', 'extension.schema.yaml'), schemaTarget);
  const dir = path.join(root, '.claude', 'extensions', id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'extension.yaml'), manifestYamlWithPhases(id, phaseYaml), 'utf8');
  fs.writeFileSync(path.join(dir, 'extension.md'), `# ${id}\n`, 'utf8');
  return root;
}

test('manual-checkpoint: manual phase with checkpoint false reports a finding naming the phase and drops the extension from the registry', () => {
  const root = writeExtensionFixture('bad-ext', [
    `  - name: bad-call`,
    `    skill: manual`,
    `    checkpoint: false`,
    `    actor: system`,
    `    invokes_blueprint: strategy/journey-strategy-audit`
  ].join('\n'));
  const result = readExtensionRegistry(root);
  const finding = result.findings.find((item) => item.field === 'phases[0].checkpoint');
  expect(finding, `expected phases[0].checkpoint finding, got ${JSON.stringify(result.findings)}`).toBeDefined();
  expect(finding?.extension_id).toBe('bad-ext');
  expect(finding?.reason).toContain('bad-call');
  expect(result.extensions.some((extension) => extension.id === 'bad-ext'), 'bad-ext must leave the valid registry').toBe(false);
});

test('manual-checkpoint: selecting a manual non-checkpoint extension is refused as invalid-manifest with the finding', () => {
  const root = writeExtensionFixture('bad-ext', [
    `  - name: bad-call`,
    `    skill: manual`,
    `    checkpoint: false`,
    `    actor: system`
  ].join('\n'));
  const resolution = composeEffectivePhases({
    blueprint: 'fixture/site',
    baselinePhases: [],
    extensionPoints: [{ afterPhase: 'setup', extensionIds: ['bad-ext'] }],
    selectedExtensionIds: ['bad-ext'],
    registry: readExtensionRegistry(root)
  });
  expect(resolution.status).toBe('invalid-selection');
  if (resolution.status !== 'invalid-selection') throw new Error('unreachable');
  const failure = resolution.failures.find((item) => item.extensionId === 'bad-ext');
  expect(failure?.reason).toBe('invalid-manifest');
  expect(failure?.findings.some((item) => item.field === 'phases[0].checkpoint' && item.reason.includes('bad-call'))).toBe(true);
});

test('manual-checkpoint: skill comparison normalizes case the way composition does', () => {
  const root = writeExtensionFixture('cased-ext', [
    `  - name: cased-call`,
    `    skill: Manual`,
    `    checkpoint: false`
  ].join('\n'));
  const result = readExtensionRegistry(root);
  expect(result.findings.some((item) => item.field === 'phases[0].checkpoint' && item.reason.includes('cased-call')),
    `expected Manual-normalized finding, got ${JSON.stringify(result.findings)}`).toBe(true);
});

test('manual-checkpoint: manual phase with checkpoint true reports no checkpoint finding and stays in the registry', () => {
  const root = writeExtensionFixture('good-ext', [
    `  - name: good-call`,
    `    skill: manual`,
    `    checkpoint: true`,
    `    actor: system`,
    `    invokes_blueprint: strategy/journey-strategy-audit`
  ].join('\n'));
  const result = readExtensionRegistry(root);
  expect(result.findings.filter((item) => item.field.endsWith('.checkpoint')), `expected no checkpoint findings, got ${JSON.stringify(result.findings)}`).toEqual([]);
  expect(result.extensions.some((extension) => extension.id === 'good-ext'), 'good-ext must stay in the valid registry').toBe(true);
});

test('manual-checkpoint: absent and non-boolean checkpoint keep their schema findings without double reporting', () => {
  const root = writeExtensionFixture('shape-ext', [
    `  - name: missing-checkpoint`,
    `    skill: manual`,
    `  - name: string-checkpoint`,
    `    skill: manual`,
    `    checkpoint: "yes"`
  ].join('\n'));
  const result = readExtensionRegistry(root);
  const checkpointFindings = result.findings.filter((item) => item.field.endsWith('.checkpoint'));
  expect(checkpointFindings.map((item) => item.reason).sort()).toEqual(['must be true or false', 'required field is missing']);
});

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

