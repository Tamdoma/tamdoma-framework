/**
 * Review Phase Placement Tests
 *
 * Each lane runs write-review-copy right after its writer and right before
 * its verifier, with the writer brief named as a literal phase input.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';
import type { ResolverReport } from '../types/contracts';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('review-phase-placement-');
const tempRoot = project.root;
copySkillDefinitions(sourceRoot, tempRoot);
for (const subtree of [['workspaces'], ['extensions'], ['schemas'], ['workflow']]) {
  fs.cpSync(path.join(sourceRoot, '.claude', ...subtree), path.join(tempRoot, '.claude', ...subtree), { recursive: true });
}

const { parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { rootSpecPath } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { writeActiveWorkspaceState } = require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');

interface ReviewPlacement {
  blueprint: string;
  writer: string;
  review: string;
  verify: string;
  route: string;
  writerBriefPath: string;
  writerBriefSection: string | undefined;
}

const PLACEMENTS: ReviewPlacement[] = [
  ...['local-business-website', 'national-brand-website', 'ecommerce-website'].map((name): ReviewPlacement => ({
    blueprint: `website/${name}`,
    writer: 'content-writing-finalize',
    review: 'content-writing-review',
    verify: 'content-writing-verify',
    route: 'website',
    writerBriefPath: '.claude/skills/write-content/libraries/writer-brief.md',
    writerBriefSection: undefined
  })),
  {
    blueprint: 'landing-pages/advertising-landing-page',
    writer: 'copy-execution',
    review: 'copy-review',
    verify: 'copy-verify',
    route: 'landing',
    writerBriefPath: '.claude/skills/write-draft-landing-copy/SKILL.md',
    writerBriefSection: 'Writer brief'
  },
  {
    blueprint: 'pitch/client-pitch-presentation',
    writer: 'pitch-copy',
    review: 'pitch-copy-review',
    verify: 'narration-synthesis',
    route: 'pitch',
    writerBriefPath: '.claude/skills/write-draft-pitch-copy/SKILL.md',
    writerBriefSection: 'Process'
  },
  {
    blueprint: 'seo/satellite-network-v2',
    writer: 'content-finalize',
    review: 'content-review',
    verify: 'content-verify',
    route: 'satellite',
    writerBriefPath: '.claude/skills/write-satellite-content/kit/quickref.md',
    writerBriefSection: 'Writing brief'
  }
];

const childEnvironment: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot };

afterAll(() => project.cleanup());

for (const placement of PLACEMENTS) {
  test(`${placement.blueprint} runs ${placement.review} between ${placement.writer} and ${placement.verify}`, () => {
    const phases = parseBlueprintPhases(placement.blueprint)!;
    const indexOf = (name: string): number => phases.findIndex((phase) => phase.name === name);
    const reviewIndex = indexOf(placement.review);
    const review = phases[reviewIndex];

    expect(indexOf(placement.writer)).toBeGreaterThanOrEqual(0);
    expect(reviewIndex).toBe(indexOf(placement.writer) + 1);
    expect(indexOf(placement.verify)).toBe(reviewIndex + 1);
    expect(review.skill).toBe('write-review-copy');
    expect(review.checkpoint).toBe(false);
    expect(review.route).toBe(placement.route);
    expect(review.inputs?.writer_brief_path).toBe(`/${placement.writerBriefPath}`);
    expect(review.inputs?.writer_brief_section).toBe(placement.writerBriefSection);

    const brief = fs.readFileSync(path.join(sourceRoot, placement.writerBriefPath), 'utf8');
    if (placement.writerBriefSection !== undefined) {
      expect(brief.split('\n')).toContain(`## ${placement.writerBriefSection}`);
    }
  });
}

function draftReviewHandoff(blueprint: string, phase: string): ResolverReport {
  const workspace = blueprint.split('/')[0];
  const workspaceStatePath = rootSpecPath('workspaces', workspace, 'orchestrator', 'state.md');
  const phaseIndex = parseBlueprintPhases(blueprint)!.findIndex((candidate) => candidate.name === phase);
  writeActiveWorkspaceState(rootSpecPath('orchestrator', 'state.md'), workspace);
  fs.writeFileSync(rootSpecPath('config.md'), ['---', 'mode: blueprint', '---'].join('\n'), 'utf8');
  fs.mkdirSync(path.dirname(workspaceStatePath), { recursive: true });
  fs.writeFileSync(workspaceStatePath, [
    '---',
    'mode: blueprint',
    `blueprint: ${blueprint}`,
    `phase: ${phase}`,
    `current_phase_index: ${phaseIndex}`,
    'selected_extension_ids: []',
    '---'
  ].join('\n'), 'utf8');
  fs.mkdirSync(rootSpecPath('shared', 'business'), { recursive: true });

  const result = spawnSync('bun', [
    '.claude/hooks/infrastructure/handoff-resolver.ts',
    'draft',
    'write-review-copy',
    '--mode',
    'blueprint',
    '--blueprint',
    blueprint.split('/')[1],
    '--phase',
    phase
  ], { cwd: sourceRoot, encoding: 'utf8', env: childEnvironment });

  expect(result.status, `CLI should pass: ${result.stderr}`).toBe(0);
  return JSON.parse(result.stdout) as ResolverReport;
}

for (const placement of PLACEMENTS.filter((candidate) => ['website/local-business-website', 'pitch/client-pitch-presentation'].includes(candidate.blueprint))) {
  test(`CLI carries the writer brief into the ${placement.blueprint} ${placement.review} handoff`, () => {
    const report = draftReviewHandoff(placement.blueprint, placement.review);

    expect(report.draft_handoff.inputs?.writer_brief_path).toBe(`/${placement.writerBriefPath}`);
    expect(report.resolved_fields.some((field) => field.key === 'writer_brief_path' && field.source === 'blueprint_phase')).toBe(true);
    expect(report.missing_fields.some((field) => field.key === 'writer_brief_path')).toBe(false);
  }, { timeout: 120000 });
}

test('CLI carries the agency business path into the pitch-copy-review handoff', () => {
  const report = draftReviewHandoff('pitch/client-pitch-presentation', 'pitch-copy-review');

  expect(report.draft_handoff.inputs?.business_data_path).toBe('/.spec/shared/business/');
  expect(report.missing_fields.some((field) => field.key === 'business_data_path')).toBe(false);
}, { timeout: 120000 });

for (const placement of PLACEMENTS.filter((candidate) => ['website', 'landing'].includes(candidate.route))) {
  test(`CLI omits absent optional VOC research for ${placement.blueprint} review`, () => {
    const report: ResolverReport = draftReviewHandoff(placement.blueprint, placement.review);

    expect(report.draft_handoff.inputs?.voc_research_path).toBeUndefined();
  }, { timeout: 120000 });
}
