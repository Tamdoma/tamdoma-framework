#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const yaml = require('js-yaml');
const {
  SUPPORTED_EXPORT_FORMAT_VERSION,
  CLARITY_TAG_NAME,
  CLARITY_VARIABLE_NAME,
  INTERNAL_KEYS,
  INTRINSIC_VARIABLE_NAMES,
  BUILTIN_VARIABLE_TYPES,
  CONTAINER_PUBLIC_ID,
  hasRequiredClarityConsent,
  hasSupportedImportConsentType,
  isNonEmptyRequiredValue,
  importRequirementsOf,
  referencedVariableNames,
  normalizeResourceEnums,
  nonCanonicalEnums,
  SHARED_RESOURCE_NAMES,
  measurementParameter,
  OFFER_NAME_SUFFIX,
  offerPathRegex,
  isOfferResource
} = require('./gtm-import-rules.js');
const { expandClickSelector, ClickSelectorError, validateClickSelector } = require('./click-selector.js');

const BRANCH_FILE = 'analytics-apply-branch.json';
const CONFIG_FILE = 'analytics-config.yaml';
const DESIRED_STATE_FILE = 'gtm-desired-state.json';
const IMPORT_FILE = 'gtm-container-import.json';
const RESOURCE_TYPES = [
  { kind: 'tag', idKey: 'tagId' },
  { kind: 'trigger', idKey: 'triggerId' },
  { kind: 'variable', idKey: 'variableId' }
];

class GtmImportInputError extends Error {
}

function parseArgs(args) {
  const parsed = { deliverableDir: null, selfTest: false };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--self-test') {
      parsed.selfTest = true;
    } else if (args[index] === '--deliverable-dir') {
      parsed.deliverableDir = args[index + 1] || '';
      index += 1;
    } else if (!args[index].startsWith('--') && parsed.deliverableDir === null) {
      parsed.deliverableDir = args[index];
    }
  }
  return parsed;
}

function diagnostic(code, filePath, reason) {
  return `${code}: ${filePath}: ${reason}`;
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
    throw new GtmImportInputError(diagnostic('GTM_IMPORT_JSON_INVALID', filePath, error.message));
  }
}

function readConfig(filePath) {
  try {
    return yaml.load(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    if (!(error instanceof yaml.YAMLException)) throw error;
    throw new GtmImportInputError(diagnostic('GTM_IMPORT_CONFIG_INVALID', filePath, error.message));
  }
}

function duplicateValues(values) {
  const seen = new Set();
  const duplicates = new Set();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates].sort();
}

function expectedResources(desiredState) {
  const requirements = desiredState._metadata.import_requirements;
  const tags = requirements.clarity_enabled
    ? desiredState.tags
    : desiredState.tags.filter((tag) => tag.name !== CLARITY_TAG_NAME);
  const variables = requirements.clarity_enabled
    ? [...desiredState.variables, { name: CLARITY_VARIABLE_NAME }]
    : desiredState.variables.filter((variable) => variable.name !== CLARITY_VARIABLE_NAME);
  return { tag: tags, trigger: desiredState.triggers, variable: variables };
}

function validateDesiredState(desiredState, desiredPath) {
  const requirements = importRequirementsOf(desiredState);
  if (!requirements) {
    return [diagnostic(
      'GTM_IMPORT_INTENT_INVALID',
      desiredPath,
      '_metadata.import_requirements must be an object'
    )];
  }
  const findings = [];
  const missing = [];
  if (!isNonEmptyRequiredValue(desiredState.measurement_id)) missing.push('measurement_id');
  if (requirements.clarity_enabled && !isNonEmptyRequiredValue(requirements.clarity_project_id)) {
    missing.push('clarity_project_id');
  }
  if (!isNonEmptyRequiredValue(requirements.public_id) || !CONTAINER_PUBLIC_ID.test(requirements.public_id)) {
    missing.push('public_id');
  }
  if (missing.length > 0) {
    findings.push(diagnostic(
      'MISSING_IMPORT_INPUT',
      desiredPath,
      `declined GTM import requires non-empty fields: ${missing.join(', ')}`
    ));
  }
  if (requirements.applicable !== true) {
    findings.push(diagnostic('GTM_IMPORT_INTENT_INVALID', desiredPath, '_metadata.import_requirements.applicable must be true'));
  }
  for (const [kind, resources] of Object.entries(expectedResources(desiredState))) {
    for (const name of duplicateValues(resources.map((resource) => resource.name))) {
      findings.push(diagnostic('DUPLICATE_RESOURCE_NAME', desiredPath, `${kind} name ${JSON.stringify(name)} is duplicated`));
    }
  }
  return findings;
}

function containerDescriptorFindings(containerVersion, importPath, desiredState) {
  const container = containerVersion ? containerVersion.container : null;
  if (!container || typeof container !== 'object' || Array.isArray(container)) {
    return [diagnostic('GTM_IMPORT_CONTAINER_MISSING', importPath, 'containerVersion.container descriptor must be an object')];
  }
  if (desiredState) {
    const requirements = importRequirementsOf(desiredState);
    const expected = requirements ? requirements.public_id : null;
    if (!isNonEmptyRequiredValue(container.publicId) || container.publicId !== expected) {
      return [diagnostic('GTM_IMPORT_CONTAINER_MISSING', importPath, 'containerVersion.container.publicId must equal desired-state public_id')];
    }
    return [];
  }
  if (!isNonEmptyRequiredValue(container.publicId) || !CONTAINER_PUBLIC_ID.test(container.publicId)) {
    return [diagnostic('GTM_IMPORT_CONTAINER_MISSING', importPath, 'containerVersion.container.publicId must match ^GTM-[A-Z0-9]+$')];
  }
  return [];
}

function validateEnvelope(importData, importPath, desiredState) {
  const findings = [];
  if (!importData || typeof importData !== 'object' || Array.isArray(importData)) {
    findings.push(diagnostic('GTM_IMPORT_ENVELOPE_INVALID', importPath, 'root must be an object'));
    return findings;
  }
  if (importData.exportFormatVersion !== SUPPORTED_EXPORT_FORMAT_VERSION) {
    findings.push(diagnostic(
      'GTM_IMPORT_VERSION_UNSUPPORTED',
      importPath,
      `exportFormatVersion must be ${SUPPORTED_EXPORT_FORMAT_VERSION}, got ${JSON.stringify(importData.exportFormatVersion)}`
    ));
  }
  if (!importData.containerVersion || typeof importData.containerVersion !== 'object') {
    findings.push(diagnostic('GTM_IMPORT_ENVELOPE_INVALID', importPath, 'containerVersion must be an object'));
    return findings;
  }
  for (const { kind } of RESOURCE_TYPES) {
    if (!Array.isArray(importData.containerVersion[kind])) {
      findings.push(diagnostic('GTM_IMPORT_ENVELOPE_INVALID', importPath, `containerVersion.${kind} must be an array`));
    }
  }
  findings.push(...containerDescriptorFindings(importData.containerVersion, importPath, desiredState));
  if (importData.containerVersion.builtInVariable !== undefined && !Array.isArray(importData.containerVersion.builtInVariable)) {
    findings.push(diagnostic('GTM_IMPORT_ENVELOPE_INVALID', importPath, 'containerVersion.builtInVariable must be an array when present'));
  }
  return findings;
}

function validateUniqueFields(resourceType, resources, importPath) {
  const { kind, idKey } = resourceType;
  const findings = [];
  for (const name of duplicateValues(resources.map((resource) => resource.name))) {
    findings.push(diagnostic('GTM_IMPORT_RESOURCE_DUPLICATE', importPath, `${kind} name ${JSON.stringify(name)} is duplicated`));
  }
  for (const id of duplicateValues(resources.map((resource) => resource[idKey]))) {
    findings.push(diagnostic('GTM_IMPORT_RESOURCE_DUPLICATE', importPath, `${kind} ${idKey} ${JSON.stringify(id)} is duplicated`));
  }
  resources.forEach((resource, index) => {
    if (!isNonEmptyRequiredValue(resource.name) || !isNonEmptyRequiredValue(resource[idKey])) {
      findings.push(diagnostic('GTM_IMPORT_RESOURCE_INVALID', importPath, `${kind}[${index}] requires non-empty name and ${idKey}`));
    }
  });
  return findings;
}

function isResourceObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validateTagShape(resource, index, importPath) {
  const findings = [];
  if (!Array.isArray(resource.parameter) || !Array.isArray(resource.firingTriggerId)) {
    return [diagnostic('GTM_IMPORT_RESOURCE_INVALID', importPath, `tag[${index}] requires parameter[] and firingTriggerId[]`)];
  }
  if (resource.firingTriggerId.some((triggerId) => typeof triggerId !== 'string')) {
    findings.push(diagnostic('GTM_IMPORT_RESOURCE_INVALID', importPath, `tag[${index}].firingTriggerId must contain strings`));
  }
  if (resource.parameter.some((parameter) => !isResourceObject(parameter))) {
    findings.push(diagnostic('GTM_IMPORT_RESOURCE_INVALID', importPath, `tag[${index}].parameter must contain objects`));
  }
  return findings;
}

function validateVariableShape(resource, index, importPath) {
  if (!Array.isArray(resource.parameter)) {
    return [diagnostic('GTM_IMPORT_RESOURCE_INVALID', importPath, `variable[${index}] requires parameter[]`)];
  }
  return resource.parameter.some((parameter) => !isResourceObject(parameter))
    ? [diagnostic('GTM_IMPORT_RESOURCE_INVALID', importPath, `variable[${index}].parameter must contain objects`)]
    : [];
}

function resourceShapeFindings(context, resource, index) {
  const { kind, importPath } = context;
  if (!isResourceObject(resource)) {
    return [diagnostic('GTM_IMPORT_RESOURCE_INVALID', importPath, `${kind}[${index}] must be an object`)];
  }
  if (kind === 'tag') return validateTagShape(resource, index, importPath);
  if (kind === 'variable') return validateVariableShape(resource, index, importPath);
  return [];
}

function validateResourceShapes(kind, resources, importPath) {
  const context = { kind, importPath };
  return resources.flatMap((resource, index) => resourceShapeFindings(context, resource, index));
}

function validateResources(containerVersion, importPath) {
  const shapeFindings = RESOURCE_TYPES.flatMap(({ kind }) => (
    validateResourceShapes(kind, containerVersion[kind], importPath)
  ));
  return shapeFindings.length > 0
    ? shapeFindings
    : RESOURCE_TYPES.flatMap((resourceType) => (
      validateUniqueFields(resourceType, containerVersion[resourceType.kind], importPath)
    ));
}

function internalFieldFindings(value, filePath, location = '$') {
  if (Array.isArray(value)) {
    return value.flatMap((child, index) => internalFieldFindings(child, filePath, `${location}[${index}]`));
  }
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => {
    const finding = key.startsWith('$') || INTERNAL_KEYS.has(key)
      ? [diagnostic('GTM_IMPORT_INTERNAL_FIELD', filePath, `${location}.${key} must not escape`)]
      : [];
    return [...finding, ...internalFieldFindings(child, filePath, `${location}.${key}`)];
  });
}

function validateReferences(containerVersion, importPath) {
  const findings = [];
  const triggerIds = new Set(containerVersion.trigger.map((trigger) => trigger.triggerId));
  const variableNames = new Set([...containerVersion.variable.map((variable) => variable.name), ...(containerVersion.builtInVariable || []).map((variable) => variable.name), ...INTRINSIC_VARIABLE_NAMES]);
  const tagNames = new Set(containerVersion.tag.map((tag) => tag.name));
  for (const tag of containerVersion.tag) {
    for (const triggerId of tag.firingTriggerId) {
      if (triggerId.includes('__TRIGGER_REF__') || !triggerIds.has(triggerId)) {
        findings.push(diagnostic('GTM_IMPORT_TRIGGER_UNRESOLVED', importPath, `tag ${JSON.stringify(tag.name)} references ${JSON.stringify(triggerId)}`));
      }
    }
  }
  for (const resource of RESOURCE_TYPES.flatMap(({ kind }) => containerVersion[kind])) {
    for (const variableName of referencedVariableNames(resource)) {
      if (!variableNames.has(variableName)) {
        findings.push(diagnostic('GTM_IMPORT_VARIABLE_UNRESOLVED', importPath, `resource ${JSON.stringify(resource.name)} references ${JSON.stringify(variableName)}`));
      }
    }
  }
  for (const tag of containerVersion.tag) {
    if (!Array.isArray(tag.parameter)) continue;
    for (const parameter of tag.parameter) {
      if (!parameter || typeof parameter !== 'object') continue;
      if (parameter.type !== 'TAG_REFERENCE' && parameter.type !== 'tagReference') continue;
      if (!tagNames.has(parameter.value)) {
        findings.push(diagnostic('GTM_IMPORT_TAG_UNRESOLVED', importPath, 'tag ' + JSON.stringify(tag.name) + ' references missing tag ' + JSON.stringify(parameter.value)));
      }
    }
  }
  return findings;
}

function namedParameter(resource, key) {
  return resource.parameter.find((parameter) => parameter.key === key);
}

// Every GA4 destination tag (`destinationId`) and GA4 event tag
// (`measurementIdOverride`) must carry the desired-state measurement ID; a
// Google tag, a legacy GA4 Configuration tag or an event tag that references
// one fails here. `requireDestinationTag` is off on the offer path, where the
// container's own config tag may be retained.
function measurementFindings(tags, desiredState, importPath, requireDestinationTag) {
  const findings = tags
    .filter((tag) => tag.type === 'gaawc' || tag.type === 'googtag'
      || ((tag.type === 'dest_ga' || tag.type === 'gaawe') && (measurementParameter(tag) || {}).value !== desiredState.measurement_id)
      || (tag.type === 'gaawe' && (tag.parameter || []).some((parameter) => parameter && (parameter.key === 'measurementId' || parameter.key === 'eventParameters'))))
    .map((tag) => diagnostic('GTM_IMPORT_MEASUREMENT_MISMATCH', importPath, `tag ${JSON.stringify(tag.name)} (${tag.type}) must ${tag.type === 'dest_ga' ? `carry measurement ID ${desiredState.measurement_id} as destinationId` : tag.type === 'gaawe' ? `carry measurement ID ${desiredState.measurement_id} as measurementIdOverride, with no legacy measurementId reference or eventParameters table` : `be a GA4 destination tag (dest_ga) carrying measurement ID ${desiredState.measurement_id} as destinationId, not a ${tag.type === 'googtag' ? 'Google tag (googtag)' : 'legacy GA4 Configuration tag (gaawc)'}`}`));
  return requireDestinationTag && !tags.some((tag) => tag.type === 'dest_ga')
    ? [...findings, diagnostic('GTM_IMPORT_MEASUREMENT_MISMATCH', importPath, `the import must hold a GA4 destination tag (dest_ga) for measurement ID ${desiredState.measurement_id}`)]
    : findings;
}

function validateMeasurement(containerVersion, desiredState, importPath) {
  return measurementFindings(containerVersion.tag, desiredState, importPath, true);
}

function validateClarity(containerVersion, requirements, importPath) {
  const findings = [];
  const clarityTag = containerVersion.tag.find((tag) => tag.name === CLARITY_TAG_NAME);
  if (!clarityTag || !hasRequiredClarityConsent(clarityTag.consentSettings)) {
    findings.push(diagnostic('GTM_IMPORT_CLARITY_CONSENT_INVALID', importPath, `${CLARITY_TAG_NAME} must require the declared consent`));
  } else if (!hasSupportedImportConsentType(clarityTag.consentSettings.consentType)) {
    findings.push(diagnostic('GTM_IMPORT_CLARITY_CONSENT_INVALID', importPath, `${CLARITY_TAG_NAME} consentType must use the supported typed import parameter`));
  }
  const clarityVariable = containerVersion.variable.find((variable) => variable.name === CLARITY_VARIABLE_NAME);
  const projectId = clarityVariable && namedParameter(clarityVariable, 'value');
  if (!projectId || !isNonEmptyRequiredValue(projectId.value) || projectId.value !== requirements.clarity_project_id) {
    findings.push(diagnostic('GTM_IMPORT_CLARITY_VALUE_INVALID', importPath, `${CLARITY_VARIABLE_NAME} must equal desired-state clarity_project_id`));
  }
  return findings;
}

function validateRequiredValues(containerVersion, desiredState, importPath) {
  const requirements = desiredState._metadata.import_requirements;
  const clarityFindings = requirements.clarity_enabled
    ? validateClarity(containerVersion, requirements, importPath)
    : [];
  return [
    ...validateMeasurement(containerVersion, desiredState, importPath),
    ...clarityFindings
  ];
}

function validateFidelity(containerVersion, desiredState, importPath) {
  const findings = [];
  const expected = expectedResources(desiredState);
  for (const { kind } of RESOURCE_TYPES) {
    const expectedNames = expected[kind].map((resource) => resource.name).sort();
    const actualNames = containerVersion[kind].map((resource) => resource.name).sort();
    const expectedNameSet = new Set(expectedNames);
    const actualNameSet = new Set(actualNames);
    const missing = expectedNames.filter((name) => !actualNameSet.has(name));
    const added = actualNames.filter((name) => !expectedNameSet.has(name));
    if (missing.length > 0 || added.length > 0) {
      findings.push(diagnostic(
        'GTM_IMPORT_FIDELITY_MISMATCH',
        importPath,
        `${kind} names differ; missing=${JSON.stringify(missing)} added=${JSON.stringify(added)}`
      ));
    }
  }
  return findings;
}

const OFFER_CONDITION_LISTS = ['filter', 'customEventFilter', 'autoEventFilter'];
const OFFER_DRIFT_VOLATILE_KEYS = new Set([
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

function resolveOfferSlug(branchSlug, desiredState) {
  if (typeof branchSlug === 'string' && branchSlug.trim() !== '') return branchSlug.trim();
  if (desiredState && typeof desiredState.project_slug === 'string' && desiredState.project_slug.trim() !== '') return desiredState.project_slug.trim();
  return null;
}

function isExemptOfferName(name) {
  if (typeof name !== 'string') return true;
  if (SHARED_RESOURCE_NAMES.includes(name)) return true;
  if (name === CLARITY_TAG_NAME || name === CLARITY_VARIABLE_NAME) return true;
  if (Object.prototype.hasOwnProperty.call(BUILTIN_VARIABLE_TYPES, name)) return true;
  if (INTRINSIC_VARIABLE_NAMES.has(name)) return true;
  return false;
}

function validateOfferNames(containerVersion, slug, importPath) {
  const suffix = OFFER_NAME_SUFFIX(slug);
  const findings = [];
  for (const entry of RESOURCE_TYPES) {
    const kind = entry.kind;
    const resources = containerVersion[kind] || [];
    for (const resource of resources) {
      if (isExemptOfferName(resource.name)) continue;
      if (typeof resource.name !== 'string' || !resource.name.endsWith(suffix)) {
        findings.push(diagnostic('GTM_IMPORT_OFFER_NAME_MISSING', importPath, kind + ' ' + JSON.stringify(resource.name) + ' must end with ' + JSON.stringify(suffix)));
      }
    }
  }
  return findings;
}

function offerPathExpectedValue(slug) {
  return offerPathRegex(slug).source.replace(/\\\//g, '/');
}

function triggerHasOfferPathCondition(trigger, expected) {
  for (const list of OFFER_CONDITION_LISTS) {
    const conditions = Array.isArray(trigger[list]) ? trigger[list] : [];
    for (const condition of conditions) {
      if (!condition || (condition.type !== 'MATCH_REGEX' && condition.type !== 'matchRegex')) continue;
      const params = Array.isArray(condition.parameter) ? condition.parameter : [];
      const arg0 = params.find((entry) => entry && entry.key === 'arg0');
      const arg1 = params.find((entry) => entry && entry.key === 'arg1');
      if (arg0 && arg0.value === '{{Page Path}}' && arg1 && arg1.value === expected) return true;
    }
  }
  return false;
}

function validateOfferTriggerPaths(containerVersion, slug, importPath) {
  const expected = offerPathExpectedValue(slug);
  const findings = [];
  for (const trigger of containerVersion.trigger || []) {
    if (!isOfferResource(trigger, slug)) continue;
    if (!triggerHasOfferPathCondition(trigger, expected)) {
      findings.push(diagnostic('GTM_IMPORT_OFFER_PATH_MISSING', importPath, 'trigger ' + JSON.stringify(trigger.name) + ' must carry a {{Page Path}} matches-regex condition ' + JSON.stringify(expected)));
    }
  }
  return findings;
}

function validateOfferEventParams(containerVersion, slug, importPath) {
  const findings = [];
  for (const tag of containerVersion.tag || []) {
    if (!isOfferResource(tag, slug)) continue;
    if (tag.type !== 'gaawe') continue;
    const eventParams = (tag.parameter || []).find((entry) => entry && entry.key === 'eventSettingsTable');
    const list = eventParams && Array.isArray(eventParams.list) ? eventParams.list : [];
    const values = new Map();
    for (const entry of list) {
      if (!entry || !Array.isArray(entry.map)) continue;
      const nameEntry = entry.map.find((item) => item && item.key === 'parameter');
      const valueEntry = entry.map.find((item) => item && item.key === 'parameterValue');
      if (nameEntry && typeof nameEntry.value === 'string') values.set(nameEntry.value, valueEntry ? valueEntry.value : undefined);
    }
    const missing = [];
    if (values.get('offer_slug') !== slug) missing.push('offer_slug');
    const variant = values.get('variant');
    if (typeof variant !== 'string' || variant.trim() === '') missing.push('variant');
    if (missing.length > 0) {
      findings.push(diagnostic('GTM_IMPORT_OFFER_PARAMS_MISSING', importPath, 'tag ' + JSON.stringify(tag.name) + ' must carry eventSettingsTable ' + missing.join(' and ') + ' (offer_slug=' + JSON.stringify(slug) + ')'));
    }
  }
  return findings;
}

function stripOfferDriftInternal(value) {
  if (Array.isArray(value)) return value.map(stripOfferDriftInternal);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter((entry) => !entry[0].startsWith('$') && !INTERNAL_KEYS.has(entry[0]))
    .map((entry) => [entry[0], stripOfferDriftInternal(entry[1])]));
}

function stripOfferDriftVolatile(value) {
  if (Array.isArray(value)) return value.map(stripOfferDriftVolatile);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter((entry) => !OFFER_DRIFT_VOLATILE_KEYS.has(entry[0]))
    .map((entry) => [entry[0], stripOfferDriftVolatile(entry[1])]));
}

function sortOfferDriftKeys(value) {
  if (Array.isArray(value)) return value.map(sortOfferDriftKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortOfferDriftKeys(value[key])]));
}

function normalizeDesiredSharedForCompare(kind, resource, refToName) {
  const stripped = stripOfferDriftVolatile(stripOfferDriftInternal(resource));
  const normalized = normalizeResourceEnums(kind, stripped);
  const resolved = kind === 'tag' && Array.isArray(normalized.firingTriggerId)
    ? Object.assign({}, normalized, { firingTriggerId: normalized.firingTriggerId.map((ref) => {
      const match = /^__TRIGGER_REF__(.+)__$/.exec(ref);
      if (!match) return ref;
      return refToName.get(match[1]) || ref;
    }) })
    : normalized;
  return JSON.stringify(sortOfferDriftKeys(resolved));
}

function normalizeImportSharedForCompare(kind, resource, idToName) {
  const stripped = stripOfferDriftVolatile(stripOfferDriftInternal(resource));
  const normalized = normalizeResourceEnums(kind, stripped);
  const resolved = kind === 'tag' && Array.isArray(normalized.firingTriggerId)
    ? Object.assign({}, normalized, { firingTriggerId: normalized.firingTriggerId.map((id) => idToName.get(id) || id) })
    : normalized;
  return JSON.stringify(sortOfferDriftKeys(resolved));
}

function validateOfferSharedDrift(containerVersion, desiredState, importPath) {
  const findings = [];
  const desiredByKindAndName = {
    tag: new Map((desiredState.tags || []).map((resource) => [resource.name, resource])),
    trigger: new Map((desiredState.triggers || []).map((resource) => [resource.name, resource])),
    variable: new Map((desiredState.variables || []).map((resource) => [resource.name, resource]))
  };
  const desiredRefToName = new Map((desiredState.triggers || []).map((trigger) => [trigger._trigger_ref, trigger.name]));
  const importIdToName = new Map((containerVersion.trigger || []).map((trigger) => [trigger.triggerId, trigger.name]));
  for (const entry of RESOURCE_TYPES) {
    const kind = entry.kind;
    for (const resource of containerVersion[kind] || []) {
      if (!SHARED_RESOURCE_NAMES.includes(resource.name)) continue;
      const desired = desiredByKindAndName[kind].get(resource.name);
      if (!desired) continue;
      let desiredJson;
      let importJson;
      try {
        desiredJson = normalizeDesiredSharedForCompare(kind, desired, desiredRefToName);
        importJson = normalizeImportSharedForCompare(kind, resource, importIdToName);
      } catch (error) {
        continue;
      }
      if (desiredJson !== importJson) {
        findings.push(diagnostic('GTM_IMPORT_SHARED_BASE_DRIFT', importPath, kind + ' ' + JSON.stringify(resource.name) + ' differs from desired-state shared definition'));
      }
    }
  }
  return findings;
}

function validateOfferFidelity(containerVersion, desiredState, importPath) {
  const findings = [];
  const expected = expectedResources(desiredState);
  const allowedMissing = new Set([...SHARED_RESOURCE_NAMES, CLARITY_TAG_NAME, CLARITY_VARIABLE_NAME]);
  for (const entry of RESOURCE_TYPES) {
    const kind = entry.kind;
    const expectedNames = expected[kind].map((resource) => resource.name).sort();
    const actualNames = (containerVersion[kind] || []).map((resource) => resource.name).sort();
    const actualSet = new Set(actualNames);
    const expectedSet = new Set(expectedNames);
    const missing = expectedNames.filter((name) => !actualSet.has(name) && !allowedMissing.has(name));
    const added = actualNames.filter((name) => !expectedSet.has(name));
    if (missing.length > 0 || added.length > 0) {
      findings.push(diagnostic('GTM_IMPORT_FIDELITY_MISMATCH', importPath, kind + ' names differ; missing=' + JSON.stringify(missing) + ' added=' + JSON.stringify(added)));
    }
  }
  return findings;
}

function validateOfferReferences(containerVersion, importPath) {
  const findings = [];
  const triggerIds = new Set((containerVersion.trigger || []).map((trigger) => trigger.triggerId));
  const variableNames = new Set([...(containerVersion.variable || []).map((variable) => variable.name), ...(containerVersion.builtInVariable || []).map((variable) => variable.name), ...INTRINSIC_VARIABLE_NAMES, ...Object.keys(BUILTIN_VARIABLE_TYPES), ...SHARED_RESOURCE_NAMES, CLARITY_VARIABLE_NAME]);
  const tagNames = new Set([...(containerVersion.tag || []).map((tag) => tag.name), ...SHARED_RESOURCE_NAMES]);
  for (const tag of containerVersion.tag || []) {
    for (const triggerId of tag.firingTriggerId || []) {
      if (typeof triggerId === 'string' && triggerId.includes('__TRIGGER_REF__')) {
        findings.push(diagnostic('GTM_IMPORT_TRIGGER_UNRESOLVED', importPath, 'tag ' + JSON.stringify(tag.name) + ' references ' + JSON.stringify(triggerId)));
      } else if (!triggerIds.has(triggerId)) {
        continue;
      }
    }
  }
  for (const resource of RESOURCE_TYPES.flatMap((entry) => containerVersion[entry.kind] || [])) {
    for (const variableName of referencedVariableNames(resource)) {
      if (!variableNames.has(variableName)) {
        findings.push(diagnostic('GTM_IMPORT_VARIABLE_UNRESOLVED', importPath, 'resource ' + JSON.stringify(resource.name) + ' references ' + JSON.stringify(variableName)));
      }
    }
  }
  for (const tag of containerVersion.tag || []) {
    if (!Array.isArray(tag.parameter)) continue;
    for (const parameter of tag.parameter) {
      if (!parameter || typeof parameter !== 'object') continue;
      if (parameter.type !== 'TAG_REFERENCE' && parameter.type !== 'tagReference') continue;
      if (!tagNames.has(parameter.value)) {
        findings.push(diagnostic('GTM_IMPORT_TAG_UNRESOLVED', importPath, 'tag ' + JSON.stringify(tag.name) + ' references missing tag ' + JSON.stringify(parameter.value)));
      }
    }
  }
  return findings;
}

// The import file's cssSelector arg1 on {{Click Element}} conditions holds the
// serialized selector: expanded for CLICK triggers, raw for LINK_CLICK. Drift
// between the intent selector and the import is caught here; a missing trigger
// is fidelity's finding, a malformed condition is validateConditions's.
function clickElementConditions(trigger) {
  const found = [];
  for (const list of CONDITION_LISTS) {
    const conditions = Array.isArray(trigger[list]) ? trigger[list] : [];
    for (const condition of conditions) {
      if (!condition || (condition.type !== 'cssSelector' && condition.type !== 'CSS_SELECTOR')) continue;
      const params = Array.isArray(condition.parameter) ? condition.parameter : [];
      const arg0 = params.find((entry) => entry && entry.key === 'arg0');
      const arg1 = params.find((entry) => entry && entry.key === 'arg1');
      if (arg0 && arg0.value === '{{Click Element}}' && arg1) found.push(arg1);
    }
  }
  return found;
}

function validateClickTriggerSelectors(containerVersion, desiredState, importPath) {
  const findings = [];
  const importByName = new Map((containerVersion.trigger || []).map((trigger) => [trigger.name, trigger]));
  for (const desired of desiredState.triggers || []) {
    const isClick = desired.type === 'click' || desired.type === 'CLICK';
    const isLink = desired.type === 'linkClick' || desired.type === 'LINK_CLICK';
    if (!isClick && !isLink) continue;
    const imported = importByName.get(desired.name);
    if (!imported) continue;
    const importArgs = clickElementConditions(imported);
    clickElementConditions(desired).forEach((arg1, index) => {
      const actual = importArgs[index];
      if (!actual || typeof actual.value !== 'string') {
        findings.push(diagnostic(
          'GTM_IMPORT_CLICK_SELECTOR_MISMATCH',
          importPath,
          `trigger ${JSON.stringify(desired.name)} cssSelector arg1 is missing in the import`
        ));
        return;
      }
      let expected;
      if (isClick) {
        try {
          expected = expandClickSelector(arg1.value);
        } catch (error) {
          if (!(error instanceof ClickSelectorError)) throw error;
          findings.push(diagnostic('GTM_IMPORT_CLICK_SELECTOR_INVALID', importPath, `trigger ${JSON.stringify(desired.name)} ${error.message}`));
          return;
        }
      } else {
        expected = arg1.value;
      }
      if (actual.value !== expected) {
        findings.push(diagnostic(
          'GTM_IMPORT_CLICK_SELECTOR_MISMATCH',
          importPath,
          `trigger ${JSON.stringify(desired.name)} cssSelector arg1 is ${JSON.stringify(actual.value)} but the desired selector serializes to ${JSON.stringify(expected)}`
        ));
      }
    });
  }
  return findings;
}

function validateOfferRequiredValues(containerVersion, desiredState, importPath) {
  const requirements = desiredState._metadata.import_requirements;
  const findings = [];
  findings.push(...measurementFindings(containerVersion.tag || [], desiredState, importPath, false));
  if (requirements.clarity_enabled) {
    const clarityTag = (containerVersion.tag || []).find((tag) => tag.name === CLARITY_TAG_NAME);
    if (clarityTag) {
      if (!hasRequiredClarityConsent(clarityTag.consentSettings)) {
        findings.push(diagnostic('GTM_IMPORT_CLARITY_CONSENT_INVALID', importPath, CLARITY_TAG_NAME + ' must require the declared consent'));
      } else if (!hasSupportedImportConsentType(clarityTag.consentSettings.consentType)) {
        findings.push(diagnostic('GTM_IMPORT_CLARITY_CONSENT_INVALID', importPath, CLARITY_TAG_NAME + ' consentType must use the supported typed import parameter'));
      }
    }
    const clarityVariable = (containerVersion.variable || []).find((variable) => variable.name === CLARITY_VARIABLE_NAME);
    if (clarityVariable) {
      const projectId = (clarityVariable.parameter || []).find((parameter) => parameter && parameter.key === 'value');
      if (!projectId || !isNonEmptyRequiredValue(projectId.value) || projectId.value !== requirements.clarity_project_id) {
        findings.push(diagnostic('GTM_IMPORT_CLARITY_VALUE_INVALID', importPath, CLARITY_VARIABLE_NAME + ' must equal desired-state clarity_project_id'));
      }
    }
  }
  return findings;
}

const CONDITION_LISTS = ['filter', 'customEventFilter', 'autoEventFilter'];
const VARIABLE_REFERENCE = /^\{\{[^{}]+\}\}$/;
const NAME_SHAPE = /^[^\s-][^-]* - \S.*$/;

function malformedConditions(resource, location) {
  return CONDITION_LISTS.flatMap((list) => {
    const conditions = Array.isArray(resource[list]) ? resource[list] : [];
    return conditions.flatMap((condition, index) => {
      const base = location + '.' + list + '[' + index + ']';
      const params = condition && Array.isArray(condition.parameter) ? condition.parameter : [];
      const argOf = (key) => params.find((entry) => entry && entry.key === key);
      const arg0 = argOf('arg0');
      const findings = [];
      if (!arg0 || typeof arg0.value !== 'string' || !VARIABLE_REFERENCE.test(arg0.value)) {
        findings.push({ path: base + '.arg0', reason: 'is ' + JSON.stringify(arg0 ? arg0.value : null) + ', expected a {{variable}} reference' });
      }
      if (!argOf('arg1')) {
        findings.push({ path: base + '.arg1', reason: 'is missing, every condition is a binary operator' });
      }
      return findings;
    });
  });
}

function validateConditions(containerVersion, importPath) {
  return containerVersion.trigger.flatMap((trigger, index) => (
    malformedConditions(trigger, '$.containerVersion.trigger[' + index + ']').map((finding) => (
      diagnostic('GTM_IMPORT_CONDITION_INVALID', importPath, finding.path + ' ' + finding.reason)
    ))
  ));
}

function validateEnumFields(containerVersion, importPath) {
  return RESOURCE_TYPES.flatMap((resourceType) => {
    const kind = resourceType.kind;
    return containerVersion[kind].flatMap((resource, index) => (
      nonCanonicalEnums(kind, resource, '$.containerVersion.' + kind + '[' + index + ']').map((finding) => (
        diagnostic('GTM_IMPORT_NONCANONICAL_TYPE', importPath, finding.path + ' is ' + JSON.stringify(finding.value) + ', expected an UPPER_SNAKE enum')
      ))
    ));
  });
}

function triggerNamePrefixes(type) {
  const titled = String(type).split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
  if (type === 'CUSTOM_EVENT') return ['CE', titled];
  // The enum spells YouTube as two words; the convention name is one.
  if (type === 'YOU_TUBE_VIDEO') return ['YouTube Video', titled];
  return [titled];
}

function warnOnNames(containerVersion, importPath) {
  const warnings = [];
  for (const resourceType of RESOURCE_TYPES) {
    const kind = resourceType.kind;
    const resources = containerVersion[kind] || [];
    resources.forEach((resource, index) => {
      const name = resource.name;
      if (typeof name !== 'string' || !NAME_SHAPE.test(name)) {
        warnings.push('GTM_IMPORT_NAME_WARNING: ' + importPath + ': ' + kind + '[' + index + '] ' + JSON.stringify(name) + ' should be "<Type> - <Subject>"');
        return;
      }
      if (kind !== 'trigger') return;
      const prefixes = triggerNamePrefixes(resource.type);
      const matches = prefixes.some((prefix) => name.startsWith(prefix + ' - '));
      if (!matches) {
        warnings.push('GTM_IMPORT_NAME_WARNING: ' + importPath + ': ' + kind + '[' + index + '] ' + JSON.stringify(name) + ' should start with ' + prefixes.map((prefix) => JSON.stringify(prefix)).join(' or ') + ' for type ' + resource.type);
      }
    });
  }
  return warnings;
}

function verifyExportFile(importPath) {
  const importData = readJson(importPath);
  const envelopeFindings = validateEnvelope(importData, importPath, null);
  if (envelopeFindings.length > 0) return emitFindings(envelopeFindings);
  const resourceFindings = validateResources(importData.containerVersion, importPath);
  if (resourceFindings.length > 0) return emitFindings(resourceFindings);
  const findings = [
    ...internalFieldFindings(importData, importPath),
    ...validateEnumFields(importData.containerVersion, importPath),
    ...validateConditions(importData.containerVersion, importPath),
    ...validateReferences(importData.containerVersion, importPath)
  ];
  const result = emitFindings(findings);
  const warnings = warnOnNames(importData.containerVersion, importPath);
  for (const warning of warnings) console.error(warning);
  if (result === 0) console.log('gtm-container-import: ok (export file ' + importPath + ')');
  return result;
}

function inapplicableOutcome(importPath, passMessage, reason) {
  return fs.existsSync(importPath)
    ? { findings: [diagnostic('GTM_IMPORT_FILE_UNEXPECTED', importPath, reason)] }
    : { passMessage };
}

function resolveApplicability(deliverableDir) {
  const branchPath = path.join(deliverableDir, BRANCH_FILE);
  const importPath = path.join(deliverableDir, IMPORT_FILE);
  if (!fs.existsSync(branchPath)) return { findings: [diagnostic('GTM_IMPORT_BRANCH_MISSING', branchPath, 'apply decision artifact is required')] };
  const branch = readJson(branchPath);
  if (branch.decision === 'offer-import') {
    const configPath = path.join(deliverableDir, CONFIG_FILE);
    if (!fs.existsSync(configPath)) return { findings: [diagnostic('GTM_IMPORT_CONFIG_MISSING', configPath, 'offer-import branch requires analytics-config.yaml')] };
    const config = readConfig(configPath);
    if (!config || !config.container || typeof config.container.type !== 'string') {
      return { findings: [diagnostic('GTM_IMPORT_CONFIG_INVALID', configPath, 'container.type must be a string')] };
    }
    if (config.container.type !== 'gtm') return { findings: [diagnostic('GTM_IMPORT_CONFIG_INVALID', configPath, `unsupported container type ${JSON.stringify(config.container.type)}`)] };
    const branchSlug = typeof branch.offer_slug === 'string' && branch.offer_slug.trim() !== '' ? branch.offer_slug.trim() : null;
    return { offer: { branchSlug } };
  }
  // apply-elected and declined build the same import file: declined hands it
  // to the operator, apply-elected pushes it through the API.
  if (branch.decision !== 'declined' && branch.decision !== 'apply-elected') return { findings: [diagnostic('GTM_IMPORT_BRANCH_INVALID', branchPath, `unsupported decision ${JSON.stringify(branch.decision)}`)] };
  const configPath = path.join(deliverableDir, CONFIG_FILE);
  if (!fs.existsSync(configPath)) return { findings: [diagnostic('GTM_IMPORT_CONFIG_MISSING', configPath, `${branch.decision} branch requires analytics-config.yaml`)] };
  const config = readConfig(configPath);
  if (!config || !config.container || typeof config.container.type !== 'string') {
    return { findings: [diagnostic('GTM_IMPORT_CONFIG_INVALID', configPath, 'container.type must be a string')] };
  }
  if (config.container.type === 'ga4-direct') {
    const findings = ga4DirectClickSelectorFindings(config, configPath);
    if (findings.length > 0) return { findings };
    return inapplicableOutcome(
      importPath,
      'gtm-container-import: ok (ga4-direct — no GTM import applies)',
      'ga4-direct branch must not retain a GTM import'
    );
  }
  if (config.container.type !== 'gtm') return { findings: [diagnostic('GTM_IMPORT_CONFIG_INVALID', configPath, `unsupported container type ${JSON.stringify(config.container.type)}`)] };
  return {};
}

// The declined ga4-direct gate is the last place a click event's config
// selector is still a raw string, so refusal happens here before the pass.
function ga4DirectClickSelectorFindings(config, configPath) {
  const customEvents = config.tracking && Array.isArray(config.tracking.custom_events)
    ? config.tracking.custom_events
    : [];
  const findings = [];
  for (const entry of customEvents) {
    if (!entry || entry.on !== 'click' || typeof entry.selector !== 'string') continue;
    try {
      validateClickSelector(entry.selector);
    } catch (error) {
      if (!(error instanceof ClickSelectorError)) throw error;
      findings.push(diagnostic('GA4_DIRECT_CLICK_SELECTOR_INVALID', configPath, `custom event ${JSON.stringify(entry.name)}: ${error.message}`));
    }
  }
  return findings;
}

function verifyGtmImport(deliverableDir) {
  const applicability = resolveApplicability(deliverableDir);
  if (applicability.findings) return emitFindings(applicability.findings);
  if (applicability.passMessage) {
    console.log(applicability.passMessage);
    return 0;
  }
  const isOffer = Boolean(applicability.offer);
  const branchLabel = isOffer ? 'offer-import' : 'declined';
  const desiredPath = path.join(deliverableDir, DESIRED_STATE_FILE);
  if (!fs.existsSync(desiredPath)) return emitFindings([diagnostic('GTM_IMPORT_DESIRED_STATE_MISSING', desiredPath, branchLabel + ' GTM branch requires desired state')]);
  const desiredState = readJson(desiredPath);
  const desiredFindings = validateDesiredState(desiredState, desiredPath);
  if (desiredFindings.length > 0) return emitFindings(desiredFindings);
  const importPath = path.join(deliverableDir, IMPORT_FILE);
  if (!fs.existsSync(importPath)) return emitFindings([diagnostic('GTM_IMPORT_FILE_MISSING', importPath, branchLabel + ' GTM branch requires the generated import')]);
  const importData = readJson(importPath);
  const envelopeFindings = validateEnvelope(importData, importPath, desiredState);
  if (envelopeFindings.length > 0) return emitFindings(envelopeFindings);
  const resourceFindings = validateResources(importData.containerVersion, importPath);
  if (resourceFindings.length > 0) return emitFindings(resourceFindings);
  if (isOffer) {
    const slug = resolveOfferSlug(applicability.offer.branchSlug, desiredState);
    if (!slug) return emitFindings([diagnostic('GTM_IMPORT_OFFER_SLUG_MISSING', desiredPath, 'offer-import branch requires offer_slug in analytics-apply-branch.json or project_slug in desired state')]);
    const findings = [
      ...internalFieldFindings(importData, importPath),
      ...validateEnumFields(importData.containerVersion, importPath),
      ...validateConditions(importData.containerVersion, importPath),
      ...validateOfferReferences(importData.containerVersion, importPath),
      ...validateOfferRequiredValues(importData.containerVersion, desiredState, importPath),
      ...validateOfferFidelity(importData.containerVersion, desiredState, importPath),
      ...validateOfferNames(importData.containerVersion, slug, importPath),
      ...validateOfferTriggerPaths(importData.containerVersion, slug, importPath),
      ...validateOfferEventParams(importData.containerVersion, slug, importPath),
      ...validateOfferSharedDrift(importData.containerVersion, desiredState, importPath),
      ...validateClickTriggerSelectors(importData.containerVersion, desiredState, importPath)
    ];
    const result = emitFindings(findings);
    const warnings = warnOnNames(importData.containerVersion, importPath);
    for (const warning of warnings) console.error(warning);
    if (result === 0) console.log('gtm-container-import: ok (structural contract version ' + SUPPORTED_EXPORT_FORMAT_VERSION + ')');
    return result;
  }
  const findings = [
    ...internalFieldFindings(importData, importPath),
    ...validateEnumFields(importData.containerVersion, importPath),
    ...validateConditions(importData.containerVersion, importPath),
    ...validateReferences(importData.containerVersion, importPath),
    ...validateRequiredValues(importData.containerVersion, desiredState, importPath),
    ...validateFidelity(importData.containerVersion, desiredState, importPath),
    ...validateClickTriggerSelectors(importData.containerVersion, desiredState, importPath)
  ];
  const result = emitFindings(findings);
  const warnings = warnOnNames(importData.containerVersion, importPath);
  for (const warning of warnings) console.error(warning);
  if (result === 0) console.log(`gtm-container-import: ok (structural contract version ${SUPPORTED_EXPORT_FORMAT_VERSION})`);
  return result;
}

function runFixture(name, expected) {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'gtm-import', name);
  const actual = verifyGtmImport(fixtureRoot);
  if (actual === expected) return 0;
  console.error(`fixture ${name} expected exit ${expected}, got ${actual}`);
  return 1;
}

function runSerializer(desiredStatePath, outputPath) {
  return spawnSync(process.execPath, [
    path.join(__dirname, 'serialize-gtm-import.js'),
    '--desired-state', desiredStatePath,
    '--output', outputPath
  ], { encoding: 'utf8' });
}

function verifySerializerOutput(desiredStatePath, expectedPath, outputPath) {
  const result = runSerializer(desiredStatePath, outputPath);
  return result.status === 0
    && fs.readFileSync(outputPath, 'utf8') === fs.readFileSync(expectedPath, 'utf8');
}

function filesEqual(leftPath, rightPath) {
  return fs.readFileSync(leftPath, 'utf8') === fs.readFileSync(rightPath, 'utf8');
}

function verifyDeterministicSerialization(fixtureRoot, tempRoot) {
  const structuralDesired = path.join(fixtureRoot, 'structural-pass', DESIRED_STATE_FILE);
  const firstOutput = path.join(tempRoot, 'first.json');
  const secondOutput = path.join(tempRoot, 'second.json');
  const reorderedDesired = path.join(tempRoot, 'reordered-desired.json');
  const reorderedOutput = path.join(tempRoot, 'reordered.json');
  const first = runSerializer(structuralDesired, firstOutput);
  const second = runSerializer(structuralDesired, secondOutput);
  if (![first.status, second.status].every((status) => status === 0)) {
    console.error('serializer determinism fixture failed');
    return 1;
  }
  if (!filesEqual(firstOutput, secondOutput)) {
    console.error('serializer determinism fixture failed');
    return 1;
  }
  const checkedIn = path.join(fixtureRoot, 'structural-pass', IMPORT_FILE);
  if (!filesEqual(firstOutput, checkedIn)) {
    console.error('structural-pass import does not match serializer output');
    return 1;
  }
  const reordered = readJson(structuralDesired);
  for (const key of ['tags', 'triggers', 'variables']) reordered[key].reverse();
  fs.writeFileSync(reorderedDesired, `${JSON.stringify(reordered, null, 2)}\n`);
  if (!verifySerializerOutput(reorderedDesired, firstOutput, reorderedOutput)) {
    console.error('serializer output changed after desired-state resource reordering');
    return 1;
  }
  return 0;
}

function verifyClarityDisabledSerialization(fixtureRoot, tempRoot) {
  const disabledRoot = path.join(fixtureRoot, 'clarity-disabled-pass');
  if (!verifySerializerOutput(
    path.join(disabledRoot, DESIRED_STATE_FILE),
    path.join(disabledRoot, IMPORT_FILE),
    path.join(tempRoot, 'clarity-disabled.json')
  )) {
    console.error('clarity-disabled serializer output must omit the Clarity tag and Constant');
    return 1;
  }
  return 0;
}

function verifySerializerFailures(fixtureRoot, tempRoot) {
  const failureCases = [
    'missing-import-input-fail',
    'missing-import-intent-fail',
    'duplicate-resource-name-fail'
  ];
  let failures = 0;
  for (const name of failureCases) {
    const desired = path.join(fixtureRoot, name, DESIRED_STATE_FILE);
    const output = path.join(tempRoot, `${name}.json`);
    fs.writeFileSync(output, '{"stale":true}\n');
    const result = runSerializer(desired, output);
    if (result.status === 0 || fs.existsSync(output)) {
      console.error(`serializer fixture ${name} must fail and remove any prior output`);
      failures += 1;
    }
  }
  return failures > 0 ? 1 : 0;
}

function verifySerializerMutationFailures(fixtureRoot, tempRoot) {
  const structuralDesired = path.join(fixtureRoot, 'structural-pass', DESIRED_STATE_FILE);
  const mutations = [
    ['unresolved-trigger', (desired) => {
      desired.tags[0].firingTriggerId = ['__TRIGGER_REF__missing__'];
    }],
    ['unresolved-variable', (desired) => {
      desired.tags.find((tag) => tag.name === CLARITY_TAG_NAME).parameter[0].value = '{{Missing Variable}}';
    }],
    ['invalid-import-intent', (desired) => {
      desired._metadata.import_requirements = [];
    }],
    ['missing-public-id', (desired) => {
      delete desired._metadata.import_requirements.public_id;
    }]
  ];
  let failures = 0;
  for (const [name, mutate] of mutations) {
    const desired = readJson(structuralDesired);
    mutate(desired);
    const desiredPath = path.join(tempRoot, `${name}-desired.json`);
    const outputPath = path.join(tempRoot, `${name}-output.json`);
    fs.writeFileSync(desiredPath, `${JSON.stringify(desired, null, 2)}\n`);
    fs.writeFileSync(outputPath, '{"stale":true}\n');
    const result = runSerializer(desiredPath, outputPath);
    if (result.status === 0 || fs.existsSync(outputPath)) {
      console.error(`serializer mutation ${name} must fail and remove any prior output`);
      failures += 1;
    }
  }
  return failures > 0 ? 1 : 0;
}

function runGate(deliverableDir) {
  return spawnSync(process.execPath, [
    path.join(__dirname, 'verify-gtm-import.js'),
    '--deliverable-dir', deliverableDir
  ], { encoding: 'utf8' });
}

function verifyGateFidelityMutations(fixtureRoot) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gtm-import-fidelity-'));
  const cases = [
    ['added-resource', 'GTM_IMPORT_FIDELITY_MISMATCH', (data) => {
      data.containerVersion.tag.push({ ...data.containerVersion.tag[0], name: 'Unexpected Tag', tagId: '99' });
    }],
    ['measurement-mismatch', 'GTM_IMPORT_MEASUREMENT_MISMATCH', (data) => {
      data.containerVersion.tag.find((tag) => tag.type === 'dest_ga').parameter
        .find((parameter) => parameter.key === 'destinationId').value = 'G-WRONG';
    }],
    ['event-measurement-mismatch', 'GTM_IMPORT_MEASUREMENT_MISMATCH', (data) => {
      data.containerVersion.tag.find((tag) => tag.type === 'gaawe').parameter
        .find((parameter) => parameter.key === 'measurementIdOverride').value = 'G-WRONG';
    }],
    ['event-legacy-reference', 'GTM_IMPORT_MEASUREMENT_MISMATCH', (data) => {
      data.containerVersion.tag.find((tag) => tag.type === 'gaawe').parameter
        .push({ type: 'TAG_REFERENCE', key: 'measurementId', value: 'GA4 - Config' });
    }],
    ['event-legacy-parameters', 'GTM_IMPORT_MEASUREMENT_MISMATCH', (data) => {
      data.containerVersion.tag.find((tag) => tag.type === 'gaawe').parameter
        .push({ type: 'LIST', key: 'eventParameters', list: [] });
    }],
    ['legacy-config-tag', 'GTM_IMPORT_MEASUREMENT_MISMATCH', (data) => {
      const config = data.containerVersion.tag.find((tag) => tag.type === 'dest_ga');
      config.type = 'gaawc';
      config.parameter.find((parameter) => parameter.key === 'destinationId').key = 'measurementId';
    }],
    ['google-tag-config', 'GTM_IMPORT_MEASUREMENT_MISMATCH', (data) => {
      const config = data.containerVersion.tag.find((tag) => tag.type === 'dest_ga');
      config.type = 'googtag';
      config.parameter.find((parameter) => parameter.key === 'destinationId').key = 'tagId';
    }],
    ['clarity-value-mismatch', 'GTM_IMPORT_CLARITY_VALUE_INVALID', (data) => {
      data.containerVersion.variable.find((variable) => variable.name === CLARITY_VARIABLE_NAME)
        .parameter.find((parameter) => parameter.key === 'value').value = 'wrong';
    }]
  ];
  try {
    let failures = 0;
    for (const [name, expectedCode, mutate] of cases) {
      const target = path.join(tempRoot, name);
      fs.cpSync(path.join(fixtureRoot, 'structural-pass'), target, { recursive: true });
      const importPath = path.join(target, IMPORT_FILE);
      const importData = readJson(importPath);
      mutate(importData);
      fs.writeFileSync(importPath, `${JSON.stringify(importData, null, 2)}\n`);
      const result = runGate(target);
      if (result.status !== 1 || !result.stderr.includes(expectedCode)) {
        console.error(`gate mutation ${name} must fail with ${expectedCode}`);
        failures += 1;
      }
    }
    return failures > 0 ? 1 : 0;
  } finally {
    fs.rmSync(tempRoot, { recursive: true });
  }
}

function verifyUnexpectedInapplicableImports(fixtureRoot) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gtm-import-inapplicable-'));
  const importSource = path.join(fixtureRoot, 'structural-pass', IMPORT_FILE);
  try {
    let failures = 0;
    for (const name of ['declined-ga4-direct-pass']) {
      const source = path.join(fixtureRoot, name);
      const target = path.join(tempRoot, name);
      fs.cpSync(source, target, { recursive: true });
      fs.copyFileSync(importSource, path.join(target, IMPORT_FILE));
      if (verifyGtmImport(target) === 0) {
        console.error(`inapplicable fixture ${name} must reject a retained import`);
        failures += 1;
      }
    }
    return failures > 0 ? 1 : 0;
  } finally {
    fs.rmSync(tempRoot, { recursive: true });
  }
}

function verifySerializerFixtures() {
  const fixtureRoot = path.join(__dirname, 'fixtures', 'gtm-import');
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gtm-import-'));
  try {
    let failures = 0;
    if (verifyDeterministicSerialization(fixtureRoot, tempRoot) !== 0) failures += 1;
    if (verifyClarityDisabledSerialization(fixtureRoot, tempRoot) !== 0) failures += 1;
    if (verifySerializerFailures(fixtureRoot, tempRoot) !== 0) failures += 1;
    if (verifySerializerMutationFailures(fixtureRoot, tempRoot) !== 0) failures += 1;
    if (verifyUnexpectedInapplicableImports(fixtureRoot) !== 0) failures += 1;
    if (verifyGateFidelityMutations(fixtureRoot) !== 0) failures += 1;
    return failures > 0 ? 1 : 0;
  } finally {
    fs.rmSync(tempRoot, { recursive: true });
  }
}

function runOfferSerializer(desiredStatePath, beforeExportPath, slug, outputPath) {
  return spawnSync(process.execPath, [
    path.join(__dirname, 'serialize-gtm-import.js'),
    '--desired-state', desiredStatePath,
    '--output', outputPath,
    '--offer-slug', slug,
    '--before-export', beforeExportPath
  ], { encoding: 'utf8' });
}

function verifyOfferImportSerializerFixtures() {
  const offerRoot = path.join(__dirname, 'fixtures', 'offer-import');
  if (!fs.existsSync(offerRoot)) {
    console.error('offer-import fixtures missing');
    return 1;
  }
  const names = fs.readdirSync(offerRoot).filter((entry) => entry.startsWith('serialize-')).sort();
  if (names.length === 0) {
    console.error('no serialize-* fixtures found');
    return 1;
  }
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gtm-offer-serializer-'));
  try {
    let failures = 0;
    for (const name of names) {
      const dir = path.join(offerRoot, name);
      const slug = fs.readFileSync(path.join(dir, 'offer-slug.txt'), 'utf8').trim();
      const desired = path.join(dir, DESIRED_STATE_FILE);
      const before = path.join(dir, 'gtm-export-before.json');
      const expectedImport = path.join(dir, IMPORT_FILE);
      const expectedErrorPath = path.join(dir, 'expected-error.txt');
      const output = path.join(tempRoot, name + '.json');
      if (fs.existsSync(expectedErrorPath)) {
        const expectedCode = fs.readFileSync(expectedErrorPath, 'utf8').trim();
        fs.writeFileSync(output, 'stale\n');
        const result = runOfferSerializer(desired, before, slug, output);
        if (result.status === 0 || fs.existsSync(output) || !result.stderr.includes(expectedCode)) {
          console.error('offer serializer fixture ' + name + ' must fail with ' + expectedCode);
          failures += 1;
        }
      } else {
        const result = runOfferSerializer(desired, before, slug, output);
        if (result.status !== 0) {
          console.error('offer serializer fixture ' + name + ' must pass, got ' + result.stderr);
          failures += 1;
          continue;
        }
        if (!filesEqual(output, expectedImport)) {
          console.error('offer serializer fixture ' + name + ' output differs from expected import');
          failures += 1;
        }
      }
    }
    return failures > 0 ? 1 : 0;
  } finally {
    fs.rmSync(tempRoot, { recursive: true });
  }
}

function verifyOfferImportGateFixtures() {
  const offerRoot = path.join(__dirname, 'fixtures', 'offer-import');
  if (!fs.existsSync(offerRoot)) {
    console.error('offer-import fixtures missing');
    return 1;
  }
  const names = fs.readdirSync(offerRoot).filter((entry) => entry.startsWith('gate-')).sort();
  if (names.length === 0) {
    console.error('no gate-* fixtures found');
    return 1;
  }
  let failures = 0;
  for (const name of names) {
    const dir = path.join(offerRoot, name);
    const expectedErrorPath = path.join(dir, 'expected-error.txt');
    const result = runGate(dir);
    if (fs.existsSync(expectedErrorPath)) {
      const expectedCode = fs.readFileSync(expectedErrorPath, 'utf8').trim();
      if (result.status === 0 || !result.stderr.includes(expectedCode)) {
        console.error('offer gate fixture ' + name + ' must fail with ' + expectedCode);
        if (result.stderr) console.error(String(result.stderr).trim());
        failures += 1;
      }
    } else if (result.status !== 0) {
      console.error('offer gate fixture ' + name + ' must pass, got ' + result.stderr);
      failures += 1;
    }
  }
  return failures > 0 ? 1 : 0;
}

function assertRulesSourceParity() {
  const serializer = fs.readFileSync(path.join(__dirname, 'serialize-gtm-import.js'), 'utf8');
  if (!serializer.includes("require('./gtm-import-rules.js')")) {
    console.error('GTM_IMPORT_RULES_SOURCE_DRIFT: serializer must import scripts/gtm-import-rules.js');
    return 1;
  }
  const verifier = fs.readFileSync(path.join(__dirname, 'verify-gtm-import.js'), 'utf8');
  for (const token of ['OFFER_NAME_SUFFIX', 'offerPathRegex', 'SHARED_RESOURCE_NAMES', 'isOfferResource']) {
    if (!verifier.includes(token)) {
      console.error('GTM_IMPORT_RULES_SOURCE_DRIFT: verifier must use ' + token + ' from scripts/gtm-import-rules.js');
      return 1;
    }
  }
  return 0;
}

// The gate's diagnostic must name the event and its selector, not just the
// refusal reason, so the stderr content is asserted here (runFixture checks
// only the exit code).
function verifyGa4DirectClickSelectorGate() {
  const dir = path.join(__dirname, 'fixtures', 'gtm-import', 'declined-ga4-direct-click-selector-fail');
  const result = runGate(dir);
  if (result.status === 1
    && result.stderr.includes('GA4_DIRECT_CLICK_SELECTOR_INVALID')
    && result.stderr.includes('broken_click')
    && result.stderr.includes('a[')) return 0;
  console.error('declined-ga4-direct-click-selector-fail must exit 1 naming the event and selector');
  if (result.stderr) console.error(String(result.stderr).trim());
  return 1;
}

function verifyPrepareSelfTest() {
  const result = spawnSync(process.execPath, [
    path.join(__dirname, 'prepare-offer-import.js'),
    '--self-test'
  ], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error('prepare-offer-import self-test failed');
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    return 1;
  }
  return 0;
}

function selfTest() {
  const cases = [
    ['structural-pass', 0],
    ['bare-array-consent-fail', 1],
    ['empty-clarity-constant-fail', 1],
    ['missing-import-input-fail', 1],
    ['missing-import-intent-fail', 1],
    ['missing-import-file-fail', 1],
    ['missing-consent-key-fail', 1],
    ['internal-field-fail', 1],
    ['duplicate-import-id-fail', 1],
    ['unresolved-trigger-fail', 1],
    ['unresolved-variable-fail', 1],
    ['unsupported-version-fail', 1],
    ['dropped-resource-fail', 1],
    ['duplicate-resource-name-fail', 1],
    ['noncanonical-type-fail', 1],
    ['literal-filter-arg-fail', 1],
    ['missing-container-fail', 1],
    ['clarity-disabled-pass', 0],
    ['declined-ga4-direct-pass', 0],
    ['declined-ga4-direct-click-selector-fail', 1],
    ['apply-elected-gtm-pass', 0]
  ];
  let failures = 0;
  for (const [name, expected] of cases) {
    if (runFixture(name, expected) !== 0) failures += 1;
  }
  const realExportPath = path.join(__dirname, 'fixtures', 'gtm-import', 'real-export', IMPORT_FILE);
  if (verifyExportFile(realExportPath) !== 0) {
    console.error('real-export fixture must validate against schema gates');
    failures += 1;
  }
  if (verifySerializerFixtures() !== 0) failures += 1;
  if (verifyOfferImportSerializerFixtures() !== 0) failures += 1;
  if (verifyOfferImportGateFixtures() !== 0) failures += 1;
  if (verifyGa4DirectClickSelectorGate() !== 0) failures += 1;
  if (verifyPrepareSelfTest() !== 0) failures += 1;
  if (assertRulesSourceParity() !== 0) failures += 1;
  if (failures > 0) return 1;
  console.log('[PASS] GTM import structural and fidelity fixtures verified');
  return 0;
}

function run(args) {
  const parsed = parseArgs(args);
  return parsed.selfTest
    ? selfTest()
    : verifyGtmImport(path.resolve(parsed.deliverableDir || '.'));
}

try {
  process.exit(run(process.argv.slice(2)));
} catch (error) {
  if (!(error instanceof GtmImportInputError)) throw error;
  console.error(error.message);
  process.exit(1);
}
