
import * as fs from 'fs';
import * as path from 'path';
import { parseBlueprintPhases } from '../infrastructure/phase-actor';
import { resolveRepoPathField } from '../infrastructure/paths';
import { loadSubroutineInputs, resolveRouteEntries, resolveSubroutinePath } from '../infrastructure/subroutine-registry';
import type { InputManifest } from '../types/contracts';

const parallelRule = require('../infrastructure/enforcement/rules/parallel-execution').default;
const { normalizeInvocation } = require('../infrastructure/enforcement/normalize');
const {
  PARALLEL_EXECUTION_MANDATE_CODE,
  readSkillFrontmatter,
  validateParallelExecution
} = require('../validation/validate-parallel-execution');

import { test, expect } from 'bun:test';

interface UnitExecutionFrontmatter {
  unit_execution?: boolean | {
    allowed_prep?: string[];
  };
}

interface CatalogEntry {
  skill: string;
  target: string;
  partition: string;
  allowedPrep: boolean;
}

const UNIT_EXECUTION_SKILLS = [
  'arch-create-wireframe',
  'design-create-compositions',
  'design-create-mockup',
  'test-audit-deliverable',
  'test-audit-technical-seo',
  'write-content'
];

const WEBSITE_UNIT_EXECUTION_PHASE_NAMES = [
  'wireframing',
  'seo-planning',
  'content-writing-prep',
  'content-writing-finalize',
  'mockups-prep',
  'mockups-finalize',
  'mockups-refine',
  'composition-maps-prep',
  'composition-maps-finalize',
  'seo-validation'
];

const RESERVED_UNIT_INPUT_KEYS = ['unit_spec_path'];

const BLUEPRINT_PHASE_NAMES: Record<string, string[]> = {
  'seo/technical-seo-audit': [
    'seo-spider-preflight',
    'seo-spider-crawl',
    'seo-analysis'
  ],
  'website/local-business-website': WEBSITE_UNIT_EXECUTION_PHASE_NAMES,
  'website/ecommerce-website': WEBSITE_UNIT_EXECUTION_PHASE_NAMES,
  'website/national-brand-website': WEBSITE_UNIT_EXECUTION_PHASE_NAMES,
  'landing-pages/advertising-landing-page': [
    'mockups-prep',
    'mockups-finalize',
    'mockups-refine',
    'composition-maps'
  ]
};

function assertHasBlockCode(result: { blocks?: Array<{ code: string }> }, code: string): void {
  const blocks = result.blocks || [];
  if (!blocks.some((block) => block.code === code)) {
    throw new Error(`Expected block ${code}, got ${JSON.stringify(blocks)}`);
  }
}

function assertNoBlocks(result: { blocks?: Array<{ code: string }> }): void {
  const blocks = result.blocks || [];
  if (blocks.length > 0) {
    throw new Error(`Expected no blocks, got ${JSON.stringify(blocks)}`);
  }
}

function assertNoNotices(result: { notices?: Array<{ code: string }> }): void {
  const notices = result.notices || [];
  if (notices.length > 0) {
    throw new Error(`Expected no notices, got ${JSON.stringify(notices)}`);
  }
}

function assertNoticeMeta(result: { notices?: Array<{ code: string; meta?: Record<string, unknown> }> }): void {
  const notice = (result.notices || []).find((entry) => entry.code === 'parallel-mandate-override');
  if (!notice) {
    throw new Error(`Expected parallel-mandate-override notice, got ${JSON.stringify(result.notices || [])}`);
  }

  const expected = {
    skill: 'write-content',
    blueprint: 'local-business-website',
    phase: 'content-writing-prep',
    applies_to_round: '2026-05-24-test-round',
    reason: 'Fixture needs one collapsed compatibility run.',
    authorized_by: 'implementation-test'
  };

  for (const [key, value] of Object.entries(expected)) {
    expect(notice.meta?.[key], `notice.meta.${key}`).toBe(value);
  }
}

function designHandoff(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    '$schema': 'handoff-v1',
    skill: 'design-create-components',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'design-components',
    inputs: {},
    ...overrides
  };
}

function writeContentHandoff(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    '$schema': 'handoff-v1',
    skill: 'write-content',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'content-writing-prep',
    inputs: {},
    ...overrides
  };
}

function makeInvocation(
  tool: 'Agent' | 'Skill',
  skillName: string,
  skillPath: string,
  handoff: Record<string, unknown> | null
): Record<string, unknown> {
  return {
    tool,
    skillName,
    skillNameFromText: null,
    subagentType: tool === 'Agent' ? 'general-purpose' : 'skill',
    taskPrompt: tool === 'Agent' ? `Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/${skillName}.json` : null,
    handoffPath: null,
    handoff,
    skillPath,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

function runParallelRule(invocation: Record<string, unknown>) {
  return parallelRule.run(invocation, { phase: 'pre' });
}

function validateWriteContent(subroutines: string[], inputs: Record<string, unknown> = {}) {
  return validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/write-content/SKILL.md',
    skillName: 'write-content',
    workItems: ['homepage', 'about'],
    handoffSubroutines: subroutines,
    handoffInputs: inputs,
    blueprint: 'local-business-website',
    phase: 'content-writing-prep'
  });
}

function validateWriteContentWithoutUnitEvidence(
  subroutines: string[] | undefined,
  inputs: Record<string, unknown> = {},
  workItems?: string[]
) {
  return validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/write-content/SKILL.md',
    skillName: 'write-content',
    workItems,
    handoffSubroutines: subroutines,
    handoffInputs: inputs,
    blueprint: 'local-business-website',
    phase: 'content-writing-prep'
  });
}

function inputManifestDeclaresKey(inputs: InputManifest | null, key: string): boolean {
  return (inputs?.required || []).some((entry) => entry.key === key)
    || (inputs?.optional || []).some((entry) => entry.key === key)
    || (inputs?.variants || []).some((variant) => (variant.required || []).some((entry) => entry.key === key))
    || (inputs?.one_of || []).some((group) => group.keys.includes(key));
}

function discoverUnitExecutionCatalog(): { skills: string[]; entries: CatalogEntry[] } {
  const skillsRoot = path.resolve('.claude', 'skills');
  const skills = fs.readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((skill) => {
      const skillPath = path.join(skillsRoot, skill, 'SKILL.md');
      if (!fs.existsSync(skillPath)) return false;
      const fm = readSkillFrontmatter(skillPath) as UnitExecutionFrontmatter | null;
      return fm?.unit_execution !== undefined;
    })
    .sort();

  const entries = skills.flatMap((skill): CatalogEntry[] => {
    const skillRoot = path.join(skillsRoot, skill);
    const fm = readSkillFrontmatter(path.join(skillRoot, 'SKILL.md')) as UnitExecutionFrontmatter;
    const allowedPrep = new Set(
      typeof fm.unit_execution === 'object' ? fm.unit_execution.allowed_prep || [] : []
    );
    const subroutinesRoot = path.join(skillRoot, 'subroutines');
    return fs.readdirSync(subroutinesRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .sort((left, right) => left.name.localeCompare(right.name))
      .flatMap((partition): CatalogEntry[] => fs.readdirSync(path.join(subroutinesRoot, partition.name), {
        withFileTypes: true
      })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
        .map((entry) => {
          const target = `${partition.name}/${entry.name.slice(0, -3)}`;
          return { skill, target, partition: partition.name, allowedPrep: allowedPrep.has(target) };
        })
        .sort((left, right) => left.target.localeCompare(right.target)));
  });

  return { skills, entries };
}

console.log('\nParallel Execution Mandate Tests');
console.log('==================================================\n');

test('(a) Agent monolithic handoff without unit evidence is accepted', () => {
  const result = runParallelRule(makeInvocation(
    'Agent',
    'design-create-components',
    './.claude/skills/design-create-components/SKILL.md',
    designHandoff()
  ));
  assertNoBlocks(result);
});

test('(b) allowed prep is accepted and batch/* targets are refused by pure validator', () => {
  const prep = validateWriteContent(['prep/extract-unit-specs']);
  expect(prep.allowed, 'prep should be accepted').toBe(true);

  // post-D9: batch/* is not an admitted partition; a fired dispatch naming it is refused.
  const batch = validateWriteContent(['batch/shape-extraction-batch']);
  expect(batch.allowed, 'batch target should be refused').toBe(false);
  expect(batch.code, 'batch target mandate code').toBe(PARALLEL_EXECUTION_MANDATE_CODE);
});

test('(c) valid handoff-level parallel override accepts and preserves notice meta', () => {
  const result = runParallelRule(makeInvocation(
    'Agent',
    'write-content',
    './.claude/skills/write-content/SKILL.md',
    writeContentHandoff({
      work: { items: ['homepage', 'about'] },
      options: {
        parallel_override: {
          reason: 'Fixture needs one collapsed compatibility run.',
          authorized_by: 'implementation-test',
          applies_to_round: '2026-05-24-test-round'
        }
      }
    })
  ));
  assertNoBlocks(result);
  assertNoticeMeta(result);
});

test('(d) invalid handoff-level parallel override still refuses with mandate code', () => {
  const result = runParallelRule(makeInvocation(
    'Agent',
    'write-content',
    './.claude/skills/write-content/SKILL.md',
    writeContentHandoff({
      work: { items: ['homepage', 'about'] },
      options: {
        parallel_override: {
          reason: 'Missing authorization field.',
          applies_to_round: '2026-05-24-test-round'
        }
      }
    })
  ));
  assertHasBlockCode(result, PARALLEL_EXECUTION_MANDATE_CODE);
  assertNoNotices(result);
});

test('(e) non-parallelizable arch-create-ia monolithic handoff is accepted by pure validator', () => {
  const result = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/arch-create-ia/SKILL.md',
    skillName: 'arch-create-ia',
    handoffSubroutines: ['phases/whole-skill-default'],
    handoffInputs: {}
  });
  expect(result.allowed, 'arch-create-ia should be accepted').toBe(true);
});

test('(f) Direct-mode Skill handoff without unit evidence is accepted by shared helper path', () => {
  const result = runParallelRule(makeInvocation(
    'Skill',
    'design-create-components',
    './.claude/skills/design-create-components/SKILL.md',
    designHandoff({ mode: 'direct', blueprint: null, phase: null })
  ));
  assertNoBlocks(result);
});

test('(g) Direct-mode Skill handoff with work.items is refused once by same helper path', () => {
  const result = runParallelRule(makeInvocation(
    'Skill',
    'write-content',
    './.claude/skills/write-content/SKILL.md',
    writeContentHandoff({
      mode: 'direct',
      blueprint: null,
      phase: null,
      work: { items: ['homepage', 'about', 'services'] }
    })
  ));
  expect((result.blocks || []).length, 'should emit exactly one block').toBe(1);
  assertHasBlockCode(result, PARALLEL_EXECUTION_MANDATE_CODE);
});

test('(h) Direct-mode Skill invocation for non-parallelizable arch-create-ia is accepted by parallel rule', () => {
  const result = runParallelRule(makeInvocation(
    'Skill',
    'arch-create-ia',
    './.claude/skills/arch-create-ia/SKILL.md',
    {
      '$schema': 'handoff-v1',
      skill: 'arch-create-ia',
      mode: 'direct',
      inputs: {}
    }
  ));
  assertNoBlocks(result);
});

test('(i) Agent spawn canonicalizes to Agent and admits the same no-evidence dispatch', () => {
  const handoffRepoPath = '/.spec/orchestrator/handoffs/parallel-execution-mandate-agent.json';
  const handoffFullPath = resolveRepoPathField(handoffRepoPath);
  fs.mkdirSync(path.dirname(handoffFullPath), { recursive: true });
  fs.writeFileSync(handoffFullPath, `${JSON.stringify(designHandoff(), null, 2)}\n`, 'utf8');

  try {
    const invocation = normalizeInvocation('Agent', {
      prompt: `Handoff ($ARGUMENTS): ${handoffRepoPath}`,
      subagent_type: 'general-purpose'
    });
    expect(invocation.tool, 'Agent canonical tool').toBe('Agent');
    const result = runParallelRule(invocation);
    assertNoBlocks(result);
  } finally {
    fs.rmSync(handoffFullPath, { force: true });
  }
});

test('(j) parallel_mode: internal rejects whole-skill fallback by pure validator', () => {
  const result = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/dev-build-astro/SKILL.md',
    skillName: 'dev-build-astro',
    workItems: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'],
    handoffSubroutines: ['phases/whole-skill-default'],
    handoffInputs: {}
  });
  expect(result.allowed, 'dev-build-astro whole-skill fallback should be refused').toBe(false);
  expect(result.code, 'dev-build-astro mandate code').toBe(PARALLEL_EXECUTION_MANDATE_CODE);
});

test('(k) unit-based batching rejects unlisted prep by pure validator', () => {
  const result = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/write-content/SKILL.md',
    skillName: 'write-content',
    workItems: ['homepage', 'about'],
    handoffSubroutines: ['prep/not-real'],
    handoffInputs: {}
  });
  expect(result.allowed, 'write-content unlisted prep should be refused').toBe(false);
  expect(result.code, 'write-content mandate code').toBe(PARALLEL_EXECUTION_MANDATE_CODE);
});

test('each dispatch-unit-evidence signal fires the existing mandate or lane check', () => {
  const workItems = validateWriteContent(['phases/whole-skill-default']);
  expect(workItems.allowed, 'truthy work.items should fire the mandate').toBe(false);
  expect(workItems.code, 'work.items mandate code').toBe(PARALLEL_EXECUTION_MANDATE_CODE);

  const unitSpecKey = validateWriteContentWithoutUnitEvidence(
    ['phases/whole-skill-default'],
    { unit_spec_path: '' }
  );
  expect(unitSpecKey.allowed, 'present unit_spec_path should fire the mandate').toBe(false);
  expect(unitSpecKey.code, 'unit_spec_path mandate code').toBe(PARALLEL_EXECUTION_MANDATE_CODE);


  const unitsTarget = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/write-content/SKILL.md',
    skillName: 'write-content',
    handoffSubroutines: ['units/service-page'],
    handoffInputs: {}
  });
  expect(unitsTarget.allowed, 'units target should enter its lane check').toBe(false);
  expect(unitsTarget.message || '', 'units target diagnostic').toContain('unit-spec-missing');

  const blankUnitSpec = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/write-content/SKILL.md',
    skillName: 'write-content',
    handoffSubroutines: ['units/service-page'],
    handoffInputs: { unit_spec_path: '' }
  });
  expect(blankUnitSpec.allowed, 'blank unit_spec_path should still fire the gate').toBe(false);
  expect(blankUnitSpec.message || '', 'blank unit_spec_path lane diagnostic').toContain('unit-spec-missing');
});

test('manifest, allowed prep, batch targets, omitted targets, and blank work inventory are not unit-evidence signals', () => {
  // post-D9: batch/* entries no longer count as unit evidence.
  const batchTarget = validateWriteContentWithoutUnitEvidence(['batch/shape-extraction-batch']);
  expect(batchTarget.allowed, 'batch target alone should not fire the mandate').toBe(true);
  expect(batchTarget.warning || '', 'batch target warning').toContain('parallel-unknown');

  const manifestOnly = validateWriteContentWithoutUnitEvidence(
    ['phases/whole-skill-default'],
    { manifest_path: '/.spec/writing/manifest.yaml' }
  );
  expect(manifestOnly.allowed, 'manifest_path alone should not fire the mandate').toBe(true);
  expect(manifestOnly.warning || '', 'manifest-only warning').toContain('parallel-unknown');

  const allowedPrep = validateWriteContentWithoutUnitEvidence(['prep/extract-unit-specs']);
  expect(allowedPrep.allowed, 'allowed_prep membership should not fire the mandate').toBe(true);
  expect(allowedPrep.warning || '', 'allowed prep warning').toContain('parallel-unknown');

  const omittedTargets = validateWriteContentWithoutUnitEvidence(undefined);
  expect(omittedTargets.allowed, 'omitted targets should not fire the mandate').toBe(true);
  expect(omittedTargets.warning || '', 'omitted target warning').toContain('parallel-unknown');

  const emptyTargets = validateWriteContentWithoutUnitEvidence([]);
  expect(emptyTargets.allowed, 'empty targets should not fire the mandate').toBe(true);
  expect(emptyTargets.warning || '', 'empty target warning').toContain('parallel-unknown');

  const blankWorkItems = validateWriteContentWithoutUnitEvidence(
    ['phases/whole-skill-default'],
    {},
    ['', '']
  );
  expect(blankWorkItems.allowed, 'blank-only work.items should not fire the mandate').toBe(true);
});

test('post-retire: design-create-components without unit_execution accepts whole-skill dispatch with work.items', () => {
  // W1 retired design-create-components' unit_execution/parallelizable surface: the skill now
  // walks validateNonParallelizableSkill, which returns allowed when fm.unit_execution is
  // undefined. The mandate no longer fires for it even with truthy work.items.
  const result = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/design-create-components/SKILL.md',
    skillName: 'design-create-components',
    workItems: ['homepage', 'about'],
    handoffSubroutines: ['phases/whole-skill-default'],
    handoffInputs: {},
    blueprint: 'local-business-website',
    phase: 'design-components'
  });
  expect(result.allowed, 'retired unit_execution skill should take the non-parallelizable allowed path').toBe(true);
});

test('ordered non-batch targets pass without evidence and mixed fired dispatches retain per-entry refusal', () => {
  const authoredNonBatch = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/design-create-mockup/SKILL.md',
    skillName: 'design-create-mockup',
    handoffSubroutines: [
      'prep/variant-planner',
      'validation/visual-validation'
    ],
    handoffInputs: {}
  });
  expect(authoredNonBatch.allowed, 'ordered non-batch phase targets should be admitted').toBe(true);
  expect(authoredNonBatch.warning || '', 'ordered non-batch warning').toContain('parallel-unknown');

  // post-D9: batch/* is not an admitted partition, so a fired mixed dispatch is refused.
  const batchMixedWithDirect = validateWriteContent(
    ['batch/shape-extraction-batch', 'structure/paragraph-validation'],
    {}
  );
  expect(batchMixedWithDirect.allowed, 'batch plus direct target should retain refusal').toBe(false);
  expect(batchMixedWithDirect.code, 'batch mixed mandate code').toBe(PARALLEL_EXECUTION_MANDATE_CODE);

  const unitsMixedWithDirect = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/write-content/SKILL.md',
    skillName: 'write-content',
    handoffSubroutines: ['units/service-page', 'structure/paragraph-validation'],
    handoffInputs: { unit_spec_path: '/.spec/writing/unit-specs/service-page.yaml' }
  });
  expect(unitsMixedWithDirect.allowed, 'units plus direct target should retain refusal').toBe(false);
  expect(unitsMixedWithDirect.code, 'units mixed mandate code').toBe(PARALLEL_EXECUTION_MANDATE_CODE);
});

test('shipped unit-execution catalog remains 6 skills and 80 lane-shaped entries', () => {
  const catalog = discoverUnitExecutionCatalog();
  expect(catalog.skills, 'unit_execution skill set').toEqual(UNIT_EXECUTION_SKILLS);

  const batchEntries = catalog.entries.filter((entry) => entry.partition === 'batch');
  const unitEntries = catalog.entries.filter((entry) => entry.partition === 'units');
  const nonUnitEntries = catalog.entries.filter((entry) => entry.partition !== 'units');
  expect(catalog.entries.length, 'catalog entry count').toBe(80);
  expect(batchEntries.length, 'batch partition is deleted').toBe(0);
  expect(unitEntries.length, 'units entry count').toBe(16);
  expect(nonUnitEntries.length, 'non-units entry count').toBe(64);

  let laneShapedAdmits = 0;
  for (const entry of catalog.entries) {
    const handoffInputs = entry.partition === 'units'
      ? { unit_spec_path: '/.spec/catalog/unit-spec.yaml' }
      : {};
    const result = validateParallelExecution({
      taskContent: '',
      fullSkillPath: `./.claude/skills/${entry.skill}/SKILL.md`,
      skillName: entry.skill,
      workItems: entry.allowedPrep ? ['catalog-unit'] : undefined,
      handoffSubroutines: [entry.target],
      handoffInputs
    });
    expect(result.allowed, `lane-shaped dispatch ${entry.skill}/${entry.target}`).toBe(true);
    laneShapedAdmits++;
  }
  expect(laneShapedAdmits, 'lane-shaped catalog admits').toBe(80);

  let noEvidenceAdmits = 0;
  for (const entry of nonUnitEntries) {
    const result = validateParallelExecution({
      taskContent: '',
      fullSkillPath: `./.claude/skills/${entry.skill}/SKILL.md`,
      skillName: entry.skill,
      handoffSubroutines: [entry.target],
      handoffInputs: {}
    });
    expect(result.allowed, `no-evidence dispatch ${entry.skill}/${entry.target}`).toBe(true);
    noEvidenceAdmits++;
  }
  expect(noEvidenceAdmits, 'no-evidence non-units admits').toBe(64);

  const nonUnitPartitions = [...new Set(nonUnitEntries.map((entry) => entry.partition))].sort();
  const representativeByPartition = new Map<string, CatalogEntry>();
  for (const entry of nonUnitEntries) {
    if (!entry.allowedPrep && !representativeByPartition.has(entry.partition)) {
      representativeByPartition.set(entry.partition, entry);
    }
  }
  // post-retire: every shipped prep/* entry is in its skill's unit_execution.allowed_prep,
  // so 'prep' has no non-admitted representative; all other partitions do.
  expect(
    [...representativeByPartition.keys()].sort(),
    'representative non-units partition set'
  ).toEqual(nonUnitPartitions.filter((partition) => partition !== 'prep'));
  for (const [partition, entry] of representativeByPartition) {
    const result = validateParallelExecution({
      taskContent: '',
      fullSkillPath: `./.claude/skills/${entry.skill}/SKILL.md`,
      skillName: entry.skill,
      workItems: ['catalog-unit'],
      handoffSubroutines: [entry.target],
      handoffInputs: {}
    });
    expect(result.allowed, `fired representative partition ${partition}`).toBe(false);
    expect(result.code, `representative mandate code ${partition}`).toBe(PARALLEL_EXECUTION_MANDATE_CODE);
  }

  // Fired allowed_prep dispatches are the admitted counterpart: unit evidence does not refuse them.
  for (const entry of nonUnitEntries.filter((e) => e.allowedPrep)) {
    const result = validateParallelExecution({
      taskContent: '',
      fullSkillPath: `./.claude/skills/${entry.skill}/SKILL.md`,
      skillName: entry.skill,
      workItems: ['catalog-unit'],
      handoffSubroutines: [entry.target],
      handoffInputs: {}
    });
    expect(result.allowed, `fired allowed_prep ${entry.skill}/${entry.target}`).toBe(true);
  }

  for (const entry of catalog.entries) {
    const inputs = loadSubroutineInputs(entry.skill, entry.target);
    for (const key of RESERVED_UNIT_INPUT_KEYS) {
      if (!inputManifestDeclaresKey(inputs, key)) continue;
      if (entry.partition !== 'units') {
        throw new Error(
          `Reserved input key '${key}' is declared by ${entry.skill}/${entry.target} at ${resolveSubroutinePath(entry.skill, entry.target)}`
        );
      }
    }
  }
});

test('five shipped blueprints preserve their authored no-evidence unit-skill phase shapes', () => {
  for (const [blueprint, expectedPhaseNames] of Object.entries(BLUEPRINT_PHASE_NAMES)) {
    const phases = parseBlueprintPhases(blueprint);
    if (!phases) throw new Error(`Expected package-qualified blueprint ${blueprint} to resolve`);
    const affectedPhases = phases
      .filter((phase) => phase.skill !== 'manual')
      .filter((phase) => UNIT_EXECUTION_SKILLS.includes(phase.skill));
    expect(affectedPhases.map((phase) => phase.name), `${blueprint} affected phase names`).toEqual(expectedPhaseNames);

    for (const phase of affectedPhases) {
      const routeEntries = resolveRouteEntries(phase.skill, phase).entries;
      const result = validateParallelExecution({
        taskContent: '',
        fullSkillPath: `./.claude/skills/${phase.skill}/SKILL.md`,
        skillName: phase.skill,
        handoffSubroutines: routeEntries,
        handoffInputs: {},
        blueprint,
        phase: phase.name
      });
      expect(result.allowed, `${blueprint}/${phase.name} authored dispatch`).toBe(true);
    }
  }
});

