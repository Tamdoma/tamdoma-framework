// Site-design chain stages (site-design-contract criterion 6,
// renderer-package-cutover criteria 2 + 10): the fixture spine's site-design
// stage copies committed hand-written packages into the seeded chain network,
// the real save-check stage validates them, and the real site-render stage
// renders the packages into audited dists; a broken package halts the chain
// at chain-per-site-design-check.

import { describe, expect } from 'bun:test';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readJson } from '../../../../skills/dev-render-satellite/test/fixture-ctx';
import { RENDERER_VERSION } from '../../../../skills/dev-render-satellite/scripts/render-sites';
import { join } from 'node:path';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { chainTest } from './chain-test';
import {
  CHAIN_NETWORK_ID,
  chainRoot,
  execChainDisplayCopy,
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
  chainTest(import.meta.path, 'the two stages run in order and pass on the committed packages', async () => {
    const project = createTempProjectRoot('site-design-chain-');
    try {
      const ctx = ctxFor(project.root);
      await execChainDisplayCopy(ctx);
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
  // Measured 17.0 s under a 15% CPUQuota throttle; limit 2x, rounded up to 5 s.
  }, 240_000);

  chainTest(import.meta.path, 'a broken fixture package halts the chain at chain-per-site-design-check', async () => {
    const project = createTempProjectRoot('site-design-chain-');
    try {
      const ctx = ctxFor(project.root);
      await execChainDisplayCopy(ctx);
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
  // Measured 12.5 s under a 15% CPUQuota throttle; limit 2x, rounded up to 5 s.
  }, 240_000);

  chainTest(import.meta.path, 'a missing copied package fails at the real save-check stage', async () => {
    const project: ReturnType<typeof createTempProjectRoot> = createTempProjectRoot('site-design-missing-package-');
    try {
      const ctx: Ctx = ctxFor(project.root);
      await execChainDisplayCopy(ctx);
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
  // Measured 14.5 s under a 15% CPUQuota throttle; limit 2x, rounded up to 5 s.
  }, 240_000);

  chainTest(import.meta.path, 'the site-render stage builds audited package dists for both sites', async () => {
    // The render stage runs after design-check and before the recorded
    // variety-review: runPerSite render + audit pass and the audited network
    // comparison over the rendered pair. Acceptance stays unwritten here —
    // variety-review owns it.
    const project = createTempProjectRoot('site-design-render-');
    try {
      const ctx = ctxFor(project.root);
      const steps = runPhases('design').filter((step) =>
        step.name !== 'chain-network-variety-review',
      );
      await executeSteps(steps, ctx);
      expect(ctx.report.map((row) => row.id + ':' + row.status)).toEqual([
        'chain-per-site-display-copy:pass',
        'chain-network-design-plan:pass',
        'chain-per-site-site-design:pass',
        'chain-per-site-design-check:pass',
        'chain-per-site-site-render:pass',
      ]);
      for (const siteId of ['site-1', 'site-2']) {
        const record = readJson<{ renderer_version: string }>(
          join(chainRoot(ctx), siteId, '07-build', 'build-record.json'),
        );
        const readiness = readJson<{ overall_status: string }>(
          join(chainRoot(ctx), siteId, '08-audit', 'deploy-readiness.json'),
        );
        expect(readiness.overall_status).toBe('pass');
        expect(record.renderer_version).toBe(RENDERER_VERSION);
        expect(
          existsSync(join(chainRoot(ctx), siteId, '07-build', 'dist', 'index.html')),
        ).toBe(true);
        const manifest = readJson<{ acceptance: unknown }>(
          join(chainRoot(ctx), siteId, '05-design-system', 'site-design', 'manifest.json'),
        );
        expect(manifest.acceptance).toBeNull();
      }
    } finally {
      project.cleanup();
    }
  // Real lighthouse + contrast runs per audited site needed minutes before
  // the recorded replay; measured under parallel verify ~1.22 s, limit 3x.
  }, 240_000);
});
