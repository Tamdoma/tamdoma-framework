#!/usr/bin/env bun
/**
 * CAPTURE CHAIN EVIDENCE - runs the homepage-chain's two audited passes with
 * live lighthouse + blepsis and writes the committed audit-evidence set the
 * recorded replay consumes (plan D5, D6, D8).
 *
 * v1: seed chain, display copy, design plan, site design, design check, then
 * the full chainRunBuild (dev-source pass plus the audited render under the
 * renderer-upgrade pin). Each site's built dist first passes the capture-time
 * font gate: blepsis opens every sampled page, document.fonts faces must all
 * report loaded and every declared package family must appear in the page's
 * used families; refusal throws CHAIN_FONT_REFUSED before any evidence writes.
 * lighthouse.json/contrast.json/exiftool.json are the U1 collectors verbatim.
 *
 * v2: the site-2-repair package replaces site-2's site-design, chainRunBuild
 * reruns, and site-2's evidence is recaptured; site-1's v2 files are
 * byte-identical copies of v1 (manifest reused_from: 'v1'). manifest.json
 * binds every render input through chainEvidenceInputs + evidenceKeyForSite.
 *
 * Usage: bun run chain-evidence:capture
 */

import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTempProjectRoot } from '../../hooks/tests/harness/temp-project-root';
import {
  CHAIN_NETWORK_ID,
  CHAIN_SITE_PACKAGES,
  chainConfigSites,
  chainRoot,
  chainRunBuild,
  execChainDesignCheck,
  execChainDesignPlan,
  execChainDisplayCopy,
  execChainSiteDesign,
  withChainRunRoot,
  type Ctx
} from '../../workspaces/seo/satellite-network/test/run-fixture-network';
import {
  chainEvidenceInputs,
  evidenceKeyForSite,
  installedLighthouseVersion,
  type ChainEvidenceContext
} from '../../workspaces/seo/satellite-network/test/chain-evidence';
import {
  collectContrastEvidence,
  collectExiftoolEvidence,
  collectLighthouseEvidence,
  sampledPageFiles,
  type AuditConfig
} from '../../skills/test-audit-satellite-network/scripts/audit-core';
import { commandResultAsync, readJson, writeJson } from '../../skills/test-audit-satellite-network/scripts/audit-io';
import { parseSitePackage, type SitePackageFont } from '../../skills/_shared/libraries/site-design';
import { serveStatic } from '../../skills/_shared/libraries/static-http.mjs';
import { distRoute } from '../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { RENDERER_VERSION } from '../../skills/dev-render-satellite/scripts/render-sites';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EVIDENCE_DIR = join(
  REPO,
  'workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence'
);
const EVIDENCE_FILES = ['lighthouse.json', 'contrast.json', 'exiftool.json'] as const;
const FROZEN_ISO = '2026-05-10T12:00:00.000Z';

export interface FontFaceEvidence {
  family: string;
  weight: number;
  style: string;
  status: string;
}

// The capture-time gate: every @font-face the browser registered must have
// finished loading, and every family the package declares must be the family
// the browser actually selects for at least one text-bearing visible
// element — membership in a computed fallback stack does not count (F2/M1).
// Violations are strings so the caller can refuse with site + page context.
const fontFaceViolations = (faces: FontFaceEvidence[]): string[] => faces
  .filter((face) => face.status !== 'loaded')
  .map((face) => `font face ${face.family} ${face.weight} ${face.style} status ${face.status}`);

export const assessFontEvidence = (
  fonts: SitePackageFont[],
  evidence: { faces: FontFaceEvidence[]; used: string[] }
): string[] => [
  ...fontFaceViolations(evidence.faces),
  ...fonts
    .filter((font) => !evidence.used.includes(font.family))
    .map((font) => `font family ${font.family} declared by the package but no page text uses it`)
];

const blepsis = (args: string[]) => commandResultAsync(['blepsis', ...args], 'CHAIN_FONT_REFUSED');

// The tab line's last column is the URL; open_tab's "Opened new tab:" line is
// absent when the navigation errors, so the target id always comes back
// through list_tabs.
const tabTargetForUrl = async (siteId: string, pageUrl: string): Promise<string> => {
  const list = await blepsis(['list_tabs']);
  const targets = list.stdout
    .split('\n')
    .map((line) => line.trim().split(/\s+/))
    .filter((cols) => cols.length >= 2 && cols[cols.length - 1] === pageUrl)
    .map((cols) => cols[0]);
  if (targets.length !== 1) {
    throw new Error(`CHAIN_FONT_REFUSED ${siteId} ${pageUrl}: blepsis list_tabs found ${targets.length} matching tabs`);
  }
  return targets[0];
};

// faces: document.fonts as the browser registered them. used: for every
// element carrying visible non-whitespace text, the FIRST family in its
// computed stack that document.fonts.check can actually serve at the
// element's computed weight and style — the family the browser selects, not
// merely a name present in the stack. An unused loaded fallback stays out.
const FONT_EVIDENCE_EXPR = `(async () => {
  await document.fonts.ready;
  const faces = [...document.fonts].map((f) => ({ family: f.family, weight: Number(f.weight), style: f.style, status: f.status }));
  const used = new Set();
  for (const el of document.querySelectorAll('body *')) {
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() !== '');
    if (!hasText) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const style = getComputedStyle(el);
    const fontSpec = String(style.fontWeight) + ' 1em ';
    for (const name of style.fontFamily.split(',')) {
      const family = name.trim().replace(/^[\'"']|[\'"']$/g, '');
      if (family === '') continue;
      if (document.fonts.check(fontSpec + JSON.stringify(family))) { used.add(family); break; }
      if (document.fonts.check(fontSpec + family)) { used.add(family); break; }
    }
  }
  return { faces, used: [...used] };
})()`;

const evalFonts = async (target: string): Promise<{ exitCode: number; text: string }> => {
  const result = await blepsis(['eval', target, FONT_EVIDENCE_EXPR]);
  return { exitCode: result.exitCode, text: result.stdout + result.stderr };
};

const evalFontEvidence = async (
  siteId: string,
  pageUrl: string,
  target: string
): Promise<{ faces: FontFaceEvidence[]; used: string[] }> => {
  let result = await evalFonts(target);
  if (result.exitCode !== 0 && result.text.includes('cdp_timeout')) {
    const nav = await blepsis(['navigate', target, pageUrl]);
    if (nav.exitCode !== 0) {
      throw new Error(`CHAIN_FONT_REFUSED ${siteId} ${pageUrl}: blepsis navigate failed: ${nav.stderr || nav.stdout}`);
    }
    result = await evalFonts(target);
  }
  if (result.exitCode !== 0) {
    throw new Error(`CHAIN_FONT_REFUSED ${siteId} ${pageUrl}: blepsis eval failed: ${result.text}`);
  }
  let payload: unknown;
  try {
    payload = JSON.parse(result.text);
  } catch {
    throw new Error(`CHAIN_FONT_REFUSED ${siteId} ${pageUrl}: blepsis eval returned unparseable output: ${result.text}`);
  }
  const record = payload as { faces?: unknown; used?: unknown };
  if (!Array.isArray(record.faces) || !Array.isArray(record.used)) {
    throw new Error(`CHAIN_FONT_REFUSED ${siteId} ${pageUrl}: blepsis eval returned an unexpected shape: ${result.text}`);
  }
  return payload as { faces: FontFaceEvidence[]; used: string[] };
};

export const assertSiteFonts = async (input: {
  siteId: string;
  packageDir: string;
  pageUrls: string[];
}): Promise<void> => {
  const pkg = parseSitePackage(readFileSync(join(input.packageDir, 'manifest.json'), 'utf8'));
  await blepsis(['quit']);
  try {
    for (const pageUrl of input.pageUrls) {
      await blepsis(['open_tab', pageUrl]);
      const target = await tabTargetForUrl(input.siteId, pageUrl);
      const evidence = await evalFontEvidence(input.siteId, pageUrl, target);
      const violations = assessFontEvidence(pkg.fonts, evidence);
      if (violations.length > 0) {
        throw new Error(`CHAIN_FONT_REFUSED ${input.siteId} ${pageUrl}: ${violations.join('; ')}`);
      }
    }
  } finally {
    await blepsis(['quit']);
  }
};
export const collectSiteEvidence = async (
  ctx: Ctx,
  config: AuditConfig,
  stateDir: string,
  siteId: string
): Promise<void> => {
  const siteRoot = join(chainRoot(ctx), siteId);
  const dist = join(siteRoot, '07-build', 'dist');
  const server = await serveStatic(dist, null);
  try {
    await assertSiteFonts({
      siteId,
      packageDir: join(siteRoot, '05-design-system', 'site-design'),
      pageUrls: sampledPageFiles(siteRoot, config).map((filePath) => server.origin + distRoute(dist, filePath))
    });
  } finally {
    await server.close();
  }
  writeJson(join(stateDir, siteId, 'lighthouse.json'), await collectLighthouseEvidence(siteRoot, config));
  writeJson(join(stateDir, siteId, 'contrast.json'), await collectContrastEvidence(siteRoot, config));
  writeJson(join(stateDir, siteId, 'exiftool.json'), collectExiftoolEvidence(siteRoot));
};

interface ManifestSite {
  inputs: Record<string, string>;
  evidence_key: string;
  reused_from?: string;
}

const manifestSites = async (
  ctx: Ctx,
  siteIds: string[]
): Promise<Record<string, ManifestSite>> => {
  const evidenceCtx: ChainEvidenceContext = {
    chainRoot: ctx.artifactRoot,
    controlRoot: ctx.controlRoot,
    siteIds,
    frozenTimeIso: FROZEN_ISO
  };
  const inputs = await chainEvidenceInputs(evidenceCtx);
  const entries = await Promise.all(siteIds.map(async (siteId): Promise<[string, ManifestSite]> => [
    siteId,
    {
      inputs: inputs[siteId],
      evidence_key: await evidenceKeyForSite(inputs, siteId)
    }
  ]));
  return Object.fromEntries(entries);
};

const blepsisVersion = async (): Promise<string> => {
  const result = await blepsis(['--version']);
  if (result.exitCode !== 0) throw new Error('CHAIN_VERSION_DISCOVERY: blepsis --version exit ' + result.exitCode);
  return result.stdout;
};

// launch prints the resolved binary path (stdout "Launched <binary>" plus the
// cdp.launch event); --version on that path gives the manifest's chrome pin.
const chromeVersion = async (): Promise<string> => {
  await blepsis(['quit']);
  try {
    const launch = await blepsis(['launch']);
    const binary = /"binary":"([^"]+)"/.exec(launch.stdout + launch.stderr)?.[1]
      ?? /Launched (\S+)/.exec(launch.stdout + launch.stderr)?.[1];
    if (binary === undefined) throw new Error('CHAIN_VERSION_DISCOVERY: blepsis launch did not name a browser binary');
    const version = await commandResultAsync([binary, '--version'], 'CHAIN_VERSION_DISCOVERY');
    if (version.exitCode !== 0) throw new Error('CHAIN_VERSION_DISCOVERY: ' + binary + ' --version exit ' + version.exitCode);
    const match = /([\d.]+)/.exec(version.stdout);
    if (match === null) throw new Error('CHAIN_VERSION_DISCOVERY: unparseable browser version: ' + version.stdout);
    return match[1];
  } finally {
    await blepsis(['quit']);
  }
};

const main = async (): Promise<void> => {
  const project = createTempProjectRoot('chain-evidence-capture-');
  try {
    const ctx: Ctx = {
      runRoot: project.root,
      artifactRoot: join(project.root, 'seo/satellite-network', CHAIN_NETWORK_ID),
      controlRoot: join(project.root, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID),
      report: []
    };
    await execChainDisplayCopy(ctx);
    await execChainDesignPlan(ctx);
    execChainSiteDesign(ctx);
    execChainDesignCheck(ctx);

    const siteIds = chainConfigSites(ctx);
    const config = readJson<AuditConfig>(join(ctx.controlRoot, 'satellite-network-config.json'));
    const v1Dir = join(EVIDENCE_DIR, 'v1');
    const v2Dir = join(EVIDENCE_DIR, 'v2');

    await chainRunBuild(ctx);
    await withChainRunRoot(ctx, async () => {
      for (const siteId of siteIds) await collectSiteEvidence(ctx, config, v1Dir, siteId);
    });
    const v1Sites = await manifestSites(ctx, siteIds);

    const packageDst = join(chainRoot(ctx), 'site-2', '05-design-system', 'site-design');
    rmSync(packageDst, { recursive: true, force: true });
    cpSync(join(CHAIN_SITE_PACKAGES, 'site-2-repair'), packageDst, { recursive: true });
    await chainRunBuild(ctx);
    await withChainRunRoot(ctx, async () => {
      await collectSiteEvidence(ctx, config, v2Dir, 'site-2');
    });
    mkdirSync(join(v2Dir, 'site-1'), { recursive: true });
    for (const file of EVIDENCE_FILES) {
      copyFileSync(join(v1Dir, 'site-1', file), join(v2Dir, 'site-1', file));
    }
    const v2Sites = await manifestSites(ctx, siteIds);
    v2Sites['site-1'].reused_from = 'v1';

    writeJson(join(EVIDENCE_DIR, 'manifest.json'), {
      capture_command: 'bun run chain-evidence:capture',
      captured_at: new Date().toISOString(),
      versions: {
        renderer: RENDERER_VERSION,
        lighthouse: await installedLighthouseVersion(),
        blepsis: await blepsisVersion(),
        chrome: await chromeVersion()
      },
      states: { v1: { sites: v1Sites }, v2: { sites: v2Sites } }
    });
  } finally {
    project.cleanup();
  }
};

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write('chain-evidence:capture failed: ' + String(error instanceof Error ? error.message : error) + '\n');
    process.exit(1);
  });
}
