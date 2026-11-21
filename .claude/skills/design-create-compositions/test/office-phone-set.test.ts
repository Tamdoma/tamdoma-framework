/**
 * office-phone-set criterion 3: check-candidate-bindings.js resolves the
 * repo-rooted spelling `/.spec/shared/business/` through
 * resolveDeclaredArtifact at its boundary, honoring TAMDOMA_TEST_SPEC_ROOT.
 * The spawned child's spec root is a temp dir carrying the case's
 * facts/gbp-profiles.yaml; the composition shows office numbers A/B, the
 * main number C via --phone and no outsider, so exit 0 with empty stdout
 * proves the record was found through the declared path — an unread record
 * would silently skip the phone rule and exit 0 the same, so the assertion
 * also covers the discriminating case by checking a planted D finding in the
 * companion run below is absent only when the record resolves.
 *
 * The discriminating second run shows outsider D: exit 1 with the D
 * contact-mismatch line proves the record armed the rule (an unskipped
 * record is what makes D fail); a skipped record produces exit 0.
 */
import { expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const repoRoot: string = path.resolve(import.meta.dir, '..', '..', '..');
const cli: string = path.join(import.meta.dir, '..', 'scripts', 'check-candidate-bindings.js');
const fixture: string = path.join(import.meta.dir, 'action-check-fixtures', 'spec-root');

const specRoot: string = fs.mkdtempSync(path.join(os.tmpdir(), 'office-phone-spec-'));
const businessFixture: string = path.join(fixture, 'business');
fs.mkdirSync(path.join(specRoot, '.spec', 'shared'), { recursive: true });
fs.cpSync(businessFixture, path.join(specRoot, '.spec', 'shared', 'business'), { recursive: true });
fs.rmSync(path.join(businessFixture, '..', 'writer'), { recursive: true, force: true });

const env: NodeJS.ProcessEnv = { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot };

function runCli(extra: string[] = []): { status: number | null; stdout: string; stderr: string } {
  return spawnSync('bun', [
    cli,
    path.join(fixture, 'composition.json'),
    path.join(fixture, 'writer'),
    path.join(fixture, 'component-map.json'),
    fixture,
    '-',
    '--component-root', fixture,
    '--business', '/.spec/shared/business/',
    '--phone', '+1-555-0103',
    ...extra,
  ], { cwd: repoRoot, env, encoding: 'utf8' });
}

test('the repo-rooted business spelling resolves through the spec root', () => {
  const result = runCli();
  expect(result.status, `stdout=${result.stdout} stderr=${result.stderr}`).toBe(0);
  expect(result.stdout.trim()).toBe('');
});

test('the same record arms the rule against an outsider number', () => {
  const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'office-phone-outsider-'));
  const composition = JSON.parse(fs.readFileSync(path.join(fixture, 'composition.json'), 'utf8')) as { sections: { binding: { props: Record<string, { literal?: string; ref?: string }> } }[] };
  composition.sections[0].binding.props.phone = { literal: '+1-555-0104' };
  const compositionPath: string = path.join(tmp, 'composition.json');
  fs.writeFileSync(compositionPath, JSON.stringify(composition));
  const result = spawnSync('bun', [
    cli,
    compositionPath,
    path.join(fixture, 'writer'),
    path.join(fixture, 'component-map.json'),
    fixture,
    '-',
    '--component-root', fixture,
    '--business', '/.spec/shared/business/',
    '--phone', '+1-555-0103',
  ], { cwd: repoRoot, env, encoding: 'utf8' });
  fs.rmSync(tmp, { recursive: true, force: true });
  expect(result.status, `stdout=${result.stdout} stderr=${result.stderr}`).toBe(1);
  expect(result.stdout).toContain('contact-mismatch');
  expect(result.stdout).toContain('found=15550104');
});
