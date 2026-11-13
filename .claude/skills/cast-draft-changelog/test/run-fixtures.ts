#!/usr/bin/env bun

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { atomicWrite } from '../scripts/atomic-write';
import { runChangelog } from '../scripts/run-changelog';
import { runDryRun } from '../scripts/run-dry-run';
import type { PageMapEntry } from '../../_shared/libraries/page-map/index.js';
import { ChangelogHalt } from '../scripts/lib/halt-codes';
import { parseHandoff, type HandoffEnvelope } from '../scripts/lib/types';

const tempRoot = mkdtempSync(join(tmpdir(), 'cast-draft-changelog-fixtures-'));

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

function addDeployConfig(root: string, workspaceName = 'website', host = 'www.example.test'): void {
  writeText(join(root, '.spec', 'workspaces', workspaceName, 'infrastructure', 'deploy.yaml'), [
    'worker:',
    `  canonical_host: ${host}`,
    ''
  ].join('\n'));
}

function writePageMap(root: string, entries: PageMapEntry[]): void {
  writeText(join(root, '.page-map.json'), `${JSON.stringify(entries, null, 2)}\n`);
}

function change(root: string, file: string, value: string): void {
  writeText(join(root, file), value);
}

function commit(root: string, message: string): void {
  execFileSync('git', ['-C', root, 'add', '.'], { stdio: 'ignore' });
  execFileSync('git', ['-C', root, 'commit', '-m', message], { stdio: 'ignore' });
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
    outputs: { log_path: '.spec/broadcasting/logs/client-changelog/run.json' }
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

function withCwd<T>(cwd: string, action: () => T): T {
  const originalCwd = process.cwd();
  process.chdir(cwd);
  try {
    return action();
  } finally {
    process.chdir(originalCwd);
  }
}

function dryRunContractCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('terse-honest-bullets');
    change(root, 'src/lib/pricing.ts', 'export const price = 2;\n');
    const changelog = runDryRun(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]'));
    results.push({ name: 'TERSE_HONEST_BULLETS_PASS', status: changelog.bodyMarkdown.includes('Pricing display') ? 'pass' : 'fail' });
    const deliverableDir = join(root, '.spec', 'broadcasting', 'deliverables', 'client-changelog');
    results.push({ name: 'DRY_RUN_NO_DELIVERABLE_DIR_WRITE', status: existsSync(deliverableDir) ? 'fail' : 'pass' });
  }

  {
    const root = workspace('unsourced-claim');
    change(root, 'src/lib/pricing.ts', 'export const price = 3;\n');
    results.push(expectHalt('UNSOURCED_CLAIM_FAIL', 'UNSOURCED_CLAIM', () => {
      runDryRun(handoff(root, '- Pricing display now matches the approved offer.'));
    }));
  }

  {
    const root = workspace('unchanged-source-claim');
    change(root, 'src/lib/pricing.ts', 'export const price = 33;\n');
    results.push(expectHalt('UNSOURCED_CLAIM_ASSERT_FAIL', 'UNSOURCED_CLAIM', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro]'));
    }));
  }

  return results;
}

function linkResolutionCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('noncanonical-link');
    addDeployConfig(root);
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    results.push(expectHalt('NON_CANONICAL_LINK_FAIL', 'NON_CANONICAL_LINK', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:https://wrong.example.test/checkout/]'));
    }));
  }

  {
    const root = workspace('malformed-link');
    addDeployConfig(root);
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    results.push(expectHalt('MALFORMED_LINK_FAIL', 'MALFORMED_LINK', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:checkout]'));
    }));
  }

  {
    const root = workspace('non-page-link-map');
    addDeployConfig(root);
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/lib/checkout-helper.ts', 'export const checkoutHelper = true;\n');
    results.push(expectHalt('LINK_UNMAPPED_NON_PAGE_FILE_FAIL', 'LINK_UNMAPPED_TO_CHANGED_PAGE', () => {
      runDryRun(handoff(root, '- Checkout helper copy is clearer. [area:Checkout] [source:src/lib/checkout-helper.ts] [url:/checkout/]'));
    }));
  }

  {
    const root = workspace('link-data-only-povrat');
    addDeployConfig(root);
    writePageMap(root, [{ route: '/povrat/', unit_id: 'povrat', data_file: 'src/data/povrat.json', template: 'src/pages/povrat.astro', sources: ['src/data/povrat.json', 'src/pages/povrat.astro'] }]);
    change(root, 'src/data/povrat.json', '{"updated":true}\n');
    const changelog = runDryRun(handoff(root, '- Return policy terms are clearer. [area:Policy] [source:src/data/povrat.json] [url:/povrat/]'));
    results.push({ name: 'LINK_DATA_ONLY_POVRAT_PASS', status: changelog.bodyMarkdown.includes('https://www.example.test/povrat/') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('link-dynamic-route');
    addDeployConfig(root);
    writePageMap(root, [{ route: '/blog/hello/', unit_id: 'hello', data_file: 'src/data/blog/hello.json', template: 'src/pages/blog/[slug].astro', sources: ['src/data/blog/hello.json', 'src/pages/blog/[slug].astro'] }]);
    change(root, 'src/data/blog/hello.json', '{"title":"Hello"}\n');
    const changelog = runDryRun(handoff(root, '- The hello post reads better. [area:Blog] [source:src/data/blog/hello.json] [url:/blog/hello/]'));
    results.push({ name: 'LINK_DYNAMIC_ROUTE_PASS', status: changelog.bodyMarkdown.includes('https://www.example.test/blog/hello/') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('link-unchanged-page');
    addDeployConfig(root);
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/lib/pricing.ts', 'export const price = 99;\n');
    results.push(expectHalt('LINK_UNCHANGED_PAGE_FAIL', 'LINK_UNMAPPED_TO_CHANGED_PAGE', () => {
      runDryRun(handoff(root, '- Pricing rules were simplified for invoices. [area:Billing] [source:src/lib/pricing.ts] [url:/checkout/]'));
    }));
  }

  {
    const root = workspace('link-missing-map');
    addDeployConfig(root);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    results.push(expectHalt('LINK_MISSING_MAP_FAIL', 'MISSING_PAGE_MAP', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:/checkout/]'));
    }));
  }

  {
    const root = workspace('no-link-non-site');
    change(root, 'src/lib/pricing.ts', 'export const price = 4;\n');
    const changelog = runDryRun(handoff(root, '- Pricing rules were simplified for invoices. [area:Billing] [source:src/lib/pricing.ts]'));
    results.push({ name: 'NO_LINK_NON_SITE_PASS', status: changelog.canonicalDomain === undefined ? 'pass' : 'fail' });
  }

  {
    const root = workspace('non-root-cwd');
    change(root, 'src/lib/pricing.ts', 'export const price = 41;\n');
    const dryRunHandoff = handoff(root, '- Pricing rules were simplified for invoices. [area:Billing] [source:src/lib/pricing.ts]');
    const changelog = withCwd(root, () => runDryRun(dryRunHandoff));
    results.push({ name: 'NON_ROOT_CWD_DATA_PATHS', status: changelog.bodyMarkdown.includes('Pricing rules') ? 'pass' : 'fail' });
  }

  return results;
}

function canonicalDomainCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('ambiguous-canonical-domain');
    addDeployConfig(root, 'site-a', 'a.example.test');
    addDeployConfig(root, 'site-b', 'b.example.test');
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    results.push(expectHalt('AMBIGUOUS_CANONICAL_DOMAIN_FAIL', 'CANONICAL_DOMAIN_AMBIGUOUS', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:/checkout/]'));
    }));
  }

  {
    const root = workspace('ambiguous-domain-no-link');
    addDeployConfig(root, 'site-a', 'a.example.test');
    addDeployConfig(root, 'site-b', 'b.example.test');
    change(root, 'src/lib/pricing.ts', 'export const price = 42;\n');
    const changelog = runDryRun(handoff(root, '- Pricing rules were simplified for invoices. [area:Billing] [source:src/lib/pricing.ts]'));
    results.push({ name: 'AMBIGUOUS_DOMAIN_NO_LINK_PASS', status: changelog.canonicalDomain === undefined ? 'pass' : 'fail' });
  }

  {
    const root = workspace('deploy-gate');
    addDeployConfig(root);
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    const writeHandoff: HandoffEnvelope = { ...handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:/checkout/]'), inputs: { ...handoff(root, '').inputs, mode: 'write', change_narrative: '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:/checkout/]' } };
    const result = atomicWrite(writeHandoff);
    const second = atomicWrite(writeHandoff);
    const output = readFileSync(result.output_path, 'utf8');
    results.push({ name: 'UNPUBLISHED_DEPLOY_GATE_OUTPUT', status: result.written && !second.written && output.includes('status: deploy-gated') && output.includes('publish before sending') && output.includes('https://www.example.test/checkout/') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('canonical-explicit-single-host');
    addDeployConfig(root, 'website', 'acme.pages.dev');
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    const changelog = runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:https://www.example.test/checkout/]', { canonical_domain: 'www.example.test' }));
    results.push({ name: 'CANONICAL_EXPLICIT_SINGLE_HOST_PASS', status: changelog.canonicalDomain === 'www.example.test' && changelog.bodyMarkdown.includes('https://www.example.test/checkout/') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('canonical-explicit-url-form');
    addDeployConfig(root, 'website', 'acme.pages.dev');
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    const changelog = runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro] [url:/checkout/]', { canonical_domain: 'https://www.example.test/some/path' }));
    results.push({ name: 'CANONICAL_EXPLICIT_URL_FORM_PASS', status: changelog.canonicalDomain === 'www.example.test' && changelog.bodyMarkdown.includes('https://www.example.test/checkout/') ? 'pass' : 'fail' });
  }

  return results;
}

// Drafts the retired prose rules used to refuse (a chatbot phrase, one em
// dash in a short body, a stemmed word list hit) pass when every claim is
// sourced, on the dry run and on the write path; the kept refusals still
// fire on the write path with their existing codes.
function formerlyRefusedProseCases(): CaseResult[] {
  const results: CaseResult[] = [];
  const drafts: readonly { name: string; narrative: string; expect: string }[] = [
    { name: 'FORMER_CHATBOT_PHRASE', narrative: '- As an AI language model, pricing was updated. [area:Pricing] [source:src/lib/pricing.ts]', expect: 'As an AI language model' },
    { name: 'FORMER_SHORT_BODY_DASH', narrative: '- Pricing display now matches the approved offer \u2014 enhanced for clarity. [area:Pricing] [source:src/lib/pricing.ts]', expect: '\u2014 enhanced' }
  ];
  for (const draft of drafts) {
    const dryRoot = workspace(`${draft.name.toLowerCase()}-dry`);
    change(dryRoot, 'src/lib/pricing.ts', 'export const price = 5;\n');
    const dryRun = runDryRun(handoff(dryRoot, draft.narrative));
    results.push({ name: `${draft.name}_DRY_RUN_PASS`, status: dryRun.bodyMarkdown.includes(draft.expect) ? 'pass' : 'fail' });

    const writeRoot = workspace(`${draft.name.toLowerCase()}-write`);
    change(writeRoot, 'src/lib/pricing.ts', 'export const price = 5;\n');
    const writeLog = runChangelog(handoff(writeRoot, draft.narrative, { mode: 'write' }));
    const written = writeLog.mode === 'write' && writeLog.written && readFileSync(writeLog.output_path, 'utf8').includes(draft.expect);
    results.push({ name: `${draft.name}_WRITE_PASS`, status: written ? 'pass' : 'fail' });
  }

  {
    const root = workspace('write-unsourced-claim');
    change(root, 'src/lib/pricing.ts', 'export const price = 51;\n');
    results.push(expectHalt('WRITE_UNSOURCED_CLAIM_FAIL', 'UNSOURCED_CLAIM', () => {
      runChangelog(handoff(root, '- As an AI language model, pricing was updated.', { mode: 'write' }));
    }));
  }

  {
    const root = workspace('write-malformed-link');
    addDeployConfig(root);
    writePageMap(root, [{ route: '/checkout/', unit_id: 'checkout', data_file: null, template: 'src/pages/checkout.astro', sources: ['src/pages/checkout.astro'] }]);
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    results.push(expectHalt('WRITE_MALFORMED_LINK_FAIL', 'MALFORMED_LINK', () => {
      runChangelog(handoff(root, '- Checkout guidance is clearer \u2014 enhanced. [area:Checkout] [source:src/pages/checkout.astro] [url:checkout]', { mode: 'write' }));
    }));
  }

  return results;
}

function handoffValidationCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('provided-file-list-unchanged');
    results.push(expectHalt('PROVIDED_FILE_LIST_UNCHANGED_FAIL', 'CLAIMED_FILE_UNCHANGED', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro]', {
        proof_source: { type: 'provided-file-list', files: ['src/pages/checkout.astro'] }
      }));
    }));
  }

  {
    const root = workspace('runner-missing-narrative');
    results.push(expectHalt('RUNNER_MISSING_NARRATIVE_PRECEDENCE', 'MISSING_NARRATIVE', () => {
      runChangelog({
        $schema: 'handoff-v1',
        inputs: {
          workspace_root: resolve(root),
          mode: 'dry-run',
          proof_source: { type: 'git-workspace' }
        },
        outputs: { log_path: '.spec/broadcasting/logs/client-changelog/run.json' }
      });
    }));
  }

  {
    const root = workspace('rejected-output-path');
    results.push(expectHalt('OUTPUT_PATH_REJECTED_BY_SCHEMA', 'INVALID_HANDOFF', () => {
      parseHandoff({
        $schema: 'handoff-v1',
        inputs: {
          workspace_root: resolve(root),
          mode: 'dry-run',
          change_narrative: '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]',
          proof_source: { type: 'git-workspace' },
          output_path: 'outside.md'
        },
        outputs: { log_path: '.spec/broadcasting/logs/client-changelog/run.json' }
      }, 'fixture-output-path');
    }));
  }

  return results;
}

function committedRangePassCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('committed-range-pass');
    change(root, 'src/lib/pricing.ts', 'export const price = 6;\n');
    commit(root, 'update pricing');
    const narrative = '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]';
    const rangeInputs = { proof_source: { type: 'committed-range' as const, pre_ref: 'HEAD~1', post_ref: 'HEAD' } };
    const changelog = runDryRun(handoff(root, narrative, rangeInputs));
    const log = runChangelog(handoff(root, narrative, rangeInputs));
    const logWritten = existsSync(join(root, '.spec', 'broadcasting', 'logs', 'client-changelog', 'run.json'));
    results.push({ name: 'COMMITTED_RANGE_PASS', status: log.evidence_tier === 'git-verified-range' && log.proof_source_type === 'committed-range' && log.proof_files.includes('src/lib/pricing.ts') && logWritten ? 'pass' : 'fail' });
    results.push({ name: 'NO_TIER_TEXT_IN_DELIVERABLE', status: changelog.bodyMarkdown.includes('git-verified-range') || changelog.bodyMarkdown.includes('evidence') ? 'fail' : 'pass' });
    const writeLog = runChangelog(handoff(root, narrative, { ...rangeInputs, mode: 'write' }));
    results.push({ name: 'COMMITTED_RANGE_WRITE_LOG', status: writeLog.mode === 'write' && writeLog.written && writeLog.renderer_content_hash.length === 64 ? 'pass' : 'fail' });
  }

  return results;
}

function committedRangeFailureCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('committed-range-bad-ref');
    results.push(expectHalt('COMMITTED_RANGE_BAD_REF_FAIL', 'GIT_REF_INVALID', () => {
      runDryRun(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]', {
        proof_source: { type: 'committed-range', pre_ref: 'no-such-ref', post_ref: 'HEAD' }
      }));
    }));
  }

  {
    const root = workspace('committed-range-empty');
    results.push(expectHalt('COMMITTED_RANGE_EMPTY_FAIL', 'COMMITTED_RANGE_EMPTY', () => {
      runDryRun(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]', {
        proof_source: { type: 'committed-range', pre_ref: 'HEAD', post_ref: 'HEAD' }
      }));
    }));
  }

  {
    const root = workspace('committed-range-mixed-state');
    change(root, 'src/lib/pricing.ts', 'export const price = 8;\n');
    commit(root, 'update pricing');
    change(root, 'src/pages/checkout.astro', '<h1>Dirty uncommitted edit</h1>\n');
    const log = runChangelog(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]', {
      proof_source: { type: 'committed-range', pre_ref: 'HEAD~1', post_ref: 'HEAD' }
    }));
    results.push({ name: 'COMMITTED_RANGE_MIXED_STATE_IGNORED', status: log.proof_files.includes('src/lib/pricing.ts') && !log.proof_files.includes('src/pages/checkout.astro') ? 'pass' : 'fail' });
  }

  return results;
}

function committedRangeFileCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('committed-range-deleted-file');
    rmSync(join(root, 'src', 'lib', 'pricing.ts'));
    commit(root, 'remove pricing');
    const changelog = runDryRun(handoff(root, '- Legacy pricing rules were retired. [area:Pricing] [source:src/lib/pricing.ts]', {
      proof_source: { type: 'committed-range', pre_ref: 'HEAD~1', post_ref: 'HEAD' }
    }));
    results.push({ name: 'COMMITTED_RANGE_DELETED_FILE_PASS', status: changelog.bodyMarkdown.includes('Legacy pricing rules') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('committed-range-rename');
    execFileSync('git', ['-C', root, 'mv', 'src/pages/checkout.astro', 'src/pages/checkout-page.astro'], { stdio: 'ignore' });
    commit(root, 'rename checkout page');
    const log = runChangelog(handoff(root, '- Checkout guidance moved to a clearer page. [area:Checkout] [source:src/pages/checkout-page.astro]', {
      proof_source: { type: 'committed-range', pre_ref: 'HEAD~1', post_ref: 'HEAD' }
    }));
    results.push({ name: 'COMMITTED_RANGE_RENAME_PASS', status: log.proof_files.includes('src/pages/checkout-page.astro') ? 'pass' : 'fail' });
  }

  return results;
}

function attestedCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('attested-pass');
    change(root, 'src/lib/pricing.ts', 'export const price = 9;\n');
    commit(root, 'update pricing');
    const log = runChangelog(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]', {
      proof_source: { type: 'attested-file-list', files: ['src/lib/pricing.ts'], lookback_commits: 5 }
    }));
    results.push({ name: 'ATTESTED_PASS', status: log.evidence_tier === 'attested-list' && log.proof_source_type === 'attested-file-list' && log.proof_files.includes('src/lib/pricing.ts') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('attested-missing-file');
    results.push(expectHalt('ATTESTED_MISSING_FILE_FAIL', 'CLAIMED_FILE_MISSING', () => {
      runDryRun(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/missing.ts]', {
        proof_source: { type: 'attested-file-list', files: ['src/lib/missing.ts'], lookback_commits: 50 }
      }));
    }));
  }

  {
    const root = workspace('attested-lookback-miss');
    change(root, 'src/pages/checkout.astro', '<h1>Checkout is clearer</h1>\n');
    commit(root, 'update checkout');
    results.push(expectHalt('ATTESTED_LOOKBACK_MISS_FAIL', 'ATTESTED_FILE_NOT_IN_LOOKBACK', () => {
      runDryRun(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]', {
        proof_source: { type: 'attested-file-list', files: ['src/lib/pricing.ts'], lookback_commits: 1 }
      }));
    }));
  }

  {
    const root = mkdtempSync(join(tmpdir(), 'cast-changelog-nongit-'));
    try {
      writeText(join(root, 'src', 'lib', 'pricing.ts'), 'export const price = 1;\n');
      results.push(expectHalt('ATTESTED_NON_GIT_FAIL', 'NOT_GIT_WORKSPACE', () => {
        runDryRun(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]', {
          proof_source: { type: 'attested-file-list', files: ['src/lib/pricing.ts'], lookback_commits: 50 }
        }));
      }));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }

  return results;
}

function trustedClaimCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('trusted-claim-set-pass');
    const log = runChangelog(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/checkout.astro]', {
      proof_source: { type: 'trusted-claim-set', files: ['src/pages/checkout.astro'] }
    }));
    results.push({ name: 'TRUSTED_CLAIM_SET_PASS', status: log.evidence_tier === 'trusted-claim-set' && log.proof_source_type === 'trusted-claim-set' && log.proof_files.includes('src/pages/checkout.astro') ? 'pass' : 'fail' });
  }

  {
    const root = workspace('trusted-claim-set-phantom');
    results.push(expectHalt('TRUSTED_CLAIM_SET_PHANTOM_FAIL', 'CLAIMED_FILE_MISSING', () => {
      runDryRun(handoff(root, '- Checkout guidance is clearer. [area:Checkout] [source:src/pages/phantom.astro]', {
        proof_source: { type: 'trusted-claim-set', files: ['src/pages/phantom.astro'] }
      }));
    }));
  }

  return results;
}

function schemaDefaultCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('schema-defaults');
    const parsed = parseHandoff({
      $schema: 'handoff-v1',
      inputs: {
        workspace_root: resolve(root),
        mode: 'dry-run',
        change_narrative: '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]',
        proof_source: { type: 'committed-range', pre_ref: 'HEAD~1' }
      }
    }, 'fixture-schema-defaults');
    const attested = parseHandoff({
      $schema: 'handoff-v1',
      inputs: {
        workspace_root: resolve(root),
        proof_source: { type: 'attested-file-list', files: ['src\\lib\\pricing.ts'] }
      }
    }, 'fixture-schema-defaults-attested');
    const rangeDefaulted = parsed.inputs.proof_source.type === 'committed-range' && parsed.inputs.proof_source.post_ref === 'HEAD';
    const attestedDefaulted = attested.inputs.proof_source.type === 'attested-file-list' && attested.inputs.proof_source.lookback_commits === 50 && attested.inputs.proof_source.files[0] === 'src/lib/pricing.ts';
    const logPathDefaulted = parsed.outputs.log_path === '.spec/broadcasting/logs/client-changelog/run.json';
    results.push({ name: 'SCHEMA_DEFAULTS_NORMALIZED', status: rangeDefaulted && attestedDefaulted && logPathDefaulted ? 'pass' : 'fail' });
    results.push(expectHalt('SCHEMA_REJECTS_UNKNOWN_PROOF_TYPE', 'INVALID_HANDOFF', () => {
      parseHandoff({
        $schema: 'handoff-v1',
        inputs: {
          workspace_root: resolve(root),
          proof_source: { type: 'not-a-mode' }
        }
      }, 'fixture-unknown-proof-type');
    }));
  }

  return results;
}

function workingTreeCases(): CaseResult[] {
  const results: CaseResult[] = [];

  {
    const root = workspace('working-tree-tier');
    change(root, 'src/lib/pricing.ts', 'export const price = 10;\n');
    const gitLog = runChangelog(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]'));
    const listLog = runChangelog(handoff(root, '- Pricing display now matches the approved offer. [area:Pricing] [source:src/lib/pricing.ts]', {
      proof_source: { type: 'provided-file-list', files: ['src/lib/pricing.ts'] }
    }));
    results.push({ name: 'WORKING_TREE_TIER_LOG', status: gitLog.evidence_tier === 'working-tree' && gitLog.proof_source_type === 'git-workspace' && listLog.evidence_tier === 'working-tree' && listLog.proof_source_type === 'provided-file-list' ? 'pass' : 'fail' });
  }

  return results;
}

function run(): CaseResult[] {
  return [
    ...dryRunContractCases(),
    ...linkResolutionCases(),
    ...canonicalDomainCases(),
    ...formerlyRefusedProseCases(),
    ...handoffValidationCases(),
    ...committedRangePassCases(),
    ...committedRangeFailureCases(),
    ...committedRangeFileCases(),
    ...attestedCases(),
    ...trustedClaimCases(),
    ...schemaDefaultCases(),
    ...workingTreeCases()
  ];
}

const results = run();
const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}`);
rmSync(tempRoot, { recursive: true, force: true });
if (failed.length > 0) throw new Error(`fixture failures: ${failed.map((result) => result.name).join(', ')}`);
