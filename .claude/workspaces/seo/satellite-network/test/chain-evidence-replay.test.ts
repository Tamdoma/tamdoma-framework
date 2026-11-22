// chain-evidence-capture criteria 1+2: the audited chain passes replay
// against the committed audit-evidence set with lighthouse, blepsis and
// exiftool shimmed to a marker-writing failure — a green run can only have
// replayed the recordings, never the live tools.

import { describe, expect } from 'bun:test';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { chainTest } from './chain-test';
import {
  CHAIN_NETWORK_ID,
  chainRoot,
  execChainDesignCheck,
  execChainDesignPlan,
  execChainDisplayCopy,
  execChainSiteDesign,
  withChainRunRoot,
  type Ctx
} from './run-fixture-network';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHAIN_HOME = join(HERE, 'fixture-network', 'homepage-chain');
const EVIDENCE_DIR = join(CHAIN_HOME, 'audit-evidence');
const SITE_PACKAGES = join(CHAIN_HOME, 'site-packages');

const SITE_IDS = ['site-1', 'site-2'] as const;
const FROZEN_ISO = '2026-05-10T12:00:00.000Z';

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const writeJson = (path: string, value: unknown): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
};
const copyTree = (src: string, dst: string): void => cpSync(src, dst, { recursive: true });

interface CaptureManifest {
  capture_command: string;
  versions: { renderer: string; lighthouse: string; blepsis: string };
}

const loadManifest = (): CaptureManifest => readJson<CaptureManifest>(join(EVIDENCE_DIR, 'manifest.json'));

const ctxFor = (runRoot: string): Ctx => ({
  runRoot,
  artifactRoot: join(runRoot, 'seo/satellite-network', CHAIN_NETWORK_ID),
  controlRoot: join(runRoot, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID),
  report: []
});

const shimBin = (dir: string): { markers: string[]; binDir: string } => {
  const binDir = join(dir, 'shim-bin');
  mkdirSync(binDir, { recursive: true });
  const markers: string[] = [];
  for (const tool of ['lighthouse', 'blepsis', 'exiftool']) {
    const marker = join(dir, `${tool}.called`);
    markers.push(marker);
    writeFileSync(join(binDir, tool), `#!/bin/sh\necho called > "${marker}"\nexit 127\n`);
    execFileSync('chmod', ['+x', join(binDir, tool)]);
  }
  return { markers, binDir };
};

const recordedPass = async (ctx: Ctx, stateDir: string, markerDir: string): Promise<void> => {
  const { markers, binDir } = shimBin(markerDir);
  await withChainRunRoot(ctx, async () => {
    process.env.PATH = binDir + ':' + (process.env.PATH ?? '');
    process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = loadManifest().versions.lighthouse;
    const renderSites = await import('../../../../skills/dev-render-satellite/scripts/render-sites');
    writeJson(join(chainRoot(ctx), '00-network', 'renderer-upgrade.json'), {
      to_version: renderSites.RENDERER_VERSION,
      site_ids: ['site-2', 'site-1']
    });
    const summary = await renderSites.renderSites(CHAIN_NETWORK_ID, undefined, {
      renderer_upgrade: {
        to_version: renderSites.RENDERER_VERSION,
        site_ids: ['site-2', 'site-1']
      },
      frozen_time_iso: FROZEN_ISO,
      audit_evidence_dir: stateDir
    });
    if (summary.comparisonStatus !== 'pass') {
      throw new Error('RECORDED_RUN_FAILED: network comparison ' + summary.comparisonStatus);
    }
  });
  for (const marker of markers) {
    expect(existsSync(marker), `live tool spawned: ${marker}`).toBe(false);
  }
};

describe('recorded replay', () => {
  // The limit is three times the slowest passing land run under host load
  // (11.1 s).
  chainTest(import.meta.path, 'both audited chain passes replay the committed set without live tools', async () => {
    const project = createTempProjectRoot('chain-evidence-recorded-');
    try {
      const ctx = ctxFor(project.root);
      await execChainDisplayCopy(ctx);
      await execChainDesignPlan(ctx);
      execChainSiteDesign(ctx);
      execChainDesignCheck(ctx);
      await recordedPass(ctx, join(EVIDENCE_DIR, 'v1'), join(project.root, 'markers-v1'));
      for (const siteId of SITE_IDS) {
        const readiness = readJson<{ _lighthouse_version?: string }>(join(chainRoot(ctx), siteId, '08-audit', 'deploy-readiness.json'));
        expect(readiness._lighthouse_version).toBe(loadManifest().versions.lighthouse);
      }
      const pkgDst = join(chainRoot(ctx), 'site-2', '05-design-system', 'site-design');
      rmSync(pkgDst, { recursive: true, force: true });
      copyTree(join(SITE_PACKAGES, 'site-2-repair'), pkgDst);
      await recordedPass(ctx, join(EVIDENCE_DIR, 'v2'), join(project.root, 'markers-v2'));
    } finally {
      project.cleanup();
    }
  }, 34_000);
});
