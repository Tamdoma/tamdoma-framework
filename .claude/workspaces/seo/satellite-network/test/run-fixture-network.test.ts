import { describe, expect, test } from 'bun:test';
import { executeSteps, type Ctx, type FixtureStep, type StepExecutor } from './run-fixture-network';
import { execDilutorFitAssert, execNetworkInit, execNetworkPlan, execPoolBuild, execProviderBuild, NETWORK_ID, seedRun } from './run-fixture-network';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../../../skills/_shared/libraries/repo-paths';
import { boundFitInput, writeJsonFile } from '../../../../skills/arch-discover-providers/scripts/dilutor-fit';
import { buildEligibilityFile, type EligibilityFile } from '../../../../skills/arch-plan-satellite-network/scripts/dilutor-contract';
import type { DilutorsFile } from '../../../../skills/arch-plan-satellite-network/scripts/link-allocator';

test('fixture planning preserves a staged judgment and checks its binding and allocated URLs', async () => {
  const project = createTempProjectRoot('fixture-fit-recording-');
  const ctx: Ctx = {
    runRoot: project.root,
    artifactRoot: join(project.root, 'seo/satellite-network', NETWORK_ID),
    controlRoot: join(project.root, '.spec/workspaces/seo/satellite-network', NETWORK_ID),
    report: []
  };
  resetRepoRootCache();
  try {
    seedRun(ctx);
    await execNetworkInit(ctx);
    await execProviderBuild(ctx);
    await execPoolBuild(ctx);
    const net00: string = join(ctx.artifactRoot, '00-network');
    const bound: Awaited<ReturnType<typeof boundFitInput>> = await boundFitInput(
      join(ctx.controlRoot, 'satellite-network-config.json'), net00, join(ctx.controlRoot, 'ledger.json')
    );
    const file: EligibilityFile = buildEligibilityFile({
      pages: bound.input.pages.map((page) => ({
        site_id: page.site_id, slug: page.slug, eligible: bound.input.citations.slice(0, 10).map((citation) => citation.url)
      }))
    }, bound.input, '2026-05-10T12:00:00.000Z', NETWORK_ID);
    file.recording = { revision: 'synthetic-regression', captured_at: file.generated_at, command: 'fixture regression test' };
    const eligibilityPath: string = join(net00, 'dilutor-eligibility.json');
    writeJsonFile(eligibilityPath, file);
    const recorded: string = readFileSync(eligibilityPath, 'utf8');
    await execNetworkPlan(ctx);
    expect(readFileSync(eligibilityPath, 'utf8')).toBe(recorded);
    await execDilutorFitAssert(ctx);

    writeJsonFile(eligibilityPath, { ...file, binding: { ...file.binding, citations_sha256: '0'.repeat(64) } });
    await expect(execDilutorFitAssert(ctx)).rejects.toThrow('PLAN_FIT_STALE');
    writeFileSync(eligibilityPath, recorded);
    const dilutorsPath: string = join(ctx.artifactRoot, file.pages[0].site_id, '04-content/dilutors.json');
    const dilutors: DilutorsFile = JSON.parse(readFileSync(dilutorsPath, 'utf8')) as DilutorsFile;
    dilutors.pages[0].dilutors[0].url = bound.input.citations[10].url;
    writeJsonFile(dilutorsPath, dilutors);
    await expect(execDilutorFitAssert(ctx)).rejects.toThrow('DILUTOR_FIT_INELIGIBLE');
  } finally {
    project.cleanup();
    resetRepoRootCache();
  }
});

describe('executeSteps failure aggregation', () => {
  test('two injected failing steps are both reported and the run rejects', async () => {
    const steps: FixtureStep[] = [
      { name: 'fail-alpha', kind: 'model', run: { mode: 'recorded', paths: [] }, reads: [], writes: [] },
      { name: 'pass-beta', kind: 'script', run: { mode: 'real' }, reads: [], writes: [] },
      { name: 'fail-gamma', kind: 'external', run: { mode: 'recorded', paths: [] }, reads: [], writes: [] }
    ];
    const executors = new Map<string, StepExecutor>([
      ['fail-alpha', () => { throw new Error('alpha broke'); }],
      ['pass-beta', () => 'beta-ok'],
      ['fail-gamma', async () => { throw new Error('gamma broke'); }]
    ]);
    const ctx: Ctx = { runRoot: '/tmp/aggregation-test', artifactRoot: '', controlRoot: '', report: [] };

    const thrown = await executeSteps(steps, ctx, undefined, executors).then(
      () => '',
      (error: unknown) => (error as Error).message
    );

    expect(thrown).toContain('STEP_FAIL');
    expect(thrown).toContain('fail-alpha');
    expect(thrown).toContain('fail-gamma');
    expect(thrown).not.toContain('pass-beta');
    expect(ctx.report.map((row) => row.id + ':' + row.status)).toEqual([
      'fail-alpha:fail',
      'pass-beta:pass',
      'fail-gamma:fail'
    ]);
  });
});
