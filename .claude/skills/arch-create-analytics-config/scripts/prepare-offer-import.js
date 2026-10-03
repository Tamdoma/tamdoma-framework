#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const yaml = require('js-yaml');
const {
  CLARITY_VARIABLE_NAME,
  isNonEmptyRequiredValue
} = require('./gtm-import-rules.js');

const DESIRED_FILE = 'gtm-desired-state.json';
const PLAN_BACKUP_FILE = 'gtm-desired-state.plan.json';
const BEFORE_FILE = 'gtm-export-before.json';
const CONFIG_FILE = 'analytics-config.yaml';

class PrepareOfferImportError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function parseArgs(args) {
  const parsed = {
    deliverableDir: null,
    offerSlug: null,
    integrationsPath: null,
    measurementId: null,
    publicId: null,
    clarityProjectId: null,
    selfTest: false
  };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--deliverable-dir') {
      parsed.deliverableDir = args[index + 1] || '';
      index += 1;
    } else if (arg === '--offer-slug') {
      parsed.offerSlug = args[index + 1] || '';
      index += 1;
    } else if (arg === '--integrations') {
      parsed.integrationsPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--measurement-id') {
      parsed.measurementId = args[index + 1] || '';
      index += 1;
    } else if (arg === '--public-id') {
      parsed.publicId = args[index + 1] || '';
      index += 1;
    } else if (arg === '--clarity-project-id') {
      parsed.clarityProjectId = args[index + 1] || '';
      index += 1;
    }
  }
  return parsed;
}

function parseClarityEnabledValue(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return null;
}

function clarityEnabledFromConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) return null;
  const analytics = config.analytics;
  if (analytics && typeof analytics === 'object' && !Array.isArray(analytics)) {
    const clarity = analytics.clarity;
    if (clarity && typeof clarity === 'object' && !Array.isArray(clarity) && 'enabled' in clarity) {
      const parsed = parseClarityEnabledValue(clarity.enabled);
      if (parsed !== null) return parsed;
    }
  }
  const topClarity = config.clarity;
  if (topClarity && typeof topClarity === 'object' && !Array.isArray(topClarity) && 'enabled' in topClarity) {
    const parsed = parseClarityEnabledValue(topClarity.enabled);
    if (parsed !== null) return parsed;
  }
  return null;
}

function resolveClarityEnabled(analyticsConfig, desiredState) {
  const fromConfig = clarityEnabledFromConfig(analyticsConfig);
  if (fromConfig !== null) return fromConfig;
  const metadata = desiredState && desiredState._metadata;
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata) && 'clarity_enabled' in metadata) {
    const parsed = parseClarityEnabledValue(metadata.clarity_enabled);
    if (parsed !== null) return parsed;
  }
  return false;
}

function readJsonFile(filePath, code) {
  const source = fs.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(source);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new PrepareOfferImportError(code, filePath + ': ' + error.message);
  }
}

function readYamlFile(filePath, code) {
  try {
    return yaml.load(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    if (!(error instanceof yaml.YAMLException)) throw error;
    throw new PrepareOfferImportError(code, filePath + ': ' + error.message);
  }
}

function integrationsValue(integrations, section, key) {
  if (!integrations || typeof integrations !== 'object' || Array.isArray(integrations)) return null;
  const group = integrations[section];
  if (!group || typeof group !== 'object' || Array.isArray(group)) return null;
  const value = group[key];
  return isNonEmptyRequiredValue(value) ? value.trim() : null;
}

function clarityProjectIdFromBeforeExport(beforeExport) {
  if (!beforeExport || typeof beforeExport !== 'object' || Array.isArray(beforeExport)) return null;
  const containerVersion = beforeExport.containerVersion;
  if (!containerVersion || typeof containerVersion !== 'object' || Array.isArray(containerVersion)) return null;
  const variables = Array.isArray(containerVersion.variable) ? containerVersion.variable : [];
  for (const variable of variables) {
    if (!variable || variable.name !== CLARITY_VARIABLE_NAME) continue;
    const params = Array.isArray(variable.parameter) ? variable.parameter : [];
    for (const param of params) {
      if (param && param.key === 'value' && isNonEmptyRequiredValue(param.value)) {
        return param.value.trim();
      }
    }
  }
  return null;
}

function runPrepare(options) {
  const deliverableDir = path.resolve(options.deliverableDir);
  const desiredPath = path.join(deliverableDir, DESIRED_FILE);
  const backupPath = path.join(deliverableDir, PLAN_BACKUP_FILE);
  const beforePath = path.join(deliverableDir, BEFORE_FILE);
  const configPath = path.join(deliverableDir, CONFIG_FILE);
  const integrationsPath = path.resolve(options.integrationsPath);

  if (!fs.existsSync(desiredPath)) {
    throw new PrepareOfferImportError(
      'OFFER_IMPORT_DESIRED_STATE_MISSING',
      desiredPath + ' not found; plan mode must write ' + DESIRED_FILE + ' before preflight'
    );
  }
  const desiredState = readJsonFile(desiredPath, 'OFFER_IMPORT_DESIRED_STATE_INVALID');
  if (!desiredState || typeof desiredState !== 'object' || Array.isArray(desiredState)) {
    throw new PrepareOfferImportError(
      'OFFER_IMPORT_DESIRED_STATE_INVALID',
      desiredPath + ' must be a JSON object'
    );
  }

  if (!fs.existsSync(integrationsPath)) {
    throw new PrepareOfferImportError(
      'OFFER_IMPORT_INTEGRATIONS_INVALID',
      integrationsPath + ' not found; --integrations must point at google-analytics.yaml'
    );
  }
  const integrations = readYamlFile(integrationsPath, 'OFFER_IMPORT_INTEGRATIONS_INVALID');

  let analyticsConfig = null;
  if (fs.existsSync(configPath)) {
    analyticsConfig = readYamlFile(configPath, 'OFFER_IMPORT_ANALYTICS_CONFIG_INVALID');
  }

  let beforeExport = null;
  if (fs.existsSync(beforePath)) {
    beforeExport = readJsonFile(beforePath, 'OFFER_IMPORT_BEFORE_EXPORT_INVALID');
  }

  const flagMeasurement = isNonEmptyRequiredValue(options.measurementId) ? options.measurementId.trim() : null;
  const integrationsMeasurement = integrationsValue(integrations, 'ga4', 'measurement_id');
  const existingMeasurement = isNonEmptyRequiredValue(desiredState.measurement_id) ? desiredState.measurement_id.trim() : null;
  const measurementId = flagMeasurement || integrationsMeasurement || existingMeasurement;
  if (!measurementId) {
    throw new PrepareOfferImportError(
      'OFFER_IMPORT_MISSING_MEASUREMENT',
      desiredPath + ': measurement_id is required (provide --measurement-id, integrations ga4.measurement_id, or a desired-state measurement_id)'
    );
  }

  const flagPublic = isNonEmptyRequiredValue(options.publicId) ? options.publicId.trim() : null;
  const integrationsPublic = integrationsValue(integrations, 'gtm', 'container_public_id');
  const publicId = flagPublic || integrationsPublic;
  if (!publicId) {
    throw new PrepareOfferImportError(
      'OFFER_IMPORT_MISSING_PUBLIC_ID',
      desiredPath + ': public_id is required (provide --public-id or integrations gtm.container_public_id)'
    );
  }

  const clarityEnabled = resolveClarityEnabled(analyticsConfig, desiredState);
  let clarityProjectId = null;
  if (clarityEnabled) {
    const flagClarity = isNonEmptyRequiredValue(options.clarityProjectId) ? options.clarityProjectId.trim() : null;
    const beforeClarity = clarityProjectIdFromBeforeExport(beforeExport);
    clarityProjectId = flagClarity || beforeClarity;
    if (!clarityProjectId) {
      throw new PrepareOfferImportError(
        'OFFER_IMPORT_MISSING_CLARITY',
        desiredPath + ': clarity is enabled but no project ID found; provide --clarity-project-id <id> (operator action) or ensure ' + BEFORE_FILE + ' contains the "' + CLARITY_VARIABLE_NAME + '" variable'
      );
    }
  }

  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(desiredPath, backupPath);
    console.log('offer-import-prepare: backup written ' + backupPath);
  } else {
    console.log('offer-import-prepare: backup kept ' + backupPath);
  }

  desiredState.measurement_id = measurementId;
  // Keep planned GA4 config tags consistent with the resolved ID (mirrors the
  // serializer's gaawc substitution): without this, an ID resolved from flags
  // or integrations disagrees with the planning tag value and the import gate
  // rejects the emitted tag as shared-base drift.
  if (Array.isArray(desiredState.tags)) {
    for (const tag of desiredState.tags) {
      if (!tag || tag.type !== 'gaawc' || !Array.isArray(tag.parameter)) continue;
      for (const entry of tag.parameter) {
        if (entry && entry.key === 'measurementId') entry.value = measurementId;
      }
    }
  }
  if (!desiredState._metadata || typeof desiredState._metadata !== 'object' || Array.isArray(desiredState._metadata)) {
    desiredState._metadata = {};
  }
  const requirements = {
    applicable: true,
    clarity_enabled: clarityEnabled,
    public_id: publicId
  };
  if (clarityEnabled) {
    requirements.clarity_project_id = clarityProjectId;
  }
  desiredState._metadata.import_requirements = requirements;
  fs.writeFileSync(desiredPath, JSON.stringify(desiredState, null, 2) + '\n', 'utf8');
  console.log('offer-import-prepare: prepared ' + desiredPath);
}

function runCli(args) {
  const parsed = parseArgs(args);
  if (parsed.selfTest) {
    const code = selfTest();
    process.exit(code);
  }
  if (!isNonEmptyRequiredValue(parsed.deliverableDir) || !isNonEmptyRequiredValue(parsed.offerSlug) || !isNonEmptyRequiredValue(parsed.integrationsPath)) {
    throw new PrepareOfferImportError(
      'INVALID_ARGUMENTS',
      'usage: prepare-offer-import.js --deliverable-dir <dir> --offer-slug <slug> --integrations <google-analytics.yaml> [--measurement-id <id>] [--public-id <id>] [--clarity-project-id <id>]'
    );
  }
  runPrepare({
    deliverableDir: parsed.deliverableDir,
    offerSlug: parsed.offerSlug.trim(),
    integrationsPath: parsed.integrationsPath,
    measurementId: parsed.measurementId,
    publicId: parsed.publicId,
    clarityProjectId: parsed.clarityProjectId
  });
}

function runPrepareCli(deliverableDir, slug, integrationsPath, extraFlags) {
  const argv = [
    path.join(__dirname, 'prepare-offer-import.js'),
    '--deliverable-dir', deliverableDir,
    '--offer-slug', slug,
    '--integrations', integrationsPath
  ];
  if (Array.isArray(extraFlags)) {
    for (const flag of extraFlags) argv.push(flag);
  }
  return spawnSync(process.execPath, argv, { encoding: 'utf8' });
}

function runSerializeCli(desiredPath, outputPath, slug, beforePath) {
  return spawnSync(process.execPath, [
    path.join(__dirname, 'serialize-gtm-import.js'),
    '--desired-state', desiredPath,
    '--output', outputPath,
    '--offer-slug', slug,
    '--before-export', beforePath
  ], { encoding: 'utf8' });
}

function runGateCli(deliverableDir) {
  return spawnSync(process.execPath, [
    path.join(__dirname, 'verify-gtm-import.js'),
    '--deliverable-dir', deliverableDir
  ], { encoding: 'utf8' });
}

function copyFixtureToTemp(fixtureDir) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prepare-offer-'));
  for (const entry of fs.readdirSync(fixtureDir)) {
    if (entry === 'offer-slug.txt' || entry === 'expected-error.txt') continue;
    fs.cpSync(path.join(fixtureDir, entry), path.join(tempDir, entry), { recursive: true });
  }
  return tempDir;
}

function integrationsPathInTemp(tempDir, fixtureDir) {
  for (const name of ['google-analytics.yaml', 'integrations.yaml']) {
    if (fs.existsSync(path.join(fixtureDir, name))) return path.join(tempDir, name);
  }
  return path.join(tempDir, 'google-analytics.yaml');
}

function assertPlanBackupShape(backupData, fixtureName) {
  if (!backupData || backupData.mode !== 'plan') {
    console.error('fixture ' + fixtureName + ' backup must keep mode plan from plan output');
    return 1;
  }
  if (backupData.measurement_id !== undefined) {
    console.error('fixture ' + fixtureName + ' backup must have no measurement_id (plan output)');
    return 1;
  }
  const metadata = backupData._metadata || {};
  if (metadata.import_requirements !== undefined) {
    console.error('fixture ' + fixtureName + ' backup must have no import_requirements (plan output)');
    return 1;
  }
  return 0;
}

function assertPreparedShape(preparedData, fixtureName) {
  if (!isNonEmptyRequiredValue(preparedData.measurement_id)) {
    console.error('fixture ' + fixtureName + ' prepared state must carry measurement_id');
    return 1;
  }
  const requirements = preparedData._metadata && preparedData._metadata.import_requirements;
  if (!requirements || typeof requirements !== 'object' || Array.isArray(requirements)) {
    console.error('fixture ' + fixtureName + ' prepared state must carry _metadata.import_requirements');
    return 1;
  }
  if (requirements.applicable !== true) {
    console.error('fixture ' + fixtureName + ' import_requirements.applicable must be true');
    return 1;
  }
  if (typeof requirements.clarity_enabled !== 'boolean') {
    console.error('fixture ' + fixtureName + ' import_requirements.clarity_enabled must be boolean');
    return 1;
  }
  if (!isNonEmptyRequiredValue(requirements.public_id)) {
    console.error('fixture ' + fixtureName + ' import_requirements.public_id must be non-empty');
    return 1;
  }
  if (requirements.clarity_enabled && !isNonEmptyRequiredValue(requirements.clarity_project_id)) {
    console.error('fixture ' + fixtureName + ' enabled clarity must carry clarity_project_id');
    return 1;
  }
  if (!requirements.clarity_enabled && requirements.clarity_project_id !== undefined) {
    console.error('fixture ' + fixtureName + ' disabled clarity must omit clarity_project_id');
    return 1;
  }
  for (const tag of Array.isArray(preparedData.tags) ? preparedData.tags : []) {
    if (!tag || tag.type !== 'gaawc' || !Array.isArray(tag.parameter)) continue;
    for (const entry of tag.parameter) {
      if (entry && entry.key === 'measurementId' && entry.value !== preparedData.measurement_id) {
        console.error('fixture ' + fixtureName + ' tag ' + JSON.stringify(tag.name) + ' measurementId must equal the resolved top-level measurement_id');
        return 1;
      }
    }
  }
  return 0;
}

function importResourceNames(importData) {
  const containerVersion = (importData && importData.containerVersion) || {};
  const names = [];
  for (const kind of ['tag', 'trigger', 'variable']) {
    const resources = Array.isArray(containerVersion[kind]) ? containerVersion[kind] : [];
    for (const resource of resources) {
      if (resource && typeof resource.name === 'string') names.push(resource.name);
    }
  }
  return names;
}

function verifyPassFixture(fixtureDir, fixtureName) {
  const slug = fs.readFileSync(path.join(fixtureDir, 'offer-slug.txt'), 'utf8').trim();
  const tempDir = copyFixtureToTemp(fixtureDir);
  try {
    const originalDesired = fs.readFileSync(path.join(fixtureDir, DESIRED_FILE), 'utf8');
    const integrationsPath = integrationsPathInTemp(tempDir, fixtureDir);
    const prepared = runPrepareCli(tempDir, slug, integrationsPath, []);
    if (prepared.status !== 0) {
      console.error('fixture ' + fixtureName + ' prepare must pass, got ' + prepared.stderr);
      return 1;
    }
    const backupPath = path.join(tempDir, PLAN_BACKUP_FILE);
    if (!fs.existsSync(backupPath)) {
      console.error('fixture ' + fixtureName + ' must write ' + PLAN_BACKUP_FILE);
      return 1;
    }
    if (fs.readFileSync(backupPath, 'utf8') !== originalDesired) {
      console.error('fixture ' + fixtureName + ' backup must be byte-identical to plan output');
      return 1;
    }
    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    if (assertPlanBackupShape(backupData, fixtureName) !== 0) return 1;
    const preparedPath = path.join(tempDir, DESIRED_FILE);
    const preparedData = JSON.parse(fs.readFileSync(preparedPath, 'utf8'));
    if (assertPreparedShape(preparedData, fixtureName) !== 0) return 1;

    if (fixtureName === 'prepare-rerun-idempotence') {
      const firstBackup = fs.readFileSync(backupPath, 'utf8');
      const rerun = runPrepareCli(tempDir, slug, integrationsPath, []);
      if (rerun.status !== 0) {
        console.error('fixture ' + fixtureName + ' second prepare must pass, got ' + rerun.stderr);
        return 1;
      }
      if (fs.readFileSync(backupPath, 'utf8') !== firstBackup) {
        console.error('fixture ' + fixtureName + ' second prepare must keep the original backup byte-identical');
        return 1;
      }
      const reprepared = JSON.parse(fs.readFileSync(preparedPath, 'utf8'));
      if (assertPreparedShape(reprepared, fixtureName) !== 0) return 1;
    }

    if (fixtureName === 'prepare-clarity-enabled') {
      const beforeExport = JSON.parse(fs.readFileSync(path.join(tempDir, BEFORE_FILE), 'utf8'));
      const expectedClarity = clarityProjectIdFromBeforeExport(beforeExport);
      const actualClarity = preparedData._metadata.import_requirements.clarity_project_id;
      if (!expectedClarity || actualClarity !== expectedClarity) {
        console.error('fixture ' + fixtureName + ' must take clarity_project_id from the before-export fallback');
        return 1;
      }
    }

    const importPath = path.join(tempDir, 'gtm-container-import.json');
    const serialized = runSerializeCli(preparedPath, importPath, slug, path.join(tempDir, BEFORE_FILE));
    if (serialized.status !== 0) {
      console.error('fixture ' + fixtureName + ' serialize must pass, got ' + serialized.stderr);
      return 1;
    }
    const importData = JSON.parse(fs.readFileSync(importPath, 'utf8'));
    const names = importResourceNames(importData);
    const sharedNames = ['GA4 - Config', 'Pageview - All Pages', 'dlv - variant'];
    if (fixtureName === 'prepare-second-offer') {
      const retained = sharedNames.filter((name) => names.includes(name));
      if (retained.length > 0) {
        console.error('fixture ' + fixtureName + ' must drop unchanged shared resources, kept ' + JSON.stringify(retained));
        return 1;
      }
    }
    if (fixtureName === 'prepare-first-offer') {
      const missing = sharedNames.filter((name) => !names.includes(name));
      if (missing.length > 0) {
        console.error('fixture ' + fixtureName + ' must emit shared resources into an empty before-export, missing ' + JSON.stringify(missing));
        return 1;
      }
    }

    const gated = runGateCli(tempDir);
    if (gated.status !== 0) {
      console.error('fixture ' + fixtureName + ' gate must pass, got ' + gated.stderr);
      return 1;
    }
    return 0;
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function verifyHaltFixture(fixtureDir, fixtureName) {
  const slug = fs.readFileSync(path.join(fixtureDir, 'offer-slug.txt'), 'utf8').trim();
  const expectedCode = fs.readFileSync(path.join(fixtureDir, 'expected-error.txt'), 'utf8').trim();
  const tempDir = copyFixtureToTemp(fixtureDir);
  try {
    const originalDesired = fs.readFileSync(path.join(fixtureDir, DESIRED_FILE), 'utf8');
    const result = runPrepareCli(tempDir, slug, integrationsPathInTemp(tempDir, fixtureDir), []);
    if (result.status === 0) {
      console.error('fixture ' + fixtureName + ' must halt with ' + expectedCode);
      return 1;
    }
    if (!String(result.stderr || '').includes(expectedCode)) {
      console.error('fixture ' + fixtureName + ' must halt with ' + expectedCode + ', got ' + result.stderr);
      return 1;
    }
    if (expectedCode === 'OFFER_IMPORT_MISSING_MEASUREMENT' && !String(result.stderr).toLowerCase().includes('measurement')) {
      console.error('fixture ' + fixtureName + ' halt must name measurement');
      return 1;
    }
    if (expectedCode === 'OFFER_IMPORT_MISSING_CLARITY' && !String(result.stderr).includes('--clarity-project-id')) {
      console.error('fixture ' + fixtureName + ' halt must name the --clarity-project-id operator action');
      return 1;
    }
    if (fs.existsSync(path.join(tempDir, PLAN_BACKUP_FILE))) {
      console.error('fixture ' + fixtureName + ' halt must not write a plan backup');
      return 1;
    }
    if (fs.readFileSync(path.join(tempDir, DESIRED_FILE), 'utf8') !== originalDesired) {
      console.error('fixture ' + fixtureName + ' halt must leave the desired state unchanged');
      return 1;
    }
    return 0;
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function verifyFlagPrecedence(fixtureRoot) {
  const firstDir = path.join(fixtureRoot, 'prepare-first-offer');
  const clarityEnabledDir = path.join(fixtureRoot, 'prepare-clarity-enabled');
  if (!fs.existsSync(firstDir) || !fs.existsSync(clarityEnabledDir)) {
    console.error('flag precedence fixtures missing');
    return 1;
  }
  const slug = fs.readFileSync(path.join(firstDir, 'offer-slug.txt'), 'utf8').trim();
  const tempDir = copyFixtureToTemp(firstDir);
  try {
    const integrationsPath = integrationsPathInTemp(tempDir, firstDir);
    const flagged = runPrepareCli(tempDir, slug, integrationsPath, ['--measurement-id', 'G-FLAGOVERRIDE1', '--public-id', 'GTM-FLAG123']);
    if (flagged.status !== 0) {
      console.error('flag precedence prepare must pass, got ' + flagged.stderr);
      return 1;
    }
    const prepared = JSON.parse(fs.readFileSync(path.join(tempDir, DESIRED_FILE), 'utf8'));
    if (prepared.measurement_id !== 'G-FLAGOVERRIDE1') {
      console.error('flag --measurement-id must win over integrations');
      return 1;
    }
    if (prepared._metadata.import_requirements.public_id !== 'GTM-FLAG123') {
      console.error('flag --public-id must win over integrations');
      return 1;
    }
    const flagImportPath = path.join(tempDir, 'gtm-container-import.json');
    const flagSerialized = runSerializeCli(path.join(tempDir, DESIRED_FILE), flagImportPath, slug, path.join(tempDir, BEFORE_FILE));
    if (flagSerialized.status !== 0) {
      console.error('flag precedence serialize must pass, got ' + flagSerialized.stderr);
      return 1;
    }
    const flagGated = runGateCli(tempDir);
    if (flagGated.status !== 0) {
      console.error('flag precedence gate must pass for the overridden ID, got ' + flagGated.stderr);
      return 1;
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  const clarityDir = clarityEnabledDir;
  const claritySlug = fs.readFileSync(path.join(clarityDir, 'offer-slug.txt'), 'utf8').trim();
  const clarityTemp = copyFixtureToTemp(clarityDir);
  try {
    const integrationsPath = integrationsPathInTemp(clarityTemp, clarityDir);
    const flagged = runPrepareCli(clarityTemp, claritySlug, integrationsPath, ['--clarity-project-id', 'flag-clarity-999']);
    if (flagged.status !== 0) {
      console.error('clarity flag precedence prepare must pass, got ' + flagged.stderr);
      return 1;
    }
    const prepared = JSON.parse(fs.readFileSync(path.join(clarityTemp, DESIRED_FILE), 'utf8'));
    if (prepared._metadata.import_requirements.clarity_project_id !== 'flag-clarity-999') {
      console.error('flag --clarity-project-id must win over the before-export fallback');
      return 1;
    }
  } finally {
    fs.rmSync(clarityTemp, { recursive: true, force: true });
  }

  const missingDir = path.join(fixtureRoot, 'prepare-missing-measurement');
  const missingSlug = fs.readFileSync(path.join(missingDir, 'offer-slug.txt'), 'utf8').trim();
  const missingTemp = copyFixtureToTemp(missingDir);
  try {
    const desiredPath = path.join(missingTemp, DESIRED_FILE);
    const desired = JSON.parse(fs.readFileSync(desiredPath, 'utf8'));
    desired.measurement_id = 'G-EXISTING789';
    fs.writeFileSync(desiredPath, JSON.stringify(desired, null, 2) + '\n', 'utf8');
    const integrationsPath = integrationsPathInTemp(missingTemp, missingDir);
    const result = runPrepareCli(missingTemp, missingSlug, integrationsPath, []);
    if (result.status !== 0) {
      console.error('existing measurement fallback must pass, got ' + result.stderr);
      return 1;
    }
    const prepared = JSON.parse(fs.readFileSync(desiredPath, 'utf8'));
    if (prepared.measurement_id !== 'G-EXISTING789') {
      console.error('existing desired measurement_id must survive when no flag or integrations value exists');
      return 1;
    }
  } finally {
    fs.rmSync(missingTemp, { recursive: true, force: true });
  }
  return 0;
}

function selfTest() {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'offer-import');
  if (!fs.existsSync(fixtureRoot)) {
    console.error('offer-import fixtures missing');
    return 1;
  }
  const names = fs.readdirSync(fixtureRoot).filter((entry) => entry.startsWith('prepare-')).sort();
  const required = [
    'prepare-first-offer',
    'prepare-second-offer',
    'prepare-clarity-enabled',
    'prepare-missing-measurement',
    'prepare-missing-clarity',
    'prepare-rerun-idempotence'
  ];
  for (const name of required) {
    if (!names.includes(name)) {
      console.error('prepare fixture ' + name + ' missing');
      return 1;
    }
  }
  let failures = 0;
  for (const name of names) {
    const dir = path.join(fixtureRoot, name);
    const expectedErrorPath = path.join(dir, 'expected-error.txt');
    const code = fs.existsSync(expectedErrorPath)
      ? verifyHaltFixture(dir, name)
      : verifyPassFixture(dir, name);
    if (code !== 0) failures += 1;
  }
  if (verifyFlagPrecedence(fixtureRoot) !== 0) failures += 1;
  if (failures > 0) return 1;
  console.log('[PASS] Offer import preparation fixtures verified');
  return 0;
}

if (require.main === module) {
  try {
    runCli(process.argv.slice(2));
  } catch (error) {
    if (!(error instanceof PrepareOfferImportError)) throw error;
    console.error(error.code + ': ' + error.message);
    process.exit(1);
  }
}

module.exports = {
  parseClarityEnabledValue,
  resolveClarityEnabled,
  clarityProjectIdFromBeforeExport
};
