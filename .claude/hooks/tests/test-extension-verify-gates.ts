#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { readExtensionRegistry, type ExtensionDefinition, type ExtensionPhase } from '../infrastructure/extension-registry';
import { parseCoverageOnlyPhaseContracts, runPhaseContractsCoverageChecks, type CoverageFinding } from '../infrastructure/phase-contracts-coverage';
import { resolveSubroutinePath, subroutineFileExists } from '../infrastructure/subroutine-registry';

interface BlueprintPhase {
  name: string;
  skill: string;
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

type ExtensionVerifyCheck = 'attach-point' | 'extension-schema' | 'phase-contracts' | 'subroutine';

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

let passed = 0;
let failed = 0;
const cleanupPaths: string[] = [];

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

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
        .map((entry) => ({ name: String(entry.name), skill: String(entry.skill) }))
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
    const subroutines = phase.subroutines ?? [];
    for (let index = 0; index < subroutines.length; index++) {
      const subroutine = subroutines[index];
      const resolvedPath = resolveSubroutinePath(phase.skill, subroutine, root);
      if (!subroutineFileExists(phase.skill, subroutine, root)) {
        findings.push({
          check: 'subroutine',
          file: extension.manifestPath,
          field: `phases[${phaseIndex}].subroutines[${index}]`,
          extension_id: extension.id,
          reason: 'extension phase subroutine does not exist on disk',
          phase: phase.name,
          skill: phase.skill,
          subroutine,
          resolved_path: normalizePath(root, resolvedPath)
        });
      }
    }
  }
  return findings;
}

function contributionSubroutineFindings(root: string, extension: ExtensionDefinition, blueprints: BlueprintInfo[]): ExtensionVerifyFinding[] {
  const findings: ExtensionVerifyFinding[] = [];
  const attachingBlueprints = blueprints.filter((blueprint) => (
    blueprint.extensionPoints.some((point) => Array.isArray(point.extension_ids) && point.extension_ids.includes(extension.id))
  ));

  for (let contributionIndex = 0; contributionIndex < extension.manifest.contributions.length; contributionIndex++) {
    const contribution = extension.manifest.contributions[contributionIndex];
    const subroutines = contribution.subroutines ?? [];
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
        continue;
      }
      for (let index = 0; index < subroutines.length; index++) {
        const subroutine = subroutines[index];
        const resolvedPath = resolveSubroutinePath(targetPhase.skill, subroutine, root);
        if (!subroutineFileExists(targetPhase.skill, subroutine, root)) {
          findings.push({
            check: 'subroutine',
            file: extension.manifestPath,
            field: `contributions[${contributionIndex}].subroutines[${index}]`,
            extension_id: extension.id,
            reason: 'contribution subroutine does not exist on disk',
            blueprint: blueprint.qualifiedName,
            phase: targetPhase.name,
            skill: targetPhase.skill,
            subroutine,
            resolved_path: normalizePath(root, resolvedPath)
          });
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
    ...registry.extensions.flatMap((extension) => contributionSubroutineFindings(root, extension, blueprints))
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
  assert(findings.length === 0, `expected no findings, got ${JSON.stringify(findings, null, 2)}`);
});

test('attach-point fixture proves bad id, missing registry, unknown phase, duplicate phase, and empty list', () => {
  const findings = fixtureFindings('fail-attach');
  assert(hasCheck(findings, 'attach-point'), `expected attach-point findings, got ${JSON.stringify(findings, null, 2)}`);
  assert(findings.some((finding) => finding.field.endsWith('.after_phase') && finding.reason.includes('does not exist')), 'expected unknown after_phase finding');
  assert(findings.some((finding) => finding.reason.includes('duplicate after_phase')), 'expected duplicate after_phase finding');
  assert(findings.some((finding) => finding.field.endsWith('.extension_ids') && finding.reason.includes('at least one')), 'expected empty extension_ids finding');
  assert(findings.some((finding) => finding.reason.includes('must match pattern')), 'expected bad id-pattern finding');
  assert(findings.some((finding) => finding.reason.includes('not registered')), 'expected missing registry finding');
});

test('schema fixture proves manifest validation is blocking', () => {
  const findings = fixtureFindings('fail-schema');
  assert(hasCheck(findings, 'extension-schema'), `expected schema findings, got ${JSON.stringify(findings, null, 2)}`);
  assert(findings.some((finding) => finding.field === 'version'), 'expected version schema finding');
});

test('missing doc fixture reports structured schema finding without phase-contract read', () => {
  const findings = fixtureFindings('fail-missing-doc');
  assert(hasCheck(findings, 'extension-schema'), `expected schema findings, got ${JSON.stringify(findings, null, 2)}`);
  assert(!hasCheck(findings, 'phase-contracts'), `expected no phase-contracts findings, got ${JSON.stringify(findings, null, 2)}`);
  assert(findings.some((finding) => (
    finding.extension_id === 'quality-audit'
    && finding.file.endsWith('.claude/extensions/quality-audit/extension.md')
    && finding.field === 'extension.md'
    && finding.reason.includes('extension.md doc is required')
  )), 'expected structured missing extension.md finding');
});

test('phase contracts fixture proves missing extension-internal coverage is blocking', () => {
  const findings = fixtureFindings('fail-contracts');
  assert(hasCheck(findings, 'phase-contracts'), `expected phase-contracts findings, got ${JSON.stringify(findings, null, 2)}`);
  assert(findings.some((finding) => finding.reason.includes('unclassified-phase')), 'expected unclassified phase finding');
});

test('subroutine fixture proves phase-level and contribution subroutines resolve on disk', () => {
  const findings = fixtureFindings('fail-subroutine');
  assert(hasCheck(findings, 'subroutine'), `expected subroutine findings, got ${JSON.stringify(findings, null, 2)}`);
  assert(findings.some((finding) => finding.field.includes('phases[0].subroutines')), 'expected phase-level missing subroutine finding');
  assert(findings.some((finding) => finding.field.includes('contributions[0].subroutines')), 'expected contribution missing subroutine finding');
  assert(findings.some((finding) => finding.resolved_path?.endsWith('.claude/skills/test-verify/subroutines/validation/missing-phase-check.md')), 'expected phase-level resolved missing path');
  assert(findings.some((finding) => finding.blueprint === 'fixture/site' && finding.phase === 'build' && finding.skill === 'dev-build-astro' && finding.resolved_path?.endsWith('.claude/skills/dev-build-astro/subroutines/validation/missing-contribution-check.md')), 'expected contribution blueprint, phase, skill, and resolved missing path');
});

test('production extension registry and blueprint attach points verify cleanly', () => {
  const findings = collectExtensionVerifyFindings(process.cwd());
  assert(findings.length === 0, `production extension verify findings:${findings.map((finding) => `\n  - ${renderFinding(finding)}`).join('')}`);
});

for (const cleanupPath of cleanupPaths) {
  fs.rmSync(cleanupPath, { recursive: true, force: true });
}

console.log('\n' + '='.repeat(50));
console.log(`Extension Verify Gates Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
