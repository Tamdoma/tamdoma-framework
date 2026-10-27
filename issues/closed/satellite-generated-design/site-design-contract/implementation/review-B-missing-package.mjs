import { rmSync } from 'node:fs';
import { join } from 'node:path';
const repo = process.cwd();
const { createTempProjectRoot } = await import(join(repo, '.claude/hooks/tests/harness/temp-project-root.ts'));
const { CHAIN_NETWORK_ID, chainRoot, executeSteps, runPhases } = await import(join(repo, '.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts'));
const project = createTempProjectRoot('site-design-missing-package-review-');
try {
  const ctx = { runRoot: project.root, artifactRoot: join(project.root, 'seo/satellite-network', CHAIN_NETWORK_ID), controlRoot: join(project.root, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID), report: [] };
  const steps = runPhases('design').filter(step => ['chain-per-site-site-design', 'chain-per-site-design-check'].includes(step.name));
  await executeSteps(steps, ctx, step => {
    if (step.name === 'chain-per-site-site-design') rmSync(join(chainRoot(ctx), 'site-1/05-design-system/site-design'), { recursive: true });
  });
  console.log(JSON.stringify(ctx.report));
} finally {
  project.cleanup();
}
