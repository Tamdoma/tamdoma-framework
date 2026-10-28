import { expect, test } from 'bun:test';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { collectSiteEvidence } from '../../../../workflow/scripts/capture-chain-evidence';
import type { AuditConfig } from '../../../../skills/test-audit-satellite-network/scripts/audit-core';
import { renderSitePackage } from '../../../../skills/dev-render-satellite/scripts/site-package-render';
import {
  CHAIN_NETWORK_ID,
  CHAIN_SEED,
  chainRoot,
  execChainDesignPlan,
  execChainDisplayCopy,
  execChainSiteDesign,
  type Ctx
} from './run-fixture-network';

// Needs a real blepsis browser like the font-gate boundary cases: skipped
// under a declared tools-unavailable proof env (criterion 1), never calls a
// tool shim, and runs live in every other environment.
test.skipIf(process.env.SATELLITE_TOOLS_UNAVAILABLE === '1')('recapture checks changed package fonts even when a recording trio exists', async () => {
  const project = createTempProjectRoot('chain-capture-refresh-');
  const ctx: Ctx = {
    runRoot: project.root,
    artifactRoot: join(project.root, 'seo/satellite-network', CHAIN_NETWORK_ID),
    controlRoot: join(project.root, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID),
    report: []
  };
  try {
    await execChainDisplayCopy(ctx);
    await execChainDesignPlan(ctx);
    execChainSiteDesign(ctx);
    const siteRoot: string = join(chainRoot(ctx), 'site-2');
    const cssPath: string = join(siteRoot, '05-design-system/site-design/site.css');
    writeFileSync(cssPath, readFileSync(cssPath, 'utf8') + '\nbody, body * { font-family: serif !important; }\n');
    await renderSitePackage({
      siteId: 'site-2', siteRoot, siteUrl: 'https://font-gate.example',
      seed: null, rendererVersion: '1.12.1', prepare: false
    });
    const stateDir: string = join(project.root, 'evidence');
    cpSync(join(CHAIN_SEED, '../audit-evidence/v1/site-2'), join(stateDir, 'site-2'), { recursive: true });
    const files: string[] = ['lighthouse.json', 'contrast.json', 'exiftool.json'];
    const before: Buffer[] = files.map((file: string): Buffer => readFileSync(join(stateDir, 'site-2', file)));
    const config: AuditConfig = JSON.parse(readFileSync(join(ctx.controlRoot, 'satellite-network-config.json'), 'utf8')) as AuditConfig;
    await expect(collectSiteEvidence(ctx, config, stateDir, 'site-2')).rejects.toThrow('CHAIN_FONT_REFUSED');
    for (const [index, file] of files.entries()) {
      expect(readFileSync(join(stateDir, 'site-2', file))).toEqual(before[index]);
    }
  } finally {
    project.cleanup();
  }
}, 180_000);
