/**
 * handoff-input-contract.test.ts
 *
 * Owner file for the audit-phase-inputs leaf done-criterion 2:
 * the contracts checker refuses a subroutine that declares `handoff` as an
 * input key, naming the file and the key, and accepts the live tree where the
 * nine phase subroutines no longer declare it.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { toExitCode, verifyContracts } from '../../workflow/scripts/contracts-verify';
import { renderLogFactsContract } from '../infrastructure/log-facts';

interface FixtureTree {
  [relativePath: string]: string;
}

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

function setupFixture(tree: FixtureTree): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-input-contract-'));
  cleanupPaths.push(root);
  for (const [relativePath, content] of Object.entries(tree)) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
  // The freshness check runs on every fixture root; give each one the
  // renderer's current bytes so only the tree under test decides staleness.
  fs.mkdirSync(path.join(root, '.claude', 'skills', '_shared'), { recursive: true });
  fs.writeFileSync(
    path.join(root, '.claude', 'skills', '_shared', 'log-facts-contract.md'),
    renderLogFactsContract()
  );
  return root;
}

const PACKAGE_JSON = JSON.stringify({
  scripts: {
    'contracts:verify': 'bun .claude/workflow/scripts/contracts-verify.ts',
    'framework:verify': 'bun run contracts:verify'
  }
});

const subroutine = (inputsYaml: string): string => [
  '---',
  'name: phases/whole-skill-broken',
  'parent_skill: fixture-skill',
  'version: "1.0.0"',
  'description: Fixture phase subroutine.',
  inputsYaml,
  '---',
  '',
  '# Fixture Subroutine'
].join('\n');

const baseTree = (tree: FixtureTree): FixtureTree => ({
  'package.json': PACKAGE_JSON,
  '.claude/workflow/scripts/contracts-verify.ts': '// fixture verifier\n',
  '.claude/workflow/orchestrator/verification.md': '# Verification\n',
  '.claude/hooks/validation/validate-handoff-schema.ts': '// fixture handoff schema\n',
  ...tree
});

test('contracts checker refuses a subroutine declaring handoff as an input key', () => {
  const root = setupFixture(baseTree({
    '.claude/skills/fixture-skill/subroutines/phases/whole-skill-broken.md': subroutine([
      'inputs:',
      '  required:',
      '    - key: handoff',
      '      type: object',
      '      description: "Validated handoff-v1 object."'
    ].join('\n'))
  }));
  const report = verifyContracts(root);
  expect(
    report.handoffInputDeclarations.length,
    `expected handoff input declarations findings, got report: ${JSON.stringify(report)}`
  ).toBeGreaterThan(0);
  const finding = report.handoffInputDeclarations[0];
  expect(finding.includes('whole-skill-broken.md'), `finding should name the file: ${finding}`).toBe(true);
  expect(finding.includes('handoff'), `finding should name the key: ${finding}`).toBe(true);
  expect(toExitCode(report)).toBe(1);
});

test('contracts checker refuses handoff declared under inputs.optional', () => {
  const root = setupFixture(baseTree({
    '.claude/skills/fixture-skill/subroutines/phases/whole-skill-broken.md': subroutine([
      'inputs:',
      '  optional:',
      '    - key: handoff',
      '      type: object',
      '      description: "Validated handoff-v1 object."'
    ].join('\n'))
  }));
  const report = verifyContracts(root);
  expect(report.handoffInputDeclarations.length).toBeGreaterThan(0);
  expect(toExitCode(report)).toBe(1);
});

test('contracts checker accepts subroutines without a handoff input declaration', () => {
  const root = setupFixture(baseTree({
    '.claude/skills/fixture-skill/subroutines/phases/whole-skill-ok.md': subroutine([
      'inputs:',
      '  required:',
      '    - key: target_url',
      '      type: string',
      '      description: "Target URL."'
    ].join('\n'))
  }));
  const report = verifyContracts(root);
  expect(report.handoffInputDeclarations).toEqual([]);
});
