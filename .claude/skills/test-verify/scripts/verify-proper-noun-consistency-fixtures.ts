#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { deriveSourceRecordKey, generateAllowedSurfaceForms, type EvidenceRecord } from '../../test-content-quality/scripts/proper-noun-core';

type FixtureVerdict = 'PASS' | 'FAIL';

interface FixtureCase {
  name: string;
  design_records: EvidenceRecord[];
  writing_records: EvidenceRecord[];
  design_surfaces: string[];
  writing_surfaces: string[];
  expect: FixtureVerdict;
  expect_code?: string;
}

interface FixtureResult {
  verdict: FixtureVerdict;
  citations: string[];
}

const fixtureRoot = path.resolve(__dirname, '..', 'kit', 'fixtures', 'proper-noun-consistency');

function readFixture(filePath: string): FixtureCase {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as FixtureCase;
}

function runFixture(fixture: FixtureCase): FixtureResult {
  const designKeys = resolveKeys(fixture.design_records, fixture.design_surfaces);
  const writingKeys = resolveKeys(fixture.writing_records, fixture.writing_surfaces);
  if (designKeys.unresolved.length > 0) return { verdict: 'FAIL', citations: designKeys.unresolved.map((surface) => `DESIGN_SURFACE_UNRESOLVED: ${surface}`) };
  if (writingKeys.unresolved.length > 0) return { verdict: 'FAIL', citations: writingKeys.unresolved.map((surface) => `WRITING_SURFACE_UNRESOLVED: ${surface}`) };
  if (designKeys.keys.size === 0 || writingKeys.keys.size === 0) return { verdict: 'PASS', citations: ['one phase has no proper noun surfaces'] };
  const missingInWriting = [...designKeys.keys].filter((key) => !writingKeys.keys.has(key));
  const missingInDesign = [...writingKeys.keys].filter((key) => !designKeys.keys.has(key));
  if (missingInWriting.length > 0 || missingInDesign.length > 0) {
    return { verdict: 'FAIL', citations: [...missingInWriting.map((key) => `WRITING_KEY_MISMATCH: ${key}`), ...missingInDesign.map((key) => `DESIGN_KEY_MISMATCH: ${key}`)] };
  }
  return { verdict: 'PASS', citations: [...designKeys.keys].map((key) => `proper noun key matched: ${key}`) };
}

function resolveKeys(records: EvidenceRecord[], surfaces: string[]): { keys: Set<string>; unresolved: string[] } {
  const allowlist = new Map(records.flatMap((record) => {
    const key = deriveSourceRecordKey(record);
    return generateAllowedSurfaceForms(record).map((surface) => [canonical(surface), key] as const);
  }));
  const keys = new Set<string>();
  const unresolved: string[] = [];
  for (const surface of surfaces) {
    const key = allowlist.get(canonical(surface));
    if (key) keys.add(key);
    else unresolved.push(surface);
  }
  return { keys, unresolved };
}

function canonical(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

let passed = 0;
let failed = 0;

for (const entry of fs.readdirSync(fixtureRoot).sort()) {
  const casePath = path.join(fixtureRoot, entry, 'case.json');
  if (!fs.existsSync(casePath)) continue;
  const fixture = readFixture(casePath);
  const result = runFixture(fixture);
  const codeMatch = fixture.expect_code === undefined || result.citations.some((citation) => citation.includes(fixture.expect_code!));
  if (result.verdict === fixture.expect && codeMatch) {
    passed++;
    console.log(`  [PASS] ${fixture.name}`);
  } else {
    failed++;
    console.log(`  [FAIL] ${fixture.name}`);
    console.log(`    expected ${fixture.expect} ${fixture.expect_code || ''}`);
    console.log(`    got ${result.verdict}: ${result.citations.join('; ')}`);
  }
}

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
