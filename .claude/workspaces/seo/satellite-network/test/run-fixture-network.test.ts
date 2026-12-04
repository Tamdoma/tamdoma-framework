import { describe, expect, test } from 'bun:test';
import { executeSteps, type Ctx, type FixtureStep, type StepExecutor } from './run-fixture-network';
import { execDilutorFit, execDilutorFitAssert, execNetworkInit, execNetworkPlan, execPoolBuild, execProviderBuild, execTopicFacts, NETWORK_ID, seedRun } from './run-fixture-network';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
    // recorded-fit-pages: once planned the fit binds the recorded sitemaps, so
    // the staged judgment is authored after the plan, against the recorded
    // pages, through the same producer helpers --check uses.
    await execNetworkPlan(ctx);
    const net00: string = join(ctx.artifactRoot, '00-network');
    const bound: Awaited<ReturnType<typeof boundFitInput>> = await boundFitInput(
      join(ctx.controlRoot, 'satellite-network-config.json'), net00, join(ctx.controlRoot, 'ledger.json'), 'recorded'
    );
    // The staged judgment must honor the plan it freezes: eligible sets
    // contain the URLs the recorded dilutors actually carry (refreshed
    // topic facts reorder them), plus one reserved unallocated citation the
    // mutation check below substitutes as provably ineligible.
    const recordedByPage: Map<string, Set<string>> = new Map();
    for (const siteId of new Set(bound.input.pages.map((page) => page.site_id))) {
      const dilutorsFile: DilutorsFile = JSON.parse(readFileSync(join(ctx.artifactRoot, siteId, '04-content/dilutors.json'), 'utf8')) as DilutorsFile;
      for (const entry of dilutorsFile.pages) {
        const key: string = siteId + '/' + entry.slug;
        const set: Set<string> = recordedByPage.get(key) ?? new Set<string>();
        for (const dilutor of entry.dilutors) set.add(dilutor.url);
        recordedByPage.set(key, set);
      }
    }
    const allocated: Set<string> = new Set([...recordedByPage.values()].flatMap((set) => [...set]));
    const mutationUrl: string = (bound.input.citations.find((citation) => !allocated.has(citation.url)) as { url: string }).url;
    const file: EligibilityFile = buildEligibilityFile({
      pages: bound.input.pages.map((page) => ({
        site_id: page.site_id,
        slug: page.slug,
        eligible: [
          ...(recordedByPage.get(page.site_id + '/' + page.slug) ?? new Set<string>()),
          ...bound.input.citations.slice(0, 8).map((citation) => citation.url),
        ].filter((url) => url !== mutationUrl),
      }))
    }, bound.input, '2026-05-10T12:00:00.000Z', NETWORK_ID);
    file.recording = { revision: 'synthetic-regression', captured_at: file.generated_at, command: 'fixture regression test' };
    const eligibilityPath: string = join(net00, 'dilutor-eligibility.json');
    writeJsonFile(eligibilityPath, file);
    const recorded: string = readFileSync(eligibilityPath, 'utf8');
    // recorded-fit-pages: the plan-stage freeze is draw-bound; the recorded
    // refit rewrites the facts artifact through the real stage entry.
    rmSync(join(net00, 'topic-facts.json'));
    await execTopicFacts(ctx, 'recorded');
    await execNetworkPlan(ctx);
    expect(readFileSync(eligibilityPath, 'utf8')).toBe(recorded);
    await execDilutorFitAssert(ctx);

    writeJsonFile(eligibilityPath, { ...file, binding: { ...file.binding, citations_sha256: '0'.repeat(64) } });
    await expect(execDilutorFitAssert(ctx)).rejects.toThrow('PLAN_FIT_STALE');
    writeFileSync(eligibilityPath, recorded);
    const dilutorsPath: string = join(ctx.artifactRoot, file.pages[0].site_id, '04-content/dilutors.json');
    const dilutors: DilutorsFile = JSON.parse(readFileSync(dilutorsPath, 'utf8')) as DilutorsFile;
    dilutors.pages[0].dilutors[0].url = mutationUrl;
    writeJsonFile(dilutorsPath, dilutors);
    await expect(execDilutorFitAssert(ctx)).rejects.toThrow('DILUTOR_FIT_INELIGIBLE');
  } finally {
    project.cleanup();
    resetRepoRootCache();
  }
}, 120_000);

test('fixture planning freezes bound topic facts from committed captures and preserves a staged artifact', async () => {
  const project = createTempProjectRoot('fixture-facts-recording-');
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
    const factsPath: string = join(net00, 'topic-facts.json');
    expect(existsSync(factsPath), 'topic-facts.json must not exist before the plan stage').toBe(false);

    await execNetworkPlan(ctx);
    const written: string = readFileSync(factsPath, 'utf8');
    const facts = JSON.parse(written) as { pages: Array<{ facts: unknown[] }>; binding: { captures_sha256: string } };
    expect(facts.binding.captures_sha256.length).toBe(64);
    expect(facts.pages.length, 'fixture draws must cover every planned topic page').toBeGreaterThan(0);
    for (const page of facts.pages) {
      expect(page.facts.length, 'every topic page must carry at least one fact').toBeGreaterThan(0);
    }

    // A staged bound artifact survives a later plan run verbatim.
    // recorded-fit-pages: once planned the fit binds the recorded sitemaps and
    // the pre-plan artifacts are draw-bound, so the recorded refit runs through
    // the real stage entries before the rerun under test (execDilutorFit
    // early-returns on a present file, so the drawn-bound copy is removed).
    rmSync(join(ctx.artifactRoot, '00-network', 'dilutor-eligibility.json'));
    // replan-fit-selection: the recorded refit binds the recorded pages.
    await execDilutorFit(ctx, 'recorded');
    rmSync(factsPath);
    await execTopicFacts(ctx, 'recorded');
    const rebind: string = readFileSync(factsPath, 'utf8');
    await execNetworkPlan(ctx);
    expect(readFileSync(factsPath, 'utf8')).toBe(rebind);

    // A corrupted binding fails the stage check.
    const doc = JSON.parse(rebind) as { binding: { citations_sha256: string } };
    writeJsonFile(factsPath, { ...doc, binding: { ...doc.binding, citations_sha256: '0'.repeat(64) } });
    await expect(execNetworkPlan(ctx)).rejects.toThrow();
  } finally {
    project.cleanup();
    resetRepoRootCache();
  }
}, 120_000);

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
