#!/usr/bin/env bun
// measure-text-contrast.ts — WCAG text-contrast census over a published Astro dist.
// CLI: bun measure-text-contrast.ts <project-path> --dist-root <abs-path>
//      [--composition-maps-path <dir>] [--self-test]
// Serves dist_root over loopback, measures every text element at 360px and 1440px
// in light scheme (plus dark when emitted styles carry prefers-color-scheme: dark),
// and writes <project>/.text-contrast-report.json. Exit 1 when any finding has
// state fail; unresolved findings are reported but do not fail. dist_root errors
// print their named DIST_ROOT_* code and exit 1 with no rebuild and no fallback.

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { serveStatic, resolveStaticFile } from '../../_shared/libraries/static-http.mjs';
import { resolveInRepo } from '../../_shared/libraries/repo-paths';
import {
  parseColor,
  compositeColor,
  contrastRatio,
  isLargeText,
  type Rgba
} from '../../test-audit-satellite-network/scripts/contrast-core';

const require = createRequire(import.meta.url);
const { openRouteVerdicts } = require('../../_shared/libraries/route-verdicts/index.cjs') as typeof import('../../_shared/libraries/route-verdicts/index.cjs');
const distDir = require('../../dev-build-astro/scripts/lib/dist-dir.js') as {
  parseDistRoot: (argv: string[]) => { error?: { code: string; message: string }; distRoot?: string };
  assertDistRoot: (projectPath: string, distRoot: string) => { error?: { code: string; message: string }; distRoot?: string };
};

const REPORT_NAME = '.text-contrast-report.json';
const TRACE_DIR = '.text-contrast-traces';
const VIEWPORTS = [360, 1440] as const;
type Scheme = 'light' | 'dark';
const DEFAULT_PRODUCER = 'dev-build-astro';
const DARK_MEDIA_PATTERN = /prefers-color-scheme\s*:\s*dark/i;

interface CliArgs {
  projectPath: string | null;
  compositionMapsPath: string;
  selfTest: boolean;
}

interface BuildOrigin {
  routes?: unknown;
  build_id?: unknown;
}

interface LayerEvidence {
  selector: string;
  color: string;
  image: string;
  opacity: number;
  position: string;
}

interface ElementEvidence {
  selector: string;
  excerpt: string;
  foreground: string;
  fontSizePx: number;
  fontWeight: number;
  dataSection: string | null;
  ariaHidden: boolean;
  layers: LayerEvidence[];
  pseudoBackgrounds: string[];
}

interface LinkEvidence {
  selector: string;
  excerpt: string;
  color: string;
  textDecorationLine: string;
  blockColor: string;
  dataSection: string | null;
}

interface Finding {
  route: string;
  viewport: number;
  scheme: Scheme;
  selector: string;
  ratio?: number;
  threshold?: number;
  state: 'fail' | 'unresolved';
  reason?: string;
  excerpt: string;
  producer: string;
}

interface Report {
  gate: 'text-contrast';
  verdict: 'pass' | 'fail';
  ts: string;
  dist_root: string;
  report: { routes: string[]; viewports: number[]; schemes: Scheme[]; measured_elements: number; ran_routes: number; reused_routes: number };
  findings: Finding[];
  coverage_basis: {
    scope: 'census';
    surface: string;
    renditions: string[];
  };
}

function parseCliArgs(argv: string[]): CliArgs {
  const parsed: CliArgs = { projectPath: null, compositionMapsPath: '', selfTest: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--composition-maps-path') {
      parsed.compositionMapsPath = argv[index + 1] || '';
      index += 1;
    } else if (!arg.startsWith('--') && parsed.projectPath === null) {
      parsed.projectPath = arg;
    }
  }
  return parsed;
}

// In-page collector (ported from _shared/libraries/page-measure.mjs EXPR_CONTRAST's
// DOM walk, minus the childElementCount skip and the element cap): every element
// that carries a direct non-whitespace text node is measured, including text that
// sits next to child elements on a parent wrapper. Background evidence records
// each ancestor layer (including the element itself and <html>) so
// alpha compositing, gradient/image layers, low-opacity layers, and
// pseudo-element backgrounds can classify pass versus unresolved.
// Body-copy containers a text-inline link must sit inside for WCAG 1.4.1 to
// apply: the canonical link-style rule's :where(...) list minus `main`,
// which scopes the rule separately. Passed into collectLinkEvidence so the
// in-page function never closes over module state.
const LINK_CONTAINERS = 'p, td, th, dd, blockquote, figcaption';

function collectPageEvidence(): ElementEvidence[] {
  const skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'TITLE', 'META', 'LINK', 'BR', 'HR']);
  const selectorFor = (element: Element): string => {
    const base = element.id
      ? element.tagName.toLowerCase() + '#' + element.id
      : element.tagName.toLowerCase()
        + (typeof element.className === 'string' && element.className.trim()
          ? '.' + element.className.trim().split(/\s+/).join('.')
          : '');
    const parent = element.parentElement;
    if (!parent) return base;
    const siblings = [...parent.children].filter((child) => child.tagName === element.tagName);
    const index = siblings.indexOf(element) + 1;
    return base + ':nth-of-type(' + index + ')';
  };
  const directText = (element: Element): string => {
    let text = '';
    element.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) text += node.textContent;
    });
    return text.replace(/\s+/g, ' ').trim();
  };
  const pseudoBackground = (element: Element, pseudo: string): string | null => {
    const style = getComputedStyle(element, pseudo);
    if (style.backgroundImage !== 'none') return pseudo + ' background-image: ' + style.backgroundImage;
    if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent') {
      return pseudo + ' background-color: ' + style.backgroundColor;
    }
    return null;
  };
  const results: ElementEvidence[] = [];
  for (const element of document.querySelectorAll('body *')) {
    if (skip.has(element.tagName)) continue;
    const text = directText(element);
    if (!text) continue;
    const computed = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (computed.visibility === 'hidden' || computed.visibility === 'collapse' || computed.display === 'none') continue;
    const layers: LayerEvidence[] = [];
    const pseudoBackgrounds: string[] = [];
    let dataSection: string | null = null;
    let ariaHidden = false;
    for (let node: Element | null = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      layers.push({
        selector: selectorFor(node),
        color: style.backgroundColor,
        image: style.backgroundImage,
        opacity: Number.parseFloat(style.opacity),
        position: style.position
      });
      if (node.getAttribute('aria-hidden') === 'true') ariaHidden = true;
      for (const pseudo of ['::before', '::after']) {
        const hit = pseudoBackground(node, pseudo);
        if (hit !== null) pseudoBackgrounds.push(selectorFor(node) + ' ' + hit);
      }
      if (dataSection === null) {
        const section = node.getAttribute('data-section');
        if (section !== null && section !== '') dataSection = section;
      }
    }
    results.push({
      selector: selectorFor(element),
      excerpt: text.slice(0, 80),
      foreground: computed.color,
      fontSizePx: Number.parseFloat(computed.fontSize),
      fontWeight: Number.parseFloat(computed.fontWeight) || (computed.fontWeight === 'bold' ? 700 : 400),
      dataSection,
      ariaHidden,
      layers,
      pseudoBackgrounds
    });
  }
  return results;
}

// In-page collector for the WCAG 1.4.1 link finding: a text-inline `a[href]`
// inside `main` and inside a body-copy container (p, td, th, dd, blockquote,
// figcaption) is in scope. role="button", heading ancestors, and non-inline
// presentation (block display, painted background, drawn border) exclude a
// link because those carry their own affordance styling.
function collectLinkEvidence(containers: string): LinkEvidence[] {
  const selectorFor = (element: Element): string => {
    const base = element.id
      ? element.tagName.toLowerCase() + '#' + element.id
      : element.tagName.toLowerCase()
        + (typeof element.className === 'string' && element.className.trim()
          ? '.' + element.className.trim().split(/\s+/).join('.')
          : '');
    const parent = element.parentElement;
    if (!parent) return base;
    const siblings = [...parent.children].filter((child) => child.tagName === element.tagName);
    const index = siblings.indexOf(element) + 1;
    return base + ':nth-of-type(' + index + ')';
  };
  const backgroundAlpha = (value: string): number => {
    const match = value.match(/rgba\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*,\s*([\d.]+)\s*\)/);
    if (match) return Number.parseFloat(match[1]);
    return value === 'transparent' ? 0 : 1;
  };
  const results: LinkEvidence[] = [];
  for (const link of document.querySelectorAll('a[href]')) {
    if (link.closest('main') === null) continue;
    const container = link.closest(containers);
    if (container === null) continue;
    if (link.getAttribute('role') === 'button') continue;
    if (link.closest('h1, h2, h3, h4, h5, h6') !== null) continue;
    const computed = getComputedStyle(link);
    const rect = link.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (computed.visibility === 'hidden' || computed.visibility === 'collapse' || computed.display === 'none') continue;
    if (!computed.display.startsWith('inline')) continue;
    if (backgroundAlpha(computed.backgroundColor) > 0) continue;
    const borderStyles = [computed.borderTopStyle, computed.borderRightStyle, computed.borderBottomStyle, computed.borderLeftStyle];
    if (borderStyles.some((style) => style !== 'none' && style !== 'hidden')) continue;
    let dataSection: string | null = null;
    for (let node: Element | null = link; node; node = node.parentElement) {
      const section = node.getAttribute('data-section');
      if (section !== null && section !== '') { dataSection = section; break; }
    }
    results.push({
      selector: selectorFor(link),
      excerpt: (link.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80),
      color: computed.color,
      textDecorationLine: computed.textDecorationLine,
      blockColor: getComputedStyle(container).color,
      dataSection
    });
  }
  return results;
}

function cssRgba(color: Rgba): string {
  return 'rgba(' + Math.round(color.red) + ',' + Math.round(color.green) + ',' + Math.round(color.blue) + ',' + Number(color.alpha.toFixed(4)) + ')';
}

function resolveBackground(evidence: ElementEvidence): { color?: Rgba; reason?: string } {
  if (evidence.pseudoBackgrounds.length > 0) {
    return { reason: 'pseudo-element background: ' + evidence.pseudoBackgrounds.join('; ') };
  }
  const opacityLayer: LayerEvidence | undefined = evidence.layers.find((layer) => layer.opacity < 1);
  if (opacityLayer !== undefined) {
    return { reason: 'opacity ' + opacityLayer.opacity + ' layer at ' + opacityLayer.selector };
  }
  if (evidence.ariaHidden) {
    return { reason: 'aria-hidden: decorative unless reviewed' };
  }
  const layers: Rgba[] = [];
  for (const layer of evidence.layers) {
    if (layer.image !== 'none') {
      return { reason: 'background image or gradient at ' + layer.selector + ': ' + layer.image.slice(0, 120) };
    }
    let color: Rgba;
    try {
      color = parseColor(layer.color);
    } catch (error) {
      return { reason: error instanceof Error ? error.message : String(error) };
    }
    layers.push(color);
    if (color.alpha === 1) break;
    if (layer.position === 'absolute' || layer.position === 'fixed' || layer.position === 'sticky') {
      return { reason: 'out-of-flow overlay' };
    }
  }
  const base: Rgba = { red: 255, green: 255, blue: 255, alpha: 1 };
  return { color: layers.reverse().reduce((background, layer) => compositeColor(layer, background), base) };
}

function evaluateElement(evidence: ElementEvidence): { ratio: number; threshold: number } | { reason: string } {
  const background = resolveBackground(evidence);
  if (background.color === undefined) return { reason: background.reason ?? 'unresolved background' };
  let foreground: Rgba;
  try {
    foreground = compositeColor(parseColor(evidence.foreground), background.color);
  } catch (error) {
    return { reason: error instanceof Error ? error.message : String(error) };
  }
  const threshold = isLargeText(evidence.fontSizePx, evidence.fontWeight) ? 3 : 4.5;
  return { ratio: Number(contrastRatio(foreground, background.color).toFixed(3)), threshold };
}

function normalizeRoute(pathname: string): string {
  const withSlash = pathname.startsWith('/') ? pathname : '/' + pathname;
  return withSlash;
}

function collectRoutes(distRoot: string, origin: BuildOrigin | null): string[] {
  if (origin !== null && Array.isArray(origin.routes) && origin.routes.every((route) => typeof route === 'string')) {
    return [...new Set((origin.routes as string[]).map(normalizeRoute))].sort();
  }
  const routes: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name === 'index.html') {
        const relative = path.relative(distRoot, dir).split(path.sep).join('/');
        routes.push(relative === '' ? '/' : '/' + relative + '/');
      }
    }
  };
  walk(distRoot);
  return [...new Set(routes)].sort();
}

// The dist file the server returns for a route, relative to distRoot, or null
// when none matches (never reused). resolveStaticFile mirrors serveStatic, so
// /404.html and /404 both resolve to the served bytes (correction C3).
function servedFileRel(distRoot: string, route: string): string | null {
  const served = resolveStaticFile(distRoot, route);
  if (served === null || !served.startsWith(path.resolve(distRoot) + path.sep)) return null;
  return path.relative(distRoot, served).split(path.sep).join('/');
}

// What a passing route contributes to the report: its element count and its
// non-failing (unresolved) findings.
interface RoutePass {
  measured_elements: number;
  findings: Finding[];
}

// Dist bytes determine reuse eligibility, but each requested URL has its own result.
type FilePasses = Partial<Record<string, RoutePass>>;

function emittedSchemes(distRoot: string): Scheme[] {
  let dark = false;
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (dark) return;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && (entry.name.endsWith('.css') || entry.name.endsWith('.html'))) {
        if (DARK_MEDIA_PATTERN.test(fs.readFileSync(full, 'utf8'))) dark = true;
      }
    }
  };
  walk(distRoot);
  return dark ? ['light', 'dark'] : ['light'];
}

interface CompositionRecord {
  route: string;
  components: Map<string, string>;
}

const COMPONENT_PREFIXES = ['comp-section-', 'comp-block-', 'comp-'] as const;

function dataSectionRoot(componentId: string): string {
  for (const prefix of COMPONENT_PREFIXES) {
    if (componentId.startsWith(prefix)) return componentId.slice(prefix.length);
  }
  return componentId;
}

function readCompositionRecord(filePath: string, originRoute: string): CompositionRecord | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const record = parsed as { page?: unknown; sections?: unknown };
  const route = typeof record.page === 'string' && record.page !== '' ? normalizeRoute(record.page) : originRoute;
  const components = new Map<string, string>();
  if (Array.isArray(record.sections)) {
    for (const section of record.sections) {
      if (section === null || typeof section !== 'object') continue;
      const component = (section as { component?: unknown }).component;
      if (typeof component === 'string' && component !== '') {
        components.set(dataSectionRoot(component), component);
      }
    }
  }
  return { route, components };
}

function compositionRecordsForDir(dir: string): CompositionRecord[] {
  const records: CompositionRecord[] = [];
  for (const bucket of ['custom', 'templates']) {
    const bucketDir = path.join(dir, bucket);
    if (!fs.existsSync(bucketDir) || !fs.statSync(bucketDir).isDirectory()) continue;
    for (const entry of fs.readdirSync(bucketDir).filter((name) => name.endsWith('.json')).sort()) {
      const slug = entry.slice(0, -'.json'.length);
      const record = readCompositionRecord(path.join(bucketDir, entry), '/' + slug);
      if (record !== null) records.push(record);
    }
  }
  return records;
}

function listDirs(dir: string): string[] {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(dir, entry.name))
    .sort();
}

// Conventional path: .spec/workspaces/[workspace]/deliverables/design/compositions/[project]/
// is the design-create-compositions produces pattern; each project dir is a
// composition-maps directory (custom/ + templates/ JSON buckets).
function discoverCompositionDirs(inputPath: string): string[] {
  if (inputPath !== '') {
    return fs.existsSync(inputPath) ? [inputPath] : [];
  }
  return listDirs(resolveInRepo('.spec', 'workspaces'))
    .flatMap((workspace) => listDirs(path.join(workspace, 'deliverables', 'design', 'compositions')));
}

function resolveProducer(records: CompositionRecord[], route: string, dataSection: string | null): string {
  const record = records.find((candidate) => candidate.route === route);
  if (record === undefined || dataSection === null) return DEFAULT_PRODUCER;
  return record.components.get(dataSection) ?? DEFAULT_PRODUCER;
}

interface ChromiumLike {
  launch(options: Record<string, unknown>): Promise<BrowserLike>;
}
interface BrowserLike {
  newContext(options: Record<string, unknown>): Promise<ContextLike>;
  close(): Promise<void>;
}
interface ContextLike {
  tracing: { start(options: Record<string, unknown>): Promise<void>; stop(options?: Record<string, unknown>): Promise<void> };
  newPage(): Promise<PageLike>;
  close(): Promise<void>;
}
interface PageLike {
  goto(url: string, options: Record<string, unknown>): Promise<unknown>;
  evaluate<T>(fn: () => T): Promise<T>;
  evaluate<T>(fn: (arg: string) => T, arg: string): Promise<T>;
}

async function measure(projectPath: string, distRoot: string, compositionDirs: string[]): Promise<{ exitCode: number; reportPath: string; report: Report }> {
  const originRaw = fs.existsSync(path.join(distRoot, '.build-origin.json'))
    ? JSON.parse(fs.readFileSync(path.join(distRoot, '.build-origin.json'), 'utf8'))
    : null;
  const origin: BuildOrigin | null = originRaw !== null && typeof originRaw === 'object' && !Array.isArray(originRaw) ? originRaw : null;
  const routes = collectRoutes(distRoot, origin);
  const schemes = emittedSchemes(distRoot);
  const compositionRecords = compositionDirs.flatMap(compositionRecordsForDir);

  // A route keeps its stored pass while its HTML, the shared dist outputs,
  // this checker's files and its settings (composition attribution included)
  // are unchanged.
  const verdicts = openRouteVerdicts<FilePasses>({
    checker: 'text-contrast',
    projectPath,
    distRoot,
    dependsOn: [
      import.meta.path,
      require.resolve('../../test-audit-satellite-network/scripts/contrast-core'),
      require.resolve('../../_shared/schemas/semantic-carrier-contract'),
      require.resolve('../../_shared/libraries/static-http.mjs'),
      require.resolve('../../_shared/libraries/browser-owner/index.mjs'),
      require.resolve('../../_shared/libraries/browser-owner/reaper.mjs'),
      require.resolve('../../_shared/libraries/repo-paths'),
      require.resolve('../../dev-build-astro/scripts/lib/dist-dir.js'),
      path.resolve(import.meta.dir, '..', '..', '..', '..', 'integrations', 'lens', 'mockup-types.ts')
    ],
    settings: {
      viewports: VIEWPORTS,
      schemes,
      playwright: require('@playwright/test/package.json').version,
      compositions: compositionRecords.map((record) => [record.route, [...record.components]])
    }
  });
  const servedFiles = new Map<string, string>();
  const nextPasses = new Map<string, FilePasses>();
  const reusedPasses = new Map<string, RoutePass>();
  for (const route of routes) {
    const rel = servedFileRel(distRoot, route);
    if (rel === null) continue;
    servedFiles.set(route, rel);
    const stored = verdicts.reused(rel);
    if (stored === undefined || stored === null) continue;

    // Save only the passes for URLs still in this run's census.
    const filePasses: FilePasses = nextPasses.get(rel) ?? {};
    nextPasses.set(rel, filePasses);
    const pass = stored[route];
    if (pass !== undefined) {
      filePasses[route] = pass;
      reusedPasses.set(route, pass);
    }
  }
  const toRun = routes.filter((route) => !reusedPasses.has(route));
  const ranElements = new Map<string, number>();

  const { chromium } = (await import('@playwright/test')) as unknown as { chromium: ChromiumLike };
  const { launchTestBrowser } = await import('../../_shared/libraries/browser-owner/index.mjs');
  const server = await serveStatic(distRoot, null);
  const browser = await launchTestBrowser(chromium, { headless: true } as Record<string, unknown>);
  const findings: Finding[] = [];
  let measuredElements = 0;
  try {
    for (const viewportWidth of VIEWPORTS) {
      for (const scheme of schemes) {
        const context = await browser.newContext({
          viewport: { width: viewportWidth, height: 900 },
          colorScheme: scheme,
          video: 'off'
        });
        await context.tracing.start({ screenshots: true, snapshots: true });
        try {
          const page = await context.newPage();
          for (const route of toRun) {
            await page.goto(server.origin + route, { waitUntil: 'load' });
            const evidence = await page.evaluate(collectPageEvidence);
            const linkEvidence = await page.evaluate(collectLinkEvidence, LINK_CONTAINERS);
            measuredElements += evidence.length;
            ranElements.set(route, (ranElements.get(route) ?? 0) + evidence.length);
            for (const element of evidence) {
              const evaluated = evaluateElement(element);
              const producer = resolveProducer(compositionRecords, route, element.dataSection);
              if ('reason' in evaluated) {
                findings.push({
                  route, viewport: viewportWidth, scheme,
                  selector: element.selector, state: 'unresolved', reason: evaluated.reason,
                  excerpt: element.excerpt, producer
                });
              } else if (evaluated.ratio < evaluated.threshold) {
                findings.push({
                  route, viewport: viewportWidth, scheme,
                  selector: element.selector, ratio: evaluated.ratio, threshold: evaluated.threshold,
                  state: 'fail', excerpt: element.excerpt, producer
                });
              }
            }
            for (const link of linkEvidence) {
              const producer = resolveProducer(compositionRecords, route, link.dataSection);
              const fail = (reason: string, ratio?: number): Finding => ({
                route, viewport: viewportWidth, scheme,
                selector: link.selector, ratio, threshold: 3,
                state: 'fail', reason, excerpt: link.excerpt, producer
              });
              let linkColor: Rgba;
              let blockColor: Rgba;
              try {
                linkColor = parseColor(link.color);
                blockColor = parseColor(link.blockColor);
              } catch (error) {
                findings.push({
                  route, viewport: viewportWidth, scheme,
                  selector: link.selector, state: 'unresolved',
                  reason: error instanceof Error ? error.message : String(error),
                  excerpt: link.excerpt, producer
                });
                continue;
              }
              const rawRatio = contrastRatio(linkColor, blockColor);
              if (!link.textDecorationLine.includes('underline') && rawRatio < 3) {
                findings.push(fail('WCAG 1.4.1: body link lacks underline and contrasts ' + rawRatio.toFixed(4) + ':1 (< 3:1) against its block text', rawRatio));
              }
            }
          }
        } finally {
          if (findings.some((finding) => finding.state === 'fail' && finding.viewport === viewportWidth && finding.scheme === scheme)) {
            const traceDir = path.join(projectPath, TRACE_DIR);
            fs.mkdirSync(traceDir, { recursive: true });
            await context.tracing.stop({ path: path.join(traceDir, 'trace-' + viewportWidth + '-' + scheme + '.zip') });
          } else {
            await context.tracing.stop();
          }
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }

  for (const route of toRun) {
    const rel = servedFiles.get(route);
    const routeFindings = findings.filter((finding) => finding.route === route);
    if (rel !== undefined && !routeFindings.some((finding) => finding.state === 'fail')) {
      const filePasses: FilePasses = nextPasses.get(rel) ?? {};
      filePasses[route] = { measured_elements: ranElements.get(route) ?? 0, findings: routeFindings };
      nextPasses.set(rel, filePasses);
    }
  }
  for (const [rel, passes] of nextPasses) verdicts.pass(rel, passes);
  verdicts.save();
  for (const pass of reusedPasses.values()) {
    measuredElements += pass.measured_elements;
    findings.push(...pass.findings);
  }

  const report: Report = {
    gate: 'text-contrast',
    verdict: findings.some((finding) => finding.state === 'fail') ? 'fail' : 'pass',
    ts: new Date().toISOString(),
    dist_root: distRoot,
    report: { routes, viewports: [...VIEWPORTS], schemes, measured_elements: measuredElements, ran_routes: toRun.length, reused_routes: reusedPasses.size },
    findings,
    coverage_basis: {
      scope: 'census',
      surface: 'every built HTML route, every rendered text element',
      renditions: schemes.flatMap((scheme) => VIEWPORTS.map((viewport) => scheme + ' scheme at ' + viewport + 'px viewport'))
    }
  };
  const reportPath = path.join(projectPath, REPORT_NAME);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  return { exitCode: report.verdict === 'fail' ? 1 : 0, reportPath, report };
}

async function run(argv: string[]): Promise<number> {
  const args = parseCliArgs(argv);
  const parsedDistRoot = distDir.parseDistRoot(argv);
  if (parsedDistRoot.error !== undefined) {
    console.error(parsedDistRoot.error.code + ': ' + parsedDistRoot.error.message);
    return 1;
  }
  const projectPath = path.resolve(args.projectPath ?? '.');
  const asserted = distDir.assertDistRoot(projectPath, parsedDistRoot.distRoot!);
  if (asserted.error !== undefined) {
    console.error(asserted.error.code + ': ' + asserted.error.message);
    return 1;
  }
  const compositionDirs = discoverCompositionDirs(args.compositionMapsPath !== '' ? path.resolve(args.compositionMapsPath) : '');
  const result = await measure(projectPath, asserted.distRoot!, compositionDirs);
  console.log('report: ' + result.reportPath);
  console.log('verdict: ' + result.report.verdict + ' (' + result.report.findings.length + ' findings, '
    + result.report.report.measured_elements + ' elements across ' + result.report.report.routes.length + ' routes; ran '
    + result.report.report.ran_routes + ', reused ' + result.report.report.reused_routes + ')');
  return result.exitCode;
}

// ---------------------------------------------------------------------------
// --self-test: named DIST_ROOT_* negatives plus a synthetic dist fixture that
// exercises the pass/fail/unresolved collector branches. Runs the real pipeline
// in-process; only fixture roots are tmpdir copies so nothing writes into the
// repo tree.
// ---------------------------------------------------------------------------

interface SelfTestRun {
  code: number;
  stderr: string;
  stdout: string;
}

async function captureRun(argv: string[]): Promise<SelfTestRun> {
  const stderr: string[] = [];
  const stdout: string[] = [];
  const errorSpy = console.error;
  const logSpy = console.log;
  console.error = (...values: unknown[]) => { stderr.push(values.map(String).join(' ')); };
  console.log = (...values: unknown[]) => { stdout.push(values.map(String).join(' ')); };
  try {
    const code = await run(argv);
    return { code, stderr: stderr.join('\n'), stdout: stdout.join('\n') };
  } finally {
    console.error = errorSpy;
    console.log = logSpy;
  }
}

function writeFile(dir: string, name: string, bytes: string): string {
  const filePath = path.join(dir, name);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, bytes);
  return filePath;
}

function copyDir(source: string, target: string): void {
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

const FIXTURE_DIST = path.join(import.meta.dir, 'fixtures', 'text-contrast', 'mixed', 'dist');
const FIXTURE_MAPS = path.join(import.meta.dir, 'fixtures', 'text-contrast', 'mixed', 'composition-maps');
const FIXTURE_DIST_UNRESOLVED = path.join(import.meta.dir, 'fixtures', 'text-contrast', 'unresolved-only', 'dist');
const FIXTURE_DIST_OVERLAY = path.join(import.meta.dir, 'fixtures', 'text-contrast', 'overlay', 'dist');

const ORIGIN = {
  site: 'https://example.com',
  base: '/',
  built_root: 'dist',
  build_id: 'self-test-build',
  built_at: '2026-01-01T00:00:00.000Z',
  routes: ['/']
};

function expectCase(name: string, condition: boolean, detail: string): number {
  if (condition) {
    process.stdout.write('[PASS] ' + name + '\n');
    return 0;
  }
  process.stdout.write('[FAIL] ' + name + ': ' + detail + '\n');
  return 1;
}

async function selfTest(): Promise<number> {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'text-contrast-selftest-'));
  let failures = 0;
  try {
    const projectDir = path.join(tmp, 'project');
    fs.mkdirSync(projectDir, { recursive: true });
    writeFile(projectDir, '.build-published.json', JSON.stringify(ORIGIN) + '\n');

    const distOk = path.join(tmp, 'dist-ok');
    copyDir(FIXTURE_DIST, distOk);

    const negativeCases: Array<[string, string[], string]> = [
      ['missing-flag', [projectDir], 'DIST_ROOT_MISSING'],
      ['legacy-flag', [projectDir, '--dist-dir', distOk], 'DIST_ROOT_LEGACY_FLAG'],
      ['nonexistent-dir', [projectDir, '--dist-root', path.join(tmp, 'absent')], 'DIST_ROOT_NOT_FOUND'],
      ['file-path', [projectDir, '--dist-root', writeFile(tmp, 'a-file.txt', 'x')], 'DIST_ROOT_NOT_DIRECTORY'],
      ['empty-dir', [projectDir, '--dist-root', (() => { const d = path.join(tmp, 'empty'); fs.mkdirSync(d, { recursive: true }); return d; })()], 'DIST_ROOT_EMPTY']
    ];
    for (const [name, argv, code] of negativeCases) {
      const result = await captureRun(argv);
      failures += expectCase('dist-root/' + name,
        result.code === 1 && result.stderr.includes(code),
        'exit ' + result.code + ', stderr ' + JSON.stringify(result.stderr.slice(0, 200)));
    }

    const foreignProject = path.join(tmp, 'project-foreign');
    fs.mkdirSync(foreignProject, { recursive: true });
    writeFile(foreignProject, '.build-published.json', JSON.stringify({ ...ORIGIN, build_id: 'other-build' }) + '\n');
    const foreignResult = await captureRun([foreignProject, '--dist-root', distOk]);
    failures += expectCase('dist-root/populated-foreign-build',
      foreignResult.code === 1 && foreignResult.stderr.includes('DIST_ROOT_FOREIGN_BUILD'),
      'exit ' + foreignResult.code + ', stderr ' + JSON.stringify(foreignResult.stderr.slice(0, 200)));

    const mixed = await captureRun([projectDir, '--dist-root', distOk, '--composition-maps-path', FIXTURE_MAPS]);
    const mixedReport = JSON.parse(fs.readFileSync(path.join(projectDir, REPORT_NAME), 'utf8')) as Report;
    const fails = mixedReport.findings.filter((finding) => finding.state === 'fail');
    const unresolved = mixedReport.findings.filter((finding) => finding.state === 'unresolved');
    failures += expectCase('collector/mixed-exit',
      mixed.code === 1 && mixedReport.verdict === 'fail', 'exit ' + mixed.code);
    failures += expectCase('collector/mixed-fail-finding',
      fails.length >= 4 && fails.every((finding) => finding.selector.includes('.dim')
        && typeof finding.ratio === 'number' && finding.threshold === 4.5
        && finding.producer === 'comp-section-hero'),
      JSON.stringify(fails.slice(0, 3)));
    failures += expectCase('collector/mixed-unresolved-gradient',
      unresolved.some((finding) => finding.reason !== undefined && finding.reason.includes('gradient')
        && finding.producer === 'comp-section-hero'),
      JSON.stringify(unresolved.slice(0, 3)));
    failures += expectCase('collector/mixed-unresolved-pseudo',
      unresolved.some((finding) => finding.reason !== undefined && finding.reason.includes('pseudo-element')
        && finding.producer === DEFAULT_PRODUCER),
      JSON.stringify(unresolved.slice(0, 3)));
    failures += expectCase('collector/mixed-pass-branch',
      mixedReport.report.measured_elements >= 5
        && fails.length + unresolved.length < mixedReport.report.measured_elements,
      'measured ' + mixedReport.report.measured_elements);
    failures += expectCase('collector/mixed-schemes',
      mixedReport.report.schemes.join(',') === 'light,dark', JSON.stringify(mixedReport.report.schemes));
    failures += expectCase('collector/mixed-large-text',
      fails.every((finding) => !(finding.selector.includes('.lede'))),
      'large-text element should pass at 3:1');

    const unresolvedProject = path.join(tmp, 'project-unresolved');
    fs.mkdirSync(unresolvedProject, { recursive: true });
    writeFile(unresolvedProject, '.build-published.json', JSON.stringify({ ...ORIGIN, build_id: 'self-test-build' }) + '\n');
    const unresolvedDist = path.join(tmp, 'dist-unresolved');
    copyDir(FIXTURE_DIST_UNRESOLVED, unresolvedDist);
    const unresolvedRun = await captureRun([unresolvedProject, '--dist-root', unresolvedDist]);
    const unresolvedReport = JSON.parse(fs.readFileSync(path.join(unresolvedProject, REPORT_NAME), 'utf8')) as Report;
    failures += expectCase('collector/unresolved-only',
      unresolvedRun.code === 0 && unresolvedReport.verdict === 'pass'
        && unresolvedReport.findings.length > 0
        && unresolvedReport.findings.every((finding) => finding.state === 'unresolved')
        && unresolvedReport.report.schemes.join(',') === 'light',
      'exit ' + unresolvedRun.code + ', findings ' + JSON.stringify(unresolvedReport.findings.slice(0, 2)));

    const rootProject = path.join(tmp, 'project-root-background');
    const rootDist = path.join(rootProject, 'built');
    writeFile(rootProject, '.build-published.json', JSON.stringify(ORIGIN));
    writeFile(rootDist, '.build-origin.json', JSON.stringify(ORIGIN));
    writeFile(rootDist, 'index.html', '<!doctype html><html style="background:#000;color:#000"><body><p>Root background contrast</p></body></html>');
    const rootRun = await captureRun([rootProject, '--dist-root', rootDist]);
    const rootReport = JSON.parse(fs.readFileSync(path.join(rootProject, REPORT_NAME), 'utf8')) as Report;
    failures += expectCase('collector/root-background',
      rootRun.code === 1 && rootReport.findings.length === VIEWPORTS.length
        && rootReport.findings.every((finding) => finding.state === 'fail' && finding.ratio === 1),
      'exit ' + rootRun.code + ', findings ' + JSON.stringify(rootReport.findings));

    const opacityProject = path.join(tmp, 'project-ancestor-opacity');
    const opacityDist = path.join(opacityProject, 'built');
    writeFile(opacityProject, '.build-published.json', JSON.stringify(ORIGIN));
    writeFile(opacityDist, '.build-origin.json', JSON.stringify(ORIGIN));
    writeFile(opacityDist, 'index.html', '<!doctype html><html><body style="background:white"><div style="opacity:.1"><p style="background:white;color:black">Ancestor opacity contrast</p></div></body></html>');
    const opacityRun = await captureRun([opacityProject, '--dist-root', opacityDist]);
    const opacityReport = JSON.parse(fs.readFileSync(path.join(opacityProject, REPORT_NAME), 'utf8')) as Report;
    failures += expectCase('collector/ancestor-opacity',
      opacityRun.code === 0 && opacityReport.findings.length === VIEWPORTS.length
        && opacityReport.findings.every((finding) => finding.state === 'unresolved' && finding.reason?.includes('opacity')),
      'exit ' + opacityRun.code + ', findings ' + JSON.stringify(opacityReport.findings));

    const overlayProject = path.join(tmp, 'project-overlay');
    fs.mkdirSync(overlayProject, { recursive: true });
    writeFile(overlayProject, '.build-published.json', JSON.stringify(ORIGIN));
    const overlayDist = path.join(tmp, 'dist-overlay');
    copyDir(FIXTURE_DIST_OVERLAY, overlayDist);
    const overlayRun = await captureRun([overlayProject, '--dist-root', overlayDist]);
    const overlayReport = JSON.parse(fs.readFileSync(path.join(overlayProject, REPORT_NAME), 'utf8')) as Report;
    failures += expectCase('collector/overlay-exit',
      overlayRun.code === 1 && overlayReport.verdict === 'fail',
      'exit ' + overlayRun.code);
    const overlayHits = (prefix: string): Finding[] =>
      overlayReport.findings.filter((finding) => finding.excerpt.startsWith(prefix));
    failures += expectCase('collector/overlay-out-of-flow',
      ['Absolute header copy', 'Fixed header copy', 'Sticky header copy'].every((prefix) => {
        const hits = overlayHits(prefix);
        return hits.length === VIEWPORTS.length
          && hits.every((finding) => finding.state === 'unresolved' && finding.reason === 'out-of-flow overlay')
          && new Set(hits.map((finding) => finding.viewport)).size === VIEWPORTS.length;
      }),
      JSON.stringify(overlayReport.findings.slice(0, 6)));
    const overlayDimHits = overlayHits('Dim copy on opaque');
    failures += expectCase('collector/overlay-opaque-scores',
      overlayHits('Opaque absolute header').length === 0
        && overlayHits('Dark sibling section').length === 0
        && overlayDimHits.length === VIEWPORTS.length
        && overlayDimHits.every((finding) => finding.state === 'fail'
          && typeof finding.ratio === 'number' && finding.ratio < (finding.threshold ?? 0)),
      JSON.stringify(overlayReport.findings.slice(0, 6)));
    failures += expectCase('collector/overlay-aria-hidden',
      overlayHits('Decorative word').length === VIEWPORTS.length
        && overlayHits('Decorative word')
          .every((finding) => finding.state === 'unresolved'
            && finding.reason === 'aria-hidden: decorative unless reviewed'),
      JSON.stringify(overlayReport.findings.slice(0, 6)));
    failures += expectCase('collector/overlay-measured-count',
      overlayReport.report.measured_elements === 18
        && overlayReport.findings.length === 10
        && overlayReport.report.schemes.join(',') === 'light',
      'measured ' + overlayReport.report.measured_elements
        + ', findings ' + overlayReport.findings.length);

    if (failures === 0) process.stdout.write('[PASS] text-contrast self-test verified\n');
    return failures === 0 ? 0 : 1;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const argv = process.argv.slice(2);
if (parseCliArgs(argv).selfTest) {
  selfTest()
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack ?? error.message : String(error));
      process.exit(1);
    });
} else {
  run(argv)
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack ?? error.message : String(error));
      process.exit(1);
    });
}
