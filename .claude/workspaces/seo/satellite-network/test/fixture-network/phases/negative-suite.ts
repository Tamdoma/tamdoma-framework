// D14 negative suite: seven injected faults, each an isolated seeded sub-run that
// must fail naming the step and the reason. Faults compose the runner exports
// (buildSteps, executeSteps via runSteps) plus the contract checker for the
// manifest site_id halt.
//
// Usage: bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/negative-suite.ts

import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { assertSiteContract } from './contract-test';
import { fail, freshCtx, readJson, runSteps, siteRoot, stepsThrough, writeJson, type Ctx, type FixtureStep } from './phase-lib';

interface NegativeSpec {
  name: string;
  lastStep: string;
  expectStep: string;
  expectReason: RegExp;
  preRun?: (ctx: Ctx) => void;
  afterStep?: string;
  inject?: (ctx: Ctx) => void;
  mutateSteps?: (steps: FixtureStep[]) => FixtureStep[];
}

const readPersona = (ctx: Ctx, siteId: string): { path: string; persona: Record<string, unknown> } => {
  const path = join(siteRoot(ctx, siteId), '01-persona', 'persona.json');
  return { path, persona: readJson<Record<string, unknown>>(path) };
};

const negatives: NegativeSpec[] = [
  {
    name: 'script-step-declared-recorded',
    lastStep: 'network-provider-discovery',
    expectStep: 'network-provider-discovery',
    expectReason: /D12_VIOLATION: network-provider-discovery is kind=script but run=recorded/,
    mutateSteps: (steps) => steps.map((step) =>
      step.name === 'network-provider-discovery'
        ? { ...step, run: { mode: 'recorded' as const, paths: ['00-network/providers.json'] } }
        : step)
  },
  {
    name: 'schema-violation-in-real-step-output',
    lastStep: 'per-site-ia',
    expectStep: 'network-pool-build',
    expectReason: /FROZEN_POOLS_INVALID: providers\.json/,
    afterStep: 'network-provider-discovery',
    inject: (ctx) => {
      const path = join(ctx.artifactRoot, '00-network', 'providers.json');
      const file = readJson<Record<string, unknown>>(path);
      delete file._schema_version;
      writeJson(path, file);
    }
  },
  {
    name: 'sitemap-page-missing-from-dist',
    lastStep: 'per-site-audit',
    expectStep: 'per-site-audit',
    expectReason: /CLIENT_LINK_PAYLOAD_MISSING/,
    afterStep: 'recorded-build',
    inject: (ctx) => {
      // remove a depth-2 question page the real sitemap drew for site-4
      const sitemap = readJson<{ pages: Array<{ url_path: string; slug: string }> }>(join(siteRoot(ctx, 'site-4'), '03-ia', 'sitemap.json'));
      const leaf = sitemap.pages.find((page) => page.url_path.split('/').length - 1 === 2);
      if (leaf === undefined) fail('NEGATIVE_SETUP', 'site-4 sitemap has no depth-2 page');
      const target = join(siteRoot(ctx, 'site-4'), '07-build', 'dist', leaf.url_path.slice(1), 'index.html');
      if (!existsSync(target)) fail('NEGATIVE_SETUP', 'expected dist page missing before injection: ' + target);
      rmSync(target);
    }
  },
  {
    name: 'persona-archetype-outside-vocabulary',
    lastStep: 'per-site-ia',
    expectStep: 'per-site-ia',
    expectReason: /INVALID_PERSONA[\s\S]*villain/,
    afterStep: 'per-site-persona',
    inject: (ctx) => {
      const { path, persona } = readPersona(ctx, 'site-1');
      persona.brand_archetype = 'villain';
      writeJson(path, persona);
    }
  },
  {
    name: 'nonexistent-pool-path-in-handoff',
    lastStep: 'per-site-persona',
    expectStep: 'network-plan',
    expectReason: /POOL_PATH_MISSING[\s\S]*name-topics/,
    afterStep: 'network-pool-build',
    inject: (ctx) => {
      rmSync(join(ctx.artifactRoot, '00-network', 'pools', 'name-topics.json'));
    }
  },
  {
    name: 'persona-id-renamed-to-id',
    lastStep: 'per-site-ia',
    expectStep: 'per-site-ia',
    expectReason: /INVALID_PERSONA[\s\S]*persona_id/,
    afterStep: 'per-site-persona',
    inject: (ctx) => {
      const { path, persona } = readPersona(ctx, 'site-1');
      persona.id = persona.persona_id;
      delete persona.persona_id;
      writeJson(path, persona);
    }
  }
];

const runNegative = async (spec: NegativeSpec): Promise<string> => {
  const ctx = freshCtx('negative-' + spec.name);
  if (spec.preRun !== undefined) spec.preRun(ctx);
  let steps = stepsThrough(spec.lastStep);
  if (spec.mutateSteps !== undefined) steps = spec.mutateSteps(steps);
  const afterStep = spec.afterStep === undefined
    ? undefined
    : (step: FixtureStep, stepCtx: Ctx) => {
        if (step.name === spec.afterStep && spec.inject !== undefined) spec.inject(stepCtx);
      };
  try {
    await runSteps(ctx, steps, afterStep);
  } catch (error) {
    const typed = error as Error & { code?: string; details?: unknown };
    const message = typed.message + '|' + (typed.code ?? '') + '|' + (typed.details === undefined ? '' : JSON.stringify(typed.details));
    // executeSteps records every failure and runs on; the injected fault is
    // always the first fail row, later ones are downstream damage.
    const failedRow = ctx.report.find((row) => row.status === 'fail');
    const detail = message + '|' + (failedRow === undefined ? '' : failedRow.detail);
    if (!spec.expectReason.test(detail)) {
      fail('NEGATIVE_REASON', spec.name + ': expected ' + spec.expectReason + ' got ' + detail.slice(0, 400));
    }
    if (failedRow !== undefined && failedRow.id !== spec.expectStep) {
      fail('NEGATIVE_STEP', spec.name + ': failing step ' + failedRow.id + ' != ' + spec.expectStep);
    }
    if (failedRow === undefined && !detail.includes(spec.expectStep)) {
      fail('NEGATIVE_STEP', spec.name + ': error does not name step ' + spec.expectStep);
    }
    return failedRow === undefined ? spec.expectStep : failedRow.id;
  }
  return fail('NEGATIVE_ASSERTION', spec.name + ': sub-run completed without failing');
};

// The manifest site_id halt lives in the contract checker, not a step executor,
// so its negative runs a real sub-run then asserts the typed halt on the tampered copy.
const runManifestNegative = async (): Promise<string> => {
  const ctx = freshCtx('negative-manifest-site-id-mismatch');
  await runSteps(ctx, stepsThrough('per-site-content-weave'));
  const path = join(siteRoot(ctx, 'site-1'), '04-content', 'weave-manifest.json');
  const manifest = readJson<Record<string, unknown>>(path);
  manifest.site_id = 'imposter-site';
  writeJson(path, manifest);
  try {
    assertSiteContract(siteRoot(ctx, 'site-1'), 'site-1');
  } catch (error) {
    const message = (error as Error).message;
    const expected = /MANIFEST_SITE_MISMATCH: manifest\.site_id=imposter-site config\.site_id=site-1/;
    if (!expected.test(message)) {
      fail('NEGATIVE_REASON', 'manifest-site-id-mismatch: got ' + message.slice(0, 400));
    }
    return 'contract-test';
  }
  return fail('NEGATIVE_ASSERTION', 'manifest-site-id-mismatch: tampered manifest passed the contract check');
};

export async function runPhase(): Promise<void> {
  const results: string[] = [];
  for (const spec of negatives) results.push(spec.name + '=' + await runNegative(spec));
  results.push('manifest-site-id-mismatch=' + await runManifestNegative());
  console.log('NEGATIVE_SUITE PASS ' + results.join(' '));
};

if (import.meta.main) {
  try {
    await runPhase();
  } catch (error) {
    console.error('NEGATIVE_SUITE FAIL ' + (error as Error).message);
    process.exit(1);
  }
}
