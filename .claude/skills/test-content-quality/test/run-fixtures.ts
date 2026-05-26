#!/usr/bin/env bun

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runContentQuality, type ContentQualityHandoff } from '../scripts/content-quality-core';
import { deriveSourceRecordKey, generateAllowedSurfaceForms, type EvidenceRecord } from '../scripts/proper-noun-core';
import { loadRules } from '../../_shared/libraries/humanizer-validator/scripts/lib/rule-loader';
import { ValidatorHalt } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

interface CaseResult {
  name: string;
  status: 'pass' | 'fail';
}

const tempRoot = '.temp/test-content-quality';
const fixtureRoot = '.claude/skills/test-content-quality/test/fixtures';
const sharedEvidenceRoot = join(tempRoot, 'shared-evidence');

function handoff(name: string): ContentQualityHandoff {
  const outputRoot = join(tempRoot, name);
  const fixtureEvidenceRoot = join(fixtureRoot, name, 'business-data');
  mkdirSync(outputRoot, { recursive: true });
  return {
    $schema: 'handoff-v1',
    inputs: { content_root: join(fixtureRoot, name, 'content'), proper_noun_evidence_path: existsSync(fixtureEvidenceRoot) ? fixtureEvidenceRoot : sharedEvidenceRoot },
    outputs: {
      log_path: join(outputRoot, 'content-quality.log.json'),
      report_dir: outputRoot
    }
  };
}

function writeHandoff(path: string, value: ContentQualityHandoff): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function expectRun(name: string, status: 'pass' | 'fail', rules: string[]): CaseResult {
  const run = runContentQuality(handoff(name));
  const actualRules = Array.from(new Set(run.violations.map((violation) => violation.rule))).sort();
  const report = readFileSync(run.report_md_path, 'utf8');
  const reportHasShape = report.includes('## Summary')
    && report.includes('Violations by rule')
    && report.includes('## Files')
    && report.includes('Methodology: deterministic validation through humanizer-validator and humanizer-contract');
  const ok = run.status === status && JSON.stringify(actualRules) === JSON.stringify(rules.sort()) && reportHasShape;
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectHalt(name: string, code: string, action: () => void): CaseResult {
  try {
    action();
    return { name, status: 'fail' };
  } catch (error) {
    if (error instanceof ValidatorHalt && error.code === code) return { name, status: 'pass' };
    throw error;
  }
}

function expectReportLocation(): CaseResult {
  const contentRoot = join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', 'report-location');
  mkdirSync(contentRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), [
    '---',
    'title: Clean',
    '---',
    '',
    'Clean paragraph for report location.',
    '',
    '<!-- METADATA -->',
    'ignore: true'
  ].join('\n'));
  const run = runContentQuality({
    $schema: 'handoff-v1',
    inputs: { content_root: contentRoot, proper_noun_evidence_path: sharedEvidenceRoot },
    outputs: { log_path: join(tempRoot, 'report-location.log.json') }
  });
  const ok = run.status === 'pass'
    && run.report_md_path.includes(join('deliverables', 'testing', 'content-quality', 'report-location', 'report.md'))
    && existsSync(run.report_json_path);
  return { name: 'report-location', status: ok ? 'pass' : 'fail' };
}

function expectCliHaltQuarantine(name: string, code: string): CaseResult {
  const outputRoot = join(tempRoot, name);
  mkdirSync(outputRoot, { recursive: true });
  const handoffPath = join(tempRoot, `${name}.handoff.json`);
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    inputs: { content_root: join(fixtureRoot, name, 'content'), proper_noun_evidence_path: sharedEvidenceRoot },
    outputs: {
      log_path: join(outputRoot, 'content-quality.log.json'),
      report_dir: outputRoot
    }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath]);
  const quarantines = readdirSync(tempRoot).filter((entry) => entry.startsWith('08-content-quality.failed.'));
  const stderr = new TextDecoder().decode(result.stderr);
  const ok = result.exitCode === 2 && stderr.includes(code) && quarantines.length > 0;
  return { name, status: ok ? 'pass' : 'fail' };
}

function expectCliInvalidHandoffExit(): CaseResult {
  const contentRoot = join(tempRoot, 'invalid-handoff-content');
  mkdirSync(contentRoot, { recursive: true });
  writeFileSync(join(contentRoot, 'home.md'), 'Clean paragraph.\n');
  const handoffPath = join(tempRoot, 'invalid-handoff.handoff.json');
  writeHandoff(handoffPath, {
    $schema: 'handoff-v1',
    inputs: { content_root: contentRoot },
    outputs: { log_path: join(tempRoot, 'invalid-handoff.log.json') }
  });
  const result = Bun.spawnSync([process.execPath, '.claude/skills/test-content-quality/scripts/run-test-content-quality.ts', handoffPath]);
  const stderr = new TextDecoder().decode(result.stderr);
  const ok = result.exitCode === 2
    && stderr.includes('INVALID_HANDOFF')
    && !stderr.includes('ValidatorHalt:')
    && !stderr.includes('Bun v');
  return { name: 'invalid-handoff-exit', status: ok ? 'pass' : 'fail' };
}

function expectEsqCredentialNormalization(): CaseResult {
  const record: EvidenceRecord = {
    source_relative_path: 'team/overview.md',
    source_heading: 'Jane Smith, Esq.',
    label: 'Jane Smith, Esq.',
    display_name: 'Jane Smith, Esq.',
    aliases: [],
    credentials: ['Esq.'],
    affiliations: []
  };
  const forms = generateAllowedSurfaceForms(record);
  const ok = deriveSourceRecordKey(record) === 'smith|jane'
    && forms.includes('Jane Smith, Esq.')
    && !forms.includes('Jane Smith, Esq., Esq.');
  return { name: 'proper-noun-esq-normalization', status: ok ? 'pass' : 'fail' };
}

rmSync(tempRoot, { recursive: true, force: true });
mkdirSync(tempRoot, { recursive: true });
mkdirSync(join(sharedEvidenceRoot, 'team'), { recursive: true });
writeFileSync(join(sharedEvidenceRoot, 'team', 'overview.md'), [
  '# Dr. Hyun Joon Lee, MD',
  '',
  '- display_name: Dr. Hyun Joon Lee, MD',
  '- aliases: Dr. Lee; Hyun Joon Lee',
  '- credentials: MD',
  '- affiliations: Northstar Clinic'
].join('\n'));

const results: CaseResult[] = [
  expectRun('clean-deliverable', 'pass', []),
  expectRun('humanizer-violations', 'fail', ['chatbot-artifacts', 'em-dash']),
  expectRun('paragraph-violations', 'fail', ['paragraph-structure']),
  expectRun('mixed-with-safe-skip', 'pass', []),
  expectRun('orphan-skip-marker', 'fail', ['skip-marker-no-target']),
  expectRun('render-ready-clean', 'pass', []),
  expectRun('render-ready-authoring-label-leak', 'fail', ['authoring-label-leak']),
  expectRun('render-ready-taxonomy-particle-leak', 'fail', ['taxonomy-particle-leak']),
  expectRun('render-ready-taxonomy-particle-leak-multi-word', 'fail', ['taxonomy-particle-leak']),
  expectRun('render-ready-h1-equals-primary-service', 'pass', []),
  expectRun('render-ready-ambiguous-positive', 'fail', ['taxonomy-particle-leak']),
  expectRun('proper-noun-pass', 'pass', []),
  expectRun('proper-noun-fail-name', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-fail-credential', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-fail-affiliation', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-ambiguous-positive', 'pass', []),
  expectHalt('proper-noun-missing-data', 'MISSING_INPUT', () => {
    runContentQuality({
      $schema: 'handoff-v1',
      inputs: { content_root: join(fixtureRoot, 'proper-noun-missing-data', 'content') },
      outputs: { log_path: join(tempRoot, 'proper-noun-missing-data.log.json'), report_dir: join(tempRoot, 'proper-noun-missing-data') }
    });
  }),
  expectRun('proper-noun-suppression-marker', 'pass', []),
  expectRun('proper-noun-ner-augmenter-hit', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-multi-record-pass', 'pass', []),
  expectRun('proper-noun-multi-record-leak', 'fail', ['proper-noun-source']),
  expectRun('proper-noun-esq-pass', 'pass', []),
  expectEsqCredentialNormalization(),
  expectCliHaltQuarantine('empty-skip-reason', 'EMPTY_SKIP_REASON'),
  expectHalt('uncalibrated-blocking-rule', 'VALIDATOR_RUNTIME_FAIL', () => {
    const ruleDir = join(tempRoot, 'uncalibrated-rules');
    mkdirSync(ruleDir, { recursive: true });
    writeFileSync(join(ruleDir, 'uncalibrated.yaml'), [
      'rule_id: uncalibrated',
      'family: humanizer',
      'category: fixture',
      'severity: density-capped',
      'binds_to_pass: 1',
      'contract_source: fixture.md',
      'threshold:',
      '  state: requires-calibration',
      'patterns:',
      '  - fixture'
    ].join('\n'));
    loadRules(ruleDir, []);
  }),
  expectCliInvalidHandoffExit(),
  expectReportLocation()
];

const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}`);
if (failed.length > 0) throw new Error(`content-quality fixture failures: ${failed.map((result) => result.name).join(', ')}`);
