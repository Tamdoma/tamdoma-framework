#!/usr/bin/env bun
// Purpose: pure deterministic satellite tokens.yaml generator (Persona -> YAML in
// pattern-tokens-template.yaml shape) + network-root CLI that writes and stamps
// per-site 05-design-system/tokens.yaml. All contrast math reuses contrastRatio from
// contrast-core.ts (single-implementation rule); the solver only adjusts HSL lightness.
// Usage:
//   bun generate-satellite-tokens.ts <network-root>   write+stamp site-*/05-design-system/tokens.yaml
//   bun generate-satellite-tokens.ts --self-test      repeatability, loaders, negatives, seed sweep
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { dump as dumpYaml, load as loadYaml } from 'js-yaml';

import {
  checkSatellitePairs,
  compositeColor,
  contrastRatio,
  parseContrastTokens,
  SATELLITE_COLOUR_PAIRS,
  SATELLITE_CONTRAST_MARGIN,
  type ColourPair,
  type PairFinding,
  type Rgba,
  type Scheme,
  type ThemeMode,
  type YamlValue
} from '../../test-audit-satellite-network/scripts/contrast-core';
import {
  SEMANTIC_SURFACE_ROLES,
  SEMANTIC_TEXT_ROLES
} from '../../_shared/schemas/semantic-carrier-contract';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';
import { loadSatelliteTokens } from '../../../workspaces/seo/satellite-network/lib/satellite-tokens.mjs';

declare const Bun: {
  spawnSync: (options: { cmd: string[]; stdout?: 'pipe'; stderr?: 'pipe' }) => { exitCode: number; stdout: Uint8Array; stderr: Uint8Array };
};

export const SATELLITE_TOKEN_GENERATOR_VERSION = '1.0.0';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const VERIFY_SCRIPT = join(SCRIPT_DIR, 'verify-token-contrast.ts');

// ---------- deterministic hash stream ----------

function seedDigest(personaId: string, purpose: string): Uint8Array {
  return createHash('sha256').update(`satellite-tokens|${purpose}|${personaId}`).digest();
}

const byteHue = (digest: Uint8Array, index: number): number => digest[index] * 360 / 256;
const byteFraction = (digest: Uint8Array, index: number, min: number, span: number): number =>
  min + digest[index] * span / 255;

// ---------- HSL <-> hex (no luminance math) ----------

interface Hsl { h: number; s: number; l: number }

function hslToRgba(hsl: Hsl): Rgba {
  const hue2rgb = (p: number, q: number, t: number): number => {
    const wrapped = ((t % 1) + 1) % 1;
    if (wrapped < 1 / 6) return p + (q - p) * 6 * wrapped;
    if (wrapped < 1 / 2) return q;
    if (wrapped < 2 / 3) return p + (q - p) * (2 / 3 - wrapped) * 6;
    return p;
  };
  const q = hsl.l < 0.5 ? hsl.l * (1 + hsl.s) : hsl.l + hsl.s - hsl.l * hsl.s;
  const p = 2 * hsl.l - q;
  const h = hsl.h / 360;
  return {
    red: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    green: Math.round(hue2rgb(p, q, h) * 255),
    blue: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
    alpha: 1
  };
}

function rgbaToHsl(color: Rgba): Hsl {
  const r = color.red / 255;
  const g = color.green / 255;
  const b = color.blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

const rgbaToHex = (color: Rgba): string =>
  '#' + [color.red, color.green, color.blue].map((channel) => channel.toString(16).padStart(2, '0')).join('');

const hexToRgba = (hex: string): Rgba => ({
  red: Number.parseInt(hex.slice(1, 3), 16),
  green: Number.parseInt(hex.slice(3, 5), 16),
  blue: Number.parseInt(hex.slice(5, 7), 16),
  alpha: 1
});

const hslHex = (h: number, s: number, l: number): string => rgbaToHex(hslToRgba({ h, s, l }));

// ---------- lightness solver: measure only with contrastRatio ----------

type Side = 'below' | 'above';

const allPass = (h: number, s: number, l: number, backgrounds: Rgba[], required: number): boolean =>
  backgrounds.every((bg) => contrastRatio(hslToRgba({ h, s, l }), bg) >= required);

// Returns the lightness at the passing edge: max L for 'below' (token darker than all
// backgrounds), min L for 'above' (token lighter than all). Step + refine stays under ~90
// contrastRatio calls per token and throws loudly when no lightness can satisfy.
function boundaryLightness(h: number, s: number, backgrounds: Rgba[], required: number, side: Side): number {
  const step = 0.02;
  let bound: number | undefined;
  if (side === 'below') {
    for (let l = step; l <= 1; l += step) {
      if (!allPass(h, s, l, backgrounds, required)) { bound = l; break; }
    }
    bound = bound === undefined ? 1 : bound;
    let lo = Math.max(0, bound - step);
    let hi = bound;
    for (let i = 0; i < 40; i += 1) {
      const mid = (lo + hi) / 2;
      if (allPass(h, s, mid, backgrounds, required)) lo = mid; else hi = mid;
    }
    if (!allPass(h, s, lo, backgrounds, required)) {
      throw new Error(`SATELLITE_TOKEN_SOLVER_EXHAUSTED: no lightness below the backgrounds passes required=${required}`);
    }
    return lo;
  }
  for (let l = 1 - step; l >= 0; l -= step) {
    if (!allPass(h, s, l, backgrounds, required)) { bound = l; break; }
  }
  bound = bound === undefined ? 0 : bound;
  let lo = bound;
  let hi = Math.min(1, bound + step);
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (allPass(h, s, mid, backgrounds, required)) hi = mid; else lo = mid;
  }
  if (!allPass(h, s, hi, backgrounds, required)) {
    throw new Error(`SATELLITE_TOKEN_SOLVER_EXHAUSTED: no lightness above the backgrounds passes required=${required}`);
  }
  return hi;
}

// Push the solved edge inward until the rounded hex still meets required.
function solvedHex(h: number, s: number, backgrounds: Rgba[], required: number, side: Side, fraction: number): string {
  const bound = boundaryLightness(h, s, backgrounds, required, side);
  const l = side === 'below' ? bound * fraction : bound + (1 - bound) * fraction;
  let hex = hslHex(h, s, Math.min(1, Math.max(0, l)));
  let guard = 0;
  const passes = (): boolean => backgrounds.every((bg) => contrastRatio(hexToRgba(hex), bg) >= required);
  while (!passes()) {
    guard += 1;
    if (guard > 40) {
      throw new Error(`SATELLITE_TOKEN_SOLVER_EXHAUSTED: rounded hex cannot reach required=${required}`);
    }
    const hsl = rgbaToHsl(hexToRgba(hex));
    const inward = side === 'below' ? hsl.l - 0.004 : hsl.l + 0.004;
    hex = hslHex(h, s, Math.min(1, Math.max(0, inward)));
  }
  return hex;
}

// ---------- theme mode ----------

// Hash thirds: byte 14 of sha256('satellite-tokens|mode|' + persona_id) selects a third
// of the byte range; 'light' sits on third 2 so the four fixture personas derive light
// (acceptance criterion 6).
export function satelliteThemeMode(personaId: string): ThemeMode {
  const digest = seedDigest(personaId, 'mode');
  const third = Math.min(2, Math.floor(digest[14] * 3 / 256));
  const modes: ThemeMode[] = ['dark', 'both', 'light'];
  return modes[third];
}

// ---------- scale + scheme derivation ----------

const SCALE_STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const;
const SCALE_LIGHTNESS: Record<string, number> = {
  '50': 0.97, '100': 0.93, '200': 0.86, '300': 0.76, '400': 0.64,
  '500': 0.52, '600': 0.44, '700': 0.36, '800': 0.28, '900': 0.2, '950': 0.12
};

const brandScale = (h: number, s: number): Record<string, string> =>
  Object.fromEntries(SCALE_STEPS.map((step) => [step, hslHex(h, s, SCALE_LIGHTNESS[step])]));

const semanticRamp = (h: number): { light: string; DEFAULT: string; dark: string } => ({
  light: hslHex(h, 0.7, 0.9),
  DEFAULT: hslHex(h, 0.72, 0.45),
  dark: hslHex(h, 0.65, 0.28)
});

interface SchemeSpec {
  surface: Record<string, string>;
  text: Record<string, string>;
  border: Record<string, string>;
  brand: Record<string, string>;
  foreground: Record<string, Record<string, string>>;
}

const REQUIRED_TEXT = 4.5 + SATELLITE_CONTRAST_MARGIN;
const REQUIRED_NON_TEXT = 3 + SATELLITE_CONTRAST_MARGIN;

function solveScheme(scheme: Scheme, digest: Uint8Array): SchemeSpec {
  const accentHue = byteHue(digest, 3);
  const accentSat = byteFraction(digest, 4, 0.55, 0.4);
  const borderHue = byteHue(digest, 5);
  const borderSat = byteFraction(digest, 6, 0.1, 0.2);
  const textHue = byteHue(digest, 7);
  const textSat = byteFraction(digest, 8, 0.08, 0.2);
  const inverseHue = byteHue(digest, 9);
  const inverseSat = byteFraction(digest, 10, 0.08, 0.2);
  const surfaceHue = byteHue(digest, 5);
  const surfaceSat = byteFraction(digest, 11, 0.05, 0.2);

  const dark = scheme === 'dark';
  const surface: Record<string, string> = dark
    ? { base: hslHex(surfaceHue, surfaceSat, 0.09), card: hslHex(surfaceHue, surfaceSat, 0.13), elevated: hslHex(surfaceHue, surfaceSat, 0.17) }
    : { base: hslHex(surfaceHue, surfaceSat, 0.965), card: hslHex(surfaceHue, surfaceSat, 0.985), elevated: hslHex(surfaceHue, surfaceSat, 1) };
  const surfaces = SEMANTIC_SURFACE_ROLES.map((role) => hexToRgba(surface[role]));
  const side: Side = dark ? 'above' : 'below';

  const textBound = boundaryLightness(textHue, textSat, surfaces, REQUIRED_TEXT, side);
  const textL = (fraction: number): number =>
    side === 'below' ? textBound * fraction : textBound + (1 - textBound) * fraction;
  const text: Record<string, string> = {
    primary: hslHex(textHue, textSat, textL(0.6)),
    secondary: hslHex(textHue, textSat, textL(0.8)),
    muted: hslHex(textHue, textSat, textL(0.97)),
    inverse: hslHex(inverseHue, inverseSat, textL(0.5))
  };

  const accent = solvedHex(accentHue, accentSat, surfaces, REQUIRED_TEXT, side, 0.82);
  const accentHover = solvedHex(accentHue, accentSat, surfaces, REQUIRED_TEXT, side, 0.6);
  const onAccent = solvedHex(
    textHue,
    Math.min(0.1, textSat),
    [hexToRgba(accent), hexToRgba(accentHover)],
    REQUIRED_TEXT,
    dark ? 'below' : 'above',
    0.5
  );
  const borderDefault = solvedHex(borderHue, borderSat, surfaces, REQUIRED_NON_TEXT, side, 0.9);

  const foregroundRow = { body: 'text.primary', heading: 'text.primary', muted: 'text.muted', link: 'brand.accent', inverse: 'text.inverse' };
  return {
    surface,
    text,
    border: { default: borderDefault, subtle: hslHex(borderHue, borderSat, textL(0.94)) },
    brand: { accent, accentHover, onAccent },
    foreground: Object.fromEntries(SEMANTIC_SURFACE_ROLES.map((role) => [role, { ...foregroundRow }]))
  };
}

// ---------- YAML shape ----------

export function generateSatelliteTokens(persona: Persona): string {
  const digest = seedDigest(persona.persona_id, 'palette');
  const themeMode = satelliteThemeMode(persona.persona_id);
  // Both schemes are always emitted: satellite-tokens.schema.json requires
  // semantic.colors.light unconditionally, and the pair check only enforces the
  // schemes meta.theme_mode names. Extra schemes stay valid by construction.
  const schemes: Scheme[] = ['light', 'dark'];
  const primaryHue = byteHue(digest, 0);
  const secondaryHue = byteHue(digest, 1);
  const accentHue = byteHue(digest, 3);
  const primarySat = byteFraction(digest, 12, 0.45, 0.45);
  const secondarySat = byteFraction(digest, 13, 0.3, 0.4);
  const accentSat = byteFraction(digest, 4, 0.55, 0.4);
  const neutralHue = byteHue(digest, 5);
  const neutralSat = byteFraction(digest, 14, 0.05, 0.15);

  const model = {
    meta: {
      name: `satellite-${persona.persona_id}`,
      project: persona.business_name,
      business_type: '',
      version: SATELLITE_TOKEN_GENERATOR_VERSION,
      scale: 'single',
      theme_mode: themeMode
    },
    primitive: {
      colors: {
        brand: {
          primary: brandScale(primaryHue, primarySat),
          secondary: brandScale(secondaryHue, secondarySat),
          accent: brandScale(accentHue, accentSat)
        },
        neutral: brandScale(neutralHue, neutralSat),
        semantic: {
          success: semanticRamp(150),
          warning: semanticRamp(45),
          error: semanticRamp(10),
          info: semanticRamp(215)
        }
      },
      typography: {
        font_family: { heading: '', body: '', mono: '' },
        client_fonts: { assets_root: '', fonts: [] as string[] }
      }
    },
    semantic: {
      colors: Object.fromEntries(schemes.map((scheme) => {
        const spec = solveScheme(scheme, digest);
        return [scheme, {
          surface: spec.surface,
          text: spec.text,
          border: spec.border,
          brand: spec.brand,
          surface_foreground: spec.foreground
        }];
      }))
    },
    accessibility: {
      contrast_verified: '',
      contrast: { body_text: '4.5:1', large_text: '3:1', ui_components: '3:1' },
      focus: { ring_width: '2px', ring_offset: '2px' },
      touch_target: { min_size: '44px' },
      reduced_motion: { duration: '0.01ms', transform: 'none' }
    }
  };
  return dumpYaml(model, { sortKeys: true, noRefs: true });
}

// ---------- pre-write assert ----------

export function assertSatellitePairs(value: YamlValue, label: string): void {
  const findings = checkSatellitePairs(value);
  if (findings.length === 0) return;
  const detail = findings
    .map((finding) => `${finding.scheme} ${finding.pair.state} ${finding.pair.use} ${finding.pair.foreground} vs ${finding.pair.background} ratio=${finding.ratio.toFixed(3)} required=${finding.required.toFixed(3)}`)
    .join('; ');
  throw new Error(`SATELLITE_PAIR_FAILURE: ${label}: ${detail}`);
}

// ---------- CLI ----------

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

function siteDirs(networkRoot: string): string[] {
  if (!existsSync(networkRoot)) throw new Error(`network root not found: ${networkRoot}`);
  return readdirSync(networkRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('site-'))
    .map((entry) => join(networkRoot, entry.name))
    .filter((siteDir) => existsSync(join(siteDir, '01-persona', 'persona.json')))
    .sort();
}

function stamp(tokensPath: string): void {
  const result = Bun.spawnSync({
    cmd: ['bun', VERIFY_SCRIPT, '--stamp', tokensPath],
    stdout: 'pipe',
    stderr: 'pipe'
  });
  if (result.exitCode !== 0) {
    throw new Error(`verify-token-contrast --stamp failed (${result.exitCode}) for ${tokensPath}: ${new TextDecoder().decode(result.stderr)}`);
  }
}

function runCli(networkRoot: string): number {
  const dirs = siteDirs(networkRoot);
  if (dirs.length === 0) throw new Error(`no site-*/01-persona/persona.json under ${networkRoot}`);
  for (const siteDir of dirs) {
    const persona = readJson<Persona>(join(siteDir, '01-persona', 'persona.json'));
    const yaml = generateSatelliteTokens(persona);
    assertSatellitePairs(loadYaml(yaml) as YamlValue, siteDir);
    const designDir = join(siteDir, '05-design-system');
    mkdirSync(designDir, { recursive: true });
    const tokensPath = join(designDir, 'tokens.yaml');
    writeFileSync(tokensPath, yaml);
    stamp(tokensPath);
    console.log(`tokens: ${tokensPath}`);
  }
  return 0;
}

// ---------- self-test ----------

const selfTestPersona = (id: string, archetype: string, temperament: string): Persona => ({
  _schema_version: '1.1.0',
  persona_id: id,
  business_name: `Biz ${id.slice(0, 6)}`,
  brand_archetype: archetype as Persona['brand_archetype'],
  temperament: temperament as Persona['temperament'],
  tone_of_voice: 'test',
  writing_instructions: 'test',
  voice_seed: {
    sentence_length_band: { min: 8, max: 20, target_mean: 14, target_variance: 12 },
    formality: 0.5,
    signature_transitions: ['for example'],
    banned_transitions: ['moreover'],
    sensory_preference: 'mixed',
    clause_depth_target: 2
  },
  editorial_identity: {
    identity_id: 'ed-01',
    site_reason: 'self-test site reason',
    topic_focus: 'self-test topic focus',
    research_method: 'self-test research method',
    voice: 'self-test voice'
  }
});

const themeModeOf = (yaml: string): string =>
  String((loadYaml(yaml) as { meta: { theme_mode: string } }).meta.theme_mode);

const metaNameOf = (yaml: string): string =>
  String((loadYaml(yaml) as { meta: { name: string } }).meta.name);

function mutateYaml(yaml: string, mutate: (model: { [key: string]: YamlValue }) => void): YamlValue {
  const model = loadYaml(yaml) as { [key: string]: YamlValue };
  mutate(model);
  return model;
}

const lightScheme = (model: { [key: string]: YamlValue }): { [key: string]: YamlValue } => {
  const colors = (model.semantic as { [key: string]: YamlValue }).colors as { [key: string]: YamlValue };
  return colors.light as { [key: string]: YamlValue };
};

const setSchemeToken = (model: { [key: string]: YamlValue }, path: string[], value: string): void => {
  let node = lightScheme(model);
  for (const segment of path.slice(0, -1)) node = node[segment] as { [key: string]: YamlValue };
  node[path[path.length - 1]] = value;
};

// Picks the hex whose lightness puts it closest to target ratio against bg. Side picks
// which side of bg luminance to scan: 'below' keeps the color darker than bg, 'above'
// lighter; the check is computed via contrastRatio only.
function hexAtRatio(h: number, s: number, bg: Rgba, target: number, side: Side): string {
  let best: { hex: string; diff: number } | undefined;
  const bound = boundaryLightness(h, s, [bg], 1.0001, side);
  for (let i = 0; i <= 1000; i += 1) {
    const l = side === 'below' ? (bound * i) / 1000 : bound + ((1 - bound) * i) / 1000;
    const rgba = hslToRgba({ h, s, l });
    const ratio = contrastRatio(rgba, bg);
    const diff = Math.abs(ratio - target);
    if (best === undefined || diff < best.diff) best = { hex: rgbaToHex(rgba), diff };
  }
  if (best === undefined || best.diff > 0.05) {
    throw new Error(`self-test: cannot craft color at ratio ${target}`);
  }
  return best.hex;
}

interface ExpectFinding { state: string; use: string; foreground: string; background: string }

function findingMatch(finding: PairFinding, expected: ExpectFinding): boolean {
  return finding.pair.state === expected.state
    && finding.pair.use === expected.use
    && finding.pair.foreground === expected.foreground
    && finding.pair.background === expected.background;
}

function schemeTokenRgba(scheme: { [key: string]: YamlValue }, reference: string): Rgba {
  const raw = reference.split('.').reduce<YamlValue>((node, segment) => (node as { [key: string]: YamlValue })[segment], scheme);
  return hexToRgba(String(raw));
}

const firstScheme = (model: { [key: string]: YamlValue }): { [key: string]: YamlValue } => {
  const colors = (model.semantic as { [key: string]: YamlValue }).colors as { [key: string]: YamlValue };
  return colors[Object.keys(colors).sort()[0]] as { [key: string]: YamlValue };
};

const schemeAccentHex = (model: { [key: string]: YamlValue }): string =>
  String((firstScheme(model).brand as { [key: string]: YamlValue }).accent);

// Mirrors the contrast-core surface_foreground resolution for margin reporting
// (test-only; ratio math still flows through contrastRatio).
function measurePair(scheme: { [key: string]: YamlValue }, pair: ColourPair): number {
  const restText = pair.state === 'rest' && (SEMANTIC_TEXT_ROLES as readonly string[]).includes(pair.use);
  const foregroundRef = restText
    ? String(((scheme.surface_foreground as { [key: string]: YamlValue })[pair.background.split('.')[1]] as { [key: string]: YamlValue })[pair.use])
    : pair.foreground;
  const foreground = compositeColor(schemeTokenRgba(scheme, foregroundRef), schemeTokenRgba(scheme, pair.background));
  return contrastRatio(foreground, schemeTokenRgba(scheme, pair.background));
}

function selfTest(): number {
  const root = mkdtempSync(join(tmpdir(), 'satellite-tokens-'));
  try {
    return selfTestIn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function selfTestIn(root: string): number {
  let failures = 0;
  const check = (name: string, ok: boolean, detail = ''): void => {
    if (!ok) failures += 1;
    console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${ok || detail === '' ? '' : ': ' + detail}`);
  };

  const persona = selfTestPersona('1111111111111113', 'disruptor', 'warm'); // derives light
  const yaml1 = generateSatelliteTokens(persona);
  const yaml2 = generateSatelliteTokens(persona);

  check('repeatable: byte-identical output', yaml1 === yaml2);
  const parsed = loadYaml(yaml1) as { meta: Record<string, unknown> };
  check('version: meta.version equals generator version', parsed.meta.version === SATELLITE_TOKEN_GENERATOR_VERSION);
  check('no timestamps', !/\d{4}-\d{2}-\d{2}|\d{2}:\d{2}:\d{2}/.test(yaml1));

  parseContrastTokens(loadYaml(yaml1) as YamlValue);
  check('parseContrastTokens accepts output', true);
  const loaded = loadSatelliteTokens(yaml1, 'self-test') as { name: string };
  check('loadSatelliteTokens accepts output', loaded.name === 'satellite-1111111111111113');
  check('checkSatellitePairs empty on generated output', checkSatellitePairs(loadYaml(yaml1) as YamlValue).length === 0);

  const tokensPath = join(root, 'tokens.yaml');
  writeFileSync(tokensPath, yaml1);
  stamp(tokensPath);
  const stamped = readFileSync(tokensPath, 'utf8');
  const verify = Bun.spawnSync({ cmd: ['bun', VERIFY_SCRIPT, '--verify', tokensPath], stdout: 'pipe', stderr: 'pipe' });
  check('stamp then verify round-trip', stamped.includes('sha256:') && verify.exitCode === 0);

  const fixtureModes: Array<[string, string, string]> = [
    ['0535abea4864ddfe', 'disruptor', 'warm'],
    ['917cad719de79121', 'luxury', 'neutral'],
    ['d43b4de119f1ec7f', 'local_expert', 'sharp'],
    ['a14866062ab9a6ff', 'master_practitioner', 'sharp']
  ];
  for (const [id, archetype, temperament] of fixtureModes) {
    check(`fixture persona ${id} derives light`, themeModeOf(generateSatelliteTokens(selfTestPersona(id, archetype, temperament))) === 'light');
  }

  // --- five negatives on a mutated good output ---
  const goodModel = loadYaml(yaml1) as { [key: string]: YamlValue };
  const baseScheme = lightScheme(goodModel);
  const surfaceRgba = (role: string): Rgba => hexToRgba(String((baseScheme.surface as { [key: string]: YamlValue })[role]));
  const brandRgba = (role: string): Rgba => hexToRgba(String((baseScheme.brand as { [key: string]: YamlValue })[role]));
  const accentHsl = rgbaToHsl(brandRgba('accent'));

  const negativeCases: Array<{ name: string; build: () => YamlValue; thrown?: string; expected?: ExpectFinding }> = [
    {
      name: 'accent 2.9 vs card',
      build: () => mutateYaml(yaml1, (m) => setSchemeToken(m, ['brand', 'accent'], hexAtRatio(accentHsl.h, accentHsl.s, surfaceRgba('card'), 2.9, 'below'))),
      expected: { state: 'rest', use: 'accent-indicator', foreground: 'brand.accent', background: 'surface.card' }
    },
    {
      name: 'onAccent 4.4 vs accent',
      build: () => mutateYaml(yaml1, (m) => setSchemeToken(m, ['brand', 'onAccent'], hexAtRatio(accentHsl.h, 0.05, brandRgba('accent'), 4.4, 'above'))),
      expected: { state: 'rest', use: 'button', foreground: 'brand.onAccent', background: 'brand.accent' }
    },
    {
      name: 'accentHover 4.4 vs elevated (link hover)',
      build: () => mutateYaml(yaml1, (m) => setSchemeToken(m, ['brand', 'accentHover'], hexAtRatio(accentHsl.h, accentHsl.s, surfaceRgba('elevated'), 4.4, 'below'))),
      expected: { state: 'hover', use: 'link', foreground: 'brand.accentHover', background: 'surface.elevated' }
    },
    {
      name: 'onAccent 4.4 vs accentHover',
      build: () => mutateYaml(yaml1, (m) => setSchemeToken(m, ['brand', 'onAccent'], hexAtRatio(accentHsl.h, 0.05, brandRgba('accentHover'), 4.4, 'above'))),
      expected: { state: 'hover', use: 'button', foreground: 'brand.onAccent', background: 'brand.accentHover' }
    },
    {
      name: 'missing border.default',
      build: () => mutateYaml(yaml1, (m) => {
        const border = lightScheme(m).border as { [key: string]: YamlValue };
        delete border.default;
      }),
      thrown: 'border.default'
    }
  ];
  for (const negative of negativeCases) {
    try {
      const findings = checkSatellitePairs(negative.build());
      const matched = negative.expected !== undefined && findings.some((finding) => findingMatch(finding, negative.expected as ExpectFinding));
      check(`negative: ${negative.name}`, negative.thrown === undefined && matched, JSON.stringify(findings.slice(0, 3)));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      check(`negative: ${negative.name}`, negative.thrown !== undefined && message.includes(negative.thrown), message);
    }
  }

  // --- sweep ---
  const archetypes = ['family_owned', 'clinical', 'editorial', 'local_expert', 'luxury', 'eco', 'pragmatic', 'disruptor', 'master_practitioner', 'patient_teacher', 'field_veteran', 'methodical_diagnostician'];
  const temperaments = ['warm', 'neutral', 'sharp'];
  const seenCombos = new Set<string>();
  const seenModes = new Set<string>();
  const names = new Set<string>();
  let seeds = 0;
  let yellowHues = 0;
  let cyanHues = 0;
  let smallestMargin = Number.POSITIVE_INFINITY;
  let smallestPair = '';
  let sweepFailed = false;

  const runSeed = (seedId: string, archetype: string, temperament: string): void => {
    const yaml = generateSatelliteTokens(selfTestPersona(seedId, archetype, temperament));
    seeds += 1;
    seenCombos.add(`${archetype}/${temperament}`);
    seenModes.add(themeModeOf(yaml));
    names.add(metaNameOf(yaml));
    const model = loadYaml(yaml) as { [key: string]: YamlValue };
    const findings = checkSatellitePairs(model);
    if (findings.length !== 0) {
      check('sweep pairs green', false, `seed ${seedId}: ` + JSON.stringify(findings[0]));
      sweepFailed = true;
      return;
    }
    const accentH = rgbaToHsl(hexToRgba(schemeAccentHex(model))).h;
    if (accentH >= 50 && accentH <= 70) yellowHues += 1;
    if (accentH >= 170 && accentH <= 200) cyanHues += 1;
    const colors = (model.semantic as { [key: string]: YamlValue }).colors as { [key: string]: YamlValue };
    for (const schemeName of Object.keys(colors)) {
      const scheme = colors[schemeName] as { [key: string]: YamlValue };
      for (const pair of SATELLITE_COLOUR_PAIRS) {
        const margin = measurePair(scheme, pair) - pair.min;
        if (margin < smallestMargin) {
          smallestMargin = margin;
          smallestPair = `${schemeName} ${pair.state} ${pair.use} ${pair.foreground} vs ${pair.background}`;
        }
      }
    }
  };

  for (const archetype of archetypes) {
    for (const temperament of temperaments) {
      const seedId = createHash('sha256').update(`sweep-combo|${archetype}|${temperament}`).digest('hex').slice(0, 16);
      runSeed(seedId, archetype, temperament);
    }
  }
  for (let i = 0; seeds < 1200 && !sweepFailed; i += 1) {
    const seedId = createHash('sha256').update(`sweep|${i}`).digest('hex').slice(0, 16);
    runSeed(seedId, archetypes[i % archetypes.length], temperaments[i % temperaments.length]);
  }

  check('sweep seeds >= 1000', seeds >= 1000, `seeds=${seeds}`);
  check('sweep archetype x temperament coverage', seenCombos.size === archetypes.length * temperaments.length, `${seenCombos.size}/36`);
  check('sweep covers light/dark/both', ['light', 'dark', 'both'].every((mode) => seenModes.has(mode)), [...seenModes].join(','));
  check('sweep hues span yellow 50-70 and cyan 170-200', yellowHues > 0 && cyanHues > 0, `yellow=${yellowHues} cyan=${cyanHues}`);
  check('sweep meta.name unique per persona', names.size === seeds, `${names.size}/${seeds}`);
  console.log(`sweep: seeds=${seeds} combos=${seenCombos.size}/36 modes=${[...seenModes].sort().join(',')} hue-yellow=${yellowHues} hue-cyan=${cyanHues} smallest margin over WCAG min = ${smallestMargin.toFixed(3)} (${smallestPair})`);
  check('sweep smallest margin >= margin constant', smallestMargin >= SATELLITE_CONTRAST_MARGIN);

  if (failures === 0) console.log('[PASS] satellite token generator self-test');
  return failures === 0 ? 0 : 1;
}

function main(args: string[]): number {
  if (args.includes('--self-test')) return selfTest();
  const networkRoot = args[0];
  if (networkRoot === undefined || networkRoot.startsWith('--')) {
    console.error('usage: generate-satellite-tokens.ts <network-root> | --self-test');
    return 1;
  }
  return runCli(resolve(networkRoot));
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
