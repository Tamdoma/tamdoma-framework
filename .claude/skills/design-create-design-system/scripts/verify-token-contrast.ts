#!/usr/bin/env bun
// Purpose: gate design-system tokens.yaml on the declared-background surface_foreground contrast contract and a sha256 stamp of the color inputs.
// Halt codes: CONTRAST_SURFACE_FOREGROUND (contract violation), CONTRAST_VERIFIED_STALE (missing or mismatched digest).
// Fixtures: --self-test generates tokens.yaml fixtures under a private os.tmpdir() root.
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { load as loadYaml } from 'js-yaml';

import {
  parseColor,
  type YamlValue
} from '../../test-audit-satellite-network/scripts/contrast-core';

type YamlMap = { [key: string]: YamlValue };

const foregroundRoleNames = ['body', 'heading', 'muted', 'link', 'inverse'];

function asMap(value: YamlValue, field: string): YamlMap {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return value;
  throw new Error(`Expected ${field} to be a mapping`);
}

function asString(value: YamlValue, field: string): string {
  if (typeof value === 'string' && value.length > 0) return value;
  throw new Error(`Expected ${field} to be a non-empty string`);
}

function themeMode(value: YamlValue): string {
  if (value === 'light' || value === 'dark' || value === 'both') return value;
  throw new Error('Expected meta.theme_mode to be light, dark, or both');
}

function schemeValue(scheme: YamlMap, reference: string, field: string): string {
  const value = reference.split('.').reduce<YamlValue>((current, segment) => asMap(current, field)[segment], scheme);
  return asString(value, `${field}.${reference}`);
}

function verifySchemePairs(colors: YamlMap, schemeName: string): void {
  const field = `semantic.colors.${schemeName}`;
  const scheme = asMap(colors[schemeName], field);
  const surfaces = asMap(scheme.surface, `${field}.surface`);
  const roleMap = asMap(scheme.surface_foreground, `${field}.surface_foreground`);
  const declared = Object.keys(surfaces).sort();
  if (declared.length === 0) throw new Error(`${field}.surface must declare at least one background`);
  const mapped = Object.keys(roleMap).sort();
  if (mapped.join(',') !== declared.join(',')) {
    throw new Error(`Expected ${field}.surface_foreground keys to be the declared backgrounds ${declared.join(',')}; received ${mapped.join(',')}`);
  }
  for (const background of declared) {
    const surface = parseColor(asString(surfaces[background], `${field}.surface.${background}`));
    if (surface.alpha !== 1) throw new Error(`${field}.surface.${background} must be opaque`);
    const roles = asMap(roleMap[background], `${field}.surface_foreground.${background}`);
    const roleKeys = Object.keys(roles).sort();
    if (roleKeys.join(',') !== [...foregroundRoleNames].sort().join(',')) {
      throw new Error(`Expected ${field}.surface_foreground.${background} keys ${foregroundRoleNames.join(',')}; received ${roleKeys.join(',')}`);
    }
    for (const role of foregroundRoleNames) {
      const reference = asString(roles[role], `${field}.surface_foreground.${background}.${role}`);
      parseColor(schemeValue(scheme, reference, field));
    }
  }
}

function verifyContrastPairs(value: YamlValue): void {
  const root = asMap(value, 'tokens.yaml');
  const meta = asMap(root.meta, 'meta');
  const mode = themeMode(meta.theme_mode);
  const colors = asMap(asMap(root.semantic, 'semantic').colors, 'semantic.colors');
  const schemes = mode === 'both' ? ['light', 'dark'] : [mode];
  for (const scheme of schemes) verifySchemePairs(colors, scheme);
}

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
    verifyContrastPairs(parsed as YamlValue);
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

const declaredTokensYaml = `meta:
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
        canvas: "#ffffff"
        raised: "#f5f5f5"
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
        canvas: ${foregroundRoles}
        raised: ${foregroundRoles}
accessibility:
  contrast:
    body_text: "4.5:1"
`;

const legacyTokensYaml = `meta:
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
        canvas: "#ffffff"
        panel: "#f5f5f5"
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
        canvas: ${foregroundRoles}
        panel: ${foregroundRoles}
accessibility:
  contrast:
    body_text: "4.5:1"
`;

function selfTest(): number {
  const root = mkdtempSync(join(tmpdir(), 'token-contrast-'));
  try {
    return selfTestIn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function selfTestIn(root: string): number {
  const declaredPath = join(root, 'declared-tokens.yaml');
  writeFileSync(declaredPath, declaredTokensYaml);

  const missingRolePath = join(root, 'missing-role-tokens.yaml');
  writeFileSync(missingRolePath, declaredTokensYaml.replace(
    '        canvas: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }',
    '        canvas: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent" }'
  ));

  const invalidColorPath = join(root, 'invalid-color-tokens.yaml');
  writeFileSync(invalidColorPath, declaredTokensYaml.replace('primary: "#111111"', 'primary: "not-a-color"'));

  const operatorToolingPath = join(root, 'operator-tooling-tokens.yaml');
  writeFileSync(operatorToolingPath, operatorToolingYaml);

  const legacyPath = join(root, 'legacy-tokens.yaml');
  writeFileSync(legacyPath, legacyTokensYaml);

  const stalePath = join(root, 'stale-tokens.yaml');
  writeFileSync(stalePath, declaredTokensYaml);
  if (stampFile(stalePath) !== 0) {
    console.error('self-test: could not stamp stale fixture');
    return 1;
  }
  writeFileSync(stalePath, readFileSync(stalePath, 'utf8').replaceAll('#111111', '#131313'));

  const cases: Array<[string, () => number, number, string?]> = [
    ['unstamped-declared', () => verifyFile(declaredPath), 1, 'HALT: CONTRAST_VERIFIED_STALE:'],
    ['stamp-declared', () => stampFile(declaredPath), 0],
    ['verify-stamped-declared', () => verifyFile(declaredPath), 0],
    ['missing-declared-foreground-role', () => verifyFile(missingRolePath), 1, 'HALT: CONTRAST_SURFACE_FOREGROUND:'],
    ['palette-edited-after-stamp', () => verifyFile(stalePath), 1, 'HALT: CONTRAST_VERIFIED_STALE:'],
    ['stamp-refuses-broken', () => stampFile(missingRolePath), 1, 'HALT: CONTRAST_SURFACE_FOREGROUND:'],
    ['stamp-edited', () => stampFile(stalePath), 0],
    ['verify-restamped', () => verifyFile(stalePath), 0],
    ['verify-refuses-invalid-color', () => verifyFile(invalidColorPath), 1, 'HALT: CONTRAST_SURFACE_FOREGROUND:'],
    ['stamp-refuses-invalid-color', () => stampFile(invalidColorPath), 1, 'HALT: CONTRAST_SURFACE_FOREGROUND:'],
    ['stamp-operator-tooling', () => stampFile(operatorToolingPath), 0],
    ['verify-operator-tooling', () => verifyFile(operatorToolingPath), 0],
    ['stamp-legacy-shape', () => stampFile(legacyPath), 0],
    ['verify-legacy-shape', () => verifyFile(legacyPath), 0]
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
    console.error('usage: verify-token-contrast.ts --verify <tokens.yaml|dir> | --stamp <tokens.yaml> | --self-test');
    return 1;
  }
  const candidates = args.slice(args.indexOf(flag) + 1).filter((arg) => !arg.startsWith('--'));
  if (candidates.length !== 1) {
    console.error(`verify-token-contrast: ${flag} takes exactly one tokens path; received ${candidates.length} (${candidates.join(', ') || 'none'})`);
    return 2;
  }
  const tokensPath = resolveTokensPath(candidates[0]);
  if (tokensPath === null) {
    // A gate binds exactly one file per route; an absent file fails naming
    // that file — never a vacuous pass, never a stand-in (#262).
    console.error(`verify-token-contrast: tokens file not found: ${candidates[0]}`);
    return 1;
  }
  return flag === '--stamp' ? stampFile(tokensPath) : verifyFile(tokensPath);
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
