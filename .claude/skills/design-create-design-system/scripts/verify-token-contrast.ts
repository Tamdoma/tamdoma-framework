#!/usr/bin/env bun
// Purpose: gate design-system tokens.yaml on the surface_foreground contrast contract and a sha256 stamp of the color inputs.
// Halt codes: CONTRAST_SURFACE_FOREGROUND (contract violation), CONTRAST_VERIFIED_STALE (missing or mismatched digest).
// Fixtures: --self-test generates tokens.yaml fixtures under .temp/token-contrast/.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { load as loadYaml } from 'js-yaml';

import { parseContrastTokens } from '../../test-audit-satellite-network/scripts/contrast-core';

function child(value: unknown, key: string): unknown {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.keys(value as Record<string, unknown>)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function tokenDigest(parsed: unknown): string {
  const input = {
    theme_mode: child(child(parsed, 'meta'), 'theme_mode') ?? null,
    primitive_colors: child(child(parsed, 'primitive'), 'colors') ?? null,
    semantic_colors: child(child(parsed, 'semantic'), 'colors') ?? null
  };
  return `sha256:${createHash('sha256').update(canonicalJson(input)).digest('hex')}`;
}

function stampedDigest(parsed: unknown): string | null {
  const value = child(child(parsed, 'accessibility'), 'contrast_verified');
  return typeof value === 'string' ? value : null;
}

function checkContract(parsed: unknown): boolean {
  try {
    parseContrastTokens(parsed as Parameters<typeof parseContrastTokens>[0]);
    return true;
  } catch (error) {
    console.error(`HALT: CONTRAST_SURFACE_FOREGROUND: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

function verifyFile(tokensPath: string): number {
  const parsed = loadYaml(readFileSync(tokensPath, 'utf8'));
  if (!checkContract(parsed)) return 1;
  if (stampedDigest(parsed) !== tokenDigest(parsed)) {
    console.error(`HALT: CONTRAST_VERIFIED_STALE: ${tokensPath}`);
    return 1;
  }
  return 0;
}

function applyStamp(text: string, stamp: string): string {
  const stampLine = `  contrast_verified: "${stamp}"`;
  const lines = text.split('\n');
  const accessibilityIndex = lines.findIndex((line) => /^accessibility:\s*(?:#.*)?$/.test(line));
  if (accessibilityIndex === -1) {
    const base = text.endsWith('\n') ? text : `${text}\n`;
    return `${base}accessibility:\n${stampLine}\n`;
  }
  let blockEnd = lines.length;
  for (let index = accessibilityIndex + 1; index < lines.length; index += 1) {
    if (lines[index].trim() !== '' && !/^\s/.test(lines[index])) {
      blockEnd = index;
      break;
    }
  }
  for (let index = accessibilityIndex + 1; index < blockEnd; index += 1) {
    if (!/^\s+contrast_verified:/.test(lines[index])) continue;
    const indent = lines[index].match(/^\s*/)?.[0].length ?? 0;
    let end = index + 1;
    while (end < blockEnd && lines[end].trim() !== '' && (lines[end].match(/^\s*/)?.[0].length ?? 0) > indent) {
      end += 1;
    }
    lines.splice(index, end - index, stampLine);
    return lines.join('\n');
  }
  lines.splice(accessibilityIndex + 1, 0, stampLine);
  return lines.join('\n');
}

function stampFile(tokensPath: string): number {
  const text = readFileSync(tokensPath, 'utf8');
  const parsed = loadYaml(text);
  if (!checkContract(parsed)) return 1;
  writeFileSync(tokensPath, applyStamp(text, tokenDigest(parsed)));
  return 0;
}

// stampTokensFile stamps a tokens file in place and throws on contract failure;
// used by site-dist.ts so the render pipeline cannot ship unstamped tokens.
export function stampTokensFile(tokensPath: string): void {
  if (stampFile(tokensPath) !== 0) throw new Error('HALT: TOKEN_CONTRACT_FAILED: ' + tokensPath);
}

function resolveTokensPath(arg: string): string | null {
  if (!existsSync(arg)) return null;
  if (statSync(arg).isDirectory()) {
    const candidate = join(arg, 'tokens.yaml');
    return existsSync(candidate) && statSync(candidate).isFile() ? candidate : null;
  }
  return statSync(arg).isFile() ? arg : null;
}

function expectStatus(name: string, run: () => number, expectedStatus: number, expectedHalt?: string): number {
  const errors: string[] = [];
  const originalError = console.error;
  console.error = (message?: unknown) => {
    errors.push(String(message));
  };
  try {
    const status = run();
    if (status !== expectedStatus) {
      originalError(`${name}: expected exit ${expectedStatus}, got ${status}`);
      return 1;
    }
    if (expectedHalt !== undefined && !errors.some((message) => message.startsWith(expectedHalt))) {
      originalError(`${name}: expected ${expectedHalt}, got ${errors.join(' | ') || 'no output'}`);
      return 1;
    }
    return 0;
  } finally {
    console.error = originalError;
  }
}

const foregroundRoles = '{ body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }';

const validTokensYaml = `meta:
  theme_mode: "light"
primitive:
  colors:
    neutral:
      50: "#ffffff"
      900: "#111111"
semantic:
  colors:
    light:
      surface:
        base: "#ffffff"
        card: "#f5f5f5"
        elevated: "#eeeeee"
      text:
        primary: "#111111"
        secondary: "#222222"
        muted: "#444444"
        inverse: "#111111"
      brand:
        accent: "#005577"
        accentHover: "#003344"
        onAccent: "#ffffff"
      surface_foreground:
        base: ${foregroundRoles}
        card: ${foregroundRoles}
        elevated: ${foregroundRoles}
accessibility:
  contrast:
    body_text: "4.5:1"
`;

const operatorToolingYaml = `meta:
  theme_mode: "light"
primitive:
  colors:
    neutral:
      50: "#ffffff"
      900: "#111111"
  typography:
    font_family:
      heading: "system-ui, sans-serif"
      body: "system-ui, sans-serif"
      mono: "ui-monospace, monospace"
    client_fonts:
      assets_root: "fonts"
      fonts:
        - family: "Inter"
          roles: ["heading", "body"]
          faces:
            - weight_min: 400
              weight_max: 700
              style: "normal"
          variable_axes: []
          language_coverage: ["latin"]
          source: "system"
          files: []
          embed_url: null
          license_evidence: ""
          access:
            status: "not-needed"
            evidence: ""
            owner: "operator"
semantic:
  colors:
    light:
      surface:
        base: "#ffffff"
        card: "#f5f5f5"
        elevated: "#eeeeee"
      text:
        primary: "#111111"
        secondary: "#222222"
        muted: "#444444"
        inverse: "#111111"
      brand:
        accent: "#005577"
        accentHover: "#003344"
        onAccent: "#ffffff"
      surface_foreground:
        base: ${foregroundRoles}
        card: ${foregroundRoles}
        elevated: ${foregroundRoles}
accessibility:
  contrast:
    body_text: "4.5:1"
`;

function selfTest(): number {
  const root = join('.temp', 'token-contrast');
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });

  const validPath = join(root, 'valid-tokens.yaml');
  writeFileSync(validPath, validTokensYaml);

  const missingRolePath = join(root, 'missing-role-tokens.yaml');
  writeFileSync(missingRolePath, validTokensYaml.replace(`        elevated: ${foregroundRoles}\n`, ''));

  const failingPairPath = join(root, 'failing-pair-tokens.yaml');
  writeFileSync(failingPairPath, validTokensYaml.replace('primary: "#111111"', 'primary: "#ffffff"'));

  const operatorToolingPath = join(root, 'operator-tooling-tokens.yaml');
  writeFileSync(operatorToolingPath, operatorToolingYaml);

  const stalePath = join(root, 'stale-tokens.yaml');
  writeFileSync(stalePath, validTokensYaml);
  if (stampFile(stalePath) !== 0) {
    console.error('self-test: could not stamp stale fixture');
    return 1;
  }
  writeFileSync(stalePath, readFileSync(stalePath, 'utf8').replaceAll('#111111', '#131313'));

  const cases: Array<[string, () => number, number, string?]> = [
    ['unstamped-valid', () => verifyFile(validPath), 1, 'HALT: CONTRAST_VERIFIED_STALE:'],
    ['stamp-valid', () => stampFile(validPath), 0],
    ['verify-stamped', () => verifyFile(validPath), 0],
    ['missing-surface-foreground-role', () => verifyFile(missingRolePath), 1, 'HALT: CONTRAST_SURFACE_FOREGROUND:'],
    ['palette-edited-after-stamp', () => verifyFile(stalePath), 1, 'HALT: CONTRAST_VERIFIED_STALE:'],
    ['stamp-refuses-broken', () => stampFile(missingRolePath), 1, 'HALT: CONTRAST_SURFACE_FOREGROUND:'],
    ['stamp-edited', () => stampFile(stalePath), 0],
    ['verify-restamped', () => verifyFile(stalePath), 0],
    ['verify-refuses-failing-pair', () => verifyFile(failingPairPath), 1, 'HALT: CONTRAST_SURFACE_FOREGROUND:'],
    ['stamp-refuses-failing-pair', () => stampFile(failingPairPath), 1, 'HALT: CONTRAST_SURFACE_FOREGROUND:'],
    ['stamp-operator-tooling', () => stampFile(operatorToolingPath), 0],
    ['verify-operator-tooling', () => verifyFile(operatorToolingPath), 0]
  ];

  return runCases(cases);
}

export function runCases(cases: ReadonlyArray<readonly [string, () => number, number, string?]>): number {
  let failures = 0;
  for (const [name, run, expectedStatus, expectedHalt] of cases) {
    if (expectStatus(name, run, expectedStatus, expectedHalt) !== 0) {
      console.log(`FAIL ${name}`);
      failures += 1;
    }
  }
  if (failures === 0) console.log('[PASS] token-contrast fixtures verified');
  return failures === 0 ? 0 : 1;
}

function main(args: string[]): number {
  if (args.includes('--self-test')) return selfTest();
  const flag = args.includes('--stamp') ? '--stamp' : args.includes('--verify') ? '--verify' : null;
  if (flag === null) {
    console.error('usage: verify-token-contrast.ts --verify <tokens.yaml|dir> [...] | --stamp <tokens.yaml> | --self-test');
    return 1;
  }
  const candidates = args.slice(args.indexOf(flag) + 1).filter((arg) => !arg.startsWith('--'));
  const tokensPath = candidates.map(resolveTokensPath).find((path): path is string => path !== null);
  if (tokensPath === undefined) {
    if (flag === '--verify') return 0;
    console.error(`verify-token-contrast: no existing tokens file among: ${candidates.join(', ') || '(none)'}`);
    return 1;
  }
  return flag === '--stamp' ? stampFile(tokensPath) : verifyFile(tokensPath);
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
