/**
 * gate-input-sources Test (gate-input-sources brief, criteria 2-5)
 *
 * Every placeholder of every shipped gate has a binding source on every route
 * and phase the gate runs on:
 * - the static proof reads the shipped verification-gates.json files and the
 *   skill contracts (SKILL.md + subroutine manifests via the same
 *   first-route-entry chain handoff validation uses) — never a hand-copied
 *   placeholder list;
 * - a planted gate with an undeclared placeholder on one route is flagged;
 * - an absent value fails the real binder (GATE_INPUT_UNBOUND) in the shipped
 *   posttool runner;
 * - criterion 4: build-verify / page-assembly-finalize handoffs missing
 *   project_path are refused at handoff validation naming the field;
 * - token-contrast runs per route: default checks output_path/tokens.yaml,
 *   satellite checks output_path/05-design-system/tokens.yaml, targeted
 *   checks design_system_path, and no other candidate stands in (#262).
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test, expect } from 'bun:test';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { resolveRouteEntries, readSubroutineInputs, readSubroutineFrontmatter } from '../infrastructure/subroutine-registry';
import { getSkillByName } from '../infrastructure/skill-registry';
import { validateHandoffSchema, createHandoffValidationContext } from '../validation/validate-handoff-schema';
import { getPendingVerificationGate, readHookState, resetState } from '../infrastructure/hook-state';
import type { HandoffObject } from '../types/contracts';

const REPO = process.cwd();
const NL = String.fromCharCode(10);

// ============================================================================
// Static oracle: does placeholder ${key} have a declared binding source on
// (skill, route)? Mirrors the runtime binder + receiving-manifest rule.
// ============================================================================

interface ManifestClauses {
  required: Set<string>;   // unconditionally required inputs
  variants: Array<{ when: Record<string, unknown>; required: Set<string> }>;
}

function manifestClauses(frontmatter: Record<string, unknown> | null | undefined): ManifestClauses {
  const required = new Set<string>();
  const variants: Array<{ when: Record<string, unknown>; required: Set<string> }> = [];
  const manifest = (frontmatter?.inputs ?? null) as { required?: unknown; variants?: unknown } | null;
  const keysOf = (list: unknown): Set<string> => {
    const keys = new Set<string>();
    if (Array.isArray(list)) {
      for (const entry of list) {
        const key = (entry as { key?: unknown })?.key;
        if (typeof key === 'string' && key !== '') keys.add(key);
      }
    }
    return keys;
  };
  if (manifest) {
    for (const key of keysOf(manifest.required)) required.add(key);
    if (Array.isArray(manifest.variants)) {
      for (const raw of manifest.variants) {
        const v = raw as { when?: unknown; required?: unknown };
        variants.push({
          when: v.when && typeof v.when === 'object' && !Array.isArray(v.when) ? v.when as Record<string, unknown> : {},
          required: keysOf(v.required)
        });
      }
    }
  }
  return { required, variants };
}

function skillManifestClauses(skill: string): ManifestClauses {
  const p = path.join(REPO, '.claude', 'skills', skill, 'SKILL.md');
  const fm = fs.existsSync(p) ? extractFrontmatter(fs.readFileSync(p, 'utf8')) : null;
  return manifestClauses(fm && !isFrontmatterError(fm) ? fm : null);
}

/**
 * The dispatch context a binding source is evaluated under. Route contexts
 * carry no blueprint, phase or phase inputs: a handoff on a route may be a
 * bare direct dispatch, so only route-independent guarantees count.
 */
interface BindingContext {
  route: string | null;
  phase: string | null;
  blueprint: string | null;
  inputs: Record<string, unknown>;   // unconditionally carried phase inputs
}

/** Mirrors activeRequiredEntries' when-matching against context constants. */
function variantGuaranteed(variant: { when: Record<string, unknown> }, skill: string, ctx: BindingContext): boolean {
  const when = variant.when;
  for (const [key, expected] of Object.entries(when)) {
    let actual: unknown;
    if (key === 'route') actual = ctx.route;
    else if (key === 'skill') actual = skill;
    else if (key === 'phase') actual = ctx.phase;
    else if (key === 'blueprint') actual = ctx.blueprint;
    else if (Object.prototype.hasOwnProperty.call(ctx.inputs, key)) actual = ctx.inputs[key];
    else return false;   // value not guaranteed for every dispatch on this context
    if (Array.isArray(expected)) {
      if (!expected.includes(actual)) return false;
    } else if (actual !== expected) return false;
  }
  return true;
}

/**
 * Keys bindable on (skill, ctx) per design decision 1.1: a required input of
 * the receiving procedure, a variant-required input whose `when` is true for
 * every dispatch in this context, a carried output (log_path always,
 * deliverable_dir unless the skill output-type is log — the resolver requires
 * exactly these), or a derived binding (dist_root when project_path binds).
 * Optional inputs, inactive variants and merely-declared outputs are NOT
 * sources: the dispatch may omit them and the gate then fails unbound.
 */
function bindableKeys(skill: string, ctx: BindingContext): Set<string> {
  let clauses: ManifestClauses;
  const entry = ctx.route === null ? undefined : getSkillByName(skill)?.routes?.[ctx.route]?.[0];
  if (entry === undefined) {
    clauses = skillManifestClauses(skill);
  } else {
    const read = readSubroutineInputs(skill, entry);
    if (read.kind === 'inputs') {
      const required = new Set<string>();
      const variants: ManifestClauses['variants'] = [];
      const m = read.manifest;
      for (const e of m.required ?? []) if (typeof e.key === 'string') required.add(e.key);
      for (const v of m.variants ?? []) {
        variants.push({
          when: v.when && typeof v.when === 'object' ? v.when as Record<string, unknown> : {},
          required: new Set((v.required ?? []).map((e) => e.key).filter((k): k is string => typeof k === 'string'))
        });
      }
      clauses = { required, variants };
    } else if (read.kind === 'no-inputs') {
      clauses = skillManifestClauses(skill);
    } else {
      // missing/unparseable receiving file: contract unloadable → nothing binds
      clauses = { required: new Set(), variants: [] };
    }
  }
  const out = new Set<string>(clauses.required);
  for (const variant of clauses.variants) {
    if (variantGuaranteed(variant, skill, ctx)) {
      for (const key of variant.required) out.add(key);
    }
  }
  // unconditionally carried phase inputs are binding sources for phase-bound
  // contexts; route contexts carry an empty map and gain nothing here.
  for (const key of Object.keys(ctx.inputs)) out.add(key);
  // carried outputs the resolver enforces: log_path always, deliverable_dir
  // unless the skill's declared output-type is log.
  out.add('log_path');
  if (getSkillByName(skill)?.outputType !== 'log') out.add('deliverable_dir');
  if (out.has('project_path')) out.add('dist_root');
  return out;
}

// ============================================================================
// Gate context enumeration — the (skill, route) pairs a shipped gate can run
// under, read from the gate file + shipped phase files.
// ============================================================================

interface PhaseRef {
  name: string;
  skill: string;
  route: string | null;
  blueprint: string;
  inputs: Record<string, unknown>;
  source: string;
}

function phasesFromFrontmatterFile(file: string, source: string): PhaseRef[] {
  const fm = extractFrontmatter(fs.readFileSync(file, 'utf8'));
  if (!fm || isFrontmatterError(fm) || !Array.isArray(fm.phases)) return [];
  const out: PhaseRef[] = [];
  const blueprint = path.basename(file, path.extname(file));
  for (const raw of fm.phases) {
    const p = raw as Record<string, unknown>;
    if (typeof p.name !== 'string' || typeof p.skill !== 'string') continue;
    out.push({
      name: p.name,
      skill: p.skill,
      route: typeof p.route === 'string' ? p.route : null,
      blueprint,
      inputs: p.inputs && typeof p.inputs === 'object' && !Array.isArray(p.inputs)
        ? p.inputs as Record<string, unknown> : {},
      source
    });
  }
  return out;
}

function collectPhases(): PhaseRef[] {
  const out: PhaseRef[] = [];
  const bpRoot = path.join(REPO, '.claude', 'workspaces');
  if (fs.existsSync(bpRoot)) {
    const stack = [bpRoot];
    while (stack.length) {
      const dir = stack.pop() as string;
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) stack.push(full);
        else if (ent.name.endsWith('.md') && dir.endsWith('blueprints') && !ent.name.startsWith('_')) {
          out.push(...phasesFromFrontmatterFile(full, path.relative(REPO, full)));
        }
      }
    }
  }
  const extRoot = path.join(REPO, '.claude', 'extensions');
  if (fs.existsSync(extRoot)) {
    for (const ent of fs.readdirSync(extRoot, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const yamlPath = path.join(extRoot, ent.name, 'extension.yaml');
      if (fs.existsSync(yamlPath)) {
        const loaded = (require('js-yaml') as typeof import('js-yaml')).load(fs.readFileSync(yamlPath, 'utf8')) as { phases?: unknown };
        if (Array.isArray(loaded?.phases)) {
          for (const raw of loaded.phases) {
            const p = raw as Record<string, unknown>;
            if (typeof p.name !== 'string' || typeof p.skill !== 'string') continue;
            out.push({
              name: p.name,
              skill: p.skill,
              route: typeof p.route === 'string' ? p.route : null,
              blueprint: ent.name,
              inputs: p.inputs && typeof p.inputs === 'object' && !Array.isArray(p.inputs)
                ? p.inputs as Record<string, unknown> : {},
              source: path.relative(REPO, yamlPath)
            });
          }
        }
      }
    }
  }
  return out;
}

interface GateEntry {
  id: string;
  routes?: string[];
  phases?: string[];
  phase?: string;
  args?: string[];
  evidence?: { path?: string };
  enabled?: boolean;
  blocking?: boolean;
}

function gatePlaceholders(gate: GateEntry): string[] {
  const keys = new Set<string>();
  for (const arg of gate.args ?? []) {
    for (const m of arg.matchAll(/\$\{(\w+)\}/g)) keys.add(m[1]);
  }
  const ep = gate.evidence?.path;
  if (typeof ep === 'string') for (const m of ep.matchAll(/\$\{(\w+)\}/g)) keys.add(m[1]);
  return [...keys];
}

/** One violation per (gate, placeholder, route) with no binding source. */
function bindingViolations(skill: string, gatesFile: string, gates: GateEntry[], phases: PhaseRef[]): string[] {
  const violations: string[] = [];
  const declaredRoutes = new Set(Object.keys(getSkillByName(skill)?.routes ?? {}));
  for (const gate of gates) {
    if (gate.enabled === false || gate.blocking !== true) continue;
    const placeholders = gatePlaceholders(gate);
    if (placeholders.length === 0) continue;

    // routes-bound: one context per named route. A route's contract is the
    // receiving manifest alone — any direct dispatch can land on it without
    // blueprint or phase inputs.
    if (Array.isArray(gate.routes)) {
      for (const route of gate.routes) {
        const keys = bindableKeys(skill, { route, phase: null, blueprint: null, inputs: {} });
        for (const key of placeholders) {
          if (!keys.has(key)) {
            violations.push(`${gatesFile}: gate "${gate.id}" placeholder \${${key}} has no binding source on route "${route}" of ${skill}`);
          }
        }
      }
      continue;
    }

    // phase-bound: contexts are shipped phases whose name matches the gate's
    // binding ('*' = all phases dispatching this skill) plus the direct-mode
    // null-route context (a handoff can name a phase without a blueprint).
    const names = Array.isArray(gate.phases) ? gate.phases : typeof gate.phase === 'string' ? [gate.phase] : [];
    if (names.length === 0) continue;
    const wildcard = names.includes('*');
    const matched = phases.filter((p) => p.skill === skill && (wildcard || names.includes(p.name)));
    const contexts: BindingContext[] = matched.map((p) => ({
      route: p.route,
      phase: p.name,
      blueprint: p.blueprint,
      inputs: p.inputs
    }));
    contexts.push({ route: null, phase: null, blueprint: null, inputs: {} }); // direct-mode
    for (const ctx of contexts) {
      const keys = bindableKeys(skill, ctx);
      for (const key of placeholders) {
        if (!keys.has(key)) {
          violations.push(`${gatesFile}: gate "${gate.id}" placeholder \${${key}} has no binding source on route "${ctx.route ?? 'direct'}" of ${skill}`);
        }
      }
    }
  }
  return violations;
}

function shippedGateFiles(): Array<{ skill: string; file: string; abs: string }> {
  const skillsDir = path.join(REPO, '.claude', 'skills');
  const out: Array<{ skill: string; file: string; abs: string }> = [];
  for (const ent of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!ent.isDirectory()) continue;
    const abs = path.join(skillsDir, ent.name, 'verification-gates.json');
    if (fs.existsSync(abs)) {
      out.push({ skill: ent.name, file: path.relative(REPO, abs), abs });
    }
  }
  return out;
}

// ============================================================================
// Live spawn helper (same pattern as verification-gates.test.ts)
// ============================================================================

const GATE_SANDBOX = path.join(REPO, '.claude/hooks/tests/harness/spec-sandbox-preload.ts');
const POSTTOOL = path.join(REPO, '.claude/hooks/posttool/posttool-skill.ts');
const CONTRAST = path.join(REPO, '.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts');

const FOREGROUND_ROLES = '{ body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }';

function tokensYaml(): string {
  return `meta:
  name: test
  theme_mode: "light"
primitive:
  colors:
    brand:
      primary:
        500: "#112233"
      secondary:
        500: "#223344"
      accent:
        500: "#334455"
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
        base: ${FOREGROUND_ROLES}
        card: ${FOREGROUND_ROLES}
        elevated: ${FOREGROUND_ROLES}
accessibility:
  contrast:
    body_text: "4.5:1"
`;
}

function stampedTokens(file: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, tokensYaml());
  const stamp = spawnSync(process.execPath, [CONTRAST, '--stamp', file], { cwd: REPO, encoding: 'utf8' });
  expect(stamp.status, `token-contrast --stamp should succeed on fixture: ${stamp.stderr}`).toBe(0);
}

function runDesignSystemCompletion(route: string, opts: { writeDefaultTokens?: boolean; writeSatelliteTokens?: boolean; writeSatelliteUnstamped?: boolean; targetedPath?: string | null; shareSpecRoot?: boolean; expectedRunnerStatus?: number }): string {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-input-sources-'));
  const outputPath = path.join(fixtureRoot, 'site');
  const deliverableDir = path.join(outputPath, '05-design-system');
  const handoffPath = path.join(fixtureRoot, 'handoff.json');
  try {
    if (opts.writeDefaultTokens) stampedTokens(path.join(outputPath, 'tokens.yaml'));
    if (opts.writeSatelliteTokens) stampedTokens(path.join(deliverableDir, 'tokens.yaml'));
    if (opts.writeSatelliteUnstamped) {
      // same contract-valid colors but no contrast_verified stamp → CONTRAST_VERIFIED_STALE
      fs.mkdirSync(deliverableDir, { recursive: true });
      fs.writeFileSync(path.join(deliverableDir, 'tokens.yaml'), tokensYaml());
    }
    let designSystemPath: string | undefined;
    if (opts.targetedPath !== null) {
      designSystemPath = opts.targetedPath ?? path.join(fixtureRoot, 'targeted-ds');
      fs.mkdirSync(designSystemPath, { recursive: true });
      stampedTokens(path.join(designSystemPath, 'tokens.yaml'));
    }
    const inputs: Record<string, unknown> = { output_path: outputPath };
    if (designSystemPath !== undefined) inputs.design_system_path = designSystemPath;
    fs.writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1',
      mode: 'direct',
      skill: 'design-create-design-system',
      route,
      inputs,
      outputs: { deliverable_dir: deliverableDir }
    }));
    // shareSpecRoot spawns without the sandbox preload: the child inherits
    // TAMDOMA_TEST_SPEC_ROOT from this test process, so its pending-gate
    // state is visible to in-process admission checks. Consume-only gates
    // need it everywhere: the completion's recordless first pass records
    // unrun problems naming an executable gate-runner command, the runner
    // writes the attempt-bound results, and the replayed completion
    // consumes them.
    const argv = opts.shareSpecRoot ? [POSTTOOL] : ['--preload', GATE_SANDBOX, POSTTOOL];
    const spawnPosttool = (): ReturnType<typeof spawnSync> => spawnSync(process.execPath, argv, {
      cwd: REPO,
      encoding: 'utf8',
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill: 'design-create-design-system', args: path.relative(REPO, handoffPath) },
        tool_result: 'DONE'
      })
    });
    const result = spawnPosttool();
    expect(result.status, `posttool runner should exit cleanly: ${result.stderr}`).toBe(0);
    let out = `${result.stdout}${result.stderr}`;
    if (opts.shareSpecRoot) {
      const problems = Object.values(readHookState(true).triage_problems ?? {}) as Array<{ kind?: string; evidence?: string }>;
      const command = problems.find((problem) => problem.kind === 'unknown')?.evidence?.split('unrun: ')[1];
      if (command !== undefined) {
        const runner = spawnSync('sh', ['-c', command], { cwd: REPO, encoding: 'utf8' });
        expect(runner.status, `gate runner should exit ${opts.expectedRunnerStatus ?? 0}: ${runner.stderr}`).toBe(opts.expectedRunnerStatus ?? 0);
        const replay = spawnPosttool();
        expect(replay.status, `posttool replay should exit cleanly: ${replay.stderr}`).toBe(0);
        out = `${result.stdout}${result.stderr}${runner.stdout}${runner.stderr}${replay.stdout}${replay.stderr}`;
      }
    }
    return out;
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
}

// ============================================================================
// Criterion 5: every shipped gate placeholder has a binding source
// ============================================================================

test('every shipped gate placeholder has a binding source on every route and phase it runs on', () => {
  const phases = collectPhases();
  expect(phases.length, 'shipped blueprints/extensions must enumerate phases').toBeGreaterThan(0);
  const violations: string[] = [];
  for (const { skill, file, abs } of shippedGateFiles()) {
    const doc = JSON.parse(fs.readFileSync(abs, 'utf8')) as { gates?: GateEntry[] };
    violations.push(...bindingViolations(skill, file, doc.gates ?? [], phases));
  }
  expect(violations, `unbound gate placeholders:\n${violations.join('\n')}`).toEqual([]);
});

test('a planted gate with an unbound placeholder on one route is flagged', () => {
  const planted: GateEntry[] = [{
    id: 'planted-unbound',
    blocking: true,
    routes: ['build-verify'],   // a real dev-build-astro route
    args: ['${no_such_input_key}']
  }];
  const violations = bindingViolations('dev-build-astro', 'planted/verification-gates.json', planted, []);
  expect(violations.length, 'planted unbound placeholder must produce a violation').toBe(1);
  expect(violations[0]).toContain('no_such_input_key');
  expect(violations[0]).toContain('build-verify');
});

test('an absent value fails the real binder with GATE_INPUT_UNBOUND', () => {
  // default-route handoff with output_path absent from inputs and outputs:
  // ${output_path}/tokens.yaml cannot bind — the gate must fail pre-launch.
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-input-unbound-'));
  const handoffPath = path.join(fixtureRoot, 'handoff.json');
  try {
    fs.writeFileSync(handoffPath, JSON.stringify({
      $schema: 'handoff-v1', mode: 'direct', skill: 'design-create-design-system',
      route: 'default', inputs: {},
      outputs: { deliverable_dir: fixtureRoot }
    }));
    const result = spawnSync(process.execPath, ['--preload', GATE_SANDBOX, POSTTOOL], {
      cwd: REPO, encoding: 'utf8',
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill: 'design-create-design-system', args: path.relative(REPO, handoffPath) },
        tool_result: 'DONE'
      })
    });
    const out2 = `${result.stdout}${result.stderr}`;
    // Consume-only: the completion names the unrun gate; the recorded
    // GATE_INPUT_UNBOUND run is produced by the outside executor below.
    expect(out2).toContain('token-contrast');
    expect(out2).not.toContain('verification-gate-fail');
    expect(out2).not.toContain('Gate "token-contrast" passed');

    // Drive the real executor with the same unbound handoff: arg binding
    // must refuse the gate pre-launch (outcome carries GATE_INPUT_UNBOUND,
    // never a launched script's verification-gate-fail).
    const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-unbound-spec-'));
    try {
      const code = [
        `const { executeVerificationGates } = await import(${JSON.stringify(path.join(REPO, '.claude/hooks/infrastructure/verification-gates.ts'))});`,
        `const { readHookState } = await import(${JSON.stringify(path.join(REPO, '.claude/hooks/infrastructure/hook-state-core.ts'))});`,
        `const fs2 = await import('node:fs');`,
        `const handoff = JSON.parse(fs2.readFileSync(${JSON.stringify(handoffPath)}, 'utf8'));`,
        `const result = executeVerificationGates({ skillName: 'design-create-design-system', handoff, phase: 'direct-mode', attempt: { session: 'unbound-probe', window_key: 'unbound-window', opened_at: 1 } });`,
        `console.log(JSON.stringify({ error: result.error, runs: Object.values(readHookState(true).gate_runs ?? {}) }));`
      ].join('\n');
      const probe = spawnSync(process.execPath, ['--preload', GATE_SANDBOX, '-e', code], {
        cwd: REPO, encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: REPO, TAMDOMA_TEST_SPEC_ROOT: specRoot }
      });
      expect(probe.status, `executor probe should exit cleanly: ${probe.stderr}`).toBe(0);
      const parsed = JSON.parse((probe.stdout as string).trim().split('\n').pop() ?? '') as {
        error: string | null;
        runs: Array<{ gateId: string; outcome?: { kind: string; output?: string } }>;
      };
      expect(parsed.error).toBeNull();
      const contrast = parsed.runs.find((run) => run.gateId === 'token-contrast');
      expect(contrast?.outcome?.kind, 'the binder must fail token-contrast on the unbound output_path').toBe('failed');
      expect(contrast?.outcome?.output ?? '', 'pre-launch binder refusal names GATE_INPUT_UNBOUND').toContain('GATE_INPUT_UNBOUND');
      expect(probe.stdout + probe.stderr).not.toContain('verification-gate-fail');
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
});

// ============================================================================
// Criterion 4: handoff validation refuses a missing build-root field
// ============================================================================

function astroHandoff(route: string, inputs: Record<string, unknown>): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: 'gate-input-sources-' + route,
    skill: 'dev-build-astro',
    mode: 'direct',
    route,
    objective: 'gate-input-sources criterion 4',
    inputs,
    outputs: { log_path: '/.temp/gate-input-sources/log.md' }
  } as unknown as HandoffObject;
}

test('default handoff missing project_path is refused naming the field', () => {
  const result = validateHandoffSchema(
    astroHandoff('default', { output_path: 'x', project_name: 'p', site_url: 'https://example.com' }),
    'dev-build-astro', createHandoffValidationContext());
  expect(result.errors.some((error: string): boolean => error.startsWith('Missing required input: project_path'))).toBe(true);
});

test('build-verify handoff missing project_path is refused naming the field', () => {
  const result = validateHandoffSchema(
    astroHandoff('build-verify', { output_path: 'x', project_name: 'p' }),
    'dev-build-astro', createHandoffValidationContext());
  expect(result.valid).toBe(false);
  expect(result.errors.some((e) => e.includes('project_path'))).toBe(true);
});

test('page-assembly-finalize handoff missing project_path is refused naming the field', () => {
  const result = validateHandoffSchema(
    astroHandoff('page-assembly-finalize', { manifest_path: 'm.yaml', output_path: 'x' }),
    'dev-build-astro', createHandoffValidationContext());
  expect(result.valid).toBe(false);
  expect(result.errors.some((e) => e.includes('project_path'))).toBe(true);
});

test('build-verify handoff carrying project_path is admitted', () => {
  const result = validateHandoffSchema(
    astroHandoff('build-verify', { output_path: 'x', project_name: 'p', project_path: 'x', chosen_variant_path: 'v.html' }),
    'dev-build-astro', createHandoffValidationContext());
  expect(result.errors.filter((e) => e.includes('project_path')), JSON.stringify(result.errors)).toEqual([]);
});

test('pitch assemble handoff preserves required startup inputs', () => {
  const handoff: HandoffObject = {
    $schema: 'handoff-v1',
    id: 'gate-input-sources-pitch-assemble',
    skill: 'dev-create-pitch',
    mode: 'direct',
    route: 'assemble',
    inputs: { project_path: 'pitch-built' },
    outputs: {
      log_path: '.spec/workspaces/pitch/logs/development/dev-create-pitch/2026-11-12-review.md',
      deliverable_dir: '.spec/workspaces/pitch/deliverables/review'
    }
  };
  const result = validateHandoffSchema(handoff, 'dev-create-pitch', createHandoffValidationContext());
  for (const key of ['pitch_id', 'client_slug', 'genre', 'output_root', 'business_data_path']) {
    expect(result.errors.some((error: string): boolean => error.startsWith(`Missing required input: ${key}`)), key).toBe(true);
  }
});

test('build-verify handoff missing analytics_config_path is refused naming the field', () => {
  const result = validateHandoffSchema(
    astroHandoff('build-verify', { output_path: 'x', project_name: 'p', project_path: 'x', chosen_variant_path: 'v.html' }),
    'dev-build-astro', createHandoffValidationContext());
  expect(result.errors.some((e) => e.startsWith('Missing required input: analytics_config_path')), JSON.stringify(result.errors)).toBe(true);
});

test('page-assembly-finalize handoff missing composition_maps_path is refused naming the field', () => {
  const result = validateHandoffSchema(
    astroHandoff('page-assembly-finalize', { manifest_path: 'm.yaml', output_path: 'x', project_path: 'x' }),
    'dev-build-astro', createHandoffValidationContext());
  expect(result.errors.some((e) => e.startsWith('Missing required input: composition_maps_path')), JSON.stringify(result.errors)).toBe(true);
});

// ============================================================================
// Criteria 1-3: token-contrast binds exactly one file per route
// ============================================================================

test('criterion 1+2: default route passes with output_path/tokens.yaml and fails naming it when absent', () => {
  // targetedPath: null — a real default create handoff carries no
  // design_system_path; only output_path/tokens.yaml may satisfy the gate.
  const pass = runDesignSystemCompletion('default', { writeDefaultTokens: true, targetedPath: null, shareSpecRoot: true });
  expect(pass).toContain('Gate "token-contrast" passed');

  // satellite tokens exist but output_path/tokens.yaml does not — no stand-in.
  const miss = runDesignSystemCompletion('default', { writeSatelliteTokens: true, shareSpecRoot: true, expectedRunnerStatus: 1 });
  expect(miss).not.toContain('Gate "token-contrast" passed');
  expect(miss).toContain('token-contrast');
  expect(miss).toContain('tokens file not found');

  // kv() truncates meta values at 80 chars, so the bound path never reaches
  // the runner's emits; the CLI itself names the file it was given.
  const absentPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gate-absent-')), 'tokens.yaml');
  const cli = spawnSync(process.execPath, [CONTRAST, '--verify', absentPath], { cwd: REPO, encoding: 'utf8' });
  expect(cli.status).toBe(1);
  expect(`${cli.stderr}${cli.stdout}`).toContain(absentPath);
});

test('criterion 3: satellite route checks only output_path/05-design-system/tokens.yaml', () => {
  const pass = runDesignSystemCompletion('satellite', { writeSatelliteTokens: true, shareSpecRoot: true });
  expect(pass).toContain('Gate "token-contrast" passed');

  // default-route file present, satellite file absent → must fail on the
  // absent bound file, never on the present default file's content.
  const miss = runDesignSystemCompletion('satellite', { writeDefaultTokens: true, shareSpecRoot: true, expectedRunnerStatus: 1 });
  expect(miss).not.toContain('Gate "token-contrast" passed');
  expect(miss).toContain('tokens file not found');
  expect(miss).not.toContain('CONTRAST_VERIFIED_STALE');
});

test('criterion 1: a clean default completion leaves no pending gate and admits the next design skill', () => {
  resetState();
  try {
    const pass = runDesignSystemCompletion('default', {
      writeDefaultTokens: true,
      targetedPath: null,
      shareSpecRoot: true
    });
    expect(pass).toContain('Gate "token-contrast" passed');
    expect(getPendingVerificationGate(), 'no verification gate may remain pending after a clean default completion').toBeNull();

    // The real enforcement rule must admit the next design skill.
    const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
    const rule = ruleMod.default || ruleMod;
    const result = rule.run({
      tool: 'Skill',
      skillName: 'design-create-components',
      subagentType: null,
      taskPrompt: null,
      handoffPath: null,
      handoff: null,
      skillPath: null,
      filePath: null,
      content: null,
      model: null,
      raw: {}
    }, { phase: 'pre' });
    expect(result.blocks.length, 'next design skill must be admitted after a clean default completion').toBe(0);
  } finally {
    resetState();
  }
});

test('criterion 3: targeted route checks only its bound design_system_path', () => {
  // deliverable_dir carries an UNSTAMPED (stale) tokens file while
  // design_system_path holds a good one. The wildcard-candidate gate would
  // pick the first existing candidate (deliverable_dir's) and fail; the
  // route-bound gate must check only design_system_path and pass.
  const pass = runDesignSystemCompletion('targeted', { writeSatelliteUnstamped: true, shareSpecRoot: true });
  expect(pass).toContain('Gate "token-contrast" passed');
});
