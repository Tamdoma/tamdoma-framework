#!/usr/bin/env bun
/**
 * CHECK HOMEPAGE CONTRAST - runs the audited build's rendered-contrast leg
 * for one site (operator direction 2026-10-24: the design session gets
 * feedback, not a new rule).
 *
 * Steps, mirroring checkRenderedContrast in test-audit-satellite-network's
 * audit-core.ts:
 *   0. static palette-pair check over the design manifest's palette (or
 *      tokens.yaml when no design exists): the frozen render bundles halt
 *      SEMANTIC_CONTRAST on scheme/surface/role pairs below 4.5 while the
 *      dev-source stylesheet skips that assertion (G21's light/base/inverse);
 *   1. unless --dist is given, render the site through the real pipeline
 *      (run-sites.ts --dev-source --sites <site>, no build record);
 *   2. assert the emitted CSS's scheme emission matches tokens.yaml;
 *   3. run the static semantic-carrier check over the audit's sampled page
 *      set (sampledPageFiles: home + one per page kind + deterministic
 *      extras) — interior routes halted G22's site-2 audit on
 *      leak-detection-services while the homepage alone passed;
 *   4. serve dist over HTTP, extract text style evidence per sampled route
 *      and scheme through blepsis --color-scheme, evaluate it, print
 *      findings.
 *
 * Usage: bun check-homepage-contrast.ts --network <id> --site <id>
 *        bun check-homepage-contrast.ts --dist <dir> --tokens <tokens.yaml>
 *
 * Exit 0: pass. Exit 1: contrast findings or a build-time design halt (the
 * session fixes its CSS). Exit 3: infrastructure failure (blepsis, server,
 * unreadable tokens) — the caller falls back to the audited build.
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawn, spawnSync } from 'child_process';
import { load as loadYaml } from 'js-yaml';
import {
  contrastRatio,
  evaluateTextStyleEvidence,
  parseContrastTokens,
  schemePasses,
  validateStaticSemanticCarrier,
  type ContrastFinding,
  type ContrastTokenModel,
  type Rgba,
  type SurfaceRole,
  type TextStyleEvidence,
} from '../../skills/test-audit-satellite-network/scripts/contrast-core';
import { sampledPageFiles, type AuditConfig } from '../../skills/test-audit-satellite-network/scripts/audit-core';
import { distRoute } from '../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { networkConfigPath } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { serveStatic } from '../../skills/_shared/libraries/static-http.mjs';

// The script lives at <repo>/.claude/workflow/scripts/, so the root is fixed
// by its own location — never git rev-parse (a session's cwd is the consumer
// copy, and rev-parse could walk up to the real repo).

interface CliArgs { network?: string; site?: string; dist?: string; tokens?: string }

function parseArgs(argv: string[]): CliArgs {
  const out: CliArgs = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = (): string => {
      const value = argv[++index];
      if (value === undefined) usage();
      return value;
    };
    if (arg === '--network') out.network = next();
    else if (arg === '--site') out.site = next();
    else if (arg === '--dist') out.dist = next();
    else if (arg === '--tokens') out.tokens = next();
    else usage();
  }
  if (out.dist === undefined && (out.network === undefined || out.site === undefined)) usage();
  return out;
}

function usage(): never {
  console.error('usage: check-homepage-contrast.ts --network <id> --site <id> | --dist <dir> --tokens <tokens.yaml>');
  process.exit(2);
}

class InfraError extends Error {}

const ROOT: string = path.resolve(__dirname, '../../..');

function printFindings(findings: (ContrastFinding & { route?: string; scheme?: string })[]): void {
  process.stdout.write(JSON.stringify({ findings }, null, 2) + '\n');
}

// Leg 0, static palette pairs: the frozen render bundles halt SEMANTIC_
// CONTRAST on every scheme/surface/role pair below 4.5, but the dev-source
// stylesheet (templates/styles.ts) skips that assertion — the G21 audited
// build died on light/base/inverse the session's own check never saw. The
// palette of record for a designed site is homepage-design/manifest.json's
// palette (the build regenerates tokens.yaml from it); without a design,
// tokens.yaml stands. Mirrors the bundle's flat 4.5 rule.
export function palettePairFindings(model: ContrastTokenModel): ContrastFinding[] {
  const findings: ContrastFinding[] = [];
  for (const scheme of Object.keys(model.schemes)) {
    const tokens = model.schemes[scheme as keyof typeof model.schemes];
    if (tokens === undefined) continue;
    for (const [surface, background] of Object.entries(tokens.surfaces) as [SurfaceRole, Rgba][]) {
      for (const [role, foreground] of Object.entries(tokens.foregroundBySurface[surface] ?? {}) as [string, Rgba][]) {
        const ratio = Math.round(contrastRatio(foreground, background) * 100) / 100;
        if (ratio < 4.5) {
          findings.push({
            selector: 'semantic.colors.' + scheme + '.surface_foreground.' + surface + '.' + role,
            excerpt: scheme + '/' + surface + '/' + role,
            foreground: role,
            background: 'surface.' + surface,
            measuredRatio: ratio,
            requiredRatio: 4.5,
          });
        }
      }
    }
  }
  return findings;
}

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));
  const root = ROOT;
  let siteRoot = '';
  let dist = '';
  let tokenPath = '';
  if (args.dist !== undefined) {
    dist = path.resolve(args.dist);
    if (args.tokens === undefined) usage();
    tokenPath = path.resolve(args.tokens);
  } else {
    siteRoot = path.join(root, 'seo', 'satellite-network', args.network as string, args.site as string);
    tokenPath = path.join(siteRoot, '05-design-system', 'tokens.yaml');
    const build = spawnSync(
      'bun',
      [path.join(root, '.claude/skills/dev-render-satellite/scripts/run-sites.ts'), '--network', args.network as string, '--sites', args.site as string, '--dev-source'],
      { cwd: root, encoding: 'utf8' },
    );
    if (build.status !== 0) {
      const err = String(build.stderr ?? '');
      if (/HALT (SEMANTIC_CONTRAST|NETWORK_BUILD_FAILED|TOKEN_)/.test(err)) {
        // A design-halt the session can fix: print the halt as one finding set.
        process.stderr.write(err.slice(0, 4000) + '\n');
        return 1;
      }
      throw new InfraError('dev-source render failed (exit ' + build.status + '): ' + err.slice(0, 2000));
    }
    dist = path.join(siteRoot, '07-build', 'dist');
  }
  const indexHtml = path.join(dist, 'index.html');
  if (!fs.existsSync(indexHtml)) throw new InfraError('no rendered homepage at ' + indexHtml);
  if (!fs.existsSync(tokenPath)) throw new InfraError('no tokens.yaml at ' + tokenPath);

  // The designed site's palette of record is manifest.json's palette: the
  // build regenerates tokens.yaml from it (site-dist.ts), so checking the
  // stale committed tokens would clear a palette the renderer will halt on.
  const manifestPath = siteRoot === '' ? '' : path.join(siteRoot, '05-design-system', 'homepage-design', 'manifest.json');
  const tokensDoc = fs.existsSync(manifestPath)
    ? (JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as { palette?: unknown }).palette
    : loadYaml(fs.readFileSync(tokenPath, 'utf8'));
  const model = parseContrastTokens(tokensDoc as Parameters<typeof parseContrastTokens>[0]);

  const paletteFindings = palettePairFindings(model);
  if (paletteFindings.length > 0) {
    printFindings(paletteFindings);
    return 1;
  }

  // The audited contrast leg samples the network config's sample set (home +
  // one page per page kind + deterministic extras); measuring only '/' left
  // interior-route findings invisible to the session — G22's site-2 repair
  // passed its own check while the audit halted on leak-detection-services.
  // --dist callers supply a bare dist, so fall back to the homepage alone.
  const sampledFiles = args.network !== undefined && siteRoot !== ''
    ? sampledPageFiles(siteRoot, readAuditConfig(args.network))
    : [indexHtml];
  const sampledRoutes = sampledFiles.map((filePath) => ({ route: distRoute(dist, filePath), filePath }));

  // Leg 2: scheme emission must match the token model's theme_mode.
  const emittedCss = walkCss(dist) + '\n' + inlineStyleHtml(dist);
  const hasDarkMedia = /prefers-color-scheme\s*:\s*dark/i.test(emittedCss);
  if ((model.themeMode === 'both' && !hasDarkMedia) || (model.themeMode !== 'both' && hasDarkMedia)) {
    printFindings([{ route: 'index', scheme: model.themeMode === 'light' ? 'light' : 'dark', selector: '@media (prefers-color-scheme: dark)', excerpt: '', foreground: 'n/a', unresolvedReason: model.themeMode === 'both' ? 'dark media output is required' : model.themeMode + '-only output must not emit a dark media block' }]);
    return 1;
  }

  // Leg 3: static semantic-carrier check over the sampled routes.
  const staticFindings = sampledRoutes.flatMap(({ route, filePath }) =>
    validateStaticSemanticCarrier(fs.readFileSync(filePath, 'utf8'))
      .map((finding) => ({ ...finding, route, scheme: schemePasses(model)[0] })),
  );
  if (staticFindings.length > 0) {
    printFindings(staticFindings);
    return 1;
  }

  // Leg 4: measured contrast, both schemes, served dist, one pass per sampled
  // route. Mirrors renderedContrastResult: only measured below-AA pairs fail;
  // unmeasurable records are reported, not fatal.
  const server = await serveStatic(dist, null);
  try {
    const findings: (ContrastFinding & { route: string; scheme: string })[] = [];
    for (const { route } of sampledRoutes) {
      for (const scheme of schemePasses(model)) {
        const records = await extractEvidence(server.origin + route, scheme);
        for (const finding of evaluateTextStyleEvidence(records)) {
          findings.push({ ...finding, route, scheme });
        }
      }
    }
    const belowAa = findings.filter((finding) => finding.unresolvedReason === undefined);
    if (belowAa.length > 0) {
      printFindings(findings);
      return 1;
    }
    process.stdout.write(JSON.stringify({ findings: [], unmeasured: findings.length, pages: sampledRoutes.length * schemePasses(model).length }) + '\n');
    return 0;
  } finally {
    await server.close();
  }
}

// The audit reads its config from the network's control root; the same path
// resolves from the session's cwd because the session root symlinks .spec.
function readAuditConfig(networkId: string): AuditConfig {
  const configPath = networkConfigPath(networkId);
  if (!fs.existsSync(configPath)) throw new InfraError('no network config at ' + configPath);
  return JSON.parse(fs.readFileSync(configPath, 'utf8')) as AuditConfig;
}

function walkCss(dist: string): string {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith('.css')) out.push(fs.readFileSync(full, 'utf8'));
    }
  };
  if (fs.existsSync(dist)) walk(dist);
  return out.join('\n');
}

function inlineStyleHtml(dist: string): string {
  const index = path.join(dist, 'index.html');
  if (!fs.existsSync(index)) return '';
  return [...fs.readFileSync(index, 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => match[1]).join('\n');
}

// Async spawn only: the served dist lives on this process's event loop, and a
// sync spawn would starve it mid-navigation (audit-core's withDistHttp note).
function extractEvidence(url: string, scheme: 'light' | 'dark'): Promise<TextStyleEvidence[]> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn('blepsis', ['extract_text_style_evidence', url, '--color-scheme', scheme]);
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => out.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => err.push(chunk));
    child.on('error', (error) => reject(new InfraError('blepsis launch failed: ' + error.message)));
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new InfraError('blepsis extract_text_style_evidence exited ' + code + ': ' + Buffer.concat(err).toString('utf8').slice(0, 1000)));
        return;
      }
      let payload: { records?: TextStyleEvidence[] };
      try {
        payload = JSON.parse(Buffer.concat(out).toString('utf8')) as { records?: TextStyleEvidence[] };
      } catch (error) {
        reject(new InfraError('blepsis evidence parse failed: ' + (error as Error).message));
        return;
      }
      if (!Array.isArray(payload.records)) {
        reject(new InfraError('blepsis evidence shape is invalid'));
        return;
      }
      resolvePromise(payload.records);
    });
  });
}

if (import.meta.main) {
  try {
    process.exitCode = await main();
  } catch (error) {
    if (error instanceof InfraError) {
      console.error('[check-homepage-contrast] infra: ' + error.message);
      process.exitCode = 3;
    } else {
      throw error;
    }
  }
}
