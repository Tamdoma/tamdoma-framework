#!/usr/bin/env bun

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { load } from 'js-yaml';

type Severity = 'hard-fail' | 'density-capped' | 'advisory';
type ThresholdState = 'not_applicable' | 'requires-calibration';

interface ContractRule {
  rule_id: string;
  category: string;
  severity: Severity;
  upstream_band: string;
  provenance: 'pbakaus/impeccable' | 'seed-report' | 'framework-authored';
  binds_to_pass: 1 | 2;
  file: string;
  threshold: {
    state: ThresholdState;
  };
  failure_output: {
    blocks_phase: boolean;
    calibration_finding?: boolean;
  };
}

interface ContractDocument {
  resolver: 'impeccable_design_contract';
  rules: ContractRule[];
}

interface Expected {
  blocking: boolean;
  rule_ids: string[];
  waived_rule_ids?: string[];
}

interface Finding {
  rule_id: string;
  line: number;
  snippet: string;
  blocking: boolean;
  waived: boolean;
}

export interface CaseResult {
  name: string;
  status: 'pass' | 'fail';
  reason?: string;
}

export interface CaseRunner {
  name: string;
  run: () => CaseResult | Promise<CaseResult>;
}

interface BlueprintPhase {
  name: string;
  skill: string;
  route?: string;
}

interface BlueprintDocument {
  phases: BlueprintPhase[];
}

interface BlueprintSmoke {
  family: string;
  path: string;
}

const contractRoot = '.claude/skills/_shared/libraries/impeccable-design-contract';
const fixtureRoot = join(contractRoot, 'fixtures');

function readContract(): ContractDocument {
  const index = readFileSync(join(contractRoot, 'INDEX.md'), 'utf8');
  const yamlBlock = index.match(/```yaml\r?\n([\s\S]*?)\r?\n```/)?.[1];
  if (!yamlBlock) throw new Error('Missing contract YAML block in INDEX.md');
  return load(yamlBlock) as ContractDocument;
}

function validateRuleShape(rule: ContractRule): void {
  if (!existsSync(join(contractRoot, rule.file))) throw new Error(`Missing rule file: ${rule.file}`);
  const source = readFileSync(join(contractRoot, rule.file), 'utf8');
  const required = [
    `rule_id: ${rule.rule_id}`,
    `category: ${rule.category}`,
    `severity: ${rule.severity}`,
    `upstream_band: ${rule.upstream_band}`,
    `provenance: ${rule.provenance}`,
    `binds_to_pass: ${rule.binds_to_pass}`,
    `state: ${rule.threshold.state}`,
    `blocks_phase: ${String(rule.failure_output.blocks_phase)}`
  ];
  const missing = required.filter((needle) => !source.includes(needle));
  if (missing.length > 0) throw new Error(`RULE_SCHEMA_MISMATCH ${rule.rule_id}: ${missing.join(', ')}`);
}

function lineNumber(source: string, index: number): number {
  return source.slice(0, index).split('\n').length;
}

function ruleById(rules: ContractRule[], id: string): ContractRule {
  const rule = rules.find((candidate) => candidate.rule_id === id);
  if (!rule) throw new Error(`Unknown rule id: ${id}`);
  return rule;
}

function findingFor(source: string, rules: ContractRule[], id: string, index: number, snippet: string): Finding {
  const rule = ruleById(rules, id);
  return {
    rule_id: id,
    line: lineNumber(source, index),
    snippet,
    blocking: rule.failure_output.blocks_phase,
    waived: false
  };
}

function firstIndex(source: string, pattern: RegExp): number {
  const match = pattern.exec(source);
  return match?.index ?? -1;
}

function detect(source: string, rules: ContractRule[], exemptFonts: string[]): Finding[] {
  const findings: Finding[] = [];
  const checks: Array<{ id: string; pattern: RegExp; snippet: string }> = [
    { id: 'gradient-text', pattern: /(?=[^"\n]*\bbg-clip-text\b)[^"\n]*\bbg-gradient-to-|background-clip\s*:\s*text[^}\n]*gradient/i, snippet: 'gradient text' },
    { id: 'ai-color-palette', pattern: /\bfrom-(?:purple|violet|indigo)-\d+\b[^"\n]*\bto-(?:cyan|blue|pink|fuchsia|purple|violet|indigo)-\d+\b|\btext-(?:purple|violet|indigo)-\d+\b/i, snippet: 'AI palette' },
    { id: 'overused-font', pattern: /font-family\s*:\s*['"]?(?:Inter|Roboto|Arial|Fraunces|Geist|Plus Jakarta Sans|Space Grotesk)\b/i, snippet: 'overused font' },
    { id: 'gray-on-color', pattern: /\btext-(?:gray|slate|zinc|neutral|stone)-\d+\b[^"\n]*\bbg-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+\b/i, snippet: 'gray text on colored background' },
    { id: 'side-tab', pattern: /\bborder-l-(?:[2-9]|[1-9]\d+)\b|\bborder-r-(?:[2-9]|[1-9]\d+)\b|border-(?:left|right)\s*:\s*(?:[2-9]|[1-9]\d+)px\s+solid/i, snippet: 'side accent border' },
    { id: 'nested-cards', pattern: /class="[^"]*(?:card|rounded)[^"]*"[\s\S]{0,240}class="[^"]*(?:card|rounded)[^"]*"/i, snippet: 'nested card surfaces' },
    { id: 'monotonous-spacing', pattern: /\b(?:p|px|py|gap)-4\b[\s\S]*\b(?:p|px|py|gap)-4\b[\s\S]*\b(?:p|px|py|gap)-4\b/i, snippet: 'repeated spacing token' },
    { id: 'icon-tile-stack', pattern: /<svg[\s\S]{0,160}<h[1-6]\b/i, snippet: 'icon tile above heading' }
  ];
  for (const check of checks) {
    const index = firstIndex(source, check.pattern);
    if (index < 0) continue;
    if (check.id === 'overused-font') {
      const family = source.slice(index).match(/font-family\s*:\s*([^;\n]+)/i)?.[1]?.toLowerCase() ?? '';
      if (exemptFonts.some((exempt) => family.includes(exempt))) continue;
    }
    findings.push(findingFor(source, rules, check.id, index, check.snippet));
  }
  return findings;
}

function waiverIds(caseDir: string): string[] {
  const path = join(caseDir, 'impeccable-exceptions.md');
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .split('\n')
    .map((line) => line.match(/^\|\s*([a-z0-9-]+)\s*\|/)?.[1])
    .filter((ruleId): ruleId is string => Boolean(ruleId) && ruleId !== 'rule_id');
}

function clientFontFamilies(caseDir: string): string[] {
  const path = join(caseDir, 'client-fonts.json');
  if (!existsSync(path)) return [];
  const parsed = JSON.parse(readFileSync(path, 'utf8')) as { families: string[] };
  return parsed.families.map((family) => family.toLowerCase());
}

function readInput(caseDir: string): { path: string; source: string } {
  const htmlPath = join(caseDir, 'input.html');
  const svgPath = join(caseDir, 'input.svg');
  const path = existsSync(htmlPath) ? htmlPath : svgPath;
  const source = readFileSync(path, 'utf8');
  return { path, source };
}

function runCase(caseName: string, rules: ContractRule[]): CaseResult {
  const caseDir = join(fixtureRoot, caseName);
  const expected = JSON.parse(readFileSync(join(caseDir, 'expected.json'), 'utf8')) as Expected;
  const input = readInput(caseDir);
  const waivedIds = waiverIds(caseDir);
  const findings = detect(input.source, rules, clientFontFamilies(caseDir)).map((finding) => ({
    ...finding,
    waived: waivedIds.includes(finding.rule_id)
  }));
  const actualIds = findings.map((finding) => finding.rule_id).sort();
  const expectedIds = expected.rule_ids.slice().sort();
  const blocking = findings.some((finding) => finding.blocking && !finding.waived);
  const waivedRuleIds = findings.filter((finding) => finding.waived).map((finding) => finding.rule_id).sort();
  const expectedWaived = (expected.waived_rule_ids ?? []).slice().sort();
  const pass = JSON.stringify(actualIds) === JSON.stringify(expectedIds)
    && blocking === expected.blocking
    && JSON.stringify(waivedRuleIds) === JSON.stringify(expectedWaived);
  if (pass) return { name: caseName, status: 'pass' };
  return {
    name: caseName,
    status: 'fail',
    reason: `expected rule_ids=${JSON.stringify(expectedIds)} blocking=${expected.blocking} waived=${JSON.stringify(expectedWaived)}; actual rule_ids=${JSON.stringify(actualIds)} blocking=${blocking} waived=${JSON.stringify(waivedRuleIds)}`
  };
}

function readBlueprintPhases(path: string): BlueprintPhase[] {
  const source = readFileSync(path, 'utf8');
  const yamlBlock = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  if (!yamlBlock) throw new Error(`Missing blueprint frontmatter: ${path}`);
  return (load(yamlBlock) as BlueprintDocument).phases;
}

function schemaDriftBlocks(rules: ContractRule[]): boolean {
  try {
    validateRuleShape({ ...rules[0], severity: 'hard-fail' });
    return false;
  } catch (error) {
    return error instanceof Error && error.message.includes('RULE_SCHEMA_MISMATCH');
  }
}

function blueprintAdjacency(phases: BlueprintPhase[]): boolean {
  const isDesign = (phase: BlueprintPhase | undefined): boolean =>
    phase !== undefined && phase.skill.startsWith('design-');
  // The mockup-refine route runs verify/mockup-content-coverage as an internal
  // BLOCKING step, so the refine phase carries no adjacent verify/audit phases.
  const isRefine = (phase: BlueprintPhase | undefined): boolean => phase?.route === 'mockup-refine';
  // Consecutive design phases form one unit (a prep/exec/finalize triple shares a
  // single audit named after the unit stem, i.e. the name minus a -prep/-finalize suffix).
  const units: { start: number; end: number; stem: string }[] = [];
  for (let index = 0; index < phases.length; index += 1) {
    const phase = phases[index];
    if (!isDesign(phase) || isRefine(phase)) continue;
    let end = index;
    while (isDesign(phases[end + 1]) && !isRefine(phases[end + 1])) end += 1;
    const stem = phases[end].name.replace(/-(prep|finalize)$/, '');
    units.push({ start: index, end, stem });
    index = end;
  }
  return units.every(({ start, end, stem }) => {
    const unitIsMockup = phases[start].skill === 'design-create-mockup';
    const auditIndex = unitIsMockup ? end + 2 : end + 1;
    const contentVerify = phases[end + 1];
    const mockupCoverage = !unitIsMockup
      || (contentVerify?.name === `${stem}-content-verify`
        && contentVerify.skill === 'test-verify'
        && contentVerify.route === 'mockup-content');
    const audit = phases[auditIndex];
    return audit?.name === `${stem}-impeccable-audit`
      && audit.skill === 'test-audit-design-impeccable'
      && mockupCoverage;
  });
}

function runBlueprintSmoke(smoke: BlueprintSmoke, rules: ContractRule[]): CaseResult {
  const phases = readBlueprintPhases(smoke.path);
  const status = blueprintAdjacency(phases) && schemaDriftBlocks(rules) ? 'pass' : 'fail';
  return { name: `smoke-${smoke.family}-audit`, status };
}

function misnamedContentVerifyCase(): CaseResult {
  const name = 'smoke-phase-triple-misnamed-content-verify';
  const phases: BlueprintPhase[] = [
    { name: 'mockups-prep', skill: 'design-create-mockup' },
    { name: 'mockups', skill: 'design-compose-batch' },
    { name: 'mockups-finalize', skill: 'design-create-mockup' },
    { name: 'mockups-prep-content-verify', skill: 'test-verify', route: 'mockup-content' },
    { name: 'mockups-impeccable-audit', skill: 'test-audit-design-impeccable' }
  ];
  return { name, status: blueprintAdjacency(phases) ? 'fail' : 'pass' };
}

function runPitchNonApplicableSmoke(): CaseResult {
  const phases = readBlueprintPhases('.claude/workspaces/pitch/blueprints/client-pitch-presentation.md');
  const hasDesignPhase = phases.some((phase) => phase.skill.startsWith('design-'));
  return { name: 'smoke-pitch-design-audit-non-applicable', status: hasDesignPhase ? 'fail' : 'pass' };
}

function contractCaseRunners(): CaseRunner[] {
  const contract = readContract();
  const pass1Rules = contract.rules.filter((rule) => rule.binds_to_pass === 1);
  pass1Rules.forEach(validateRuleShape);
  const cases = readdirSync(fixtureRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const fixtureRunners: CaseRunner[] = cases.map((caseName) => ({
    name: caseName,
    run: () => runCase(caseName, pass1Rules)
  }));
  const blueprintRunners: CaseRunner[] = [
    { family: 'website', path: '.claude/workspaces/website/blueprints/local-business-website.md' },
    { family: 'landing-pages', path: '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md' },
    { family: 'single-phase', path: '.claude/skills/test-audit-design-impeccable/test/blueprint-fixtures/single-phase.md' },
    { family: 'phase-triple', path: '.claude/skills/test-audit-design-impeccable/test/blueprint-fixtures/phase-triple.md' }
  ].map((smoke) => ({
    name: `smoke-${smoke.family}-audit`,
    run: () => runBlueprintSmoke(smoke, pass1Rules)
  }));
  return [...fixtureRunners, ...blueprintRunners, { name: 'smoke-phase-triple-misnamed-content-verify', run: misnamedContentVerifyCase }, { name: 'smoke-pitch-design-audit-non-applicable', run: runPitchNonApplicableSmoke }];
}

const allocateScript = join(import.meta.dir, '..', 'scripts', 'allocate-run-dir.ts');
const resolveScript = join(import.meta.dir, '..', 'scripts', 'resolve-run-dir.ts');

type Spawned = {
  exitCode: number;
  stdout: string;
  stderr: string;
};

const decodeBytes = (output: Uint8Array): string => new TextDecoder().decode(output);

const runAllocateSync = (deliverableDir: string, phase: string, env?: Record<string, string>): Spawned => {
  const result = Bun.spawnSync([process.execPath, allocateScript, deliverableDir, phase], env ? { env } : {});
  return { exitCode: result.exitCode, stdout: decodeBytes(result.stdout), stderr: decodeBytes(result.stderr) };
};

const runResolveSync = (runDir: string): Spawned => {
  const result = Bun.spawnSync([process.execPath, resolveScript, runDir]);
  return { exitCode: result.exitCode, stdout: decodeBytes(result.stdout), stderr: decodeBytes(result.stderr) };
};

const todayUtc = (): string => new Date().toISOString().slice(0, 10);

const writeAuditPair = (runDir: string): void => {
  writeFileSync(join(runDir, 'impeccable-audit.json'), '{}');
  writeFileSync(join(runDir, 'impeccable-audit.md'), '# audit');
};
function allocateEmptyParentCase(): CaseResult {
  const name = 'allocate-empty-parent-attempt-1';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  try {
    const today = todayUtc();
    const deliverable = join(parent, 'deliverable');
    const result = runAllocateSync(deliverable, 'myphase');
    const expected = join(resolve(deliverable), 'myphase-' + today + '-1');
    const pass = result.exitCode === 0 && result.stdout.trim() === expected && existsSync(expected);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

function allocateGapFillsCase(): CaseResult {
  const name = 'allocate-gap-fills-2';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  try {
    const today = todayUtc();
    const deliverable = join(parent, 'deliverable');
    mkdirSync(join(deliverable, 'myphase-' + today + '-1'), { recursive: true });
    mkdirSync(join(deliverable, 'myphase-' + today + '-3'), { recursive: true });
    const result = runAllocateSync(deliverable, 'myphase');
    const expected = join(resolve(deliverable), 'myphase-' + today + '-2');
    const pass = result.exitCode === 0 && result.stdout.trim() === expected && existsSync(expected);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

function allocatePrecreatedAdvancesCase(): CaseResult {
  const name = 'allocate-precreated-advances';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  try {
    const today = todayUtc();
    const deliverable = join(parent, 'deliverable');
    mkdirSync(join(deliverable, 'myphase-' + today + '-1'), { recursive: true });
    const result = runAllocateSync(deliverable, 'myphase');
    const expected = join(resolve(deliverable), 'myphase-' + today + '-2');
    const pass = result.exitCode === 0 && result.stdout.trim() === expected && existsSync(expected);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

function allocateFailedRunCountsUsedCase(): CaseResult {
  const name = 'allocate-failed-run-counts-used';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  try {
    const today = todayUtc();
    const deliverable = join(parent, 'deliverable');
    const failedRun = join(deliverable, 'myphase-' + today + '-1');
    mkdirSync(failedRun, { recursive: true });
    writeFileSync(join(failedRun, 'partial.log'), 'failed');
    const result = runAllocateSync(deliverable, 'myphase');
    const expected = join(resolve(deliverable), 'myphase-' + today + '-2');
    const pass = result.exitCode === 0 && result.stdout.trim() === expected && existsSync(expected);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}
async function allocateConcurrentCase(): Promise<CaseResult> {
  const name = 'allocate-concurrent-distinct';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  try {
    const deliverable = join(parent, 'deliverable');
    mkdirSync(deliverable, { recursive: true });
    const spawnOne = () => Bun.spawn([process.execPath, allocateScript, deliverable, 'myphase'], { stdout: 'pipe', stderr: 'pipe' });
    const proc1 = spawnOne();
    const proc2 = spawnOne();
    const outcomes = await Promise.all([
      new Response(proc1.stdout as ReadableStream).text(),
      new Response(proc2.stdout as ReadableStream).text(),
      proc1.exited,
      proc2.exited
    ]);
    const path1 = (outcomes[0] as string).trim();
    const path2 = (outcomes[1] as string).trim();
    const exit1 = outcomes[2] as number;
    const exit2 = outcomes[3] as number;
    const pass = exit1 === 0 && exit2 === 0 && path1 !== '' && path2 !== '' && path1 !== path2 && existsSync(path1) && existsSync(path2);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

// 'TAMDOMA_TEST_SPEC_ROOT' is the TEST_SPEC_ROOT_ENV constant exported from
// .claude/hooks/infrastructure/paths (repo-paths library); the child process
// uses it as the .spec resolution root.
const allocateSpecEnv = (repoRootDir: string): Record<string, string> => ({
  ...process.env,
  CLAUDE_PROJECT_DIR: repoRootDir,
  TAMDOMA_TEST_SPEC_ROOT: join(repoRootDir, '.spec')
});

// Old behavior resolved '/.spec/...' to the filesystem root; prune such a leak
// (and the cwd-relative '.spec' leak for slashless input) so failed cases leave
// no stray directories behind.
const removeIfEmpty = (dir: string): void => {
  try {
    rmdirSync(dir);
  } catch {
    // Directory missing or not empty; nothing to prune.
  }
};

const pruneSpecLeak = (root: string, workspace: string): void => {
  rmSync(join(root, '.spec', 'workspaces', workspace), { recursive: true, force: true });
  removeIfEmpty(join(root, '.spec', 'workspaces'));
  removeIfEmpty(join(root, '.spec'));
};

function allocateSpecLeadingSlashCase(): CaseResult {
  const name = 'allocate-spec-leading-slash-repo-root';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  const workspace = 'allocate-fixture-ws';
  const deliverableArg = `/.spec/workspaces/${workspace}/deliverable`;
  try {
    const today = todayUtc();
    const result = runAllocateSync(deliverableArg, 'myphase', allocateSpecEnv(parent));
    const expected = join(parent, '.spec', 'workspaces', workspace, 'deliverable', 'myphase-' + today + '-1');
    const leaked = resolve(deliverableArg);
    const pass = result.exitCode === 0
      && result.stdout.trim() === expected
      && existsSync(expected)
      && !existsSync(leaked);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
    pruneSpecLeak('/', workspace);
  }
}

function allocateSpecSlashlessEquivalentCase(): CaseResult {
  const name = 'allocate-spec-slashless-equivalent';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  const workspace = 'allocate-fixture-ws';
  try {
    const env = allocateSpecEnv(parent);
    const first = runAllocateSync(`/.spec/workspaces/${workspace}/deliverable`, 'myphase', env);
    const firstDir = first.stdout.trim();
    if (first.exitCode === 0 && existsSync(firstDir)) rmSync(firstDir, { recursive: true, force: true });
    const second = runAllocateSync(`.spec/workspaces/${workspace}/deliverable`, 'myphase', env);
    const secondDir = second.stdout.trim();
    const pass = first.exitCode === 0
      && second.exitCode === 0
      && firstDir !== ''
      && secondDir === firstDir
      && existsSync(secondDir);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
    pruneSpecLeak('/', workspace);
    pruneSpecLeak(resolve('.'), workspace);
  }
}

function allocateAbsolutePathUnchangedCase(): CaseResult {
  const name = 'allocate-absolute-path-unchanged';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  try {
    const today = todayUtc();
    const deliverable = join(parent, 'deliverable');
    const result = runAllocateSync(deliverable, 'myphase');
    const expected = join(resolve(deliverable), 'myphase-' + today + '-1');
    const pass = result.exitCode === 0 && result.stdout.trim() === expected && existsSync(expected);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

function allocateIgnoresOtherPhaseCase(): CaseResult {
  const name = 'allocate-ignores-other-phase';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-allocate-'));
  try {
    const today = todayUtc();
    const deliverable = join(parent, 'deliverable');
    mkdirSync(join(deliverable, 'otherphase-' + today + '-1'), { recursive: true });
    mkdirSync(join(deliverable, 'otherphase-' + today + '-2'), { recursive: true });
    const result = runAllocateSync(deliverable, 'myphase');
    const expected = join(resolve(deliverable), 'myphase-' + today + '-1');
    const pass = result.exitCode === 0 && result.stdout.trim() === expected && existsSync(expected);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}
function resolveMissingWithCompleteSiblingCase(): CaseResult {
  const name = 'resolve-missing-with-complete-sibling';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-resolve-'));
  try {
    const today = todayUtc();
    const sibling = join(parent, 'myphase-' + today + '-1');
    mkdirSync(sibling, { recursive: true });
    writeAuditPair(sibling);
    const runDir = join(parent, 'myphase-' + today + '-2');
    mkdirSync(runDir, { recursive: true });
    const result = runResolveSync(runDir);
    const pass = result.exitCode === 2 && result.stderr.includes('MISSING_INPUT');
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

function resolveOtherPhaseCompleteCase(): CaseResult {
  const name = 'resolve-other-phase-complete-does-not-satisfy';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-resolve-'));
  try {
    const today = todayUtc();
    const otherPhase = join(parent, 'otherphase-' + today + '-1');
    mkdirSync(otherPhase, { recursive: true });
    writeAuditPair(otherPhase);
    const runDir = join(parent, 'myphase-' + today + '-1');
    mkdirSync(runDir, { recursive: true });
    const result = runResolveSync(runDir);
    const pass = result.exitCode === 2 && result.stderr.includes('MISSING_INPUT');
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

function resolveOtherRunCase(): CaseResult {
  const name = 'resolve-other-run-does-not-satisfy';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-resolve-'));
  try {
    const today = todayUtc();
    const otherRun = join(parent, 'myphase-' + today + '-1');
    mkdirSync(otherRun, { recursive: true });
    writeAuditPair(otherRun);
    const runDir = join(parent, 'myphase-' + today + '-2');
    mkdirSync(runDir, { recursive: true });
    writeFileSync(join(runDir, 'impeccable-audit.json'), '{}');
    const result = runResolveSync(runDir);
    const pass = result.exitCode === 2 && result.stderr.includes('MISSING_INPUT: impeccable-audit.md');
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

function resolveCompletePairCase(): CaseResult {
  const name = 'resolve-complete-pair-ok';
  const parent = mkdtempSync(join(tmpdir(), 'impeccable-resolve-'));
  try {
    const runDir = join(parent, 'run');
    mkdirSync(runDir, { recursive: true });
    writeAuditPair(runDir);
    const result = runResolveSync(runDir);
    const pass = result.exitCode === 0 && result.stdout.trim() === resolve(runDir);
    return { name, status: pass ? 'pass' : 'fail' };
  } catch {
    return { name, status: 'fail' };
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}
function helperCaseRunners(): CaseRunner[] {
  return [
    { name: 'allocate-empty-parent-attempt-1', run: allocateEmptyParentCase },
    { name: 'allocate-gap-fills-2', run: allocateGapFillsCase },
    { name: 'allocate-precreated-advances', run: allocatePrecreatedAdvancesCase },
    { name: 'allocate-failed-run-counts-used', run: allocateFailedRunCountsUsedCase },
    { name: 'allocate-ignores-other-phase', run: allocateIgnoresOtherPhaseCase },
    { name: 'allocate-concurrent-distinct', run: allocateConcurrentCase },
    { name: 'resolve-missing-with-complete-sibling', run: resolveMissingWithCompleteSiblingCase },
    { name: 'resolve-other-phase-complete-does-not-satisfy', run: resolveOtherPhaseCompleteCase },
    { name: 'resolve-other-run-does-not-satisfy', run: resolveOtherRunCase },
    { name: 'resolve-complete-pair-ok', run: resolveCompletePairCase },
    { name: 'allocate-spec-leading-slash-repo-root', run: allocateSpecLeadingSlashCase },
    { name: 'allocate-spec-slashless-equivalent', run: allocateSpecSlashlessEquivalentCase },
    { name: 'allocate-absolute-path-unchanged', run: allocateAbsolutePathUnchangedCase }
  ];
}

function caseRunners(): CaseRunner[] {
  try {
    return [...contractCaseRunners(), ...helperCaseRunners()];
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return [{ name: 'contract-load', run: () => ({ name: 'contract-load', status: 'fail', reason }) }];
  }
}

export async function collectResults(runners: CaseRunner[] = caseRunners()): Promise<CaseResult[]> {
  const results: CaseResult[] = [];
  for (const runner of runners) {
    try {
      const result = await runner.run();
      results.push({ ...result, name: runner.name });
    } catch (error) {
      results.push({ name: runner.name, status: 'fail', reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return results;
}

export function report(results: CaseResult[]): number {
  const failed = results.filter((result) => result.status === 'fail');
  for (const result of results) {
    console.log(result.status === 'pass' ? `PASS ${result.name}` : `FAIL ${result.name} ${result.reason ?? 'expected condition not met'}`);
  }
  return failed.length === 0 ? 0 : 1;
}

if (import.meta.main) {
  process.exitCode = report(await collectResults());
}
