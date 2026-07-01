#!/usr/bin/env bun

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { atomicWrite } from '../scripts/atomic-write';
import { runDryRun } from '../scripts/run-dry-run';
import { ChangelogHalt } from '../scripts/lib/halt-codes';
import type { HandoffEnvelope } from '../scripts/lib/types';

const tempRoot = '.temp/cast-draft-changelog-fixtures';

interface CaseResult {
  name: string;
  status: 'pass' | 'fail';
}

function writeText(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, value);
}

function workspace(name: string): string {
  const root = join(tempRoot, name);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  execFileSync('git', ['-C', root, 'init'], { stdio: 'ignore' });
  execFileSync('git', ['-C', root, 'config', 'user.email', 'fixtures@example.test'], { stdio: 'ignore' });
  execFileSync('git', ['-C', root, 'config', 'user.name', 'Fixtures'], { stdio: 'ignore' });
  writeText(join(root, 'src', 'pages', 'checkout.astro'), '<h1>Checkout</h1>\n');
  writeText(join(root, 'src', 'lib', 'pricing.ts'), 'export const price = 1;\n');
  execFileSync('git', ['-C', root, 'add', '.'], { stdio: 'ignore' });
  execFileSync('git', ['-C', root, 'commit', '-m', 'fixture base'], { stdio: 'ignore' });
  return root;
}

function addDeployConfig(root: string): void {
  writeText(join(root, '.spec', 'workspaces', 'website', 'infrastructure', 'deploy.yaml'), [
    'worker:',
    '  canonical_host: www.example.test',
    ''
  ].join('\n'));
}

function change(root: string, file: string, value: string): void {
  writeText(join(root, file), value);
}

function handoff(root: string, narrative: string, overrides: Partial<HandoffEnvelope['inputs']> = {}): HandoffEnvelope {
  return {
    $schema: 'handoff-v1',
    inputs: {
      workspace_root: resolve(root),
      mode: 'dry-run',
      frozen_date: '2026-07-01',
      slug: 'fixture-update',
      change_narrative: narrative,
      proof_source: { type: 'git-workspace' },
      ...overrides
    },
    outputs: {}
  };
}

function expectHalt(name: string, code: string, action: () => void): CaseResult {
  try {
    action();
    return { name, status: 'fail' };
  } catch (error) {
    if (error instanceof ChangelogHalt && error.code === code) return { name, status: 'pass' };
    throw error;
  }
}

function run(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('terse-honest-bullets');
    change(root, 'src/lib/pricing.ts', 'export const price = 2;\n');
    const changelog = runDryRun(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]'));
    results.push({ name: 'TERSE_HONEST_BULLETS_PASS', status: changelog.bodyMarkdown.includes('Pricing display') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('unsourced-claim');
    change(root, 'src/lib/pricing.ts', 'export const price = 3;\n');
    results.push(expectHalt('UNSOURCED_CLAIM_FAIL', 'UNSOURCED_CLAIM', () => {
      runDryRun(handoff(root, '- Pricing display now matches the approved offer.'));
    }));
  }

  {
    const root = workspace('noncanonical-link');
    addDeployConfig(root);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    results.push(expectHalt('NON_CANONICAL_LINK_FAIL', 'NON_CANONICAL_LINK', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:https://wrong.example.test/checkout/]'));
    }));
  }

  {
    const root = workspace('no-link-non-site');
    change(root, 'src/lib/pricing.ts', 'export const price = 4;\n');
    const changelog = runDryRun(handoff(root, '- Pricing rules were simplified for invoices. [area:Billing] [source:src/lib/pricing.ts]'));
    results.push({ name: 'NO_LINK_NON_SITE_PASS', status: changelog.canonicalDomain === undefined ? 'pass' : 'fail' });
  }

  {
    const root = workspace('deploy-gate');
    addDeployConfig(root);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    const writeHandoff: HandoffEnvelope = { ...handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:/checkout/]'), inputs: { ...handoff(root, '').inputs, mode: 'write', change_narrative: '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:/checkout/]' } };
    const result = atomicWrite(writeHandoff);
    const second = atomicWrite(writeHandoff);
    const output = readFileSync(result.output_path, 'utf8');
    results.push({ name: 'UNPUBLISHED_DEPLOY_GATE_OUTPUT', status: result.written && !second.written && output.includes('status: deploy-gated') && output.includes('publish before sending') && output.includes('https://www.example.test/checkout/') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('humanizer-fail');
    change(root, 'src/lib/pricing.ts', 'export const price = 5;\n');
    results.push(expectHalt('HUMANIZER_FAIL', 'HUMANIZER_BLOCKED', () => {
      runDryRun(handoff(root, '- As an AI language model, pricing was updated. [area:Pricing] [source:src/lib/pricing.ts]'));
    }));
  }

  {
    const root = workspace('provided-file-list-unchanged');
    results.push(expectHalt('PROVIDED_FILE_LIST_UNCHANGED_FAIL', 'CLAIMED_FILE_UNCHANGED', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro]', {
        proof_source: { type: 'provided-file-list', files: ['src/pages/checkout.astro'] }
      }));
    }));
  }

  return results;
}

rmSync(tempRoot, { recursive: true, force: true });
const results = run();
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}`);
rmSync(tempRoot, { recursive: true, force: true });
if (existsSync(join('.temp', 'cast-draft-changelog-fixtures'))) rmSync(join('.temp', 'cast-draft-changelog-fixtures'), { recursive: true, force: true });
if (failed.length > 0) throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
