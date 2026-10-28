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

import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type CDPSession, type Page } from '@playwright/test';
import { create as createFont, type Font } from 'fontkitten';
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
  synthesizeChainInputs,
  withChainRunRoot,
  type Ctx
} from '../../workspaces/seo/satellite-network/test/run-fixture-network';
import {
  evidenceKeyForSite,
  installedChromium,
  installedLighthouseVersion,
  planChainCapture,
  type ChainEvidenceManifest,
  type ChainEvidenceState
} from '../../workspaces/seo/satellite-network/test/chain-evidence';
import {
  collectContrastEvidence,
  collectExiftoolEvidence,
  collectLighthouseEvidence,
  sampledPageFiles,
  type AuditConfig,
  type LighthouseRecordedOutput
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
// finished loading, and every family the package declares must draw visible
// text according to Chrome's platform-font glyph counts. Violations are strings so
// the caller can refuse with site + page context.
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

interface FontDomNode {
  nodeId: number;
  nodeType: number;
  nodeValue: string;
  children?: FontDomNode[];
}

interface LoadedFont {
  fontFamily: string;
  platformFontFamily: string;
}

const textNodes = (node: FontDomNode): FontDomNode[] => [
  ...(node.nodeType === 3 && node.nodeValue.trim() !== '' ? [node] : []),
  ...(node.children ?? []).flatMap(textNodes)
];

const renderedFontEvidence = async (
  page: Page,
  session: CDPSession,
  packageDir: string,
  fonts: SitePackageFont[]
): Promise<{ faces: FontFaceEvidence[]; used: string[] }> => {
  const pageEvidence: { faces: FontFaceEvidence[]; textFamilies: string[][] } = await page.evaluate(`(async () => {
    await document.fonts.ready;
    const faces = [...document.fonts].map((face) => ({
      family: face.family, weight: Number(face.weight), style: face.style, status: face.status
    }));
    const textFamilies = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.textContent.trim() === '') continue;
      const element = node.parentElement;
      const range = document.createRange();
      range.selectNode(node);
      const visible = element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
        && [...range.getClientRects()].some((rect) => rect.width > 0 && rect.height > 0);
      textFamilies.push(visible
        ? getComputedStyle(element).fontFamily.split(',').map((name) => name.trim().replace(/^['"]|['"]$/g, ''))
        : []);
    }
    return { faces, textFamilies };
  })()`);
  const violations: string[] = fontFaceViolations(pageEvidence.faces);
  if (violations.length > 0) {
    throw new Error(`CHAIN_FONT_REFUSED ${page.url()}: ${violations.join('; ')}`);
  }
  const loadedFonts: LoadedFont[] = fonts.flatMap((font: SitePackageFont): LoadedFont[] => font.files
    .filter((file): boolean => pageEvidence.faces.some((face: FontFaceEvidence): boolean =>
      face.family === font.family && face.weight === file.weight && face.style === file.style && face.status === 'loaded'))
    .map((file): LoadedFont => ({
      fontFamily: font.family,
      platformFontFamily: (createFont(readFileSync(join(packageDir, file.path))) as Font).familyName
    })));
  const document: { root: FontDomNode } = await session.send('DOM.getDocument', { depth: -1 });
  const bodyRoot = await session.send('DOM.querySelector', { nodeId: document.root.nodeId, selector: 'body' });
  const body = await session.send('DOM.describeNode', { nodeId: bodyRoot.nodeId, depth: -1 });
  const used: Set<string> = new Set();
  for (const [index, node] of textNodes(body.node).entries()) {
    const families: string[] = pageEvidence.textFamilies[index];
    if (families.length === 0) continue;
    const rendered = await session.send('CSS.getPlatformFontsForNode', { nodeId: node.nodeId });
    for (const font of rendered.fonts) {
      if (!font.isCustomFont || font.glyphCount === 0) continue;
      const family: string | undefined = families.find((name: string): boolean => loadedFonts.some(
        (loaded: LoadedFont): boolean => loaded.fontFamily === name && loaded.platformFontFamily === font.familyName
      ));
      if (family !== undefined) used.add(family);
    }
  }
  return { faces: pageEvidence.faces, used: [...used] };
};

export const assertSiteFonts = async (input: {
  siteId: string;
  packageDir: string;
  pageUrls: string[];
}): Promise<void> => {
  const pkg = parseSitePackage(readFileSync(join(input.packageDir, 'manifest.json'), 'utf8'));
  await blepsis(['quit']);
  try {
    const launch = await blepsis(['launch']);
    const port: RegExpExecArray | null = /DevTools port: (\d+)/.exec(launch.stdout);
    if (launch.exitCode !== 0 || port === null) {
      throw new Error(`CHAIN_FONT_REFUSED ${input.siteId}: browser launch failed: ${launch.stdout} ${launch.stderr}`);
    }
    for (const pageUrl of input.pageUrls) {
      const opened = await blepsis(['open_tab', pageUrl]);
      if (opened.exitCode !== 0) {
        throw new Error(`CHAIN_FONT_REFUSED ${input.siteId} ${pageUrl}: browser navigation failed: ${opened.stdout} ${opened.stderr}`);
      }
      const browser: Browser = await chromium.connectOverCDP('http://127.0.0.1:' + port[1]);
      try {
        const page: Page | undefined = browser.contexts()[0].pages().find((candidate: Page): boolean => candidate.url() === pageUrl);
        if (page === undefined) {
          throw new Error(`CHAIN_FONT_REFUSED ${input.siteId} ${pageUrl}: opened browser page is missing`);
        }
        const session: CDPSession = await page.context().newCDPSession(page);
        await session.send('DOM.enable');
        await session.send('CSS.enable');
        const evidence = await renderedFontEvidence(page, session, input.packageDir, pkg.fonts);
        const violations: string[] = assessFontEvidence(pkg.fonts, evidence);
        if (violations.length > 0) {
          throw new Error(`CHAIN_FONT_REFUSED ${input.siteId} ${pageUrl}: ${violations.join('; ')}`);
        }
      } finally {
        await browser.close();
      }
    }
  } finally {
    await blepsis(['quit']);
  }
};

// The lighthouse report's browser version must be the Chromium the
// playwright-core lockfile pins (chain-recording-upkeep): the user agent
// carries only the major, so the check compares majors. A lighthouse that
// ignores CHROME_PATH is caught here, not trusted on intent.
export const assertLighthouseChromium = (
  recorded: LighthouseRecordedOutput,
  browserVersion: string
): void => {
  const expected = browserVersion.split('.')[0];
  for (const page of recorded.pages) {
    const major = /HeadlessChrome\/(\d+)\./.exec(page.user_agent ?? '')?.[1];
    if (major !== expected) {
      throw new Error(`CHAIN_CHROMIUM_MISMATCH: ${page.path} lighthouse ran ${page.user_agent ?? 'an unknown browser'} but playwright-core pins Chromium ${browserVersion}`);
    }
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
  const lighthouse = await collectLighthouseEvidence(siteRoot, config);
  assertLighthouseChromium(lighthouse, (await installedChromium()).browserVersion);
  writeJson(join(stateDir, siteId, 'lighthouse.json'), lighthouse);
  writeJson(join(stateDir, siteId, 'contrast.json'), await collectContrastEvidence(siteRoot, config));
  writeJson(join(stateDir, siteId, 'exiftool.json'), collectExiftoolEvidence(siteRoot));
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

// One manifest entry per chain site and package state (plan D1): site-1
// binds the original package in both passes, site-2 binds it in v1 only and
// site-2-repair binds the repaired package in v2. Keys come from the
// committed-source synth trees, so selection is render-independent and a
// state whose key still matches is replayed byte-identically — lighthouse
// and blepsis run only for the states whose key moved.
const CHAIN_STATES = ['site-1', 'site-2', 'site-2-repair'] as const;
const statePackageSpec = (state: (typeof CHAIN_STATES)[number]): Record<string, string> => ({
  'site-1': 'site-1',
  'site-2': state === 'site-2-repair' ? 'site-2-repair' : 'site-2'
});

const main = async (): Promise<void> => {
  const project = createTempProjectRoot('chain-evidence-capture-');
  const synthRoots: string[] = [];
  try {
    const ctx: Ctx = {
      runRoot: project.root,
      artifactRoot: join(project.root, 'seo/satellite-network', CHAIN_NETWORK_ID),
      controlRoot: join(project.root, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID),
      report: []
    };
    // lighthouse must run in the Chromium playwright-core pins, whatever
    // Chrome the machine carries (plan D6); the env rides the spawn env of
    // every audited tool run this process starts.
    let chromePath: string;
    try {
      chromePath = chromium.executablePath();
    } catch {
      const revision = (await installedChromium()).revision;
      throw new Error('CHAIN_CHROMIUM_MISSING: playwright-core Chromium revision ' + revision + ' is not installed; run: bunx playwright install chromium');
    }
    if (!existsSync(chromePath)) {
      const revision = (await installedChromium()).revision;
      throw new Error('CHAIN_CHROMIUM_MISSING: playwright-core Chromium revision ' + revision + ' is not installed; run: bunx playwright install chromium');
    }
    process.env.CHROME_PATH = chromePath;

    await execChainDisplayCopy(ctx);
    await execChainDesignPlan(ctx);
    execChainSiteDesign(ctx);
    execChainDesignCheck(ctx);

    const siteIds = chainConfigSites(ctx);
    const config = readJson<AuditConfig>(join(ctx.controlRoot, 'satellite-network-config.json'));

    // Key every state against its own committed-source tree before any
    // render; live states are the ones whose key the manifest does not hold.
    const keyByState: Record<string, string> = {};
    const inputsByState: Record<string, Record<string, string>> = {};
    for (const state of CHAIN_STATES) {
      const synthRoot = mkdtempSync(join(tmpdir(), 'chain-evidence-synth-'));
      synthRoots.push(synthRoot);
      const inputs = await synthesizeChainInputs(statePackageSpec(state), synthRoot);
      keyByState[state] = await evidenceKeyForSite(inputs, state === 'site-2-repair' ? 'site-2' : state);
      inputsByState[state] = inputs[state === 'site-2-repair' ? 'site-2' : state];
    }
    const manifestPath = join(EVIDENCE_DIR, 'manifest.json');
    const manifest = existsSync(manifestPath) ? readJson<ChainEvidenceManifest>(manifestPath) : null;
    const completeManifest: ChainEvidenceManifest | null = manifest === null ? null : {
      ...manifest,
      states: Object.fromEntries(Object.entries(manifest.states).filter(([, state]) =>
        state.passes.every((pass) => EVIDENCE_FILES.every((file) =>
          existsSync(join(EVIDENCE_DIR, pass, state.site_id, file))))))
    };
    const plan = planChainCapture(completeManifest, keyByState);
    console.log('capture plan: live=[' + plan.live.join(',') + '] replay=[' + plan.replay.join(',') + ']');
    const now = new Date().toISOString();
    if (plan.live.length === 0 && manifest !== null) {
      console.log('all states match the committed set; capture skipped');
      // Provenance can still drift (host tool versions): refresh only the
      // versions block and the run date, entries stay verbatim.
      writeJson(manifestPath, {
        ...manifest,
        captured_at: now,
        versions: {
          renderer: RENDERER_VERSION,
          lighthouse: await installedLighthouseVersion(),
          blepsis: await blepsisVersion(),
          chrome: await chromeVersion(),
          chromium: (await installedChromium()).revision
        }
      });
      return;
    }

    const stateForPass = (siteId: string, pass: 'v1' | 'v2'): string =>
      siteId === 'site-1' ? 'site-1' : pass === 'v1' ? 'site-2' : 'site-2-repair';
    const capturedAt: Record<string, string> = {};
    const passRuns: Array<{ pass: 'v1' | 'v2'; liveSites: string[] }> = [];
    const v1Live = siteIds.filter((siteId) => plan.live.includes(siteId === 'site-1' ? 'site-1' : 'site-2'));
    if (v1Live.length > 0) passRuns.push({ pass: 'v1', liveSites: v1Live });
    if (plan.live.includes('site-2-repair')) passRuns.push({ pass: 'v2', liveSites: ['site-2'] });
    for (const { pass, liveSites } of passRuns) {
      if (pass === 'v2') {
        const packageDst = join(chainRoot(ctx), 'site-2', '05-design-system', 'site-design');
        rmSync(packageDst, { recursive: true, force: true });
        cpSync(join(CHAIN_SITE_PACKAGES, 'site-2-repair'), packageDst, { recursive: true });
      }
      await chainRunBuild(ctx, 'live', pass, liveSites);
      await withChainRunRoot(ctx, async () => {
        for (const siteId of liveSites) {
          const state = stateForPass(siteId, pass);
          await collectSiteEvidence(ctx, config, join(EVIDENCE_DIR, pass), siteId);
          capturedAt[state] = now;
          console.log('captured ' + state + ' in ' + pass + '/' + siteId);
        }
      }, 'live');
      if (liveSites.includes('site-1')) {
        mkdirSync(join(EVIDENCE_DIR, 'v2', 'site-1'), { recursive: true });
        for (const file of EVIDENCE_FILES) {
          copyFileSync(join(EVIDENCE_DIR, 'v1', 'site-1', file), join(EVIDENCE_DIR, 'v2', 'site-1', file));
        }
      }
    }

    const passes: Record<(typeof CHAIN_STATES)[number], string[]> = {
      'site-1': ['v1', 'v2'],
      'site-2': ['v1'],
      'site-2-repair': ['v2']
    };
    const states: Record<string, ChainEvidenceState> = Object.fromEntries(CHAIN_STATES.map((state) => {
      const previous = manifest?.states[state];
      const entry: ChainEvidenceState = {
        site_id: state === 'site-2-repair' ? 'site-2' : state,
        inputs: inputsByState[state],
        evidence_key: keyByState[state],
        captured_at: capturedAt[state] ?? previous?.captured_at ?? now,
        passes: passes[state],
        ...(state === 'site-1' ? { reused_from: { v2: 'v1' } } : {})
      };
      return [state, entry];
    }));
    writeJson(manifestPath, {
      capture_command: 'bun run chain-evidence:capture',
      captured_at: now,
      versions: {
        renderer: RENDERER_VERSION,
        lighthouse: await installedLighthouseVersion(),
        blepsis: await blepsisVersion(),
        chrome: await chromeVersion(),
        chromium: (await installedChromium()).revision
      },
      states
    });
  } finally {
    for (const root of synthRoots) rmSync(root, { recursive: true, force: true });
    project.cleanup();
  }
};

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write('chain-evidence:capture failed: ' + String(error instanceof Error ? error.message : error) + '\n');
    process.exit(1);
  });
}
