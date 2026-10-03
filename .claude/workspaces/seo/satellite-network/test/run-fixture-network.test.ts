import { describe, expect, test } from 'bun:test';
import { executeSteps, type Ctx, type FixtureStep, type StepExecutor } from './run-fixture-network';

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
