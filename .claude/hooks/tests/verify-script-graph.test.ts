#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';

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
    expect(typeof manifest.scripts[name] === 'string', `${name} should exist`).toBe(true);
  }
});

test('hooks public wrapper invokes one guard over only hooks core', () => {
  const value = script('hooks:verify');
  expect(occurrences(value, guardCommand), 'hooks public guard count').toBe(1);
  expect(value, 'hooks public script').toBe(`${guardCommand} bun run hooks:verify:core`);
  expect(value.includes('framework:verify'), 'hooks public wrapper should not invoke framework verification').toBe(false);
});

test('framework public wrapper invokes one guard over only framework core', () => {
  const value = script('framework:verify');
  expect(occurrences(value, guardCommand), 'framework public guard count').toBe(1);
  expect(value, 'framework public script').toBe(`${guardCommand} bun run framework:verify:core`);
  expect(value.includes('hooks:verify'), 'framework public wrapper should not invoke hooks verification directly').toBe(false);
});

test('framework core enters through hooks core exactly once', () => {
  const value = script('framework:verify:core');
  expect(occurrences(value, 'bun run hooks:verify:core'), 'framework core hooks-core count').toBe(1);
  expect(invokesPublicHooksVerify(value), 'framework core should not call public hooks wrapper').toBe(false);
  expect(value.includes(guardCommand), 'framework core should not invoke the guard').toBe(false);
});

test('core scripts never call public verification wrappers', () => {
  for (const name of ['hooks:verify:core', 'framework:verify:core']) {
    const value = script(name);
    expect(invokesPublicHooksVerify(value), `${name} should not call public hooks wrapper`).toBe(false);
    expect(invokesPublicFrameworkVerify(value), `${name} should not call public framework wrapper`).toBe(false);
    expect(value.includes(guardCommand), `${name} should not call guard directly`).toBe(false);
  }
});

test('hooks core includes the focused strict fixture-helper check', () => {
  expect(script('hooks:verify:core'), 'hooks core strict helper check').toContain('bun run hooks:typecheck:state-fixtures');
});

