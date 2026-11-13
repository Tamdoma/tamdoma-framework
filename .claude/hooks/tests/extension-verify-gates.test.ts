
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { readExtensionRegistry, validateExtensionManifest, type ExtensionDefinition, type ExtensionPhase } from '../infrastructure/extension-registry';
import { composeEffectivePhases } from '../infrastructure/phase-actor';
import { parseCoverageOnlyPhaseContracts, runPhaseContractsCoverageChecks, type CoverageFinding } from '../infrastructure/phase-contracts-coverage';
import { getSkillByName } from '../infrastructure/skill-registry';
import { afterAll, expect, spyOn, test } from 'bun:test';

interface BlueprintPhase {
  name: string;
  skill: string;
  inputs?: Record<string, unknown>;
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

type ExtensionVerifyCheck = 'attach-point' | 'extension-schema' | 'merge-conflict' | 'phase-contracts' | 'subroutine';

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
          inputs: isRecord(entry.inputs) ? entry.inputs : undefined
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

function phaseContractFindings(root: string, extension: ExtensionDefinition): ExtensionVerifyFinding[] {
  const docPath = path.join(root, extension.docPath);
  const markdownBody = fs.readFileSync(docPath, 'utf8');
  const phases = extension.manifest.phases.map((phase) => ({
    name: phase.name,
    parallelWith: typeof phase['parallel-with'] === 'string' ? phase['parallel-with'] : null
  }));
  const parsed = parseCoverageOnlyPhaseContracts(docPath, root, markdownBody, phases);
  const coverageFindings = [
    ...parsed.findings,
    ...runPhaseContractsCoverageChecks(root, docPath, parsed.report)
  ];

  return coverageFindings.map((finding: CoverageFinding) => ({
    check: 'phase-contracts',
    file: finding.path,
    field: finding.line === null ? '## Phase Contracts' : `line ${finding.line}`,
    extension_id: extension.id,
    reason: `[${finding.kind}] ${finding.message}`
  }));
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
    for (const blueprint of attachingBlueprints) {
      const targetPhase = blueprint.phases.find((phase) => phase.name === contribution.target_phase);
      if (!targetPhase) {
        findings.push({
          check: 'subroutine',
          file: extension.manifestPath,
          field: `contributions[${contributionIndex}].target_phase`,
          extension_id: extension.id,
          reason: `target_phase "${contribution.target_phase}" does not exist in attaching blueprint`,
          blueprint: blueprint.qualifiedName,
          phase: contribution.target_phase
        });
      }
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
    ...registry.extensions.flatMap((extension) => phaseContractFindings(root, extension)),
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
  expect(!hasCheck(findings, 'phase-contracts'), `expected no phase-contracts findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.some((finding) => (
    finding.extension_id === 'quality-audit'
    && finding.file.endsWith('.claude/extensions/quality-audit/extension.md')
    && finding.field === 'extension.md'
    && finding.reason.includes('extension.md doc is required')
  )), 'expected structured missing extension.md finding').toBe(true);
});

test('phase contracts fixture proves missing extension-internal coverage is blocking', () => {
  const findings = fixtureFindings('fail-contracts');
  expect(hasCheck(findings, 'phase-contracts'), `expected phase-contracts findings, got ${JSON.stringify(findings, null, 2)}`).toBe(true);
  expect(findings.some((finding) => finding.reason.includes('unclassified-phase')), 'expected unclassified phase finding').toBe(true);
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

