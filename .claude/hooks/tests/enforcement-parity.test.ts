/**
 * Enforcement Fixture Tests
 *
 * Runs fixture cases from harness/fixtures/ against the v2 enforcement
 * engine inside a temp project root. The fixture root reaches spawned
 * hooks through CLAUDE_PROJECT_DIR and the spawn cwd; the harness module
 * is required after env setup so its state path binds to the fixture.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('enforcement-parity-');
const fixtureRoot = project.root;
fs.symlinkSync(
  path.join(sourceRoot, '.claude'),
  path.join(fixtureRoot, '.claude'),
  process.platform === 'win32' ? 'junction' : 'dir'
);

const {
  runCliHook,
  clearTestState,
  setupTestState,
  matchExpected
} = require('./harness/run-hook') as typeof import('./harness/run-hook');

const FIXTURES_DIR = path.join(__dirname, 'harness', 'fixtures');

interface FixtureCase {
  name: string;
  setup?: Record<string, unknown>;
  input: Record<string, unknown>;
  expected: Parameters<typeof matchExpected>[1];
}

interface Fixture {
  name: string;
  hook: string;
  cases: FixtureCase[];
}

function loadFixtures(): Fixture[] {
  if (!fs.existsSync(FIXTURES_DIR)) {
    throw new Error(`Fixtures directory not found: ${FIXTURES_DIR}`);
  }

  return fs.readdirSync(FIXTURES_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const content = fs.readFileSync(path.join(FIXTURES_DIR, file), 'utf8');
      const fixture = JSON.parse(content) as Omit<Fixture, 'name'>;
      return { name: file.replace('.json', ''), ...fixture };
    });
}

afterAll(() => {
  project.cleanup();
});

for (const fixture of loadFixtures()) {
  for (const testCase of fixture.cases) {
    test(`${fixture.name}: ${testCase.name}`, () => {
      clearTestState();
      if (testCase.setup && Object.keys(testCase.setup).length > 0) {
        setupTestState(testCase.setup);
      }

      const result = runCliHook(fixture.hook, testCase.input, {
        env: { TAMDOMA_ENFORCEMENT_ENGINE: 'v2' },
        cwd: fixtureRoot
      });

      const match = matchExpected(result, testCase.expected);
      expect(match.passed, match.errors.join('\n')).toBe(true);
    });
  }
}
