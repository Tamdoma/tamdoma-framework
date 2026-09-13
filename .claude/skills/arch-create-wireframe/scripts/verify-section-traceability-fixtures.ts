#!/usr/bin/env bun

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

type Verdict = 'PASS' | 'FAIL';
type HaltCode = 'SOURCE_MAP_MISSING' | 'UNBACKED_SECTION' | 'INVALID_SOURCE_TIER' | 'UNADDRESSED_CONSENSUS_SECTION';

interface ExpectedScenario {
  name: string;
  path: string;
  expect: Verdict;
  codes: HaltCode[];
  assert_hook_parse?: boolean;
}

interface ExpectedFile {
  scenarios: ExpectedScenario[];
}

interface GateOutput {
  verdict: Verdict;
  codes: HaltCode[];
  details: string[];
}

interface FixtureResult {
  name: string;
  status: 'pass' | 'fail';
  message: string;
}

const fixtureRoot = '.claude/skills/arch-create-wireframe/test/section-traceability';
const gateScript = '.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts';

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function assertHookParse(path: string): void {
  const content = readFileSync(path, 'utf8');
  const sectionsMatch = content.match(/## Sections[^\n]*\n([\s\S]*?)(?=\n## |$)/i);
  if (!sectionsMatch) throw new Error(`${path} missing ## Sections block`);
  const numberedItems = Array.from(sectionsMatch[1].matchAll(/^\s*(\d+)[.)]\s+(.+)$/gm));
  if (numberedItems.length === 0) throw new Error(`${path} has no numbered section items`);
  for (let index = 0; index < numberedItems.length; index++) {
    const expectedNumber = index + 1;
    const actualNumber = Number.parseInt(numberedItems[index][1], 10);
    const sectionId = numberedItems[index][2].trim();
    if (actualNumber !== expectedNumber) throw new Error(`${path} expected section ${expectedNumber}, got ${actualNumber}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(sectionId)) throw new Error(`${path} invalid section id ${sectionId}`);
  }
}

function sameCodes(actual: HaltCode[], expected: HaltCode[]): boolean {
  return JSON.stringify([...actual].sort()) === JSON.stringify([...expected].sort());
}

function runScenario(fixtureName: string, fixturePath: string, scenario: ExpectedScenario): FixtureResult {
  const name = `${fixtureName}/${scenario.name}`;
  const scenarioRoot = join(fixturePath, scenario.path);

  if (scenario.assert_hook_parse === true) {
    try {
      const wireframesDir = join(scenarioRoot, 'wireframes');
      for (const file of readdirSync(wireframesDir).filter((entry) => entry.endsWith('.md'))) {
        assertHookParse(join(wireframesDir, file));
      }
    } catch (error) {
      return { name, status: 'fail', message: error instanceof Error ? error.message : String(error) };
    }
  }

  const spawned = spawnSync(process.execPath, [
    gateScript,
    '--manifest', join(scenarioRoot, 'manifest.yaml'),
    '--output', scenarioRoot,
    '--research', join(scenarioRoot, '_section-research.yaml'),
    '--ia', join(scenarioRoot, 'ia-sections.yaml'),
    '--json'
  ], { encoding: 'utf8' });

  let gate: GateOutput;
  try {
    gate = JSON.parse(spawned.stdout) as GateOutput;
  } catch {
    return {
      name,
      status: 'fail',
      message: `gate exited ${spawned.status ?? 'null'} with unparseable stdout; stderr: ${spawned.stderr.trim()}`
    };
  }

  const ok = gate.verdict === scenario.expect && sameCodes(gate.codes, scenario.codes);
  return {
    name,
    status: ok ? 'pass' : 'fail',
    message: ok ? '' : `expected ${scenario.expect} ${scenario.codes.join(',')}; got ${gate.verdict} ${gate.codes.join(',')} ${gate.details.join('; ')}`
  };
}

function fixtureDirectories(): string[] {
  return readdirSync(fixtureRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(fixtureRoot, entry.name))
    .filter((path) => existsSync(join(path, 'expected.json')))
    .sort();
}

const results = fixtureDirectories().flatMap((fixturePath) => {
  const expected = readJson<ExpectedFile>(join(fixturePath, 'expected.json'));
  return expected.scenarios.map((scenario) => runScenario(basename(fixturePath), fixturePath, scenario));
});

const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}${result.message.length === 0 ? '' : ` - ${result.message}`}`);
if (failed.length > 0) throw new Error(`section traceability fixture failures: ${failed.map((result) => result.name).join(', ')}`);

console.log('[PASS] section traceability fixtures verified');
