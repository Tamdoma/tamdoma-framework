#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const {
  SUPPORTED_EXPORT_FORMAT_VERSION,
  REQUIRED_CLARITY_CONSENT_STATUS,
  CLARITY_TAG_NAME,
  CLARITY_VARIABLE_NAME,
  INTERNAL_KEYS,
  IMPORT_CONSENT_TYPE_PARAMETER,
  INTRINSIC_VARIABLE_NAMES,
  BUILTIN_VARIABLE_TYPES,
  CONTAINER_PUBLIC_ID,
  isNonEmptyRequiredValue,
  importRequirementsOf,
  referencedVariableNames,
  normalizeResourceEnums,
  builtinVariableEntries,
  SHARED_RESOURCE_NAMES,
  GA4_CONFIG_TAG_NAME,
  MEASUREMENT_PARAMETER_KEYS,
  configTagId,
  OFFER_NAME_SUFFIX,
  offerPathRegex,
  isOfferResource
} = require('./gtm-import-rules.js');
const { expandClickSelector, ClickSelectorError } = require('./click-selector.js');

const RESOURCE_ID_KEYS = {
  tag: 'tagId',
  trigger: 'triggerId',
  variable: 'variableId'
};

class GtmImportSerializationError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function parseArgs(args) {
  const parsed = { desiredStatePath: null, outputPath: null, offerSlug: null, beforeExportPath: null };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--desired-state') {
      parsed.desiredStatePath = args[index + 1] || '';
      index += 1;
    } else if (args[index] === '--output') {
      parsed.outputPath = args[index + 1] || '';
      index += 1;
    } else if (args[index] === '--offer-slug') {
      parsed.offerSlug = args[index + 1] || '';
      index += 1;
    } else if (args[index] === '--before-export') {
      parsed.beforeExportPath = args[index + 1] || '';
      index += 1;
    }
  }
  return parsed;
}

function stripInternalFields(value) {
  if (Array.isArray(value)) return value.map(stripInternalFields);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !key.startsWith('$') && !INTERNAL_KEYS.has(key))
    .map(([key, child]) => [key, stripInternalFields(child)]));
}

function rejectDuplicateNames(kind, resources) {
  const seen = new Set();
  for (const resource of resources) {
    if (seen.has(resource.name)) {
      throw new GtmImportSerializationError(
        'DUPLICATE_RESOURCE_NAME',
        `${kind} name ${JSON.stringify(resource.name)} is duplicated`
      );
    }
    seen.add(resource.name);
  }
}

function compareResourceNames(left, right) {
  if (left.name < right.name) return -1;
  if (left.name > right.name) return 1;
  return 0;
}

function sortedResources(kind, resources, idStart) {
  rejectDuplicateNames(kind, resources);
  const idKey = RESOURCE_ID_KEYS[kind];
  return [...resources]
    .sort(compareResourceNames)
    .map((resource, index) => {
      const stripped = stripInternalFields(resource);
      let normalized;
      try {
        normalized = normalizeResourceEnums(kind, stripped);
      } catch (error) {
        if (error instanceof GtmImportSerializationError) throw error;
        throw new GtmImportSerializationError('UNSUPPORTED_ENUM_VALUE', error.message);
      }
      const start = idStart === undefined || idStart === null ? 1 : idStart;
      return Object.assign({}, normalized, { [idKey]: String(start + index) });
    });
}

function requiredImportValues(desiredState, desiredStatePath) {
  const requirements = importRequirementsOf(desiredState);
  if (!requirements) {
    throw new GtmImportSerializationError(
      'MISSING_IMPORT_INPUT',
      `${desiredStatePath}: _metadata.import_requirements must be an object`
    );
  }
  const missing = [];
  if (!isNonEmptyRequiredValue(desiredState.measurement_id)) missing.push('measurement_id');
  if (requirements.clarity_enabled && !isNonEmptyRequiredValue(requirements.clarity_project_id)) {
    missing.push('clarity_project_id');
  }
  if (!isNonEmptyRequiredValue(requirements.public_id) || !CONTAINER_PUBLIC_ID.test(requirements.public_id)) {
    missing.push('public_id');
  }
  if (missing.length > 0) {
    throw new GtmImportSerializationError(
      'MISSING_IMPORT_INPUT',
      `${desiredStatePath}: declined GTM import requires non-empty fields: ${missing.join(', ')}`
    );
  }
  return requirements;
}

function triggerIdsByReference(desiredTriggers, importTriggers) {
  const importedByName = new Map(importTriggers.map((trigger) => [trigger.name, trigger]));
  return new Map(desiredTriggers.map((trigger) => {
    const imported = importedByName.get(trigger.name);
    return [trigger._trigger_ref, imported.triggerId];
  }));
}

function resolveTriggerReference(reference, triggerIds, tagName) {
  const match = /^__TRIGGER_REF__(.+)__$/.exec(reference);
  if (!match) return reference;
  const triggerId = triggerIds.get(match[1]);
  if (!triggerId) {
    throw new GtmImportSerializationError(
      'UNRESOLVED_TRIGGER_REFERENCE',
      `tag ${JSON.stringify(tagName)} references unknown trigger ${JSON.stringify(match[1])}`
    );
  }
  return triggerId;
}

function clickElementSelectorArg(condition) {
  if (!condition || (condition.type !== 'cssSelector' && condition.type !== 'CSS_SELECTOR')) return null;
  const params = Array.isArray(condition.parameter) ? condition.parameter : [];
  const arg0 = params.find((entry) => entry && entry.key === 'arg0');
  const arg1 = params.find((entry) => entry && entry.key === 'arg1');
  if (!arg0 || arg0.value !== '{{Click Element}}' || !arg1) return null;
  return { params, arg1 };
}

function expandClickCondition(condition, triggerName) {
  const found = clickElementSelectorArg(condition);
  if (!found) return condition;
  const { params, arg1 } = found;
  if (typeof arg1.value !== 'string') {
    throw new GtmImportSerializationError(
      'CLICK_SELECTOR_INVALID',
      'trigger ' + JSON.stringify(triggerName) + ' cssSelector arg1 must be a string, got ' + JSON.stringify(arg1.value)
    );
  }
  let expanded;
  try {
    expanded = expandClickSelector(arg1.value);
  } catch (error) {
    if (!(error instanceof ClickSelectorError)) throw error;
    throw new GtmImportSerializationError(
      'CLICK_SELECTOR_INVALID',
      'trigger ' + JSON.stringify(triggerName) + ' ' + error.message
    );
  }
  return Object.assign({}, condition, {
    parameter: params.map((entry) => (entry === arg1 ? Object.assign({}, entry, { value: expanded }) : entry))
  });
}

// Every Click - All Elements trigger matches its target or a descendant, so
// each cssSelector branch on {{Click Element}} gains a `<branch> *` partner in
// the import file; Just Links triggers fire with waitForTags/checkValidation
// false (goal-to-gtm navigation rule). Desired state keeps the intent values.
function transformTriggerForImport(trigger) {
  if (!trigger || typeof trigger !== 'object') return trigger;
  if (trigger.type === 'linkClick' || trigger.type === 'LINK_CLICK') {
    return Object.assign({}, trigger, {
      waitForTags: { type: 'boolean', value: 'false' },
      checkValidation: { type: 'boolean', value: 'false' }
    });
  }
  if (trigger.type !== 'click' && trigger.type !== 'CLICK') return trigger;
  const mapped = {};
  let changed = false;
  for (const list of OFFER_CONDITION_LISTS) {
    const conditions = Array.isArray(trigger[list]) ? trigger[list] : null;
    if (!conditions) continue;
    mapped[list] = conditions.map((condition) => {
      const next = expandClickCondition(condition, trigger.name);
      if (next !== condition) changed = true;
      return next;
    });
  }
  return changed ? Object.assign({}, trigger, mapped) : trigger;
}

function transformTag(tag, triggerIds, measurementId) {
  const transformed = stripInternalFields(tag);
  const firingTriggerId = transformed.firingTriggerId.map((reference) => (
    resolveTriggerReference(reference, triggerIds, tag.name)
  ));
  const measurementKey = MEASUREMENT_PARAMETER_KEYS[tag.type];
  const parameter = measurementKey === undefined
    ? transformed.parameter
    : transformed.parameter.map((entry) => (
      entry.key === measurementKey ? { ...entry, value: measurementId } : entry
    ));
  const consentSettings = tag.name === CLARITY_TAG_NAME
    ? {
      consentStatus: REQUIRED_CLARITY_CONSENT_STATUS,
      consentType: IMPORT_CONSENT_TYPE_PARAMETER
    }
    : transformed.consentSettings;
  return { ...transformed, parameter, firingTriggerId, consentSettings };
}

function clarityVariable(projectId) {
  return {
    name: CLARITY_VARIABLE_NAME,
    type: 'c',
    parameter: [{ type: 'template', key: 'value', value: projectId }]
  };
}

function assertVariableReferences(resources, variables, builtinNames) {
  const variableNames = new Set([...variables.map((variable) => variable.name), ...INTRINSIC_VARIABLE_NAMES, ...(builtinNames || [])]);
  for (const resource of resources) {
    for (const variableName of referencedVariableNames(resource)) {
      if (!variableNames.has(variableName)) {
        throw new GtmImportSerializationError(
          'UNRESOLVED_VARIABLE_REFERENCE',
          `resource ${JSON.stringify(resource.name)} references missing variable ${JSON.stringify(variableName)}`
        );
      }
    }
  }
}

const PLACEHOLDER_CONTAINER_ID = '0';
const CONTAINER_VERSION_PATH = 'accounts/0/containers/0/versions/0';

function containerDescriptor(publicId) {
  return {
    accountId: PLACEHOLDER_CONTAINER_ID,
    containerId: PLACEHOLDER_CONTAINER_ID,
    name: publicId,
    publicId: publicId,
    usageContext: ['WEB'],
    fingerprint: PLACEHOLDER_CONTAINER_ID
  };
}

function builtinNamesFromReferences(resources, variables) {
  const userNames = new Set(variables.map((variable) => variable.name));
  const candidates = new Set();
  for (const resource of resources) {
    for (const name of referencedVariableNames(resource)) {
      if (userNames.has(name)) continue;
      if (INTRINSIC_VARIABLE_NAMES.has(name)) continue;
      if (!Object.prototype.hasOwnProperty.call(BUILTIN_VARIABLE_TYPES, name)) {
        throw new GtmImportSerializationError(
          'UNRESOLVED_VARIABLE_REFERENCE',
          'resource ' + JSON.stringify(resource.name) + ' references missing variable ' + JSON.stringify(name)
        );
      }
      candidates.add(name);
    }
  }
  return [...candidates].sort();
}

const VOLATILE_COMPARE_KEYS = new Set([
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

const OFFER_CONDITION_LISTS = ['filter', 'customEventFilter', 'autoEventFilter'];

function isSharedOfferName(name) {
  return SHARED_RESOURCE_NAMES.includes(name);
}

function isClarityOfferName(name) {
  return name === CLARITY_TAG_NAME || name === CLARITY_VARIABLE_NAME;
}

function isExemptFromOfferName(name) {
  return isSharedOfferName(name) || isClarityOfferName(name);
}

function validateOfferNames(tags, triggers, variables, slug) {
  const suffix = OFFER_NAME_SUFFIX(slug);
  const kinds = [
    ['tag', tags],
    ['trigger', triggers],
    ['variable', variables]
  ];
  for (const entry of kinds) {
    const kind = entry[0];
    const resources = entry[1];
    for (const resource of resources) {
      if (isExemptFromOfferName(resource.name)) continue;
      if (typeof resource.name !== 'string' || !resource.name.endsWith(suffix)) {
        throw new GtmImportSerializationError(
          'OFFER_NAME_MISSING',
          kind + ' ' + JSON.stringify(resource.name) + ' must end with ' + JSON.stringify(suffix)
        );
      }
    }
  }
}

function hasOfferPathCondition(trigger, slug) {
  const expected = offerPathRegex(slug).source.replace(/\\\//g, '/');
  for (const list of OFFER_CONDITION_LISTS) {
    const conditions = Array.isArray(trigger[list]) ? trigger[list] : [];
    for (const condition of conditions) {
      if (!condition || (condition.type !== 'matchRegex' && condition.type !== 'MATCH_REGEX')) continue;
      const params = Array.isArray(condition.parameter) ? condition.parameter : [];
      const arg0 = params.find((entry) => entry && entry.key === 'arg0');
      const arg1 = params.find((entry) => entry && entry.key === 'arg1');
      if (arg0 && arg0.value === '{{Page Path}}' && arg1 && arg1.value === expected) return true;
    }
  }
  return false;
}

function validateOfferTriggerPaths(triggers, slug) {
  for (const trigger of triggers) {
    if (!isOfferResource(trigger, slug)) continue;
    if (!hasOfferPathCondition(trigger, slug)) {
      const expected = offerPathRegex(slug).source.replace(/\\\//g, '/');
      throw new GtmImportSerializationError(
        'OFFER_PATH_MISSING',
        'trigger ' + JSON.stringify(trigger.name) + ' must carry a {{Page Path}} matches-regex condition ' + JSON.stringify(expected)
      );
    }
  }
}

function stripVolatileKeys(value) {
  if (Array.isArray(value)) return value.map(stripVolatileKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter((entry) => !VOLATILE_COMPARE_KEYS.has(entry[0]))
    .map((entry) => [entry[0], stripVolatileKeys(entry[1])]));
}

function stableSortKeys(value) {
  if (Array.isArray(value)) return value.map(stableSortKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableSortKeys(value[key])]));
}

function resolveDesiredTagTriggers(tag, desiredRefToName) {
  if (!Array.isArray(tag.firingTriggerId)) return tag;
  return Object.assign({}, tag, {
    firingTriggerId: tag.firingTriggerId.map((ref) => {
      const match = /^__TRIGGER_REF__(.+)__$/.exec(ref);
      if (!match) return ref;
      return desiredRefToName.get(match[1]) || ref;
    })
  });
}

function resolveBeforeTagTriggers(tag, beforeIdToName) {
  if (!Array.isArray(tag.firingTriggerId)) return tag;
  return Object.assign({}, tag, {
    firingTriggerId: tag.firingTriggerId.map((id) => beforeIdToName.get(id) || id)
  });
}

function normalizedDesiredForCompare(kind, resource, desiredRefToName) {
  const stripped = stripVolatileKeys(stripInternalFields(resource));
  let normalized;
  try {
    normalized = normalizeResourceEnums(kind, stripped);
  } catch (error) {
    if (error instanceof GtmImportSerializationError) throw error;
    throw new GtmImportSerializationError('UNSUPPORTED_ENUM_VALUE', error.message);
  }
  const resolved = kind === 'tag' ? resolveDesiredTagTriggers(normalized, desiredRefToName) : normalized;
  return JSON.stringify(stableSortKeys(resolved));
}

function normalizedBeforeForCompare(kind, resource, beforeIdToName) {
  const stripped = stripVolatileKeys(stripInternalFields(resource));
  const resolved = kind === 'tag' ? resolveBeforeTagTriggers(stripped, beforeIdToName) : stripped;
  return JSON.stringify(stableSortKeys(resolved));
}

function maxBeforeId(resources, idKey) {
  let max = 0;
  for (const resource of resources) {
    const parsed = parseInt(resource[idKey], 10);
    if (!Number.isNaN(parsed) && parsed > max) max = parsed;
  }
  return max;
}

function beforeOfferMaps(beforeExport) {
  const containerVersion = (beforeExport && beforeExport.containerVersion) || {};
  const tags = Array.isArray(containerVersion.tag) ? containerVersion.tag : [];
  const triggers = Array.isArray(containerVersion.trigger) ? containerVersion.trigger : [];
  const variables = Array.isArray(containerVersion.variable) ? containerVersion.variable : [];
  const builtIn = Array.isArray(containerVersion.builtInVariable) ? containerVersion.builtInVariable : [];
  return {
    tags: tags,
    triggers: triggers,
    variables: variables,
    builtIn: builtIn,
    tagsByName: new Map(tags.map((r) => [r.name, r])),
    triggersByName: new Map(triggers.map((r) => [r.name, r])),
    variablesByName: new Map(variables.map((r) => [r.name, r])),
    triggerIdToName: new Map(triggers.map((r) => [r.triggerId, r.name])),
    builtInNames: new Set(builtIn.map((r) => r.name))
  };
}

function partitionOfferResources(kind, desiredResources, beforeByName, desiredRefToName, beforeIdToName, measurementId, beforeVariables) {
  const emit = [];
  const retained = [];
  for (const resource of desiredResources) {
    if (!isExemptFromOfferName(resource.name)) {
      emit.push(resource);
      continue;
    }
    const before = beforeByName.get(resource.name);
    if (!before) {
      emit.push(resource);
      continue;
    }
    // The container's own GA4 config tag (a GA4 destination tag, a Google tag
    // or a legacy GA4 Configuration tag) is kept untouched when it carries this
    // measurement ID: offer event tags hold the ID themselves and never
    // reference it.
    if (kind === 'tag' && resource.name === GA4_CONFIG_TAG_NAME) {
      if (configTagId(before, beforeVariables) !== measurementId) {
        throw new GtmImportSerializationError(
          'SHARED_BASE_DRIFT',
          'tag ' + JSON.stringify(resource.name) + ' in the before-export carries ' + JSON.stringify(configTagId(before, beforeVariables)) + ', not ' + JSON.stringify(measurementId)
        );
      }
      retained.push(before);
      continue;
    }
    const desiredJson = normalizedDesiredForCompare(kind, resource, desiredRefToName);
    const beforeJson = normalizedBeforeForCompare(kind, before, beforeIdToName);
    if (desiredJson === beforeJson) {
      retained.push(before);
    } else {
      throw new GtmImportSerializationError(
        'SHARED_BASE_DRIFT',
        kind + ' ' + JSON.stringify(resource.name) + ' differs from the before-export'
      );
    }
  }
  return { emit: emit, retained: retained };
}

function triggerIdsForOffer(desiredTriggers, importTriggers, beforeTriggersByName) {
  const emittedByName = new Map(importTriggers.map((t) => [t.name, t.triggerId]));
  return new Map(desiredTriggers.map((trigger) => {
    if (emittedByName.has(trigger.name)) return [trigger._trigger_ref, emittedByName.get(trigger.name)];
    const before = beforeTriggersByName.get(trigger.name);
    return [trigger._trigger_ref, before ? before.triggerId : undefined];
  }));
}

function buildOfferImport(desiredState, desiredStatePath, offer) {
  const slug = offer.slug;
  const beforeExport = offer.beforeExport;
  const requirements = requiredImportValues(desiredState, desiredStatePath);
  const desiredTags = requirements.clarity_enabled
    ? desiredState.tags
    : desiredState.tags.filter((tag) => tag.name !== CLARITY_TAG_NAME);
  const desiredVariablesBase = requirements.clarity_enabled
    ? desiredState.variables.concat([clarityVariable(requirements.clarity_project_id)])
    : desiredState.variables.filter((variable) => variable.name !== CLARITY_VARIABLE_NAME);
  // desired triggers are transformed once so the shared-base compare sees the
  // serialized form: a shared trigger already imported keeps matching
  const desiredTriggers = desiredState.triggers.map(transformTriggerForImport);
  validateOfferNames(desiredTags, desiredTriggers, desiredVariablesBase, slug);
  validateOfferTriggerPaths(desiredTriggers, slug);
  const before = beforeOfferMaps(beforeExport);
  const desiredRefToName = new Map(desiredTriggers.map((t) => [t._trigger_ref, t.name]));
  const triggerPart = partitionOfferResources('trigger', desiredTriggers, before.triggersByName, desiredRefToName, before.triggerIdToName, desiredState.measurement_id, before.variables);
  const tagPart = partitionOfferResources('tag', desiredTags, before.tagsByName, desiredRefToName, before.triggerIdToName, desiredState.measurement_id, before.variables);
  const variablePart = partitionOfferResources('variable', desiredVariablesBase, before.variablesByName, desiredRefToName, before.triggerIdToName, desiredState.measurement_id, before.variables);
  const triggerStart = maxBeforeId(before.triggers, 'triggerId') + 1;
  const tagStart = maxBeforeId(before.tags, 'tagId') + 1;
  const variableStart = maxBeforeId(before.variables, 'variableId') + 1;
  const importTriggers = sortedResources('trigger', triggerPart.emit, triggerStart);
  const triggerIds = triggerIdsForOffer(desiredTriggers, importTriggers, before.triggersByName);
  const transformedTags = tagPart.emit.map((tag) => transformTag(tag, triggerIds, desiredState.measurement_id));
  const importTags = sortedResources('tag', transformedTags, tagStart);
  const importVariables = sortedResources('variable', variablePart.emit, variableStart);
  const emittedResources = importTriggers.concat(importTags, importVariables);
  const combinedVariables = importVariables.concat(variablePart.retained);
  const builtinNames = builtinNamesFromReferences(emittedResources, combinedVariables);
  assertVariableReferences(emittedResources, combinedVariables, builtinNames);
  const newBuiltinNames = builtinNames.filter((name) => !before.builtInNames.has(name));
  const builtInVariable = builtinVariableEntries(newBuiltinNames);
  const containerVersion = {
    path: CONTAINER_VERSION_PATH,
    accountId: PLACEHOLDER_CONTAINER_ID,
    containerId: PLACEHOLDER_CONTAINER_ID,
    containerVersionId: PLACEHOLDER_CONTAINER_ID,
    container: containerDescriptor(requirements.public_id),
    tag: importTags,
    trigger: importTriggers,
    variable: importVariables
  };
  if (builtInVariable.length > 0) containerVersion.builtInVariable = builtInVariable;
  return {
    exportFormatVersion: SUPPORTED_EXPORT_FORMAT_VERSION,
    exportTime: desiredState.generated,
    containerVersion: containerVersion
  };
}

function buildGtmImport(desiredState, desiredStatePath, offer) {
  if (offer) return buildOfferImport(desiredState, desiredStatePath, offer);
  const requirements = requiredImportValues(desiredState, desiredStatePath);
  const desiredTags = requirements.clarity_enabled
    ? desiredState.tags
    : desiredState.tags.filter((tag) => tag.name !== CLARITY_TAG_NAME);
  const desiredTriggers = desiredState.triggers.map(transformTriggerForImport);
  const importTriggers = sortedResources('trigger', desiredTriggers);
  const triggerIds = triggerIdsByReference(desiredTriggers, importTriggers);
  const transformedTags = desiredTags.map((tag) => (
    transformTag(tag, triggerIds, desiredState.measurement_id)
  ));
  const importTags = sortedResources('tag', transformedTags);
  const desiredVariables = requirements.clarity_enabled
    ? [...desiredState.variables, clarityVariable(requirements.clarity_project_id)]
    : desiredState.variables.filter((variable) => variable.name !== CLARITY_VARIABLE_NAME);
  const importVariables = sortedResources('variable', desiredVariables);
  const emittedResources = [...importTriggers, ...importTags, ...importVariables];
  const builtinNames = builtinNamesFromReferences(emittedResources, importVariables);
  assertVariableReferences(emittedResources, importVariables, builtinNames);
  const builtInVariable = builtinVariableEntries(builtinNames);
  const containerVersion = {
    path: CONTAINER_VERSION_PATH,
    accountId: PLACEHOLDER_CONTAINER_ID,
    containerId: PLACEHOLDER_CONTAINER_ID,
    containerVersionId: PLACEHOLDER_CONTAINER_ID,
    container: containerDescriptor(requirements.public_id),
    tag: importTags,
    trigger: importTriggers,
    variable: importVariables
  };
  if (builtInVariable.length > 0) containerVersion.builtInVariable = builtInVariable;
  return {
    exportFormatVersion: SUPPORTED_EXPORT_FORMAT_VERSION,
    exportTime: desiredState.generated,
    containerVersion: containerVersion
  };
}

function runCli(args) {
  const parsed = parseArgs(args);
  if (!parsed.desiredStatePath || !parsed.outputPath) {
    throw new GtmImportSerializationError(
      'INVALID_ARGUMENTS',
      'usage: serialize-gtm-import.js --desired-state <path> --output <path>'
    );
  }
  const hasOfferSlugFlag = args.includes('--offer-slug');
  const hasBeforeExportFlag = args.includes('--before-export');
  if (hasOfferSlugFlag !== hasBeforeExportFlag) {
    throw new GtmImportSerializationError(
      'INVALID_ARGUMENTS',
      'usage: serialize-gtm-import.js --desired-state <path> --output <path> [--offer-slug <slug> --before-export <path>] (both offer flags required together)'
    );
  }
  if ((hasOfferSlugFlag && !parsed.offerSlug) || (hasBeforeExportFlag && !parsed.beforeExportPath)) {
    throw new GtmImportSerializationError(
      'INVALID_ARGUMENTS',
      'usage: serialize-gtm-import.js --desired-state <path> --output <path> [--offer-slug <slug> --before-export <path>]'
    );
  }
  const desiredStatePath = path.resolve(parsed.desiredStatePath);
  const outputPath = path.resolve(parsed.outputPath);
  fs.rmSync(outputPath, { force: true });
  const source = fs.readFileSync(desiredStatePath, 'utf8');
  let desiredState;
  try {
    desiredState = JSON.parse(source);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new GtmImportSerializationError(
      'DESIRED_STATE_PARSE_ERROR',
      `${desiredStatePath}: ${error.message}`
    );
  }
  let offer;
  if (hasOfferSlugFlag && hasBeforeExportFlag) {
    const beforeExportPath = path.resolve(parsed.beforeExportPath);
    const beforeSource = fs.readFileSync(beforeExportPath, 'utf8');
    let beforeExport;
    try {
      beforeExport = JSON.parse(beforeSource);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new GtmImportSerializationError(
        'BEFORE_EXPORT_PARSE_ERROR',
        beforeExportPath + ': ' + error.message
      );
    }
    offer = { slug: parsed.offerSlug, beforeExport: beforeExport };
  }
  const serialized = `${JSON.stringify(buildGtmImport(desiredState, desiredStatePath, offer), null, 2)}\n`;
  fs.writeFileSync(outputPath, serialized, 'utf8');
  console.log(`gtm-container-import: written ${outputPath}`);
}

if (require.main === module) {
  try {
    runCli(process.argv.slice(2));
  } catch (error) {
    if (!(error instanceof GtmImportSerializationError)) throw error;
    console.error(`${error.code}: ${error.message}`);
    process.exit(1);
  }
}
