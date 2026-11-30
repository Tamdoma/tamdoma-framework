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
  MEASUREMENT_PARAMETER_KEYS
} = require('./gtm-import-rules.js');
const { expandClickSelector, ClickSelectorError } = require('./click-selector.js');

const RESOURCE_ID_KEYS = {
  tag: 'tagId',
  trigger: 'triggerId',
  variable: 'variableId'
};

const CONDITION_LISTS = ['filter', 'customEventFilter', 'autoEventFilter'];

class GtmImportSerializationError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function parseArgs(args) {
  const parsed = { desiredStatePath: null, outputPath: null };
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--desired-state') {
      parsed.desiredStatePath = args[index + 1] || '';
      index += 1;
    } else if (args[index] === '--output') {
      parsed.outputPath = args[index + 1] || '';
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

function sortedResources(kind, resources) {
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
      return Object.assign({}, normalized, { [idKey]: String(index + 1) });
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
  for (const list of CONDITION_LISTS) {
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

function buildGtmImport(desiredState, desiredStatePath) {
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
  const serialized = `${JSON.stringify(buildGtmImport(desiredState, desiredStatePath), null, 2)}\n`;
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
