#!/usr/bin/env bun

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { load } from 'js-yaml';

type Severity = 'hard-fail' | 'density-capped' | 'advisory';
type ThresholdState = 'not_applicable' | 'requires-calibration';
type Pass2Applicability = 'applicable' | 'non_applicable';

interface ContractRule {
  rule_id: string;
  category: string;
  severity: Severity;
  upstream_band: string;
  provenance: 'pbakaus/impeccable' | 'seed-report' | 'framework-authored';
  binds_to_pass: 1 | 2;
  file: string;
  pass_2_applicability: Pass2Applicability;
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
  pass_2_applicability?: Pass2Applicability;
  pass_2_non_applicable_reason?: string;
  pass_2_halt?: string;
}

interface Finding {
  rule_id: string;
  line: number;
  snippet: string;
  blocking: boolean;
  waived: boolean;
}

interface CaseResult {
  name: string;
  status: 'pass' | 'fail';
}

interface BlueprintPhase {
  name: string;
  skill: string;
  subroutines?: string[];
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
const pass2Blocked = 'VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output';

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
    `pass_2_applicability: ${rule.pass_2_applicability}`,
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

function detect(source: string, rules: ContractRule[]): Finding[] {
  const findings: Finding[] = [];
  const checks: Array<{ id: string; pattern: RegExp; snippet: string }> = [
    { id: 'gradient-text', pattern: /(?=[^"\n]*\bbg-clip-text\b)[^"\n]*\bbg-gradient-to-|background-clip\s*:\s*text[^}\n]*gradient/i, snippet: 'gradient text' },
    { id: 'ai-color-palette', pattern: /\bfrom-(?:purple|violet|indigo)-\d+\b[^"\n]*\bto-(?:cyan|blue|pink|fuchsia|purple|violet|indigo)-\d+\b|\btext-(?:purple|violet|indigo)-\d+\b/i, snippet: 'AI palette' },
    { id: 'overused-font', pattern: /font-family\s*:\s*['"]?(?:Inter|Roboto|Arial|Fraunces|Geist|Plus Jakarta Sans|Space Grotesk)\b/i, snippet: 'overused font' },
    { id: 'pure-black-white', pattern: /\bbg-black\b|background(?:-color)?\s*:\s*(?:#000000|#000|rgb\(0,\s*0,\s*0\))/i, snippet: 'pure black background' },
    { id: 'gray-on-color', pattern: /\btext-(?:gray|slate|zinc|neutral|stone)-\d+\b[^"\n]*\bbg-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+\b/i, snippet: 'gray text on colored background' },
    { id: 'side-tab', pattern: /\bborder-l-(?:[2-9]|[1-9]\d+)\b|\bborder-r-(?:[2-9]|[1-9]\d+)\b|border-(?:left|right)\s*:\s*(?:[2-9]|[1-9]\d+)px\s+solid/i, snippet: 'side accent border' },
    { id: 'nested-cards', pattern: /class="[^"]*(?:card|rounded)[^"]*"[\s\S]{0,240}class="[^"]*(?:card|rounded)[^"]*"/i, snippet: 'nested card surfaces' },
    { id: 'monotonous-spacing', pattern: /\b(?:p|px|py|gap)-4\b[\s\S]*\b(?:p|px|py|gap)-4\b[\s\S]*\b(?:p|px|py|gap)-4\b/i, snippet: 'repeated spacing token' },
    { id: 'everything-centered', pattern: /\btext-center\b[\s\S]*\btext-center\b[\s\S]*\btext-center\b/i, snippet: 'centered text repetition' },
    { id: 'icon-tile-stack', pattern: /<svg[\s\S]{0,160}<h[1-6]\b/i, snippet: 'icon tile above heading' }
  ];
  for (const check of checks) {
    const index = firstIndex(source, check.pattern);
    if (index >= 0) findings.push(findingFor(source, rules, check.id, index, check.snippet));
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

function readInput(caseDir: string): { path: string; source: string; pass2Applicability: Pass2Applicability; pass2NonApplicableReason?: string } {
  const htmlPath = join(caseDir, 'input.html');
  const svgPath = join(caseDir, 'input.svg');
  const path = existsSync(htmlPath) ? htmlPath : svgPath;
  const isSvg = extname(path) === '.svg';
  const source = readFileSync(path, 'utf8');
  if (isSvg) {
    return {
      path,
      source,
      pass2Applicability: 'non_applicable',
      pass2NonApplicableReason: 'non-renderable SVG artifact; pass 2 requires browser-renderable interface evidence'
    };
  }
  return {
    path,
    source,
    pass2Applicability: 'applicable'
  };
}

function runCase(caseName: string, rules: ContractRule[]): CaseResult {
  const caseDir = join(fixtureRoot, caseName);
  const expected = JSON.parse(readFileSync(join(caseDir, 'expected.json'), 'utf8')) as Expected;
  const input = readInput(caseDir);
  const waivedIds = waiverIds(caseDir);
  const findings = detect(input.source, rules).map((finding) => ({
    ...finding,
    waived: waivedIds.includes(finding.rule_id)
  }));
  const actualIds = findings.map((finding) => finding.rule_id).sort();
  const expectedIds = expected.rule_ids.slice().sort();
  const blocking = findings.some((finding) => finding.blocking && !finding.waived);
  const waivedRuleIds = findings.filter((finding) => finding.waived).map((finding) => finding.rule_id).sort();
  const expectedWaived = (expected.waived_rule_ids ?? []).slice().sort();
  const pass2Matches = expected.pass_2_halt ? expected.pass_2_halt === pass2Blocked : true;
  const applicabilityMatches = expected.pass_2_applicability ? expected.pass_2_applicability === input.pass2Applicability : true;
  const nonApplicableReasonRequired = input.pass2Applicability === 'non_applicable';
  const nonApplicableReasonMatches = nonApplicableReasonRequired
    ? expected.pass_2_non_applicable_reason === input.pass2NonApplicableReason
    : true;
  const status = JSON.stringify(actualIds) === JSON.stringify(expectedIds)
    && blocking === expected.blocking
    && JSON.stringify(waivedRuleIds) === JSON.stringify(expectedWaived)
    && pass2Matches
    && applicabilityMatches
    && nonApplicableReasonMatches
    ? 'pass'
    : 'fail';
  return { name: caseName, status };
}

function readBlueprintPhases(path: string): BlueprintPhase[] {
  const source = readFileSync(path, 'utf8');
  const yamlBlock = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  if (!yamlBlock) throw new Error(`Missing blueprint frontmatter: ${path}`);
  return (load(yamlBlock) as BlueprintDocument).phases;
}

function hardFailBlocks(rules: ContractRule[]): boolean {
  const caseDir = join(fixtureRoot, '02-hard-fail-gradient-text');
  const input = readInput(caseDir);
  return detect(input.source, rules).some((finding) => finding.rule_id === 'gradient-text' && finding.blocking);
}

function runBlueprintSmoke(smoke: BlueprintSmoke, rules: ContractRule[]): CaseResult {
  const phases = readBlueprintPhases(smoke.path);
  const designIndexes = phases
    .map((phase, index) => ({ phase, index }))
    .filter(({ phase }) => phase.skill.startsWith('design-'))
    // whole-skill-mockup-refine runs verify/mockup-content-coverage as an internal
    // BLOCKING step, so the refine phase carries no adjacent verify/audit phases.
    .filter(({ phase }) => !phase.subroutines?.includes('phases/whole-skill-mockup-refine'));
  const adjacency = designIndexes.every(({ phase, index }) => {
    const auditIndex = phase.skill === 'design-create-mockup' ? index + 2 : index + 1;
    const contentVerify = phases[index + 1];
    const mockupCoverage = phase.skill !== 'design-create-mockup'
      || (contentVerify?.name === `${phase.name}-content-verify`
        && contentVerify.skill === 'test-verify'
        && contentVerify.subroutines?.includes('verify/mockup-content-coverage'));
    const audit = phases[auditIndex];
    return audit?.name === `${phase.name}-impeccable-audit`
      && audit.skill === 'test-audit-design-impeccable'
      && mockupCoverage;
  });
  const status = adjacency && hardFailBlocks(rules) ? 'pass' : 'fail';
  return { name: `smoke-${smoke.family}-hard-fail-audit`, status };
}

function runPitchNonApplicableSmoke(): CaseResult {
  const phases = readBlueprintPhases('.claude/workspaces/pitch/blueprints/client-pitch-presentation.md');
  const hasDesignPhase = phases.some((phase) => phase.skill.startsWith('design-'));
  return { name: 'smoke-pitch-design-audit-non-applicable', status: hasDesignPhase ? 'fail' : 'pass' };
}

function run(): CaseResult[] {
  const contract = readContract();
  const pass1Rules = contract.rules.filter((rule) => rule.binds_to_pass === 1);
  pass1Rules.forEach(validateRuleShape);
  const cases = readdirSync(fixtureRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const fixtureResults = cases.map((caseName) => runCase(caseName, pass1Rules));
  const blueprintSmokes = [
    { family: 'website', path: '.claude/workspaces/website/blueprints/local-business-website.md' },
    { family: 'landing-pages', path: '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md' },
    { family: 'seo', path: '.claude/workspaces/seo/blueprints/satellite-network.md' }
  ].map((smoke) => runBlueprintSmoke(smoke, pass1Rules));
  return [...fixtureResults, ...blueprintSmokes, runPitchNonApplicableSmoke()];
}

const results = run();
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}`);
if (failed.length > 0) throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
