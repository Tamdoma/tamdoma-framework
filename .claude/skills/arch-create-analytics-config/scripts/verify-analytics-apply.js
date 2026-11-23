#!/usr/bin/env node

/**
 * Analytics Apply Output Gate
 *
 * Blocking verification for the `analytics-apply-execute` phase. Reads the
 * preflight branch artifact (the always-written record of the apply/decline
 * decision) and, when apply was elected, proves outputs.json contains a
 * published container version whose live readback matched the import file.
 *
 * Pass conditions:
 * - decision "declined" with container type ga4-direct: the operator chose to
 *   ship un-configured; outputs.json is legitimately absent, so the gate passes.
 * - decision "declined" with container type gtm (or an absent container.type):
 *   gtm-container-import.json must exist and passes verify-gtm-import.js.
 * - decision "offer-import": the operator imports via the console; outputs.json
 *   is legitimately absent, so the gate passes (fidelity is proven by
 *   offer-import-verify instead).
 * - decision "apply-elected": gtm-container-import.json must pass
 *   verify-gtm-import.js, and outputs.json must exist for the branch's
 *   targets with a real published version that is live and whose readback
 *   matched the import file and key events.
 *
 * Fail conditions:
 * - branch artifact missing (preflight never recorded a decision)
 * - decision is neither "apply-elected", "declined", nor "offer-import"
 * - apply elected but outputs.json missing, unpublished, for other targets,
 *   or its readback did not match, or the import file it was built from fails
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

  const targets = branch.existing_targets || {};
  const applied = {
    gtm_container_public_id: outputs.container && outputs.container.public_id,
    ga4_property_id: outputs.property && outputs.property.property_id,
    ga4_measurement_id: outputs.data_stream && outputs.data_stream.measurement_id,
  };
  for (const [key, value] of Object.entries(applied)) {
    if (!isRealString(targets[key]) || value !== targets[key]) {
      findings.push(`outputs.json ${key} ${JSON.stringify(value)} is not the branch target ${JSON.stringify(targets[key])}`);
    }
  }

  const readback = outputs.readback;
  if (!readback || readback.matched !== true || !Array.isArray(readback.content_differences) || readback.content_differences.length > 0) {
    findings.push('outputs.json readback did not match the import file and key events');
  } else if (!outputs.version || readback.live_version !== outputs.version.published_version) {
    findings.push(`outputs.json live version ${JSON.stringify(readback.live_version)} is not the published version`);
  }

  if (findings.length > 0) {
    for (const finding of findings) {
      console.error(`ANALYTICS_APPLY_INCOMPLETE: ${outputsPath}: ${finding}`);
    }
    return 1;
  }

  const importStatus = verifyImportFile(deliverableDir);
  if (importStatus !== 0) return importStatus;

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
  return verifyImportFile(deliverableDir);
}

function verifyImportFile(deliverableDir) {
  const importPath = path.join(deliverableDir, IMPORT_FILE);
  if (!fs.existsSync(importPath)) {
    console.error(`GTM_IMPORT_FILE_MISSING: ${importPath}: the GTM branch requires the generated import`);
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
    ['configured-wrong-target-fail', 1],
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
