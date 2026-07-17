#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { assertContains, assertEqual, assertFalse, assertTrue } from './harness/asserts';
import { finish, test } from './harness/test-harness';

interface PackageManifest {
  scripts: Record<string, string>;
}

const sourceRoot = path.resolve(__dirname, '../../..');
const manifest = JSON.parse(fs.readFileSync(path.join(sourceRoot, 'package.json'), 'utf8')) as PackageManifest;
const guardCommand = 'bun .claude/hooks/scripts/run-with-root-state-guard.ts -- --';

function script(name: string): string {
  const value = manifest.scripts[name];
  if (!value) {
    throw new Error(`Missing package script: ${name}`);
  }
  return value;
}

function occurrences(value: string, needle: string): number {
  return value.split(needle).length - 1;
}

function invokesPublicHooksVerify(value: string): boolean {
  return /(?:^|&&\s*)bun run hooks:verify(?:\s|&&|$)/.test(value);
}

function invokesPublicFrameworkVerify(value: string): boolean {
  return /(?:^|&&\s*)bun run framework:verify(?:\s|&&|$)/.test(value);
}

test('public and core verification script names all exist', () => {
  for (const name of ['hooks:verify', 'hooks:verify:core', 'framework:verify', 'framework:verify:core']) {
    assertTrue(typeof manifest.scripts[name] === 'string', `${name} should exist`);
  }
});

test('hooks public wrapper invokes one guard over only hooks core', () => {
  const value = script('hooks:verify');
  assertEqual(occurrences(value, guardCommand), 1, 'hooks public guard count');
  assertEqual(value, `${guardCommand} bun run hooks:verify:core`, 'hooks public script');
  assertFalse(value.includes('framework:verify'), 'hooks public wrapper should not invoke framework verification');
});

test('framework public wrapper invokes one guard over only framework core', () => {
  const value = script('framework:verify');
  assertEqual(occurrences(value, guardCommand), 1, 'framework public guard count');
  assertEqual(value, `${guardCommand} bun run framework:verify:core`, 'framework public script');
  assertFalse(value.includes('hooks:verify'), 'framework public wrapper should not invoke hooks verification directly');
});

test('framework core enters through hooks core exactly once', () => {
  const value = script('framework:verify:core');
  assertEqual(occurrences(value, 'bun run hooks:verify:core'), 1, 'framework core hooks-core count');
  assertFalse(invokesPublicHooksVerify(value), 'framework core should not call public hooks wrapper');
  assertFalse(value.includes(guardCommand), 'framework core should not invoke the guard');
});

test('core scripts never call public verification wrappers', () => {
  for (const name of ['hooks:verify:core', 'framework:verify:core']) {
    const value = script(name);
    assertFalse(invokesPublicHooksVerify(value), `${name} should not call public hooks wrapper`);
    assertFalse(invokesPublicFrameworkVerify(value), `${name} should not call public framework wrapper`);
    assertFalse(value.includes(guardCommand), `${name} should not call guard directly`);
  }
});

test('hooks core includes the focused strict fixture-helper check', () => {
  assertContains(
    script('hooks:verify:core'),
    'bun run hooks:typecheck:state-fixtures',
    'hooks core strict helper check'
  );
});

finish();
