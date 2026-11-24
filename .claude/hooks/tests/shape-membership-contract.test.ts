/**
 * shape-membership-contract: one shared consumes_shape declaration rule.
 *
 * Proves the leaf's single-copy criterion: both consumers read
 * `componentRequiresShape` from section-shape-contract.ts, the rule is the
 * union of the two retired copies' signals, and no `requiresConsumesShape` /
 * `validateComponentEntry` copy remains in the consumers.
 */
import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import {
  componentRequiresShape,
  SHAPE_OPTIONAL_CATEGORIES,
} from '../../skills/_shared/schemas/section-shape-contract';

const repoRoot = path.resolve(import.meta.dir, '../../..');
const fidelityScript = fs.readFileSync(
  path.join(repoRoot, '.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js'),
  'utf8',
);
const scannerScript = fs.readFileSync(
  path.join(repoRoot, '.claude/hooks/scripts/scan-section-shape-alignment.ts'),
  'utf8',
);

describe('one shared declaration rule', () => {
  test('both consumers call componentRequiresShape and keep no copy', () => {
    expect(fidelityScript).toContain('componentRequiresShape(');
    expect(scannerScript).toContain('componentRequiresShape(');
    expect(fidelityScript).not.toContain('requiresConsumesShape');
    expect(scannerScript).not.toContain('function validateComponentEntry');
  });

  test('rule is the union of the retired copies: prefix, content_rendering, or map signals', () => {
    expect(componentRequiresShape('comp-section-x', {})).toBe(true);
    expect(componentRequiresShape('comp-block-y', {})).toBe(true);
    expect(componentRequiresShape('comp-section-x', { source: 'content' })).toBe(true);
    expect(componentRequiresShape('comp-section-x', { contentArea: 'main' })).toBe(true);
    expect(componentRequiresShape('comp-hero', { content_rendering: true })).toBe(true);
    expect(componentRequiresShape('comp-hero', { source: 'content' })).toBe(true);
    expect(componentRequiresShape('comp-hero', { contentArea: 'main' })).toBe(true);
    expect(componentRequiresShape('comp-hero', { consumes_shape: ['hero'] })).toBe(true);
    expect(componentRequiresShape('comp-hero', { source: 'variant' })).toBe(false);
    expect(componentRequiresShape('comp-atom-button', { source: 'content' })).toBe(true);
  });

  test('optional categories exempt only the signal-driven requirement', () => {
    for (const category of SHAPE_OPTIONAL_CATEGORIES) {
      expect(componentRequiresShape('comp-section-x', { category, source: 'content' })).toBe(false);
    }
    expect(componentRequiresShape('comp-section-x', { category: 'content-blocks', source: 'content' })).toBe(true);
  });
});

describe('components-step declaration contract', () => {
  test('coverage contract declares hero on hero components', () => {
    const contracts = fs.readFileSync(
      path.join(repoRoot, '.claude/skills/design-create-components/kit/contracts.md'),
      'utf8',
    );
    expect(contracts).toContain('["hero"]');
  });

  test('canonical sections exist for the verified Buffalo components', () => {
    const dir = path.join(
      repoRoot,
      '.claude/skills/design-create-components/libraries/canonical-sections',
    );
    const note = fs.readFileSync(path.join(dir, 'comp-section-note.md'), 'utf8');
    const units = fs.readFileSync(path.join(dir, 'comp-section-text-units.md'), 'utf8');
    expect(note).toContain('comp-section-note');
    expect(note).toContain('section-intro');
    expect(units).toContain('comp-section-text-units');
    expect(units).toContain('body-prose');
  });

  test('whole-skill-default records stem block-shape labels as evidence', () => {
    const phases = fs.readFileSync(
      path.join(repoRoot, '.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md'),
      'utf8',
    );
    expect(phases).toContain('block_shapes');
    expect(phases).toContain('evidence');
  });
});
