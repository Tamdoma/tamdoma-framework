#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const {
  SUPPORTED_EXPORT_FORMAT_VERSION,
  IMPORT_CONSENT_TYPE_PARAMETER,
  isNonEmptyRequiredValue
} = require('./gtm-import-rules.js');

const CLARITY_TAG_NAME = 'Clarity - Session Recording';
const CLARITY_VARIABLE_NAME = 'Clarity Project ID';
const INTERNAL_KEYS = new Set(['_metadata', '_notes', '_trigger_ref']);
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
    .map((resource, index) => ({
      ...stripInternalFields(resource),
      [idKey]: String(index + 1)
    }));
}

function requiredImportValues(desiredState) {
  const requirements = desiredState._metadata.import_requirements;
  const missing = [];
  if (!isNonEmptyRequiredValue(desiredState.measurement_id)) missing.push('measurement_id');
  if (requirements.clarity_enabled && !isNonEmptyRequiredValue(requirements.clarity_project_id)) {
    missing.push('clarity_project_id');
  }
  if (missing.length > 0) {
    throw new GtmImportSerializationError(
      'MISSING_IMPORT_INPUT',
      `declined GTM import requires non-empty fields: ${missing.join(', ')}`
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

function transformTag(tag, triggerIds, measurementId) {
  const transformed = stripInternalFields(tag);
  const firingTriggerId = transformed.firingTriggerId.map((reference) => (
    resolveTriggerReference(reference, triggerIds, tag.name)
  ));
  const parameter = tag.name === 'GA4 Configuration'
    ? transformed.parameter.map((entry) => (
      entry.key === 'measurementId' ? { ...entry, value: measurementId } : entry
    ))
    : transformed.parameter;
  const consentSettings = tag.name === CLARITY_TAG_NAME
    ? {
      consentStatus: 'required',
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

function referencedVariableNames(value) {
  if (Array.isArray(value)) return value.flatMap(referencedVariableNames);
  if (value !== null && typeof value === 'object') {
    return Object.values(value).flatMap(referencedVariableNames);
  }
  if (typeof value !== 'string') return [];
  return Array.from(value.matchAll(/\{\{([^{}]+)\}\}/g), (match) => match[1]);
}

function assertVariableReferences(resources, variables) {
  const variableNames = new Set(variables.map((variable) => variable.name));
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

function buildGtmImport(desiredState) {
  const requirements = requiredImportValues(desiredState);
  const desiredTags = requirements.clarity_enabled
    ? desiredState.tags
    : desiredState.tags.filter((tag) => tag.name !== CLARITY_TAG_NAME);
  const importTriggers = sortedResources('trigger', desiredState.triggers);
  const triggerIds = triggerIdsByReference(desiredState.triggers, importTriggers);
  const transformedTags = desiredTags.map((tag) => (
    transformTag(tag, triggerIds, desiredState.measurement_id)
  ));
  const importTags = sortedResources('tag', transformedTags);
  const desiredVariables = requirements.clarity_enabled
    ? [...desiredState.variables, clarityVariable(requirements.clarity_project_id)]
    : desiredState.variables.filter((variable) => variable.name !== CLARITY_VARIABLE_NAME);
  const importVariables = sortedResources('variable', desiredVariables);
  assertVariableReferences([...importTriggers, ...importTags, ...importVariables], importVariables);
  return {
    exportFormatVersion: SUPPORTED_EXPORT_FORMAT_VERSION,
    containerVersion: {
      tag: importTags,
      trigger: importTriggers,
      variable: importVariables
    }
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
  const serialized = `${JSON.stringify(buildGtmImport(desiredState), null, 2)}\n`;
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
