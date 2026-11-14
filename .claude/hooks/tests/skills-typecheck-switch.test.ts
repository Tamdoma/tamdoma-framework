import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');

interface PackageManifest {
  scripts: Record<string, string>;
}

const manifest = JSON.parse(fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8')) as PackageManifest;

function hasMember(value: string, name: string): boolean {
  return value.split(/\s*&&\s*|\s+/).includes(name);
}

const DELETED_SCRIPTS = [
  'test:migrate-deploy-workers:typecheck',
  'test:redirect-continuity:tsc',
  'ahrefs:typecheck'
];

describe('skills-typecheck-switch', () => {

  test('skills:typecheck is the tsconfig.skills.json project compile and cheap still runs it', () => {
    expect(manifest.scripts['skills:typecheck'], 'skills:typecheck body').toBe(
      'tsc --noEmit -p tsconfig.skills.json'
    );
    const cheap = manifest.scripts['framework:verify:cheap'];
    expect(typeof cheap === 'string', 'framework:verify:cheap should exist').toBe(true);
    expect(hasMember(cheap, 'skills:typecheck'), 'framework:verify:cheap must include skills:typecheck').toBe(true);
  });

  test('no package.json script is named, or names, the deleted checks', () => {
    for (const name of DELETED_SCRIPTS) {
      expect(manifest.scripts[name], `${name} must be deleted`).toBeUndefined();
    }
    for (const [scriptName, body] of Object.entries(manifest.scripts)) {
      for (const name of DELETED_SCRIPTS) {
        expect(body.includes(name), `${scriptName} must not name ${name}`).toBe(false);
      }
    }
    expect(
      fs.existsSync(path.join(sourceRoot, 'tsconfig.ahrefs.json')),
      'tsconfig.ahrefs.json must be deleted'
    ).toBe(false);
  });

  test('test:redirect-continuity runs only the fixtures check', () => {
    expect(manifest.scripts['test:redirect-continuity'], 'test:redirect-continuity body').toBe(
      'bun run --sequential --no-exit-on-error test:redirect-continuity:fixtures'
    );
    const restB = manifest.scripts['framework:verify:rest-b'];
    expect(typeof restB === 'string', 'framework:verify:rest-b should exist').toBe(true);
    expect(hasMember(restB, 'test:redirect-continuity'), 'framework:verify:rest-b must keep test:redirect-continuity').toBe(true);
  });

  test('the fixed-list lesson is retired and its history records Applied', () => {
    const lessons = fs.readFileSync(path.join(sourceRoot, 'learnings', 'LESSONS.md'), 'utf8');
    expect(
      lessons.includes('learnings/history/2026-11-13-skills-typecheck-fixed-list.md'),
      'LESSONS.md must no longer name the fixed-list history file'
    ).toBe(false);
    const history = fs.readFileSync(
      path.join(sourceRoot, 'learnings', 'history', '2026-11-13-skills-typecheck-fixed-list.md'),
      'utf8'
    );
    expect(
      /Applied \d{4}-\d{2}-\d{2} by package\.json \(skills:typecheck\): skills:typecheck runs tsc -p tsconfig\.skills\.json, whose include covers every \.claude\/skills\/\*\*\/\*\.ts script\n?$/.test(history),
      'history file must end with the Applied line'
    ).toBe(true);
  });
});
