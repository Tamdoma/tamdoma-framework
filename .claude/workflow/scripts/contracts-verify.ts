#!/usr/bin/env bun
/**
 * Contracts Verification
 *
 * Keeps generated framework contracts fresh and scans blueprint-authored
 * phase-boundary contract coverage. See .claude/docs/concepts.md for the
 * `## Phase Contracts` authoring discipline.
 *
 * The canonical evidence map in this file is intentionally brittle: moving a
 * central enforcement owner must update both the verifier and blueprint rows.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { extractFrontmatter, isFrontmatterError } from '../../hooks/infrastructure/frontmatter-utils';
import {
  makeCoverageFinding,
  normalizePathForReport,
  parsePhaseContractsCoverage,
  runPhaseContractsCoverageChecks,
  type AdvisoryRow,
  type BlockingRow,
  type CoverageFinding,
  type CoverageFindingKind,
  type NoBlockingRow,
  type ParsedPhaseContractsCoverage,
  type PhaseContractsCoverageReport,
  type PhaseInfo
} from '../../hooks/infrastructure/phase-contracts-coverage';
import { collectSkillContracts, generateYaml, type ExistingDeps } from './generate-skill-deps';
import { renderLogFactsContract } from '../../hooks/infrastructure/log-facts';
import { defaultRoot } from './shared-utils';
import { appendLedgerLine, type LedgerEntry } from '../../hooks/infrastructure/block-ledger';
import { spawnSync } from 'child_process';

export type EnforcedBy =
  | 'handoff-schema'
  | 'hook'
  | 'deterministic-deliverable-verification'
  | 'skill-gate-script'
  | 'test-verify'
  | 'framework-verify';

export type BlocksAtKind =
  | 'phase'
  | 'checkpoint'
  | 'hook'
  | 'verification-phase'
  | 'skill-gate-script'
  | 'framework-verify-script';

export type { AdvisoryRow, BlockingRow, CoverageFinding, CoverageFindingKind, NoBlockingRow };
export type BlueprintPhaseInfo = PhaseInfo;
export type BlueprintCoverageReport = PhaseContractsCoverageReport;

export interface ContractsReport {
  skillDependencies: {
    skipped: boolean;
    stale: boolean;
    firstDiffLine: number | null;
  };
  logFactsContract: {
    stale: boolean;
    firstDiffLine: number | null;
  };
  subroutineWarnings: string[];
  handoffInputDeclarations: string[];
  singularReferenceHits: string[];
  skillFrontmatter: string[];
  coverageFindings: CoverageFinding[];
}

const ENFORCED_BY_VALUES: EnforcedBy[] = [
  'handoff-schema',
  'hook',
  'deterministic-deliverable-verification',
  'skill-gate-script',
  'test-verify',
  'framework-verify'
];

const BLOCKS_AT_KIND_VALUES: BlocksAtKind[] = [
  'phase',
  'checkpoint',
  'hook',
  'verification-phase',
  'skill-gate-script',
  'framework-verify-script'
];

export const CANONICAL_EVIDENCE: Partial<Record<EnforcedBy, string>> = {
  'handoff-schema': '.claude/hooks/validation/validate-handoff-schema.ts',
  'deterministic-deliverable-verification': '.claude/workflow/orchestrator/verification.md'
};

const LOGICAL_SOURCE_ARTIFACT = /^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$/;
const LOGICAL_CONSUMER_ARTIFACT = /^runtime:[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

export const CROSS_CHECK_MATRIX: Record<EnforcedBy, {
  blocksAtKinds: BlocksAtKind[];
  evidencePredicate: (repoRoot: string, evidence: string) => boolean;
}> = {
  'handoff-schema': {
    blocksAtKinds: ['hook'],
    evidencePredicate: (_repoRoot, evidence) => evidence === CANONICAL_EVIDENCE['handoff-schema']
  },
  hook: {
    blocksAtKinds: ['hook'],
    evidencePredicate: (_repoRoot, evidence) => evidence.startsWith('.claude/hooks/')
  },
  'deterministic-deliverable-verification': {
    blocksAtKinds: ['phase', 'checkpoint'],
    evidencePredicate: (_repoRoot, evidence) => evidence === CANONICAL_EVIDENCE['deterministic-deliverable-verification']
  },
  'skill-gate-script': {
    blocksAtKinds: ['skill-gate-script'],
    evidencePredicate: (_repoRoot, evidence) => (
      /^\.claude\/skills\/[a-z][a-z0-9-]+\/(scripts|test)\//.test(evidence)
      || /^\.claude\/workspaces\/[a-z][a-z0-9-]+\/[a-z][a-z0-9-]+\/scripts\//.test(evidence)
      || /^integrations\/[a-z][a-z0-9-]+\/(commands\/)?[a-z][a-z0-9-]*\.ts$/.test(evidence)
    )
  },
  'test-verify': {
    blocksAtKinds: ['verification-phase'],
    evidencePredicate: (_repoRoot, evidence) => evidence.startsWith('.claude/skills/test-verify/subroutines/verify/')
  },
  'framework-verify': {
    blocksAtKinds: ['framework-verify-script'],
    evidencePredicate: (repoRoot, evidence) => (
      isFrameworkOwnedEvidence(evidence)
      && collectFrameworkVerifyEvidence(repoRoot).has(evidence)
    )
  }
};

function nativePathForWarning(root: string, filePath: string): string {
  return path.relative(root, filePath);
}

function normalizeReportPath(value: string): string {
  return value.trim().replace(/^\/+/, '').replace(/\\/g, '/');
}

function stripGeneratedHeader(content: string): string {
  return content.replace(/^#[^\n]*\n/gm, '');
}

function normalizeForComparison(content: string): string {
  return content
    .replace(/\r\n/g, '\n')
    .replace(/^last_updated:.*\n/m, '')
    .trim();
}

function loadExistingDeps(content: string): ExistingDeps {
  return (yaml.load(stripGeneratedHeader(content)) as ExistingDeps) || {};
}

function firstDiffLine(actual: string, expected: string): number | null {
  const actualLines = actual.split('\n');
  const expectedLines = expected.split('\n');
  const maxLines = Math.max(actualLines.length, expectedLines.length);

  for (let i = 0; i < maxLines; i++) {
    if ((actualLines[i] || '') !== (expectedLines[i] || '')) {
      return i + 1;
    }
  }

  return null;
}

function validateSubroutineInputsShape(filePath: string, root: string): string[] {
  const warnings: string[] = [];
  const content = fs.readFileSync(filePath, 'utf8');
  const fm = extractFrontmatter(content);

  if (!fm) return warnings;

  if (isFrontmatterError(fm)) {
    warnings.push(`${nativePathForWarning(root, filePath)} has invalid frontmatter: ${fm._error}`);
    return warnings;
  }

  if (!Object.prototype.hasOwnProperty.call(fm, 'inputs')) {
    return warnings;
  }

  const inputs = fm.inputs;
  if (!inputs || typeof inputs !== 'object') {
    warnings.push(`${nativePathForWarning(root, filePath)} has non-object inputs frontmatter`);
    return warnings;
  }

  for (const section of ['required', 'optional'] as const) {
    const entries = (inputs as Record<string, unknown>)[section];
    if (entries === undefined) continue;
    if (!Array.isArray(entries)) {
      warnings.push(`${nativePathForWarning(root, filePath)} has non-array inputs.${section}`);
      continue;
    }
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i] as Record<string, unknown> | undefined;
      if (!entry || typeof entry !== 'object' || typeof entry.key !== 'string' || entry.key.trim() === '' || typeof entry.type !== 'string' || entry.type.trim() === '') {
        warnings.push(`${nativePathForWarning(root, filePath)} has malformed inputs.${section}[${i}] (expected key + type)`);
      }
    }
  }

  return warnings;
}

function validateSubroutineOutputsWrittenShape(filePath: string, root: string): string[] {
  const warnings: string[] = [];
  const content = fs.readFileSync(filePath, 'utf8');
  const fm = extractFrontmatter(content);

  if (!fm || isFrontmatterError(fm) || !Object.prototype.hasOwnProperty.call(fm, 'outputs_written')) {
    return warnings;
  }

  const outputsWritten = fm.outputs_written;
  if (!Array.isArray(outputsWritten)) {
    warnings.push(`${nativePathForWarning(root, filePath)} has non-array outputs_written frontmatter`);
    return warnings;
  }

  for (let i = 0; i < outputsWritten.length; i++) {
    const entry = outputsWritten[i] as Record<string, unknown> | undefined;
    if (!entry || typeof entry !== 'object' || typeof entry.path !== 'string' || entry.path.trim() === '' || typeof entry.description !== 'string' || entry.description.trim() === '') {
      warnings.push(`${nativePathForWarning(root, filePath)} has malformed outputs_written[${i}] (expected path + description)`);
      continue;
    }
    if (entry.ownership !== undefined && entry.ownership !== 'workspace' && entry.ownership !== 'shared') {
      warnings.push(`${nativePathForWarning(root, filePath)} has invalid outputs_written[${i}].ownership (expected workspace|shared)`);
    }
  }

  return warnings;
}

function collectSubroutineConformanceWarnings(root: string): string[] {
  const warnings: string[] = [];
  const skillsDir = path.join(root, '.claude', 'skills');
  const templateRoot = path.join(skillsDir, '_template');

  function walk(dirPath: string): void {
    if (!fs.existsSync(dirPath)) return;
    if (dirPath.startsWith(templateRoot)) return;

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.md') && fullPath.includes(`${path.sep}subroutines${path.sep}`)) {
        warnings.push(...validateSubroutineInputsShape(fullPath, root));
        warnings.push(...validateSubroutineOutputsWrittenShape(fullPath, root));
      }
    }
  }

  walk(skillsDir);
  return warnings;
}

// Prevents a subroutine declaring `handoff` in inputs.required, inputs.optional
// or a variant's required list, which asks the orchestrator for an
// inputs.handoff key that handoff validation refuses as a nested envelope.
// Accepts step text that reads handoff.inputs.* or handoff.outputs.* fields.
function collectHandoffInputDeclarations(root: string): string[] {
  const declarations: string[] = [];
  const skillsDir = path.join(root, '.claude', 'skills');
  const templateRoot = path.join(skillsDir, '_template');

  function walk(dirPath: string): void {
    if (!fs.existsSync(dirPath)) return;
    if (dirPath.startsWith(templateRoot)) return;

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.md') && fullPath.includes(`${path.sep}subroutines${path.sep}`)) {
        checkHandoffInputs(fullPath);
      }
    }
  }

  function checkHandoffInputs(filePath: string): void {
    const fm = extractFrontmatter(fs.readFileSync(filePath, 'utf8'));
    if (!fm || isFrontmatterError(fm)) return;

    const inputs = fm.inputs;
    if (!inputs || typeof inputs !== 'object') return;

    const rel = nativePathForWarning(root, filePath);
    const inputsRecord = inputs as Record<string, unknown>;

    const checkEntries = (entries: unknown, section: string): void => {
      if (!Array.isArray(entries)) return;
      for (const entry of entries) {
        if (entry && typeof entry === 'object' && (entry as Record<string, unknown>).key === 'handoff') {
          declarations.push(`${rel} declares 'handoff' in inputs.${section} — the dispatch envelope is not an input`);
        }
      }
    };

    checkEntries(inputsRecord.required, 'required');
    checkEntries(inputsRecord.optional, 'optional');

    const variants = inputsRecord.variants;
    if (Array.isArray(variants)) {
      for (let i = 0; i < variants.length; i++) {
        const variant = variants[i] as Record<string, unknown> | undefined;
        if (variant && typeof variant === 'object') {
          checkEntries(variant.required, `variants[${i}].required`);
        }
      }
    }
  }

  walk(skillsDir);
  return declarations;
}

const SCRIPT_LANE_SKILLS = new Set([
  'admin-factory-update',
  'admin-apply-framework-update',
  'admin-client-handover',
  'admin-project-init',
  'admin-project-status',
  'admin-schema-sync',
  'admin-select-blueprint',
  'admin-select-extensions',
  'dev-build-emdash',
  'dev-build-redirects'
]);

// One pair per refusal:
// - Frontmatter does not parse: prevents a SKILL.md whose model, effort, lane
//   and routes no loader can read. Accepts any parseable block, even one with
//   no optional keys.
// - disable-model-invocation: prevents the harness refusing the orchestrator's
//   Skill-tool call before any hook runs. Accepts the key absent.
// - lane other than script or fork: prevents a lane value the orchestrator has
//   no dispatch path for. Accepts lane absent, which means fork.
// - lane: script outside SCRIPT_LANE_SKILLS: prevents an unaudited skill being
//   run by the orchestrator as bare Bash calls with no worker. Accepts lane:
//   fork on any skill.
// - libraries.required without context_loading.mode conditional: prevents a
//   skill injecting its whole library set into every route. Accepts an empty
//   libraries.required list.
// - effort without context: fork: prevents an inline effort pin the host never
//   applies, so the skill runs at session effort while claiming otherwise.
//   Accepts effort on a forked skill.
// - forked skill with model but no effort: prevents a forked worker running on
//   its pinned model at whatever effort the session has. Accepts an inline
//   skill that pins model alone.
function collectSkillFrontmatterFindings(root: string): string[] {
  const findings: string[] = [];
  const skillsDir = path.join(root, '.claude', 'skills');
  const templateRoot = path.join(skillsDir, '_template');

  function walk(dirPath: string): void {
    if (!fs.existsSync(dirPath)) return;
    if (dirPath.startsWith(templateRoot)) return;

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name === 'SKILL.md') {
        checkSkillFrontmatter(fullPath);
      }
    }
  }

  function checkSkillFrontmatter(filePath: string): void {
    const rel = nativePathForWarning(root, filePath);
    const fm = extractFrontmatter(fs.readFileSync(filePath, 'utf8'));
    if (!fm || isFrontmatterError(fm)) {
      findings.push(`${rel}: frontmatter does not parse`);
      return;
    }
    if (fm['disable-model-invocation'] !== undefined) {
      findings.push(`${rel}: disable-model-invocation is removed from skill frontmatter`);
    }
    const lane = fm['lane'];
    if (lane !== undefined) {
      if (lane !== 'script' && lane !== 'fork') {
        findings.push(`${rel}: lane must be script or fork, got "${String(lane)}"`);
      } else if (lane === 'script') {
        const name = typeof fm['name'] === 'string' ? fm['name'] : path.basename(path.dirname(filePath));
        if (!SCRIPT_LANE_SKILLS.has(name)) {
          findings.push(`${rel}: lane: script is not in the audited script-lane set`);
        }
      }
    }
    const libraries = fm['libraries'];
    const required = libraries && typeof libraries === 'object'
      ? (libraries as { required?: unknown }).required
      : undefined;
    if (Array.isArray(required) && required.length > 0) {
      const contextLoading = fm['context_loading'];
      const mode = contextLoading && typeof contextLoading === 'object'
        ? (contextLoading as { mode?: unknown }).mode
        : undefined;
      if (mode !== 'conditional') {
        findings.push(`${rel}: libraries.required present without context_loading.mode: conditional`);
      }
    }
    if (fm['effort'] !== undefined && fm['context'] !== 'fork') {
      findings.push(`${rel}: effort pinned without context: fork`);
    }
    if (fm['context'] === 'fork' && fm['model'] !== undefined && fm['effort'] === undefined) {
      findings.push(`${rel}: model pinned without effort`);
    }
  }

  walk(skillsDir);
  return findings.sort((a, b) => a.localeCompare(b));
}

function readSkillRouteNames(root: string, skillDir: string): Set<string> {
  const skillPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillPath)) return new Set();
  const fm = extractFrontmatter(fs.readFileSync(skillPath, 'utf8'));
  if (!fm || isFrontmatterError(fm)) return new Set();
  const routes = fm.routes;
  if (!routes || typeof routes !== 'object' || Array.isArray(routes)) return new Set();
  return new Set(Object.keys(routes as Record<string, unknown>));
}

// One pair per refusal:
// - File does not parse: prevents advance-phase reading the skill as having no
//   required gates, so its blocking gates are skipped at phase close. Accepts
//   a file with no gates array.
// - Gate with both routes and phases/phase: prevents the GATE_BINDING_CONFLICT
//   halt skill-completion raises at the end of a real run. Accepts a legacy
//   gate with only phases or phase.
// - Malformed routes list: prevents a non-array value hitting the same
//   GATE_BINDING_CONFLICT halt, and an empty list binding the gate to no route,
//   so it never runs. Accepts a gate with no routes key.
// - Route not declared in the skill's routes map: prevents the
//   GATE_ROUTE_UNDECLARED halt at completion, and a gate that no dispatch route
//   can match. Accepts any declared route name.
function checkVerificationGatesFile(root: string, skillDir: string, filePath: string): string[] {
  const findings: string[] = [];
  const rel = nativePathForWarning(root, filePath);
  const skill = path.basename(skillDir);

  let doc: unknown;
  try {
    doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    findings.push(`${rel}: verification-gates.json does not parse (${(error as Error).message})`);
    return findings;
  }

  const gates = (doc as { gates?: unknown }).gates;
  if (!Array.isArray(gates)) return findings;

  let declaredRoutes: Set<string> | null = null;
  const routeNames = (): Set<string> => {
    if (declaredRoutes === null) declaredRoutes = readSkillRouteNames(root, skillDir);
    return declaredRoutes;
  };

  for (const gate of gates) {
    if (!gate || typeof gate !== 'object' || Array.isArray(gate)) continue;
    const entry = gate as Record<string, unknown>;
    if (entry.routes === undefined) continue;
    const id = typeof entry.id === 'string' ? entry.id : '<missing-id>';
    if (entry.phases !== undefined || entry.phase !== undefined) {
      findings.push(`${rel}: gate "${id}" carries both routes and phases bindings`);
      continue;
    }
    if (!Array.isArray(entry.routes) || entry.routes.length === 0 || !entry.routes.every((route) => typeof route === 'string' && route !== '')) {
      findings.push(`${rel}: gate "${id}" routes must be a non-empty string array`);
      continue;
    }
    const declared = routeNames();
    for (const route of entry.routes as string[]) {
      if (!declared.has(route)) {
        findings.push(`${rel}: gate "${id}" names route "${route}" not declared in ${skill} routes`);
      }
    }
  }

  return findings;
}

// Runs checkVerificationGatesFile on every skill's verification-gates.json.
// Accepts a skill with no gates file.
function collectVerificationGateFindings(root: string): string[] {
  const findings: string[] = [];
  const skillsDir = path.join(root, '.claude', 'skills');
  if (!fs.existsSync(skillsDir)) return findings;

  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === '_template') continue;
    const skillDir = path.join(skillsDir, entry.name);
    const gatesPath = path.join(skillDir, 'verification-gates.json');
    if (fs.existsSync(gatesPath)) {
      findings.push(...checkVerificationGatesFile(root, skillDir, gatesPath));
    }
  }

  return findings;
}

export type Effort = 'low' | 'medium' | 'high';

export type ExpectedModel = 'claude-opus-5-5' | 'claude-sonnet-5-5';

export type AssignmentBasis =
  | { kind: 'operator-2026-09-23'; decision: 'W2-A' | 'W3/H-A' | 'S-A' | 'W1-A retired notice' }
  | { kind: 'operator-2026-09-29'; decision: 'S1-A/E1' | 'X2-A/E1' }
  | { kind: 'operator-2026-10-07'; decision: 'voc-research' | 'writer-model Q2-2a' }
  | { kind: 'paired_check'; record: string };

export type ExpectedAssignment = { model: ExpectedModel; effort: Effort; basis: AssignmentBasis };

export const EXPECTED_MODEL: ExpectedModel = 'claude-opus-5-5';
export const DEFAULT_EFFORT: Effort = 'medium';

export const EFFORT_ORACLE: Readonly<Record<string, ExpectedAssignment>> = {
  'admin-design-mini-blueprint': { model: 'claude-opus-5-5', effort: 'high', basis: { kind: 'operator-2026-09-23', decision: 'W3/H-A' } },
  'arch-create-ia': { model: 'claude-opus-5-5', effort: 'high', basis: { kind: 'operator-2026-09-23', decision: 'W3/H-A' } },
  'arch-create-wireframe': { model: 'claude-opus-5-5', effort: 'high', basis: { kind: 'operator-2026-09-23', decision: 'W3/H-A' } },
  'test-audit-journey-strategy': { model: 'claude-opus-5-5', effort: 'high', basis: { kind: 'operator-2026-09-23', decision: 'W3/H-A' } },
  'test-audit-technical-seo': { model: 'claude-opus-5-5', effort: 'high', basis: { kind: 'operator-2026-09-23', decision: 'W3/H-A' } },
  'write-content': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'write-draft-landing-copy': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'write-draft-pitch-copy': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'write-network-link-plan': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'write-satellite-content': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'write-satellite-publish-cadence': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'test-meta-tag-batch': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'test-audit-deliverable': { model: 'claude-sonnet-5-5', effort: 'medium', basis: { kind: 'paired_check', record: '.claude/workflow/effort-pins/test-audit-deliverable.md' } },
  'write-batch': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'write-satellite-batch': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'S1-A/E1' } },
  'meta-batch-slot-10': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'X2-A/E1' } },
  'meta-batch-slot-6': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'X2-A/E1' } },
  'meta-batch-slot-7': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'X2-A/E1' } },
  'meta-batch-slot-8': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'X2-A/E1' } },
  'meta-batch-slot-9': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'operator-2026-09-29', decision: 'X2-A/E1' } },
  'dev-extract-batch': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'paired_check', record: '.claude/workflow/effort-pins/dev-extract-batch.md' } },
  'admin-satellite-help': { model: 'claude-opus-5-5', effort: 'low', basis: { kind: 'operator-2026-09-23', decision: 'W2-A' } },
  'arch-define-entity': { model: 'claude-opus-5-5', effort: 'low', basis: { kind: 'operator-2026-09-23', decision: 'W2-A' } },
  'arch-differentiate-satellite-anatomy': { model: 'claude-opus-5-5', effort: 'low', basis: { kind: 'operator-2026-09-23', decision: 'S-A' } },
  'arch-create-analytics-config': { model: 'claude-sonnet-5-5', effort: 'high', basis: { kind: 'paired_check', record: '.claude/skills/arch-create-analytics-config/pin-record.md' } },
  'write-research-voc': { model: 'claude-opus-5-5', effort: 'medium', basis: { kind: 'operator-2026-10-07', decision: 'voc-research' } },
  'write-review-copy': { model: 'claude-opus-5-5', effort: 'medium', basis: { kind: 'operator-2026-10-07', decision: 'writer-model Q2-2a' } }
};

export const OPERATOR_2026_09_23: Readonly<Record<string, Effort>> = {
  'admin-design-mini-blueprint': 'high',
  'arch-create-ia': 'high',
  'arch-create-wireframe': 'high',
  'test-audit-journey-strategy': 'high',
  'test-audit-technical-seo': 'high',
  'admin-satellite-help': 'low',
  'arch-define-entity': 'low',
  'arch-differentiate-satellite-anatomy': 'low'
};

export const OPERATOR_2026_09_29: Readonly<Record<string, { model: ExpectedModel; effort: Effort }>> = {
  'write-content': { model: 'claude-sonnet-5-5', effort: 'high' },
  'write-draft-landing-copy': { model: 'claude-sonnet-5-5', effort: 'high' },
  'write-draft-pitch-copy': { model: 'claude-sonnet-5-5', effort: 'high' },
  'write-network-link-plan': { model: 'claude-sonnet-5-5', effort: 'high' },
  'write-satellite-content': { model: 'claude-sonnet-5-5', effort: 'high' },
  'write-satellite-publish-cadence': { model: 'claude-sonnet-5-5', effort: 'high' },
  'test-meta-tag-batch': { model: 'claude-sonnet-5-5', effort: 'high' },
  'write-batch': { model: 'claude-sonnet-5-5', effort: 'high' },
  'write-satellite-batch': { model: 'claude-sonnet-5-5', effort: 'high' },
  'meta-batch-slot-10': { model: 'claude-sonnet-5-5', effort: 'high' },
  'meta-batch-slot-6': { model: 'claude-sonnet-5-5', effort: 'high' },
  'meta-batch-slot-7': { model: 'claude-sonnet-5-5', effort: 'high' },
  'meta-batch-slot-8': { model: 'claude-sonnet-5-5', effort: 'high' },
  'meta-batch-slot-9': { model: 'claude-sonnet-5-5', effort: 'high' }
};

export const OPERATOR_2026_10_07: Readonly<Record<string, { model: ExpectedModel; effort: Effort }>> = {
  'write-research-voc': { model: 'claude-opus-5-5', effort: 'medium' },
  'write-review-copy': { model: 'claude-opus-5-5', effort: 'medium' }
};

export function isSlotSkillName(name: string): boolean {
  return /^meta-batch-slot-\d+$/.test(name);
}

interface SlotPoolGroup {
  name: string;
  model: unknown;
  effort: unknown;
  members: string[];
}

function readSlotPoolGroups(root: string): SlotPoolGroup[] | null {
  try {
    const raw = fs.readFileSync(path.join(root, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'), 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { groups?: unknown }).groups)) {
      return null;
    }
    const groups: SlotPoolGroup[] = [];
    for (const group of (parsed as { groups: unknown[] }).groups) {
      if (!group || typeof group !== 'object') return null;
      const g = group as { name?: unknown; model?: unknown; effort?: unknown; members?: unknown };
      if (typeof g.name !== 'string' || !Array.isArray(g.members) || !g.members.every((m) => typeof m === 'string')) {
        return null;
      }
      groups.push({ name: g.name, model: g.model, effort: g.effort, members: g.members });
    }
    return groups.length > 0 ? groups : null;
  } catch {
    // Missing or unreadable pool file: treat all slots as one group below.
    return null;
  }
}

// One pair per refusal (the finding suffix names the case):
// - missing-model / model-mismatch: prevents a skill running on the session's
//   model or a tier the oracle does not assign. Accepts claude-sonnet-5-5 where
//   the oracle names it for that skill.
// - missing-effort / effort-mismatch (forked skills): prevents a fork running at
//   session effort or at a tier other than its decided one. Accepts an inline
//   skill with no effort.
// - non-medium-without-basis: prevents a fork moving off medium with no
//   operator decision or paired-check record. Accepts medium on an unlisted fork.
// - slot-worker-pin-mismatch: prevents a batch worker rendered in a slot whose
//   model or effort differs from the worker's own, so it runs at the slot's
//   tier. Accepts a worker whose pin equals its group's slots.
// - slot-group-pin-divergent: prevents one pool group mixing pins, so a worker's
//   tier depends on which slot is free. Accepts groups pinned differently from
//   each other.
// - worker-pin-matches-no-group: prevents a worker that no slot group can render
//   at its pin. Accepts a pin matching any one group.
// - template-pin-mismatch: prevents new skills scaffolded from _template
//   inheriting a non-default pin. Accepts a trailing # comment on the pin line.
// - stale-oracle-entry: prevents an oracle entry for a renamed or deleted
//   skill, which leaves the renamed skill on default expectations. Accepts
//   entries for skills that exist.
// - unknown-operator-basis: prevents an oracle pin edited away from the frozen
//   operator list it cites. Accepts paired_check entries, which no list holds.
// - paired-check-record-missing / -empty: prevents a paired_check basis with no
//   record behind it. Accepts any non-blank record file.
export function collectEffortOracleFindings(
  root: string,
  oracle: Record<string, ExpectedAssignment> = EFFORT_ORACLE,
  operatorList: Record<string, Effort> = OPERATOR_2026_09_23,
  operator29List: Record<string, { model: ExpectedModel; effort: Effort }> = OPERATOR_2026_09_29,
  operator1007List: Record<string, { model: ExpectedModel; effort: Effort }> = OPERATOR_2026_10_07
): string[] {
  const findings: string[] = [];
  const skillsDir = path.join(root, '.claude', 'skills');
  const skills: { name: string; model: unknown; effort: unknown; worker: boolean; slot: boolean; forked: boolean }[] = [];

  if (fs.existsSync(skillsDir)) {
    for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === '_template') continue;
      const skillPath = path.join(skillsDir, entry.name, 'SKILL.md');
      if (!fs.existsSync(skillPath)) continue;
      const parsed = extractFrontmatter(fs.readFileSync(skillPath, 'utf8'));
      const fm: Record<string, unknown> = parsed && !isFrontmatterError(parsed) ? parsed : {};
      skills.push({
        name: entry.name,
        model: fm['model'],
        effort: fm['effort'],
        worker: fm['batch'] !== undefined,
        slot: isSlotSkillName(entry.name),
        forked: fm['context'] === 'fork'
      });
    }
  }

  for (const skill of skills) {
    const rel = `.claude/skills/${skill.name}/SKILL.md`;
    const expectedModel = oracle[skill.name]?.model ?? EXPECTED_MODEL;
    if (skill.model === undefined) {
      findings.push(`${rel}: missing-model`);
    } else if (skill.model !== expectedModel) {
      findings.push(`${rel}: model-mismatch`);
    }
    const expected = oracle[skill.name]?.effort ?? DEFAULT_EFFORT;
    if (skill.forked) {
      if (skill.effort === undefined) {
        findings.push(`${rel}: missing-effort`);
      } else {
        if (skill.effort !== expected) {
          findings.push(`${rel}: effort-mismatch`);
        }
        if (oracle[skill.name] === undefined && skill.effort !== DEFAULT_EFFORT) {
          findings.push(`${rel}: non-medium-without-basis`);
        }
      }
    }
  }

  const slots = skills.filter((skill) => skill.slot);
  const workers = skills.filter((skill) => skill.worker);
  const poolGroups = readSlotPoolGroups(root);
  if (poolGroups === null) {
    for (const worker of workers) {
      if (slots.some((slot) => worker.model !== slot.model || worker.effort !== slot.effort)) {
        findings.push(`.claude/skills/${worker.name}/SKILL.md: slot-worker-pin-mismatch`);
      }
    }
  } else {
    const groups = poolGroups.map((group) => ({
      name: group.name,
      model: group.model,
      effort: group.effort,
      slots: slots.filter((slot) => group.members.includes(slot.name))
    }));
    for (const group of groups) {
      if (group.slots.some((slot) => slot.model !== group.model || slot.effort !== group.effort)) {
        findings.push(`slot-group-pin-divergent:${group.name}`);
      }
    }
    for (const worker of workers) {
      const own = groups.filter((group) => group.model === worker.model && group.effort === worker.effort);
      if (own.length === 0) {
        findings.push(`worker-pin-matches-no-group:${worker.name}`);
      } else if (own.some((group) => group.slots.some((slot) => slot.model !== worker.model || slot.effort !== worker.effort))) {
        findings.push(`.claude/skills/${worker.name}/SKILL.md: slot-worker-pin-mismatch`);
      }
    }
  }

  const templatePath = path.join(skillsDir, '_template', 'SKILL.md');
  if (fs.existsSync(templatePath)) {
    const pins: Record<string, string | undefined> = {};
    for (const line of fs.readFileSync(templatePath, 'utf8').split('\n')) {
      const match = line.match(/^(model|effort):\s*(\S+)/);
      if (match && pins[match[1]] === undefined) {
        pins[match[1]] = match[2].split('#')[0].trim();
      }
    }
    if (pins.model !== EXPECTED_MODEL || pins.effort !== DEFAULT_EFFORT) {
      findings.push('.claude/skills/_template/SKILL.md: template-pin-mismatch');
    }
  }

  for (const [name, assignment] of Object.entries(oracle)) {
    const rel = `.claude/skills/${name}/SKILL.md`;
    if (!fs.existsSync(path.join(root, rel))) {
      findings.push(`${rel}: stale-oracle-entry`);
    }
    if (assignment.basis.kind === 'operator-2026-09-23') {
      if (operatorList[name] !== assignment.effort) {
        findings.push(`${rel}: unknown-operator-basis`);
      }
    } else if (assignment.basis.kind === 'operator-2026-09-29') {
      const frozen = operator29List[name];
      if (frozen === undefined || frozen.model !== assignment.model || frozen.effort !== assignment.effort) {
        findings.push(`${rel}: unknown-operator-basis`);
      }
    } else if (assignment.basis.kind === 'operator-2026-10-07') {
      const frozen = operator1007List[name];
      if (frozen === undefined || frozen.model !== assignment.model || frozen.effort !== assignment.effort) {
        findings.push(`${rel}: unknown-operator-basis`);
      }
    } else if (assignment.basis.kind === 'paired_check') {
      const recordPath = path.join(root, assignment.basis.record);
      if (!fs.existsSync(recordPath)) {
        findings.push(`${rel}: paired-check-record-missing`);
      } else if (fs.readFileSync(recordPath, 'utf8').trim() === '') {
        findings.push(`${rel}: paired-check-record-empty`);
      }
    }
  }

  return findings.sort((a, b) => a.localeCompare(b));
}

// Prevents a live doc or script under .claude selecting work from a singular
// subroutine field on the handoff or its inputs mirror, which the handoff no
// longer carries since selection moved to route, so the reader gets nothing.
// Accepts the plural word and the handoff.route field.
function collectLiveSingularSubroutineReferences(root: string): string[] {
  const claudeDir = path.join(root, '.claude');
  const selectedObjectPattern = new RegExp('(^|[^A-Za-z0-9_])' + 'handoff\\.' + 'subroutine' + '([^A-Za-z0-9_]|$)');
  const inputMirrorPattern = new RegExp('(^|[^A-Za-z0-9_])' + 'inputs\\.' + 'subroutine' + '([^A-Za-z0-9_]|$)');
  const hits: string[] = [];

  function walk(dirPath: string): void {
    if (!fs.existsSync(dirPath)) return;

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      const content = fs.readFileSync(fullPath, 'utf8');
      if (selectedObjectPattern.test(content) || inputMirrorPattern.test(content)) {
        hits.push(nativePathForWarning(root, fullPath));
      }
    }
  }

  walk(claudeDir);
  return hits.sort((a, b) => a.localeCompare(b));
}

function readPhaseInfo(content: string): BlueprintPhaseInfo[] {
  const fm = extractFrontmatter(content);
  if (!fm || isFrontmatterError(fm) || !Array.isArray(fm.phases)) {
    return [];
  }

  return fm.phases
    .filter((value): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value))
    .filter((value) => typeof value.name === 'string' && value.name.trim() !== '')
    .map((value) => ({
      name: String(value.name).trim(),
      parallelWith: typeof value['parallel-with'] === 'string' && value['parallel-with'].trim() !== ''
        ? value['parallel-with'].trim()
        : null
    }));
}

function readPhaseNames(content: string): Set<string> {
  const phases = readPhaseInfo(content).map((phase) => phase.name);
  return new Set(phases);
}

interface RoutePhaseRef {
  filePath: string;
  name: string;
  skill: string;
  route: string | null;
}

interface RouteSkillInfo {
  routes: Map<string, string[]>;
}

function routePhaseRefs(filePath: string, phases: unknown[]): RoutePhaseRef[] {
  return phases
    .filter((value): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value))
    .filter((value) => typeof value.name === 'string' && value.name.trim() !== '')
    .filter((value) => typeof value.skill === 'string' && value.skill.trim() !== '')
    .map((value) => ({
      filePath,
      name: String(value.name).trim(),
      skill: String(value.skill).trim(),
      route: typeof value.route === 'string' && value.route.trim() !== '' ? value.route.trim() : null
    }));
}

function readRoutePhases(filePath: string, content: string): RoutePhaseRef[] {
  const fm = extractFrontmatter(content);
  if (!fm || isFrontmatterError(fm) || !Array.isArray(fm.phases)) {
    return [];
  }
  return routePhaseRefs(filePath, fm.phases);
}

function readExtensionManifestPhases(filePath: string): RoutePhaseRef[] {
  let doc: unknown;
  try {
    doc = yaml.load(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return [];
  }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc) || !Array.isArray((doc as Record<string, unknown>).phases)) {
    return [];
  }
  return routePhaseRefs(filePath, (doc as Record<string, unknown>).phases as unknown[]);
}

function discoverExtensionManifests(repoRoot: string = defaultRoot()): string[] {
  const root = path.resolve(repoRoot);
  const extensionsRoot = path.join(root, '.claude', 'extensions');
  if (!fs.existsSync(extensionsRoot)) return [];

  return fs.readdirSync(extensionsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(extensionsRoot, entry.name, 'extension.yaml'))
    .filter((manifestPath) => fs.existsSync(manifestPath))
    .sort((a, b) => normalizePathForReport(root, a).localeCompare(normalizePathForReport(root, b)));
}

function loadRouteSkillInfo(root: string, cache: Map<string, RouteSkillInfo | null>, skill: string): RouteSkillInfo | null {
  const cached = cache.get(skill);
  if (cached !== undefined) return cached;

  let info: RouteSkillInfo | null = null;
  const skillPath = path.join(root, '.claude', 'skills', skill, 'SKILL.md');
  if (fs.existsSync(skillPath)) {
    const fm = extractFrontmatter(fs.readFileSync(skillPath, 'utf8'));
    if (fm && !isFrontmatterError(fm) && fm.batch === undefined) {
      const routes = fm.routes;
      if (routes && typeof routes === 'object' && !Array.isArray(routes) && Object.keys(routes).length > 0) {
        info = {
          routes: new Map(Object.entries(routes).map(([name, entries]) => [
            name,
            Array.isArray(entries) ? entries.filter((entry): entry is string => typeof entry === 'string') : []
          ]))
        };
      }
    }
  }
  cache.set(skill, info);
  return info;
}

function checkPhaseRoutes(root: string, phases: RoutePhaseRef[], cache: Map<string, RouteSkillInfo | null>): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  for (const phase of phases) {
    const info = loadRouteSkillInfo(root, cache, phase.skill);
    if (info === null) continue;
    if (phase.route === null) {
      findings.push(makeCoverageFinding(root, phase.filePath, 'phase-route-missing', `Phase ${phase.name} lacks route: (skill ${phase.skill} declares routes: ${Array.from(info.routes.keys()).join(', ')})`, null));
    } else if (!info.routes.has(phase.route)) {
      findings.push(makeCoverageFinding(root, phase.filePath, 'phase-route-unknown', `Phase ${phase.name} route ${phase.route} is not a key in skill ${phase.skill} routes: (${Array.from(info.routes.keys()).join(', ')})`, null));
    }
  }
  return findings;
}

const MOCKUP_PUBLISH_ENTRY = 'connectors/publish';

function checkMockupPublicationRoute(root: string, phases: RoutePhaseRef[], cache: Map<string, RouteSkillInfo | null>): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  for (const phase of phases) {
    if (phase.name !== 'lens-client-review' || phase.skill !== 'dev-lens-connector' || phase.route === null) continue;
    const info = loadRouteSkillInfo(root, cache, phase.skill);
    const entries = info === null ? undefined : info.routes.get(phase.route);
    if (entries === undefined) continue;
    if (!entries.includes(MOCKUP_PUBLISH_ENTRY)) {
      findings.push(makeCoverageFinding(root, phase.filePath, 'phase-mockup-route-missing-publish', `Phase ${phase.name} declares route "${phase.route}" whose entries lack ${MOCKUP_PUBLISH_ENTRY}`, null));
    }
  }
  return findings;
}

export function discoverBlueprints(repoRoot: string = defaultRoot()): string[] {
  const root = path.resolve(repoRoot);
  const workspacesRoot = path.join(root, '.claude', 'workspaces');
  if (!fs.existsSync(workspacesRoot)) return [];

  return fs.readdirSync(workspacesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((workspace) => {
      const blueprintsRoot = path.join(workspacesRoot, workspace.name, 'blueprints');
      if (!fs.existsSync(blueprintsRoot)) return [];
      return fs.readdirSync(blueprintsRoot, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
        .filter((entry) => !entry.name.startsWith('_') || entry.name === '_template.md')
        .map((entry) => path.join(blueprintsRoot, entry.name));
    })
    .sort((a, b) => normalizePathForReport(root, a).localeCompare(normalizePathForReport(root, b)));
}

function parseBlueprintCoverageWithFindings(blueprintPath: string, repoRoot: string): ParsedPhaseContractsCoverage {
  const content = fs.readFileSync(blueprintPath, 'utf8');
  return parsePhaseContractsCoverage(blueprintPath, repoRoot, content, readPhaseInfo(content));
}

export function parseBlueprintCoverage(blueprintPath: string, repoRoot: string = defaultRoot()): BlueprintCoverageReport {
  return parseBlueprintCoverageWithFindings(blueprintPath, repoRoot).report;
}

function isEnforcedBy(value: string): value is EnforcedBy {
  return (ENFORCED_BY_VALUES as string[]).includes(value);
}

function isBlocksAtKind(value: string): value is BlocksAtKind {
  return (BLOCKS_AT_KIND_VALUES as string[]).includes(value);
}

function resolveRepoRelative(root: string, value: string): string {
  return path.join(root, normalizeReportPath(value));
}

function pathExists(root: string, value: string): boolean {
  return fs.existsSync(resolveRepoRelative(root, value));
}

function isFrameworkOwnedEvidence(evidence: string): boolean {
  return evidence.startsWith('.claude/') || evidence.startsWith('integrations/');
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return Boolean(value)
    && typeof value === 'object'
    && !Array.isArray(value)
    && Object.values(value as Record<string, unknown>).every((entry) => typeof entry === 'string');
}

function collectScriptPathsFromCommand(command: string): string[] {
  const paths: string[] = [];
  const pathPattern = /\b(?:bun|node)\s+((?:\.claude|integrations)[^\s&]+)/g;
  for (const match of command.matchAll(pathPattern)) {
    paths.push(normalizeReportPath(match[1].replace(/^['"]|['"]$/g, '')));
  }
  return paths;
}

export function reachableScriptNames(scripts: Record<string, string>, rootScript: string): Set<string> {
  const names = new Set<string>();
  const visited = new Set<string>();

  function visit(scriptName: string): void {
    if (visited.has(scriptName)) return;
    visited.add(scriptName);
    const script = scripts[scriptName];
    if (typeof script !== 'string' || script.trim() === '') return;
    names.add(scriptName);

    for (const match of script.matchAll(/\bbun\s+run\b([^&|;]*)/g)) {
      for (const token of match[1].split(/\s+/)) {
        if (token !== '' && !token.startsWith('--')) {
          visit(token);
        }
      }
    }
  }

  visit(rootScript);
  return names;
}

export function collectFrameworkVerifyEvidence(repoRoot: string): Set<string> {
  const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as Record<string, unknown>;
  const scripts = isStringRecord(packageJson.scripts) ? packageJson.scripts : {};
  const evidence = new Set<string>();

  for (const scriptName of reachableScriptNames(scripts, 'framework:verify')) {
    for (const evidencePath of collectScriptPathsFromCommand(scripts[scriptName])) {
      evidence.add(evidencePath);
    }
  }

  return evidence;
}

function checkBlockingRows(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  for (const row of report.blocking) {
    const enforcedBy = row.enforced_by;
    const blocksAtKind = row.blocks_at_kind;
    const evidence = normalizeReportPath(row.evidence);

    if (!isEnforcedBy(enforcedBy)) {
      findings.push(makeCoverageFinding(root, filePath, 'unknown-enforced-by', `Unknown enforced_by value: ${enforcedBy}`, row.sourceLine));
    }
    if (!isBlocksAtKind(blocksAtKind)) {
      findings.push(makeCoverageFinding(root, filePath, 'unknown-blocks-at-kind', `Unknown blocks_at_kind value: ${blocksAtKind}`, row.sourceLine));
    }
    if (isEnforcedBy(enforcedBy) && isBlocksAtKind(blocksAtKind) && !CROSS_CHECK_MATRIX[enforcedBy].blocksAtKinds.includes(blocksAtKind)) {
      findings.push(makeCoverageFinding(root, filePath, 'enforced-by-mismatch', `${enforcedBy} cannot block at ${blocksAtKind}`, row.sourceLine));
    }
    if (!pathExists(root, evidence)) {
      findings.push(makeCoverageFinding(root, filePath, 'evidence-not-on-disk', `Evidence path does not resolve: ${evidence}`, row.sourceLine));
    } else if (isEnforcedBy(enforcedBy) && !CROSS_CHECK_MATRIX[enforcedBy].evidencePredicate(root, evidence)) {
      findings.push(makeCoverageFinding(root, filePath, 'evidence-predicate-fail', `Evidence path does not match ${enforcedBy}: ${evidence}`, row.sourceLine));
    }
    if (isEnforcedBy(enforcedBy) && CANONICAL_EVIDENCE[enforcedBy] !== undefined && evidence !== CANONICAL_EVIDENCE[enforcedBy]) {
      findings.push(makeCoverageFinding(root, filePath, 'non-canonical-canonical-evidence', `Expected canonical evidence ${CANONICAL_EVIDENCE[enforcedBy]}, got ${evidence}`, row.sourceLine));
    }

    findings.push(...checkArtifactPair(root, filePath, row));
  }

  return findings;
}

function checkArtifactPair(root: string, filePath: string, row: BlockingRow): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  const source = normalizeReportPath(row.source_artifact);
  const consumer = normalizeReportPath(row.consumer_artifact);
  const sourceEmpty = source === '';
  const consumerEmpty = consumer === '';
  const sourceSentinel = source === '-';
  const consumerSentinel = consumer === '-';
  const sourceLogical = row.enforced_by === 'test-verify' && LOGICAL_SOURCE_ARTIFACT.test(source);
  const consumerLogical = row.enforced_by === 'test-verify' && LOGICAL_CONSUMER_ARTIFACT.test(consumer);

  if (sourceEmpty) {
    findings.push(makeCoverageFinding(root, filePath, 'empty-artifact-cell', `source_artifact is empty for ${row.id}`, row.sourceLine));
  }
  if (consumerEmpty) {
    findings.push(makeCoverageFinding(root, filePath, 'empty-artifact-cell', `consumer_artifact is empty for ${row.id}`, row.sourceLine));
  }
  if ((sourceSentinel && !consumerSentinel) || (!sourceSentinel && consumerSentinel)) {
    findings.push(makeCoverageFinding(root, filePath, 'paired-artifact-mismatch', `source_artifact and consumer_artifact must both be non-empty paired states for ${row.id}: '-' must pair with '-', otherwise use repo paths or, on test-verify rows, handoff:/runtime: tokens`, row.sourceLine));
  }
  if (!sourceEmpty && !sourceSentinel && !sourceLogical && !pathExists(root, source)) {
    findings.push(makeCoverageFinding(root, filePath, 'unresolved-source-artifact', `source_artifact must be a repo path, '-', or a test-verify handoff: token; does not resolve: ${source}`, row.sourceLine));
  }
  if (!consumerEmpty && !consumerSentinel && !consumerLogical && !pathExists(root, consumer)) {
    findings.push(makeCoverageFinding(root, filePath, 'unresolved-consumer-artifact', `consumer_artifact must be a repo path, '-', or a test-verify runtime: token; does not resolve: ${consumer}`, row.sourceLine));
  }

  return findings;
}

function checkAdvisoryRows(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  for (const row of report.advisory) {
    const reason = row.reason_blocking_not_owned;
    const siblingOwned = /sibling|owner created by issue|P-draft-|I-draft-/i.test(reason);
    if (!siblingOwned) continue;
    if (!/owner created by issue [A-Za-z0-9-]+/.test(reason)) {
      findings.push(makeCoverageFinding(root, filePath, 'sibling-advisory-missing-issue-slug', `Sibling advisory row lacks owner created by issue <slug>: ${row.id}`, row.sourceLine));
    }
    if (!/promotion criterion:/i.test(reason)) {
      findings.push(makeCoverageFinding(root, filePath, 'sibling-advisory-missing-promotion-criterion', `Sibling advisory row lacks promotion criterion: ${row.id}`, row.sourceLine));
    }
  }
  return findings;
}

function checkNoBlockingRows(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  return report.noBlocking
    .filter((row) => row.reason_no_blocking_contract.trim() === '')
    .map((row) => makeCoverageFinding(root, filePath, 'no-blocking-row-missing-reason', `No-blocking row lacks reason for ${row.phase}`, row.sourceLine));
}

function checkParallelBarrierRows(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  const barrierRows = report.blocking.filter((row) => (
    row.enforced_by === 'deterministic-deliverable-verification'
    && row.blocks_at_kind === 'phase'
    && normalizeReportPath(row.evidence) === CANONICAL_EVIDENCE['deterministic-deliverable-verification']
  ));
  const phaseOrder = new Map(report.phases.map((phase, index) => [phase.name, index]));

  function isDownstreamBarrierTarget(phase: BlueprintPhaseInfo, row: BlockingRow): boolean {
    const producerIndex = phaseOrder.get(phase.name);
    const siblingIndex = phase.parallelWith === null ? undefined : phaseOrder.get(phase.parallelWith);
    const targetIndex = phaseOrder.get(row.blocks_at_target);
    return producerIndex !== undefined
      && siblingIndex !== undefined
      && targetIndex !== undefined
      && targetIndex > producerIndex
      && targetIndex > siblingIndex;
  }

  return report.phases
    .filter((phase) => phase.parallelWith !== null && report.phaseNames.has(phase.parallelWith))
    .filter((phase) => !barrierRows.some((left) => (
      left.produced_by === phase.name
      && left.consumed_by === left.blocks_at_target
      && isDownstreamBarrierTarget(phase, left)
      && barrierRows.some((right) => (
        right.produced_by === phase.parallelWith
        && right.consumed_by === left.consumed_by
        && right.blocks_at_target === left.blocks_at_target
        && right.consumed_by === right.blocks_at_target
      ))
    )))
    .map((phase) => makeCoverageFinding(
      root,
      filePath,
      'parallel-barrier-missing',
      `parallel-with phase ${phase.name} lacks paired deterministic-deliverable-verification barrier rows with ${phase.parallelWith}`,
      null
    ));
}

function checkDuplicateFailureCodes(root: string, rows: Array<{ filePath: string; row: BlockingRow }>): CoverageFinding[] {
  const seen = new Map<string, { filePath: string; row: BlockingRow }>();
  const findings: CoverageFinding[] = [];

  for (const entry of rows) {
    const code = entry.row.failure_code;
    const previous = seen.get(code);
    if (previous) {
      findings.push(makeCoverageFinding(root, entry.filePath, 'duplicate-failure-code', `Duplicate failure_code ${code}; first seen in ${normalizePathForReport(root, previous.filePath)}:${previous.row.sourceLine}`, entry.row.sourceLine));
    } else {
      seen.set(code, entry);
    }
  }

  return findings;
}

export function runBlueprintCoverageChecks(repoRoot: string = defaultRoot()): CoverageFinding[] {
  const root = path.resolve(repoRoot);
  const routeCache = new Map<string, RouteSkillInfo | null>();
  const parsed = discoverBlueprints(root).map((blueprintPath) => {
    const content = fs.readFileSync(blueprintPath, 'utf8');
    return {
      filePath: blueprintPath,
      parsed: parsePhaseContractsCoverage(blueprintPath, root, content, readPhaseInfo(content)),
      routePhases: readRoutePhases(blueprintPath, content)
    };
  });
  const routePhases = [
    ...parsed.flatMap((entry) => entry.routePhases),
    ...discoverExtensionManifests(root).flatMap((manifestPath) => readExtensionManifestPhases(manifestPath))
  ];
  const allBlockingRows = parsed.flatMap((entry) => (
    entry.parsed.report.blocking.map((row) => ({ filePath: entry.filePath, row }))
  ));

  const findings = parsed.flatMap((entry) => [
    ...entry.parsed.findings,
    ...runPhaseContractsCoverageChecks(root, entry.filePath, entry.parsed.report),
    ...checkBlockingRows(root, entry.filePath, entry.parsed.report),
    ...checkAdvisoryRows(root, entry.filePath, entry.parsed.report),
    ...checkNoBlockingRows(root, entry.filePath, entry.parsed.report),
    ...checkParallelBarrierRows(root, entry.filePath, entry.parsed.report)
  ]);
  findings.push(...checkPhaseRoutes(root, routePhases, routeCache));
  findings.push(...checkMockupPublicationRoute(root, routePhases, routeCache));
  findings.push(...checkDuplicateFailureCodes(root, allBlockingRows));
  return findings.sort((a, b) => (
    a.path.localeCompare(b.path)
    || (a.line || 0) - (b.line || 0)
    || a.kind.localeCompare(b.kind)
    || a.message.localeCompare(b.message)
  ));
}

// Byte-exact freshness of the committed log-facts contract mirror: the renderer in
// hooks/infrastructure/log-facts.ts is the source, the doc under skills/_shared is
// the committed copy writers read. Exported so tests can point the check at a
// tampered copy without mutating the repo.
// Prevents writers following a committed contract doc that no longer matches
// the renderer the log reader enforces. Accepts a renderer change committed
// together with the regenerated doc.
export function checkLogFactsContractFreshness(docPath: string): { stale: boolean; firstDiffLine: number | null } {
  const expected = renderLogFactsContract();
  const committed = fs.existsSync(docPath) ? fs.readFileSync(docPath, 'utf8') : '';
  const stale = committed !== expected;
  return { stale, firstDiffLine: stale ? firstDiffLine(committed, expected) : null };
}

type VerifyOverrides = { effortOracle?: Record<string, ExpectedAssignment>; operatorList?: Record<string, Effort>; operator29List?: Record<string, { model: ExpectedModel; effort: Effort }>; operator1007List?: Record<string, { model: ExpectedModel; effort: Effort }> };

type SkillFrontmatterGroups = { 'skill-frontmatter': string[]; 'verification-gate': string[]; 'effort-oracle': string[] };

type DetailedContractsReport = { report: ContractsReport; skillFrontmatterGroups: SkillFrontmatterGroups };

export function verifyContracts(repoRoot: string = defaultRoot(), overrides?: VerifyOverrides): ContractsReport {
  return verifyContractsDetailed(repoRoot, overrides).report;
}

// The skill-dependencies staleness check prevents handoff drafting and
// handoff-resolver reading required inputs and canonical paths from a
// skill-dependencies.yaml that no longer matches the skills. Accepts a file
// that differs only in its generated # header or last_updated line.
function verifyContractsDetailed(repoRoot: string, overrides?: VerifyOverrides): DetailedContractsReport {
  const root = path.resolve(repoRoot);
  const depsPath = path.join(root, '.claude', 'workflow', 'skill-dependencies.yaml');
  const logFactsDocPath = path.join(root, '.claude', 'skills', '_shared', 'log-facts-contract.md');
  const logFactsContract = checkLogFactsContractFreshness(logFactsDocPath);
  const coverageFindings = runBlueprintCoverageChecks(root);
  const skillFrontmatterGroups: SkillFrontmatterGroups = {
    'skill-frontmatter': collectSkillFrontmatterFindings(root),
    'verification-gate': collectVerificationGateFindings(root),
    'effort-oracle': collectEffortOracleFindings(root, overrides?.effortOracle, overrides?.operatorList, overrides?.operator29List, overrides?.operator1007List)
  };
  const skillFrontmatter: string[] = [
    ...skillFrontmatterGroups['skill-frontmatter'],
    ...skillFrontmatterGroups['verification-gate'],
    ...skillFrontmatterGroups['effort-oracle']
  ];

  const handoffInputDeclarations = collectHandoffInputDeclarations(root);

  if (!fs.existsSync(depsPath)) {
    return { skillFrontmatterGroups, report: {
      skillDependencies: { skipped: true, stale: false, firstDiffLine: null },
      logFactsContract,
      subroutineWarnings: [],
      handoffInputDeclarations,
      singularReferenceHits: [],
      skillFrontmatter,
      coverageFindings
    } };
  }

  const committedContent = fs.readFileSync(depsPath, 'utf8');
  const existingDeps = loadExistingDeps(committedContent);
  const { contracts } = collectSkillContracts();
  const expectedYaml = generateYaml(contracts, existingDeps);
  const normalizedCommitted = normalizeForComparison(stripGeneratedHeader(committedContent));
  const normalizedExpected = normalizeForComparison(expectedYaml);
  const stale = normalizedCommitted !== normalizedExpected;

  return { skillFrontmatterGroups, report: {
    skillDependencies: {
      skipped: false,
      stale,
      firstDiffLine: stale ? firstDiffLine(normalizedCommitted, normalizedExpected) : null
    },
    logFactsContract,
    subroutineWarnings: collectSubroutineConformanceWarnings(root),
    handoffInputDeclarations,
    singularReferenceHits: collectLiveSingularSubroutineReferences(root),
    skillFrontmatter,
    coverageFindings
  } };
}

export function toExitCode(report: ContractsReport): number {
  if (report.skillDependencies.stale) return 1;
  if (report.logFactsContract.stale) return 1;
  if (report.handoffInputDeclarations.length > 0) return 1;
  if (report.singularReferenceHits.length > 0) return 1;
  if (report.skillFrontmatter.length > 0) return 1;
  if (report.coverageFindings.length > 0) return 1;
  return 0;
}

export function renderCoverageFinding(finding: CoverageFinding): string {
  return ` - ${finding.path}${finding.line === null ? '' : `:${finding.line}`} [${finding.kind}] ${finding.message}`;
}

type FindingRef = { kind: string; file: string | null };

function fileBeforeColon(finding: string): string | null {
  const index: number = finding.indexOf(': ');
  return index === -1 ? null : finding.slice(0, index);
}

function findingRefs({ report, skillFrontmatterGroups }: DetailedContractsReport): FindingRef[] {
  const tagged = (kind: string, findings: string[]): FindingRef[] => findings.map((finding) => ({ kind, file: fileBeforeColon(finding) }));
  return [
    ...report.coverageFindings.map((finding) => ({ kind: finding.kind, file: finding.path })),
    ...Object.entries(skillFrontmatterGroups).flatMap(([kind, findings]) => tagged(kind, findings)),
    ...tagged('handoff-input-declaration', report.handoffInputDeclarations),
    ...report.singularReferenceHits.map((file) => ({ kind: 'singular-subroutine-reference', file })),
    ...(report.skillDependencies.stale ? [{ kind: 'skill-dependencies-stale', file: '.claude/workflow/skill-dependencies.yaml' }] : []),
    ...(report.logFactsContract.stale ? [{ kind: 'log-facts-contract-stale', file: '.claude/skills/_shared/log-facts-contract.md' }] : [])
  ];
}

function printLedgerFailure(ledgerPath: string | null, error: string): void {
  console.error(`contracts: ledger write failed path=${ledgerPath ?? 'unresolved'} error=${error}`);
}

function appendFindingLines(root: string, refs: FindingRef[]): void {
  if (refs.length === 0) return;
  const head = spawnSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' });
  if (head.error || head.status !== 0) {
    printLedgerFailure(null, head.error?.message ?? `git rev-parse HEAD exited ${head.status}: ${head.stderr.trim()}`);
    return;
  }
  const sha: string = head.stdout.trim();
  for (const ref of refs) {
    const entry: LedgerEntry = { source: 'contracts-verify', kind: ref.kind, file: ref.file, sha };
    const write = appendLedgerLine(root, entry);
    if (!write.ok) printLedgerFailure(write.path, write.error);
  }
}

function readRootArg(argv: string[]): string {
  const index: number = argv.indexOf('--root');
  if (index === -1) return defaultRoot();
  const value: string | undefined = argv[index + 1];
  if (value === undefined) throw new Error('contracts: --root requires a directory argument');
  return path.resolve(value);
}

function runCli(): void {
  const root: string = readRootArg(process.argv);
  const detailed = verifyContractsDetailed(root);
  const report = detailed.report;
  const exitCode = toExitCode(report);
  appendFindingLines(root, findingRefs(detailed));

  if (report.skillDependencies.skipped && exitCode === 0) {
    console.log('contracts: verify skipped (skill-dependencies.yaml not found)');
    process.exit(0);
  }

  if (report.skillDependencies.stale) {
    console.error('contracts: verify failed - skill-dependencies.yaml is stale');
    if (report.skillDependencies.firstDiffLine !== null) {
      console.error(`First differing normalized line: ${report.skillDependencies.firstDiffLine}`);
    }
    console.error('Run: bun run generate:deps');
  }

  if (report.logFactsContract.stale) {
    console.error('contracts: verify failed - skills/_shared/log-facts-contract.md is stale');
    if (report.logFactsContract.firstDiffLine !== null) {
      console.error(`First differing line: ${report.logFactsContract.firstDiffLine}`);
    }
    console.error('Regenerate: write renderLogFactsContract() from .claude/hooks/infrastructure/log-facts.ts to .claude/skills/_shared/log-facts-contract.md');
  }

  if (report.handoffInputDeclarations.length > 0) {
    console.error('contracts: verify failed - subroutines declaring handoff as an input');
    for (const declaration of report.handoffInputDeclarations) {
      console.error(` - ${declaration}`);
    }
  }

  if (report.singularReferenceHits.length > 0) {
    console.error('contracts: verify failed - live singular subroutine references remain');
    for (const hit of report.singularReferenceHits) {
      console.error(` - ${hit}`);
    }
  }

  if (report.skillFrontmatter.length > 0) {
    console.error('contracts: verify failed - skill frontmatter findings');
    for (const finding of report.skillFrontmatter) {
      console.error(` - ${finding}`);
    }
  }

  if (report.coverageFindings.length > 0) {
    console.error('contracts: verify failed - phase-boundary contract coverage findings');
    for (const finding of report.coverageFindings) {
      console.error(renderCoverageFinding(finding));
    }
  }

  if (exitCode === 0) {
    for (const warning of report.subroutineWarnings) {
      process.stderr.write(`contracts: warn - ${warning}\n`);
    }
    console.log('contracts: ok');
  }

  process.exit(exitCode);
}

if (require.main === module) {
  runCli();
}
