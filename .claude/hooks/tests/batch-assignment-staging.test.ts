import { afterAll, expect, test } from 'bun:test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const project: TempProjectRoot = createTempProjectRoot('batch-assignment-staging-');
mkdirSync(join(project.root, '.spec/orchestrator'), { recursive: true });
writeFileSync(join(project.root, '.spec/orchestrator/state.md'), '---\nworkspace: website\n---\n');
const { validateSpecPath, decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
const { preWriteValidation } = require('../index') as typeof import('../index');

afterAll(() => project.cleanup());

for (const category of ['development', 'writing', 'testing', 'architecture']) {
  test('prep can stage, publish and remove candidate assignments in ' + category, () => {
    const directory: string = '.spec/workspaces/website/context/' + category + '/acme-site/unit-specs/';
    const candidate: string = directory + '_batch-assignments.candidate.yaml';
    const canonical: string = directory + '_batch-assignments.yaml';
    expect(validateSpecPath(join(project.root, candidate)).allowed).toBe(true);
    expect(validateSpecPath(join(project.root, canonical)).allowed).toBe(true);
  });
}

for (const category of ['development', 'writing', 'testing', 'architecture']) {
  test('prep can stage, publish and write content-batch assignments in ' + category, () => {
    const directory: string = '.spec/workspaces/website/context/' + category + '/acme-site/';
    const candidate: string = directory + '_content-batch-assignments.candidate.yaml';
    const canonical: string = directory + '_content-batch-assignments.yaml';
    const manifest: string = directory + 'manifest.yaml';
    expect(validateSpecPath(join(project.root, candidate)).allowed).toBe(true);
    expect(validateSpecPath(join(project.root, canonical)).allowed).toBe(true);
    expect(validateSpecPath(join(project.root, manifest)).allowed).toBe(true);
    expect(decideSpecPath(directory + '_content-batch-assignments.other.yaml', 'website').allowed).toBe(false);
    for (const filePath of [candidate, canonical, manifest]) {
      const result = preWriteValidation(filePath, 'units: []\n');
      expect(result.allowed, 'Write hook should allow ' + filePath + ': ' + JSON.stringify(result.results)).toBe(true);
    }
    expect(preWriteValidation(directory + '_content-batch-assignments.other.yaml', 'units: []\n').allowed).toBe(false);
  });
}

test('legacy root context permits the same candidate assignments', () => {
  const candidate: string = '.spec/development/context/acme-site/unit-specs/_batch-assignments.candidate.yaml';
  expect(decideSpecPath(candidate, null).allowed).toBe(true);
});

test('legacy root context permits content-batch assignments at the project dir', () => {
  const directory: string = '.spec/development/context/acme-site/';
  expect(decideSpecPath(directory + '_content-batch-assignments.candidate.yaml', null).allowed).toBe(true);
  expect(decideSpecPath(directory + '_content-batch-assignments.yaml', null).allowed).toBe(true);
  expect(decideSpecPath(directory + 'manifest.yaml', null).allowed).toBe(true);
  expect(decideSpecPath(directory + '_content-batch-assignments.other.yaml', null).allowed).toBe(false);
});

test('candidate support keeps malformed names and inactive workspace writes blocked', () => {
  const directory: string = '.spec/workspaces/website/context/development/acme-site/unit-specs/';
  expect(decideSpecPath(directory + '_batch-assignments.other.yaml', 'website').allowed).toBe(false);
  expect(decideSpecPath(directory + '_batch-assignments.candidate.yaml', 'seo').allowed).toBe(false);
});

test('variant planner can write variant assignments and markdown briefs in unit-specs', () => {
  const directory: string = '.spec/workspaces/website/context/design/acme-site/unit-specs/';
  expect(validateSpecPath(join(project.root, directory + '_variant-assignments.yaml')).allowed).toBe(true);
  expect(validateSpecPath(join(project.root, directory + 'variant-01-brief.md')).allowed).toBe(true);
  expect(validateSpecPath(join(project.root, directory + 'variant-01.yaml')).allowed).toBe(true);
  expect(preWriteValidation(directory + '_variant-assignments.yaml', 'meta: {}\n').allowed).toBe(true);
  expect(preWriteValidation(directory + 'variant-01-brief.md', '# brief\n').allowed).toBe(true);
});

test('unit-specs still blocks non-spec extensions and malformed variant assignments names', () => {
  const directory: string = '.spec/workspaces/website/context/design/acme-site/unit-specs/';
  expect(decideSpecPath(directory + 'variant-01-brief.txt', 'website').allowed).toBe(false);
  expect(decideSpecPath(directory + '_variant-assignments.other.yaml', 'website').allowed).toBe(false);
  expect(decideSpecPath(directory + '_variant-assignments.candidate.yaml', 'website').allowed).toBe(false);
});

test('legacy root context permits variant assignments and markdown briefs', () => {
  const directory: string = '.spec/design/context/acme-site/unit-specs/';
  expect(decideSpecPath(directory + '_variant-assignments.yaml', null).allowed).toBe(true);
  expect(decideSpecPath(directory + 'variant-01-brief.md', null).allowed).toBe(true);
});
