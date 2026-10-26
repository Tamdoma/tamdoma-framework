// Site-design chain stages (site-design-contract criterion 6): the fixture
// spine's site-design stage copies committed hand-written packages into the
// seeded chain network and the real save-check stage validates them; a broken
// package halts the chain at chain-per-site-design-check.

import { describe, expect, test } from 'bun:test';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import {
  CHAIN_NETWORK_ID,
  chainRoot,
  executeSteps,
  runPhases,
  type Ctx,
  type FixtureStep
} from './run-fixture-network';

const STEP_NAMES = new Set(['chain-per-site-site-design', 'chain-per-site-design-check']);
const designSteps = (): FixtureStep[] => runPhases('design').filter((step) => STEP_NAMES.has(step.name));

const ctxFor = (root: string): Ctx => ({
  runRoot: root,
  artifactRoot: join(root, 'seo/satellite-network', CHAIN_NETWORK_ID),
  controlRoot: join(root, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID),
  report: []
});

describe('site-design chain stages', () => {
  test('the two stages run in order and pass on the committed packages', async () => {
    const project = createTempProjectRoot('site-design-chain-');
    try {
      const ctx = ctxFor(project.root);
      const steps = designSteps();
      expect(steps.map((step) => step.name)).toEqual(['chain-per-site-site-design', 'chain-per-site-design-check']);
      await executeSteps(steps, ctx);
      expect(ctx.report.map((row) => row.id + ':' + row.status)).toEqual([
        'chain-per-site-site-design:pass',
        'chain-per-site-design-check:pass'
      ]);
    } finally {
      project.cleanup();
    }
  });

  test('a broken fixture package halts the chain at chain-per-site-design-check', async () => {
    const project = createTempProjectRoot('site-design-chain-');
    try {
      const ctx = ctxFor(project.root);
      const thrown = await executeSteps(designSteps(), ctx, (step) => {
        if (step.name === 'chain-per-site-site-design') {
          writeFileSync(
            join(chainRoot(ctx), 'site-1', '05-design-system', 'site-design', 'templates', 'home.html'),
            '<main>{{bogus}}</main>\n'
          );
        }
      }).then(() => '', (error: unknown) => (error as Error).message);
      expect(thrown).toContain('chain-per-site-design-check');
      expect(ctx.report.map((row) => row.id + ':' + row.status)).toEqual([
        'chain-per-site-site-design:pass',
        'chain-per-site-design-check:fail'
      ]);
    } finally {
      project.cleanup();
    }
  });

  test('a missing copied package fails at the real save-check stage', async () => {
    const project: ReturnType<typeof createTempProjectRoot> = createTempProjectRoot('site-design-missing-package-');
    try {
      const ctx: Ctx = ctxFor(project.root);
      await expect(executeSteps(designSteps(), ctx, (step) => {
        if (step.name === 'chain-per-site-site-design') {
          rmSync(join(chainRoot(ctx), 'site-1', '05-design-system', 'site-design'), { recursive: true });
        }
      })).rejects.toThrow('chain-per-site-design-check');
      expect(ctx.report.map((row) => row.id + ':' + row.status)).toEqual([
        'chain-per-site-site-design:pass',
        'chain-per-site-design-check:fail'
      ]);
    } finally {
      project.cleanup();
    }
  });
});
