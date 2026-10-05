#!/usr/bin/env node

/**
 * Analytics Apply Output Gate
 *
 * Blocking verification for the `analytics-apply-execute` phase. Reads the
 * preflight branch artifact (the always-written record of the apply/decline
 * decision) and, when apply was elected, proves outputs.json contains a
 * published container version and non-empty variables/triggers/tags.
 *
 * Pass conditions:
 * - decision "declined" with container type ga4-direct: the operator chose to
 *   ship un-configured; outputs.json is legitimately absent, so the gate passes.
 * - decision "declined" with container type gtm (or an absent container.type):
 *   gtm-container-import.json must exist and passes verify-gtm-import.js.
 * - decision "offer-import": the operator imports via the console; outputs.json
 *   is legitimately absent, so the gate passes (fidelity is proven by
 *   offer-import-verify instead).
 * - decision "apply-elected": outputs.json must exist with a real published
 *   version and non-empty created variables/triggers/tags.
 *
 * Fail conditions:
 * - branch artifact missing (preflight never recorded a decision)
 * - decision is neither "apply-elected", "declined", nor "offer-import"
 * - apply elected but outputs.json missing, unpublished, or empty
 * - declined run missing analytics-config.yaml, or declined GTM run missing a
 *   gtm-container-import.json that verifies
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const yaml = require('js-yaml');

const BRANCH_FILE = 'analytics-apply-branch.json';
const CONFIG_FILE = 'analytics-config.yaml';
const IMPORT_FILE = 'gtm-container-import.json';
const OUTPUTS_FILE = 'outputs.json';

function parseArgs(args) {
  const parsed = {
    deliverableDir: null,
    selfTest: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--deliverable-dir') {
      parsed.deliverableDir = args[index + 1] || '';
      index += 1;
    } else if (!arg.startsWith('--') && parsed.deliverableDir === null) {
      parsed.deliverableDir = arg;
    }
  }

  return parsed;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function isRealString(value) {
  return typeof value === 'string' && value.trim() !== '' && !value.includes('{');
}

function isNonEmptyArray(value) {
  return Array.isArray(value) && value.length > 0;
}

function verifyApplyOutput(deliverableDir) {
  const branchPath = path.join(deliverableDir, BRANCH_FILE);

  if (!fs.existsSync(branchPath)) {
    console.error(`ANALYTICS_APPLY_BRANCH_MISSING: ${branchPath}: preflight must record the apply/decline decision`);
    return 1;
  }

  const branch = readJson(branchPath);
  const decision = branch.decision;

  if (decision === 'declined') {
    return verifyDeclinedBranch(deliverableDir);
  }

  if (decision === 'offer-import') {
    console.log('analytics-apply-output: ok (offer-import — covered by offer-import-verify)');
    return 0;
  }

  if (decision !== 'apply-elected') {
    console.error(`ANALYTICS_APPLY_BRANCH_INVALID: ${branchPath}: decision must be "apply-elected", "declined", or "offer-import", got ${JSON.stringify(decision)}`);
    return 1;
  }

  const outputsPath = path.join(deliverableDir, OUTPUTS_FILE);
  if (!fs.existsSync(outputsPath)) {
    console.error(`ANALYTICS_APPLY_OUTPUTS_MISSING: ${outputsPath}: apply was elected but no outputs.json was written`);
    return 1;
  }

  const outputs = readJson(outputsPath);
  const findings = [];

  if (!outputs.version || !isRealString(outputs.version.published_version)) {
    findings.push('outputs.json has no published container version');
  }

  for (const key of ['variables_created', 'triggers_created', 'tags_created']) {
    if (!isNonEmptyArray(outputs[key])) {
      findings.push(`outputs.json ${key} is empty`);
    }
  }

  if (findings.length > 0) {
    for (const finding of findings) {
      console.error(`ANALYTICS_APPLY_INCOMPLETE: ${outputsPath}: ${finding}`);
    }
    return 1;
  }

  console.log('analytics-apply-output: ok');
  return 0;
}

function verifyDeclinedBranch(deliverableDir) {
  const configPath = path.join(deliverableDir, CONFIG_FILE);
  if (!fs.existsSync(configPath)) {
    console.error(`GTM_IMPORT_CONFIG_MISSING: ${configPath}: declined branch requires analytics-config.yaml`);
    return 1;
  }

  let config;
  try {
    config = yaml.load(fs.readFileSync(configPath, 'utf8'));
  } catch (error) {
    if (!(error instanceof yaml.YAMLException)) throw error;
    console.error(`GTM_IMPORT_CONFIG_INVALID: ${configPath}: ${error.message}`);
    return 1;
  }

  const containerType = config && config.container ? config.container.type : undefined;
  if (containerType === 'ga4-direct') {
    console.log('analytics-apply-output: ok (declined ga4-direct — operator elected to ship un-configured)');
    return 0;
  }

  // Any other container type, including an absent container.type, is treated
  // as gtm: the import must exist and pass verify-gtm-import.js.
  const importPath = path.join(deliverableDir, IMPORT_FILE);
  if (!fs.existsSync(importPath)) {
    console.error(`GTM_IMPORT_FILE_MISSING: ${importPath}: declined GTM branch requires the generated import`);
    return 1;
  }

  const result = spawnSync(process.execPath, [
    path.join(__dirname, 'verify-gtm-import.js'),
    '--deliverable-dir', deliverableDir
  ], { stdio: 'inherit' });
  return result.status === null ? 1 : result.status;
}

function expectStatus(name, actual, expected) {
  if (actual !== expected) {
    console.error(`fixture ${name} expected exit ${expected}, got ${actual}`);
    return 1;
  }
  return 0;
}

function runFixture(name, expected) {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'analytics-apply', name);
  return expectStatus(name, verifyApplyOutput(fixtureRoot), expected);
}

function selfTest() {
  const cases = [
    ['configured-pass', 0],
    ['empty-fail', 1],
    ['plan-only-pass', 0],
    ['declined-pass', 0],
    ['declined-gtm-import-pass', 0],
    ['declined-gtm-missing-import-fail', 1],
    ['offer-import-pass', 0],
    ['existing-incomplete-pass', 0]
  ];

  let failures = 0;
  for (const [name, expected] of cases) {
    failures += runFixture(name, expected);
  }

  if (failures > 0) return 1;
  console.log('[PASS] analytics apply output fixtures verified');
  return 0;
}

const parsed = parseArgs(process.argv.slice(2));
if (parsed.selfTest) {
  process.exit(selfTest());
}

process.exit(verifyApplyOutput(path.resolve(parsed.deliverableDir || '.')));
