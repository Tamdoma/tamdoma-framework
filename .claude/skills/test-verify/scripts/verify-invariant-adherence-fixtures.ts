#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

type FixtureVerdict = 'PASS' | 'FAIL';

interface RawDeclaration {
  id: string;
  status: 'active' | 'superseded';
  superseded_by?: string;
  verify_recipe: {
    kind: string;
    targets?: string[];
    path?: string;
  };
}

interface FixtureCase {
  name: string;
  workspace: string | null;
  declarations: RawDeclaration[];
  handoff: {
    operator_invariant_refs?: string[];
    outputs?: Record<string, string>;
  };
  files: string[];
  expect: FixtureVerdict;
  expect_code?: string;
}

interface FixtureResult {
  verdict: FixtureVerdict;
  citations: string[];
}

const fixtureRoot = path.resolve(__dirname, '..', 'kit', 'fixtures', 'invariant-adherence');

function readFixture(filePath: string): FixtureCase {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as FixtureCase;
}

function declarationPath(workspace: string, id: string): string {
  return `.spec/workspaces/${workspace}/orchestrator/invariants/${id}.md`;
}

function runFixture(fixture: FixtureCase): FixtureResult {
  if (!fixture.workspace) {
    return { verdict: 'PASS', citations: ['no active workspace'] };
  }

  const declarations = new Map(fixture.declarations.map((declaration) => [declaration.id, declaration]));
  const files = new Set(fixture.files);
  const refs = fixture.handoff.operator_invariant_refs || [];
  const citations: string[] = [];

  for (const ref of refs) {
    const declaration = declarations.get(ref);
    if (!declaration) {
      return { verdict: 'FAIL', citations: [`INV_DECLARATION_NOT_FOUND: ${declarationPath(fixture.workspace, ref)}`] };
    }
    if (declaration.status === 'superseded') {
      citations.push(`${ref} superseded by ${declaration.superseded_by || 'undefined'}`);
      continue;
    }

    if (declaration.verify_recipe.kind === 'artifact-presence') {
      const target = declaration.verify_recipe.path || '';
      if (!files.has(target)) {
        return { verdict: 'FAIL', citations: [`artifact missing: ${target}`] };
      }
      citations.push(`artifact present: ${target}`);
      continue;
    }

    if (declaration.verify_recipe.kind === 'artifact-matrix') {
      const outputs = new Set(Object.values(fixture.handoff.outputs || {}));
      for (const target of declaration.verify_recipe.targets || []) {
        if (!outputs.has(target)) {
          return { verdict: 'FAIL', citations: [`matrix target missing: ${target}`] };
        }
        citations.push(`matrix target present: ${target}`);
      }
      continue;
    }

    return { verdict: 'FAIL', citations: [`FAIL: INV_UNSUPPORTED_RECIPE_KIND: ${declaration.verify_recipe.kind}`] };
  }

  return { verdict: 'PASS', citations };
}

let passed = 0;
let failed = 0;

for (const entry of fs.readdirSync(fixtureRoot).sort()) {
  const casePath = path.join(fixtureRoot, entry, 'case.json');
  if (!fs.existsSync(casePath)) {
    continue;
  }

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
