#!/usr/bin/env bun

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { QualityContext } from './quality-contract.ts';

// A fixture repository the count self-tests measure against. Its command adapter throws, because a
// count assertion that reaches a subprocess is measuring the machine rather than the resolution.
export function fixtureContext(root: string, absoluteScopes: string[]): QualityContext {
  const scriptsDir = path.join(root, 'issues', '.scripts');
  const runDir = path.join(root, 'issues', 'run', 'quality');
  return {
    repoRoot: root,
    scriptsDir,
    runDir,
    scopes: absoluteScopes.map((scope) => path.relative(root, scope).replace(/\\/g, '/')),
    absoluteScopes,
    effectiveTsconfig: path.join(runDir, 'tsconfig.json'),
    effectiveKnip: path.join(runDir, 'knip.json'),
    runCommand: () => {
      throw new Error('quality self-test: unexpected fixture subprocess');
    },
    report: () => {}
  };
}

export interface CountFixtureWorld {
  positive: QualityContext;
  empty: QualityContext;
  absent: QualityContext;
  ignoredOnly: QualityContext;
  dependencyPositive: string;
  dependencyZero: string;
  duplicationPositive: string;
  duplicationZero: string;
  buildOutput: string;
  emptyOutput: string;
}

// The four fixture repositories and the four canned analyzer reports every count assertion measures
// against: one populated, one empty, one whose scopes do not exist, and one whose only file is
// ignored.
export function countFixtureWorld(root: string): CountFixtureWorld {
  const scriptsDir = path.join(root, 'issues', '.scripts');
  const sourceDir = path.join(root, 'src');
  fs.mkdirSync(scriptsDir, { recursive: true });
  fs.mkdirSync(sourceDir, { recursive: true });
  const empty = fixtureContext(path.join(root, 'empty'), [
    path.join(root, 'empty', 'issues', '.scripts'),
    path.join(root, 'empty', 'src')
  ]);
  for (const scope of empty.absoluteScopes) fs.mkdirSync(scope, { recursive: true });
  const entrySource = "if (import.meta.main && process.argv.includes('--self-test')) console.log('ok');\n";
  fs.writeFileSync(path.join(scriptsDir, 'quality.ts'), entrySource);
  fs.writeFileSync(path.join(sourceDir, 'consumer-entry.ts'), entrySource);
  const positive = fixtureContext(root, [scriptsDir, sourceDir]);
  fs.mkdirSync(positive.runDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nbranch_prefix: worktree-\ngate:\n  secrets_scanner_version: 0.0.0-fixture\n  certificate_path: issues/certificates/gate.jsonl\n'
  );
  fs.writeFileSync(
    positive.effectiveKnip,
    '{"entry":["./**/*.ts","../../src/**/*.ts"],"project":["./**/*.ts","../../src/**/*.ts"],"ignore":[]}\n'
  );
  const ignoredScripts = path.join(root, 'ignored', 'issues', '.scripts');
  const ignoredOnly = fixtureContext(path.join(root, 'ignored'), [ignoredScripts]);
  fs.mkdirSync(path.join(ignoredScripts, '.build-check'), { recursive: true });
  fs.mkdirSync(ignoredOnly.runDir, { recursive: true });
  fs.writeFileSync(path.join(ignoredScripts, '.build-check', 'ignored.ts'), entrySource);
  fs.writeFileSync(
    ignoredOnly.effectiveKnip,
    '{"entry":["./**/*.ts"],"project":["./**/*.ts"],"ignore":[".build-check/**"]}\n'
  );
  const buildOutput = path.join(root, 'build-output');
  const emptyOutput = path.join(root, 'empty-output');
  fs.mkdirSync(buildOutput);
  fs.mkdirSync(emptyOutput);
  fs.writeFileSync(path.join(buildOutput, 'consumer-entry.js'), '');
  const report = (name: string, body: string): string => {
    const reportPath = path.join(root, `${name}.json`);
    fs.writeFileSync(reportPath, body);
    return reportPath;
  };
  return {
    positive,
    empty,
    absent: fixtureContext(path.join(root, 'absent'), [
      path.join(root, 'absent', 'issues', '.scripts'),
      path.join(root, 'absent', 'src')
    ]),
    ignoredOnly,
    dependencyPositive: report('dependency-positive', '{"summary":{"totalCruised":1}}'),
    dependencyZero: report('dependency-zero', '{"summary":{"totalCruised":0}}'),
    duplicationPositive: report('duplication-positive', '{"statistics":{"total":{"sources":1}}}'),
    duplicationZero: report('duplication-zero', '{"statistics":{"total":{"sources":0}}}'),
    buildOutput,
    emptyOutput
  };
}
