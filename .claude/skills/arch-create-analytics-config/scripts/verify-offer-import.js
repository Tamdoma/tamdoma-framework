#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  OFFER_NAME_SUFFIX,
  offerPathRegex,
  SHARED_RESOURCE_NAMES,
  isOfferResource,
  CLARITY_TAG_NAME,
  CLARITY_VARIABLE_NAME
} = require('./gtm-import-rules.js');

const BRANCH_FILE = 'analytics-apply-branch.json';
const BEFORE_FILE = 'gtm-export-before.json';
const IMPORT_FILE = 'gtm-container-import.json';
const AFTER_FILE = 'gtm-export-after.json';
const PREVIEW_FILE = 'gtm-import-preview.png';
const VERIFY_FILE = 'offer-import-verify.json';

const RESOURCE_KINDS = ['tag', 'trigger', 'variable', 'builtInVariable'];
const NAMED_KINDS = ['tag', 'trigger', 'variable'];

const VOLATILE_KEYS = new Set([
  'tagId',
  'triggerId',
  'variableId',
  'fingerprint',
  'path',
  'tagManagerUrl',
  'parentFolderId',
  'accountId',
  'containerId',
  'containerVersionId'
]);

class OfferImportInputError extends Error {
}

function parseArgs(args) {
  const parsed = {
    deliverableDir: null,
    selfTest: false,
    beforePath: null,
    afterPath: null,
    importPath: null,
    slug: null
  };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--self-test') {
      parsed.selfTest = true;
    } else if (arg === '--deliverable-dir') {
      parsed.deliverableDir = args[index + 1] || '';
      index += 1;
    } else if (arg === '--before' || arg === '--before-export') {
      parsed.beforePath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--after' || arg === '--after-export') {
      parsed.afterPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--import' || arg === '--import-file') {
      parsed.importPath = args[index + 1] || '';
      index += 1;
    } else if (arg === '--slug' || arg === '--offer-slug') {
      parsed.slug = args[index + 1] || '';
      index += 1;
    } else if (!arg.startsWith('--') && parsed.deliverableDir === null && parsed.beforePath === null) {
      parsed.deliverableDir = arg;
    }
  }
  return parsed;
}

function diagnostic(code, filePath, reason) {
  return code + ': ' + filePath + ': ' + reason;
}

function emitFindings(findings) {
  for (const finding of findings) console.error(finding);
  return findings.length === 0 ? 0 : 1;
}

function readJson(filePath) {
  const source = fs.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(source);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new OfferImportInputError(diagnostic('OFFER_IMPORT_JSON_INVALID', filePath, error.message));
  }
}

function stripVolatileKeys(value) {
  if (Array.isArray(value)) return value.map(stripVolatileKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(function(entry) { return !VOLATILE_KEYS.has(entry[0]); })
    .map(function(entry) { return [entry[0], stripVolatileKeys(entry[1])]; }));
}

function stableSortKeys(value) {
  if (Array.isArray(value)) return value.map(stableSortKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(function(key) { return [key, stableSortKeys(value[key])]; }));
}

function containerVersionOf(exportData) {
  if (!exportData || typeof exportData !== 'object' || Array.isArray(exportData)) return {};
  const containerVersion = exportData.containerVersion;
  if (!containerVersion || typeof containerVersion !== 'object' || Array.isArray(containerVersion)) return {};
  return containerVersion;
}

function resourcesOf(exportData, kind) {
  const containerVersion = containerVersionOf(exportData);
  const resources = containerVersion[kind];
  return Array.isArray(resources) ? resources : [];
}

function triggerIdToName(exportData) {
  const map = new Map();
  for (const trigger of resourcesOf(exportData, 'trigger')) {
    if (trigger && typeof trigger.triggerId === 'string' && typeof trigger.name === 'string') {
      map.set(trigger.triggerId, trigger.name);
    }
  }
  return map;
}

function resolveTriggerIds(ids, idToName) {
  if (!Array.isArray(ids)) return ids;
  return ids.map(function(id) { return idToName.get(id) || id; });
}

function resolveTagTriggers(tag, idToName) {
  if (!tag || typeof tag !== 'object' || Array.isArray(tag)) return tag;
  const resolved = Object.assign({}, tag);
  if (Array.isArray(tag.firingTriggerId)) {
    resolved.firingTriggerId = resolveTriggerIds(tag.firingTriggerId, idToName);
  }
  if (Array.isArray(tag.blockingTriggerId)) {
    resolved.blockingTriggerId = resolveTriggerIds(tag.blockingTriggerId, idToName);
  }
  return resolved;
}

function normalizedForCompare(kind, resource, idToName) {
  const withNames = kind === 'tag' ? resolveTagTriggers(resource, idToName) : resource;
  return JSON.stringify(stableSortKeys(stripVolatileKeys(withNames)));
}

function indexByName(resources) {
  const map = new Map();
  for (const resource of resources) {
    if (!resource || typeof resource.name !== 'string') continue;
    if (!map.has(resource.name)) map.set(resource.name, resource);
  }
  return map;
}

function duplicateNames(resources) {
  const seen = new Set();
  const duplicates = new Set();
  for (const resource of resources) {
    if (!resource || typeof resource.name !== 'string') continue;
    if (seen.has(resource.name)) duplicates.add(resource.name);
    seen.add(resource.name);
  }
  return Array.from(duplicates).sort();
}

function resourceLabel(kind, name) {
  return kind + ' ' + JSON.stringify(name);
}

function isSharedOrClarityName(name) {
  return SHARED_RESOURCE_NAMES.includes(name) || name === CLARITY_TAG_NAME || name === CLARITY_VARIABLE_NAME;
}

function verifyOfferImport(before, after, importFile, slug) {
  if (typeof slug !== 'string' || slug.trim() === '') {
    return { ok: false, findings: ['OFFER_IMPORT_SLUG_MISSING: offer slug is required'] };
  }
  const findings = [];
  const beforeTriggers = triggerIdToName(before);
  const afterTriggers = triggerIdToName(after);
  const importTriggers = new Map([...beforeTriggers, ...triggerIdToName(importFile)]);
  const beforeByKind = new Map();
  const afterByKind = new Map();
  const importByKind = new Map();
  for (const kind of RESOURCE_KINDS) {
    beforeByKind.set(kind, indexByName(resourcesOf(before, kind)));
    afterByKind.set(kind, indexByName(resourcesOf(after, kind)));
    importByKind.set(kind, indexByName(resourcesOf(importFile, kind)));
  }
  const exportsByLabel = [['before-export', before], ['import file', importFile], ['after-export', after]];
  for (const pair of exportsByLabel) {
    const label = pair[0];
    const exportData = pair[1];
    for (const kind of RESOURCE_KINDS) {
      for (const name of duplicateNames(resourcesOf(exportData, kind))) {
        findings.push('OFFER_IMPORT_DUPLICATE: ' + resourceLabel(kind, name) + ' is duplicated in the ' + label);
      }
    }
  }
  if (findings.length > 0) return { ok: false, findings: findings };
  for (const kind of RESOURCE_KINDS) {
    const beforeMap = beforeByKind.get(kind);
    const afterMap = afterByKind.get(kind);
    for (const name of beforeMap.keys()) {
      if (!afterMap.has(name)) {
        findings.push('OFFER_IMPORT_DELETED: ' + resourceLabel(kind, name) + ' exists in the before-export but is missing after');
      }
    }
  }
  for (const kind of RESOURCE_KINDS) {
    const beforeMap = beforeByKind.get(kind);
    const afterMap = afterByKind.get(kind);
    const importMap = importByKind.get(kind);
    for (const entry of beforeMap.entries()) {
      const name = entry[0];
      const beforeResource = entry[1];
      if (importMap.has(name)) continue;
      const afterResource = afterMap.get(name);
      if (!afterResource) continue;
      const beforeJson = normalizedForCompare(kind, beforeResource, beforeTriggers);
      const afterJson = normalizedForCompare(kind, afterResource, afterTriggers);
      if (beforeJson !== afterJson) {
        findings.push('OFFER_IMPORT_MODIFIED: ' + resourceLabel(kind, name) + ' is not in the import file but differs between before and after');
      }
    }
  }
  for (const kind of RESOURCE_KINDS) {
    const afterMap = afterByKind.get(kind);
    const importMap = importByKind.get(kind);
    for (const entry of importMap.entries()) {
      const name = entry[0];
      const importResource = entry[1];
      const afterResource = afterMap.get(name);
      if (!afterResource) {
        findings.push('OFFER_IMPORT_PLANNED_MISSING: ' + resourceLabel(kind, name) + ' is in the import file but missing after');
        continue;
      }
      const importJson = normalizedForCompare(kind, importResource, importTriggers);
      const afterJson = normalizedForCompare(kind, afterResource, afterTriggers);
      if (importJson !== afterJson) {
        findings.push('OFFER_IMPORT_PLANNED_MISMATCH: ' + resourceLabel(kind, name) + ' differs from its planned import-file definition');
      }
    }
  }
  for (const kind of RESOURCE_KINDS) {
    const beforeMap = beforeByKind.get(kind);
    const afterMap = afterByKind.get(kind);
    const importMap = importByKind.get(kind);
    for (const name of afterMap.keys()) {
      if (beforeMap.has(name)) continue;
      if (importMap.has(name)) continue;
      findings.push('OFFER_IMPORT_UNDECLARED: ' + resourceLabel(kind, name) + ' is in after but in neither before nor the import file');
    }
  }
  const expectedSuffix = OFFER_NAME_SUFFIX(slug);
  for (const kind of NAMED_KINDS) {
    const importMap = importByKind.get(kind);
    for (const entry of importMap.entries()) {
      const name = entry[0];
      const resource = entry[1];
      if (isSharedOrClarityName(name)) continue;
      if (!isOfferResource(resource, slug)) {
        findings.push('OFFER_IMPORT_NAME_MISMATCH: ' + resourceLabel(kind, name) + ' must end with ' + JSON.stringify(expectedSuffix) + ' for slug ' + JSON.stringify(slug));
      }
    }
  }
  return { ok: findings.length === 0, findings: findings };
}

function writeVerifyFile(deliverableDir, slug, ok, findings) {
  const payload = {
    slug: slug,
    ok: ok,
    findings: findings,
    before: BEFORE_FILE,
    import: IMPORT_FILE,
    after: AFTER_FILE,
    preview: PREVIEW_FILE
  };
  fs.writeFileSync(path.join(deliverableDir, VERIFY_FILE), JSON.stringify(payload, null, 2) + '\n');
}

function verifyDeliverableDir(deliverableDir) {
  const branchPath = path.join(deliverableDir, BRANCH_FILE);
  if (!fs.existsSync(branchPath)) {
    const findings = [diagnostic('OFFER_IMPORT_BRANCH_MISSING', branchPath, 'apply decision artifact is required')];
    writeVerifyFile(deliverableDir, '', false, findings);
    return emitFindings(findings);
  }
  let branch;
  try {
    branch = readJson(branchPath);
  } catch (error) {
    if (!(error instanceof OfferImportInputError)) throw error;
    writeVerifyFile(deliverableDir, '', false, [error.message]);
    return emitFindings([error.message]);
  }
  const slug = branch && typeof branch.offer_slug === 'string' ? branch.offer_slug : '';
  if (slug.trim() === '') {
    const findings = [diagnostic('OFFER_IMPORT_SLUG_MISSING', branchPath, 'branch artifact must carry a non-empty offer_slug')];
    writeVerifyFile(deliverableDir, '', false, findings);
    return emitFindings(findings);
  }
  const beforePath = path.join(deliverableDir, BEFORE_FILE);
  const importPath = path.join(deliverableDir, IMPORT_FILE);
  const afterPath = path.join(deliverableDir, AFTER_FILE);
  const previewPath = path.join(deliverableDir, PREVIEW_FILE);
  const missing = [];
  if (!fs.existsSync(beforePath)) missing.push(diagnostic('OFFER_IMPORT_EVIDENCE_MISSING', beforePath, 'before-export is required'));
  if (!fs.existsSync(importPath)) missing.push(diagnostic('OFFER_IMPORT_EVIDENCE_MISSING', importPath, 'container import is required'));
  if (!fs.existsSync(afterPath)) missing.push(diagnostic('OFFER_IMPORT_EVIDENCE_MISSING', afterPath, 'after-export is required'));
  if (!fs.existsSync(previewPath)) missing.push(diagnostic('OFFER_IMPORT_EVIDENCE_MISSING', previewPath, 'import preview screenshot is required'));
  if (missing.length > 0) {
    writeVerifyFile(deliverableDir, slug, false, missing);
    return emitFindings(missing);
  }
  let before;
  let importFile;
  let after;
  try {
    before = readJson(beforePath);
    importFile = readJson(importPath);
    after = readJson(afterPath);
  } catch (error) {
    if (!(error instanceof OfferImportInputError)) throw error;
    writeVerifyFile(deliverableDir, slug, false, [error.message]);
    return emitFindings([error.message]);
  }
  const result = verifyOfferImport(before, after, importFile, slug);
  const gateFindings = result.findings.map(function(finding) { return diagnostic('OFFER_IMPORT_DIFF', afterPath, finding); });
  writeVerifyFile(deliverableDir, slug, result.ok, gateFindings.length > 0 ? gateFindings : result.findings);
  if (!result.ok) return emitFindings(gateFindings);
  console.log('offer-import-verify: ok (slug ' + slug + ')');
  return 0;
}

function verifyDirectFiles(beforePath, afterPath, importPath, slug) {
  const resolvedBefore = path.resolve(beforePath);
  const resolvedAfter = path.resolve(afterPath);
  const resolvedImport = path.resolve(importPath);
  const missing = [];
  if (!fs.existsSync(resolvedBefore)) missing.push(diagnostic('OFFER_IMPORT_EVIDENCE_MISSING', resolvedBefore, 'before-export is required'));
  if (!fs.existsSync(resolvedAfter)) missing.push(diagnostic('OFFER_IMPORT_EVIDENCE_MISSING', resolvedAfter, 'after-export is required'));
  if (!fs.existsSync(resolvedImport)) missing.push(diagnostic('OFFER_IMPORT_EVIDENCE_MISSING', resolvedImport, 'container import is required'));
  if (!slug || slug.trim() === '') missing.push('OFFER_IMPORT_SLUG_MISSING: offer slug is required');
  if (missing.length > 0) return emitFindings(missing);
  const before = readJson(resolvedBefore);
  const after = readJson(resolvedAfter);
  const importFile = readJson(resolvedImport);
  const result = verifyOfferImport(before, after, importFile, slug);
  if (!result.ok) {
    return emitFindings(result.findings.map(function(finding) { return diagnostic('OFFER_IMPORT_DIFF', resolvedAfter, finding); }));
  }
  console.log('offer-import-verify: ok (slug ' + slug + ')');
  return 0;
}

function expectedOfferPath(slug) {
  return offerPathRegex(slug).source.replace(/\\\//g, '/');
}

function assertFixturePaths() {
  const cleanImportPath = path.join(__dirname, 'fixtures', 'offer-import', 'diff-clean-add-pass', IMPORT_FILE);
  const importFile = readJson(cleanImportPath);
  const branch = readJson(path.join(__dirname, 'fixtures', 'offer-import', 'diff-clean-add-pass', BRANCH_FILE));
  const slug = branch.offer_slug;
  const expected = expectedOfferPath(slug);
  for (const trigger of resourcesOf(importFile, 'trigger')) {
    if (!isOfferResource(trigger, slug)) continue;
    const filters = Array.isArray(trigger.filter) ? trigger.filter : [];
    const hasPath = filters.some(function(condition) {
      if (!condition || condition.type !== 'MATCH_REGEX') return false;
      const params = Array.isArray(condition.parameter) ? condition.parameter : [];
      const arg0 = params.find(function(entry) { return entry && entry.key === 'arg0'; });
      const arg1 = params.find(function(entry) { return entry && entry.key === 'arg1'; });
      return arg0 && arg0.value === '{{Page Path}}' && arg1 && arg1.value === expected;
    });
    if (!hasPath) {
      console.error('fixture diff-clean-add-pass trigger ' + JSON.stringify(trigger.name) + ' must carry ' + JSON.stringify(expected));
      return 1;
    }
  }
  return 0;
}

function assertRulesSourceParity() {
  const source = fs.readFileSync(__filename, 'utf8');
  const rulesRequire = 'require(' + "'./gtm-import-rules.js'" + ')';
  if (!source.includes(rulesRequire)) {
    console.error('OFFER_IMPORT_RULES_SOURCE_DRIFT: verifier must import scripts/gtm-import-rules.js');
    return 1;
  }
  const suffixDef = 'function OFFER' + '_NAME_SUFFIX';
  const regexDef = 'function offerPath' + 'Regex';
  if (source.includes(suffixDef) || source.includes(regexDef)) {
    console.error('OFFER_IMPORT_RULES_SOURCE_DRIFT: verifier must not redefine offer rules');
    return 1;
  }
  return 0;
}

function runGateCase(name, expectedStatus, expectedSubstring) {
  const fixtureDir = path.join(__dirname, 'fixtures', 'offer-import', name);
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'offer-import-'));
  const target = path.join(tempRoot, 'case');
  try {
    fs.cpSync(fixtureDir, target, { recursive: true });
    const status = verifyDeliverableDir(target);
    if (status !== expectedStatus) {
      console.error('fixture ' + name + ' expected exit ' + expectedStatus + ', got ' + status);
      return 1;
    }
    const verifyPath = path.join(target, VERIFY_FILE);
    if (!fs.existsSync(verifyPath)) {
      console.error('fixture ' + name + ' must write ' + VERIFY_FILE);
      return 1;
    }
    const verifyData = readJson(verifyPath);
    if (verifyData.ok !== (expectedStatus === 0)) {
      console.error('fixture ' + name + ' verify file ok must be ' + String(expectedStatus === 0));
      return 1;
    }
    if (expectedSubstring && expectedStatus !== 0) {
      const haystack = verifyData.findings.join('\n');
      if (!haystack.includes(expectedSubstring)) {
        console.error('fixture ' + name + ' must name ' + JSON.stringify(expectedSubstring));
        return 1;
      }
    }
    return 0;
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

function runDirectCliCase() {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'offer-import');
  const passDir = path.join(fixtureRoot, 'diff-clean-add-pass');
  const failDir = path.join(fixtureRoot, 'diff-wrong-trigger-fail');
  const pass = spawnSync(process.execPath, [
    __filename,
    '--before', path.join(passDir, BEFORE_FILE),
    '--after', path.join(passDir, AFTER_FILE),
    '--import', path.join(passDir, IMPORT_FILE),
    '--slug', 'offer-b'
  ], { encoding: 'utf8' });
  if (pass.status !== 0) {
    console.error('direct-file pass case must exit 0');
    return 1;
  }
  const fail = spawnSync(process.execPath, [
    __filename,
    '--before', path.join(failDir, BEFORE_FILE),
    '--after', path.join(failDir, AFTER_FILE),
    '--import', path.join(failDir, IMPORT_FILE),
    '--slug', 'offer-b'
  ], { encoding: 'utf8' });
  if (fail.status !== 1 || !String(fail.stderr).includes('GA4 - generate_lead - offer-b')) {
    console.error('direct-file fail case must exit 1 naming the offer tag');
    return 1;
  }
  return 0;
}

function selfTest() {
  const cases = [
    ['diff-clean-add-pass', 0, null],
    ['diff-shared-ref-reuse-pass', 0, null],
    ['diff-other-offer-changed-fail', 1, 'GA4 - generate_lead - offer-a'],
    ['diff-resource-deleted-fail', 1, 'dlv - form_name - offer-a'],
    ['diff-undeclared-add-fail', 1, 'GA4 - generate_lead - offer-c'],
    ['diff-planned-missing-fail', 1, 'GA4 - generate_lead - offer-b'],
    ['diff-wrong-trigger-fail', 1, 'GA4 - generate_lead - offer-b'],
    ['diff-wrong-measurement-fail', 1, 'GA4 - generate_lead - offer-b'],
    ['diff-missing-before-fail', 1, BEFORE_FILE],
    ['diff-missing-import-fail', 1, IMPORT_FILE],
    ['diff-missing-after-fail', 1, AFTER_FILE],
    ['diff-missing-preview-fail', 1, PREVIEW_FILE]
  ];
  let failures = 0;
  for (const entry of cases) {
    failures += runGateCase(entry[0], entry[1], entry[2]);
  }
  failures += runDirectCliCase() !== 0 ? 1 : 0;
  failures += assertFixturePaths() !== 0 ? 1 : 0;
  failures += assertRulesSourceParity() !== 0 ? 1 : 0;
  if (failures > 0) return 1;
  console.log('[PASS] offer import diff fixtures verified');
  return 0;
}

function run(args) {
  const parsed = parseArgs(args);
  if (parsed.selfTest) return selfTest();
  if (parsed.beforePath || parsed.afterPath || parsed.importPath || parsed.slug) {
    if (!parsed.beforePath || !parsed.afterPath || !parsed.importPath || !parsed.slug) {
      console.error('usage: verify-offer-import.js --before <before> --after <after> --import <import> --slug <slug>');
      return 1;
    }
    return verifyDirectFiles(parsed.beforePath, parsed.afterPath, parsed.importPath, parsed.slug);
  }
  return verifyDeliverableDir(path.resolve(parsed.deliverableDir || '.'));
}

module.exports = {
  verifyOfferImport: verifyOfferImport,
  verifyDeliverableDir: verifyDeliverableDir
};

if (require.main === module) {
  try {
    process.exit(run(process.argv.slice(2)));
  } catch (error) {
    if (!(error instanceof OfferImportInputError)) throw error;
    console.error(error.message);
    process.exit(1);
  }
}
