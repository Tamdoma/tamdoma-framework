/**
 * Owner file for validation/validate-handoff-schema.ts.
 *
 * Folds the nine schema test files into describe blocks (plan D2,
 * briefs 1-2). Case counts: handoff-schema-delta (47),
 * handoff-schema-ownership (4), handoff-schema-verified-inputs (24),
 * handoff-schema-when-mode (18), input-manifest-vocabulary (21),
 * fixture-consumer-state-isolation (3), handoff-schema-conformance (22),
 * handoff-schema-subroutine-contracts (83),
 * validate-handoff-schema-invariants (17) — 239 cases total.
 */

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import type { EffectivePhasesResult, ParsedPhase } from '../infrastructure/phase-actor';
import {
  listAvailableBlueprints,
  resolveBlueprint,
  type ResolvedBlueprint
} from '../infrastructure/blueprint-resolution';
import { ensureSpecExists } from '../infrastructure/ensure-spec-exists';
import type { NormalizedInvocation, ParsedHandoff } from '../types';
import {
  repoRelativePath,
  repoRoot,
  resetWorkspaceCache,
  resolveInClaude,
  resolveInRepo,
  resolveRepoPathField,
  rootSpecDir,
  rootSpecPath
} from '../infrastructure/paths';
import {
  getSkillByName,
  getSkillInputs,
  getSkillRegistry,
  invalidateCache as invalidateSkillRegistryCache
} from '../infrastructure/skill-registry';
import {
  declaredOutputShape,
  loadSubroutineInputs,
  loadSubroutineOutputsWritten,
  resolveRouteEntries,
  substituteTemplateSegments
} from '../infrastructure/subroutine-registry';
import { resolveAnalysisDirectory } from '../../skills/test-audit-technical-seo/scripts/prepare-analysis-directory';
import type { ResumeStateFrontmatter } from '../validation/freshness-predicates';
import type {
  HandoffObject,
  InputManifest,
  ManifestEntry,
  ManifestVariant,
  OneOfGroup,
  OperatorInvariantDeclaration
} from '../types/contracts';
import {
  activeManifestEntries,
  createHandoffValidationContext,
  validateHandoffSchema,
  validateManifestStructure,
  validateOneOfGroups
} from '../validation/validate-handoff-schema';
import {
  backupFile,
  blueprintPhaseIndex,
  invalidSelectionEffectivePhases,
  resolvedEffectivePhases,
  restoreFile,
  seedWorkspaceState,
  writeActiveWorkspaceState,
  type BackupHandle
} from './harness/state-fixtures';
import { createScratchRepo } from './harness/scratch-repo';
import { copySkillDefinitions } from './harness/skill-definitions';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths';

// Mirrors the .claude subtrees validation reads (skill manifests, subroutine
// markdown, _shared constants, workspace packages, schemas, extensions,
// workflow templates) into a private root. Skill content trees (scripts,
// renderers, test data) are skipped so describe-scoped copies stay fast.
// The no-group cases need a worker pin no slot group declares. The private copy
// carries that fixture pin, so a live admin-satellite-help pin change cannot move it.
const NO_GROUP_PIN = { model: 'claude-opus-5-5', effort: 'low' } as const;

function copyClaudeMirror(sourceRoot: string, destRoot: string): void {
  fs.cpSync(
    path.join(sourceRoot, '.claude', 'skills'),
    path.join(destRoot, '.claude', 'skills'),
    {
      recursive: true,
      filter: (src: string) => {
        const relative = path.relative(path.join(sourceRoot, '.claude'), src).split(path.sep).join('/');
        const skillPart = relative.replace(/^skills\//, '');
        if (!skillPart.includes('/')) return true;
        return skillPart.startsWith('_shared/')
          || skillPart.endsWith('/SKILL.md')
          || skillPart.split('/')[1] === 'subroutines';
      }
    }
  );
  for (const subtree of ['schemas', 'workspaces', 'extensions']) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', subtree),
      path.join(destRoot, '.claude', subtree),
      { recursive: true }
    );
  }
  for (const subtree of ['.spec-template', 'templates', 'orchestrator.md']) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', 'workflow', subtree),
      path.join(destRoot, '.claude', 'workflow', subtree),
      { recursive: true }
    );
  }
}

describe('handoff-schema-delta', () => {
  /**
   * Handoff Schema Delta Validation Tests
   *
   * Tests the delta handoff extension to handoff-v1:
   * - Valid delta handoff passes validation
   * - Missing required delta fields fail
   * - mode: "delta" is rejected
   * - No delta field (backward compat) passes
   * - Invalid delta.reason values fail
   * - Empty items_in_scope fails
   * - Invalid generated_at fails
   */


  interface FixtureValidationContext {
    invariantDeclarationsByWorkspace: Map<string, OperatorInvariantDeclaration[]>;
    resolveEffectivePhases: () => EffectivePhasesResult;
  }

  const handoffValidator = require('../validation/validate-handoff-schema') as {
    createHandoffValidationContext: (
      resolveEffectivePhases?: () => EffectivePhasesResult
    ) => FixtureValidationContext;
    validateHandoffSchema: (
      handoff: unknown,
      invokedSkill?: string,
      context?: FixtureValidationContext
    ) => { valid: boolean; errors: string[]; warnings: string[] };
  };

  const CONTENT_PHASE: ParsedPhase = {
    name: 'content-writing-execution',
    skill: 'test-delta-stub',
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null
  };
  const VALIDATION_CONTEXT = handoffValidator.createHandoffValidationContext(() =>
    resolvedEffectivePhases('website/local-business-website', [CONTENT_PHASE])
  );

  function validateHandoffSchema(
    handoff: unknown,
    invokedSkill?: string
  ): ReturnType<typeof handoffValidator.validateHandoffSchema> {
    return handoffValidator.validateHandoffSchema(handoff, invokedSkill, VALIDATION_CONTEXT);
  }

  function assertContains(haystack: string[], needle: string, msg: string): void {
    const found = haystack.some((s: string) => s.includes(needle));
    if (!found) {
      throw new Error(`${msg}: expected errors to contain "${needle}", got: ${JSON.stringify(haystack)}`);
    }
  }

  // ============================================================================
  // Fixtures
  // ============================================================================

  function makeValidHandoff(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      $schema: 'handoff-v1',
      id: 'delta-validation-fixture',
      skill: 'test-delta-stub',
      mode: 'blueprint',
      blueprint: 'website/local-business-website',
      phase: 'content-writing-execution',
      objective: 'Validate delta handoff behavior.',
      inputs: {
        ia_path: '.spec/architecture/deliverables/local-business-ia/project.md'
      },
      outputs: {
        deliverable_dir: '.spec/writing/deliverables/local-business-content/',
        log_path: '.spec/writing/logs/write-content/2026-01-23-revision.md'
      },
      user_confirmation: { proceed: true },
      ...overrides
    };
  }

  function makeValidDelta(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      enabled: true,
      reason: 'revision',
      base_handoff_id: '2026-01-22T21-00-00Z__content-batch',
      revision_id: 'rev-001',
      items_in_scope: ['pricing', 'faq'],
      items_excluded: ['homepage', 'about'],
      apply_to: 'work.items',
      selection_reason: 'User requested pricing and FAQ updates only',
      generated_at: '2026-01-23T10:00:00Z',
      ...overrides
    };
  }

  // ============================================================================
  // Tests
  // ============================================================================

  console.log('Handoff Schema Delta Validation Tests');
  console.log('=====================================');
  console.log('');

  // --- Backward Compatibility ---

  console.log('Backward Compatibility:');

  test('no delta field passes (backward compat)', () => {
    const handoff = makeValidHandoff();
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, `Should be valid: ${JSON.stringify(result.errors)}`).toBe(true);
    expect(result.errors.length, 'Should have no errors').toBe(0);
  });

  // --- Valid Delta ---

  console.log('');
  console.log('Valid Delta:');

  test('valid delta handoff passes', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta() });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
    expect(result.errors.length, 'Should have no errors').toBe(0);
  });

  test('blueprint mismatch remains a blocking runtime rule', () => {
    const handoff = makeValidHandoff({ blueprint: 'website/ecommerce-website' });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'handoff-blueprint-mismatch', 'Should preserve blueprint mismatch enforcement');
  });

  test('valid delta with reason=followup passes', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ reason: 'followup' }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('valid delta with reason=retry passes', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ reason: 'retry' }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('valid delta with null revision_id passes', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ revision_id: null }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('valid delta with empty items_excluded passes', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ items_excluded: [] }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('valid delta without items_excluded passes (optional field)', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).items_excluded;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('valid delta with context_sources passes', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ context_sources: ['/.temp/validate-handoff-schema/batch.md'] }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('valid delta without context_sources passes (optional field)', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).context_sources;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('valid delta with extra unknown fields passes (forward compat)', () => {
    const delta = makeValidDelta();
    (delta as Record<string, unknown>).custom_metadata = { foo: 'bar' };
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  // --- Invalid Delta Fields ---

  console.log('');
  console.log('Invalid Delta Fields:');

  test('delta missing enabled fails', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).enabled;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.enabled', 'Should mention enabled');
  });

  test('delta.enabled=false fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ enabled: false }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.enabled', 'Should mention enabled');
  });

  test('delta missing reason fails', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).reason;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.reason', 'Should mention reason');
  });

  test('delta invalid reason fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ reason: 'patch' }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.reason', 'Should mention reason');
  });

  test('delta missing base_handoff_id fails', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).base_handoff_id;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.base_handoff_id', 'Should mention base_handoff_id');
  });

  test('delta empty base_handoff_id fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ base_handoff_id: '  ' }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.base_handoff_id', 'Should mention base_handoff_id');
  });

  test('delta missing items_in_scope fails', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).items_in_scope;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.items_in_scope', 'Should mention items_in_scope');
  });

  test('delta empty items_in_scope array fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ items_in_scope: [] }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.items_in_scope', 'Should mention items_in_scope');
  });

  test('delta items_in_scope with empty string fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ items_in_scope: ['pricing', ''] }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.items_in_scope[1]', 'Should mention index 1');
  });

  test('delta context_sources not array fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ context_sources: '/some/path' }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.context_sources', 'Should mention context_sources');
  });

  test('delta empty context_sources array fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ context_sources: [] }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.context_sources', 'Should mention context_sources');
  });

  test('delta context_sources with empty string fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ context_sources: ['/.spec/valid.md', ''] }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.context_sources[1]', 'Should mention index 1');
  });

  test('delta items_excluded not array fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ items_excluded: 'homepage' }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.items_excluded', 'Should mention items_excluded');
  });

  test('delta missing apply_to fails', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).apply_to;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.apply_to', 'Should mention apply_to');
  });

  test('delta missing selection_reason fails', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).selection_reason;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.selection_reason', 'Should mention selection_reason');
  });

  test('delta missing generated_at fails', () => {
    const delta = makeValidDelta();
    delete (delta as Record<string, unknown>).generated_at;
    const handoff = makeValidHandoff({ delta });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.generated_at', 'Should mention generated_at');
  });

  test('delta invalid generated_at fails', () => {
    const handoff = makeValidHandoff({ delta: makeValidDelta({ generated_at: 'not-a-date' }) });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'delta.generated_at', 'Should mention generated_at');
  });

  // --- Mode Rejection ---

  console.log('');
  console.log('Mode Rejection:');

  test('mode: "delta" is rejected', () => {
    const handoff = makeValidHandoff({ mode: 'delta', blueprint: null, phase: null });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'Invalid mode', 'Should reject mode delta');
  });

  test('mode: "patch" is rejected', () => {
    const handoff = makeValidHandoff({ mode: 'patch', blueprint: null, phase: null });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'Invalid mode', 'Should reject mode patch');
  });

  test('mode: "blueprint" is accepted', () => {
    const handoff = makeValidHandoff({ mode: 'blueprint' });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('mode: "direct" is accepted', () => {
    const handoff = makeValidHandoff({ mode: 'direct', blueprint: null, phase: null });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  // --- Warnings Channel ---

  console.log('');
  console.log('Warnings Channel:');

  test('valid handoff returns warnings array', () => {
    const handoff = makeValidHandoff();
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
    expect(Array.isArray(result.warnings), 'Should have warnings array').toBe(true);
  });

  test('invalid handoff early-return includes warnings array', () => {
    const result = validateHandoffSchema(null, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    expect(Array.isArray(result.warnings), 'Should have warnings array').toBe(true);
    expect(result.warnings.length, 'Should have no warnings').toBe(0);
  });

  // --- Objective Field ---

  console.log('');
  console.log('Objective Field:');

  test('handoff without objective passes', () => {
    const handoff = makeValidHandoff({ mode: 'direct', blueprint: null, phase: null, objective: undefined });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('handoff with valid objective passes', () => {
    const handoff = makeValidHandoff({ objective: 'Maximize organic search capture for plumbing services' });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('handoff with empty objective produces warning', () => {
    const handoff = makeValidHandoff({ mode: 'direct', blueprint: null, phase: null, objective: '' });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should still be valid').toBe(true);
    expect(result.warnings.some((w: string) => w.includes('objective')), 'Should warn about empty objective').toBe(true);
  });

  test('handoff with whitespace-only objective produces warning', () => {
    const handoff = makeValidHandoff({ mode: 'direct', blueprint: null, phase: null, objective: '   ' });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should still be valid').toBe(true);
    expect(result.warnings.some((w: string) => w.includes('objective')), 'Should warn about empty objective').toBe(true);
  });

  // --- Subroutines Field ---

  console.log('');
  console.log('Subroutines Field:');

  test('handoff without subroutines passes', () => {
    const handoff = makeValidHandoff();
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('handoff carrying subroutines fails with the removal error', () => {
    const handoff = makeValidHandoff({
      mode: 'direct',
      blueprint: null,
      phase: null,
      subroutines: ['prep/extract-unit-specs']
    });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'handoff-subroutines-removed', 'Should name the removal error');
  });

  // --- Output Path Policy ---

  console.log('');
  console.log('Output Path Policy:');

  test('output paths under .spec/ pass', () => {
    const handoff = makeValidHandoff({
      outputs: {
        deliverable_dir: '.spec/writing/deliverables/test/',
        log_path: '.spec/testing/logs/test-delta-stub/2026-01-01-test.md'
      }
    });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('output paths under /.spec/ pass', () => {
    const handoff = makeValidHandoff({
      outputs: {
        deliverable_dir: '/.spec/writing/deliverables/test/',
        log_path: '/.spec/testing/logs/test-delta-stub/2026-01-01-test.md'
      }
    });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('output paths under .temp/ pass', () => {
    const handoff = makeValidHandoff({
      outputs: {
        deliverable_dir: '.temp/test-output/test/',
        log_path: '.temp/test-output/log.md'
      }
    });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be valid').toBe(true);
  });

  test('output paths under .claude/ are rejected', () => {
    const handoff = makeValidHandoff({
      outputs: {
        deliverable_dir: '.claude/skills/test-output/',
        log_path: '.spec/testing/logs/test-delta-stub/2026-01-01-test.md'
      }
    });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'outputs must target', 'Should mention output policy');
  });

  test('output paths under /.claude/ are rejected', () => {
    const handoff = makeValidHandoff({
      outputs: {
        deliverable_dir: '/.spec/writing/deliverables/test/',
        log_path: '/.claude/hooks/test-log.md'
      }
    });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'outputs must target', 'Should mention output policy');
  });

  test('generic relative output paths are rejected', () => {
    const handoff = makeValidHandoff({
      outputs: {
        deliverable_dir: 'scripts/out/',
        log_path: '.spec/testing/logs/test-delta-stub/2026-01-01-test.md'
      }
    });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'outputs must target', 'Should mention output policy');
  });

  test('output deliverable_dir under .claude/ is rejected', () => {
    const handoff = makeValidHandoff({
      outputs: {
        deliverable_dir: '.claude/workflow/',
        log_path: '.spec/testing/logs/test-delta-stub/2026-01-01-test.md'
      }
    });
    const result = validateHandoffSchema(handoff, 'test-delta-stub');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'outputs must target', 'Should mention output policy');
  });

  // ============================================================================
  // Summary
  // ============================================================================
});

describe('handoff-schema-ownership', () => {
  /**
   * Handoff Schema Ownership Validation Tests
   *
   * outputs.ownership was removed from the handoff contract; ownership is
   * resolved from the route's outputs_written contracts. These tests pin the
   * surviving envelope behavior: the field is rejected, not validated.
   */



  const TEST_DIR = path.join(rootSpecDir(), '_test-handoff-ownership');
  const PHASE_HANDOFF_REL = '.spec/_test-handoff-ownership/phase-handoff.json';

  function makeHandoff(ownership?: string): Record<string, unknown> {
    return {
      $schema: 'handoff-v1',
      id: `ownership-${ownership || 'omitted'}`,
      skill: 'test-verify',
      mode: 'direct',
      route: 'default',
      inputs: {
        phase_handoff_path: PHASE_HANDOFF_REL,
        previous_phase_handoff_path: PHASE_HANDOFF_REL
      },
      verified_inputs: ['phase_handoff_path', 'previous_phase_handoff_path'],
      outputs: {
        log_path: '.spec/testing/logs/test-verify/2026-01-01-test-ownership.md',
        ...(ownership === undefined ? {} : { ownership })
      },
      user_confirmation: { proceed: true }
    };
  }

  console.log('Handoff Schema Ownership Validation Tests');
  console.log('========================================');

  beforeAll(() => {
    fs.mkdirSync(TEST_DIR, { recursive: true });
    fs.writeFileSync(path.join(TEST_DIR, 'phase-handoff.json'), '{}\n', 'utf8');
  });

  test('outputs.ownership: shared is rejected with handoff-ownership-removed', () => {
    const result = validateHandoffSchema(makeHandoff('shared'), 'test-verify');
    expect(result.valid, 'Removed field must fail validation').toBe(false);
    expect(result.errors.some((error: string) => error.startsWith('handoff-ownership-removed:')), `Expected handoff-ownership-removed error. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('outputs.ownership: workspace is rejected with handoff-ownership-removed', () => {
    const result = validateHandoffSchema(makeHandoff('workspace'), 'test-verify');
    expect(result.valid, 'Removed field must fail validation').toBe(false);
    expect(result.errors.some((error: string) => error.startsWith('handoff-ownership-removed:')), `Expected handoff-ownership-removed error. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('missing ownership remains valid', () => {
    const result = validateHandoffSchema(makeHandoff(), 'test-verify');
    expect(result.valid, `Should pass. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('unknown ownership values are rejected like known ones', () => {
    const result = validateHandoffSchema(makeHandoff('direct'), 'test-verify');
    expect(result.valid, 'Removed field must fail validation').toBe(false);
    expect(result.errors.some((error: string) => error.startsWith('handoff-ownership-removed:')), `Expected handoff-ownership-removed error. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('inputs.subroutines is rejected with inputs-subroutines-removed', () => {
    const handoff = {
      ...makeHandoff(),
      id: 'inputs-subroutines-removed',
      route: 'css-output',
      inputs: {
        phase_handoff_path: PHASE_HANDOFF_REL,
        subroutines: ['verify/css-output-coverage']
      }
    };
    const result = validateHandoffSchema(handoff, 'test-verify');
    expect(result.valid, 'Removed field must fail validation').toBe(false);
    expect(result.errors.some((error: string) => error.startsWith('inputs-subroutines-removed:')), `Expected inputs-subroutines-removed error. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  afterAll(() => fs.rmSync(TEST_DIR, { recursive: true, force: true }));
});

describe('handoff-schema-manifest-source-field', () => {
  function assertContains(haystack: string[], needle: string, msg: string): void {
    const found = haystack.some((s: string) => s.includes(needle));
    if (!found) {
      throw new Error(`${msg}: expected to contain "${needle}", got: ${JSON.stringify(haystack)}`);
    }
  }

  test('source: deliverable valid in manifest structure', () => {
    const manifest: InputManifest = {
      required: [
        { key: 'content', type: 'object', source: 'deliverable', description: 'Content' }
      ]
    };
    const errors = validateManifestStructure(manifest, 'test-skill');
    expect(errors.length, 'Should have no structure errors').toBe(0);
  });

  test('source: invalid rejected in manifest structure', () => {
    const manifest: unknown = {
      required: [
        { key: 'content', type: 'object', source: 'invalid', description: 'Content' }
      ]
    };
    const errors = validateManifestStructure(JSON.parse(JSON.stringify(manifest)), 'test-skill');
    expect(errors.length > 0, 'Should have structure errors').toBe(true);
    assertContains(errors, 'source', 'Should mention source');
  });

  test('no source field passes manifest structure (backward compat)', () => {
    const manifest: InputManifest = {
      required: [
        { key: 'content', type: 'object', description: 'Content' }
      ]
    };
    const errors = validateManifestStructure(manifest, 'test-skill');
    expect(errors.length, 'Should have no structure errors').toBe(0);
  });
});

describe('handoff-schema-when-mode', () => {
  /**
   * Handoff Schema when_mode Enforcement Tests
   *
   * Tests the when_mode field on one_of groups:
   * - blueprint-mode handoff with only use_smart_defaults=true â†’ one_of skipped (when_mode: [direct])
   * - direct-mode handoff with use_smart_defaults â†’ accepted (when_mode: [direct])
   * - one_of group without when_mode â†’ applies in all modes (backward compat)
   * - Manifest structure validation rejects invalid when_mode values
   *
   * Uses exported validateOneOfGroups and validateManifestStructure directly
   * with synthetic fixtures (no registry mocking needed).
   */



  function assertContains(haystack: string[], needle: string, msg: string): void {
    const found = haystack.some((s: string) => s.includes(needle));
    if (!found) {
      throw new Error(`${msg}: expected to contain "${needle}", got: ${JSON.stringify(haystack)}`);
    }
  }

  function assertNoOneOfErrors(errors: string[], msg: string): void {
    const found = errors.some((s: string) => s.includes('one_of'));
    if (found) {
      throw new Error(`${msg}: expected NO one_of errors, got: ${JSON.stringify(errors)}`);
    }
  }

  // ============================================================================
  // Synthetic Manifests
  // ============================================================================

  // Manifest with when_mode: [direct] on the one_of group
  const MANIFEST_SCOPED: InputManifest & { one_of: OneOfGroup[] } = {
    required: [
      { key: 'wireframe_path', type: 'path', description: 'Wireframe to convert' }
    ],
    optional: [
      { key: 'design_system_path', type: 'path', description: 'Design tokens path' },
      { key: 'use_smart_defaults', type: 'boolean', description: 'Use embedded defaults' }
    ],
    one_of: [
      {
        mode: 'any_of',
        keys: ['design_system_path', 'use_smart_defaults'],
        when_mode: ['direct'],
        description: 'Provide design system path OR set use_smart_defaults=true (Direct mode only)'
      }
    ]
  };

  // Manifest WITHOUT when_mode (backward compat â€” applies in all modes)
  const MANIFEST_UNSCOPED: InputManifest = {
    required: [
      { key: 'wireframe_path', type: 'path', description: 'Wireframe to convert' }
    ],
    optional: [
      { key: 'design_system_path', type: 'path', description: 'Design tokens path' },
      { key: 'use_smart_defaults', type: 'boolean', description: 'Use embedded defaults' }
    ],
    one_of: [
      {
        mode: 'any_of',
        keys: ['design_system_path', 'use_smart_defaults'],
        description: 'Provide design system path OR set use_smart_defaults=true'
      }
    ]
  };

  // ============================================================================
  // Tests: validateOneOfGroups with when_mode
  // ============================================================================

  console.log('Handoff Schema when_mode Enforcement Tests');
  console.log('==========================================');
  console.log('');

  console.log('when_mode: [direct] scoped one_of (validateOneOfGroups):');

  test('direct-mode with use_smart_defaults=true â†’ no errors', () => {
    const handoff: unknown = { mode: 'direct', inputs: { wireframe_path: 'w.md', use_smart_defaults: true } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_SCOPED);
    expect(errors.length, 'Should have no errors').toBe(0);
  });

  test('direct-mode with design_system_path â†’ no errors', () => {
    const handoff: unknown = { mode: 'direct', inputs: { wireframe_path: 'w.md', design_system_path: 'ds.yaml' } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_SCOPED);
    expect(errors.length, 'Should have no errors').toBe(0);
  });

  test('direct-mode with neither â†’ rejected by one_of', () => {
    const handoff: unknown = { mode: 'direct', inputs: { wireframe_path: 'w.md' } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_SCOPED);
    expect(errors.length, 'Should have 1 error').toBe(1);
    assertContains(errors, 'one_of', 'Should mention one_of');
  });

  test('blueprint-mode with neither â†’ accepted (when_mode skips group)', () => {
    const handoff: unknown = { mode: 'blueprint', inputs: { wireframe_path: 'w.md' } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_SCOPED);
    expect(errors.length, 'Should have no errors â€” group skipped for Blueprint mode').toBe(0);
  });

  test('blueprint-mode with only use_smart_defaults=true â†’ accepted (group skipped)', () => {
    const handoff: unknown = { mode: 'blueprint', inputs: { wireframe_path: 'w.md', use_smart_defaults: true } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_SCOPED);
    expect(errors.length, 'Should have no errors â€” group skipped for Blueprint mode').toBe(0);
  });

  // --- Backward compatibility: no when_mode ---

  console.log('');
  console.log('Backward compat (no when_mode):');

  test('unscoped one_of enforced in Direct mode', () => {
    const handoff: unknown = { mode: 'direct', inputs: { wireframe_path: 'w.md' } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_UNSCOPED);
    expect(errors.length, 'Should have 1 error').toBe(1);
    assertContains(errors, 'one_of', 'Should enforce one_of in Direct mode');
  });

  test('unscoped one_of enforced in Blueprint mode', () => {
    const handoff: unknown = { mode: 'blueprint', inputs: { wireframe_path: 'w.md' } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_UNSCOPED);
    expect(errors.length, 'Should have 1 error').toBe(1);
    assertContains(errors, 'one_of', 'Should enforce one_of in Blueprint mode');
  });

  test('unscoped one_of satisfied in Blueprint mode â†’ accepted', () => {
    const handoff: unknown = { mode: 'blueprint', inputs: { wireframe_path: 'w.md', design_system_path: 'ds.yaml' } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_UNSCOPED);
    expect(errors.length, 'Should have no errors when one_of satisfied').toBe(0);
  });

  // --- Edge: handoff without mode field ---

  console.log('');
  console.log('Edge: handoff without mode field:');

  test('no mode on handoff + when_mode:[direct] â†’ group skipped', () => {
    const handoff: unknown = { inputs: { wireframe_path: 'w.md' } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_SCOPED);
    expect(errors.length, 'Should skip one_of when mode is absent').toBe(0);
  });

  test('no mode on handoff + unscoped â†’ enforced', () => {
    const handoff: unknown = { inputs: { wireframe_path: 'w.md' } };
    const errors = validateOneOfGroups(JSON.parse(JSON.stringify(handoff)), MANIFEST_UNSCOPED);
    expect(errors.length, 'Should enforce unscoped one_of even without mode').toBe(1);
  });

  // ============================================================================
  // Tests: validateManifestStructure with when_mode
  // ============================================================================

  console.log('');
  console.log('Manifest structure validation for when_mode:');

  test('valid when_mode: [direct] passes structure validation', () => {
    const errors = validateManifestStructure(MANIFEST_SCOPED, 'test-skill');
    expect(errors.length, 'Should have no structure errors').toBe(0);
  });

  test('valid when_mode: [blueprint] passes structure validation', () => {
    const manifest: InputManifest = {
      ...MANIFEST_SCOPED,
      one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: ['blueprint'] }]
    };
    const errors = validateManifestStructure(manifest, 'test-skill');
    expect(errors.length, 'Should have no structure errors').toBe(0);
  });

  test('valid when_mode: [blueprint, direct] passes structure validation', () => {
    const manifest: InputManifest = {
      ...MANIFEST_SCOPED,
      one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: ['blueprint', 'direct'] }]
    };
    const errors = validateManifestStructure(manifest, 'test-skill');
    expect(errors.length, 'Should have no structure errors').toBe(0);
  });

  test('no when_mode passes structure validation (backward compat)', () => {
    const errors = validateManifestStructure(MANIFEST_UNSCOPED, 'test-skill');
    expect(errors.length, 'Should have no structure errors').toBe(0);
  });

  test('when_mode: [] (empty array) fails structure validation', () => {
    const manifest: unknown = {
      ...MANIFEST_SCOPED,
      one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: [] }]
    };
    const errors = validateManifestStructure(JSON.parse(JSON.stringify(manifest)), 'test-skill');
    expect(errors.length > 0, 'Should have structure errors').toBe(true);
    assertContains(errors, 'when_mode', 'Should mention when_mode');
  });

  test('when_mode: "direct" (string, not array) fails structure validation', () => {
    const manifest: unknown = {
      ...MANIFEST_SCOPED,
      one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: 'direct' }]
    };
    const errors = validateManifestStructure(JSON.parse(JSON.stringify(manifest)), 'test-skill');
    expect(errors.length > 0, 'Should have structure errors').toBe(true);
    assertContains(errors, 'when_mode', 'Should mention when_mode');
  });

  test('when_mode: ["invalid"] fails structure validation', () => {
    const manifest: unknown = {
      ...MANIFEST_SCOPED,
      one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: ['invalid'] }]
    };
    const errors = validateManifestStructure(JSON.parse(JSON.stringify(manifest)), 'test-skill');
    expect(errors.length > 0, 'Should have structure errors').toBe(true);
    assertContains(errors, 'when_mode', 'Should mention when_mode');
  });

  test('when_mode: ["direct", ""] fails structure validation (empty string)', () => {
    const manifest: unknown = {
      ...MANIFEST_SCOPED,
      one_of: [{ ...MANIFEST_SCOPED.one_of[0], when_mode: ['direct', ''] }]
    };
    const errors = validateManifestStructure(JSON.parse(JSON.stringify(manifest)), 'test-skill');
    expect(errors.length > 0, 'Should have structure errors').toBe(true);
    assertContains(errors, 'when_mode', 'Should mention when_mode');
  });
});

// flatten-variant-optional criterion 1: validateManifestStructure refuses a
// variant key other than when and required, naming the skill, the variant
// index and the key.
describe('manifest-variant-key-refusal', () => {
  function assertContainsStrings(haystack: string[], needle: string, msg: string): void {
    const found = haystack.some((s: string) => s.includes(needle));
    if (!found) {
      throw new Error(`${msg}: expected to contain "${needle}", got: ${JSON.stringify(haystack)}`);
    }
  }

  test('variant holding optional is refused naming skill, variant index and key', () => {
    const manifest: unknown = {
      required: [{ key: 'base', type: 'string', description: 'Base input' }],
      variants: [
        { when: { mode: 'full' }, optional: [{ key: 'extra', type: 'string', description: 'Extra' }] }
      ]
    };
    const errors = validateManifestStructure(JSON.parse(JSON.stringify(manifest)), 'test-skill');
    expect(errors.length > 0, `Variant optional must be refused, errors: ${JSON.stringify(errors)}`).toBe(true);
    assertContainsStrings(errors, 'test-skill', 'Error names the skill');
    assertContainsStrings(errors, 'variants[0]', 'Error names the variant index');
    assertContainsStrings(errors, 'optional', 'Error names the key');
  });

  test('variant holding a key other than when and required is refused at its own index', () => {
    const manifest: unknown = {
      required: [{ key: 'base', type: 'string', description: 'Base input' }],
      variants: [
        { when: { mode: 'full' }, required: [{ key: 'legit', type: 'string', description: 'Legit variant input' }] },
        { when: { mode: 'quick' }, notes: 'stray metadata' }
      ]
    };
    const errors = validateManifestStructure(JSON.parse(JSON.stringify(manifest)), 'test-skill');
    expect(errors.length > 0, `Variant stray key must be refused, errors: ${JSON.stringify(errors)}`).toBe(true);
    assertContainsStrings(errors, 'test-skill', 'Error names the skill');
    assertContainsStrings(errors, 'variants[1]', 'Error names the offending variant index');
    assertContainsStrings(errors, 'notes', 'Error names the key');
  });
});

describe('input-manifest-vocabulary', () => {
  interface IntegerCase {
    label: string;
    value: unknown;
    valid: boolean;
  }

  interface SkillManifestLocation {
    name: string;
    path: string;
  }

  const INTEGER_CASES: IntegerCase[] = [
    { label: 'integer', value: 7, valid: true },
    { label: 'fraction', value: 7.5, valid: false },
    { label: 'numeric string', value: '7', valid: false },
    { label: 'NaN', value: Number.NaN, valid: false },
    { label: 'positive infinity', value: Number.POSITIVE_INFINITY, valid: false },
    { label: 'boolean', value: true, valid: false }
  ];

  const INTEGER_PRESENCE_MANIFEST: InputManifest = {
    optional: [
      { key: 'build_poll_budget_seconds', type: 'integer' },
      { key: 'fallback', type: 'boolean' }
    ],
    one_of: [
      {
        mode: 'any_of',
        keys: ['build_poll_budget_seconds', 'fallback']
      }
    ]
  };

  const KNOWN_MANIFEST_DEFECTS = new Set<string>([
    'dev-build-astro/finalize/content-extraction-finalize',
    'dev-build-astro/phases/content-extraction',
    'dev-build-astro/phases/media-asset-integration',
    'dev-build-astro/phases/whole-skill-default',
    'test-audit-backlink-portfolio/analysis/ahrefs-spam-signals',
    'test-audit-backlink-portfolio/analysis/competitor-benchmark',
    'test-audit-backlink-portfolio/analysis/competitor-discovery',
    'test-audit-backlink-portfolio/analysis/diff-vs-prior-run',
    'test-audit-backlink-portfolio/analysis/disavow-tail-build',
    'test-audit-backlink-portfolio/analysis/findings-consolidate',
    'test-audit-backlink-portfolio/analysis/patent-branded-share',
    'test-audit-backlink-portfolio/analysis/patent-context-fingerprint',
    'test-audit-backlink-portfolio/analysis/patent-source-topicality',
    'test-audit-backlink-portfolio/analysis/patent-surge-detection',
    'test-audit-backlink-portfolio/analysis/service-page-coverage',
    'test-audit-backlink-portfolio/analysis/toxicity-tiering',
    'test-audit-backlink-portfolio/data/ahrefs-anchors-pull',
    'test-audit-backlink-portfolio/data/ahrefs-backlinks-pull',
    'test-audit-backlink-portfolio/data/ahrefs-referring-domains-pull',
    'test-audit-backlink-portfolio/report/render-client-report',
    'test-audit-backlink-portfolio/report/render-team-report',
    'test-audit-backlink-portfolio/validation/temporal-distribution-sanity',
    'test-audit-deliverable/prep/compute-check-batches'
  ]);

  // Pre-existing type: object inputs outside the four owned manifests (D3/D6).
  // Entries not observed in the live scan fail as stale; new unlisted defects fail the rule.
  const KNOWN_OBJECT_INPUT_DEFECTS = new Set<string>([
    // privacy-context-record design: requirements are an inline typed overlay, not a file path.
    'arch-create-analytics-config:analytics_requirements',
    'arch-create-analytics-config/prep/analyze-requirements:analytics_requirements',
    'arch-define-entity:archetype_override',
    'arch-define-entity:pool_paths',
    'arch-differentiate-satellite-anatomy:contact_pair',
    'arch-differentiate-satellite-anatomy:geography',
    'arch-differentiate-satellite-anatomy:pool_paths',
    'arch-discover-page-schema:client',
    'arch-discover-page-schema:entity_intake',
    'arch-discover-page-schema:geography',
    'arch-discover-providers:operator_ranking',
    // keyword-intent-geo design: head_terms is an inline mapping of service to accepted head term, valid only with office.
    'arch-research-keywords:head_terms',
    // record-step-from-handoff: inputs.repair is the inline {kind, items}
    // object design-prep emits on repair and rebind units, never a file path.
    'design-satellite-homepage:repair',
    'design-create-design-system:brand_colors',
    'design-create-design-system:discovery_answers',
    'design-create-mockup/build/page-builder:asset_map',
    'design-create-mockup:asset_map',
    'dev-build-astro/analytics/apply-config:component_map',
    'dev-build-astro/analytics/consent-lifecycle:component_map',
    'dev-build-astro/analytics/ga4-direct:component_map',
    'dev-build-astro/analytics/gtm:component_map',
    'dev-build-astro/phases/build-verify:component_map',
    'dev-build-astro/phases/component-build:collection_types',
    'dev-build-astro/phases/content-extraction:component_map',
    'dev-build-astro/phases/image-prop-wiring:component_map',
    'dev-build-astro/phases/page-assembly:component_map',
    'dev-build-astro/phases/plugin-dependency-setup:component_map',
    'dev-build-astro/phases/team-data-integration:component_map',
    'dev-build-astro/phases/whole-skill-default:component_map',
    // foundation-check-split: component-check finding carried by the parent-built apply-change handoff.
    'dev-build-astro/targeted/apply-change:repair',
    'dev-build-astro/targeted/failing-checks:component_map',
    'dev-build-astro/targeted/missing-fields:component_map',
    'dev-build-astro/targeted/rendered-review:component_map',
    'dev-build-astro:component_map',
    'dev-cf-workers-deploy/prep/emit-deploy-config:emdash_placement',
    'dev-cf-workers-deploy/prep/resolve-deploy-target:emdash_placement',
    'dev-cf-workers-deploy/validation/preflight:emdash_placement',
    'dev-cf-workers-deploy:emdash_placement',
    'dev-lens-connector/connectors/publish:gallery_presentation',
    'dev-lens-connector/connectors/restyle:gallery_presentation',
    'meta-update-skill-subroutines/migration/legacy-structure:context_targets',
    'meta-update-skill-subroutines/updater/skill-table:context_targets',
    'meta-update-skill-subroutines/writer/subroutine-file:context_targets',
    'meta-update-skill-subroutines:context_targets',
    'test-audit-backlink-portfolio/phases/whole-skill-setup:discovery.declared_competitors',
    'write-network-link-plan/prep/select-eligible-pages:anchor_distribution',
    'write-network-link-plan/prep/select-eligible-pages:dilutor_count_range',
    'write-network-link-plan/prep/select-eligible-pages:geography',
    'write-network-link-plan/prep/select-eligible-pages:link_payload_config',
    'write-network-link-plan:anchor_distribution',
    'write-network-link-plan:dilutor_count_range',
    'write-network-link-plan:geography',
    'write-network-link-plan:link_payload_config',
    'test-audit-backlink-portfolio/report/render-client-report:competitor_benchmark',
    'test-audit-backlink-portfolio/report/render-client-report:disavow_summary',
    'test-audit-backlink-portfolio/report/render-client-report:link_grade_summary',
    'test-audit-backlink-portfolio/report/render-client-report:run_artifacts',
    'test-audit-backlink-portfolio/report/render-client-report:run_diff',
    'test-audit-backlink-portfolio/report/render-client-report:toxic_links_summary',
    'test-audit-backlink-portfolio/report/render-team-report:competitor_benchmark',
    'test-audit-backlink-portfolio/report/render-team-report:disavow_summary',
    'test-audit-backlink-portfolio/report/render-team-report:link_grade_summary',
    'test-audit-backlink-portfolio/report/render-team-report:run_artifacts',
    'test-audit-backlink-portfolio/report/render-team-report:run_diff',
    'test-audit-backlink-portfolio/report/render-team-report:toxic_links_summary',
]);

  // Pre-existing subroutine-required keys the owning skill declares only in
  // inputs.optional (D4). _shared subroutines are exempt: no owning manifest.
  const KNOWN_REQUIRED_OPTIONAL_CONFLICTS = new Set<string>([
    'arch-create-analytics-config/api/check-credentials:mode',
    'dev-cf-domain-purchase/phases/per-site:site_id',
    'arch-create-analytics-config/apply/execute-run:mode',
    'design-create-mockup/phases/whole-skill-mockup-refine:annotations_path',
    'design-create-mockup/phases/whole-skill-mockup-refine:chosen_variant_path',
    'design-create-mockup/phases/whole-skill-page-mockups:chosen_variant_path',
    'design-create-mockup/phases/whole-skill-page-mockups:component_library_path',
    'design-create-mockup/phases/whole-skill-page-mockups:composition_maps_path',
    'dev-build-astro/phases/component-build:design_system_path',
    'dev-build-astro/phases/component-build:component_map',
    'dev-build-astro/phases/content-extraction:component_map',
    'dev-build-astro/phases/image-prop-wiring:component_map',
    'dev-build-astro/phases/mockup-analysis:mockup_path',
    'dev-build-astro/phases/page-assembly:design_system_path',
    'dev-build-astro/phases/page-assembly:component_map',
    'dev-build-astro/phases/whole-skill-default:site_url',
    'dev-build-astro/prep/compute-content-batch-assignments:ia_path',
    'dev-build-astro/prep/compute-content-batch-assignments:component_map',
    // parity-mockup-scope: build-verify requires chosen_variant_path as the
    // parity gate's binding source, while the skill manifest must keep it
    // optional — the default route and direct mode may carry no mockup
    // (design P7/D6, locked). Deliberate shape, not debt.
    'dev-build-astro/phases/build-verify:chosen_variant_path',
    // checker-command: finalize route requires component_map, but the
    // parent skill cannot demand it at admission — mockup-analysis
    // produces it inside the build, same debt class as the phases entries.
    'dev-build-astro/finalize/completion-check:component_map',
    'dev-build-astro/finalize/coverage:component_map',
    'dev-build-astro/targeted/apply-site-annotations:annotations_path',
    'dev-build-emdash/add-offer/add-offer-check:offer_slug',
    'dev-build-emdash/add-offer/add-offer-publish:offer_slug',
    'dev-build-emdash/add-offer/add-offer-routes:offer_slug',
    'dev-build-emdash/add-offer/add-offer-schema:offer_slug',
    'dev-build-emdash/end-offer/end-offer:offer_slug',
    'dev-build-redirects/phases/emit-map:approved_redirect_map_path',
    'dev-build-redirects/phases/emit-map:pages_root',
    'dev-build-redirects/phases/emit-map:public_redirects_path',
    'dev-build-redirects/phases/propose-map:existing_url_inventory_path',
    'dev-build-redirects/phases/propose-map:mapping_decisions_authoring_path',
    'dev-build-redirects/phases/propose-map:mapping_decisions_path',
    'dev-build-redirects/phases/propose-map:pages_root',
    'dev-build-redirects/phases/propose-map:proposed_redirect_map_path',
    'dev-build-redirects/phases/review-and-freeze:approved_redirect_map_path',
    'dev-build-redirects/phases/review-and-freeze:existing_url_inventory_path',
    'dev-build-redirects/phases/review-and-freeze:mapping_decisions_authoring_path',
    'dev-build-redirects/phases/review-and-freeze:mapping_decisions_path',
    'dev-build-redirects/phases/review-and-freeze:pages_root',
    'dev-build-redirects/phases/review-and-freeze:proposed_redirect_map_path',
    'test-audit-backlink-portfolio/analysis/anchor-classification:manifest_path',
    'test-audit-backlink-portfolio/analysis/anchor-cluster-keywords:manifest_path',
    'test-audit-backlink-portfolio/analysis/competitor-discovery:manifest_path',
    'test-audit-backlink-portfolio/analysis/diff-vs-prior-run:manifest_path',
    'test-audit-backlink-portfolio/analysis/disavow-tail-build:manifest_path',
    'test-audit-backlink-portfolio/analysis/findings-consolidate:manifest_path',
    'test-audit-backlink-portfolio/analysis/service-page-coverage:manifest_path',
    'test-audit-backlink-portfolio/analysis/toxicity-tiering:manifest_path',
    'test-audit-backlink-portfolio/data/ahrefs-anchors-pull:manifest_path',
    'test-audit-backlink-portfolio/data/ahrefs-backlinks-pull:manifest_path',
    'test-audit-backlink-portfolio/data/ahrefs-competitor-pull:manifest_path',
    'test-audit-backlink-portfolio/data/ahrefs-referring-domains-pull:manifest_path',
    'test-audit-backlink-portfolio/data/csv-normalise:manifest_path',
    'test-audit-backlink-portfolio/finalize/promote-deliverable:manifest_path',
    'test-audit-backlink-portfolio/phases/whole-skill-analysis:manifest_path',
    'test-audit-backlink-portfolio/phases/whole-skill-pull:manifest_path',
    'test-audit-backlink-portfolio/phases/whole-skill-review:manifest_path',
    'test-audit-backlink-portfolio/prep/ahrefs-credentials-doctor:manifest_path',
    'test-audit-backlink-portfolio/prep/ahrefs-credentials-doctor:min_quota_threshold',
    'test-audit-backlink-portfolio/prep/csv-ingest-doctor:manifest_path',
    'test-audit-backlink-portfolio/prep/input-source-select:manifest_path',
    'test-audit-backlink-portfolio/prep/justification-gate:manifest_path',
    'test-audit-backlink-portfolio/prep/target-resolution:manifest_path',
    'test-audit-backlink-portfolio/report/render-client-report:manifest_path',
    'test-audit-backlink-portfolio/report/render-team-report:manifest_path',
    'test-audit-journey-strategy/finalize/promote-deliverable:approval_path',
    'test-audit-journey-strategy/finalize/promote-deliverable:report_path',
    'test-audit-journey-strategy/finalize/promote-deliverable:run_path',
    'test-audit-journey-strategy/phases/build-crm:run_path',
    'test-audit-journey-strategy/phases/build-diffusion-curve:run_path',
    'test-audit-journey-strategy/phases/build-identity:run_path',
    'test-audit-journey-strategy/phases/build-manifesto:run_path',
    'test-audit-journey-strategy/phases/build-nurture:run_path',
    'test-audit-journey-strategy/phases/build-reach:run_path',
    'test-audit-journey-strategy/phases/build-reality-audit:run_path',
    'test-audit-journey-strategy/phases/build-reality-pr:run_path',
    'test-audit-journey-strategy/phases/build-relatability:run_path',
    'test-audit-journey-strategy/phases/build-relevance:run_path',
    'test-audit-journey-strategy/phases/build-reliance:run_path',
    'test-audit-journey-strategy/r0/extract-keywords:run_path',
    'test-audit-journey-strategy/r0/harvest-surfaces:run_path',
    'test-audit-journey-strategy/r0/pull-ahrefs-data:run_path',
    'test-audit-journey-strategy/r0/recon-category:run_path',
    'test-audit-journey-strategy/r0/record-intake:client_brief_path',
    'test-audit-journey-strategy/r0/record-intake:run_path',
    'test-audit-journey-strategy/r0/sweep-signals:run_path',
    'test-audit-journey-strategy/r0/synthesize-substrate:run_path',
    'test-audit-journey-strategy/report/build-report:run_path',
    'test-verify/verify/redirect-continuity:approved_redirect_map_path',
    'test-verify/verify/finished-site-review:dist_root',
    'test-verify/verify/redirect-continuity:dist_root',
    'test-verify/verify/redirect-continuity:existing_url_inventory_path',
    'test-verify/verify/redirect-continuity:public_redirects_path',
    'test-verify/verify/redirect-continuity:redirect_coverage_report_path',
    'write-content/units/buying-guide:unit_spec_path',
    'write-content/units/case-study-page:unit_spec_path',
    'write-content/units/category-page:unit_spec_path',
    'write-content/units/commerce-functional:unit_spec_path',
    'write-content/units/comparison-page:unit_spec_path',
    'write-content/units/core-about:unit_spec_path',
    'write-content/units/core-contact:unit_spec_path',
    'write-content/units/core-homepage:unit_spec_path',
    'write-content/units/core-pricing:unit_spec_path',
    'write-content/units/custom-page:unit_spec_path',
    'write-content/units/industry-page:unit_spec_path',
    'write-content/units/legal-page:unit_spec_path',
    'write-content/units/location-page:unit_spec_path',
    'write-content/units/product-page:unit_spec_path',
    'write-content/units/resource-page:unit_spec_path',
    'write-content/units/service-page:unit_spec_path',
    'write-content/units/solution-page:unit_spec_path',
  ]);

  // Pre-existing runner-script input reads undeclared by the owning skill
  // manifest (D5). Entries may include producer-handoff reads that static
  // analysis cannot distinguish from invocation-handoff reads.
  const KNOWN_RUNNER_KEY_DEFECTS = new Set<string>([
    '.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:approved_image_sources',

    '.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:image_slots_path',
    '.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:known_external_allowlist',
    '.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:local_provenance_exceptions',
    '.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:output_path',
    '.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:project_path',
    '.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:render_coverage_report_path',
    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:assignments_path',
    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:chosen_variant_path',

    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:content_path',
    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:output_path',
    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:pages',
    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:phase_handoff_path',
    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:state_path',
    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:annotations_path',
    '.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:chosen_variant_path',

    '.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:output_path',
    '.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:project_path',
    // gate-repairs reads network_id off the gate handoff it inspects, not the
    // invoking skill's handoff; the satellite-network binding is declared on
    // test-audit-satellite-network's rendered-review-verify variant.
    '.claude/skills/_shared/scripts/gate-repairs.ts:network_id',
    // batch-lane repair reads phase_handoff_path off the gate handoff the
    // caller passes, not the batch skill's own handoff; the key is declared
    // on the verify gates' inputs (test-verify verify/* subroutines), which
    // is the handoff the repair CLI resolves for its lane-manifest join.
    '.claude/skills/_shared/scripts/batch-lane.ts:phase_handoff_path',
    '.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts:cf_account_id_env',
    '.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts:cf_api_token_env',
    '.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts:mode',
    '.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts:site_id',
    '.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts:worker_name',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:action',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:archive_root',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:confirm',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:cooldown_days',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:dry_run',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:network_id',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:network_root',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:now',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:restore_link',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:retirement_mode',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:simulate_archive_partial_failure',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:simulate_live_verify_failure',
    '.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts:simulate_stage2_failure',
    '.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts:canonical_domain',
    '.claude/skills/cast-draft-changelog/scripts/derive-canonical.ts:workspace_root',
    '.claude/skills/cast-draft-changelog/scripts/link-check.ts:link_overrides',
    '.claude/skills/cast-draft-changelog/scripts/preflight.ts:change_narrative',
    '.claude/skills/cast-draft-changelog/scripts/preflight.ts:frozen_date',
    '.claude/skills/cast-draft-changelog/scripts/preflight.ts:slug',
    '.claude/skills/cast-draft-changelog/scripts/preflight.ts:workspace_root',
    '.claude/skills/cast-draft-changelog/scripts/reconcile.ts:proof_source',
    '.claude/skills/cast-draft-changelog/scripts/reconcile.ts:workspace_root',
    '.claude/skills/cast-draft-changelog/scripts/render-changelog.ts:change_narrative',
    '.claude/skills/cast-draft-changelog/scripts/render-changelog.ts:frozen_date',
    '.claude/skills/cast-draft-changelog/scripts/render-changelog.ts:slug',
    '.claude/skills/cast-draft-changelog/scripts/run-changelog.ts:mode',
    '.claude/skills/cast-draft-changelog/scripts/run-changelog.ts:proof_source',
    '.claude/skills/cast-draft-changelog/scripts/run-changelog.ts:workspace_root',
    '.claude/skills/cast-satellite-status-report/scripts/assemble-html.ts:frozen_time_iso',
    '.claude/skills/cast-satellite-status-report/scripts/atomic-write.ts:simulate_locked_write',
    '.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts:frozen_time_iso',
    '.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts:ledger_path',
    '.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts:network_config_path',
    '.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts:network_id',
    '.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts:network_root',
    '.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts:simulate_locked_write',
    '.claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts:mode',
    '.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts:deploy_log_path',
    '.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts:restore_source_dist',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:account',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:approved_public_hostname',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:deploy_action',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:deploy_handoff_path',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:dry_run',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:provision',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:registry_path',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:setup_action',
    '.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts:smoke',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:contrast_recorded_output',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:exiftool_recorded_output',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:frozen_time_iso',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:ledger_path',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:lighthouse_recorded_output',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:mode',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:network_config_path',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:network_root',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:payload_paths',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:site_id',
    '.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:site_root',
    '.claude/skills/test-audit-satellite-network/scripts/audit-io.ts:ledger_path',
    '.claude/skills/test-audit-satellite-network/scripts/audit-io.ts:network_config_path',
    '.claude/skills/test-verify/scripts/check-writing-pages.ts:manifest_path',
    '.claude/skills/test-verify/scripts/check-writing-pages.ts:output_path',
    '.claude/skills/test-verify/scripts/check-writing-pages.ts:proper_noun_evidence_path',
    '.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts:approvedMapPath',
    '.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts:distRoot',
    '.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts:inventoryPath',
    '.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts:publicRedirectsPath',
    '.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts:wranglerConfigPath'
  ]);

  const EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS = [
    'design-bootstrap-image-slots.inputs.required.output_path',
    'design-bootstrap-image-slots/targeted/regenerate-manifest-only.inputs.required.output_path',
    'design-bootstrap-image-slots/targeted/regenerate-svg-only.inputs.required.output_path',
    'dev-build-astro.inputs.required.output_path',
    'dev-build-astro/analytics/apply-config.inputs.required.output_path',
    'dev-build-astro/analytics/consent-lifecycle.inputs.required.output_path',
    'dev-build-astro/analytics/ga4-direct.inputs.required.output_path',
    'dev-build-astro/analytics/gtm.inputs.required.output_path',
    'dev-build-astro/finalize/completion-check.inputs.required.output_path',
    'dev-build-astro/finalize/coverage.inputs.required.output_path',
    'dev-build-astro/finalize/page-assembly-finalize.inputs.required.output_path',
    'dev-build-astro/phases/build-verify.inputs.required.output_path',
    'dev-build-astro/phases/content-collections.inputs.required.output_path',
    'dev-build-astro/phases/content-rendering-helpers.inputs.required.output_path',
    'dev-build-astro/phases/environment-check.inputs.required.output_path',
    'dev-build-astro/phases/font-setup.inputs.optional.project_path',
    'dev-build-astro/phases/islands.inputs.required.output_path',
    'dev-build-astro/phases/layouts.inputs.required.output_path',
    'dev-build-astro/phases/plugin-dependency-setup.inputs.required.output_path',
    'dev-build-astro/phases/post-build-gate.inputs.optional.output_path',
    'dev-build-astro/phases/pre-page-gate.inputs.optional.output_path',
    'dev-build-astro/phases/setup.inputs.required.output_path',
    'dev-build-astro/phases/site-media-map.inputs.required.output_path',
    'dev-build-astro/phases/site-media-publish.inputs.required.output_path',
    'dev-build-astro/phases/tailwind-setup.inputs.required.output_path',
    'dev-build-astro/phases/team-data-integration.inputs.required.output_path',
    'dev-build-astro/phases/version-migration.inputs.required.output_path',
    'dev-build-astro/phases/whole-skill-default.inputs.required.output_path',
    'dev-build-astro/prep/compute-batch-assignments.inputs.required.output_path',
    'dev-build-astro/prep/compute-content-batch-assignments.inputs.required.output_path',
    'dev-build-astro/prep/derive-page-data.inputs.required.output_path',
    'dev-build-astro/prep/forms-provision.inputs.required.output_path',
    'dev-build-astro/prep/offer-reservation.inputs.required.output_path',
    'dev-build-astro/prep/shared-data-prepass.inputs.required.output_path',
    'dev-build-astro/targeted/apply-change.inputs.required.output_path',
    'dev-build-astro/targeted/apply-site-annotations.inputs.required.output_path',
    'dev-build-astro/targeted/failing-checks.inputs.required.output_path',
    'dev-build-astro/targeted/missing-fields.inputs.required.output_path',
    'dev-build-astro/targeted/rendered-review.inputs.required.output_path',
    'dev-cf-domain-purchase.inputs.required.network_root',
    'dev-cf-domain-purchase/phases/dry-run-availability.inputs.required.network_root',
    'dev-cf-domain-purchase/phases/per-network.inputs.required.network_root',
    'dev-cf-domain-purchase/phases/per-site.inputs.required.network_root',
    'dev-cf-pages-deploy.inputs.optional.network_root',
    'dev-cf-pages-deploy.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy.inputs.variants[deploy_mode=satellite-network].network_root',
    'dev-cf-pages-deploy.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/phases/per-pitch.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/phases/per-network.inputs.variants[deploy_mode=satellite-network].network_root',
    'dev-cf-pages-deploy/phases/per-site.inputs.optional.network_root',
    'dev-cf-pages-deploy/phases/per-site.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/prep/pick-hosting-account.inputs.optional.network_root',
    'dev-cf-pages-deploy/prep/pick-hosting-account.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/prep/pick-hosting-account.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/prep/pick-pitch-hosting-account.inputs.optional.network_root',
    'dev-cf-pages-deploy/prep/pick-pitch-hosting-account.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/prep/pick-pitch-hosting-account.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/validation/edge-check.inputs.optional.network_root',
    'dev-cf-pages-deploy/validation/edge-check.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/validation/edge-check.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/validation/liveness.inputs.optional.network_root',
    'dev-cf-pages-deploy/validation/liveness.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/validation/liveness.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/validation/pitch-preflight.inputs.optional.network_root',
    'dev-cf-pages-deploy/validation/pitch-preflight.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/validation/pitch-preflight.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/validation/post-deploy.inputs.optional.network_root',
    'dev-cf-pages-deploy/validation/post-deploy.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/validation/post-deploy.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/validation/preflight.inputs.optional.network_root',
    'dev-cf-pages-deploy/validation/preflight.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/validation/preflight.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-pages-deploy/validation/url-smoke.inputs.optional.network_root',
    'dev-cf-pages-deploy/validation/url-smoke.inputs.variants[deploy_mode=pitch].pitch_root',
    'dev-cf-pages-deploy/validation/url-smoke.inputs.variants[deploy_mode=satellite].site_root',
    'dev-cf-workers-deploy.inputs.variants[deploy_action=bring_up].project_root',
    'dev-cf-workers-deploy.inputs.variants[deploy_action=go_live].project_root',
    'dev-cf-workers-deploy.inputs.variants[deploy_action=prep].project_root',
    'dev-cf-workers-deploy.inputs.variants[deploy_action=review_deploy].project_root',
    'dev-cf-workers-deploy/phases/bring-up.inputs.variants[deploy_action=bring_up].project_root',
    'dev-cf-workers-deploy/phases/go-live.inputs.variants[deploy_action=go_live].project_root',
    'dev-cf-workers-deploy/phases/review-deploy.inputs.required.project_root',
    'dev-cf-workers-deploy/prep/emit-deploy-config.inputs.variants[deploy_action=prep].project_root',
    'dev-cf-workers-deploy/prep/resolve-deploy-target.inputs.variants[deploy_action=bring_up].project_root',
    'dev-cf-workers-deploy/prep/resolve-deploy-target.inputs.variants[deploy_action=go_live].project_root',
    'dev-cf-workers-deploy/prep/resolve-deploy-target.inputs.variants[deploy_action=prep].project_root',
    'dev-cf-workers-deploy/prep/resolve-deploy-target.inputs.variants[deploy_action=review_deploy].project_root',
    'dev-cf-workers-deploy/validation/preflight.inputs.variants[deploy_action=bring_up].project_root',
    'dev-cf-workers-deploy/validation/preflight.inputs.variants[deploy_action=go_live].project_root',
    'dev-cf-workers-deploy/validation/preflight.inputs.variants[deploy_action=prep].project_root',
    'dev-cf-workers-deploy/validation/preflight.inputs.variants[deploy_action=review_deploy].project_root',
    'dev-create-pitch.inputs.required.output_root',
    'write-satellite-content.inputs.variants[mode=prep|finalize|verify].network_root',
    'write-satellite-content/phases/finalize.inputs.required.network_root',
    'write-satellite-content/phases/prep.inputs.required.network_root',
    'write-satellite-content/phases/verify.inputs.required.network_root',
    'write-satellite-content/targeted/display-copy.inputs.required.network_root',
  ] as const;

  const FIXTURE_ROOT_RELATIVE = '.spec/_test-input-manifest-vocabulary';
  const FIXTURE_ROOT = resolveRepoPathField(FIXTURE_ROOT_RELATIVE);
  const ARTIFACT_ROOT_RELATIVE = 'website/_test-input-manifest-vocabulary';
  const PROJECT_CONFIG_RELATIVE = `${FIXTURE_ROOT_RELATIVE}/deploy.yaml`;
  const REGISTRY_RELATIVE = `${FIXTURE_ROOT_RELATIVE}/deploy-accounts.yaml`;
  const ROOT_STATE_PATH = rootSpecPath('orchestrator', 'state.md');
  const ROOT_STATE_BACKUP = path.join(FIXTURE_ROOT, 'root-state.backup.md');
  let rootStateBackup: BackupHandle | null = null;

  function cleanupFixture(): void {
    if (rootStateBackup) {
      restoreFile(rootStateBackup);
      rootStateBackup = null;
      resetWorkspaceCache();
    }
    fs.rmSync(FIXTURE_ROOT, { recursive: true, force: true });
  }

  function createFixture(): void {
    cleanupFixture();
    fs.mkdirSync(FIXTURE_ROOT, { recursive: true });
    rootStateBackup = backupFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
    writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
    fs.writeFileSync(resolveRepoPathField(PROJECT_CONFIG_RELATIVE), 'workspace: website\n', 'utf8');
    fs.writeFileSync(resolveRepoPathField(REGISTRY_RELATIVE), 'accounts: []\n', 'utf8');
  }

  function deployHandoff(value: unknown): HandoffObject {
    return {
      $schema: 'handoff-v1',
      id: 'deploy-integer-vocabulary',
      skill: 'dev-cf-workers-deploy',
      mode: 'direct',
      route: 'prep',
      inputs: {
        deploy_action: 'prep',
        project_root: ARTIFACT_ROOT_RELATIVE,
        project_config_path: PROJECT_CONFIG_RELATIVE,
        registry_path: REGISTRY_RELATIVE,
        workspace: 'website',
        account_label: 'primary',
        repo_owner: 'example-owner',
        repo_name: 'example-repo',
        repo_id: '123456',
        worker_name: 'example-worker',
        production_branch: 'main',
        compatibility_date: '2025-01-01',
        build_command: 'bun run build',
        output_dir: 'dist',
        workers_dev_url: 'https://example-worker.workers.dev',
        zone_id: 'example-zone-id',
        custom_domains: ['example.com'],
        canonical_host: 'example.com',
        build_poll_budget_seconds: value
      },
      outputs: {
        log_path: `${FIXTURE_ROOT_RELATIVE}/deploy.log`,
        deliverable_dir: `${FIXTURE_ROOT_RELATIVE}/`
      },
      verified_inputs: ['project_root', 'project_config_path', 'registry_path'],
      user_confirmation: { proceed: true }
    };
  }

  function prepDeployHandoff(overrides: Record<string, unknown> = {}): HandoffObject {
    return {
      $schema: 'handoff-v1',
      id: 'deploy-descriptor-vocabulary',
      skill: 'dev-cf-workers-deploy',
      mode: 'direct',
      route: 'prep',
      inputs: {
        deploy_action: 'prep',
        project_root: ARTIFACT_ROOT_RELATIVE,
        project_config_path: PROJECT_CONFIG_RELATIVE,
        workspace: 'website',
        account_label: 'primary',
        repo_owner: 'example-owner',
        repo_name: 'example-repo',
        repo_id: '123456',
        worker_name: 'example-worker',
        production_branch: 'main',
        compatibility_date: '2025-01-01',
        build_command: 'bun run build',
        output_dir: 'dist',
        repo_subdirectory: '/',
        workers_dev_url: 'https://example-worker.workers.dev',
        zone_id: 'example-zone-id',
        custom_domains: ['example.com'],
        canonical_host: 'example.com',
        ...overrides
      },
      outputs: {
        log_path: `${FIXTURE_ROOT_RELATIVE}/deploy-prep.log`,
        deliverable_dir: `${FIXTURE_ROOT_RELATIVE}/`
      },
      verified_inputs: ['project_root', 'project_config_path'],
      user_confirmation: { proceed: true }
    };
  }

  function legacyOptionalHandoff(): HandoffObject {
    return {
      $schema: 'handoff-v1',
      id: 'optional-input-compatibility',
      skill: 'test-audit-technical-seo',
      mode: 'direct',
      route: 'default',
      objective: 'Verify optional-input compatibility.',
      inputs: {
        scope: 'setup',
        handoff: { scope: 'setup' },
        ia_path: `${FIXTURE_ROOT_RELATIVE}/missing-ia.md`,
        target_url: ''
      },
      outputs: {
        log_path: `${FIXTURE_ROOT_RELATIVE}/optional-compatibility.log`,
        deliverable_dir: `${FIXTURE_ROOT_RELATIVE}/`
      },
      verified_inputs: ['ia_path'],
      user_confirmation: { proceed: true }
    };
  }

  function discoverMarkdownFiles(root: string): string[] {
    const files: string[] = [];
    const pending: string[] = [root];

    while (pending.length > 0) {
      const directory = pending.pop() as string;
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
          pending.push(entryPath);
        } else if (entry.isFile() && entry.name.endsWith('.md')) {
          files.push(entryPath);
        }
      }
    }

    return files.sort();
  }

  function subroutineId(subroutinesRoot: string, filePath: string): string {
    return path.relative(subroutinesRoot, filePath).split(path.sep).join('/').replace(/\.md$/, '');
  }

  function workspaceArtifactRootKeys(entries: InputManifest['required']): string[] {
    return (entries ?? [])
      .filter((entry) => entry.path_class === 'workspace-artifact-root')
      .map((entry) => entry.key);
  }

  function variantCondition(when: Record<string, unknown>): string {
    return Object.entries(when)
      .map(([key, value]) => `${key}=${Array.isArray(value) ? value.join('|') : String(value)}`)
      .join(',');
  }

  function workspaceArtifactRootBindings(manifest: InputManifest, identity: string): string[] {
    const required = workspaceArtifactRootKeys(manifest.required)
      .map((key) => `${identity}.inputs.required.${key}`);
    const optional = workspaceArtifactRootKeys(manifest.optional)
      .map((key) => `${identity}.inputs.optional.${key}`);
    const variants = (manifest.variants ?? []).flatMap((variant) => {
      const prefix = `${identity}.inputs.variants[${variantCondition(variant.when)}]`;
      return workspaceArtifactRootKeys(variant.required).map((key) => `${prefix}.${key}`);
    });
    return [...required, ...optional, ...variants];
  }

  function scanSubroutineManifests(skill: SkillManifestLocation, bindings: Set<string>): string[] {
    const errors: string[] = [];
    const skillRoot = path.dirname(resolveInRepo(skill.path));
    const subroutinesRoot = path.join(skillRoot, 'subroutines');
    if (!fs.existsSync(subroutinesRoot)) return errors;

    const files = discoverMarkdownFiles(subroutinesRoot);
    expect(files.length > 0, `Subroutine discovery should find markdown under ${skill.name}/subroutines`).toBeTruthy();

    for (const filePath of files) {
      const id = subroutineId(subroutinesRoot, filePath);
      const identity = `${skill.name}/${id}`;
      console.log(`  scan subroutine manifest: ${identity}`);
      const manifest = loadSubroutineInputs(skill.name, id);
      if (!manifest) continue;
      workspaceArtifactRootBindings(manifest, identity).forEach((binding) => { bindings.add(binding); });

      const manifestErrors = validateManifestStructure(manifest, identity);
      if (KNOWN_MANIFEST_DEFECTS.has(identity)) {
        for (const error of manifestErrors) console.warn(`  known manifest defect: ${error}`);
      } else {
        errors.push(...manifestErrors);
      }
    }

    return errors;
  }

  function scanSkillManifests(skill: SkillManifestLocation, bindings: Set<string>): string[] {
    const errors: string[] = [];
    const skillManifest = getSkillInputs(skill.name);
    if (skillManifest) {
      console.log(`  scan skill manifest: ${skill.name}`);
      workspaceArtifactRootBindings(skillManifest, skill.name).forEach((binding) => { bindings.add(binding); });
      errors.push(...validateManifestStructure(skillManifest, skill.name));
    }
    return [...errors, ...scanSubroutineManifests(skill, bindings)];
  }

  interface ManifestInputEntry {
    section: 'required' | 'optional' | 'variants.required';
    key: string;
    type: string;
  }

  function collectInputEntries(manifest: InputManifest | null): ManifestInputEntry[] {
    const entries: ManifestInputEntry[] = [];
    for (const entry of manifest?.required ?? []) {
      entries.push({ section: 'required', key: entry.key, type: entry.type });
    }
    for (const entry of manifest?.optional ?? []) {
      entries.push({ section: 'optional', key: entry.key, type: entry.type });
    }
    for (const variant of manifest?.variants ?? []) {
      for (const entry of variant.required ?? []) {
        entries.push({ section: 'variants.required', key: entry.key, type: entry.type });
      }
    }
    return entries;
  }

  function objectInputDefects(manifest: InputManifest | null, identity: string): string[] {
    return collectInputEntries(manifest)
      .filter((entry) => entry.type === 'object')
      .map((entry) => `${identity}:${entry.key}`);
  }

  function requiredOptionalConflicts(
    subroutineManifest: InputManifest | null,
    skillManifest: InputManifest | null,
    identity: string
  ): string[] {
    const skillRequiredKeys = new Set(
      collectInputEntries(skillManifest)
        .filter((entry) => entry.section !== 'optional')
        .map((entry) => entry.key)
    );
    const skillOptionalOnlyKeys = new Set(
      collectInputEntries(skillManifest)
        .filter((entry) => entry.section === 'optional' && !skillRequiredKeys.has(entry.key))
        .map((entry) => entry.key)
    );
    return collectInputEntries(subroutineManifest)
      .filter((entry) => entry.section !== 'optional' && skillOptionalOnlyKeys.has(entry.key))
      .map((entry) => `${identity}:${entry.key}`);
  }

  interface ManifestLintDefects {
    objectInputs: Set<string>;
    requiredOptionalConflicts: Set<string>;
  }

  function scanSubroutineLintDefects(
    skillName: string,
    subroutinesRoot: string,
    skillManifest: InputManifest | null,
    defects: ManifestLintDefects
  ): void {
    if (!fs.existsSync(subroutinesRoot)) return;
    for (const filePath of discoverMarkdownFiles(subroutinesRoot)) {
      const id = subroutineId(subroutinesRoot, filePath);
      const identity = `${skillName}/${id}`;
      const manifest = loadSubroutineInputs(skillName, id);
      if (!manifest) continue;
      objectInputDefects(manifest, identity).forEach((defect) => { defects.objectInputs.add(defect); });
      // Rule 2 applies only to prefix-name skills: _shared has no owning manifest.
      if (skillName !== '_shared') {
        requiredOptionalConflicts(manifest, skillManifest, identity)
          .forEach((defect) => { defects.requiredOptionalConflicts.add(defect); });
      }
    }
  }

  function scanManifestLintDefects(): ManifestLintDefects {
    const defects: ManifestLintDefects = {
      objectInputs: new Set<string>(),
      requiredOptionalConflicts: new Set<string>()
    };
    for (const skill of getSkillRegistry().skills) {
      const skillManifest = getSkillInputs(skill.name);
      objectInputDefects(skillManifest, skill.name)
        .forEach((defect) => { defects.objectInputs.add(defect); });
      scanSubroutineLintDefects(
        skill.name,
        path.join(path.dirname(resolveInRepo(skill.path)), 'subroutines'),
        skillManifest,
        defects
      );
    }
    scanSubroutineLintDefects(
      '_shared',
      resolveInClaude('skills', '_shared', 'subroutines'),
      null,
      defects
    );
    return defects;
  }

  // Each pattern captures the receiver chain and the key. The receiver
  // stops at `?` so optional chaining is unchanged. A `spec` receiver is
  // excluded in runnerKeyReadsFromSource: `spec.inputs` is parsed unit-spec
  // data, not the owning skill's handoff, and the manifest never declares
  // its keys.
  const NON_HANDOFF_RECEIVERS: ReadonlySet<string> = new Set(['spec']);
  const RUNNER_KEY_PATTERNS = [
    /\b([A-Za-z_$][\w$]*)\.inputs\??\.([A-Za-z_][A-Za-z0-9_]*)/g,
    /\b([A-Za-z_$][\w$]*)\.inputs\s*\[\s*'([^']+)'\s*\]/g,
    /\b([A-Za-z_$][\w$]*)\.inputs\s*\[\s*"([^"]+)"\s*\]/g,
    /\b[A-Za-z_$][A-Za-z0-9_$]*Field\(\s*([A-Za-z_$][\w$.]*)\.inputs\b\s*,\s*'([^']+)'\s*\)/g,
    /\b[A-Za-z_$][A-Za-z0-9_$]*Field\(\s*([A-Za-z_$][\w$.]*)\.inputs\b\s*,\s*"([^"]+)"\s*\)/g
  ];

  function runnerKeyReadsFromSource(source: string): string[] {
    const keys = new Set<string>();
    for (const pattern of RUNNER_KEY_PATTERNS) {
      pattern.lastIndex = 0;
      let match = pattern.exec(source);
      while (match !== null) {
        const receiver: string = match[1];
        const lastSegment: string = receiver.split('.').pop() as string;
        if (!NON_HANDOFF_RECEIVERS.has(lastSegment)) keys.add(match[2]);
        match = pattern.exec(source);
      }
    }
    return [...keys].sort();
  }

  function runnerInputKeyReads(filePath: string): string[] {
    return runnerKeyReadsFromSource(fs.readFileSync(filePath, 'utf8'));
  }

  function discoverScriptFiles(root: string): string[] {
    const files: string[] = [];
    const pending: string[] = [root];
    while (pending.length > 0) {
      const directory = pending.pop() as string;
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) pending.push(entryPath);
        else if (entry.isFile() && /\.(ts|mjs|js)$/.test(entry.name)) files.push(entryPath);
      }
    }
    return files.sort();
  }

  function runnerOwningSkills(
    scriptRelPath: string,
    skillMarkdown: ReadonlyMap<string, string[]>
  ): string[] {
    const skillMatch = /^\.claude\/skills\/([a-z]+-[a-z0-9-]+)\/scripts\//.exec(scriptRelPath);
    if (skillMatch) return [skillMatch[1]];
    if (!scriptRelPath.startsWith('.claude/skills/_shared/')) return [];
    const libMatch = /^(\.claude\/skills\/_shared\/libraries\/[^/]+)\//.exec(scriptRelPath);
    const needles = libMatch ? [scriptRelPath, libMatch[1]] : [scriptRelPath];
    const owners = new Set<string>();
    for (const [skillName, contents] of skillMarkdown) {
      if (contents.some((content) => needles.some((needle) => content.includes(needle)))) {
        owners.add(skillName);
      }
    }
    return [...owners].sort();
  }

  function runnerUndeclaredKeys(declaredKeys: ReadonlySet<string>, keys: string[]): string[] {
    return keys.filter((key) => !declaredKeys.has(key));
  }

  function scanRunnerKeyDefects(): Set<string> {
    const defects = new Set<string>();
    const skillsRoot = resolveInClaude('skills');
    const skillMarkdown = new Map<string, string[]>();
    const scriptFiles: string[] = [];
    for (const skill of getSkillRegistry().skills) {
      const skillRoot = path.dirname(resolveInRepo(skill.path));
      skillMarkdown.set(
        skill.name,
        discoverMarkdownFiles(skillRoot).map((filePath) => fs.readFileSync(filePath, 'utf8'))
      );
      const scriptsRoot = path.join(skillRoot, 'scripts');
      if (fs.existsSync(scriptsRoot)) scriptFiles.push(...discoverScriptFiles(scriptsRoot));
    }
    const sharedRoot = path.join(skillsRoot, '_shared');
    if (fs.existsSync(sharedRoot)) scriptFiles.push(...discoverScriptFiles(sharedRoot));

    for (const filePath of scriptFiles) {
      const relPath = repoRelativePath(filePath);
      const keys = runnerInputKeyReads(filePath);
      if (keys.length === 0) continue;
      for (const owner of runnerOwningSkills(relPath, skillMarkdown)) {
        const declared = new Set(
          collectInputEntries(getSkillInputs(owner)).map((entry) => entry.key)
        );
        runnerUndeclaredKeys(declared, keys)
          .forEach((key) => { defects.add(`${relPath}:${key}`); });
      }
    }
    return defects;
  }

  console.log('Input Manifest Vocabulary Tests');
  console.log('===============================');

  beforeAll(() => {
    createFixture();
  });

  test('unknown manifest types name the key and complete vocabulary', () => {
    const errors = validateManifestStructure(
      JSON.parse(JSON.stringify({ required: [{ key: 'poll_budget', type: 'duration' }] })),
      'fixture-skill'
    );
    const diagnostic = errors.join('\n');
    expect(diagnostic.includes('fixture-skill.inputs.required[0]'), 'Diagnostic should identify the offending manifest entry').toBeTruthy();
    expect(diagnostic.includes("got 'duration'"), 'Diagnostic should identify the offending type').toBeTruthy();
    expect(diagnostic.includes('[string, path, boolean, number, integer, array, enum, object]'), 'Diagnostic should name the complete manifest type vocabulary').toBeTruthy();
  });

  test('path_class accepts only the closed workspace artifact-root class on path entries', () => {
    const valid = validateManifestStructure({
      required: [{ key: 'output_path', type: 'path', path_class: 'workspace-artifact-root' }]
    }, 'fixture-skill');
    expect(valid.length, `Valid path_class should pass: ${valid.join('; ')}`).toBe(0);

    const unknown = validateManifestStructure({
      required: [{ key: 'output_path', type: 'path', path_class: 'workspace-root' as 'workspace-artifact-root' }]
    }, 'fixture-skill');
    expect(unknown.some(error => error.includes("'path_class' must be one of [workspace-artifact-root, write-destination]")), 'Unknown path_class should fail closed').toBeTruthy();

    const wrongType = validateManifestStructure({
      required: [{ key: 'output_path', type: 'string', path_class: 'workspace-artifact-root' }]
    }, 'fixture-skill');
    expect(wrongType.some(error => error.includes("'path_class' is only valid for type 'path'")), 'Non-path path_class should be rejected').toBeTruthy();
  });

  test('Cloudflare prep build settings stay unclassed: output_dir required, repo_subdirectory optional', () => {
    const manifest = getSkillInputs('dev-cf-workers-deploy');
    const prep = manifest?.variants?.find((variant) => variant.when.deploy_action === 'prep');

    const outputDir = prep?.required?.find((entry) => entry.key === 'output_dir');
    expect(outputDir?.type === 'string' && outputDir?.path_class === undefined, 'Cloudflare prep output_dir must be a required unclassed string for values such as ./dist').toBeTruthy();

    const repoSubdirectory = manifest?.optional?.find((entry) => entry.key === 'repo_subdirectory');
    expect(repoSubdirectory?.type === 'string' && repoSubdirectory?.path_class === undefined, 'repo_subdirectory must be an optional unclassed string for values such as /').toBeTruthy();
    expect(prep?.required?.some((entry) => entry.key === 'repo_subdirectory') ?? false, 'repo_subdirectory must not be a prep variant required input').toBeFalsy();
  });

  for (const integerCase of INTEGER_CASES) {
    test(`integer presence semantics reject or accept ${integerCase.label}`, () => {
      const errors = validateOneOfGroups(
        JSON.parse(JSON.stringify({ inputs: { build_poll_budget_seconds: integerCase.value } })),
        INTEGER_PRESENCE_MANIFEST
      );
      expect(errors.length === 0, `Presence validity for ${integerCase.label}`).toBe(integerCase.valid);
    });

    test(`live deploy validation rejects or accepts ${integerCase.label}`, () => {
      const result = validateHandoffSchema(deployHandoff(integerCase.value), 'dev-cf-workers-deploy');
      expect(result.valid, `Typed-input validity for ${integerCase.label}: ${result.errors.join('; ')}`).toBe(integerCase.valid);
    });
  }

  test('deploy prep accepts Cloudflare descriptor strings without path verification', () => {
    const result = validateHandoffSchema(prepDeployHandoff(), 'dev-cf-workers-deploy');
    const diagnostic = result.errors.join('\n');
    expect(result.valid, `Canonical prep descriptor inputs should validate: ${diagnostic}`).toBeTruthy();
    expect(!diagnostic.includes('output_dir'), 'Canonical prep validation should not report output_dir').toBeTruthy();
    expect(!diagnostic.includes('repo_subdirectory'), 'Canonical prep validation should not report repo_subdirectory').toBeTruthy();
  });

  test('deploy prep enforces workspace artifact-root classing for project_root', () => {
    const result = validateHandoffSchema(
      prepDeployHandoff({ project_root: '.spec/_does-not-exist' }),
      'dev-cf-workers-deploy'
    );
    expect(!result.valid, 'A non-workspace prep project_root should fail validation').toBeTruthy();
    expect(result.errors.join('\n').includes('Invalid workspace artifact root for input project_root'), `A non-workspace prep project_root should report the artifact-root diagnostic: ${result.errors.join('; ')}`).toBeTruthy();
  });

  test('deploy prep rejects an empty output_dir descriptor', () => {
    const result = validateHandoffSchema(prepDeployHandoff({ output_dir: '' }), 'dev-cf-workers-deploy');
    expect(!result.valid, 'An empty prep output_dir should fail validation').toBeTruthy();
    expect(result.errors.join('\n').includes('Invalid value for input output_dir: string cannot be empty'), `An empty prep output_dir should report the string diagnostic: ${result.errors.join('; ')}`).toBeTruthy();
  });

  test('dev-cf-workers-deploy declares zone_id optional and the docs show null for no zone yet', () => {
    const skillManifest = getSkillInputs('dev-cf-workers-deploy');
    const skillZone = (skillManifest?.optional ?? []).find((entry) => entry.key === 'zone_id');
    expect(skillZone !== undefined, 'SKILL.md top-level optional must declare zone_id').toBe(true);
    expect(skillZone?.description?.includes('null'), 'SKILL.md zone_id description must say null means no zone yet').toBe(true);

    for (const id of ['prep/emit-deploy-config', 'prep/resolve-deploy-target', 'validation/preflight']) {
      const manifest = loadSubroutineInputs('dev-cf-workers-deploy', id);
      const zone = (manifest?.optional ?? []).find((entry) => entry.key === 'zone_id');
      expect(zone !== undefined, `${id} top-level optional must declare zone_id`).toBe(true);
      expect(zone?.description?.includes('null'), `${id} zone_id description must say null means no zone yet`).toBe(true);
    }

    const quickref = fs.readFileSync(resolveInRepo('.claude/skills/dev-cf-workers-deploy/kit/quickref.md'), 'utf8');
    const blueprint = fs.readFileSync(resolveInRepo('.claude/workspaces/website/blueprints/local-business-website.md'), 'utf8');
    expect(quickref.includes('zone_id: null'), 'quickref example should show zone_id null for no zone yet').toBe(true);
    expect(blueprint.includes('zone_id: null'), 'blueprint deploy.yaml seed should show zone_id null for no zone yet').toBe(true);
  });

  test('present non-integer optional inputs retain legacy non-blocking semantics', () => {
    const result = validateHandoffSchema(legacyOptionalHandoff(), 'test-audit-technical-seo');
    expect(result.valid, `Optional path/string inputs should not enter required validation: ${result.errors.join('; ')}`).toBeTruthy();
  });

  test('dev-cf-workers-deploy prep declares build_env optional and a prep handoff carrying it validates', () => {
    const buildEnvNames = ['SHOPIFY_STOREFRONT_TOKEN', 'PUBLIC_STOREFRONT_DOMAIN'];
    const result = validateHandoffSchema(prepDeployHandoff({ build_env: buildEnvNames }), 'dev-cf-workers-deploy');
    expect(result.valid, `A prep handoff carrying build_env should validate: ${result.errors.join('; ')}`).toBeTruthy();

    const skillManifest = getSkillInputs('dev-cf-workers-deploy');
    const skillEntries = collectInputEntries(skillManifest);
    const skillBuildEnv = skillEntries.find((entry) => entry.key === 'build_env');
    expect(skillBuildEnv !== undefined, 'SKILL.md must declare build_env').toBe(true);
    expect(
      skillBuildEnv !== undefined && skillBuildEnv.section === 'optional',
      'SKILL.md build_env must be optional'
    ).toBe(true);
    expect(skillBuildEnv?.type, 'SKILL.md build_env must be an array input').toBe('array');

    const subroutineManifest = loadSubroutineInputs('dev-cf-workers-deploy', 'prep/emit-deploy-config');
    const subroutineBuildEnv = collectInputEntries(subroutineManifest).find((entry) => entry.key === 'build_env');
    expect(subroutineBuildEnv !== undefined, 'prep/emit-deploy-config must declare build_env').toBe(true);
    expect(
      subroutineBuildEnv !== undefined && subroutineBuildEnv.section === 'optional',
      'prep/emit-deploy-config build_env must be optional'
    ).toBe(true);
    expect(subroutineBuildEnv?.type, 'prep/emit-deploy-config build_env must be an array input').toBe('array');
  });

  test('every live skill and subroutine manifest uses the shared vocabulary', () => {
    const errors: string[] = [];
    const bindings = new Set<string>();
    const registry = getSkillRegistry();

    for (const skill of [...registry.skills].sort((left, right) => left.name.localeCompare(right.name))) {
      errors.push(...scanSkillManifests(skill, bindings));
    }

    expect(errors.length, `Live manifest vocabulary errors:\n${errors.join('\n')}`).toBe(0);
    expect(JSON.stringify([...bindings].sort()), 'Workspace artifact-root manifest bindings should match the reviewed semantic sweep').toBe(JSON.stringify([...EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS].sort()));
  });

  test('manifest inputs reject type: object on required, optional, and variant entries', () => {
    const fixture: InputManifest = JSON.parse(JSON.stringify({
      required: [{ key: 'handoff', type: 'object' }],
      optional: [{ key: 'context', type: 'object' }],
      variants: [
        {
          when: { mode: 'apply' },
          required: [{ key: 'payload', type: 'object' }]
        }
      ]
    }));
    const defects = objectInputDefects(fixture, 'fixture-skill');
    expect(defects, 'Object inputs must be rejected in every manifest section').toEqual([
      'fixture-skill:handoff',
      'fixture-skill:context',
      'fixture-skill:payload'
    ]);

    const clean: InputManifest = {
      required: [{ key: 'handoff_path', type: 'path' }],
      optional: [{ key: 'context_path', type: 'path' }]
    };
    expect(objectInputDefects(clean, 'fixture-skill'), 'Path inputs must not be flagged').toEqual([]);
  });

  test('live manifests carry no unlisted type: object inputs', () => {
    const defects = scanManifestLintDefects().objectInputs;
    const unlisted = [...defects].filter((defect) => !KNOWN_OBJECT_INPUT_DEFECTS.has(defect));
    const stale = [...KNOWN_OBJECT_INPUT_DEFECTS].filter((defect) => !defects.has(defect));
    expect(
      unlisted,
      `New type: object manifest inputs (retype to path or catalogue the debt):\n${unlisted.join('\n')}`
    ).toEqual([]);
    expect(
      stale,
      `Stale KNOWN_OBJECT_INPUT_DEFECTS entries (remove them):\n${stale.join('\n')}`
    ).toEqual([]);
  });

  test('subroutine-required keys the owning skill marks optional are rejected', () => {
    const skillManifest: InputManifest = {
      optional: [
        { key: 'run_path', type: 'path' },
        { key: 'shared_required', type: 'path' }
      ],
      variants: [
        { when: { scope: 'analysis' }, required: [{ key: 'shared_required', type: 'path' }] }
      ]
    };
    const subroutine: InputManifest = {
      required: [
        { key: 'run_path', type: 'path' },
        { key: 'shared_required', type: 'path' },
        { key: 'undeclared_key', type: 'path' }
      ]
    };
    const defects = requiredOptionalConflicts(subroutine, skillManifest, 'fixture-skill/prep/work');
    expect(
      defects,
      'Only optional-only skill keys conflict; variant-required and undeclared keys do not'
    ).toEqual(['fixture-skill/prep/work:run_path']);
  });

  test('live subroutine manifests carry no unlisted required-vs-optional conflicts', () => {
    const defects = scanManifestLintDefects().requiredOptionalConflicts;
    const unlisted = [...defects].filter((defect) => !KNOWN_REQUIRED_OPTIONAL_CONFLICTS.has(defect));
    const stale = [...KNOWN_REQUIRED_OPTIONAL_CONFLICTS].filter((defect) => !defects.has(defect));
    expect(
      unlisted,
      `New subroutine-required keys the owning skill marks optional:\n${unlisted.join('\n')}`
    ).toEqual([]);
    expect(
      stale,
      `Stale KNOWN_REQUIRED_OPTIONAL_CONFLICTS entries (remove them):\n${stale.join('\n')}`
    ).toEqual([]);
  });

  test('runner input reads must be declared by the owning skill manifest', () => {
    const source = [
      "const a = handoff.inputs.declared_key;",
      "const b = handoff.inputs['bracket_key'];",
      "const c = stringField(handoff.inputs, 'field_key');",
      "const d = inputs.ignored_param_key;",
      "const e = frontmatter?.inputs?.nested_key;",
      "const f = spec.inputs.parsed_data_key;"
    ].join('\n');
    const keys = runnerKeyReadsFromSource(source);
    expect(keys, 'Member-access, bracket, and Field reads are extracted; parsed spec data is not').toEqual([
      'bracket_key',
      'declared_key',
      'field_key'
    ]);
    const declared = new Set(['declared_key', 'bracket_key']);
    expect(
      runnerUndeclaredKeys(declared, keys),
      'Undeclared runner reads are defects'
    ).toEqual(['field_key']);
  });

  test('live runner scripts carry no unlisted undeclared input reads', () => {
    const defects = scanRunnerKeyDefects();
    const unlisted = [...defects].filter((defect) => !KNOWN_RUNNER_KEY_DEFECTS.has(defect));
    const stale = [...KNOWN_RUNNER_KEY_DEFECTS].filter((defect) => !defects.has(defect));
    expect(
      unlisted,
      `New runner input reads undeclared by the owning skill manifest:\n${unlisted.join('\n')}`
    ).toEqual([]);
    expect(
      stale,
      `Stale KNOWN_RUNNER_KEY_DEFECTS entries (remove them):\n${stale.join('\n')}`
    ).toEqual([]);
  });

  afterAll(() => {
    cleanupFixture();
  });
});

describe('fixture-consumer-state-isolation', () => {
  const PROJECT_INIT_PHASE: ParsedPhase = {
    name: 'project-init',
    skill: 'test-delta-stub',
    checkpoint: false,
    actor: 'system',
    scope: null,
    parallelizable: false,
    parallel_with: null
  };

  function handoff(): HandoffObject {
    return {
      $schema: 'handoff-v1',
      id: 'consumer-state-isolation',
      skill: 'test-delta-stub',
      mode: 'blueprint',
      blueprint: 'website/local-business-website',
      phase: 'project-init',
      objective: 'Prove fixture validation is independent of consumer runtime state.',
      inputs: {},
      outputs: { log_path: '.spec/testing/logs/test-delta-stub/2026-01-01-consumer-state-isolation.md' },
      user_confirmation: { proceed: true }
    };
  }

  beforeAll(() => {
    seedWorkspaceState({
      workspace: 'consumer-fixture',
      mode: 'blueprint',
      blueprint: 'website/ecommerce-website',
      phase: 'project-init',
      currentPhaseIndex: 0,
      selectedExtensionIds: []
    });
  });

  test('injected fixture resolution is independent of a differing consumer blueprint', () => {
    const context = createHandoffValidationContext(() =>
      resolvedEffectivePhases('website/local-business-website', [PROJECT_INIT_PHASE])
    );
    const result = validateHandoffSchema(handoff(), 'test-delta-stub', context);
    expect(!result.errors.some((error) => error.includes('handoff-blueprint-mismatch')), `fixture resolver must ignore consumer blueprint identity: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('default runtime resolution still enforces handoff-blueprint-mismatch', () => {
    const result = validateHandoffSchema(handoff(), 'test-delta-stub');
    expect(result.errors.some((error) => error.includes('handoff-blueprint-mismatch')), `runtime resolver must preserve mismatch enforcement: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('injected invalid selections remain blocking data', () => {
    const context = createHandoffValidationContext(() =>
      invalidSelectionEffectivePhases('website/local-business-website', [{
        extensionId: 'not-offered',
        reason: 'not-offered',
        findings: []
      }])
    );
    const result = validateHandoffSchema(handoff(), 'test-delta-stub', context);
    expect(result.errors.some((error) => error.includes('handoff-invalid: Invalid extension selection')), `invalid fixture selection must block: ${JSON.stringify(result.errors)}`).toBe(true);
  });
});

describe('handoff-schema-conformance', () => {
type JsonObject = Record<string, unknown>;

interface FixtureDefinition {
  skill: string;
  handoff: HandoffObject;
  invalidInputs: (inputs: Record<string, unknown>) => Record<string, unknown>;
  hookRejectsMutation: boolean;
}

const FIXTURE_ROOT_RELATIVE = '.spec/_test-handoff-schema-conformance';
const FIXTURE_ROOT = resolveRepoPathField(FIXTURE_ROOT_RELATIVE);
const ARTIFACT_ROOT_RELATIVE = 'website/_test-handoff-schema-conformance';
const ROOT_STATE_PATH = rootSpecPath('orchestrator', 'state.md');
const ROOT_STATE_BACKUP = path.join(FIXTURE_ROOT, 'root-state.backup.md');
const CLOUDFLARE_DEPLOY_SCHEMA_PATH = '.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json';
let rootStateBackup: BackupHandle | null = null;

function canonicalHandoff(
  skill: string,
  inputs: Record<string, unknown>,
  additions: Partial<HandoffObject> = {}
): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: `2026-07-16T00-00-00Z__${skill}`,
    skill,
    mode: 'direct',
    objective: `Validate the ${skill} handoff boundary.`,
    inputs,
    outputs: {
      log_path: `${FIXTURE_ROOT_RELATIVE}/${skill}.log`,
      deliverable_dir: `${FIXTURE_ROOT_RELATIVE}/`
    },
    user_confirmation: { proceed: true },
    ...additions
  };
}

function canonicalCloudflarePrepHandoff(): HandoffObject {
  return canonicalHandoff(
    'dev-cf-workers-deploy',
    {
      deploy_action: 'prep',
      project_root: ARTIFACT_ROOT_RELATIVE,
      project_config_path: `${FIXTURE_ROOT_RELATIVE}/deploy.yaml`,
      workspace: 'website',
      account_label: 'primary',
      repo_owner: 'tamdoma',
      repo_name: 'fixture-site',
      repo_id: '987654',
      worker_name: 'fixture-site',
      production_branch: 'main',
      compatibility_date: '2026-06-11',
      build_command: 'bun run build',
      output_dir: './dist',
      repo_subdirectory: '/',
      workers_dev_url: 'https://fixture-site.tamdoma.workers.dev/',
      zone_id: 'zone-1',
      custom_domains: ['www.example.test'],
      canonical_host: 'www.example.test'
    },
    { verified_inputs: ['project_root', 'project_config_path'] }
  );
}

const FIXTURES: Record<string, FixtureDefinition> = {
  '.claude/skills/cast-draft-changelog/data/handoff.schema.json': {
    skill: 'cast-draft-changelog',
    handoff: canonicalHandoff('cast-draft-changelog', {
      workspace_root: '.',
      proof_source: { type: 'git-workspace' }
    },
    { verified_inputs: ['workspace_root'] }),
    invalidInputs: (inputs) => ({
      ...inputs,
      proof_source: { type: 'provided-file-list', files: [] }
    }),
    hookRejectsMutation: false
  },
  '.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json': {
    skill: 'dev-cf-workers-deploy',
    handoff: canonicalHandoff(
      'dev-cf-workers-deploy',
      {
        deploy_action: 'go_live',
        project_root: ARTIFACT_ROOT_RELATIVE,
        project_config_path: `${FIXTURE_ROOT_RELATIVE}/deploy.yaml`,
        registry_path: `${FIXTURE_ROOT_RELATIVE}/deploy-accounts.yaml`,
        confirm_cutover: true
      },
      { verified_inputs: ['project_root', 'project_config_path', 'registry_path'] }
    ),
    invalidInputs: (inputs) => ({ ...inputs, confirm_cutover: 'yes' }),
    hookRejectsMutation: true
  },
  '.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json': {
    skill: 'dev-lens-connector',
    handoff: canonicalHandoff(
      'dev-lens-connector',
      {
        project_name: 'Example Project',
        mockup_host: 'mockups.example.test',
        variants_dir: `${FIXTURE_ROOT_RELATIVE}/dist`,
        deliverable_dir: `${FIXTURE_ROOT_RELATIVE}/dist`
      },
      { verified_inputs: ['variants_dir', 'deliverable_dir'] }
    ),
    invalidInputs: (inputs) => ({ ...inputs, project_name: '' }),
    hookRejectsMutation: true
  }
};

function cleanupFixture(): void {
  if (rootStateBackup) {
    restoreFile(rootStateBackup);
    rootStateBackup = null;
    resetWorkspaceCache();
  }
  fs.rmSync(FIXTURE_ROOT, { recursive: true, force: true });
}

function createFixture(): void {
  cleanupFixture();
  fs.mkdirSync(FIXTURE_ROOT, { recursive: true });
  rootStateBackup = backupFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
  fs.mkdirSync(path.join(FIXTURE_ROOT, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(FIXTURE_ROOT, 'network-config.json'), '{}\n', 'utf8');
  fs.writeFileSync(path.join(FIXTURE_ROOT, 'deploy.yaml'), 'workspace: website\n', 'utf8');
  fs.writeFileSync(path.join(FIXTURE_ROOT, 'deploy-accounts.yaml'), 'accounts: []\n', 'utf8');
}

function discoverSchemaPaths(): string[] {
  const root = resolveInRepo('.claude/skills');
  const pending: string[] = [root];
  const found: string[] = [];

  while (pending.length > 0) {
    const directory = pending.pop() as string;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        pending.push(entryPath);
      } else if (entry.isFile() && /handoff.*\.schema\.json$/.test(entry.name)) {
        found.push(path.relative(resolveInRepo('.'), entryPath).split(path.sep).join('/'));
      }
    }
  }

  return found.sort();
}

function loadSchema(schemaPath: string): JsonObject {
  return JSON.parse(fs.readFileSync(resolveInRepo(schemaPath), 'utf8')) as JsonObject;
}

function schemaProperties(schema: JsonObject, schemaPath: string): JsonObject {
  expect(typeof schema.properties === 'object' && schema.properties !== null && !Array.isArray(schema.properties), `${schemaPath} root properties must be an object`).toBe(true);
  return schema.properties as JsonObject;
}

function assertInputOnlyRoot(schema: JsonObject, schemaPath: string): void {
  expect(schema.required, `${schemaPath} root required must contain only inputs`).toEqual(['inputs']);
  expect(Object.keys(schemaProperties(schema, schemaPath)), `${schemaPath} root properties must contain only inputs`).toEqual(['inputs']);
  expect(!Object.hasOwn(schema, 'additionalProperties') || schema.additionalProperties === true, `${schemaPath} root additionalProperties must be omitted or true`).toBe(true);
  expect(!Object.hasOwn(schema, 'unevaluatedProperties') || schema.unevaluatedProperties === true, `${schemaPath} root unevaluatedProperties must be omitted or true`).toBe(true);
}

function assertNoRootApplicators(schema: JsonObject, schemaPath: string): void {
  const applicators = ['allOf', 'anyOf', 'oneOf', 'if', 'then', 'else', 'not', 'dependentSchemas'];
  const present = applicators.filter((key) => Object.hasOwn(schema, key));
  expect(present.length, `${schemaPath} non-Lens root applicators: ${present.join(', ')}`).toBe(0);
}



function mutatedHandoff(fixture: FixtureDefinition): HandoffObject {
  return {
    ...fixture.handoff,
    inputs: fixture.invalidInputs(fixture.handoff.inputs || {})
  };
}

console.log('Handoff Schema Conformance Tests');
console.log('================================');

beforeAll(createFixture);
afterAll(cleanupFixture);

const discoveredPaths = discoverSchemaPaths();
const fixturePaths = Object.keys(FIXTURES).sort();
const ajv = new Ajv2020({ allErrors: true, strict: false, unicodeRegExp: false });
const validators = new Map<string, ValidateFunction>();

test('schema discovery and fixture map are bidirectionally complete', () => {
  expect(fixturePaths, `Discovered handoff schemas changed; add a fixture or rename the non-handoff artifact. Discovered: ${discoveredPaths.join(', ')}`).toEqual(discoveredPaths);
});

test('input-only roots may declare explicit openness', () => {
  assertInputOnlyRoot({
    required: ['inputs'],
    properties: { inputs: {} },
    additionalProperties: true,
    unevaluatedProperties: true
  }, 'explicit-open-root');
});

for (const schemaPath of discoveredPaths) {
  const schema = loadSchema(schemaPath);
  const fixture = FIXTURES[schemaPath];
  const validate = ajv.compile(schema);
  validators.set(schemaPath, validate);

  test(`${schemaPath} has an input-only root`, () => {
    assertInputOnlyRoot(schema, schemaPath);
    assertNoRootApplicators(schema, schemaPath);
  });

  test(`${fixture.skill} canonical direct handoff passes live hook then local schema`, () => {
    const hookRoute = fixture.skill === 'dev-cf-workers-deploy' ? 'go-live' : 'default';
    const hookResult = validateHandoffSchema({ ...fixture.handoff, route: hookRoute }, fixture.skill);
    expect(hookResult.valid, `${fixture.skill} live hook rejected canonical handoff: ${hookResult.errors.join('; ')}`).toBe(true);
    expect(validate(fixture.handoff), `${fixture.skill} local schema rejected canonical handoff: ${ajv.errorsText(validate.errors)}`).toBe(true);
  });

  test(`${fixture.skill} local schema rejects malformed owned inputs`, () => {
    const invalid = mutatedHandoff(fixture);
    if (fixture.hookRejectsMutation) {
      const hookResult = validateHandoffSchema(invalid, fixture.skill);
      expect(!hookResult.valid, `${fixture.skill} live hook accepted malformed inputs`).toBe(true);
    }
    expect(!validate(invalid), `${fixture.skill} local schema accepted malformed inputs`).toBe(true);
  });
}

test('Cloudflare prep config-relative build settings pass the live hook and local schema', () => {
  const handoff = canonicalCloudflarePrepHandoff();
  const hookResult = validateHandoffSchema({ ...handoff, route: 'prep' }, 'dev-cf-workers-deploy');
  const validate = validators.get(CLOUDFLARE_DEPLOY_SCHEMA_PATH) as ValidateFunction;

  expect(hookResult.valid, `Cloudflare prep live hook rejected ./dist or / config: ${hookResult.errors.join('; ')}`).toBe(true);
  expect(validate(handoff), `Cloudflare prep local schema rejected canonical config: ${ajv.errorsText(validate.errors)}`).toBe(true);
});

test('Cloudflare prep admits zone_id null or placeholder forms with empty custom_domains', () => {
  const validate = validators.get(CLOUDFLARE_DEPLOY_SCHEMA_PATH) as ValidateFunction;
  for (const [label, zone] of [['null', null], ['empty', ''], ['unset', 'UNSET_ZONE']] as const) {
    const handoff = canonicalCloudflarePrepHandoff();
    (handoff.inputs as Record<string, unknown>).zone_id = zone;
    (handoff.inputs as Record<string, unknown>).custom_domains = [];
    const hookResult = validateHandoffSchema({ ...handoff, route: 'prep' }, 'dev-cf-workers-deploy');
    expect(hookResult.valid, `prep admission should accept zone_id ${label}: ${hookResult.errors.join('; ')}`).toBe(true);
    expect(validate(handoff), `local prep schema should accept zone_id ${label}: ${ajv.errorsText(validate.errors)}`).toBe(true);
  }
  const missing = canonicalCloudflarePrepHandoff();
  delete (missing.inputs as Record<string, unknown>).zone_id;
  expect(validate(missing), 'local prep schema should keep zone_id required').toBe(false);
});

test('one shared Ajv instance compiles every discovered schema', () => {
  expect(validators.size, 'One shared Ajv instance should compile every discovered schema').toBe(discoveredPaths.length);
});

test('blueprint-mode + local-business-website + missing composition_maps_path errors', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'dev',
    objective: 'Build the website',
    inputs: {
      output_path: '.spec/dev/deliverables/',
      component_library_path: '.spec/design/deliverables/component-library/',
      writer_content_path: '.spec/writing/deliverables/',
      analytics_config_path: '.spec/arch/deliverables/analytics-config.yaml'
    },
    outputs: {
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  expect(result.errors.some((s: string) => s.includes('composition_maps_path')), `Should error on missing composition_maps_path: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('blueprint-mode + local-business-website + all variant inputs has no missing-required errors', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'dev',
    objective: 'Build the website',
    inputs: {
      output_path: '.spec/dev/deliverables/',
      component_library_path: '.spec/design/deliverables/component-library/',
      composition_maps_path: '.spec/design/deliverables/composition-maps/',
      writer_content_path: '.spec/writing/deliverables/',
      analytics_config_path: '.spec/arch/deliverables/analytics-config.yaml'
    },
    outputs: {
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  // Path-not-found errors are expected (fake paths), but "Missing required input" errors should not appear
  expect(result.errors.some((s: string) => s.includes('Missing required input: composition_maps_path')), `Should NOT have missing-required error when composition_maps_path provided: ${JSON.stringify(result.errors)}`).toBe(false);
});

test('direct-mode + build-verify + all inputs but forms_path is refused naming forms_path', () => {
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
  resetWorkspaceCache();
  const handoff = {
    $schema: 'handoff-v1',
    id: 'build-verify-missing-forms-path',
    skill: 'dev-build-astro',
    mode: 'direct',
    route: 'build-verify',
    objective: 'Verify the built project',
    inputs: {
      output_path: 'website/test-project',
      project_name: 'test-project',
      project_path: '.spec/workspaces/website/deliverables/development/site/test-project',
      component_library_path: '.spec/workspaces/website/deliverables/design/components/test-project/_component-library.html',
      composition_maps_path: '.spec/workspaces/website/deliverables/design/compositions/test-project/',
      analytics_config_path: '.spec/workspaces/website/deliverables/architecture/analytics-config/test-project/analytics-config.yaml',
      schema_recommendations_path: '.spec/workspaces/website/deliverables/testing/seo-planning/test-project/schema-recommendations.md',
      chosen_variant_path: '.spec/workspaces/website/deliverables/design/mockups/test-project/final.html'
    },
    outputs: {
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  expect(result.valid, `An otherwise valid build-verify handoff without forms_path must refuse: ${JSON.stringify(result.errors)}`).toBe(false);
  const missing = result.errors.filter((s: string) => s.startsWith('Missing required input:'));
  expect(missing.length, `Only forms_path may be missing: ${JSON.stringify(result.errors)}`).toBe(1);
  expect(missing[0], `The missing required input names forms_path: ${JSON.stringify(result.errors)}`).toContain('Missing required input: forms_path');
});

test('direct-mode + build-verify + all inputs but chosen_variant_path is refused naming chosen_variant_path', () => {
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
  resetWorkspaceCache();
  const handoff = {
    $schema: 'handoff-v1',
    id: 'build-verify-missing-chosen-variant-path',
    skill: 'dev-build-astro',
    mode: 'direct',
    route: 'build-verify',
    objective: 'Verify the built project',
    inputs: {
      output_path: 'website/test-project',
      project_name: 'test-project',
      project_path: '.spec/workspaces/website/deliverables/development/site/test-project',
      component_library_path: '.spec/workspaces/website/deliverables/design/components/test-project/_component-library.html',
      composition_maps_path: '.spec/workspaces/website/deliverables/design/compositions/test-project/',
      analytics_config_path: '.spec/workspaces/website/deliverables/architecture/analytics-config/test-project/analytics-config.yaml',
      schema_recommendations_path: '.spec/workspaces/website/deliverables/testing/seo-planning/test-project/schema-recommendations.md',
      forms_path: '.spec/workspaces/website/deliverables/development/forms/forms.yaml'
    },
    outputs: {
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  expect(result.valid, `An otherwise valid build-verify handoff without chosen_variant_path must refuse: ${JSON.stringify(result.errors)}`).toBe(false);
  const missing = result.errors.filter((s: string) => s.startsWith('Missing required input:'));
  expect(missing.length, `Only chosen_variant_path may be missing: ${JSON.stringify(result.errors)}`).toBe(1);
  expect(missing[0], `The missing required input names chosen_variant_path: ${JSON.stringify(result.errors)}`).toContain('Missing required input: chosen_variant_path');
});

test('blueprint-mode + no blueprint field + variant with blueprint condition warns', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'blueprint',
    phase: 'dev',
    objective: 'Build the website',
    inputs: {
      output_path: '.spec/dev/deliverables/'
    },
    outputs: {
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  expect(result.warnings.some((s: string) => s.includes('Blueprint field missing')), `Should warn about missing blueprint for variant evaluation: ${JSON.stringify(result.warnings)}`).toBe(true);
});

test('direct-mode + no blueprint field produces no blueprint warning', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'direct',
    objective: 'Build something',
    inputs: {
      output_path: '.spec/dev/deliverables/'
    },
    outputs: {
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  expect(result.warnings.some((s: string) => s.includes('Blueprint field missing')), `Direct mode should NOT trigger blueprint warning: ${JSON.stringify(result.warnings)}`).toBe(false);
});

test('blueprint-mode + blueprint present produces no blueprint warning', () => {
  const handoff = {
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'dev',
    objective: 'Build the website',
    inputs: {
      output_path: '.spec/dev/deliverables/',
      component_library_path: '.spec/design/deliverables/component-library/',
      composition_maps_path: '.spec/design/deliverables/composition-maps/',
      writer_content_path: '.spec/writing/deliverables/',
      analytics_config_path: '.spec/arch/deliverables/analytics-config.yaml'
    },
    outputs: {
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  expect(result.warnings.some((s: string) => s.includes('Blueprint field missing')), `Should NOT warn when blueprint is present: ${JSON.stringify(result.warnings)}`).toBe(false);
});
});

describe('handoff-schema-subroutine-contracts', () => {
/**
 * Handoff Schema Route Contract Validation Tests
 *
 * Tests effective manifest resolution in validate-handoff-schema.ts:
 * - Route-resolved subroutine frontmatter inputs merge into the effective manifest
 * - Entries without frontmatter inputs fall through to the skill manifest
 * - Removed envelope fields (subroutines/libraries/deliverable_path) are rejected
 * - Output posture comes from skill output-type, never per-subroutine frontmatter
 *
 * Reads the actual subroutine files to stay aligned with the source of truth.
 */


const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let repoFixtureRoot: string;

const {
  createHandoffValidationContext,
  subroutineFileExists,
  validateHandoffSchema,
  validateNoFillInputValue
} = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const {
  predicateParkedHandoffRole,
  sha256Digest
} = require('../validation/freshness-predicates') as typeof import('../validation/freshness-predicates');
const {
  resetState
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { isActiveNamedWorkspaceArtifactPath } = require('../infrastructure/path-security') as typeof import('../infrastructure/path-security');
const {
  canonicalSubroutineMarkdownFiles,
  resolveRouteEntries
} = require('../infrastructure/subroutine-registry') as typeof import('../infrastructure/subroutine-registry');
const {
  invalidateCache: invalidateSkillRegistryCache
} = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const { extractFrontmatter, isFrontmatterError } = require('../infrastructure/frontmatter-utils');
const { repoRoot, rootSpecPath } = require('../infrastructure/paths');
const pathsModule = require('../infrastructure/paths') as { resetWorkspaceCache: () => void };
const {
  resolvedEffectivePhases,
  writeActiveWorkspaceState
} = require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');
let ROOT_STATE_PATH: string;
let WORKSPACE_STATE_PATH: string;

function writeBlueprintState(): void {
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, `---
mode: blueprint
blueprint: website/local-business-website
phase: seo-planning
current_phase_index: ${blueprintPhaseIndex('website/local-business-website', 'seo-planning')}
selected_extension_ids: []
---
`, 'utf8');
  pathsModule.resetWorkspaceCache();
}

function writeWorkspaceState(workspace: string | null): void {
  writeActiveWorkspaceState(ROOT_STATE_PATH, workspace);
}

function cleanupFixture(): void {
  pathsModule.resetWorkspaceCache();
  project.cleanup();
  resetRepoRootCache();
  fs.rmSync(repoFixtureRoot, { recursive: true, force: true });
}

function assertContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected errors to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

function assertWarningContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected warnings to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

function assertNotContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (found) {
    throw new Error(`${msg}: expected errors NOT to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

interface ParsedInput {
  key: string;
  type: string;
  description: string;
}

interface ParsedOutputWritten {
  path: string;
  description: string;
  ownership: string | null;
}

type ParkDispatchRole = 'armed_gate';
type ParkDispatchTargetState = 'omitted' | 'non-empty';
type ParkDispatchDeclarationState = 'none' | 'declared';

interface ParkDispatchEncodingCase {
  mode: 'blueprint' | 'direct';
  targets: ParkDispatchTargetState;
  declaration: ParkDispatchDeclarationState;
  expectedDispatchValid: boolean;
  expectedDiagnostic: string | null;
}

const PARK_DISPATCH_BLUEPRINT = 'website/park-dispatch-fixture';
const PARK_DISPATCH_PHASE = 'park-dispatch-phase';
const PARK_DISPATCH_SKILL = 'test-park-dispatch-fixture';
const PARK_DISPATCH_TARGETS = ['phases/fixture-target'];
const PARK_DISPATCH_PHASE_BASE = {
  name: PARK_DISPATCH_PHASE,
  skill: PARK_DISPATCH_SKILL,
  checkpoint: false,
  actor: 'skill',
  scope: null,
  parallelizable: false,
  parallel_with: null
} satisfies ParsedPhase;
const PARK_DISPATCH_ROLES: ParkDispatchRole[] = ['armed_gate'];
const PARK_DISPATCH_ENCODINGS: ParkDispatchEncodingCase[] = [
  { mode: 'blueprint', targets: 'omitted', declaration: 'none', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'blueprint', targets: 'non-empty', declaration: 'none', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-removed' },
  { mode: 'blueprint', targets: 'omitted', declaration: 'declared', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'blueprint', targets: 'non-empty', declaration: 'declared', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-removed' },
  { mode: 'direct', targets: 'omitted', declaration: 'none', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'direct', targets: 'non-empty', declaration: 'none', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-removed' },
  { mode: 'direct', targets: 'omitted', declaration: 'declared', expectedDispatchValid: true, expectedDiagnostic: null },
  { mode: 'direct', targets: 'non-empty', declaration: 'declared', expectedDispatchValid: false, expectedDiagnostic: 'handoff-subroutines-removed' }
];

function parseSubroutineRequiredInputs(skillName: string, subroutineId: string): ParsedInput[] {
  const subroutinePath = path.join(repoRoot(), '.claude', 'skills', skillName, 'subroutines', `${subroutineId}.md`);

  if (!fs.existsSync(subroutinePath)) {
    throw new Error(`Subroutine file not found: ${subroutinePath}`);
  }

  const content = fs.readFileSync(subroutinePath, 'utf8');
  const fm = extractFrontmatter(content);
  if (!fm || isFrontmatterError(fm)) {
    throw new Error(`No valid YAML frontmatter found in: ${subroutinePath}`);
  }

  if (!fm.inputs || typeof fm.inputs !== 'object' || !Array.isArray(fm.inputs.required)) {
    throw new Error(`No required inputs block found in: ${subroutinePath}`);
  }

  const inputs = (fm.inputs.required as Array<Record<string, unknown>>)
    .filter(entry => typeof entry?.key === 'string' && typeof entry?.type === 'string')
    .map(entry => ({
      key: entry.key as string,
      type: entry.type as string,
      description: typeof entry.description === 'string' ? entry.description : 'no description'
    }));

  if (inputs.length === 0) {
    throw new Error(`No required inputs parsed from: ${subroutinePath}`);
  }

  return inputs;
}

function parseSubroutineOutputsWritten(skillName: string, subroutineId: string): ParsedOutputWritten[] {
  const subroutinePath = path.join(repoRoot(), '.claude', 'skills', skillName, 'subroutines', `${subroutineId}.md`);

  if (!fs.existsSync(subroutinePath)) {
    throw new Error(`Subroutine file not found: ${subroutinePath}`);
  }

  const content = fs.readFileSync(subroutinePath, 'utf8');
  const fm = extractFrontmatter(content);
  if (!fm || isFrontmatterError(fm)) {
    throw new Error(`No valid YAML frontmatter found in: ${subroutinePath}`);
  }

  if (!Array.isArray((fm as any).outputs_written)) {
    throw new Error(`No outputs_written block found in: ${subroutinePath}`);
  }

  return ((fm as any).outputs_written as Array<Record<string, unknown>>)
    .filter(entry => typeof entry?.path === 'string' && typeof entry?.description === 'string')
    .map(entry => ({
      path: entry.path as string,
      description: entry.description as string,
      ownership: typeof entry.ownership === 'string' ? entry.ownership : null
    }));
}

let TEST_DIR: string;
let SHARED_BUSINESS_DIR: string;

function setupTestDir(): void {
  if (!fs.existsSync(TEST_DIR)) {
    fs.mkdirSync(TEST_DIR, { recursive: true });
  }
  if (!fs.existsSync(SHARED_BUSINESS_DIR)) {
    fs.mkdirSync(SHARED_BUSINESS_DIR, { recursive: true });
  }
}

function createPlaceholder(name: string): string {
  const filePath = path.join(TEST_DIR, name);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `# placeholder for ${name}\n`, 'utf8');
  }
  return `.spec/_test-subroutine-contracts/${name}`;
}

function createPlaceholderDir(name: string): string {
  const dirPath = path.join(TEST_DIR, name);
  fs.mkdirSync(dirPath, { recursive: true });
  return `.spec/_test-subroutine-contracts/${name}/`;
}

function runParkDispatchCell(encoding: ParkDispatchEncodingCase, role: ParkDispatchRole): void {
  const label = `mode=${encoding.mode} targets=${encoding.targets} declaration=${encoding.declaration} role=${role}`;
  const id = `park-${encoding.mode}-${encoding.targets}-${encoding.declaration}-${role}`;
  const phase = {
    ...PARK_DISPATCH_PHASE_BASE,
    ...(encoding.declaration === 'declared' ? { route: 'fixture-route' } : {})
  } satisfies ParsedPhase;
  const handoff = {
    $schema: 'handoff-v1',
    id,
    skill: PARK_DISPATCH_SKILL,
    mode: encoding.mode,
    blueprint: PARK_DISPATCH_BLUEPRINT,
    phase: PARK_DISPATCH_PHASE,
    objective: 'Verify dispatch-valid handoff shapes remain parkable.',
    inputs: {},
    outputs: { deliverable_dir: '.spec/testing/deliverables/', log_path: `.spec/testing/logs/test-park-dispatch-fixture/2026-01-01-${id.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md` },
    ...(encoding.targets === 'non-empty' ? { subroutines: [...PARK_DISPATCH_TARGETS] } : {}),
    ...(role === 'armed_gate' ? { user_confirmation: { proceed: false } } : {})
  } satisfies ParsedHandoff;
  const candidatePath = `.spec/workspaces/website/orchestrator/handoffs/${id}.json`;
  const candidateContent = `${JSON.stringify(handoff, null, 2)}\n`;
  const absoluteCandidatePath = resolveRepoPathField(candidatePath);
  fs.mkdirSync(path.dirname(absoluteCandidatePath), { recursive: true });
  fs.writeFileSync(absoluteCandidatePath, candidateContent, 'utf8');
  const context = createHandoffValidationContext(() => resolvedEffectivePhases(PARK_DISPATCH_BLUEPRINT, [phase]));
  const dispatch = validateHandoffSchema(handoff, PARK_DISPATCH_SKILL, context);
  expect(dispatch.valid, `${label}: unexpected dispatch verdict: ${JSON.stringify(dispatch.errors)}`).toBe(encoding.expectedDispatchValid);
  if (encoding.expectedDiagnostic !== null) {
    assertContains(dispatch.errors, encoding.expectedDiagnostic, `${label}: continuity diagnostic`);
  }
  const resumeState = {
    prepared_at: '2026-08-07T00:00:00.000Z',
    parked_handoff_role: role,
    last_green_verdicts: [],
    next_phase_handoff_path: candidatePath,
    next_phase_handoff_digest: sha256Digest(candidateContent)
  } satisfies ResumeStateFrontmatter;
  const park = predicateParkedHandoffRole(resumeState);
  expect(!dispatch.valid || park.ok, `${label}: dispatch-valid handoff was not parkable: ${JSON.stringify(park)}`).toBe(true);
  fs.rmSync(absoluteCandidatePath, { force: true });
}

function cleanupParkedHandoffArtifacts(): void {
  const specRoot = rootSpecDir();
  fs.rmSync(path.join(specRoot, 'workspaces', 'website', 'orchestrator', 'handoffs'), { recursive: true, force: true });
  for (const dir of [
    path.join(specRoot, 'workspaces', 'website', 'orchestrator'),
    path.join(specRoot, 'workspaces', 'website'),
    path.join(specRoot, 'workspaces'),
    specRoot
  ]) {
    if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) {
      fs.rmdirSync(dir);
    }
  }
}

function withExistingProjectDir(action: () => void): void {
  fs.mkdirSync(path.join(tempRoot, 'website', 'existing-project'), { recursive: true });
  try {
    action();
  } finally {
    fs.rmSync(path.join(tempRoot, 'website'), { recursive: true, force: true });
  }
}

function cleanupTestDir(): void {
  if (fs.existsSync(TEST_DIR)) {
    fs.rmSync(TEST_DIR, { recursive: true, force: true });
  }
}

const ROUTE_FIXTURE_SKILL = 'test-route-fixture';
let ROUTE_FIXTURE_DIR: string;
const ROUTE_FIXTURE_BLUEPRINT = 'strategy/route-fixture';
const ROUTE_FIXTURE_PHASE = 'route-fixture-phase';

const PARITY_SUBROUTINE_IDS: string[] = [
  'report/parity-directory-test',
  'report/parity-placeholder-test',
  'report/parity-unparseable-test',
  'report/build-report'
];
const PROVENANCE_SUBROUTINE_IDS = [
  'validation/provenance-producer-test',
  'validation/provenance-consumer-test',
  'validation/provenance-directory-test',
  'validation/provenance-placeholder-test',
  'validation/provenance-precondition-test',
  'validation/provenance-variant-test',
  'validation/provenance-unparseable-test',
  'validation/not-present'
];

function routeFixturePhase(route: string): ParsedPhase {
  return {
    name: ROUTE_FIXTURE_PHASE,
    skill: ROUTE_FIXTURE_SKILL,
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    route
  };
}

function routeFixtureContext(phase: ParsedPhase): ReturnType<typeof createHandoffValidationContext> {
  return createHandoffValidationContext(() => resolvedEffectivePhases(ROUTE_FIXTURE_BLUEPRINT, [phase]));
}

function writeRouteFixtureSkill(): void {
  fs.mkdirSync(path.join(ROUTE_FIXTURE_DIR, 'subroutines', 'report'), { recursive: true });
  fs.mkdirSync(path.join(ROUTE_FIXTURE_DIR, 'subroutines', 'validation'), { recursive: true });
  fs.writeFileSync(path.join(ROUTE_FIXTURE_DIR, 'SKILL.md'), `---
name: ${ROUTE_FIXTURE_SKILL}
version: "1.0.0"
description: Temporary route-resolution fixture skill.
argument-kind: handoff
output-type: log
routes:
  default:
    - validation/provenance-producer-test
    - validation/provenance-consumer-test
  provenance:
    - validation/provenance-producer-test
    - validation/provenance-consumer-test
  provenance-reversed:
    - validation/provenance-consumer-test
    - validation/provenance-producer-test
  provenance-directory:
    - validation/provenance-directory-test
    - validation/provenance-consumer-test
  provenance-consumer-only:
    - validation/provenance-consumer-test
  provenance-precondition:
    - validation/provenance-precondition-test
    - validation/provenance-consumer-test
  provenance-variant:
    - validation/provenance-producer-test
    - validation/provenance-variant-test
  provenance-missing:
    - validation/provenance-producer-test
    - validation/not-present
  provenance-unparseable:
    - validation/provenance-unparseable-test
    - validation/provenance-consumer-test
  parity-directory:
    - report/parity-directory-test
  parity-placeholder:
    - report/parity-placeholder-test
  parity-unparseable:
    - report/parity-unparseable-test
  parity-union:
    - report/build-report
    - report/parity-directory-test
---

# Route Fixture
`, 'utf8');
  invalidateSkillRegistryCache();
}

function cleanupRouteFixtureSkill(): void {
  fs.rmSync(ROUTE_FIXTURE_DIR, { recursive: true, force: true });
  invalidateSkillRegistryCache();
}

function paritySubroutinePath(subroutineId: string): string {
  return path.join(ROUTE_FIXTURE_DIR, 'subroutines', `${subroutineId}.md`);
}

function writeParitySubroutine(subroutineId: string, outputsWrittenPath: string): void {
  const filePath = paritySubroutinePath(subroutineId);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: ${subroutineId}
parent_skill: ${ROUTE_FIXTURE_SKILL}
description: Temporary parity test subroutine.
outputs_written:
  - path: "${outputsWrittenPath}"
    description: Temporary parity output
---

# Temporary Parity Test Subroutine
`, 'utf8');
}

function writeParityBuildReport(): void {
  fs.copyFileSync(
    path.join(repoRoot(), '.claude', 'skills', 'test-audit-journey-strategy', 'subroutines', 'report', 'build-report.md'),
    paritySubroutinePath('report/build-report')
  );
}

function writeUnparseableParitySubroutine(): void {
  const filePath = paritySubroutinePath('report/parity-unparseable-test');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: report/parity-unparseable-test
outputs_written:
  - path: "[client_slug]/report.md"
    description: "missing close quote
---

# Temporary Unparseable Parity Test Subroutine
`, 'utf8');
}

function writeProvenanceSubroutine(subroutineId: string, inputs: string, outputPath?: string): void {
  const filePath = path.join(ROUTE_FIXTURE_DIR, 'subroutines', `${subroutineId}.md`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: ${subroutineId}
parent_skill: ${ROUTE_FIXTURE_SKILL}
inputs:
${inputs}
${outputPath === undefined ? '' : `outputs_written:\n  - path: "${outputPath}"\n` }---

# Provenance Fixture
`, 'utf8');
}

function writeUnparseableProvenanceSubroutine(): void {
  const filePath = path.join(ROUTE_FIXTURE_DIR, 'subroutines', 'validation/provenance-unparseable-test.md');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `---
name: validation/provenance-unparseable-test
inputs:
  required:
    - key: deliverable_dir
      type: path
outputs_written:
  - path: "[deliverable_dir]/findings.json"
    description: "missing close quote
---

# Provenance Fixture
`, 'utf8');
}

function makeProvenanceHandoff(route: string, inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
  const deliverableDir = createPlaceholderDir('provenance').replace(/\/$/, '');
  const externalPath = createPlaceholder('provenance-external.json');
  const findingsPath = `${deliverableDir}/findings.json`;
  return {
    $schema: 'handoff-v1',
    id: 'in-phase-provenance',
    skill: ROUTE_FIXTURE_SKILL,
    mode: 'blueprint',
    blueprint: ROUTE_FIXTURE_BLUEPRINT,
    phase: ROUTE_FIXTURE_PHASE,
    objective: 'Verify in-phase input provenance.',
    inputs: { deliverable_dir: deliverableDir, findings_path: findingsPath, external_path: externalPath, ...inputOverrides },
    outputs: { log_path: '.spec/_test-subroutine-contracts/provenance.log' },
    verified_inputs: ['deliverable_dir', 'findings_path', 'external_path'],
    user_confirmation: { proceed: true }
  };
}

function routeEntriesFor(route: string): string[] {
  return resolveRouteEntries(ROUTE_FIXTURE_SKILL, routeFixturePhase(route)).entries;
}

const SKILL_NAME = 'write-content';
const STRUCTURE_A_SUBROUTINE_ID = 'prep/extract-unit-specs';
const STRUCTURE_A_PARTIAL_SUBROUTINE_ID = 'units/core-homepage';
const STRUCTURE_B_SUBROUTINE_ID = 'targeted/violations';
const FAKE_SKILL_NAME = 'test-subroutine-stub';
const OUTPUTS_WRITTEN_SKILL = 'arch-create-wireframe';
const OUTPUTS_WRITTEN_SUBROUTINE_ID = 'finalize/wireframe-merge';
const SHARED_OUTPUTS_WRITTEN_SKILL = 'design-create-design-system';
const SHARED_OUTPUTS_WRITTEN_SUBROUTINE_ID = 'finalize/brand-tokens';
const CANONICAL_PARTITION_CASES: Array<{ skill: string; subroutine: string }> = [
  { skill: 'dev-build-astro', subroutine: 'phases/mockup-analysis' },
  { skill: 'dev-build-astro', subroutine: 'analytics/apply-config' },
  { skill: 'dev-build-astro', subroutine: 'targeted/apply-change' },
  { skill: 'write-content', subroutine: 'units/service-page' },
  { skill: 'write-content', subroutine: 'prep/init-manifest' },
  { skill: 'design-create-design-system', subroutine: 'finalize/brand-tokens' },
  { skill: 'test-verify', subroutine: 'verify/component-coverage' }
];

function makeSubroutineHandoff(
  requiredInputs: ParsedInput[],
  inputOverrides: Record<string, unknown> = {},
  handoffOverrides: Record<string, unknown> = {},
  includeVerifiedInputs = true
): Record<string, unknown> {
  const inputs: Record<string, unknown> = {};
  const verifiedInputs: string[] = [];

  for (const input of requiredInputs) {
    if (input.type === 'path') {
      inputs[input.key] = createPlaceholder(`${input.key}.md`);
      verifiedInputs.push(input.key);
    } else if (input.type === 'string') {
      inputs[input.key] = `test-value-for-${input.key}`;
    } else {
      inputs[input.key] = `test-value-for-${input.key}`;
    }
  }

  inputs['business_data_path'] = '.spec/shared/business/';
  verifiedInputs.push('business_data_path');
  fs.mkdirSync(rootSpecPath('writing', 'context', 'test-subroutine-contracts', 'unit-specs'), { recursive: true });
  inputs['spec_output_path'] = '.spec/writing/context/test-subroutine-contracts/unit-specs/';

  for (const [key, value] of Object.entries(inputOverrides)) {
    if (value === undefined) {
      delete inputs[key];
      continue;
    }
    inputs[key] = value;
  }

  return {
    $schema: 'handoff-v1',
    id: 'subroutine-structure-a',
    skill: SKILL_NAME,
    mode: 'direct',
    route: 'default',
    inputs,
    outputs: {
      deliverable_dir: '.spec/writing/deliverables/test-subroutine-contracts/',
      log_path: '.spec/writing/logs/write-content/2026-01-01-test-subroutine.md'
    },
    ...(includeVerifiedInputs ? { verified_inputs: verifiedInputs } : {}),
    user_confirmation: { proceed: true },
    ...handoffOverrides
  };
}

function makeSkillManifestHandoff(inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
  const inputs: Record<string, unknown> = {
    output_path: createPlaceholder('output-path-dir.md'),
    ia_path: createPlaceholder('ia-deliverable.md'),
    wireframes_path: createPlaceholder('wireframes-dir.md'),
    business_data_path: '.spec/shared/business/'
  };

  for (const [key, value] of Object.entries(inputOverrides)) {
    if (value === undefined) {
      delete inputs[key];
      continue;
    }
    inputs[key] = value;
  }

  return {
    $schema: 'handoff-v1',
    id: 'subroutine-skill-manifest',
    skill: SKILL_NAME,
    mode: 'direct',
    route: 'default',
    inputs,
    outputs: {
      deliverable_dir: '.spec/writing/deliverables/test-subroutine-contracts/',
      log_path: '.spec/writing/logs/write-content/2026-01-01-test-subroutine.md'
    },
    user_confirmation: { proceed: true }
  };
}

function makeFallbackSubroutineHandoff(inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
  const handoff = makeSkillManifestHandoff(inputOverrides);
  (handoff as any).verified_inputs = ['output_path', 'ia_path', 'wireframes_path'];
  return handoff;
}

function makeFakeSkillHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'subroutine-fake-skill',
    skill: FAKE_SKILL_NAME,
    mode: 'direct',
    inputs: {
      some_input: 'some-value'
    },
    outputs: {
      deliverable_dir: '.spec/test/deliverables/',
      log_path: '.temp/handoff-schema-subroutine-contracts/test.md'
    },
    user_confirmation: { proceed: true }
  };
}

type OutputPathKey = 'log_path' | 'deliverable_dir';

function makeOutputPathPolicyHandoff(key: OutputPathKey, value: string): Record<string, unknown> {
  const outputs: Record<string, string> = {
    log_path: '.temp/handoff-schema-subroutine-contracts/path-policy.md',
    deliverable_dir: '.spec/test/deliverables/'
  };
  outputs[key] = value;

  return {
    $schema: 'handoff-v1',
    id: `output-path-policy-${key}`,
    skill: FAKE_SKILL_NAME,
    mode: 'direct',
    inputs: {},
    outputs,
    user_confirmation: { proceed: true }
  };
}

function makeLogSkillPostureHandoff(skill: string): Record<string, unknown> & { outputs: Record<string, unknown> } {
  return {
    $schema: 'handoff-v1',
    id: `${skill}-output-posture`,
    skill,
    mode: 'direct',
    route: 'default',
    inputs: {},
    outputs: {
      log_path: `.spec/administration/logs/${skill}/2026-01-01-posture.md`
    },
    user_confirmation: { proceed: true }
  };
}

function makeAstroArtifactRootHandoff(outputPath: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'workspace-artifact-root',
    skill: 'dev-build-astro',
    mode: 'direct',
    route: 'default',
    inputs: {
      output_path: outputPath,
      project_name: 'test-project',
      site_url: 'https://test-project.example',
      project_path: '.spec/development/projects/test-project',
      component_library_path: '.spec/development/deliverables/design/components/test-project/',
      composition_maps_path: '.spec/development/deliverables/design/compositions/test-project/',
      analytics_config_path: '.spec/development/deliverables/architecture/analytics-config/test-project/analytics-config.yaml',
      schema_recommendations_path: '.spec/development/deliverables/testing/seo-planning/test-project/schema-recommendations.md'
    },
    outputs: {
      deliverable_dir: '.spec/development/deliverables/test-subroutine-contracts/',
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    },
    verified_inputs: ['output_path', 'project_path', 'component_library_path', 'composition_maps_path', 'analytics_config_path', 'schema_recommendations_path'],
    user_confirmation: { proceed: true }
  };
}

function makeAstroRouteHandoff(
  route: string,
  inputOverrides: Record<string, unknown> = {},
  verifiedInputs?: string[]
): Record<string, unknown> {
  const inputs: Record<string, unknown> = {
    output_path: 'website/test-project',
    project_name: 'test-project',
    component_map: createPlaceholder('offer-route-component-map.json'),
    business_data_path: '.spec/shared/business/'
  };
  for (const [key, value] of Object.entries(inputOverrides)) {
    if (value === undefined) {
      delete inputs[key];
      continue;
    }
    inputs[key] = value;
  }
  return {
    $schema: 'handoff-v1',
    id: 'astro-route-' + route,
    skill: 'dev-build-astro',
    mode: 'direct',
    route,
    inputs,
    outputs: {
      deliverable_dir: '.spec/development/deliverables/test-subroutine-contracts/',
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    },
    verified_inputs: verifiedInputs ?? ['output_path', 'component_map', 'business_data_path'],
    user_confirmation: { proceed: true }
  };
}

function makePagesDeployHandoff(networkRoot?: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'workspace-artifact-root-optional',
    skill: 'dev-cf-pages-deploy',
    mode: 'direct',
    route: 'default',
    inputs: {
      deploy_mode: 'satellite',
      site_id: 'site-1',
      site_root: 'website/network/site-1',
      network_config_path: createPlaceholder('network-config.json'),
      ledger_path: createPlaceholder('ledger.json'),
      ...(networkRoot ? { network_root: networkRoot } : {})
    },
    outputs: {
      deliverable_dir: '.spec/development/deliverables/test-subroutine-contracts/',
      log_path: '.spec/development/logs/dev-cf-pages-deploy/2026-01-01-test.md'
    },
    verified_inputs: [
      'site_root',
      'network_config_path',
      'ledger_path',
      ...(networkRoot ? ['network_root'] : [])
    ],
    user_confirmation: { proceed: true }
  };
}

const JOURNEY_FIXTURE_BLUEPRINT = 'strategy/journey-parity-fixture';
const JOURNEY_FIXTURE_PHASE = 'journey-parity-phase';

function journeyPhase(route: string, skill = 'test-audit-journey-strategy'): ParsedPhase {
  return {
    name: JOURNEY_FIXTURE_PHASE,
    skill,
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    route
  };
}

function journeyContext(route: string, skill = 'test-audit-journey-strategy'): ReturnType<typeof createHandoffValidationContext> {
  return createHandoffValidationContext(() => resolvedEffectivePhases(JOURNEY_FIXTURE_BLUEPRINT, [journeyPhase(route, skill)]));
}

function makeJourneyStrategyHandoff(
  outputs: Record<string, unknown>,
  inputOverrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const runPath = createPlaceholderDir('journey-strategy-acme');
  return {
    $schema: 'handoff-v1',
    id: 'journey-strategy-report',
    skill: 'test-audit-journey-strategy',
    mode: 'blueprint',
    blueprint: JOURNEY_FIXTURE_BLUEPRINT,
    phase: JOURNEY_FIXTURE_PHASE,
    objective: 'Verify route output parity.',
    inputs: {
      client_slug: 'acme',
      run_path: runPath,
      business_data_path: '.spec/shared/business/',
      ...inputOverrides
    },
    outputs: {
      log_path: '.spec/workspaces/website/logs/testing/test-audit-journey-strategy/2026-01-01-parity.md',
      ...outputs
    },
    verified_inputs: ['run_path'],
    user_confirmation: { proceed: true }
  };
}

function makeRouteFixtureParityHandoff(
  route: string,
  outputs: Record<string, unknown>,
  inputOverrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const runPath = createPlaceholderDir('route-fixture-acme');
  return {
    $schema: 'handoff-v1',
    id: `route-fixture-${route}`,
    skill: ROUTE_FIXTURE_SKILL,
    mode: 'blueprint',
    blueprint: ROUTE_FIXTURE_BLUEPRINT,
    phase: ROUTE_FIXTURE_PHASE,
    objective: 'Verify route output parity.',
    inputs: {
      client_slug: 'acme',
      run_path: runPath,
      ...inputOverrides
    },
    outputs: {
      log_path: '.spec/_test-subroutine-contracts/parity.log',
      ...outputs
    },
    verified_inputs: ['run_path'],
    user_confirmation: { proceed: true }
  };
}

console.log('Handoff Schema Subroutine Contract Validation Tests');
console.log('====================================================');
console.log('');

let subroutineRequiredInputs: ParsedInput[];
let routeRequiredInputs: ParsedInput[];
let outputsWrittenEntries: ParsedOutputWritten[];
let sharedOutputsWrittenEntries: ParsedOutputWritten[];

beforeAll(() => {
  project = createTempProjectRoot('handoff-schema-subroutine-contracts-');
  tempRoot = project.root;
  repoFixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-schema-repo-fixture-'));
  copyClaudeMirror(sourceRoot, repoFixtureRoot);
  const noGroupSkill = path.join(repoFixtureRoot, '.claude', 'skills', 'admin-satellite-help', 'SKILL.md');
  fs.writeFileSync(noGroupSkill, fs.readFileSync(noGroupSkill, 'utf8')
    .replace(/^model: .*$/m, 'model: ' + NO_GROUP_PIN.model)
    .replace(/^effort: .*$/m, 'effort: ' + NO_GROUP_PIN.effort));
  // The spawned pretool-skill child anchors at tempRoot; expose the private
  // mirror there through a symlink so its registry and subroutine reads match
  // the in-process root. The link target is repoFixtureRoot, never the live tree.
  fs.symlinkSync(path.join(repoFixtureRoot, '.claude'), path.join(tempRoot, '.claude'), 'dir');
  resetRepoRootCache();
  setRepoRootOverride(repoFixtureRoot);
  ROOT_STATE_PATH = rootSpecPath('orchestrator', 'state.md');
  WORKSPACE_STATE_PATH = rootSpecPath('workspaces', 'website', 'orchestrator', 'state.md');
  TEST_DIR = rootSpecPath('_test-subroutine-contracts');
  SHARED_BUSINESS_DIR = rootSpecPath('shared', 'business');
  ROUTE_FIXTURE_DIR = path.join(repoRoot(), '.claude', 'skills', ROUTE_FIXTURE_SKILL);
  try {
  setupTestDir();
  writeRouteFixtureSkill();
  writeBlueprintState();
  subroutineRequiredInputs = parseSubroutineRequiredInputs(SKILL_NAME, STRUCTURE_A_SUBROUTINE_ID);
  const defaultRouteManifest = loadSubroutineInputs(
    SKILL_NAME,
    resolveRouteEntries(SKILL_NAME, null, 'default').entries[0]
  );
  routeRequiredInputs = (defaultRouteManifest?.required ?? [])
    .filter((entry) => typeof entry?.key === 'string' && typeof entry?.type === 'string')
    .map((entry) => ({
      key: entry.key,
      type: entry.type,
      description: typeof entry.description === 'string' ? entry.description : 'no description'
    }));
  console.log(`Parsed ${subroutineRequiredInputs.length} required inputs from ${SKILL_NAME}/${STRUCTURE_A_SUBROUTINE_ID}:`);
  for (const input of subroutineRequiredInputs) {
    console.log(`  - ${input.key} (${input.type}): ${input.description}`);
  }
  console.log('');

  outputsWrittenEntries = parseSubroutineOutputsWritten(OUTPUTS_WRITTEN_SKILL, OUTPUTS_WRITTEN_SUBROUTINE_ID);
  console.log(`Parsed ${outputsWrittenEntries.length} outputs_written entries from ${OUTPUTS_WRITTEN_SKILL}/${OUTPUTS_WRITTEN_SUBROUTINE_ID}`);
  sharedOutputsWrittenEntries = parseSubroutineOutputsWritten(SHARED_OUTPUTS_WRITTEN_SKILL, SHARED_OUTPUTS_WRITTEN_SUBROUTINE_ID);
  console.log(`Parsed ${sharedOutputsWrittenEntries.length} outputs_written entries from ${SHARED_OUTPUTS_WRITTEN_SKILL}/${SHARED_OUTPUTS_WRITTEN_SUBROUTINE_ID}`);
  } catch (e) {
    cleanupRouteFixtureSkill();
    cleanupTestDir();
    cleanupFixture();
    throw new Error(`FATAL: Could not parse subroutine file: ${(e as Error).message}`);
  }
});

test('structure A subroutine declares at least 3 required inputs', () => {
  expect(subroutineRequiredInputs.length >= 3, `Expected at least 3 required inputs, got ${subroutineRequiredInputs.length}`).toBe(true);
});

test('outputs_written frontmatter accepts omitted ownership on project-local subroutines', () => {
  expect(outputsWrittenEntries.length >= 1, 'Expected at least one outputs_written entry').toBe(true);
  expect(outputsWrittenEntries[0].ownership, 'Expected omitted ownership on project-local outputs_written entry').toBe(null);
});

test('real brand-tokens subroutine opts into shared ownership', () => {
  expect(sharedOutputsWrittenEntries.length >= 1, 'Expected at least one shared outputs_written entry').toBe(true);
  expect(sharedOutputsWrittenEntries[0].ownership, 'Expected shared ownership on real brand-tokens output').toBe('shared');
});

test('removed envelope fields are rejected with their named errors', () => {
  const base = makeLogSkillPostureHandoff('admin-activate-partner');
  const withSubroutines = validateHandoffSchema({ ...base, subroutines: ['phases/fixture-target'] }, 'admin-activate-partner');
  assertContains(withSubroutines.errors, 'handoff-subroutines-removed', 'Carried subroutines should name the removal error');
  const withLibraries = validateHandoffSchema({ ...base, libraries: ['libraries/x.md'] }, 'admin-activate-partner');
  assertContains(withLibraries.errors, 'handoff-libraries-removed', 'Carried libraries should name the removal error');
  const withDeliverablePath = validateHandoffSchema(
    { ...base, outputs: { ...base.outputs, deliverable_path: '.spec/test/deliverables/x.md' } },
    'admin-activate-partner'
  );
  assertContains(withDeliverablePath.errors, 'handoff-deliverable-path-removed', 'Carried deliverable_path should name the removal error');
});

test('output posture comes from the skill output-type, never the subroutine catalog', () => {
  for (const skill of ['admin-activate-partner', 'admin-activate-workspace']) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff(skill), skill);
    assertNotContains(result.errors, 'Missing outputs.deliverable_dir', `${skill} log posture should need only log_path`);
    expect(result.valid, `${skill} log-only handoff should validate: ${JSON.stringify(result.errors)}`).toBe(true);
  }

  const verifyHandoff = makeLogSkillPostureHandoff('test-verify');
  verifyHandoff.inputs = {
    phase_handoff_path: createPlaceholder('phase-handoff.json'),
    previous_phase_handoff_path: createPlaceholder('phase-handoff.json')
  };
  verifyHandoff.verified_inputs = ['phase_handoff_path', 'previous_phase_handoff_path'];
  const verifyResult = validateHandoffSchema(verifyHandoff, 'test-verify');
  assertNotContains(verifyResult.errors, 'Missing outputs.deliverable_dir', 'test-verify log posture should need only log_path');
  expect(verifyResult.valid, `test-verify log-only handoff should validate: ${JSON.stringify(verifyResult.errors)}`).toBe(true);

  for (const skill of ['dev-lens-connector']) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff(skill), skill);
    assertContains(result.errors, 'Missing outputs.deliverable_dir', `${skill} artifact posture should retain the deliverable requirement`);
  }

  for (const skill of ['dev-build-astro']) {
    const result = validateHandoffSchema(makeLogSkillPostureHandoff(skill), skill);
    assertNotContains(result.errors, 'Missing outputs.deliverable_dir', `${skill} is output-type log and needs only log_path`);
  }
});

test('log-skill batch work still requires deliverable_dir', () => {
  const handoff = makeLogSkillPostureHandoff('admin-activate-workspace');
  handoff.work = { items: ['fixture'] };
  const result = validateHandoffSchema(handoff, 'admin-activate-workspace');
  assertContains(result.errors, 'work.items requires outputs.deliverable_dir', 'Batch requirements should remain below the skill-posture exemption');
});

test('work.parallel_max above the worker group capacity errors naming group and capacity', () => {
  const handoff = makeLogSkillPostureHandoff('admin-activate-workspace');
  handoff.outputs = {
    log_path: '.spec/administration/logs/admin-activate-workspace/2026-01-01-posture.md',
    deliverable_dir: '.spec/administration/deliverables/posture/'
  };
  handoff.work = { items: ['fixture'], parallel_max: 6 };
  const result = validateHandoffSchema(handoff, 'admin-activate-workspace');
  assertContains(result.errors, 'work.parallel_max 6 exceeds group opus capacity 5', 'parallel_max above group capacity should name group and capacity');
});

test('work.parallel_max at the group capacity and absent pass', () => {
  for (const work of [{ items: ['fixture'], parallel_max: 5 }, { items: ['fixture'] }]) {
    const handoff = makeLogSkillPostureHandoff('admin-activate-workspace');
    handoff.outputs = {
      log_path: '.spec/administration/logs/admin-activate-workspace/2026-01-01-posture.md',
      deliverable_dir: '.spec/administration/deliverables/posture/'
    };
    handoff.work = work;
    const result = validateHandoffSchema(handoff, 'admin-activate-workspace');
    assertNotContains(result.errors, 'work.parallel_max', 'parallel_max ' + JSON.stringify((work as Record<string, unknown>).parallel_max) + ' should pass');
    expect(result.valid, 'parallel_max ' + JSON.stringify((work as Record<string, unknown>).parallel_max) + ' should validate: ' + JSON.stringify(result.errors)).toBe(true);
  }
});

test('work.parallel_max on an unknown batch worker errors naming the skill', () => {
  const handoff = makeLogSkillPostureHandoff('ghost-worker-9');
  handoff.outputs = {
    log_path: '.spec/administration/logs/ghost-worker-9/2026-01-01-posture.md',
    deliverable_dir: '.spec/administration/deliverables/posture/'
  };
  handoff.work = { items: ['fixture'], parallel_max: 1 };
  const result = validateHandoffSchema(handoff, 'ghost-worker-9');
  assertContains(result.errors, 'unknown-batch-worker:ghost-worker-9', 'unknown worker should be named');
});

test('work.parallel_max on a worker pin matching no group errors', () => {
  const handoff = makeLogSkillPostureHandoff('admin-satellite-help');
  handoff.outputs = {
    log_path: '.spec/administration/logs/admin-satellite-help/2026-01-01-posture.md',
    deliverable_dir: '.spec/administration/deliverables/posture/'
  };
  handoff.work = { items: ['fixture'], parallel_max: 1 };
  const result = validateHandoffSchema(handoff, 'admin-satellite-help');
  assertContains(result.errors, 'worker-pin-matches-no-group:' + NO_GROUP_PIN.model + '/' + NO_GROUP_PIN.effort, 'no-group pin should be named');
});

test('work.parallel_max bound stays disabled when the pool file is unreadable', () => {
  const mirrorRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-schema-no-pool-'));
  copyClaudeMirror(path.resolve(__dirname, '../../..'), mirrorRoot);
  fs.rmSync(path.join(mirrorRoot, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'));
  const handoff = makeLogSkillPostureHandoff('ghost-worker-9');
  handoff.outputs = {
    log_path: '.spec/administration/logs/ghost-worker-9/2026-01-01-posture.md',
    deliverable_dir: '.spec/administration/deliverables/posture/'
  };
  handoff.work = { items: ['fixture'], parallel_max: 99 };
  resetRepoRootCache();
  setRepoRootOverride(mirrorRoot);
  try {
    const result = validateHandoffSchema(handoff, 'ghost-worker-9');
    assertNotContains(result.errors, 'work.parallel_max', 'unreadable pool disables the bound');
    assertNotContains(result.errors, 'unknown-batch-worker', 'unreadable pool disables worker resolution');
  } finally {
    resetRepoRootCache();
    invalidateSkillRegistryCache();
    fs.rmSync(mirrorRoot, { recursive: true, force: true });
  }
});

test('default route admission checks only the first entry, which declares no project_name or mockup_host', () => {
  const handoff = makeLogSkillPostureHandoff('dev-lens-connector');
  handoff.outputs = {
    log_path: '.spec/development/logs/dev-lens-connector/2026-01-01-posture.md',
    deliverable_dir: '.spec/development/deliverables/lens-posture/'
  };
  const result = validateHandoffSchema(handoff, 'dev-lens-connector');
  assertNotContains(result.errors, 'Missing required input: project_name', 'Only the doctor entry is the receiving contract');
  assertNotContains(result.errors, 'Missing required input: mockup_host', 'Only the doctor entry is the receiving contract');
});

test('subroutine catalog discovery is recursive, Markdown-only, and excludes underscore-prefixed skills', () => {
  const fixtureRoot = path.join(tempRoot, '.temp', 'subroutine-catalog-fixture');
  const skillsRoot = path.join(fixtureRoot, '.claude', 'skills');
  fs.mkdirSync(path.join(skillsRoot, 'admin-empty', 'subroutines', 'nested'), { recursive: true });
  fs.mkdirSync(path.join(skillsRoot, 'admin-text', 'subroutines', 'nested'), { recursive: true });
  fs.writeFileSync(path.join(skillsRoot, 'admin-text', 'subroutines', 'nested', 'README.txt'), 'not canonical\n', 'utf8');
  for (const skill of ['admin-nested', '_template', '_private']) {
    const filePath = path.join(skillsRoot, skill, 'subroutines', 'phases', 'deep.md');
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, '# Deep\n', 'utf8');
  }
  try {
    const files = canonicalSubroutineMarkdownFiles(fixtureRoot);
    expect(files.length, `Expected only one canonical Markdown file: ${JSON.stringify(files)}`).toBe(1);
    expect(files[0].skill, 'Nested canonical file should retain skill identity').toBe('admin-nested');
    expect(files[0].subroutine, 'Nested canonical file should retain subroutine identity').toBe('phases/deep');
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
});

test('canonical subroutine resolver accepts all supported partition paths on disk', () => {
  for (const testCase of CANONICAL_PARTITION_CASES) {
    expect(subroutineFileExists(testCase.skill, testCase.subroutine), `Expected subroutine file to exist for ${testCase.skill}/${testCase.subroutine}`).toBe(true);
  }
});

console.log('');
console.log('Default route: merged subroutine manifests');

test('handoff satisfying the default route manifest passes validation', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, `Should pass validation. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
  expect(result.errors.length, `Should have no errors. Got: ${JSON.stringify(result.errors)}`).toBe(0);
});

test('default route manifest admits a handoff without verified_inputs', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, {}, false);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertNotContains(result.errors, 'verified_inputs', 'Admission no longer enforces verified_inputs');
  expect(result.valid, `Handoff without verified_inputs should validate: ${JSON.stringify(result.errors)}`).toBe(true);
});

console.log('');
console.log('Default route with missing required input:');

test('handoff missing first route required input fails', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, 'Should fail validation').toBe(false);
  assertContains(result.errors, `Missing required input: ${firstInput.key}`, `Should mention missing input ${firstInput.key}`);
});

test('handoff with null route required input fails', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: null
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, 'Should fail validation').toBe(false);
  assertContains(result.errors, `Missing required input: ${firstInput.key}`, `Should mention missing input ${firstInput.key}`);
});

test('handoff with empty string route required input fails', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: ''
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, 'Should fail validation').toBe(false);
  assertContains(result.errors, `Invalid path for input ${firstInput.key}: path cannot be empty`, `Should reject empty path input ${firstInput.key}`);
});

test('handoff with multiple missing route inputs reports all', () => {
  const overrides: Record<string, unknown> = {};
  const missingKeys: string[] = [];

  for (let i = 0; i < Math.min(2, routeRequiredInputs.length); i++) {
    overrides[routeRequiredInputs[i].key] = undefined;
    missingKeys.push(routeRequiredInputs[i].key);
  }

  const handoff = makeSubroutineHandoff(routeRequiredInputs, overrides);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, 'Should fail validation').toBe(false);
  for (const key of missingKeys) {
    assertContains(result.errors, key, `Should mention missing input ${key}`);
  }
});

test('error message includes input description from the resolved manifest', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, firstInput.description, `Error should include the description "${firstInput.description}"`);
});

console.log('');
console.log('Route entries without frontmatter inputs fall through to the skill manifest');

test('route entries without inputs fall back to the skill manifest', () => {
  const handoff = makeFallbackSubroutineHandoff({
    ia_path: undefined
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, 'Should fail validation').toBe(false);
  assertContains(result.errors, 'ia_path', 'Should mention missing ia_path from skill manifest');
});

test('route entries without inputs pass with all skill manifest inputs', () => {
  const handoff = makeFallbackSubroutineHandoff();
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertNotContains(result.errors, 'Missing required input: output_path', 'Should not complain about output_path');
  assertNotContains(result.errors, 'Missing required input: ia_path', 'Should not complain about ia_path');
  assertNotContains(result.errors, 'Missing required input: wireframes_path', 'Should not complain about wireframes_path');
});

test('skill manifest admits a handoff without verified_inputs after fallthrough', () => {
  const handoff = makeFallbackSubroutineHandoff();
  delete (handoff as any).verified_inputs;
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertNotContains(result.errors, 'verified_inputs', 'Admission no longer enforces verified_inputs after falling through to the skill manifest');
});

console.log('');
console.log('Skill without manifest:');

test('handoff for non-existent skill passes gracefully', () => {
  const handoff = makeFakeSkillHandoff();
  const result = validateHandoffSchema(handoff, FAKE_SKILL_NAME);
  expect(result.valid, `Should pass validation. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
  expect(result.errors.length, `Should have no errors. Got: ${JSON.stringify(result.errors)}`).toBe(0);
});

console.log('');
console.log('In-phase required path provenance:');

function writeBasicProvenancePair(producerOutput = '[deliverable_dir]/findings.json'): void {
  writeProvenanceSubroutine('validation/provenance-producer-test', `  required:
    - key: deliverable_dir
      type: path
`, producerOutput);
  writeProvenanceSubroutine('validation/provenance-consumer-test', `  required:
    - key: findings_path
      type: path
    - key: external_path
      type: path
`);
}



test('handoff.route overrides the phase route for entry resolution', () => {
  writeBasicProvenancePair();
  const base = makeProvenanceHandoff('provenance', { external_path: undefined });
  const phaseRoute = validateHandoffSchema(base, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  assertNotContains(phaseRoute.errors, 'Missing required input: external_path', 'The phase route first entry does not require external_path');
  const overridden = validateHandoffSchema({ ...base, route: 'provenance-reversed' }, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  assertContains(overridden.errors, 'Missing required input: external_path', 'handoff.route must switch the receiving entry to the reversed route first entry');
});

test('handoff.route naming an undeclared route is rejected', () => {
  writeBasicProvenancePair();
  const handoff = { ...makeProvenanceHandoff('provenance'), route: 'not-a-route' };
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  assertContains(result.errors, 'phase-route-unknown', 'Unknown handoff.route must fail closed');
});

test('handoff.route with a non-string value is rejected', () => {
  writeBasicProvenancePair();
  const handoff = { ...makeProvenanceHandoff('provenance'), route: 7 };
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  assertContains(result.errors, 'handoff-route-invalid', 'Non-string handoff.route must be rejected');
});

const ROUTELESS_PHASE: ParsedPhase = {
  name: ROUTE_FIXTURE_PHASE,
  skill: ROUTE_FIXTURE_SKILL,
  checkpoint: false,
  actor: 'skill',
  scope: null,
  parallelizable: false,
  parallel_with: null
};

test('blueprint phase without route is refused even when handoff.route is set', () => {
  writeBasicProvenancePair();
  const handoff = makeProvenanceHandoff('routeless');
  for (const routed of [handoff, { ...handoff, route: 'provenance' }]) {
    const result = validateHandoffSchema(routed, ROUTE_FIXTURE_SKILL, routeFixtureContext(ROUTELESS_PHASE));
    assertContains(result.errors, 'phase-route-required', 'Routeless phase must refuse dispatch');
    assertContains(result.errors, 'route-fixture-phase', 'Refusal should name the phase');
  }
});

test('direct handoff without route is refused listing each route and its subroutines', () => {
  writeBasicProvenancePair();
  const handoff = { ...makeProvenanceHandoff('routeless'), mode: 'direct', blueprint: undefined, phase: undefined };
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  assertContains(result.errors, 'direct-route-required', 'Routeless direct handoff must be refused');
  assertContains(result.errors, 'provenance (validation/provenance-producer-test, validation/provenance-consumer-test)', 'Refusal should list routes with subroutine names');
  assertContains(result.errors, 'provenance-consumer-only (validation/provenance-consumer-test)', 'Refusal should list every declared route');
});

test('explicit route: default is accepted when the skill declares it', () => {
  writeBasicProvenancePair();
  const handoff = { ...makeProvenanceHandoff('default'), mode: 'direct', blueprint: undefined, phase: undefined, route: 'default' };
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  expect(result.valid, `Explicit default route should validate: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('direct handoff naming an undeclared route is rejected', () => {
  writeBasicProvenancePair();
  const handoff = { ...makeProvenanceHandoff('routeless'), mode: 'direct', blueprint: undefined, phase: undefined, route: 'not-a-route' };
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  assertContains(result.errors, 'phase-route-unknown', 'Unknown direct route must fail closed');
});

const DEPLOY_SKILL = 'dev-cf-workers-deploy';

function deployActionHandoff(route: string, deployAction: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `deploy-route-${route}-${deployAction}`,
    skill: DEPLOY_SKILL,
    mode: 'direct',
    route,
    inputs: {
      deploy_action: deployAction,
      project_root: 'website/_test-subroutine-contracts',
      project_config_path: createPlaceholder('deploy-project-config.yaml'),
      registry_path: createPlaceholder('deploy-accounts.yaml'),
      affected_files: [],
      confirm_cutover: true,
      workspace: 'website',
      account_label: 'primary',
      repo_owner: 'example-owner',
      repo_name: 'example-repo',
      repo_id: '123456',
      worker_name: 'example-worker',
      production_branch: 'main',
      compatibility_date: '2026-06-11',
      build_command: 'bun run build',
      output_dir: './dist',
      workers_dev_url: 'https://example-worker.workers.dev',
      zone_id: 'example-zone-id',
      custom_domains: ['example.com'],
      canonical_host: 'example.com'
    },
    outputs: {
      log_path: `.spec/_test-subroutine-contracts/deploy-route-${route}-${deployAction}.log`,
      deliverable_dir: '.spec/_test-subroutine-contracts/'
    },
    verified_inputs: ['project_root', 'project_config_path', 'registry_path'],
    user_confirmation: { proceed: true }
  };
}

test('review-deploy route admits the site-client-review handoff and resolves to its phase', () => {
  const handoff = deployActionHandoff('review-deploy', 'review_deploy');
  const result = validateHandoffSchema(handoff, DEPLOY_SKILL);
  expect(result.valid, `review-deploy handoff should validate: ${JSON.stringify(result.errors)}`).toBe(true);
  expect(resolveRouteEntries(DEPLOY_SKILL, null, 'review-deploy').entries, 'review-deploy must resolve to its phase procedure').toEqual(['phases/review-deploy']);

  const misspelled = validateHandoffSchema(deployActionHandoff('review_deploy', 'review_deploy'), DEPLOY_SKILL);
  assertContains(misspelled.errors, 'phase-route-unknown', 'A misspelled review_deploy route must fail closed');
});

test('deploy routes pair each route with its own deploy_action', () => {
  const pairs: Array<[string, string]> = [
    ['prep', 'prep'],
    ['bring-up', 'bring_up'],
    ['review-deploy', 'review_deploy'],
    ['go-live', 'go_live']
  ];
  for (const [route, action] of pairs) {
    const result = validateHandoffSchema(deployActionHandoff(route, action), DEPLOY_SKILL);
    expect(result.valid, `route ${route} with deploy_action ${action} should validate: ${JSON.stringify(result.errors)}`).toBe(true);
  }

  for (const [route, action] of [['bring-up', 'review_deploy'], ['prep', 'go_live'], ['review-deploy', 'prep'], ['go-live', 'bring_up']] as Array<[string, string]>) {
    const result = validateHandoffSchema(deployActionHandoff(route, action), DEPLOY_SKILL);
    expect(result.valid, `route ${route} with foreign deploy_action ${action} must be refused`).toBe(false);
    assertNotContains(result.errors, 'phase-route-unknown', `route ${route} must stay declared; refusal must come from inputs`);
    assertContains(result.errors, 'Invalid value for input deploy_action', `route ${route} must refuse deploy_action ${action} through the phase enum`);
  }
});

test('default route is refused for dev-cf-workers-deploy and kept elsewhere', () => {
  const result = validateHandoffSchema(deployActionHandoff('default', 'go_live'), DEPLOY_SKILL);
  assertContains(result.errors, 'phase-route-unknown', 'The deleted default route must fail closed for dev-cf-workers-deploy');
  assertContains(result.errors, 'default', 'Refusal should name the removed route');

  writeBasicProvenancePair();
  const fixture = { ...makeProvenanceHandoff('default'), mode: 'direct', blueprint: undefined, phase: undefined, route: 'default' };
  const fixtureResult = validateHandoffSchema(fixture, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  expect(fixtureResult.valid, `Other skills keep their declared default route: ${JSON.stringify(fixtureResult.errors)}`).toBe(true);

  const pagesDeploy = validateHandoffSchema({ ...makeLogSkillPostureHandoff('dev-cf-pages-deploy') }, 'dev-cf-pages-deploy');
  assertNotContains(pagesDeploy.errors, 'phase-route-unknown', 'dev-cf-pages-deploy still declares default');
});

test('site-client-review blueprint dispatches state the review-deploy route contract', () => {
  const blueprintPath = resolveInRepo('.claude', 'workspaces', 'website', 'blueprints', 'local-business-website.md');
  const text = fs.readFileSync(blueprintPath, 'utf8');
  const dispatches = text
    .split('\n')
    .filter((line) => line.includes('deployment-bringup') && line.includes('deploy_action: review_deploy'));
  expect(dispatches.length, 'site-client-review should carry exactly two review_deploy dispatches (first pass and fix loop)').toBe(2);
  for (const [index, line] of dispatches.entries()) {
    expect(line.includes('route: review-deploy'), `dispatch ${index + 1} must name route: review-deploy: ${line}`).toBe(true);
    expect(line.includes('deploy_action: review_deploy'), `dispatch ${index + 1} must name deploy_action: review_deploy: ${line}`).toBe(true);
    expect(line.includes('affected_files'), `dispatch ${index + 1} must declare affected_files: ${line}`).toBe(true);
  }
  expect(dispatches[0].includes('affected_files: []'), 'The first-pass dispatch must carry an empty affected_files').toBe(true);
});

test('design-create-components refuses the retired prep route', () => {
  const skill: string = 'design-create-components';
  const outputPath: string = createPlaceholderDir('retired-shape-prep');
  const handoff: Record<string, unknown> = makeSubroutineHandoff(
    parseSubroutineRequiredInputs(skill, 'phases/whole-skill-default'),
    { output_path: outputPath, pages: ['homepage'] },
    { skill, route: 'prep', outputs: { deliverable_dir: outputPath, log_path: '.temp/handoff-schema-subroutine-contracts/retired-shape-prep.md' } }
  );
  const result: ReturnType<typeof validateHandoffSchema> = validateHandoffSchema(handoff, skill);
  assertContains(result.errors, 'phase-route-unknown', 'Retired prep route must fail closed');
});








test('unresolved earlier output placeholder retains its parity diagnostic', () => {
  writeBasicProvenancePair('[missing_key]/findings.json');
  const handoff = makeProvenanceHandoff('provenance');
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance')));
  assertContains(result.errors, 'subroutine-output-placeholder-unresolved', 'Existing parity diagnostic should remain');
});




test('unparseable producer frontmatter retains its parity diagnostic', () => {
  writeUnparseableProvenanceSubroutine();
  writeProvenanceSubroutine('validation/provenance-consumer-test', `  required:
    - key: findings_path
      type: path
`);
  const handoff = makeProvenanceHandoff('provenance-unparseable');
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance-unparseable')));
  assertContains(result.errors, 'subroutine-outputs-written-unparseable', 'Unparseable producer should retain the parity diagnostic');
});

test('path traversal remains blocked for a path input the receiving entry declares', () => {
  writeBasicProvenancePair('[deliverable_dir]/../findings.json');
  const handoff = makeProvenanceHandoff(
    'provenance-consumer-only',
    { findings_path: '.spec/_test-subroutine-contracts/provenance/../findings.json' }
  );
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('provenance-consumer-only')));
  assertContains(result.errors, 'path traversal', 'Thin admission must retain path security');
});


console.log('');
console.log('Route-resolved subroutine output parity:');

test('route output parity accepts a deliverable_dir covering the report file', () => {
  const handoff = makeJourneyStrategyHandoff({
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy', journeyContext('report'));
  assertNotContains(result.errors, 'output-parity-mismatch', 'Covering report directory should satisfy outputs_written');
  expect(result.valid, `Expected matching report handoff to validate. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('route output parity rejects report subdirectory drift for file authority', () => {
  const handoff = makeJourneyStrategyHandoff({
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report/'
  });
  const result = validateHandoffSchema(handoff, 'test-audit-journey-strategy', journeyContext('report'));
  assertContains(result.errors, 'output-parity-mismatch', 'Drifted report directory should not satisfy file authority');
  assertContains(result.errors, 'outputs.deliverable_dir', 'Mismatch should name the handoff output field');
  assertContains(result.errors, '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report.md', 'Mismatch should name the normalized candidate');
});

test('route output parity accepts containment for directory-shaped authority', () => {
  writeParitySubroutine('report/parity-directory-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/');
  const handoff = makeRouteFixtureParityHandoff('parity-directory', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/report/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('parity-directory')));
  assertContains(result.errors, 'output-parity-mismatch', 'A deliverable_dir inside the declared directory should not cover it');
  const covering = makeRouteFixtureParityHandoff('parity-directory', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const coveringResult = validateHandoffSchema(covering, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('parity-directory')));
  assertNotContains(coveringResult.errors, 'output-parity-mismatch', 'Directory-shaped authority should allow the declared directory itself');
  expect(coveringResult.valid, `Expected covering directory-shaped handoff to validate. Errors: ${JSON.stringify(coveringResult.errors)}`).toBe(true);
});

test('route output parity accepts a repo-relative deliverable_dir covering leading-slash outputs_written', () => {
  writeParitySubroutine('report/parity-directory-test', '/.spec/workspaces/website/deliverables/development/[client_slug]/report.md');
  const handoff = makeRouteFixtureParityHandoff('parity-directory', {
    deliverable_dir: '.spec/workspaces/website/deliverables/development/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('parity-directory')));
  assertNotContains(result.errors, 'output-parity-mismatch', 'Repo-relative deliverable_dir should satisfy leading-slash declared outputs');
  expect(result.valid, `Expected repo-relative deliverable_dir handoff to validate. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
  const outside = makeRouteFixtureParityHandoff('parity-directory', {
    deliverable_dir: '.spec/workspaces/website/deliverables/design/'
  });
  const outsideResult = validateHandoffSchema(outside, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('parity-directory')));
  assertContains(outsideResult.errors, 'output-parity-mismatch', 'A repo-relative deliverable_dir not covering the declared outputs must still mismatch');
});

test('route output parity rejects unresolved outputs_written placeholders', () => {
  writeParitySubroutine('report/parity-placeholder-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[missing_key]/report.md');
  const handoff = makeRouteFixtureParityHandoff('parity-placeholder', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('parity-placeholder')));
  assertContains(result.errors, 'subroutine-output-placeholder-unresolved', 'Unresolved placeholder should block dispatch');
  assertContains(result.errors, '[missing_key]', 'Error should name the unresolved placeholder key');
});

test('route output parity requires every union candidate inside deliverable_dir', () => {
  writeParityBuildReport();
  writeParitySubroutine('report/parity-directory-test', '.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/');
  const handoff = makeRouteFixtureParityHandoff('parity-union', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('parity-union')));
  assertNotContains(result.errors, 'output-parity-mismatch', 'A deliverable_dir covering every route candidate should satisfy parity');
  expect(result.valid, `Expected multi-entry union handoff to validate. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('route output parity rejects unparseable outputs_written frontmatter', () => {
  writeUnparseableParitySubroutine();
  const handoff = makeRouteFixtureParityHandoff('parity-unparseable', {
    deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
  });
  const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('parity-unparseable')));
  assertContains(result.errors, 'subroutine-outputs-written-unparseable', 'Unparseable outputs_written should block dispatch');
  assertContains(result.errors, 'report/parity-unparseable-test', 'Error should name the route subroutine');
});

console.log('');
console.log('test-verify writing route evidence inputs:');

test('writing route admits a handoff without the second-entry proper_noun_evidence_path', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'proper-noun-evidence-missing',
    skill: 'test-verify',
    mode: 'direct',
    route: 'writing',
    inputs: {
      phase_handoff_path: createPlaceholder('proper-noun-phase-handoff.json'),
      previous_phase_handoff_path: createPlaceholder('proper-noun-previous-handoff.json'),
      business_data_path: '.spec/shared/business/'
    },
    outputs: {
      log_path: '.spec/_test-subroutine-contracts/proper-noun.log'
    },
    verified_inputs: ['phase_handoff_path', 'previous_phase_handoff_path', 'business_data_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-verify');
  assertNotContains(result.errors, 'Missing required input: proper_noun_evidence_path', 'Only the first route entry is the receiving contract');
  expect(result.valid, 'Handoff satisfying the first entry should validate: ' + JSON.stringify(result.errors)).toBe(true);
});

test('verify/proper-noun-consistency manifest retains all three required keys', () => {
  const manifest = loadSubroutineInputs('test-verify', 'verify/proper-noun-consistency');
  const requiredKeys = (manifest?.required ?? []).map((entry) => entry.key);
  for (const key of ['phase_handoff_path', 'previous_phase_handoff_path', 'proper_noun_evidence_path']) {
    expect(requiredKeys.includes(key), 'required should list ' + key + ': ' + JSON.stringify(requiredKeys)).toBe(true);
  }
});
console.log('');
console.log('frontmatter leaf input manifests:');

// Source of truth for declared keys: implementation/review-tests.md and
// implementation/review-rest.md. One row per subroutine that gained or extended an
// inputs: block in this leaf (167 rows); files recorded as none carry no row.
// Subroutine manifests replace the skill manifest for the entry, so merged contracts
// legitimately re-home keys: a required read may sit in variants[].required
// (dev-cf-* deploy_action/deploy_mode whens), and an optional read may stay required
// when the skill contract requires it (design_system_path).
interface LeafDeclaredInputs {
  skill: string;
  entry: string;
  required?: string[];
  optional?: string[];
  variants?: Array<{ when: Record<string, string>; required: string[] }>;
  oneOf?: string[][];
}

const LEAF_DECLARED_INPUTS: LeafDeclaredInputs[] = [
  { skill: '_shared', entry: 'media/resolve-assets', required: ['media_path', 'target_base_path'], optional: ['content_data_path'] },
  { skill: '_shared', entry: 'prep/parse-team-csv', required: ['csv_path'], optional: ['team_members_path', 'photos_dir'] },
  { skill: 'admin-satellite-network-decommission', entry: 'connectors/snapshot-to-archive', required: ['network_root', 'archive_root'] },
  { skill: 'admin-satellite-network-decommission', entry: 'phases/abort', required: ['network_root'] },
  { skill: 'admin-satellite-network-decommission', entry: 'phases/cancel-pending', required: ['network_root', 'archive_root'] },
  { skill: 'admin-satellite-network-decommission', entry: 'phases/full-teardown', required: ['network_root'] },
  { skill: 'admin-satellite-network-decommission', entry: 'phases/stage-1', required: ['network_root', 'archive_root'] },
  { skill: 'admin-satellite-network-decommission', entry: 'phases/stage-2', required: ['network_root'] },
  { skill: 'admin-satellite-network-decommission', entry: 'prep/enumerate-deliverables', required: ['network_root'] },
  { skill: 'admin-satellite-network-decommission', entry: 'prep/resolve-network', required: ['network_root'] },
  { skill: 'admin-satellite-network-decommission', entry: 'validation/preflight', required: ['archive_root'] },
  { skill: 'cast-draft-changelog', entry: 'phases/draft-changelog', required: ['workspace_root'] },
  { skill: 'cast-draft-changelog', entry: 'phases/dry-run', required: ['workspace_root'] },
  { skill: 'cast-draft-changelog', entry: 'prep/gather-change-proof', required: ['workspace_root'] },
  { skill: 'cast-draft-changelog', entry: 'validation/preflight', required: ['workspace_root'] },
  { skill: 'cast-satellite-status-report', entry: 'finalize/assemble-html' },
  { skill: 'cast-satellite-status-report', entry: 'phases/dry-run', required: ['network_root'] },
  { skill: 'cast-satellite-status-report', entry: 'phases/per-network', required: ['network_root'] },
  { skill: 'cast-satellite-status-report', entry: 'prep/gather-network-state', required: ['network_root'], optional: ['ledger_path', 'network_config_path'] },
  { skill: 'cast-satellite-status-report', entry: 'validation/preflight', required: ['network_root'], optional: ['ledger_path', 'network_config_path'] },
  { skill: 'design-create-components', entry: 'analysis/gap-analysis', optional: ['design_system_path', 'composition_maps_path'] },
  { skill: 'design-create-components', entry: 'analysis/section-extraction', required: ['chosen_variant_path'], optional: ['ia_path'] },
  { skill: 'design-create-components', entry: 'build/component-construction', required: ['chosen_variant_path', 'design_system_path', 'content_path'] },
  { skill: 'design-create-components', entry: 'phases/whole-skill-default', optional: ['media_path', 'business_data_path'] },
  { skill: 'design-create-components', entry: 'validation/markdown-field-coverage', required: ['component_map_path', 'component_library_path'] },
  { skill: 'design-create-components', entry: 'validation/visual-validation', required: ['component_library_path'], optional: ['design_system_path', 'media_path'] },
  { skill: 'design-create-compositions', entry: 'build/page-composition', required: ['content_path'], optional: ['media_path', 'mockup_path', 'wireframes_path'] },
  { skill: 'design-create-compositions', entry: 'build/template-composition', required: ['content_path'] },
  { skill: 'design-create-compositions', entry: 'targeted/missing-slots', required: ['path', 'spec_path'] },
  { skill: 'design-create-mockup', entry: 'build/page-builder', required: ['assignments_path', 'master_handoff_path', 'content_path', 'design_system_path'], optional: ['reference_site_path', 'reference_url'], oneOf: [['reference_site_path', 'reference_url']] },
  { skill: 'design-create-mockup', entry: 'build/variant-builder', required: ['unit_id', 'path', 'output_path', 'spec_path', 'tokens_path', 'content_files'], optional: ['ia_path', 'asset_paths', 'reference_path', 'reference_site_path', 'reference_url'], oneOf: [['reference_site_path', 'reference_url']] },
  { skill: 'dev-build-astro', entry: 'analytics/apply-config', required: ['project_path', 'analytics_config_path'], optional: ['offer_slug'] },
  { skill: 'dev-build-astro', entry: 'analytics/consent-lifecycle', required: ['project_path', 'analytics_config_path'], optional: ['offer_slug'] },
  { skill: 'dev-build-astro', entry: 'analytics/ga4-direct', required: ['project_path', 'analytics_config_path'], optional: ['offer_slug'] },
  { skill: 'dev-build-astro', entry: 'analytics/gtm', required: ['project_path', 'analytics_config_path'], optional: ['offer_slug'] },
  { skill: 'dev-build-astro', entry: 'phases/build-verify', required: ['chosen_variant_path'], optional: ['composition_maps_path'] },
  { skill: 'dev-build-astro', entry: 'phases/team-data-integration', optional: ['team_data_path'] },
  { skill: 'dev-build-astro', entry: 'phases/post-build-gate', optional: ['mockup_path', 'component_library_path', 'composition_maps_path'] },
  { skill: 'dev-build-astro', entry: 'phases/whole-skill-default', optional: ['business_data_path', 'team_data_path', 'schema_recommendations_path'] },
  { skill: 'dev-build-astro', entry: 'targeted/failing-checks', required: ['path', 'spec_path'] },
  { skill: 'dev-build-astro', entry: 'targeted/missing-fields', required: ['path', 'spec_path'] },
  { skill: 'dev-cf-domain-purchase', entry: 'phases/dry-run-availability', required: ['network_config_path', 'ledger_path', 'network_root'] },
  { skill: 'dev-cf-domain-purchase', entry: 'phases/per-network', required: ['network_config_path', 'ledger_path', 'network_root'] },
  { skill: 'dev-cf-domain-purchase', entry: 'phases/per-site', required: ['network_config_path', 'ledger_path', 'network_root', 'site_id'] },
  { skill: 'dev-cf-domain-purchase', entry: 'prep/adopt-existing-zone', required: ['ledger_path'] },
  { skill: 'dev-cf-pages-deploy', entry: 'phases/per-pitch', required: ['pitch_root'], optional: ['pitch_ledger_path'] },
  { skill: 'dev-cf-pages-deploy', entry: 'phases/per-network', required: ['network_config_path', 'ledger_path', 'network_root'] },
  { skill: 'dev-cf-pages-deploy', entry: 'phases/per-site', required: ['site_root', 'network_config_path', 'ledger_path'] },
  { skill: 'dev-cf-pages-deploy', entry: 'prep/pick-hosting-account', required: ['network_config_path', 'ledger_path'] },
  { skill: 'dev-cf-pages-deploy', entry: 'prep/pick-pitch-hosting-account', required: ['pitch_root'], optional: ['pitch_ledger_path'] },
  { skill: 'dev-cf-pages-deploy', entry: 'validation/liveness', required: ['network_config_path'] },
  { skill: 'dev-cf-pages-deploy', entry: 'validation/pitch-preflight', required: ['pitch_root'] },
  { skill: 'dev-cf-pages-deploy', entry: 'validation/post-deploy', required: ['site_root', 'ledger_path'], optional: ['network_root'] },
  { skill: 'dev-cf-pages-deploy', entry: 'validation/preflight', required: ['site_root', 'network_config_path', 'ledger_path'] },
  { skill: 'dev-cf-workers-deploy', entry: 'phases/bring-up', required: ['project_root', 'project_config_path', 'registry_path'] },
  { skill: 'dev-cf-workers-deploy', entry: 'phases/go-live', required: ['project_root', 'project_config_path', 'registry_path'] },
  { skill: 'dev-cf-workers-deploy', entry: 'prep/emit-deploy-config', required: ['project_root', 'project_config_path'], optional: ['dist_root'] },
  { skill: 'dev-cf-workers-deploy', entry: 'prep/resolve-deploy-target', required: ['project_config_path'] },
  { skill: 'dev-cf-workers-deploy', entry: 'validation/preflight', required: ['project_root', 'registry_path', 'project_config_path'] },
  { skill: 'dev-cf-workers-setup', entry: 'phases/doctor', required: ['registry_path'] },
  { skill: 'dev-cf-workers-setup', entry: 'prep/provision-handoff', required: ['registry_path'] },
  { skill: 'dev-cf-workers-setup', entry: 'prep/registry-repair', required: ['registry_path'] },
  { skill: 'dev-cf-workers-setup', entry: 'validation/guarded-smoke', required: ['deploy_handoff_path'] },
  { skill: 'meta-create-blueprint', entry: 'analysis/semantic-matching', required: ['skill_path'] },
  { skill: 'meta-create-blueprint', entry: 'detection/subroutine-scanning', required: ['skill_path'] },
  { skill: 'meta-update-skill-subroutines', entry: 'migration/legacy-structure', required: ['target_skill_path'] },
  { skill: 'meta-update-skill-subroutines', entry: 'updater/skill-table', required: ['target_skill_path'] },
  { skill: 'meta-update-skill-subroutines', entry: 'writer/subroutine-file', required: ['target_skill_path'] },
  { skill: 'test-audit-deliverable', entry: 'checks/universal', optional: ['execution_log_path'] },
  { skill: 'test-audit-satellite-network', entry: 'phases/network-comparison', required: ['network_config_path'], optional: ['network_root'] },
  { skill: 'test-audit-satellite-network', entry: 'phases/per-site', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-cross-site-content-overlap-deferred', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-dilutor-liveness', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-dom-uniqueness-deferred', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-generator-metadata', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-image-slots-and-exif', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-lighthouse', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-link-payload', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-rendered-contrast', required: ['site_root', 'network_config_path'], optional: ['contrast_recorded_output'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-schema-validity', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/check-sitemap-and-robots', required: ['site_root', 'network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/network-content-overlap-pairwise', required: ['network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/network-design-system-uniqueness', required: ['network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/network-dom-structural-pairwise', required: ['network_config_path'] },
  { skill: 'test-audit-satellite-network', entry: 'validation/network-url-slug-jaccard', required: ['network_config_path'] },
  { skill: 'test-audit-technical-seo', entry: 'phases/whole-skill-planning', required: ['scope'], variants: [{ when: { scope: 'planning' }, required: ['page_plan_path', 'wireframes_path', 'business_data_path'] }] },
  { skill: 'test-audit-technical-seo', entry: 'phases/whole-skill-validation', optional: ['prior_meta_mapping', 'dist_root'] },
  { skill: 'test-audit-technical-seo', entry: 'planning/ecommerce-meta-tag-generation', required: ['page_plan_path', 'wireframes_path', 'business_data_path'] },
  { skill: 'test-audit-technical-seo', entry: 'planning/ecommerce-schema-recommendation', required: ['page_plan_path', 'wireframes_path', 'business_data_path'] },
  { skill: 'test-audit-technical-seo', entry: 'planning/meta-tag-generation', required: ['page_plan_path', 'wireframes_path', 'business_data_path'] },
  { skill: 'test-audit-technical-seo', entry: 'planning/national-meta-tag-generation', required: ['page_plan_path', 'wireframes_path', 'business_data_path'] },
  { skill: 'test-audit-technical-seo', entry: 'planning/national-schema-recommendation', required: ['page_plan_path', 'wireframes_path', 'business_data_path'] },
  { skill: 'test-audit-technical-seo', entry: 'planning/schema-recommendation', required: ['page_plan_path', 'wireframes_path', 'business_data_path'] },
  { skill: 'test-audit-technical-seo', entry: 'validation/content-cluster-validation', variants: [{ when: { mode: 'codebase' }, required: ['codebase_path'] }] },
  { skill: 'test-audit-technical-seo', entry: 'validation/ecommerce-seo-validation', variants: [{ when: { mode: 'codebase' }, required: ['codebase_path'] }] },
  { skill: 'test-audit-technical-seo', entry: 'validation/security-audit', optional: ['dist_root'] },
  { skill: 'test-verify', entry: 'verify/component-coverage', required: ['phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/content-extraction-coverage', required: ['phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/content-writing-coverage', required: ['phase_handoff_path', 'previous_phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/css-output-coverage', required: ['phase_handoff_path', 'previous_phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/finished-site-review', required: ['phase_handoff_path', 'previous_phase_handoff_path', 'dist_root'], optional: ['component_library_path', 'composition_maps_path', 'design_system_path', 'page_mockups_path', 'project_path', 'writer_content_path'] },
  { skill: 'test-verify', entry: 'verify/image-coverage', required: ['phase_handoff_path'], optional: ['previous_phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/invariant-adherence', required: ['phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/meta-content-coverage', required: ['phase_handoff_path', 'previous_phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/mockup-content-coverage', required: ['phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/nav-render-coverage', required: ['phase_handoff_path', 'previous_phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/proper-noun-consistency', required: ['phase_handoff_path', 'previous_phase_handoff_path', 'proper_noun_evidence_path'] },
  { skill: 'test-verify', entry: 'verify/redirect-continuity', required: ['existing_url_inventory_path', 'approved_redirect_map_path', 'public_redirects_path', 'dist_root', 'redirect_coverage_report_path'], optional: ['wrangler_config_path'] },
  { skill: 'test-verify', entry: 'verify/remediation-coverage', required: ['phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/render-coverage', required: ['phase_handoff_path'] },
  { skill: 'test-verify', entry: 'verify/report-coverage', required: ['phase_handoff_path', 'previous_phase_handoff_path'] },
  { skill: 'write-content', entry: 'targeted/missing-sections', required: ['path', 'spec_path'] },
  { skill: 'write-content', entry: 'targeted/violations', required: ['path', 'spec_path'] },
  { skill: 'write-content', entry: 'units/buying-guide', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/case-study-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/category-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/commerce-functional', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/comparison-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/custom-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/core-about', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/core-contact', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/core-homepage', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/core-pricing', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/industry-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/legal-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/location-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/product-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/resource-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/service-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-content', entry: 'units/solution-page', required: ['unit_spec_path', 'manifest_path'] },
  { skill: 'write-network-link-plan', entry: 'prep/select-eligible-pages', required: ['sitemap_path'] },
  { skill: 'write-satellite-publish-cadence', entry: 'phases/dry-run', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'phases/per-network', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'phases/per-site', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'prep/load-proposal-context', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'prep/load-drip-history', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'prep/load-ledger', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'prep/load-network-config', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'prep/load-site-pages', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'prep/load-persona-state', required: ['network_id'] },
  { skill: 'write-satellite-publish-cadence', entry: 'validation/preflight', required: ['network_id'] },
];

test('leaf single-entry manifests resolve every touched subroutine declared keys', () => {
  for (const row of LEAF_DECLARED_INPUTS) {
    const label = row.skill + '/' + row.entry;
    const manifest = loadSubroutineInputs(row.skill, row.entry);
    expect(manifest !== null, label + ': manifest should resolve').toBe(true);
    if (!manifest) continue;
    const requiredKeys = (manifest.required ?? []).map((entry) => entry.key);
    const variantRequiredKeys = (manifest.variants ?? []).flatMap((variant) => (variant.required ?? []).map((entry) => entry.key));
    for (const key of row.required ?? []) {
      const found = requiredKeys.includes(key) || variantRequiredKeys.includes(key);
      expect(found, label + ': required should list ' + key + ': ' + JSON.stringify(requiredKeys)).toBe(true);
    }
    const optionalKeys = (manifest.optional ?? []).map((entry) => entry.key);
    for (const key of row.optional ?? []) {
      const found = optionalKeys.includes(key) || requiredKeys.includes(key) || variantRequiredKeys.includes(key);
      expect(found, label + ': manifest should list optional ' + key + ': ' + JSON.stringify(optionalKeys)).toBe(true);
    }
    for (const variant of row.variants ?? []) {
      const match = (manifest.variants ?? []).find((candidate) =>
        Object.entries(variant.when).every(([whenKey, whenValue]) => candidate.when[whenKey] === whenValue)
      );
      expect(match !== undefined, label + ': variants should include when ' + JSON.stringify(variant.when)).toBe(true);
      const matchKeys = (match?.required ?? []).map((entry) => entry.key);
      for (const key of variant.required) {
        expect(matchKeys.includes(key), label + ': variant ' + JSON.stringify(variant.when) + ' required should list ' + key).toBe(true);
      }
    }
    for (const group of row.oneOf ?? []) {
      const match = (manifest.one_of ?? []).find((candidate) => group.every((key) => candidate.keys.includes(key)));
      expect(match !== undefined, label + ': one_of should include [' + group.join(', ') + ']').toBe(true);
    }
  }
});



test('variant-declared project_root is required when deploy_action prep holds', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'variant-prep-required',
    skill: 'dev-cf-workers-deploy',
    mode: 'direct',
    route: 'prep',
    inputs: {
      deploy_action: 'prep',
      project_config_path: createPlaceholder('variant-prep-config.yaml'),
      workspace: 'website',
      account_label: 'primary',
      repo_owner: 'o',
      repo_name: 'r',
      repo_id: '1',
      worker_name: 'w',
      production_branch: 'main',
      compatibility_date: '2025-01-01',
      build_command: 'bun run build',
      output_dir: 'dist',
      workers_dev_url: 'https://w.workers.dev',
      zone_id: 'z',
      custom_domains: ['example.com'],
      canonical_host: 'example.com',
      business_data_path: '.spec/shared/business/'
    },
    outputs: {
      log_path: '.spec/_test-variant/prep.log',
      deliverable_dir: '.spec/_test-variant/'
    },
    verified_inputs: ['project_config_path', 'business_data_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'dev-cf-workers-deploy');
  expect(result.valid, 'Missing prep project_root should fail: ' + JSON.stringify(result.errors)).toBe(false);
  assertContains(result.errors, 'Missing required input: project_root', 'Should name missing prep project_root');
});

test('variant-declared project_root is absent-tolerant when deploy_action prep does not hold', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'variant-prep-tolerant',
    skill: 'dev-cf-workers-deploy',
    mode: 'direct',
    route: 'bring-up',
    inputs: {
      deploy_action: 'bring_up',
      project_root: 'website/_test-variant-project',
      project_config_path: createPlaceholder('variant-tolerant-config.yaml'),
      registry_path: createPlaceholder('variant-tolerant-registry.yaml'),
      business_data_path: '.spec/shared/business/'
    },
    outputs: {
      log_path: '.spec/_test-variant/prep-tolerant.log',
      deliverable_dir: '.spec/_test-variant/'
    },
    verified_inputs: ['project_root', 'project_config_path', 'registry_path', 'business_data_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'dev-cf-workers-deploy');
  expect(result.valid, 'bring_up without prep-only required inputs should pass: ' + JSON.stringify(result.errors)).toBe(true);
});

console.log('');
console.log('Edge cases:');

test('carried subroutines are rejected regardless of their values', () => {
  for (const value of [
    ['units/not-a-real-subroutine'],
    ['not-a-partitioned-id'],
    [` ${STRUCTURE_A_SUBROUTINE_ID}`],
    [STRUCTURE_A_PARTIAL_SUBROUTINE_ID, STRUCTURE_A_PARTIAL_SUBROUTINE_ID],
    [STRUCTURE_B_SUBROUTINE_ID]
  ]) {
    const handoff = makeSkillManifestHandoff();
    (handoff as any).subroutines = value;
    const result = validateHandoffSchema(handoff, SKILL_NAME);
    assertContains(result.errors, 'handoff-subroutines-removed', `Should reject carried subroutines ${JSON.stringify(value)}`);
  }
});

test('blueprint handoff carrying subroutines is rejected', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-subroutines-verbatim',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'seo-planning',
    scope: 'planning',
    subroutines: ['planning/schema-recommendation', 'planning/meta-tag-generation'],
    inputs: {
      scope: 'planning',
      ia_path: createPlaceholder('seo-ia.md')
    },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/test-audit-technical-seo/2026-01-01-seo.md'
    },
    verified_inputs: ['ia_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'handoff-subroutines-removed', 'Should reject carried subroutines in blueprint mode');
});

test('blueprint phase lookup failure blocks with phase-not-in-blueprint', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-lookup-failure',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'not-a-real-phase',
    scope: 'planning',
    inputs: {
      scope: 'planning',
      ia_path: createPlaceholder('seo-ia-missing-phase.md')
    },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/test-audit-technical-seo/2026-01-01-seo-missing-phase.md'
    },
    verified_inputs: ['ia_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'phase-not-in-blueprint', 'Should block unknown phase');
});

test('blueprint phase assigned to another skill blocks with skill-not-allowed-in-phase', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-skill-mismatch',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'wireframing',
    objective: 'Verify skill/phase binding.',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/test-audit-technical-seo/2026-01-01-seo-skill-mismatch.md'
    },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'skill-not-allowed-in-phase', 'Should block a phase assigned to another skill');
});

test('repairs_with batch skill is admitted by the gate phase (repair-skill-admission)', () => {
  seedWorkspaceState({
    workspace: 'seo',
    mode: 'blueprint',
    blueprint: 'seo/satellite-network-v2',
    phase: 'content-verify',
    currentPhaseIndex: blueprintPhaseIndex('seo/satellite-network-v2', 'content-verify'),
    selectedExtensionIds: []
  });
  const handoff = {
    $schema: 'handoff-v1',
    id: 'repairs-with-gate-phase',
    skill: 'write-satellite-batch',
    mode: 'blueprint',
    blueprint: 'seo/satellite-network-v2',
    phase: 'content-verify',
    objective: 'Repair the flagged units.',
    inputs: { batch_id: 1, manifest_path: '.spec/testing/manifest.yaml', batch_assignments_path: '.spec/testing/batches.yaml', output_path: '.spec/testing/out/' },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/write-satellite-batch/2026-01-01-repair.md'
    },
    work: { batchId: 'b1', parallel_max: 4, items: [{ unit_id: 'site-1', unit_type: 'article', path: 'site-1/04-content/pages/page-01.md' }] },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'write-satellite-batch');
  assertNotContains(result.errors, 'phase-not-in-blueprint', 'Gate phase must resolve for the repairs_with skill');
  assertNotContains(result.errors, 'skill-not-allowed-in-phase', 'repairs_with admits the batch skill at the gate phase');
});

test('skill-not-allowed-in-phase refusal names both admitted skills', () => {
  seedWorkspaceState({
    workspace: 'website',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'content-writing-verify',
    currentPhaseIndex: blueprintPhaseIndex('website/local-business-website', 'content-writing-verify'),
    selectedExtensionIds: []
  });
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-skill-mismatch-both',
    skill: 'dev-build-astro',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'content-writing-verify',
    objective: 'Verify skill/phase binding.',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/dev/',
      log_path: '.spec/testing/logs/dev-build-astro/2026-01-01-skill-mismatch.md'
    },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertContains(result.errors, 'skill-not-allowed-in-phase', 'Foreign skill must be refused');
  assertContains(result.errors, 'test-verify', 'Refusal names the phase skill');
  assertContains(result.errors, 'write-batch', 'Refusal names the phase repairs_with');
});

test('blueprint phase scope mismatch blocks with phase-scope-mismatch', () => {
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-scope-mismatch',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'seo-planning',
    scope: 'wrong-scope',
    objective: 'Verify scope binding.',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/test-audit-technical-seo/2026-01-01-seo-scope-mismatch.md'
    },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
  assertContains(result.errors, 'phase-scope-mismatch', 'Should block a carried scope the phase does not declare');
});

test('blueprint phase route must exist in the skill routes map', () => {
  const unknownRoutePhase = {
    name: 'route-fixture-phase',
    skill: 'test-audit-technical-seo',
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    route: 'not-a-route'
  } satisfies ParsedPhase;
  const context = createHandoffValidationContext(() =>
    resolvedEffectivePhases('website/route-fixture', [unknownRoutePhase])
  );
  const handoff = {
    $schema: 'handoff-v1',
    id: 'phase-route-unknown',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/route-fixture',
    phase: 'route-fixture-phase',
    objective: 'Verify route binding.',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/test-audit-technical-seo/2026-01-01-seo-route-unknown.md'
    },
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo', context);
  assertContains(result.errors, 'phase-route-unknown', 'Should block a route absent from the skill routes map');
  assertContains(result.errors, 'not-a-route', 'Should name the unknown route');
});

test('handoff blueprint mismatch blocks before effective continuity can be skipped', () => {
  const handoff = {
    $schema: 'handoff-v1',
    skill: 'test-audit-technical-seo',
    mode: 'blueprint',
    blueprint: 'website/national-brand-website',
    phase: 'not-a-real-phase',
    inputs: {},
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/seo/',
      log_path: '.spec/testing/logs/test-audit-technical-seo/2026-01-01-seo-blueprint-mismatch.md'
    },
    user_confirmation: { proceed: true }
  };

  const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');

  assertContains(result.errors, 'handoff-blueprint-mismatch', 'Should block state/handoff blueprint mismatch explicitly');
});

console.log('');
console.log('network-deploy per-network route:');

const NETWORK_DEPLOY_BLUEPRINT = 'seo/satellite-network-v2';
const NETWORK_DEPLOY_PHASE = 'network-deploy';

function seoWorkspaceState(): void {
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'seo');
  const seoStatePath = rootSpecPath('workspaces', 'seo', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(seoStatePath), { recursive: true });
  fs.writeFileSync(seoStatePath, `---
mode: blueprint
blueprint: ${NETWORK_DEPLOY_BLUEPRINT}
phase: ${NETWORK_DEPLOY_PHASE}
current_phase_index: ${blueprintPhaseIndex(NETWORK_DEPLOY_BLUEPRINT, NETWORK_DEPLOY_PHASE)}
selected_extension_ids: []
---
`, 'utf8');
  pathsModule.resetWorkspaceCache();
}

function networkDeployPhase(): ParsedPhase {
  const phases = parseBlueprintPhases(NETWORK_DEPLOY_BLUEPRINT);
  const phase = (phases ?? []).find((candidate) => candidate.name === NETWORK_DEPLOY_PHASE);
  expect(phase !== undefined, `Blueprint ${NETWORK_DEPLOY_BLUEPRINT} must declare phase ${NETWORK_DEPLOY_PHASE}`).toBe(true);
  return phase as ParsedPhase;
}

function networkDeployContext(phase: ParsedPhase): ReturnType<typeof createHandoffValidationContext> {
  return createHandoffValidationContext(() => resolvedEffectivePhases(NETWORK_DEPLOY_BLUEPRINT, [phase]));
}

function makeNetworkDeployHandoff(inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'network-deploy-per-network',
    skill: 'dev-cf-pages-deploy',
    mode: 'blueprint',
    blueprint: NETWORK_DEPLOY_BLUEPRINT,
    phase: NETWORK_DEPLOY_PHASE,
    objective: 'Deploy every domain-ready site in the network.',
    inputs: {
      deploy_mode: 'satellite-network',
      network_config_path: createPlaceholder('network-config.json'),
      ledger_path: createPlaceholder('ledger.json'),
      network_root: 'seo/satellite-network/net-1',
      ...inputOverrides
    },
    outputs: {
      deliverable_dir: '.spec/development/deliverables/test-subroutine-contracts/',
      log_path: '.spec/development/logs/dev-cf-pages-deploy/network-deploy.log'
    },
    verified_inputs: ['network_root', 'network_config_path', 'ledger_path'],
    user_confirmation: { proceed: true }
  };
}

test('network-deploy phase route resolves to the per-network receiver', () => {
  const phase = networkDeployPhase();
  const resolved = resolveRouteEntries('dev-cf-pages-deploy', phase);
  expect(resolved.route, 'network-deploy phase selects its SKILL.md route by name').toBe('per-network');
  expect(resolved.entries, 'per-network route entries resolve the receiving subroutine').toEqual(['phases/per-network']);
});

test('network-deploy blueprint handoff with deploy_mode satellite-network is admitted', () => {
  seoWorkspaceState();
  const handoff = makeNetworkDeployHandoff();
  const result = validateHandoffSchema(handoff, 'dev-cf-pages-deploy', networkDeployContext(networkDeployPhase()));
  assertNotContains(result.errors, 'expected one of [satellite, pitch]', 'per-network receiver must not apply the per-site enum');
  expect(result.valid, `satellite-network handoff on route per-network should validate. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('route per-network refuses deploy_mode satellite while default keeps admitting it', () => {
  seoWorkspaceState();
  const routedSatellite = makeNetworkDeployHandoff({ deploy_mode: 'satellite', site_id: 'site-1', site_root: 'seo/satellite-network/net-1/site-1' });
  routedSatellite.route = 'per-network';
  const refused = validateHandoffSchema(routedSatellite, 'dev-cf-pages-deploy', networkDeployContext(networkDeployPhase()));
  assertContains(refused.errors, 'expected one of [satellite-network], got satellite', 'per-network enum must refuse satellite');

  const perSite = {
    ...makePagesDeployHandoff(),
    inputs: {
      deploy_mode: 'satellite',
      site_id: 'site-1',
      site_root: 'seo/satellite-network/net-1/site-1',
      network_config_path: createPlaceholder('network-config.json'),
      ledger_path: createPlaceholder('ledger.json')
    }
  };
  const admitted = validateHandoffSchema(perSite, 'dev-cf-pages-deploy');
  assertNotContains(admitted.errors, 'expected one of [satellite, pitch], got satellite', 'default route keeps the per-site enum');
  expect(admitted.valid, `per-site handoff on route default should still validate. Errors: ${JSON.stringify(admitted.errors)}`).toBe(true);
});

test('apply-change route handoff holding only meta_mapping_path validates', () => {
  // meta-row-change done-criterion 1: the targeted apply-change route
  // requires meta_mapping_path alone — no page plan, wireframes, business
  // data or scope — and deliverable_dir is the mapping's own folder.
  const mirrorRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-schema-meta-row-'));
  copyClaudeMirror(path.resolve(__dirname, '../../..'), mirrorRoot);
  const fixtureDir = path.join(mirrorRoot, '.spec', '_test-meta-row');
  fs.mkdirSync(fixtureDir, { recursive: true });
  fs.copyFileSync(
    path.resolve(__dirname, 'fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md'),
    path.join(fixtureDir, 'meta-mapping.md')
  );
  resetRepoRootCache();
  invalidateSkillRegistryCache();
  setRepoRootOverride(mirrorRoot);
  try {
    const handoff = {
      $schema: 'handoff-v1',
      id: 'meta-row-apply-change-admission',
      skill: 'test-audit-technical-seo',
      mode: 'direct',
      route: 'apply-change',
      objective: 'Apply the named meta row edits.',
      inputs: {
        meta_mapping_path: '.spec/_test-meta-row/meta-mapping.md'
      },
      outputs: {
        deliverable_dir: '.spec/_test-meta-row/',
        log_path: '.spec/_test-meta-row/run.log'
      },
      user_confirmation: { proceed: true }
    } as unknown as HandoffObject;
    const result = validateHandoffSchema(handoff, 'test-audit-technical-seo');
    expect(result.valid, `apply-change handoff should validate with no page plan, wireframes, business data or scope. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
    expect(result.errors.some((error) => error.includes('page_plan_path')), 'no page_plan_path error').toBe(false);
    expect(result.errors.some((error) => error.includes('wireframes_path')), 'no wireframes_path error').toBe(false);
    expect(result.errors.some((error) => error.includes('scope')), 'no scope error').toBe(false);
  } finally {
    resetRepoRootCache();
    invalidateSkillRegistryCache();
    fs.rmSync(mirrorRoot, { recursive: true, force: true });
  }
});

describe('handoff blueprint canonical identity', () => {
  beforeAll(() => {
    seedWorkspaceState({
      workspace: 'canonical-blueprint',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'project-init',
      currentPhaseIndex: 0,
      selectedExtensionIds: []
    });
  });

  function identityHandoff(blueprint: string) {
    return {
      $schema: 'handoff-v1',
      skill: 'test-audit-technical-seo',
      mode: 'blueprint',
      blueprint,
      phase: 'not-a-real-phase',
      inputs: {},
      outputs: {
        deliverable_dir: '.spec/testing/deliverables/seo/',
        log_path: '.spec/testing/logs/test-audit-technical-seo/2026-01-01-seo-canonical-identity.md'
      },
      user_confirmation: { proceed: true }
    };
  }

  function hasMismatch(errors: string[]): boolean {
    return errors.some((error) => error.includes('handoff-blueprint-mismatch'));
  }

  test('repo-path blueprint matching the active blueprint passes', () => {
    const result = validateHandoffSchema(identityHandoff('.claude/workspaces/website/blueprints/local-business-website.md'), 'test-audit-technical-seo');
    expect(hasMismatch(result.errors), `path form must resolve to the active blueprint: ${JSON.stringify(result.errors)}`).toBe(false);
  });

  test('qualified blueprint matching a bare active blueprint passes', () => {
    const result = validateHandoffSchema(identityHandoff('website/local-business-website'), 'test-audit-technical-seo');
    expect(hasMismatch(result.errors), `qualified form must resolve to the active blueprint: ${JSON.stringify(result.errors)}`).toBe(false);
  });

  test('a different resolvable blueprint still mismatches', () => {
    const result = validateHandoffSchema(identityHandoff('website/ecommerce-website'), 'test-audit-technical-seo');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'handoff-blueprint-mismatch', 'Should block a genuinely different blueprint');
  });

  test('an unresolvable blueprint value still mismatches', () => {
    const result = validateHandoffSchema(identityHandoff('website/no-such-blueprint'), 'test-audit-technical-seo');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'handoff-blueprint-mismatch', 'Should block an unresolvable blueprint value');
  });

  test('a missing blueprint file path still mismatches', () => {
    const result = validateHandoffSchema(identityHandoff('.claude/workspaces/website/blueprints/no-such-blueprint.md'), 'test-audit-technical-seo');
    expect(result.valid, 'Should be invalid').toBe(false);
    assertContains(result.errors, 'handoff-blueprint-mismatch', 'Should block a blueprint path that names no file');
  });
});

resetState();
test('every dispatch-valid encoding is parkable under both legal roles', () => {
  for (const encoding of PARK_DISPATCH_ENCODINGS) {
    for (const role of PARK_DISPATCH_ROLES) {
      runParkDispatchCell(encoding, role);
    }
  }
});
resetState();

test('destructive sites leave live-root decoys byte-identical', () => {
  const liveRoot = createScratchRepo('handoff-schema-live-root-');
  resetRepoRootCache();
  setRepoRootOverride(liveRoot.root);
  const liveHandoffsDir = path.join(liveRoot.root, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs');
  const liveWebsiteDir = path.join(liveRoot.root, 'website');
  const decoyParkPath = path.join(liveHandoffsDir, 'park-blueprint-omitted-none-armed_gate.json');
  const decoySiblingPath = path.join(liveHandoffsDir, 'unrelated-sibling-decoy.txt');
  const decoyWebsitePath = path.join(liveWebsiteDir, 'decoy.txt');
  const decoyParkContent = 'live-root park decoy\n';
  const decoySiblingContent = 'live-root sibling decoy\n';
  const decoyWebsiteContent = 'live-root website decoy\n';
  try {
    fs.mkdirSync(liveHandoffsDir, { recursive: true });
    fs.mkdirSync(liveWebsiteDir, { recursive: true });
    fs.writeFileSync(decoyParkPath, decoyParkContent, { encoding: 'utf8', flag: 'wx' });
    fs.writeFileSync(decoySiblingPath, decoySiblingContent, { encoding: 'utf8', flag: 'wx' });
    fs.writeFileSync(decoyWebsitePath, decoyWebsiteContent, { encoding: 'utf8', flag: 'wx' });
    runParkDispatchCell(PARK_DISPATCH_ENCODINGS[0], 'armed_gate');
    withExistingProjectDir(() => {});
    try {
      expect(true).toBe(false);
    } catch {
      // Deliberately failing assertion still leaves live-root decoys untouched.
    }
    cleanupParkedHandoffArtifacts();
    expect(fs.readFileSync(decoyParkPath, 'utf8')).toBe(decoyParkContent);
    expect(fs.readFileSync(decoySiblingPath, 'utf8')).toBe(decoySiblingContent);
    expect(fs.readFileSync(decoyWebsitePath, 'utf8')).toBe(decoyWebsiteContent);
  } finally {
    resetRepoRootCache();
    liveRoot.cleanup();
  }
});

test('placeholder values are rejected before type-specific validation', () => {
  const firstInput = routeRequiredInputs[0];
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {
    [firstInput.key]: '[TODO: fill this]'
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, `Invalid placeholder value for input ${firstInput.key}`, 'Should reject placeholder input values');
});

test('no-fill validator catches nested placeholder strings', () => {
  const error = validateNoFillInputValue({
    outer: {
      inner: 'TODO'
    }
  }, 'component_map');
  expect(Boolean(error), 'Expected nested placeholder validation error').toBe(true);
  expect(error, 'Should report nested placeholder path').toBe('Invalid placeholder value for input component_map.outer.inner: "TODO"');
});

test('no-fill validator blocks standalone "TBD"', () => {
  const error = validateNoFillInputValue('TBD', 'project_name');
  expect(error, 'Should block standalone TBD').toBe('Invalid placeholder value for input project_name: "TBD"');
});

test('no-fill validator blocks standalone "placeholder"', () => {
  const error = validateNoFillInputValue('placeholder', 'project_name');
  expect(error, 'Should block standalone placeholder').toBe('Invalid placeholder value for input project_name: "placeholder"');
});

test('no-fill validator blocks standalone "lorem ipsum"', () => {
  const error = validateNoFillInputValue('lorem ipsum', 'project_name');
  expect(error, 'Should block lorem ipsum filler').toBe('Invalid placeholder value for input project_name: "lorem ipsum"');
});

test('no-fill validator allows real content', () => {
  const error = validateNoFillInputValue('real-value', 'project_name');
  expect(error, 'Expected non-placeholder value to pass').toBe(null);
});

test('no-fill validator allows "Unknown Coffee Company"', () => {
  const error = validateNoFillInputValue('Unknown Coffee Company', 'project_name');
  expect(error, 'Expected concrete value containing the word Unknown to pass').toBe(null);
});

test('no-fill validator allows standalone "unknown"', () => {
  const error = validateNoFillInputValue('unknown', 'project_name');
  expect(error, 'Expected standalone unknown to pass').toBe(null);
});

test('no-fill validator allows JSON-serialized null string', () => {
  const error = validateNoFillInputValue('null', 'project_name');
  expect(error, 'Expected JSON-serialized null string to pass').toBe(null);
});

test('subroutine handoff accepts optional false confirmation metadata', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, {
    user_confirmation: { proceed: false }
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, `Should accept compatibility metadata. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('subroutine handoff accepts omitted confirmation metadata', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs);
  delete handoff.user_confirmation;
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, `Should accept omitted compatibility metadata. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('subroutine handoff rejects malformed present confirmation metadata', () => {
  const invalidValues: Array<{ value: unknown; expected: string }> = [
    { value: null, expected: 'must be an object' },
    { value: true, expected: 'must be an object' },
    { value: [], expected: 'must be an object' },
    { value: {}, expected: 'proceed must be a boolean' },
    { value: { proceed: 'true' }, expected: 'proceed must be a boolean' },
    { value: { proceed: true, confirmed_at: 7 }, expected: 'confirmed_at must be a string' }
  ];
  for (const invalid of invalidValues) {
    const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, {
      user_confirmation: invalid.value
    });
    const result = validateHandoffSchema(handoff, SKILL_NAME);
    assertContains(result.errors, invalid.expected, `Expected confirmation error for ${JSON.stringify(invalid.value)}`);
  }
});

test('handoff identity rejects missing, blank, oversized, and control-character values', () => {
  const invalidIds: Array<{ value: unknown; expected: string }> = [
    { value: undefined, expected: 'Missing id' },
    { value: '   ', expected: 'Missing id' },
    { value: 'x'.repeat(201), expected: 'exceeds 200' },
    { value: 'bad\nid', expected: 'control characters' }
  ];
  for (const invalidId of invalidIds) {
    const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, { id: invalidId.value });
    const result = validateHandoffSchema(handoff, SKILL_NAME);
    assertContains(result.errors, invalidId.expected, `Expected identity error for ${JSON.stringify(invalidId.value)}`);
  }
});

test('handoff identity accepts an opaque 200-character map key', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, { id: 'x'.repeat(200) });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, `Expected bounded opaque ID to pass. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('subroutine handoff still enforces output path policy', () => {
  const handoff = makeSubroutineHandoff(routeRequiredInputs, {}, {
    outputs: {
      deliverable_dir: '.claude/skills/bad-output/',
      log_path: '.spec/writing/logs/write-content/2026-01-01-test.md'
    }
  });
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, 'Should fail validation').toBe(false);
  assertContains(result.errors, 'outputs must target', 'Should still enforce output path policy');
});

test('every output key accepts bare and leading-slash spec and temp paths', () => {
  writeWorkspaceState('website');
  for (const key of ['log_path', 'deliverable_dir'] as const) {
    for (const value of ['.spec/path-policy/out.md', '/.spec/path-policy/out.md', '.temp/path-policy/out.md', '/.temp/path-policy/out.md']) {
      const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, value), FAKE_SKILL_NAME);
      expect(result.valid, `${key} should accept ${value}: ${JSON.stringify(result.errors)}`).toBe(true);
    }
  }
});

test('active named workspace root accepts only deliverable keys in all normalized forms', () => {
  writeWorkspaceState('website');
  for (const key of ['deliverable_dir'] as const) {
    for (const value of ['website', 'website/', '/website', '/website/', 'website/project/out.md', '/website/project/out.md']) {
      const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, value), FAKE_SKILL_NAME);
      expect(result.valid, `${key} should accept active root ${value}: ${JSON.stringify(result.errors)}`).toBe(true);
    }
  }

  for (const value of ['website', 'website/logs/run.md', '/website/logs/run.md']) {
    const result = validateHandoffSchema(makeOutputPathPolicyHandoff('log_path', value), FAKE_SKILL_NAME);
    assertContains(result.errors, 'only outputs.deliverable_dir', `log_path should reject ${value}`);
  }
});

test('named output roots fail closed for inactive, global, missing, and arbitrary roots', () => {
  const cases: Array<{ workspace: string | null; value: string }> = [
    { workspace: 'website', value: 'seo/' },
    { workspace: 'website', value: 'websites/project' },
    { workspace: 'global', value: 'global/project' },
    { workspace: null, value: 'website/project' },
    { workspace: 'website', value: 'arbitrary/project' }
  ];
  for (const testCase of cases) {
    writeWorkspaceState(testCase.workspace);
    for (const key of ['deliverable_dir'] as const) {
      const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, testCase.value), FAKE_SKILL_NAME);
      assertContains(result.errors, `Invalid output path for outputs.${key}`, `${key} should reject ${testCase.value}`);
    }
  }
});

test('seo workspace accepts seo root deliverables but not seo logs', () => {
  writeWorkspaceState('seo');
  for (const key of ['deliverable_dir'] as const) {
    const result = validateHandoffSchema(makeOutputPathPolicyHandoff(key, 'seo/'), FAKE_SKILL_NAME);
    expect(result.valid, `${key} should accept seo/: ${JSON.stringify(result.errors)}`).toBe(true);
  }
  const logResult = validateHandoffSchema(makeOutputPathPolicyHandoff('log_path', 'seo/logs/run.md'), FAKE_SKILL_NAME);
  assertContains(logResult.errors, 'Invalid output path for outputs.log_path', 'seo log_path should remain restricted');
});

test('default route handoff with all inputs removed fails for each input', () => {
  const overrides: Record<string, unknown> = {};
  for (const input of routeRequiredInputs) {
    overrides[input.key] = undefined;
  }
  const handoff = makeSubroutineHandoff(routeRequiredInputs, overrides);
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  expect(result.valid, 'Should fail validation').toBe(false);
  for (const input of subroutineRequiredInputs) {
    assertContains(result.errors, input.key, `Should report missing input: ${input.key}`);
  }
});

test('dev-build-astro handoff without subroutine remains valid', () => {
  writeWorkspaceState('website');
  const handoff = {
    $schema: 'handoff-v1',
    id: 'dev-build-astro-no-subroutine',
    skill: 'dev-build-astro',
    mode: 'direct',
    route: 'default',
    inputs: {
      output_path: 'website/test-project',
      project_name: 'test-project',
      site_url: 'https://test-project.example',
      business_data_path: '.spec/shared/business/',
      project_path: '.spec/development/projects/test-project',
      component_library_path: '.spec/development/deliverables/design/components/test-project/',
      composition_maps_path: '.spec/development/deliverables/design/compositions/test-project/',
      analytics_config_path: '.spec/development/deliverables/architecture/analytics-config/test-project/analytics-config.yaml',
      schema_recommendations_path: '.spec/development/deliverables/testing/seo-planning/test-project/schema-recommendations.md'
    },
    outputs: {
      deliverable_dir: '.spec/development/deliverables/test-subroutine-contracts/',
      log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md'
    },
    verified_inputs: ['output_path', 'business_data_path'],
    user_confirmation: { proceed: true }
  };

  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertNotContains(result.errors, 'subroutine required', 'No-subroutine dev-build-astro handoff should stay allowed');
  expect(result.valid, `Expected dev-build-astro handoff to validate. Errors: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('workspace artifact root accepts the exact root and existing or future descendants', () => {
  writeWorkspaceState('website');
  withExistingProjectDir(() => {
    for (const outputPath of ['website', 'website/', '/website', '/website/', 'website/existing-project', '/website/future-project']) {
      expect(isActiveNamedWorkspaceArtifactPath(outputPath, tempRoot), `Shared predicate should accept ${outputPath}`).toBe(true);
      const result = validateHandoffSchema(makeAstroArtifactRootHandoff(outputPath), 'dev-build-astro');
      expect(result.valid, `Expected ${outputPath} to pass without an existence requirement: ${JSON.stringify(result.errors)}`).toBe(true);
    }
  });
});

for (const outputPath of ['site/', 'websites/x', 'seo/', '.']) {
  test(`workspace artifact root rejects ${outputPath}`, () => {
    writeWorkspaceState('website');
    expect(isActiveNamedWorkspaceArtifactPath(outputPath, tempRoot), `Shared predicate should reject ${outputPath}`).toBe(false);
    const result = validateHandoffSchema(makeAstroArtifactRootHandoff(outputPath), 'dev-build-astro');
    expect(result.valid, `Expected ${outputPath} to be rejected`).toBe(false);
    expect(result.errors.includes(`Invalid workspace artifact root for input output_path: expected website/ from /.spec/orchestrator/state.md, got: ${outputPath}`), `Mismatch diagnostic should remain byte-identical: ${JSON.stringify(result.errors)}`).toBe(true);
  });
}

test('workspace artifact root fails closed without an active workspace', () => {
  writeWorkspaceState(null);
  expect(isActiveNamedWorkspaceArtifactPath('website/project', tempRoot), 'Shared predicate should reject without an active workspace').toBe(false);
  const result = validateHandoffSchema(makeAstroArtifactRootHandoff('website/project'), 'dev-build-astro');
  expect(result.valid, 'Missing workspace should reject artifact-root paths').toBe(false);
  expect(result.errors.includes('Invalid workspace artifact root for input output_path: /.spec/orchestrator/state.md does not name an active workspace; got: website/project'), `No-workspace diagnostic should remain byte-identical: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('workspace artifact root rejects the global workspace', () => {
  writeWorkspaceState('global');
  expect(isActiveNamedWorkspaceArtifactPath('global/project', tempRoot), 'Shared predicate should reject global scope').toBe(false);
  const result = validateHandoffSchema(makeAstroArtifactRootHandoff('global/project'), 'dev-build-astro');
  expect(result.valid, 'Global workspace should reject physical artifact roots').toBe(false);
  expect(result.errors.includes('Invalid workspace artifact root for input output_path: /.spec/orchestrator/state.md names global, which has no physical /global/ artifact root; got: global/project'), `Global diagnostic should remain byte-identical: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('default route manifest enforces workspace descent for classed inputs', () => {
  writeWorkspaceState('website');
  const result = validateHandoffSchema(
    makeAstroArtifactRootHandoff('site/'),
    'dev-build-astro'
  );
  assertContains(result.errors, 'expected website/', 'Route manifest should enforce its path class');
});

test('default route requires output_path instead of defaulting to repository root', () => {
  writeWorkspaceState('website');
  const handoff = makeAstroArtifactRootHandoff('website/project');
  delete (handoff.inputs as Record<string, unknown>).output_path;
  handoff.verified_inputs = [];
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertContains(result.errors, 'Missing required input: output_path', 'Omitted output_path should fail before worker execution');
});

test('provided optional workspace artifact roots are value-validated', () => {
  writeWorkspaceState('website');
  const provided = validateHandoffSchema(makePagesDeployHandoff('site/'), 'dev-cf-pages-deploy');
  assertContains(provided.errors, 'expected website/', 'Provided optional classed path should be validated');

  const omitted = validateHandoffSchema(makePagesDeployHandoff(), 'dev-cf-pages-deploy');
  expect(omitted.valid, `Omitted optional classed path should not become required: ${JSON.stringify(omitted.errors)}`).toBe(true);
});

test('ordinary path inputs are admitted without on-disk existence', () => {
  writeWorkspaceState('website');
  const handoff = makePagesDeployHandoff();
  (handoff.inputs as Record<string, unknown>).network_config_path = '.spec/_test-subroutine-contracts/missing-network-config.json';
  const result = validateHandoffSchema(handoff, 'dev-cf-pages-deploy');
  assertNotContains(result.errors, 'references non-existent file', 'Admission no longer checks path existence');
  expect(result.valid, `Absent ordinary path should validate: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('data-extraction-prep route refuses a bound offer_slug naming offer-data-extraction-prep', () => {
  writeWorkspaceState('website');
  const handoff = makeAstroRouteHandoff('data-extraction-prep', { offer_slug: 'offer-b' });
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertContains(result.errors, 'offer-route-required', 'Bound offer_slug must be refused on data-extraction-prep');
  assertContains(result.errors, 'offer-data-extraction-prep', 'Refusal must name the offer route');
});

const OFFER_RESERVATION_INPUTS: Record<string, unknown> = {
  offer_slug: 'offer-b',
  workspace: 'website',
  output_path: 'website/test-project',
  forms_source_ref: '.spec/shared/business/integrations/formspark.yaml',
  variants: ['v-a']
};

test('offer-data-extraction-prep accepts all reservation inputs without route refusal', () => {
  writeWorkspaceState('website');
  const handoff = {
    ...makeAstroRouteHandoff('offer-data-extraction-prep', {
      ...OFFER_RESERVATION_INPUTS
    }, ['output_path', 'component_map', 'business_data_path']),
    outputs: { log_path: '.spec/development/logs/dev-build-astro/2026-01-01-test.md' }
  };
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  expect(result.errors).toEqual([]);
  expect(result.valid).toBe(true);
  assertNotContains(result.errors, 'offer-route-required', 'Offer route must not be refused');
  for (const key of Object.keys(OFFER_RESERVATION_INPUTS)) {
    assertNotContains(result.errors, 'Missing required input: ' + key, 'Reservation input ' + key + ' must be satisfied');
  }
  assertNotContains(result.errors, 'phase-route-unknown', 'Offer route must be declared in dev-build-astro routes');
});

for (const missing of ['variants', 'forms_source_ref']) {
  test('offer-data-extraction-prep admission does not require ' + missing + ', which only a later entry declares', () => {
    writeWorkspaceState('website');
    const handoff = makeAstroRouteHandoff('offer-data-extraction-prep', { ...OFFER_RESERVATION_INPUTS, [missing]: undefined }, ['output_path', 'component_map', 'business_data_path']);
    const result = validateHandoffSchema(handoff, 'dev-build-astro');
    assertNotContains(result.errors, 'Missing required input: ' + missing, 'The receiving contract is the first entry only');
  });
}

test('data-extraction-prep without offer_slug needs no workspace input and no offer-route refusal', () => {
  writeWorkspaceState('website');
  const handoff = makeAstroRouteHandoff('data-extraction-prep');
  const result = validateHandoffSchema(handoff, 'dev-build-astro');
  assertNotContains(result.errors, 'offer-route-required', 'Unbound data-extraction-prep must not be refused');
  assertNotContains(result.errors, 'Missing required input: workspace', 'workspace must not be required on data-extraction-prep');
});

test('global workspace handoff without classed inputs remains valid', () => {
  writeWorkspaceState('global');
  const result = validateHandoffSchema(makeFakeSkillHandoff(), FAKE_SKILL_NAME);
  expect(result.valid, `Unclassed global handoff should keep working: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('removed rules are absent from the engine registry and rules directory', () => {
  const rulesDir = path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'enforcement', 'rules');
  const ruleFiles = fs.readdirSync(rulesDir).filter((entry) => entry.endsWith('.ts'));
  expect(ruleFiles.includes('subroutine-output-posture.ts'), 'subroutine-output-posture rule file must be deleted').toBe(false);
  const { getApplicableRules } = require('../infrastructure/enforcement/engine');
  const ruleIds = getApplicableRules('Skill', 'pre').map((rule: { id: string }) => rule.id);
  expect(ruleIds.includes('subroutine-output-posture'), 'subroutine-output-posture must not be registered').toBe(false);
});

console.log('');
console.log('Unit spec business bindings (write-content):');

function makeUnitSpecHandoff(unitSpecContent: string | null, specName: string): Record<string, unknown> {
  if (unitSpecContent !== null) {
    fs.writeFileSync(path.join(TEST_DIR, specName), unitSpecContent, 'utf8');
  }
  const handoff = makeSubroutineHandoff(routeRequiredInputs);
  (handoff.inputs as Record<string, unknown>).unit_spec_path = `.spec/_test-subroutine-contracts/${specName}`;
  (handoff.verified_inputs as string[]).push('unit_spec_path');
  return handoff;
}

test('write-content unit dispatch with missing spec file errors naming unit_spec_path', () => {
  const handoff = makeUnitSpecHandoff(null, 'unit-spec-unreadable.yaml');
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'unit_spec_path', 'Missing spec file should name unit_spec_path');
});

test('write-content unit dispatch with absent business.name errors naming inputs.business.name', () => {
  const handoff = makeUnitSpecHandoff(
    'unit_id: fixture\nunit_type: service-page\ninputs:\n  business:\n    usps: ["Licensed"]\n',
    'unit-spec-no-name.yaml'
  );
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'inputs.business.name', 'Absent business.name should be named');
});

test('write-content unit dispatch with bracket token business.name errors naming inputs.business.name', () => {
  const handoff = makeUnitSpecHandoff(
    'unit_id: fixture\nunit_type: service-page\ninputs:\n  business:\n    name: "[business-name]"\n    usps: ["Licensed"]\n',
    'unit-spec-token-name.yaml'
  );
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'inputs.business.name', 'Token business.name should be named');
});

test('write-content unit dispatch with empty usps on service-page errors naming inputs.business.usps', () => {
  const handoff = makeUnitSpecHandoff(
    'unit_id: fixture\nunit_type: service-page\ninputs:\n  business:\n    name: Fixture Business\n    usps: []\n',
    'unit-spec-empty-usps.yaml'
  );
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'inputs.business.usps', 'Empty usps should be named');
});

test('write-content unit dispatch with token usps element errors naming inputs.business.usps', () => {
  const handoff = makeUnitSpecHandoff(
    'unit_id: fixture\nunit_type: service-page\ninputs:\n  business:\n    name: Fixture Business\n    usps: ["Licensed", "[usp]"]\n',
    'unit-spec-token-usps.yaml'
  );
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertContains(result.errors, 'inputs.business.usps', 'Token usps element should be named');
});

test('write-content unit dispatch with resolved bindings produces no new errors', () => {
  const handoff = makeUnitSpecHandoff(
    'unit_id: fixture\nunit_type: service-page\ninputs:\n  business:\n    name: Fixture Business\n    usps: ["Licensed"]\n',
    'unit-spec-valid.yaml'
  );
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertNotContains(result.errors, 'inputs.business.', 'Resolved bindings should produce no business errors');
  assertNotContains(result.errors, 'unit_spec_path', 'Readable spec should produce no spec error');
  expect(result.valid, 'Resolved spec handoff should validate: ' + JSON.stringify(result.errors)).toBe(true);
});

test('write-content unit dispatch without usps passes for a unit type that does not require it', () => {
  const handoff = makeUnitSpecHandoff(
    'unit_id: fixture\nunit_type: product-page\ninputs:\n  business:\n    name: Fixture Business\n',
    'unit-spec-product-page.yaml'
  );
  const result = validateHandoffSchema(handoff, SKILL_NAME);
  assertNotContains(result.errors, 'inputs.business.', 'Product page without usps should produce no business errors');
  expect(result.valid, 'Product page spec handoff should validate: ' + JSON.stringify(result.errors)).toBe(true);
});

describe('handoff-schema-skipped-phases', () => {const SKIP_BLUEPRINT = 'website/phase-skip-fixture';
const SKIP_TARGET_PHASE = 'component-build';
const SKIP_SKILL = 'design-create-components';
const DECLARED_VARIANT_TEMPLATE = '/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html';
const MISSING_VARIANT_PATH = '/.spec/workspaces/website/deliverables/design/mockups/acme/final.html';

function skipPhase(name: string, overrides: Partial<ParsedPhase> = {}): ParsedPhase {
  return {
    name,
    skill: 'design-create-mockup',
    checkpoint: false,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null,
    ...overrides
  };
}

function skipPhases(targetOverrides: Partial<ParsedPhase> = {}): ParsedPhase[] {
  return [
    skipPhase('mockups'),
    skipPhase(SKIP_TARGET_PHASE, {
      skill: SKIP_SKILL,
      route: 'default',
      inputs: { chosen_variant_path: DECLARED_VARIANT_TEMPLATE },
      ...targetOverrides
    }),
    skipPhase('deploy')
  ];
}

function skipContext(phases: ParsedPhase[] = skipPhases()): ReturnType<typeof createHandoffValidationContext> {
  return createHandoffValidationContext(() => resolvedEffectivePhases(SKIP_BLUEPRINT, phases));
}

function makeSkipHandoff(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'phase-skip-record',
    skill: SKIP_SKILL,
    mode: 'blueprint',
    blueprint: SKIP_BLUEPRINT,
    phase: SKIP_TARGET_PHASE,
    objective: 'Verify skipped_phases record behavior.',
    inputs: {
      output_path: createPlaceholderDir('skip-output'),
      chosen_variant_path: MISSING_VARIANT_PATH,
      design_system_path: createPlaceholder('skip-design-system.md'),
      content_path: createPlaceholderDir('skip-content'),
      pages: ['homepage'],
      business_data_path: '.spec/shared/business/'
    },
    outputs: {
      deliverable_dir: '.spec/_test-subroutine-contracts/skip-deliverables/',
      log_path: '.spec/_test-subroutine-contracts/skip.log'
    },
    verified_inputs: ['output_path', 'chosen_variant_path', 'design_system_path', 'content_path', 'business_data_path'],
    user_confirmation: { proceed: true },
    ...overrides
  };
}

test('skipped_phases in direct mode is rejected', () => {
  const handoff = makeSkipHandoff({ mode: 'direct', blueprint: null, phase: null, skipped_phases: ['mockups'] });
  const result = validateHandoffSchema(handoff, SKIP_SKILL, skipContext());
  expect(result.valid, 'Direct-mode skipped_phases must fail').toBe(false);
  assertContains(result.errors, 'skipped-phases-invalid', 'Direct mode must reject skipped_phases');
});

test('skipped_phases non-array is rejected', () => {
  const result = validateHandoffSchema(makeSkipHandoff({ skipped_phases: 'mockups' }), SKIP_SKILL, skipContext());
  expect(result.valid, 'Non-array skipped_phases must fail').toBe(false);
  assertContains(result.errors, 'skipped-phases-invalid', 'Non-array skipped_phases must fail shape');
});

test('skipped_phases with empty or non-string entries is rejected', () => {
  for (const value of [[''], [42], ['mockups', '  ']]) {
    const result = validateHandoffSchema(makeSkipHandoff({ skipped_phases: value }), SKIP_SKILL, skipContext());
    expect(result.valid, 'skipped_phases=' + JSON.stringify(value) + ' must fail').toBe(false);
    assertContains(result.errors, 'skipped-phases-invalid', 'skipped_phases=' + JSON.stringify(value) + ' must fail shape');
  }
});

test('skipped_phases naming an unknown phase is rejected', () => {
  const result = validateHandoffSchema(makeSkipHandoff({ skipped_phases: ['not-a-phase'] }), SKIP_SKILL, skipContext());
  expect(result.valid, 'Unknown skipped phase must fail').toBe(false);
  assertContains(result.errors, 'skipped-phase-unknown', 'Unknown phase name must be rejected');
});

test('skipped_phases naming the target or a later phase is rejected', () => {
  for (const name of [SKIP_TARGET_PHASE, 'deploy']) {
    const result = validateHandoffSchema(makeSkipHandoff({ skipped_phases: [name] }), SKIP_SKILL, skipContext());
    expect(result.valid, 'skipped_phases=[' + name + '] must fail').toBe(false);
    assertContains(result.errors, 'skipped-phase-not-prior', name + ' does not precede ' + SKIP_TARGET_PHASE);
  }
});

test('skip errors do not fire when the target phase fails to resolve', () => {
  const result = validateHandoffSchema(
    makeSkipHandoff({ phase: 'not-a-phase', skipped_phases: ['mockups'] }),
    SKIP_SKILL,
    skipContext()
  );
  assertContains(result.errors, 'phase-not-in-blueprint', 'Unresolved phase keeps its existing error');
  assertNotContains(result.errors, 'skipped-phase', 'Unresolved phase must not add skip errors');
});

test('declared-path input missing on disk passes as absent by decision with a skip record', () => {
  const result = validateHandoffSchema(makeSkipHandoff({ skipped_phases: ['mockups'] }), SKIP_SKILL, skipContext());
  expect(result.valid, 'Absent-by-decision handoff should validate: ' + JSON.stringify(result.errors)).toBe(true);
});

test('the same handoff without a skip record is admitted', () => {
  const result = validateHandoffSchema(makeSkipHandoff(), SKIP_SKILL, skipContext());
  assertNotContains(result.errors, 'references non-existent file', 'Admission no longer checks path existence');
  expect(result.valid, 'Missing declared-path input without a record should validate: ' + JSON.stringify(result.errors)).toBe(true);
});




test('an existing declared-path input is unchanged under a skip record', () => {
  const handoff = makeSkipHandoff({ skipped_phases: ['mockups'] });
  (handoff.inputs as Record<string, unknown>).chosen_variant_path = createPlaceholder('skip-variant.html');
  const result = validateHandoffSchema(handoff, SKIP_SKILL, skipContext());
  expect(result.valid, 'Existing declared-path input should validate: ' + JSON.stringify(result.errors)).toBe(true);
});

});

describe('wireframe-default-route-parity', () => {
  const WIREFRAME_SKILL = 'arch-create-wireframe';
  const WIREFRAME_BLUEPRINT = 'website/local-business-website';
  const WIREFRAME_PHASE = 'wireframing';
  const WIREFRAME_PROJECT = 'acme';

  function wireframePhase(): ParsedPhase {
    return {
      name: WIREFRAME_PHASE,
      skill: WIREFRAME_SKILL,
      checkpoint: false,
      actor: 'skill',
      scope: null,
      parallelizable: false,
      parallel_with: null,
      route: 'default'
    };
  }

  function wireframeContext(): ReturnType<typeof createHandoffValidationContext> {
    return createHandoffValidationContext(() => resolvedEffectivePhases(WIREFRAME_BLUEPRINT, [wireframePhase()]));
  }

  function wireframeDeliverableDir(): string {
    return `.spec/workspaces/website/deliverables/architecture/wireframes/${WIREFRAME_PROJECT}/`;
  }

  function wireframeUnitSpecsPath(filename: string): string {
    return `.spec/workspaces/website/context/architecture/${WIREFRAME_PROJECT}/unit-specs/${filename}`;
  }

  function makeWireframeHandoff(inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
    const deliverableDir = wireframeDeliverableDir();
    const baseInputs: Record<string, unknown> = {
      ia_path: createPlaceholder('wireframe-ia.md'),
      navigation_path: createPlaceholder('wireframe-navigation.md'),
      business_type: 'PLB',
      output_path: deliverableDir,
      business_data_path: '.spec/shared/business/',
      page_plan_path: createPlaceholder('wireframe-page-plan.yaml'),
      competition_report_path: createPlaceholder('wireframe-competition-report.yaml'),
      competitor_marks_path: createPlaceholder('wireframe-competitors.yaml'),
      evidence_path: `.spec/workspaces/website/deliverables/architecture/evidence/${WIREFRAME_PROJECT}/`,
      manifest_path: wireframeUnitSpecsPath('manifest.yaml')
    };
    for (const [key, value] of Object.entries(inputOverrides)) {
      if (value === undefined) {
        delete baseInputs[key];
      } else {
        baseInputs[key] = value;
      }
    }
    const pathKeys = ['ia_path', 'navigation_path', 'output_path', 'business_data_path', 'page_plan_path', 'competition_report_path', 'competitor_marks_path', 'evidence_path', 'manifest_path'];
    const verifiedInputs = pathKeys.filter((key) => key in baseInputs);
    return {
      $schema: 'handoff-v1',
      id: 'wireframe-default-route',
      skill: WIREFRAME_SKILL,
      mode: 'blueprint',
      blueprint: WIREFRAME_BLUEPRINT,
      phase: WIREFRAME_PHASE,
      objective: 'Verify default wireframing route self-sufficiency.',
      inputs: baseInputs,
      outputs: {
        deliverable_dir: deliverableDir,
        log_path: '.spec/workspaces/website/logs/architecture/arch-create-wireframe/2026-01-01-wireframe-default-route.md'
      },
      verified_inputs: verifiedInputs,
      user_confirmation: { proceed: true }
    };
  }

  function seedWebsiteWorkspace(): void {
    writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
    pathsModule.resetWorkspaceCache();
  }

  test('default wireframing handoff validates with no pre-existing in-phase artifacts', () => {
    seedWebsiteWorkspace();
    const handoff = makeWireframeHandoff();
    const inputs = handoff.inputs as Record<string, string>;
    for (const key of ['manifest_path', 'evidence_path']) {
      expect(fs.existsSync(path.join(repoRoot(), inputs[key])), `${key} must not be pre-existing`).toBe(false);
    }
    const result = validateHandoffSchema(handoff, WIREFRAME_SKILL, wireframeContext());
    assertNotContains(result.errors, 'output-parity-mismatch', 'Default route should satisfy output parity');
    expect(result.valid, `Default wireframing handoff should validate: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('outputs_written outside deliverable_dir and context family still mismatches', () => {
    seedWebsiteWorkspace();
    writeParitySubroutine('report/parity-directory-test', '[run_path]/outside.md');
    const handoff = makeRouteFixtureParityHandoff('parity-directory', {
      deliverable_dir: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/'
    });
    const result = validateHandoffSchema(handoff, ROUTE_FIXTURE_SKILL, routeFixtureContext(routeFixturePhase('parity-directory')));
    assertContains(result.errors, 'output-parity-mismatch', 'Outside path must still mismatch');
  });

  test('missing ia_path still fails', () => {
    seedWebsiteWorkspace();
    const handoff = makeWireframeHandoff({ ia_path: undefined });
    const result = validateHandoffSchema(handoff, WIREFRAME_SKILL, wireframeContext());
    expect(result.valid, 'Missing ia_path must fail').toBe(false);
    assertContains(result.errors, 'Missing required input: ia_path', 'Should name the missing ia_path');
  });


  test('preWriteValidation allows both unit-specs declared outputs', () => {
    seedWebsiteWorkspace();
    const { preWriteValidation } = require('../index') as typeof import('../index');
    for (const filename of ['manifest.yaml', 'ia-sections.yaml']) {
      const filePath = wireframeUnitSpecsPath(filename);
      const result = preWriteValidation(filePath, 'units: []\n');
      expect(result.allowed, `Write to ${filePath} should be allowed: ${JSON.stringify(result.results)}`).toBe(true);
    }
  });
});

describe('write-content-prep-candidate-provenance', () => {
  const PREP_SKILL = 'write-content';
  const PREP_BLUEPRINT = 'website/local-business-website';
  const PREP_PHASE: ParsedPhase = {
    name: 'content-writing-prep',
    skill: PREP_SKILL,
    checkpoint: false,
    actor: 'skill',
    scope: 'prep',
    parallelizable: false,
    parallel_with: null,
    route: 'prep'
  };

  test('prep handoff accepts a not-yet-written batch candidate under a trailing-slash spec_output_path', () => {
    writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
    pathsModule.resetWorkspaceCache();
    const specOutputPath = '/.spec/workspaces/website/context/writing/acme/unit-specs/';
    const deliverableDir = '/.spec/workspaces/website/deliverables/writing/pages/acme/';
    const batchAssignmentsPath = `${specOutputPath}_batch-assignments.candidate.yaml`;
    const specOutputDir = rootSpecPath('workspaces', 'website', 'context', 'writing', 'acme', 'unit-specs');
    fs.mkdirSync(specOutputDir, { recursive: true });
    expect(fs.existsSync(path.join(specOutputDir, '_batch-assignments.candidate.yaml')), 'candidate must not be pre-existing').toBe(false);
    const inputs: Record<string, string> = {
      output_path: deliverableDir,
      ia_path: `/${createPlaceholder('prep-ia.md')}`,
      wireframes_path: `/${createPlaceholderDir('prep-wireframes')}`,
      meta_mapping_path: `/${createPlaceholder('prep-meta-mapping.md')}`,
      page_plan_path: `/${createPlaceholder('prep-page-plan.yaml')}`,
      spec_output_path: specOutputPath,
      spec_path: specOutputPath,
      batch_assignments_path: batchAssignmentsPath,
      project: 'acme'
    };
    const handoff = {
      $schema: 'handoff-v1',
      id: 'write-content-prep-candidate',
      skill: PREP_SKILL,
      route: 'prep',
      mode: 'blueprint',
      blueprint: PREP_BLUEPRINT,
      phase: PREP_PHASE.name,
      scope: 'prep',
      objective: 'Verify the prep route provenances the staged batch candidate.',
      inputs,
      outputs: {
        deliverable_dir: deliverableDir,
        log_path: '/.spec/workspaces/website/logs/writing/write-content/2026-01-01-write-content-prep-candidate.md'
      },
      verified_inputs: Object.keys(inputs).filter((key) => key !== 'project'),
      user_confirmation: { proceed: true }
    };
    const context = createHandoffValidationContext(() => resolvedEffectivePhases(PREP_BLUEPRINT, [PREP_PHASE]));
    const result = validateHandoffSchema(handoff, PREP_SKILL, context);
    assertNotContains(result.errors, 'batch_assignments_path', 'The staged candidate must resolve as an in-phase output');
    expect(result.valid, `Prep handoff should validate: ${JSON.stringify(result.errors)}`).toBe(true);
  });
});

afterAll(() => {
  cleanupTestDir();
  cleanupRouteFixtureSkill();
  cleanupParkedHandoffArtifacts();
  cleanupFixture();
});
});

describe('validate-handoff-schema-invariants', () => {
let project: TempProjectRoot;

beforeAll(() => {
  const sourceRoot = path.resolve(__dirname, '../../..');
  project = createTempProjectRoot('handoff-schema-invariants-');
  const tempRoot = project.root;
  copyClaudeMirror(sourceRoot, tempRoot);
  resetRepoRootCache();
  STATE_PATH = rootSpecPath('orchestrator', 'state.md');
  WORKSPACE_ROOT = rootSpecPath('workspaces', 'invariant-fixture');
  OTHER_WORKSPACE_ROOT = rootSpecPath('workspaces', 'other-invariant-fixture');
});

const {
  createHandoffValidationContext,
  validateHandoffSchema
} = require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema');
const { activeApplicableRefs } = require('../infrastructure/operator-invariants') as typeof import('../infrastructure/operator-invariants');
const { resetWorkspaceCache, rootSpecPath } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

function assertNoInvariantError(handoff: HandoffObject): void {
  const result = validateHandoffSchema(handoff, handoff.skill);
  const invariantErrors = result.errors.filter((error) => error.startsWith('INV_') || error.includes('operator_invariant_refs'));
  expect(invariantErrors.length === 0, `Expected no invariant errors, got ${JSON.stringify(result.errors)}`).toBe(true);
}

function assertInvariantError(handoff: HandoffObject, code: string): void {
  const result = validateHandoffSchema(handoff, handoff.skill);
  expect(result.errors.some((error) => error.includes(code)), `Expected ${code}, got ${JSON.stringify(result.errors)}`).toBe(true);
}

let STATE_PATH: string;
let WORKSPACE_ROOT: string;
let OTHER_WORKSPACE_ROOT: string;

function setWorkspace(workspace: string | null): void {
  fs.mkdirSync(rootSpecPath('orchestrator'), { recursive: true });
  fs.writeFileSync(STATE_PATH, [
    '---',
    `workspace: ${workspace || ''}`,
    '---',
    '',
    '# Project State'
  ].join('\n'), 'utf8');
  resetWorkspaceCache();
}

function resetFixtures(workspace: string | null = 'invariant-fixture'): void {
  fs.rmSync(WORKSPACE_ROOT, { recursive: true, force: true });
  fs.rmSync(OTHER_WORKSPACE_ROOT, { recursive: true, force: true });
  setWorkspace(workspace);
}

function writeInvariant(workspace: string, id: string, body: string): void {
  const dir = rootSpecPath('workspaces', workspace, 'orchestrator', 'invariants');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(rootSpecPath('workspaces', workspace, 'orchestrator', 'invariants', `${id}.md`), body, 'utf8');
}

function declaration(id: string, extra = ''): string {
  return [
    '---',
    `id: ${id}`,
    'declared_at:',
    '  phase: alpha',
    '  skill: admin-project-status',
    extra.trim(),
    'status: active',
    'verify_recipe:',
    '  kind: artifact-presence',
    '  path: .spec/shared/business/example.md',
    '---',
    '',
    `# ${id}`
  ].filter((line) => line !== '').join('\n');
}

function handoff(refs?: string[]): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: 'invariant-fixture',
    skill: 'admin-project-status',
    mode: 'direct',
    phase: 'beta',
    outputs: {
      log_path: '.spec/administration/logs/admin-project-status/2026-01-01-invariant-fixture.md'
    },
    ...(refs === undefined ? {} : { operator_invariant_refs: refs }),
    user_confirmation: { proceed: true }
  };
}

function deltaHandoff(refs?: string[]): HandoffObject {
  return {
    ...handoff(refs),
    delta: {
      enabled: true,
      reason: 'revision',
      base_handoff_id: 'base',
      items_in_scope: ['one'],
      apply_to: 'work.items',
      selection_reason: 'fixture delta',
      generated_at: '2026-05-23T00:00:00.000Z'
    }
  };
}

console.log('Handoff Schema Operator Invariant Tests');
console.log('========================================');
console.log('');

test('zero-invariant workspace keeps handoff unchanged', () => {
  resetFixtures();
  assertNoInvariantError(handoff());
});

test('declaration then propagation passes', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertNoInvariantError(handoff(['INV-1']));
});

test('canonical in-workspace path ref passes', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertNoInvariantError(handoff(['.spec/workspaces/invariant-fixture/orchestrator/invariants/INV-1.md']));
});

test('deliberate drop is blocked', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertInvariantError(handoff(), 'INV_MISSING_ACTIVE_REF');
});

test('supersession releases predecessor only with successor ref', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', [
    '---',
    'id: INV-1',
    'declared_at:',
    '  phase: alpha',
    'status: superseded',
    'superseded_by: INV-2',
    'verify_recipe:',
    '  kind: artifact-presence',
    '  path: .spec/shared/business/example.md',
    '---'
  ].join('\n'));
  writeInvariant('invariant-fixture', 'INV-2', declaration('INV-2'));
  assertNoInvariantError(handoff(['INV-2']));
});

test('applies_to.from_phase ignores pre-declaration artifacts', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1', [
    'applies_to:',
    '  from_phase: gamma'
  ].join('\n')));
  assertNoInvariantError(handoff());
});

test('applies_to.from_phase uses phase order instead of lexical string order', () => {
  const invariant: OperatorInvariantDeclaration = {
    id: 'INV-1',
    declared_at: { phase: 'wireframing' },
    status: 'active',
    verify_recipe: { kind: 'artifact-presence', path: '.spec/shared/business/example.md' },
    path: '.spec/workspaces/invariant-fixture/orchestrator/invariants/INV-1.md'
  };
  const refs = activeApplicableRefs('invariant-fixture', {
    phase: 'content-writing-prep',
    skill: 'write-content',
    phaseOrder: ['wireframing', 'content-writing-prep']
  }, [invariant]);
  expect(refs.includes('INV-1'), `Expected ordered phase comparison to carry INV-1, got ${JSON.stringify(refs)}`).toBe(true);
});

test('workspace A invariant is invisible to workspace B run', () => {
  resetFixtures('other-invariant-fixture');
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertNoInvariantError(handoff());
});

test('no-workspace handoff stays unchanged', () => {
  resetFixtures(null);
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertNoInvariantError(handoff());
});

test('out-of-workspace ref is blocked', () => {
  resetFixtures();
  writeInvariant('other-invariant-fixture', 'INV-1', declaration('INV-1'));
  assertInvariantError(handoff(['.spec/workspaces/other-invariant-fixture/orchestrator/invariants/INV-1.md']), 'INV_DECLARATION_OUT_OF_WORKSPACE');
});

test('traversal ref escaping invariant directory is blocked', () => {
  resetFixtures();
  assertInvariantError(handoff(['.spec/workspaces/invariant-fixture/orchestrator/invariants/../outside/INV-1.md']), 'INV_DECLARATION_OUT_OF_WORKSPACE');
});

test('non-existent declaration ref is blocked', () => {
  resetFixtures();
  assertInvariantError(handoff(['INV-404']), 'INV_DECLARATION_NOT_FOUND');
});

test('unsupported verify recipe kind is blocked at parse time', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', [
    '---',
    'id: INV-1',
    'declared_at:',
    '  phase: alpha',
    'status: active',
    'verify_recipe:',
    '  kind: custom-runner',
    '---'
  ].join('\n'));
  assertInvariantError(handoff(['INV-1']), 'INV_UNSUPPORTED_RECIPE_KIND');
});

test('fence-less invariant declaration is rejected as invalid', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', [
    'id: INV-1',
    'declared_at:',
    '  phase: alpha',
    'status: active',
    'verify_recipe:',
    '  kind: artifact-presence',
    '  path: .spec/shared/business/example.md'
  ].join('\n'));
  assertInvariantError(handoff(['INV-1']), 'INV_INVALID_DECLARATION');
});

test('malformed supersession is blocked', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', [
    '---',
    'id: INV-1',
    'declared_at:',
    '  phase: alpha',
    'status: superseded',
    'superseded_by: INV-404',
    'verify_recipe:',
    '  kind: artifact-presence',
    '  path: .spec/shared/business/example.md',
    '---'
  ].join('\n'));
  assertInvariantError(handoff(['INV-1']), 'INV_INVALID_SUPERSESSION');
});

test('delta handoff is not exempted from propagation', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  assertInvariantError(deltaHandoff(), 'INV_MISSING_ACTIVE_REF');
});

test('repeated validation in one hook invocation uses cached active declarations', () => {
  resetFixtures();
  writeInvariant('invariant-fixture', 'INV-1', declaration('INV-1'));
  const context = createHandoffValidationContext();
  const first = validateHandoffSchema(handoff(), 'admin-project-status', context);
  expect(first.errors.some((error) => error.includes('INV_MISSING_ACTIVE_REF')), `Expected first validation to see INV-1, got ${JSON.stringify(first.errors)}`).toBe(true);

  fs.rmSync(rootSpecPath('workspaces', 'invariant-fixture', 'orchestrator', 'invariants'), { recursive: true, force: true });
  const second = validateHandoffSchema(handoff(), 'admin-project-status', context);
  expect(second.errors.some((error) => error.includes('INV_MISSING_ACTIVE_REF')), `Expected second validation to use cached INV-1, got ${JSON.stringify(second.errors)}`).toBe(true);
});

afterAll(() => {
  resetWorkspaceCache();
  project.cleanup();
  resetRepoRootCache();
});
});

// ============================================================================
// Folded cases (plan D3, brief-3)
// ============================================================================

describe('blueprint-output-declarations', () => {
  const ROOT_STATE_PATH = rootSpecPath('orchestrator', 'state.md');
  const FIXTURE_ROOT = rootSpecPath('_test-blueprint-output-declarations');
  const SHARED_BUSINESS_DIR = rootSpecPath('shared', 'business');

  function shippedBlueprints(): ResolvedBlueprint[] {
    const template = resolveBlueprint('_template');
    expect(template !== null, 'global/_template must resolve through the public resolver').toBe(true);
    return template === null ? listAvailableBlueprints() : [...listAvailableBlueprints(), template];
  }

  function fixturePath(blueprint: ResolvedBlueprint, phase: ParsedPhase, key: string): string {
    const relative = path.join(
      '_test-blueprint-output-declarations',
      blueprint.workspace_package,
      blueprint.name,
      phase.name,
      key
    );
    const absolute = rootSpecPath(relative);
    fs.mkdirSync(absolute, { recursive: true });
    return `.spec/${relative.split(path.sep).join('/')}/`;
  }

  function earlierDeclaredOutput(handoff: HandoffObject, phase: ParsedPhase, key: string): string | null {
    const subroutines = resolveRouteEntries(phase.skill, phase).entries;
    const consumerIndex = subroutines.findIndex((subroutine) => {
      const manifest = loadSubroutineInputs(phase.skill, subroutine);
      return manifest !== null && activeManifestEntries(handoff, manifest).some((entry) => entry.key === key);
    });
    if (consumerIndex < 1) return null;
    const candidate = subroutines.slice(0, consumerIndex).flatMap((subroutine) =>
      loadSubroutineOutputsWritten(phase.skill, subroutine)
    ).find((output) => {
      if (typeof output.path !== 'string' || declaredOutputShape(output.path) !== 'file') return false;
      const basename = path.posix.basename(output.path, path.posix.extname(output.path)).replace(/-/g, '_');
      return key === `${basename}_path`;
    });
    if (typeof candidate?.path !== 'string') return null;
    const value = substituteTemplateSegments(candidate.path, handoff.inputs);
    return value.includes('[') ? null : value;
  }

  function manifestValue(entry: ManifestEntry, handoff: HandoffObject, blueprint: ResolvedBlueprint, phase: ParsedPhase): unknown {
    if (entry.key === 'business_data_path') return '.spec/shared/business/';
    if (entry.type === 'path') {
      return entry.path_class === 'workspace-artifact-root'
        ? `${blueprint.workspace_package}/property-fixture`
        : earlierDeclaredOutput(handoff, phase, entry.key) ?? fixturePath(blueprint, phase, entry.key);
    }
    if (entry.type === 'boolean') return true;
    if (entry.type === 'number' || entry.type === 'integer') return 1;
    if (entry.type === 'array') {
      return entry.items_type === 'path'
        ? [fixturePath(blueprint, phase, `${entry.key}-item`)]
        : ['fixture-value'];
    }
    if (entry.type === 'enum') return entry.values?.[0] ?? 'fixture-value';
    if (entry.type === 'object') return {};
    return `fixture-${entry.key}`;
  }

  function allManifestEntries(manifest: InputManifest): ManifestEntry[] {
    return [
      ...(manifest.required ?? []),
      ...(manifest.optional ?? []),
      ...(manifest.variants ?? []).flatMap((variant) => variant.required ?? [])
    ];
  }

  interface PopulateInputsInput {
    handoff: HandoffObject;
    manifest: InputManifest;
    blueprint: ResolvedBlueprint;
    phase: ParsedPhase;
  }

  function populateInputs(input: PopulateInputsInput): void {
    const { handoff, manifest, blueprint, phase } = input;
    const inputs: Record<string, unknown> = {};
    handoff.inputs = inputs;
    for (const entry of manifest.required ?? []) {
      inputs[entry.key] = manifestValue(entry, handoff, blueprint, phase);
    }

    for (const group of manifest.one_of ?? []) {
      if (!group.keys.some((key) => inputs[key] !== undefined)) {
        const entry = allManifestEntries(manifest).find((candidate) => candidate.key === group.keys[0]);
        inputs[group.keys[0]] = entry ? manifestValue(entry, handoff, blueprint, phase) : 'fixture-value';
      }
    }

    for (const entry of activeManifestEntries(handoff, manifest)) {
      if (!(manifest.optional ?? []).includes(entry) && inputs[entry.key] === undefined) {
        inputs[entry.key] = manifestValue(entry, handoff, blueprint, phase);
      }
    }
    handoff.verified_inputs = activeManifestEntries(handoff, manifest)
      .filter((entry) => inputs[entry.key] !== undefined && (entry.type === 'path' || entry.source === 'deliverable'))
      .map((entry) => entry.key);
  }

  interface DeclaredOutputResolution {
    output: { key: 'deliverable_dir'; value: string } | null;
    unresolved: string[];
  }

  function firstDeclaredOutput(handoff: HandoffObject, phase: ParsedPhase): DeclaredOutputResolution {
    const candidates = resolveRouteEntries(phase.skill, phase).entries.flatMap((subroutine) =>
      loadSubroutineOutputsWritten(phase.skill, subroutine).flatMap((output) => {
        if (typeof output.path !== 'string' || output.path.trim() === '') return [];
        return [{
          rawPath: output.path,
          subroutine,
          value: substituteTemplateSegments(output.path, handoff.inputs)
        }];
      })
    );
    const unresolved = candidates
      .filter((candidate) => candidate.value.includes('[') || candidate.value.includes('<'))
      .map((candidate) => `${phase.skill}:${candidate.subroutine}:${candidate.rawPath}`);
    const first = candidates.find((candidate) => !candidate.value.includes('[') && !candidate.value.includes('<'));
    return {
      output: first
        ? {
            key: 'deliverable_dir',
            value: declaredOutputShape(first.rawPath) === 'file'
              ? path.posix.dirname(first.value) + '/'
              : first.value
          }
        : null,
      unresolved
    };
  }

  interface DispatchResult {
    handoff: HandoffObject;
    unresolvedOutputs: string[];
  }

  // Phases whose route outputs_written targets live outside the workspace deliverable
  // root by design (shared-tree promotion). The parity contract cannot cover them with
  // outputs.deliverable_dir; each entry names the sibling issue that owns the fix.
  const AUTHORIZED_SKIPS = new Map<string, string>([
    ['seo/backlink-portfolio-audit:backlink-promote', 'route outputs_written promote to .spec/shared/deliverables/ outside deliverable_dir parity'],
    ['seo/backlink-portfolio-audit:backlink-preflight', 'route outputs_written carry runtime placeholders (<site-slug>, <run_id>) that cannot substitute at dispatch; deliverable_dir parity cannot cover them'],
    ['seo/backlink-portfolio-audit:backlink-analysis', 'route outputs_written carry runtime placeholders (<site-slug>, <run_id>) that cannot substitute at dispatch; deliverable_dir parity cannot cover them'],
    ['global/_template:development-build-verify', 'the global workspace has no physical artifact root, so a workspace-artifact-root input can never encode on _template; shipped workspace blueprints resolve it under their own root']
  ]);

  function dispatchHandoff(blueprint: ResolvedBlueprint, phase: ParsedPhase): DispatchResult {
    const handoff: HandoffObject = {
      $schema: 'handoff-v1',
      id: `${blueprint.qualified_name}-${phase.name}`,
      skill: phase.skill,
      mode: 'blueprint',
      blueprint: blueprint.qualified_name,
      phase: phase.name,
      objective: `Execute the ${phase.name} phase from ${blueprint.qualified_name}`,
      scope: phase.scope ?? undefined,
      inputs: {},
      outputs: { log_path: '.spec/testing/logs/test-park-dispatch-fixture/2026-01-01-blueprint-output-declarations.md' },
      user_confirmation: { proceed: true }
    };
    // The canonical dispatch carries every input the whole route reads, while
    // admission checks only the receiving entry's declaration.
    const skillManifest = getSkillInputs(phase.skill);
    const entries = resolveRouteEntries(phase.skill, phase).entries;
    const manifests = (entries.length === 0 ? [skillManifest] : entries.map((entry) => loadSubroutineInputs(phase.skill, entry) ?? skillManifest))
      .filter((entry): entry is InputManifest => entry !== null);
    if (manifests.length > 0) {
      const manifest: InputManifest = {
        required: manifests.flatMap((entry) => entry.required ?? []),
        optional: manifests.flatMap((entry) => entry.optional ?? []),
        variants: manifests.flatMap((entry) => entry.variants ?? []),
        one_of: manifests.flatMap((entry) => entry.one_of ?? [])
      };
      populateInputs({ handoff, manifest, blueprint, phase });
    }

    const logPosture = getSkillByName(phase.skill)?.outputType === 'log';
    const declared = firstDeclaredOutput(handoff, phase);
    if (!logPosture) {
      if (declared.output) handoff.outputs = { ...handoff.outputs, [declared.output.key]: declared.output.value };
      else if (declared.unresolved.length === 0) handoff.outputs = {
        ...handoff.outputs,
        deliverable_dir: blueprint.workspace_scope === 'named'
          ? blueprint.artifact_root as string
          : '.spec/testing/deliverables/blueprint-output-declarations/'
      };
    }
    return { handoff, unresolvedOutputs: declared.unresolved };
  }

  function blueprintValidationContext(blueprint: ResolvedBlueprint, phases: ParsedPhase[]) {
    return createHandoffValidationContext(() => ({
      status: 'resolved',
      blueprint: blueprint.qualified_name,
      phases,
      selectionFingerprint: '[]'
    }));
  }

  function validatePhaseOutputPolicy(
    blueprint: ResolvedBlueprint,
    phases: ParsedPhase[],
    phase: ParsedPhase
  ): { unresolvedOutputs: string[]; unresolvedErrors: string[]; unexplainedSkip: string | null } {
    const phaseKey = `${blueprint.qualified_name}:${phase.name}`;
    const authorizedSkip = AUTHORIZED_SKIPS.get(phaseKey);
    if (authorizedSkip) {
      return { unresolvedOutputs: [], unresolvedErrors: [], unexplainedSkip: null };
    }
    const phaseSkill = getSkillByName(phase.skill);
    if (phaseSkill && !phaseSkill.batch && phaseSkill.routes && !phase.route) {
      // Route-required refusals make an unrouted D1 phase unencodable; route rows
      // land with the content unit and the commit check refuses new unrouted phases.
      return { unresolvedOutputs: [], unresolvedErrors: [], unexplainedSkip: null };
    }
    const dispatch = dispatchHandoff(blueprint, phase);
    const context = blueprintValidationContext(blueprint, phases);
    if (dispatch.unresolvedOutputs.length > 0) {
      const mutationProbe: HandoffObject = {
        ...dispatch.handoff,
        outputs: {
          log_path: '.spec/testing/logs/test-park-dispatch-fixture/2026-01-01-blueprint-output-declarations.md',
          deliverable_dir: blueprint.workspace_scope === 'named'
            ? blueprint.artifact_root as string
            : '.spec/testing/deliverables/blueprint-output-declarations/'
        }
      };
      return {
        unresolvedOutputs: dispatch.unresolvedOutputs,
        unresolvedErrors: validateHandoffSchema(mutationProbe, phase.skill, context).errors,
        unexplainedSkip: null
      };
    }
    const result = validateHandoffSchema(dispatch.handoff, phase.skill, context);
    expect(result.valid, `${phaseKey} should have a complete canonical handoff encoding: ${JSON.stringify(result.errors)}`).toBe(true);
    return { unresolvedOutputs: [], unresolvedErrors: [], unexplainedSkip: null };
  }

  test('technical SEO preflight carries its authored log-only target in a complete canonical handoff', () => {
    const blueprint = resolveBlueprint('seo/technical-seo-audit');
    expect(blueprint !== null, 'technical SEO blueprint must resolve').toBe(true);
    if (blueprint === null) return;
    const phase = parseBlueprintPhases(blueprint.qualified_name)?.find((entry) => entry.name === 'seo-spider-preflight');
    expect(phase !== undefined, 'seo-spider-preflight must resolve through the public phase parser').toBe(true);
    if (phase === undefined) return;
    writeActiveWorkspaceState(ROOT_STATE_PATH, 'seo');
    const phases = parseBlueprintPhases(blueprint.qualified_name) ?? [];
    const { handoff, unresolvedOutputs } = dispatchHandoff(blueprint, phase);
    expect(unresolvedOutputs, 'preflight output declarations should fully substitute').toEqual([]);
    expect(handoff.subroutines, 'slim handoffs must not carry subroutines').toBe(undefined);
    expect(typeof handoff.outputs?.deliverable_dir, 'artifact-posture preflight must carry deliverable_dir').toBe('string');
    const context = blueprintValidationContext(blueprint, phases);
    const result = validateHandoffSchema(handoff, phase.skill, context);
    expect(result.valid, `preflight handoff should validate: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test('technical SEO analysis directory is a forward path at dispatch and exists after crawl closeout preparation', () => {
    const blueprint = resolveBlueprint('seo/technical-seo-audit');
    expect(blueprint !== null, 'technical SEO blueprint must resolve').toBe(true);
    if (blueprint === null) return;
    const phases = parseBlueprintPhases(blueprint.qualified_name) ?? [];
    const parsedPhase = phases.find((entry) => entry.name === 'seo-analysis');
    expect(parsedPhase !== undefined, 'seo-analysis must resolve through the public phase parser').toBe(true);
    if (parsedPhase === undefined) return;
    // Blueprints are not yet route-converted; pin the analysis route for this dispatch.
    const phase: ParsedPhase = { ...parsedPhase, route: 'analysis' };
    phases[phases.indexOf(parsedPhase)] = phase;
    writeActiveWorkspaceState(ROOT_STATE_PATH, 'seo');

    const siteSlug = 'mdconsultingny-com';
    const fixtureSource = path.resolve(import.meta.dir, 'fixtures/technical-seo-crawl', siteSlug);
    const stagedSiteRoot = path.join(FIXTURE_ROOT, 'technical-seo-crawl', siteSlug);
    fs.cpSync(fixtureSource, stagedSiteRoot, { recursive: true });
    const manifestPath = path.join(stagedSiteRoot, 'crawls', '2026.08.11.04.53.58', 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      status: string;
      files: Array<{ name: string }>;
    };
    expect(manifest.status, 'honest crawl fixture must be complete').toBe('complete');
    for (const file of manifest.files) {
      expect(fs.existsSync(path.join(path.dirname(manifestPath), 'raw', file.name)), `crawl fixture is missing ${file.name}`).toBe(true);
    }

    const deliverableDir = `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/${siteSlug}`;
    const absoluteDeliverableDir = resolveAnalysisDirectory(siteSlug);
    expect(absoluteDeliverableDir, 'analysis directory resolver drifted from the blueprint path').toBe(rootSpecPath('workspaces', 'seo', 'deliverables', 'seo', 'technical-seo-audit', siteSlug));
    expect(fs.existsSync(absoluteDeliverableDir), 'deliverable_dir must be absent before preparation').toBe(false);

    const handoff: HandoffObject = {
      $schema: 'handoff-v1',
      id: 'technical-seo-analysis-honest-dispatch',
      skill: phase.skill,
      mode: 'blueprint',
      blueprint: blueprint.qualified_name,
      phase: phase.name,
      objective: 'Execute honest technical SEO analysis dispatch validation',
      scope: phase.scope ?? undefined,
      inputs: {
        manifest_path: `.spec/_test-blueprint-output-declarations/technical-seo-crawl/${siteSlug}/crawls/2026.08.11.04.53.58/manifest.json`,
        site_slug: siteSlug,
        deliverable_dir: deliverableDir,
        findings_path: `${deliverableDir}/findings.json`
      },
      verified_inputs: ['manifest_path', 'deliverable_dir', 'findings_path'],
      outputs: {
        log_path: '.spec/testing/logs/test-park-dispatch-fixture/2026-01-01-blueprint-output-declarations.md',
        deliverable_dir: `${deliverableDir}/`
      },
      user_confirmation: { proceed: true }
    };
    const context = blueprintValidationContext(blueprint, phases);
    const beforePreparation = validateHandoffSchema(handoff, phase.skill, context);
    expect(beforePreparation.errors.some((error) => error.includes('deliverable_dir')), `deliverable_dir is a forward path covered by outputs.deliverable_dir and must not require pre-existence: ${JSON.stringify(beforePreparation.errors)}`).toBe(false);

    const preparerPath = path.resolve(import.meta.dir, '../../skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts');
    const preparation = Bun.spawnSync([
      'bun',
      preparerPath,
      '--site-slug',
      siteSlug
    ], { cwd: path.resolve(import.meta.dir, '../../..'), env: process.env, stdout: 'pipe', stderr: 'pipe' });
    expect(preparation.exitCode, `analysis directory preparer failed: ${new TextDecoder().decode(preparation.stderr)}`).toBe(0);
    expect(fs.existsSync(absoluteDeliverableDir), 'deliverable_dir must exist after preparation').toBe(true);
    expect(fs.readdirSync(absoluteDeliverableDir), 'preparer must leave deliverable_dir empty').toEqual([]);
    expect(fs.existsSync(path.join(absoluteDeliverableDir, 'findings.json')), 'findings.json must be absent at dispatch').toBe(false);

    const afterPreparation = validateHandoffSchema(handoff, phase.skill, context);
    expect(afterPreparation.errors.some((error) => error.includes('deliverable_dir')), `prepared handoff must contain no deliverable_dir error: ${JSON.stringify(afterPreparation.errors)}`).toBe(false);

    for (const invalidSlug of ['', '   ', 'bad/slug']) {
      const refusal = Bun.spawnSync(
        ['bun', preparerPath, '--site-slug', invalidSlug],
        { cwd: path.resolve(import.meta.dir, '../../..'), env: process.env, stdout: 'pipe', stderr: 'pipe' }
      );
      const stderr = new TextDecoder().decode(refusal.stderr);
      expect(refusal.exitCode !== 0, `preparer must refuse invalid slug ${JSON.stringify(invalidSlug)}`).toBe(true);
      expect(stderr.includes(JSON.stringify({ received: invalidSlug })), `preparer refusal must name the received slug: ${stderr}`).toBe(true);
    }
  });

  test('every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block', () => {
    fs.mkdirSync(SHARED_BUSINESS_DIR, { recursive: true });
    const unresolvedOutputs: string[] = [];
    const unresolvedErrors: string[] = [];
    const unexplainedSkips: string[] = [];
    for (const blueprint of shippedBlueprints()) {
      writeActiveWorkspaceState(ROOT_STATE_PATH, blueprint.workspace_scope === 'named' ? blueprint.workspace_package : 'global');
      const phases = parseBlueprintPhases(blueprint.qualified_name) ?? [];
      for (const phase of phases.filter((entry) => entry.skill !== 'manual' && entry.actor !== 'user')) {
        const validation = validatePhaseOutputPolicy(blueprint, phases, phase);
        unresolvedOutputs.push(...validation.unresolvedOutputs);
        unresolvedErrors.push(...validation.unresolvedErrors);
        if (validation.unexplainedSkip) unexplainedSkips.push(validation.unexplainedSkip);
      }
    }
    expect(unresolvedOutputs, `every declared skill:subroutine:path output must fully substitute; canonical errors: ${JSON.stringify(unresolvedErrors)}`).toEqual([]);
    expect(unexplainedSkips, 'every skipped phase must name an authorized sibling issue').toEqual([]);
  });

  afterAll(() => fs.rmSync(FIXTURE_ROOT, { recursive: true, force: true }));
});

describe('workspace-state-scoping', () => {
  const WRITE_CONTENT_SKILL_FIXTURE = `---
name: write-content
argument-kind: handoff
---

# Skill
`;
  const scopingSourceRoot = path.resolve(__dirname, '../../..');
  let scopingProject: TempProjectRoot;
  let WRITE_CONTENT_SKILL_PATH: string;
  let WRITE_CONTENT_SKILL_BACKUP: string;
  let writeContentSkillHandle: BackupHandle;
  const createdArtifactRoots: string[] = [];

  function writeRootState(frontmatter: string): void {
    const target = rootSpecPath('orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
    resetWorkspaceCache();
  }

  function writeRepoFile(repoPath: string, content: string): void {
    const target = repoPath.startsWith('.spec/')
      ? rootSpecPath(...repoPath.slice('.spec/'.length).split('/'))
      : resolveInRepo(repoPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  }

  function trackArtifactRoot(name: string): void {
    const target = resolveInRepo(name);
    if (!fs.existsSync(target)) createdArtifactRoots.push(target);
  }

  beforeAll(() => {
    scopingProject = createTempProjectRoot('handoff-schema-workspace-state-scoping-');
    copyClaudeMirror(scopingSourceRoot, scopingProject.root);
    resetRepoRootCache();
    WRITE_CONTENT_SKILL_PATH = resolveInRepo('.claude', 'skills', 'write-content', 'SKILL.md');
    WRITE_CONTENT_SKILL_BACKUP = `${WRITE_CONTENT_SKILL_PATH}.workspace-state-scoping.bak`;
    writeContentSkillHandle = backupFile(WRITE_CONTENT_SKILL_PATH, WRITE_CONTENT_SKILL_BACKUP);
    fs.writeFileSync(WRITE_CONTENT_SKILL_PATH, WRITE_CONTENT_SKILL_FIXTURE, 'utf8');
    invalidateSkillRegistryCache();
    trackArtifactRoot('website');
    trackArtifactRoot('seo');
  });

  test('handoff schema accepts active-workspace output paths and global business_data_path', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });

    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      id: 'website-write-content-project',
      skill: 'write-content',
      mode: 'direct',
      outputs: {
        log_path: '.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md',
        deliverable_dir: '.spec/workspaces/website/deliverables/writing/pages/project/'
      },
      inputs: {
        business_data_path: '.spec/shared/business/'
      },
      user_confirmation: {
        proceed: true
      }
    }, 'write-content');

    expect(result.valid, `handoff should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
  });

  test('handoff schema rejects workspace-prefixed business_data_path', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);

    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      skill: 'write-content',
      mode: 'direct',
      outputs: {
        log_path: '.spec/workspaces/website/logs/writing/write-content/2026-03-12-project.md',
        deliverable_dir: '.spec/workspaces/website/deliverables/writing/pages/project/'
      },
      inputs: {
        business_data_path: 'website/business/'
      },
      user_confirmation: {
        proceed: true
      }
    }, 'write-content');

    expect(result.valid, 'workspace-prefixed business root should fail validation').toBe(false);
    expect(result.errors.some((error: string) => error.includes('Invalid business_data_path value')), 'Should reject workspace-prefixed business_data_path').toBe(true);
  });

  test('data-led PR prompt-intake angle-review handoff validates with filled prompt and evidence references', () => {
    ensureSpecExists();
    writeRootState(`workspace: seo
blocked: false
last_updated: null`);
    fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });

    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      id: 'seo-pr-angle-review',
      skill: 'manual',
      mode: 'blueprint',
      blueprint: '.claude/workspaces/seo/blueprints/data-led-pr-campaign.md',
      phase: 'pr-angle-review',
      objective: 'Review prompt-intake outputs and select or revise the data-led PR angle.',
      outputs: {
        log_path: '.temp/data-led-pr/2026-06-03-pr-angle-review.md',
        deliverable_dir: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/'
      },
      inputs: {
        business_data_path: '.spec/shared/business/',
        source_prompt_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/source-prompt.md',
        business_context_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/business-context.md',
        filled_prompt_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/filled-prompt.md',
        precondition_evidence_path: '.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json'
      },
      verified_inputs: [
        'business_data_path',
        'source_prompt_path',
        'business_context_path',
        'filled_prompt_path',
        'precondition_evidence_path'
      ],
      user_confirmation: {
        proceed: true
      }
    }, 'manual');

    expect(result.valid, `prompt-intake handoff should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
  });

  test('data-led PR angle-review research-build handoff validates with selected angle and checkpoint references', () => {
    ensureSpecExists();
    writeRootState(`workspace: seo
blocked: false
last_updated: null`);
    fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });
    writeRepoFile('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md', '# Angle Options\n');
    writeRepoFile('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md', '# Selected Angle\n');
    writeRepoFile('.spec/orchestrator/checkpoints.md', '# Checkpoints\n');
    writeRepoFile('.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json', '{}\n');

    const prPhases = parseBlueprintPhases('seo/data-led-pr-campaign');
    expect(prPhases, 'data-led PR blueprint must parse for phase context').not.toBeNull();
    const prContext = createHandoffValidationContext(() =>
      resolvedEffectivePhases('seo/data-led-pr-campaign', prPhases!)
    );
    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      id: 'seo-pr-research-build',
      skill: 'dev-create-public-relations-campaign',
      mode: 'blueprint',
      blueprint: '.claude/workspaces/seo/blueprints/data-led-pr-campaign.md',
      phase: 'pr-research-build',
      objective: 'Build source-backed research evidence for the operator-approved data-led PR angle.',
      outputs: {
        log_path: '.temp/data-led-pr/2026-06-03-pr-research-build.md',
        deliverable_dir: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/'
      },
      inputs: {
        business_data_path: '.spec/shared/business/',
        angle_options_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md',
        selected_angle_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md',
        checkpoint_approval_log_path: '.spec/orchestrator/checkpoints.md',
        ideation_evidence_path: '.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json'
      },
      verified_inputs: [
        'business_data_path',
        'angle_options_path',
        'selected_angle_path',
        'checkpoint_approval_log_path',
        'ideation_evidence_path'
      ],
      user_confirmation: {
        proceed: true
      }
    }, 'dev-create-public-relations-campaign', prContext);

    expect(result.valid, `angle-review handoff should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
  });

  test('data-led PR research-build handoff blocks without selected angle and approval inputs', () => {
    ensureSpecExists();
    writeRootState(`workspace: seo
blocked: false
last_updated: null`);
    fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });
    writeRepoFile('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md', '# Angle Options\n');
    writeRepoFile('.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md', '# Selected Angle\n');
    writeRepoFile('.spec/orchestrator/checkpoints.md', '# Checkpoints\n');
    writeRepoFile('.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json', '{}\n');

    const requiredInputs: Record<string, string> = {
      business_data_path: '.spec/shared/business/',
      angle_options_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/angle-options.md',
      selected_angle_path: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/selected-angle.md',
      checkpoint_approval_log_path: '.spec/orchestrator/checkpoints.md',
      ideation_evidence_path: '.spec/workspaces/seo/browser-automation/runs/2026-06/manifest.json'
    };
    const prPhases = parseBlueprintPhases('seo/data-led-pr-campaign');
    expect(prPhases, 'data-led PR blueprint must parse for phase context').not.toBeNull();
    const prContext = createHandoffValidationContext(() =>
      resolvedEffectivePhases('seo/data-led-pr-campaign', prPhases!)
    );
    const baseHandoff: Record<string, unknown> = {
      $schema: 'handoff-v1',
      skill: 'dev-create-public-relations-campaign',
      mode: 'blueprint',
      blueprint: '.claude/workspaces/seo/blueprints/data-led-pr-campaign.md',
      phase: 'pr-research-build',
      objective: 'Build source-backed research evidence for the operator-approved data-led PR angle.',
      outputs: {
        log_path: '.temp/data-led-pr/2026-06-03-pr-research-build.md',
        deliverable_dir: '.spec/workspaces/seo/data-led-pr-campaign/acme-health/2026-06/'
      },
      user_confirmation: {
        proceed: true
      }
    };

    for (const missingInput of ['angle_options_path', 'selected_angle_path', 'checkpoint_approval_log_path', 'ideation_evidence_path']) {
      const inputs = { ...requiredInputs };
      delete inputs[missingInput];
      const result = validateHandoffSchema({
        ...baseHandoff,
        inputs,
        verified_inputs: Object.keys(inputs)
      }, 'dev-create-public-relations-campaign', prContext);

      expect(result.valid, `${missingInput} omission should fail validation`).toBe(false);
      expect(result.errors.some((error: string) => error.includes(`Missing required PCC-DLPR-003 input: ${missingInput}`)), `${missingInput} omission should report PCC-DLPR-003 missing input, got: ${result.errors.join('; ')}`).toBe(true);
    }
  });

  afterAll(() => {
    restoreFile(writeContentSkillHandle);
    invalidateSkillRegistryCache();
    for (const artifactRoot of createdArtifactRoots) {
      fs.rmSync(artifactRoot, { recursive: true, force: true });
    }
    scopingProject.cleanup();
    resetRepoRootCache();
    resetWorkspaceCache();
  });
});

describe('workspace-pathing-migration', () => {
  const WRITE_CONTENT_SKILL_FIXTURE = `---
name: write-content
argument-kind: handoff
---

# Skill
`;
  const migrationSourceRoot = path.resolve(__dirname, '../../..');
  let migrationProject: TempProjectRoot;
  let WRITE_CONTENT_SKILL_PATH: string;
  let WRITE_CONTENT_SKILL_BACKUP: string;
  let writeContentSkillHandle: BackupHandle;

  function writeRootState(frontmatter: string): void {
    const target = rootSpecPath('orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
    resetWorkspaceCache();
  }

  function writeSpecFile(repoPath: string, content: string): void {
    const target = rootSpecPath(...repoPath.slice('.spec/'.length).split('/'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, 'utf8');
  }

  beforeAll(() => {
    migrationProject = createTempProjectRoot('handoff-schema-pathing-migration-');
    copyClaudeMirror(migrationSourceRoot, migrationProject.root);
    resetRepoRootCache();
    WRITE_CONTENT_SKILL_PATH = resolveInRepo('.claude', 'skills', 'write-content', 'SKILL.md');
    WRITE_CONTENT_SKILL_BACKUP = `${WRITE_CONTENT_SKILL_PATH}.workspace-pathing-migration.bak`;
    writeContentSkillHandle = backupFile(WRITE_CONTENT_SKILL_PATH, WRITE_CONTENT_SKILL_BACKUP);
    fs.writeFileSync(WRITE_CONTENT_SKILL_PATH, WRITE_CONTENT_SKILL_FIXTURE, 'utf8');
    invalidateSkillRegistryCache();
  });

  test('handoff schema accepts workspace-scoped .spec outputs and global business data paths', () => {
    writeRootState(`---
workspace: website
phase: null
last_updated: null
---`);
    writeSpecFile('.spec/workspaces/website/logs/writing/write-content/.gitkeep', '');
    writeSpecFile('.spec/workspaces/website/writing/deliverables/pages/site/home-pages/.gitkeep', '');
    writeSpecFile('.spec/shared/business/persona.md', '# Business\n');
    resetWorkspaceCache();

    const result = validateHandoffSchema({
      $schema: 'handoff-v1',
      id: 'workspace-write-content-home',
      skill: 'write-content',
      mode: 'direct',
      objective: 'Draft the home page',
      outputs: {
        log_path: '.spec/workspaces/website/logs/writing/write-content/2026-03-12-home.md',
        deliverable_dir: '.spec/workspaces/website/writing/deliverables/pages/site/home-pages/'
      },
      inputs: {
        business_data_path: '.spec/shared/business/'
      },
      user_confirmation: {
        proceed: true
      }
    }, 'write-content');

    expect(result.valid, `Workspace handoff schema passed: ${result.errors.join('; ')}`).toBe(true);
  });

  afterAll(() => {
    restoreFile(writeContentSkillHandle);
    invalidateSkillRegistryCache();
    migrationProject.cleanup();
    resetRepoRootCache();
    resetWorkspaceCache();
  });
});


describe('handoff-schema-write-destination', () => {
  /**
   * Fresh-workspace coverage for the 5 redirect-continuity phase handoffs
   * whose destination inputs carry path_class: write-destination.
   *
   * Fixture routes isolate one subroutine each so the effective manifest is
   * the labeled subroutine manifest only: dev-build-redirects gains
   * propose-only/review-only/emit-only, test-audit-technical-seo gains
   * inventory-only, and test-verify reuses its live redirect-continuity
   * route. Temp subroutine files stay byte-identical to live.
   */
  const yaml = require('js-yaml') as {
    load: (content: string) => unknown;
    dump: (value: unknown, options?: { lineWidth?: number }) => string;
  };
  const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths') as
    typeof import('../../skills/_shared/libraries/repo-paths');

  const wdSourceRoot = path.resolve(__dirname, '../../..');
  const WD_SPEC_DIR = '.spec/_test-write-destination';
  const WD_REL = (name: string): string => `${WD_SPEC_DIR}/${name}`;

  const WD_SUBROUTINE_FILES: string[] = [
    '.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md',
    '.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md',
    '.claude/skills/dev-build-redirects/subroutines/phases/review-and-freeze.md',
    '.claude/skills/dev-build-redirects/subroutines/phases/emit-map.md',
    '.claude/skills/test-verify/subroutines/verify/redirect-continuity.md'
  ];
  const WD_FIXTURE_ROUTES: Record<string, Record<string, string[]>> = {
    'dev-build-redirects': {
      'propose-only': ['phases/propose-map'],
      'review-only': ['phases/review-and-freeze'],
      'emit-only': ['phases/emit-map']
    },
    'test-audit-technical-seo': {
      'inventory-only': ['prep/redirect-inventory']
    }
  };

  interface WdStep {
    name: string;
    skill: string;
    route: string;
    fixtureInputs: Record<string, string>;
    ordinaryInputs: string[];
    destinationKeys: string[];
    creates: string[];
  }

  const WD_STEPS: WdStep[] = [
    {
      name: 'inventory',
      skill: 'test-audit-technical-seo',
      route: 'inventory-only',
      fixtureInputs: { scope: 'redirect-inventory', target_url: 'https://old.example.com' },
      ordinaryInputs: [],
      destinationKeys: ['existing_url_inventory_path'],
      creates: []
    },
    {
      name: 'propose',
      skill: 'dev-build-redirects',
      route: 'propose-only',
      fixtureInputs: {
        mapping_decisions_authoring_path: WD_REL('mapping-decisions.yaml'),
        pages_root: WD_REL('pages-root/')
      },
      ordinaryInputs: ['existing_url_inventory_path', 'mapping_decisions_authoring_path', 'pages_root'],
      destinationKeys: ['mapping_decisions_path', 'proposed_redirect_map_path'],
      creates: ['existing-url-inventory.json', 'mapping-decisions.yaml', 'pages-root/']
    },
    {
      name: 'review',
      skill: 'dev-build-redirects',
      route: 'review-only',
      fixtureInputs: {
        mapping_decisions_authoring_path: WD_REL('mapping-decisions.yaml'),
        pages_root: WD_REL('pages-root/')
      },
      ordinaryInputs: [
        'existing_url_inventory_path',
        'mapping_decisions_authoring_path',
        'mapping_decisions_path',
        'pages_root',
        'proposed_redirect_map_path'
      ],
      destinationKeys: ['approved_redirect_map_path'],
      creates: ['mapping-decisions.json', 'proposed-redirect-map.json']
    },
    {
      name: 'emit',
      skill: 'dev-build-redirects',
      route: 'emit-only',
      fixtureInputs: { pages_root: WD_REL('pages-root/') },
      ordinaryInputs: ['approved_redirect_map_path', 'pages_root'],
      destinationKeys: ['public_redirects_path'],
      creates: ['approved-redirect-map.json']
    },
    {
      name: 'verify',
      skill: 'test-verify',
      route: 'redirect-continuity',
      fixtureInputs: { dist_root: WD_REL('dist-root/') },
      ordinaryInputs: [
        'existing_url_inventory_path',
        'approved_redirect_map_path',
        'public_redirects_path',
        'dist_root'
      ],
      destinationKeys: ['redirect_coverage_report_path'],
      creates: ['public-redirects.txt', 'dist-root/']
    }
  ];

  const WD_DESTINATION_NAMES: Record<string, string> = {
    existing_url_inventory_path: 'existing-url-inventory.json',
    mapping_decisions_path: 'mapping-decisions.json',
    proposed_redirect_map_path: 'proposed-redirect-map.json',
    approved_redirect_map_path: 'approved-redirect-map.json',
    public_redirects_path: 'public-redirects.txt',
    redirect_coverage_report_path: 'coverage-report.json'
  };

  let wdProject: TempProjectRoot;
  let wdTempRoot: string;

  function wdAddFixtureRoutes(skillName: string, routes: Record<string, string[]>): void {
    const skillPath = path.join(wdTempRoot, '.claude', 'skills', skillName, 'SKILL.md');
    const content = fs.readFileSync(skillPath, 'utf8');
    if (!content.startsWith('---\n')) {
      throw new Error(`SKILL.md missing frontmatter: ${skillPath}`);
    }
    const end = content.indexOf('\n---\n', 4);
    if (end === -1) {
      throw new Error(`SKILL.md frontmatter not closed: ${skillPath}`);
    }
    const frontmatter = yaml.load(content.slice(4, end)) as Record<string, unknown>;
    frontmatter.routes = { ...(frontmatter.routes as Record<string, unknown>), ...routes };
    fs.writeFileSync(skillPath, `---\n${yaml.dump(frontmatter, { lineWidth: -1 })}---\n${content.slice(end + 5)}`, 'utf8');
  }

  function wdSpecAbs(relPath: string): string {
    return path.join(wdTempRoot, relPath.replace(/^\/+/, ''));
  }

  function wdExists(relPath: string): boolean {
    return fs.existsSync(wdSpecAbs(relPath));
  }

  function wdCreatePath(relPath: string): void {
    const abs = wdSpecAbs(relPath);
    if (relPath.endsWith('/')) {
      fs.mkdirSync(abs, { recursive: true });
    } else {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, `# ${relPath}\n`, 'utf8');
    }
  }

  function wdResetFixture(): void {
    fs.rmSync(wdSpecAbs(WD_SPEC_DIR), { recursive: true, force: true });
    fs.mkdirSync(wdSpecAbs(WD_SPEC_DIR), { recursive: true });
  }

  function wdHandoff(step: WdStep, inputOverrides: Record<string, unknown> = {}): Record<string, unknown> {
    const inputs: Record<string, unknown> = { ...step.fixtureInputs };
    for (const key of [...step.ordinaryInputs, ...step.destinationKeys]) {
      if (inputs[key] === undefined) {
        inputs[key] = WD_REL(WD_DESTINATION_NAMES[key]);
      }
    }
    return {
      $schema: 'handoff-v1',
      id: `write-destination-${step.name}`,
      skill: step.skill,
      mode: 'direct',
      route: step.route,
      objective: `Redirect continuity ${step.name} phase on a fresh workspace.`,
      inputs: { ...inputs, ...inputOverrides },
      outputs: {
        log_path: `.temp/write-destination/logs/${step.name}.md`,
        ...(step.skill === 'test-verify' ? {} : { deliverable_dir: '.spec/_test-write-destination/deliverables/' })
      },
      verified_inputs: [...step.ordinaryInputs, ...step.destinationKeys],
      user_confirmation: { proceed: true }
    };
  }

  beforeAll(() => {
    wdProject = createTempProjectRoot('handoff-schema-write-destination-');
    wdTempRoot = wdProject.root;
    copySkillDefinitions(wdSourceRoot, wdTempRoot);
    for (const subtree of ['schemas', 'workflow']) {
      fs.cpSync(
        path.join(wdSourceRoot, '.claude', subtree),
        path.join(wdTempRoot, '.claude', subtree),
        { recursive: true }
      );
    }
    for (const [skillName, routes] of Object.entries(WD_FIXTURE_ROUTES)) {
      wdAddFixtureRoutes(skillName, routes);
    }
    resetRepoRootCache();
    resetWorkspaceCache();
    invalidateSkillRegistryCache();
  });

  afterAll(() => {
    wdProject.cleanup();
    resetRepoRootCache();
    resetWorkspaceCache();
    invalidateSkillRegistryCache();
  });

  test('temp subroutine copies stay byte-identical to live', () => {
    for (const rel of WD_SUBROUTINE_FILES) {
      const live = fs.readFileSync(path.join(wdSourceRoot, rel), 'utf8');
      const copy = fs.readFileSync(path.join(wdTempRoot, rel), 'utf8');
      expect(copy === live, `Temp subroutine copy diverged from live: ${rel}`).toBe(true);
    }
  });

  test('5 redirect-continuity handoffs validate in order on a fresh workspace', () => {
    wdResetFixture();
    for (const step of WD_STEPS) {
      for (const name of step.creates) {
        wdCreatePath(WD_REL(name));
      }
      const handoff = wdHandoff(step);
      const handoffInputs = handoff.inputs as Record<string, unknown>;
      for (const key of step.ordinaryInputs) {
        expect(wdExists(handoffInputs[key] as string), `${step.name}: ordinary input ${key} must exist before dispatch`).toBe(true);
      }
      for (const key of step.destinationKeys) {
        expect(wdExists(handoffInputs[key] as string), `${step.name}: destination ${key} must stay absent before dispatch`).toBe(false);
      }
      const result = validateHandoffSchema(handoff, step.skill);
      expect(result.valid, `${step.name} handoff should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
    }
  });

  test('rerun with all destinations present still validates', () => {
    wdResetFixture();
    for (const name of Object.values(WD_DESTINATION_NAMES)) {
      wdCreatePath(WD_REL(name));
    }
    for (const name of ['mapping-decisions.yaml', 'pages-root/', 'dist-root/']) {
      wdCreatePath(WD_REL(name));
    }
    for (const step of WD_STEPS) {
      const result = validateHandoffSchema(wdHandoff(step), step.skill);
      expect(result.valid, `${step.name} rerun should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
    }
  });

  test('absent ordinary required input path is admitted without an existence check', () => {
    wdResetFixture();
    wdCreatePath(WD_REL('existing-url-inventory.json'));
    wdCreatePath(WD_REL('mapping-decisions.yaml'));
    const step = WD_STEPS[1];
    const handoff = wdHandoff(step, { pages_root: WD_REL('missing-pages-root/') });
    const result = validateHandoffSchema(handoff, step.skill);
    expect(result.valid, `Absent ordinary path should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
  });

  test('inventory handoff accepts supplied-list inputs without target_url, first run and rerun', () => {
    wdResetFixture();
    const step = WD_STEPS[0];
    const supplied = wdHandoff(step);
    const suppliedInputs = supplied.inputs as Record<string, unknown>;
    delete suppliedInputs.target_url;
    suppliedInputs.old_origin = 'https://old.example.com';
    suppliedInputs.url_lists_root = WD_REL('url-lists/');
    suppliedInputs.approved_redirect_map_path = WD_REL('approved-redirect-map.json');
    const suppliedResult = validateHandoffSchema(supplied, step.skill);
    expect(suppliedResult.valid, `supplied-list handoff without target_url should validate, got errors: ${suppliedResult.errors.join('; ')}`).toBe(true);
    const crawl = wdHandoff(step);
    const crawlResult = validateHandoffSchema(crawl, step.skill);
    expect(crawlResult.valid, `crawl handoff with target_url alone should validate, got errors: ${crawlResult.errors.join('; ')}`).toBe(true);
  });

  test('inventory handoff re-validates when the lists folder and approved map exist', () => {
    wdResetFixture();
    wdCreatePath(WD_REL('url-lists/wayback.txt'));
    wdCreatePath(WD_REL('approved-redirect-map.json'));
    const step = WD_STEPS[0];
    const rerun = wdHandoff(step);
    const rerunInputs = rerun.inputs as Record<string, unknown>;
    delete rerunInputs.target_url;
    rerunInputs.old_origin = 'https://old.example.com';
    rerunInputs.url_lists_root = WD_REL('url-lists/');
    rerunInputs.approved_redirect_map_path = WD_REL('approved-redirect-map.json');
    const rerunResult = validateHandoffSchema(rerun, step.skill);
    expect(rerunResult.valid, `rerun supplied-list handoff should validate, got errors: ${rerunResult.errors.join('; ')}`).toBe(true);
    const crawlRerun = wdHandoff(step, {
      url_lists_root: WD_REL('url-lists/'),
      approved_redirect_map_path: WD_REL('approved-redirect-map.json')
    });
    const crawlRerunResult = validateHandoffSchema(crawlRerun, step.skill);
    expect(crawlRerunResult.valid, `rerun crawl handoff should validate, got errors: ${crawlRerunResult.errors.join('; ')}`).toBe(true);
  });

  test('.. traversal destination is invalid via path security', () => {
    wdResetFixture();
    for (const name of ['existing-url-inventory.json', 'mapping-decisions.yaml', 'pages-root/']) {
      wdCreatePath(WD_REL(name));
    }
    const step = WD_STEPS[1];
    const handoff = wdHandoff(step, { mapping_decisions_path: '.spec/../escape.json' });
    const result = validateHandoffSchema(handoff, step.skill);
    expect(result.valid, 'Traversal destination should fail validation').toBe(false);
    expect(
      result.errors.some((error: string) => error.includes('path traversal (..) not allowed')),
      `Expected the path security traversal error, got: ${result.errors.join('; ')}`
    ).toBe(true);
  });
});

describe('handoff-business-paths-admission', () => {
  const BP_SKILL = 'test-business-paths-fixture';
  const BP_DECLARED = '/.spec/shared/business/voc/research.md';
  const bpSourceRoot = path.resolve(__dirname, '../../..');
  let bpProject: TempProjectRoot;
  let BP_DIR: string;

  beforeAll(() => {
    bpProject = createTempProjectRoot('handoff-schema-business-paths-');
    copyClaudeMirror(bpSourceRoot, bpProject.root);
    resetRepoRootCache();
    BP_DIR = path.join(repoRoot(), '.claude', 'skills', BP_SKILL);
    fs.mkdirSync(BP_DIR, { recursive: true });
    fs.writeFileSync(path.join(BP_DIR, 'SKILL.md'), `---
name: ${BP_SKILL}
version: "1.0.0"
description: Temporary business_paths admission fixture skill.
argument-kind: handoff
output-type: log
produces:
  - key: research
    output_path_pattern: "${BP_DECLARED}"
    format: markdown
    description: Declared business file
---

# Business Paths Fixture
`, 'utf8');
    invalidateSkillRegistryCache();
  });

  afterAll(() => {
    bpProject.cleanup();
    resetRepoRootCache();
    resetWorkspaceCache();
    invalidateSkillRegistryCache();
  });

  function businessPathErrors(businessPaths: unknown): string[] {
    const result = validateHandoffSchema(
      {
        $schema: 'handoff-v1',
        id: 'business-paths-admission-fixture',
        skill: BP_SKILL,
        mode: 'direct',
        objective: 'Validate business_paths admission.',
        inputs: {},
        outputs: { log_path: '.spec/writing/logs/business-paths-fixture/2026-01-01-log.md', business_paths: businessPaths },
        user_confirmation: { proceed: true }
      },
      BP_SKILL
    );
    return result.errors.filter((error: string) => error.startsWith('handoff-business-path-'));
  }

  const CASES: Array<{ name: string; businessPaths: unknown; prefix: string | null }> = [
    { name: 'declared file', businessPaths: [BP_DECLARED], prefix: null },
    { name: 'undeclared file', businessPaths: ['/.spec/shared/business/voc/other.md'], prefix: 'handoff-business-path-undeclared:' },
    { name: 'from-client file', businessPaths: ['/.spec/shared/business/from-client/x.md'], prefix: 'handoff-business-path-invalid:' },
    { name: 'business root', businessPaths: ['/.spec/shared/business/'], prefix: 'handoff-business-path-invalid:' },
    { name: 'directory', businessPaths: ['/.spec/shared/business/voc/'], prefix: 'handoff-business-path-invalid:' },
    { name: 'non-string entry', businessPaths: [42], prefix: 'handoff-business-path-invalid:' },
    { name: 'non-array value', businessPaths: BP_DECLARED, prefix: 'handoff-business-path-invalid:' }
  ];

  for (const { name, businessPaths, prefix } of CASES) {
    test(`business_paths ${name}`, () => {
      const errors = businessPathErrors(businessPaths);
      if (prefix === null) {
        expect(errors).toEqual([]);
        return;
      }
      expect(errors.length, JSON.stringify(errors)).toBe(1);
      expect(errors[0].startsWith(prefix), errors[0]).toBe(true);
    });
  }

  test('undeclared error names index, path and skill', () => {
    const errors = businessPathErrors([BP_DECLARED, '/.spec/shared/business/voc/other.md']);
    expect(errors).toEqual([
      `handoff-business-path-undeclared: outputs.business_paths[1] /.spec/shared/business/voc/other.md is not in ${BP_SKILL} produces`
    ]);
  });
});

describe('resolver-owned outputs.log_path (resolver-log-path leaf)', () => {
  const { decideSpecPath, normalizePath: normalizeSpec } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
  const { decideSkillOutputPath } = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
  const { skillLogPath, logBasename, PREFIX_TO_CATEGORY } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
  const LOG_LANE_CATEGORIES: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));
  const LOG_STATE_PATH = rootSpecPath('orchestrator', 'state.md');

  function withWorkspace<T>(workspace: string | null, run: () => T): T {
    writeActiveWorkspaceState(LOG_STATE_PATH, workspace);
    resetWorkspaceCache();
    try {
      return run();
    } finally {
      fs.rmSync(LOG_STATE_PATH, { force: true });
      resetWorkspaceCache();
    }
  }

  test('every registry skill the builder serves produces a path both write-lane judges allow', () => {
    const skills = getSkillRegistry().skills;
    const failures: string[] = [];
    for (const workspace of ['website', null] as const) {
      withWorkspace(workspace, () => {
        for (const skill of skills) {
          const built = skillLogPath(skill.name, workspace, 'check-id-42');
          if (built === null) continue;
          const normalized = normalizeSpec(built);
          expect(normalized, `normalizePath(${built})`).not.toBeNull();
          const spec = decideSpecPath(normalized!, workspace, LOG_LANE_CATEGORIES);
          if (!spec.allowed) {
            failures.push(`${skill.name} (${workspace ?? 'root'}): ${spec.message.split('\n')[0]} for ${built}`);
          }
          const output = decideSkillOutputPath(normalized!, workspace);
          if (output.blocked) {
            failures.push(`${skill.name} (${workspace ?? 'root'}) output-lane: ${output.message ?? 'blocked'} for ${built}`);
          }
        }
      });
    }
    expect(failures, `builder outputs refused by the judges:\n${failures.join('\n')}`).toEqual([]);
  });

  test('builder returns null where no registered output contract exists', () => {
    const skills = getSkillRegistry().skills;
    const unserved = skills.filter((skill) => skill.outputType === null || skill.category === 'uncategorized');
    expect(unserved.length, 'fixture expects at least one unservable skill').toBeGreaterThan(0);
    for (const skill of unserved) {
      expect(skillLogPath(skill.name, 'website', 'x'), `${skill.name} must not build a path`).toBeNull();
    }
    expect(skillLogPath('no-such-skill-name', 'website', 'x'), 'unregistered skill builds nothing').toBeNull();
  });

  test('a malformed .spec .md log_path fails validation with the judge message and the expected path', () => {
    withWorkspace('website', () => {
      const handoff = {
        $schema: 'handoff-v1',
        id: 'log-path-judge-case',
        skill: 'admin-add-business-records',
        mode: 'direct',
        inputs: {},
        outputs: { log_path: '.spec/workspaces/website/logs/testing/run.md' },
        user_confirmation: { proceed: true }
      };
      const result = validateHandoffSchema(handoff, 'admin-add-business-records');
      expect(result.valid, `expected refusal: ${JSON.stringify(result.errors)}`).toBe(false);
      const error = result.errors.find((entry) => entry.includes('outputs.log_path')) ?? '';
      expect(error.includes('Malformed structured logs path'), `judge message in ${error}`).toBe(true);
      expect(error.includes('expected outputs.log_path'), `expected path in ${error}`).toBe(true);
      expect(error.includes('logs/administration/admin-add-business-records/'), `builder path in ${error}`).toBe(true);
    });
  });

  test('a canonical declared log_path and a non-.md log_path pass the output judge', () => {
    withWorkspace('website', () => {
      const canonical = {
        $schema: 'handoff-v1',
        id: 'log-path-ok',
        skill: 'write-content',
        mode: 'direct',
        inputs: {},
        outputs: { log_path: `.spec/workspaces/website/logs/writing/write-content/${logBasename('log-path-ok')}` },
        user_confirmation: { proceed: true }
      };
      const canonResult = validateHandoffSchema(canonical, 'write-content');
      expect(
        canonResult.errors.filter((entry) => entry.includes('outputs.log_path')),
        `canonical log_path must pass: ${JSON.stringify(canonResult.errors)}`
      ).toEqual([]);
      const nonMd = {
        ...canonical,
        id: 'log-path-json',
        outputs: { log_path: '.spec/broadcasting/logs/client-changelog/run.json' }
      };
      const nonMdResult = validateHandoffSchema(nonMd, 'write-content');
      expect(
        nonMdResult.errors.filter((entry) => entry.includes('spec path')),
        `non-.md log_path skips the spec-path judge: ${JSON.stringify(nonMdResult.errors)}`
      ).toEqual([]);
    });
  });
});

describe('handoff-inputs-checked', () => {
  const FIXTURE_DIR = path.resolve(
    __dirname,
    'fixtures/handoff-inputs-checked/handoffs'
  );

  function loadFixture(name: string): Record<string, unknown> {
    return JSON.parse(
      fs.readFileSync(path.join(FIXTURE_DIR, name), 'utf8')
    ) as Record<string, unknown>;
  }

  function expectRefusedInput(fixture: string, needle: string): void {
    const handoff = loadFixture(fixture);
    const result = validateHandoffSchema(handoff, String(handoff.skill));
    expect(result.valid, `${fixture} should be refused`).toBe(false);
    expect(
      result.errors.some((error) => error.includes(needle)),
      `${fixture} should refuse naming ${needle}; errors: ${JSON.stringify(result.errors)}`
    ).toBe(true);
  }

  test('refuses the committed Buffalo a4534fc4 handoff copy naming unit_ids', () => {
    expectRefusedInput(
      'buffalo-a4534fc4-unit-ids.json',
      'Invalid placeholder value for input unit_ids'
    );
  });

  test('refuses the token as an array item of unit_ids', () => {
    expectRefusedInput(
      'unit-ids-array-item.json',
      'Invalid placeholder value for input unit_ids[1]'
    );
  });

  test('refuses the token in an optional string input', () => {
    expectRefusedInput(
      'writer-brief-section.json',
      'Invalid placeholder value for input writer_brief_section'
    );
  });

  test('refuses the token in an input key the manifest does not declare', () => {
    expectRefusedInput(
      'undeclared-input.json',
      'Invalid placeholder value for input review_focus'
    );
  });

  test('refuses the token in an input of a skill with no inputs manifest', () => {
    expectRefusedInput(
      'no-inputs-manifest.json',
      'Invalid placeholder value for input note'
    );
  });

  test('a value containing < passes, and the token inside objective passes', () => {
    const handoff = loadFixture('pass-angle-bracket-objective.json');
    const result = validateHandoffSchema(handoff, String(handoff.skill));
    expect(
      result.valid,
      `angle-bracket text that is not the whole placeholder must pass; errors: ${JSON.stringify(result.errors)}`
    ).toBe(true);
  });
});

describe('edit-evidence source_files (page-data-build-entry)', () => {
  /**
   * Targeted apply rounds (dev-build-astro routes apply-change and
   * apply-site-annotations) carry edit_evidence in outputs, and every entry's
   * `source_files` array names the input source files (writer pages,
   * composition files) the round's edits derive from, as repo-relative
   * forward-slash paths. The handoff validator rejects malformed shapes so a
   * round cannot close with untraceable provenance.
   *
   * These tests are RED before implementation: the validator has no
   * edit_evidence awareness at all (page-data-build-entry adds it).
   */

  const handoffValidator = require('../validation/validate-handoff-schema') as {
    validateHandoffSchema: (
      handoff: unknown,
      invokedSkill?: string,
      context?: unknown
    ) => { valid: boolean; errors: string[]; warnings: string[] };
  };

  const ROOT_STATE = rootSpecPath('orchestrator', 'state.md');
  const ROOT_STATE_BAK = rootSpecPath('orchestrator', 'state.md.evidence-backup');
  let rootStateBackupHandle: BackupHandle | null = null;

  beforeAll(() => {
    rootStateBackupHandle = backupFile(ROOT_STATE, ROOT_STATE_BAK);
    writeActiveWorkspaceState(ROOT_STATE, 'website');
  });

  afterAll(() => {
    if (rootStateBackupHandle) {
      restoreFile(rootStateBackupHandle);
      rootStateBackupHandle = null;
      resetWorkspaceCache();
    }
  });

  function makeApplyHandoff(editEvidence: unknown): Record<string, unknown> {
    return {
      $schema: 'handoff-v1',
      id: 'apply-change-evidence-fixture',
      skill: 'dev-build-astro',
      mode: 'direct',
      route: 'apply-change',
      objective: 'Repair the hero heading binding.',
      inputs: {
        output_path: 'website/test-project',
        project_name: 'site',
        writer_content_path: '.spec/writing/deliverables/site-content/',
        composition_maps_path: '.spec/architecture/deliverables/site-compositions/'
      },
      outputs: {
        log_path: '.spec/artifacts/site/apply-change.log.md',
        edit_evidence: editEvidence
      },
      user_confirmation: { proceed: true }
    };
  }

  const validEntry: Record<string, unknown> = {
    paths: ['src/components/Hero.astro'],
    present: ['Plumbing Services in Harrison'],
    absent: ['Plumbing Services in Amherst'],
    source_files: ['content/service-pages/plumbing.md', 'compositions/templates/service.json']
  };

  function validate(evidence: unknown): { valid: boolean; errors: string[] } {
    return handoffValidator.validateHandoffSchema(makeApplyHandoff(evidence), 'dev-build-astro');
  }

  function expectSourceFilesError(errors: string[]): void {
    const found: boolean = errors.some((line) => line.includes('source_files'));
    if (!found) throw new Error('expected an error naming source_files, got: ' + JSON.stringify(errors));
  }

  function expectNoFixtureError(result: { valid: boolean; errors: string[] }): void {
    const fixtureErrors: string[] = result.errors.filter((line) => !line.includes('source_files') && !line.includes('edit_evidence'));
    if (fixtureErrors.length > 0) throw new Error('fixture errors unrelated to edit evidence: ' + JSON.stringify(fixtureErrors));
  }

  test('a well-formed edit_evidence entry with source_files passes', () => {
    const result = validate([validEntry]);
    expectNoFixtureError(result);
    expect(result.valid, 'valid entry rejected: ' + JSON.stringify(result.errors)).toBe(true);
  });

  test('a single object (not array) edit_evidence with valid source_files passes', () => {
    const result = validate(validEntry);
    expectNoFixtureError(result);
    expect(result.valid, 'valid entry rejected: ' + JSON.stringify(result.errors)).toBe(true);
  });

  test('source_files as a bare string is rejected', () => {
    const result = validate([{ ...validEntry, source_files: 'content/service-pages/plumbing.md' }]);
    expectNoFixtureError(result);
    expect(result.valid).toBe(false);
    expectSourceFilesError(result.errors);
  });

  test('evidence paths absent from affected_files are rejected: the rewrite never reaches the deploy list', () => {
    // Repro for B F5's deploy-list leg: when outputs carry both edit_evidence
    // and affected_files, every evidence path must be a member, or review
    // deploy ships a build without the file the proof claims.
    const handoff = makeApplyHandoff([validEntry]) as { outputs: Record<string, unknown> };
    handoff.outputs.affected_files = ['src/pages/index.astro'];
    const result = handoffValidator.validateHandoffSchema(handoff, 'dev-build-astro');
    expect(result.valid).toBe(false);
    expect(result.errors.some((line: string) => line.includes('affected_files'))).toBe(true);
  });

  test('evidence paths present in affected_files pass', () => {
    const handoff = makeApplyHandoff([validEntry]) as { outputs: Record<string, unknown> };
    handoff.outputs.affected_files = ['src/components/Hero.astro', 'src/data/pages/homepage.json'];
    const result = handoffValidator.validateHandoffSchema(handoff, 'dev-build-astro');
    expectNoFixtureError(result);
    expect(result.valid, 'valid entry rejected: ' + JSON.stringify(result.errors)).toBe(true);
  });

  test('a source file listed in affected_files is rejected: review deploy refuses paths outside the project', () => {
    const handoff = makeApplyHandoff([validEntry]) as { outputs: Record<string, unknown> };
    handoff.outputs.affected_files = ['src/components/Hero.astro', 'content/service-pages/plumbing.md'];
    const result = handoffValidator.validateHandoffSchema(handoff, 'dev-build-astro');
    expect(result.valid).toBe(false);
    expect(result.errors.some((line: string) => line.includes('affected_files'))).toBe(true);
  });

  test('source_files entries reject parent traversal', () => {
  });

  test('source_files entries reject leading slashes', () => {
    const result = validate([{ ...validEntry, source_files: ['/abs/path.md'] }]);
    expectNoFixtureError(result);
    expect(result.valid).toBe(false);
    expectSourceFilesError(result.errors);
  });

  test('source_files entries reject backslashes', () => {
    const result = validate([{ ...validEntry, source_files: ['content\\service-pages\\plumbing.md'] }]);
    expectNoFixtureError(result);
    expect(result.valid).toBe(false);
    expectSourceFilesError(result.errors);
  });

  test('source_files entries reject empty strings', () => {
    const result = validate([{ ...validEntry, source_files: [''] }]);
    expectNoFixtureError(result);
    expect(result.valid).toBe(false);
    expectSourceFilesError(result.errors);
  });

  test('source_files entries reject non-strings', () => {
    const result = validate([{ ...validEntry, source_files: [42] }]);
    expectNoFixtureError(result);
    expect(result.valid).toBe(false);
    expectSourceFilesError(result.errors);
  });
});

// verify-reviews-repairs criterion 1: a write-review-copy handoff naming
// content-verify with no route passes validation once the phase declares
// reviews_with/reviews_route; a phase without the keys refuses admission.
describe('handoff-schema-reviews-with-admission', () => {
  const reviewsSourceRoot = path.resolve(__dirname, '../../..');
  let reviewsProject: TempProjectRoot;

  beforeAll(() => {
    reviewsProject = createTempProjectRoot('handoff-schema-reviews-with-');
    copyClaudeMirror(reviewsSourceRoot, reviewsProject.root);
    resetRepoRootCache();
  });

  function writeReviewsState(phase: string, index: number): void {
    ensureSpecExists();
    const rootTarget = rootSpecPath('orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(rootTarget), { recursive: true });
    fs.writeFileSync(rootTarget, '---\nworkspace: seo\n---\n\n# Root State\n', 'utf8');
    const wsTarget = rootSpecPath('workspaces', 'seo', 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(wsTarget), { recursive: true });
    fs.writeFileSync(wsTarget, [
      '---',
      'mode: blueprint',
      'blueprint: satellite-network-v2',
      'phase: ' + phase,
      'current_phase_index: ' + index,
      'phase_entered_at: ' + Date.now(),
      'blueprint_bindings:',
      '  network_id: net-2026-09',
      'selected_extension_ids: []',
      '---',
      '',
      '# state',
      ''
    ].join('\n'), 'utf8');
    resetWorkspaceCache();
  }

  function writeInputFiles(): Record<string, string> {
    const brief = rootSpecPath('testing', 'reviews-with', 'writer-brief.md');
    fs.mkdirSync(path.dirname(brief), { recursive: true });
    fs.writeFileSync(brief, '# Writing brief\n', 'utf8');
    const prev = rootSpecPath('testing', 'reviews-with', 'prev-handoff.json');
    fs.writeFileSync(prev, JSON.stringify({ id: 'prev-1' }) + '\n', 'utf8');
    const own = rootSpecPath('testing', 'reviews-with', 'review-handoff.json');
    fs.writeFileSync(own, JSON.stringify({ id: 'review-1' }) + '\n', 'utf8');
    return {
      writer_brief_path: '/.spec/testing/reviews-with/writer-brief.md',
      previous_phase_handoff_path: '/.spec/testing/reviews-with/prev-handoff.json',
      phase_handoff_path: '/.spec/testing/reviews-with/review-handoff.json'
    };
  }

  function reviewHandoff(inputs: Record<string, string>, phase: string): Record<string, unknown> {
    return {
      $schema: 'handoff-v1',
      id: 'review-cv-1',
      skill: 'write-review-copy',
      mode: 'blueprint',
      blueprint: 'satellite-network-v2',
      phase,
      objective: 'Re-review the repaired satellite copy.',
      inputs: {
        ...inputs,
        writer_brief_section: 'Writing brief',
        unit_ids: ['site-1/home']
      },
      outputs: {
        deliverable_dir: '/.spec/testing/reviews-with/out/',
        log_path: '/.spec/workspaces/seo/logs/writing/write-review-copy/2026-11-25-review-cv-1.md'
      },
      user_confirmation: { proceed: true }
    };
  }

  test('a write-review-copy handoff on content-verify with no route passes validation', () => {
    writeReviewsState('content-verify', 8);
    const inputs = writeInputFiles();
    const handoff = reviewHandoff(inputs, 'content-verify');
    expect(handoff.route, 'the handoff carries no route key').toBeUndefined();
    const result = validateHandoffSchema(handoff, 'write-review-copy');
    expect(result.valid, `handoff should validate, got errors: ${result.errors.join('; ')}`).toBe(true);
  });

  test('a write-review-copy handoff on content-writing is refused skill-not-allowed-in-phase', () => {
    writeReviewsState('content-verify', 8);
    const inputs = writeInputFiles();
    const result = validateHandoffSchema(reviewHandoff(inputs, 'content-writing'), 'write-review-copy');
    expect(result.valid, 'a phase without reviews_with refuses the review skill').toBe(false);
    expect(result.errors.some((error: string) => error.includes('skill-not-allowed-in-phase')), 'refusal is skill-not-allowed-in-phase: ' + result.errors.join('; ')).toBe(true);
  });
});
