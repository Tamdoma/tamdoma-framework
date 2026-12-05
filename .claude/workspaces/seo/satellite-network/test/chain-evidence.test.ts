// chain-evidence-capture: the committed audit-evidence manifest binds every
// input the audited render reads, and the evidence key moves on any one
// input while staying identical on a rerun over the same tree.

import { describe, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CHAIN_NETWORK_ID, CHAIN_SEED } from './run-fixture-network';
import {
  chainEvidenceInputs,
  evidenceKeyForSite,
  installedChromium,
  installedLighthouseVersion,
  planChainCapture,
  type ChainEvidenceContext
} from './chain-evidence';
import {
  parseSitePackage,
  sitePackageToTokensYaml
} from '../../../../skills/_shared/libraries/site-design';
import { stampTokensFile } from '../../../../skills/design-create-design-system/scripts/verify-token-contrast';
import { createLinkedRepo, type LinkedRepo } from '../../../../hooks/tests/harness/linked-repo';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHAIN_HOME = join(HERE, 'fixture-network', 'homepage-chain');
const EVIDENCE_DIR = join(CHAIN_HOME, 'audit-evidence');
const SITE_PACKAGES = join(CHAIN_HOME, 'site-packages');
const REPO_ROOT = join(HERE, '..', '..', '..', '..', '..');
const CAPTURE_SCRIPT = '.claude/workflow/scripts/capture-chain-evidence.ts';
const CAPTURE_EVIDENCE = '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence';

const captureRepo = (): LinkedRepo => createLinkedRepo('chain-capture-cli-', {
  dirs: ['.claude', 'node_modules'],
  links: ['shared'],
  realDirs: [CAPTURE_EVIDENCE, 'node_modules/.bin'],
  realFiles: [CAPTURE_SCRIPT, '.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts', 'package.json', CAPTURE_EVIDENCE + '/manifest.json', CAPTURE_EVIDENCE + '/v1/site-1/lighthouse.json']
});

const SITE_IDS = ['site-1', 'site-2'] as const;
const DISPLAY_COPY = join(CHAIN_HOME, 'recordings', 's1-display-copy');
const FROZEN_ISO = '2026-05-10T12:00:00.000Z';

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const writeJson = (path: string, value: unknown): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
};
const copyTree = (src: string, dst: string): void => cpSync(src, dst, { recursive: true });

interface ManifestState {
  site_id: string;
  inputs: Record<string, string>;
  evidence_key: string;
  captured_at: string;
  passes: string[];
  reused_from?: Record<string, string>;
}
interface CaptureManifest {
  capture_command: string;
  captured_at: string;
  versions: { renderer: string; lighthouse: string; blepsis: string; chromium: string };
  states: Record<string, ManifestState>;
}

const STATE_NAMES = ['site-1', 'site-2', 'site-2-repair'] as const;

const manifestPath = join(EVIDENCE_DIR, 'manifest.json');
const loadManifest = (): CaptureManifest => readJson<CaptureManifest>(manifestPath);

const gitTracked = (path: string): boolean => {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', path], { cwd: REPO_ROOT, stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
};

// Synthesize the post-build input tree of one chain state without running a
// render: seed site + the named site package + the stamped tokens the
// package render writes before the audit samples them, plus the chain
// control root and the renderer-upgrade file chainRunBuild re-pins.
const synthCtx = async (
  root: string,
  pkgBySiteId: Record<string, string>
): Promise<ChainEvidenceContext> => {
  const artifactRoot = join(root, 'seo/satellite-network', CHAIN_NETWORK_ID);
  const controlRoot = join(root, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID);
  copyTree(join(CHAIN_SEED, 'control'), controlRoot);
  for (const siteId of SITE_IDS) {
    const target = join(artifactRoot, siteId);
    copyTree(join(CHAIN_SEED, 'sites', siteId), target);
    const pkgSrc = join(SITE_PACKAGES, pkgBySiteId[siteId] as string);
    const pkgDst = join(target, '05-design-system', 'site-design');
    rmSync(pkgDst, { recursive: true, force: true });
    copyTree(pkgSrc, pkgDst);
    const pkg = parseSitePackage(readFileSync(join(pkgDst, 'manifest.json'), 'utf8'));
    const tokensPath = join(target, '05-design-system', 'tokens.yaml');
    writeFileSync(tokensPath, sitePackageToTokensYaml(pkg));
    stampTokensFile(tokensPath);
    // The real chain's display-copy step lands the recorded sidecar before
    // any render; the freshness hash includes it (home-display-render F1),
    // so the synth tree must carry it to recompute matching keys.
    cpSync(join(DISPLAY_COPY, siteId, '04-content', 'home-display.json'), join(target, '04-content', 'home-display.json'));
  }
  mkdirSync(join(artifactRoot, '00-network'), { recursive: true });
  // chainRunBuild writes site_ids in seed-config order ([site-2, site-1]);
  // read it rather than SITE_IDS so the hashed file matches the real build.
  const seedConfig = readJson<{ sites: Array<{ site_id: string }> }>(join(CHAIN_SEED, 'control', 'satellite-network-config.json'));
  writeJson(join(artifactRoot, '00-network', 'renderer-upgrade.json'), {
    to_version: (await import('../../../../skills/dev-render-satellite/scripts/render-sites')).RENDERER_VERSION,
    site_ids: seedConfig.sites.map((site) => site.site_id)
  });
  return {
    chainRoot: artifactRoot,
    controlRoot,
    siteIds: [...SITE_IDS],
    frozenTimeIso: FROZEN_ISO
  };
};

const evidenceCtx = async (pkgBySiteId: Record<string, string>): Promise<{ ctx: ChainEvidenceContext; cleanup: () => void }> => {
  const root = mkdtempSync(join(tmpdir(), 'chain-evidence-inputs-'));
  const ctx = await synthCtx(root, pkgBySiteId);
  return { ctx, cleanup: () => rmSync(root, { recursive: true, force: true }) };
};

describe('capture manifest', () => {
  test('committed set carries every brief-named manifest field and recorded files', async () => {
    const manifest = loadManifest();
    expect(manifest.capture_command).toBe('bun run chain-evidence:capture');
    expect(typeof manifest.captured_at).toBe('string');
    expect(Number.isNaN(Date.parse(manifest.captured_at))).toBe(false);
    expect(manifest.versions.renderer).toBeTruthy();
    expect(manifest.versions.lighthouse).toBe(await installedLighthouseVersion());
    expect(manifest.versions.blepsis).toBeTruthy();
    expect(manifest.versions.chromium).toBe((await installedChromium()).revision);
    expect(Object.keys(manifest.states).sort()).toEqual([...STATE_NAMES].sort());
    const passByState: Record<string, string[]> = {
      'site-1': ['v1', 'v2'],
      'site-2': ['v1'],
      'site-2-repair': ['v2']
    };
    const pinnedMajor = (await installedChromium()).browserVersion.split('.')[0];
    for (const stateName of STATE_NAMES) {
      const state = manifest.states[stateName];
      expect(state, `manifest.states.${stateName}`).toBeDefined();
      expect(state.passes).toEqual(passByState[stateName]);
      expect(Number.isNaN(Date.parse(state.captured_at))).toBe(false);
      expect(state.evidence_key).toMatch(/^[a-f0-9]{64}$/);
      const site = state;
      expect(site.inputs['build_input_hashes.persona']).toMatch(/^[a-f0-9]{64}$/);
      expect(site.inputs['content.chrome_json']).toMatch(/^[a-f0-9]{64}$/);
      expect(site.inputs['content.bodies']).toMatch(/^[a-f0-9]{64}$/);
      expect(site.inputs['content.briefs']).toMatch(/^[a-f0-9]{64}$/);
      expect(site.inputs['content.evidence']).toMatch(/^[a-f0-9]{64}$/);
      expect(site.inputs['chain.network_config']).toMatch(/^[a-f0-9]{64}$/);
      expect(site.inputs['chain.ledger_fields']).toMatch(/^[a-f0-9]{64}$/);
      expect(site.inputs['chain.renderer_upgrade']).toMatch(/^[a-f0-9]{64}$/);
      expect(site.inputs['chain.frozen_time_iso']).toBe(FROZEN_ISO);
      expect(site.inputs['versions.renderer_version']).toBe(manifest.versions.renderer);
      expect(site.inputs['versions.lighthouse_version']).toBe(manifest.versions.lighthouse);
      expect(site.inputs['versions.chromium_revision']).toBe(manifest.versions.chromium);
      for (const passName of state.passes) {
        for (const file of ['lighthouse.json', 'contrast.json', 'exiftool.json']) {
          const rel = `audit-evidence/${passName}/${state.site_id}/${file}`;
          const abs = join(EVIDENCE_DIR, passName, state.site_id, file);
          expect(existsSync(abs), `${rel} committed`).toBe(true);
          expect(gitTracked(`.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/${rel}`), `${rel} git-tracked`).toBe(true);
        }
        const lighthouse = readJson<{ pages: Array<{ path: string; scores: Record<string, number>; user_agent?: string }> }>(join(EVIDENCE_DIR, passName, state.site_id, 'lighthouse.json'));
        expect(Array.isArray(lighthouse.pages)).toBe(true);
        expect(lighthouse.pages.length).toBeGreaterThan(0);
        for (const page of lighthouse.pages) {
          for (const key of ['performance', 'seo', 'accessibility', 'best_practices']) {
            expect(typeof page.scores[key]).toBe('number');
          }
          const major = /HeadlessChrome\/(\d+)\./.exec(page.user_agent ?? '')?.[1];
          expect(major, `${passName}/${state.site_id} lighthouse user_agent`).toBe(pinnedMajor);
        }
        const contrast = readJson<{ pages: Array<{ path: string; scheme: string; records: unknown[] }> }>(join(EVIDENCE_DIR, passName, state.site_id, 'contrast.json'));
        expect(Array.isArray(contrast.pages)).toBe(true);
        for (const page of contrast.pages) {
          expect(['light', 'dark']).toContain(page.scheme);
          expect(Array.isArray(page.records)).toBe(true);
        }
        const exiftool = readJson<unknown>(join(EVIDENCE_DIR, passName, state.site_id, 'exiftool.json'));
        expect(Array.isArray(exiftool)).toBe(true);
      }
    }
    expect(manifest.states['site-1'].reused_from).toEqual({ v2: 'v1' });
    expect(manifest.states['site-2-repair'].evidence_key).not.toBe(manifest.states['site-2'].evidence_key);
  });

  test('manifest evidence keys recompute from the committed seed and packages', async () => {
    const manifest = loadManifest();
    const v1 = await evidenceCtx({ 'site-1': 'site-1', 'site-2': 'site-2' });
    const v2 = await evidenceCtx({ 'site-1': 'site-1', 'site-2': 'site-2-repair' });
    try {
      const v1Inputs = await chainEvidenceInputs(v1.ctx);
      const v2Inputs = await chainEvidenceInputs(v2.ctx);
      for (const siteId of SITE_IDS) {
        expect(v1Inputs[siteId]['versions.chromium_revision']).toBe((await installedChromium()).revision);
      }
      expect(await evidenceKeyForSite(v1Inputs, 'site-1')).toBe(manifest.states['site-1'].evidence_key);
      expect(await evidenceKeyForSite(v1Inputs, 'site-2')).toBe(manifest.states['site-2'].evidence_key);
      expect(await evidenceKeyForSite(v2Inputs, 'site-2')).toBe(manifest.states['site-2-repair'].evidence_key);
    } finally {
      v1.cleanup();
      v2.cleanup();
    }
  });
});

describe('capture plan', () => {
  test('capture starts live collection when a matching state has a missing recording', async () => {
    const repo: LinkedRepo = captureRepo();
    try {
      const binDir: string = join(repo.root, 'node_modules/.bin');
      const marker: string = join(repo.root, 'lighthouse.called');
      const lighthouse: string = join(binDir, 'lighthouse');
      rmSync(lighthouse);
      writeFileSync(lighthouse, '#!/bin/sh\nif [ "$1" = "--version" ]; then printf "%s\\n" "$CAPTURE_TEST_VERSION"; else printf "%s\\n" "$1" > "$CAPTURE_TEST_MARKER"; exit 97; fi\n', { mode: 0o755 });
      writeFileSync(join(binDir, 'blepsis'), '#!/bin/sh\nexit 97\n', { mode: 0o755 });
      rmSync(join(repo.root, CAPTURE_EVIDENCE, 'v1/site-1/lighthouse.json'));
      const proc: Bun.SyncSubprocess = Bun.spawnSync({
        cmd: [process.execPath, CAPTURE_SCRIPT],
        cwd: repo.root,
        env: { ...process.env, PATH: binDir + ':' + process.env.PATH, CAPTURE_TEST_MARKER: marker, CAPTURE_TEST_VERSION: await installedLighthouseVersion() },
        stdout: 'pipe',
        stderr: 'pipe'
      });
      expect(existsSync(marker), new TextDecoder().decode(proc.stderr)).toBe(true);
      expect(readFileSync(marker, 'utf8')).toMatch(/^http:\/\/127\.0\.0\.1:/);
    } finally {
      repo.cleanup();
    }
  }, 120_000);

  test('matching capture leaves manifest bytes unchanged and starts no audit tools', () => {
    const repo: LinkedRepo = captureRepo();
    try {
      const binDir: string = join(repo.root, 'node_modules/.bin');
      const marker: string = join(repo.root, 'tool.called');
      for (const tool of ['lighthouse', 'blepsis']) {
        const executable: string = join(binDir, tool);
        rmSync(executable, { force: true });
        writeFileSync(executable, '#!/bin/sh\nprintf called > "$CAPTURE_TEST_MARKER"\nexit 97\n', { mode: 0o755 });
      }
      const manifestPath: string = join(repo.root, CAPTURE_EVIDENCE, 'manifest.json');
      const before: Buffer = readFileSync(manifestPath);
      const proc: Bun.SyncSubprocess = Bun.spawnSync({
        cmd: [process.execPath, CAPTURE_SCRIPT],
        cwd: repo.root,
        env: { ...process.env, PATH: binDir + ':' + process.env.PATH, CAPTURE_TEST_MARKER: marker },
        stdout: 'pipe',
        stderr: 'pipe'
      });
      expect(proc.exitCode, new TextDecoder().decode(proc.stderr)).toBe(0);
      expect(existsSync(marker)).toBe(false);
      expect(readFileSync(manifestPath).equals(before)).toBe(true);
    } finally {
      repo.cleanup();
    }
  }, 120_000);

  const manifestWith = (states: Record<string, { evidence_key: string }>) => ({
    capture_command: 'bun run chain-evidence:capture',
    captured_at: '2026-10-28T00:00:00.000Z',
    versions: { renderer: '1', lighthouse: '1', blepsis: '1', chromium: '1' },
    states
  });

  test('only the changed state captures live; a shared input moves every state', async () => {
    const base = await evidenceCtx({ 'site-1': 'site-1', 'site-2': 'site-2' });
    try {
      const baseInputs = await chainEvidenceInputs(base.ctx);
      const keyByState = {
        'site-1': await evidenceKeyForSite(baseInputs, 'site-1'),
        'site-2': await evidenceKeyForSite(baseInputs, 'site-2'),
        'site-2-repair': await evidenceKeyForSite(baseInputs, 'site-2')
      };
      const manifest = manifestWith(Object.fromEntries(STATE_NAMES.map((name) => [name, {
        evidence_key: keyByState[name], site_id: name, inputs: {}, captured_at: '2026-10-28T00:00:00.000Z', passes: ['v1']
      }])));
      const matching = planChainCapture(manifest, keyByState);
      expect(matching.live).toEqual([]);
      expect(matching.replay.sort()).toEqual([...STATE_NAMES].sort());
      const changed = { ...keyByState, 'site-1': 'x'.repeat(64) };
      const partial = planChainCapture(manifest, changed);
      expect(partial.live).toEqual(['site-1']);
      expect(partial.replay.sort()).toEqual(['site-2', 'site-2-repair']);
      const all = planChainCapture(manifest, Object.fromEntries(STATE_NAMES.map((name) => [name, 'x'.repeat(64)])));
      expect(all.live.sort()).toEqual([...STATE_NAMES].sort());
      expect(all.replay).toEqual([]);
      const absent = planChainCapture(null, keyByState);
      expect(absent.live.sort()).toEqual([...STATE_NAMES].sort());
    } finally {
      base.cleanup();
    }
  });
});

describe('evidence key', () => {
  test('one-input changes move the key; a rerun over the same tree is identical', async () => {
    const base = await evidenceCtx({ 'site-1': 'site-1', 'site-2': 'site-2' });
    try {
      const baseInputs = await chainEvidenceInputs(base.ctx);
      const baseKey = await evidenceKeyForSite(baseInputs, 'site-1');
      const site2BaseKey = await evidenceKeyForSite(baseInputs, 'site-2');
      expect(await evidenceKeyForSite(await chainEvidenceInputs(base.ctx), 'site-1')).toBe(baseKey);

      const keyAfter = async (edit: (ctx: ChainEvidenceContext) => void, siteId: string): Promise<string> => {
        const changed = await evidenceCtx({ 'site-1': 'site-1', 'site-2': 'site-2' });
        try {
          edit(changed.ctx);
          return await evidenceKeyForSite(await chainEvidenceInputs(changed.ctx), siteId);
        } finally {
          changed.cleanup();
        }
      };

      const cases: Array<[string, string, (ctx: ChainEvidenceContext) => void]> = [
        ['site-1 chrome.json byte', 'site-1', (ctx) => {
          const p = join(ctx.chainRoot, 'site-1', '04-content', 'chrome.json');
          const text = readFileSync(p, 'utf8');
          writeFileSync(p, text.replace('"', 'x'));
        }],
        ['config preferred_name', 'site-1', (ctx) => {
          const p = join(ctx.controlRoot, 'satellite-network-config.json');
          const cfg = readJson<{ sites: Array<{ site_id: string; domain: { preferred_name: string } }> }>(p);
          (cfg.sites.find((s) => s.site_id === 'site-1') as { domain: { preferred_name: string } }).domain.preferred_name = 'mutated.example';
          writeJson(p, cfg);
        }],
        ['ledger config_hash', 'site-1', (ctx) => {
          const p = join(ctx.controlRoot, 'ledger.json');
          const ledger = readJson<{ config_hash: string }>(p);
          ledger.config_hash = 'a'.repeat(64);
          writeJson(p, ledger);
        }],
        ['site-2 package stylesheet', 'site-2', (ctx) => {
          const p = join(ctx.chainRoot, 'site-2', '05-design-system', 'site-design', 'site.css');
          writeFileSync(p, readFileSync(p, 'utf8') + '\n/* mutated */\n');
        }],
        ['renderer-upgrade site list', 'site-1', (ctx) => {
          const p = join(ctx.chainRoot, '00-network', 'renderer-upgrade.json');
          const upgrade = readJson<{ to_version: string; site_ids: string[] }>(p);
          upgrade.site_ids = ['site-1'];
          writeJson(p, upgrade);
        }]
      ];
      for (const [name, siteId, edit] of cases) {
        const changed = await keyAfter(edit, siteId);
        expect(changed, `${name} must move ${siteId}'s key`).not.toBe(siteId === 'site-1' ? baseKey : site2BaseKey);
      }
      const lighthouse = await installedLighthouseVersion();
      expect(lighthouse).toBe('12.8.2');
    } finally {
      base.cleanup();
    }
  });
});
