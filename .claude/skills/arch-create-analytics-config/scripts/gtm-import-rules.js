const SUPPORTED_EXPORT_FORMAT_VERSION = 2;
const REQUIRED_CLARITY_CONSENT = 'analytics_storage';
const REQUIRED_CLARITY_CONSENT_STATUS = 'NEEDED';
const CLARITY_TAG_NAME = 'Clarity - Session Recording';
const CLARITY_VARIABLE_NAME = 'const - Clarity Project ID';
const INTERNAL_KEYS = new Set(['_metadata', '_notes', '_trigger_ref']);
// The parameter that carries the GA4 measurement ID on each tag type: the
// GA4 destination tag (`dest_ga`) and every GA4 event tag (`gaawe`) hold it as a literal.
const MEASUREMENT_PARAMETER_KEYS = Object.freeze({ dest_ga: 'destinationId', gaawe: 'measurementIdOverride' });
// A client container may still hold a Google tag (`googtag`, `tagId`) or the
// legacy GA4 Configuration tag (`gaawc`, `measurementId`); only the apply
// duplicate check reads them, never emits them.
const LEGACY_CONFIG_ID_KEY = 'measurementId';

function measurementParameter(tag) {
  const key = MEASUREMENT_PARAMETER_KEYS[tag.type];
  return key === undefined ? undefined : (tag.parameter || []).find((entry) => entry && entry.key === key);
}

// A `{{name}}` value resolves through the container's constant variables,
// the way most client containers hold the ID. A reference naming no
// constant (or a constant without a value) counts as no match: an unresolved
// reference never equals a real ID.
function resolveConstant(value, variables) {
  const reference = typeof value === 'string' ? /^\{\{(.+)\}\}$/.exec(value) : null;
  if (reference === null) return value;
  const constant = (variables || []).find((variable) => variable && variable.name === reference[1] && variable.type === 'c');
  if (constant === undefined) return undefined;
  const resolved = (constant.parameter || []).find((parameter) => parameter && parameter.key === 'value');
  return resolved === undefined ? undefined : resolved.value;
}

// The measurement or conversion ID a GA4 destination tag, Google tag, legacy
// GA4 Configuration tag or Google Ads destination tag loads, constant
// references resolved.
function configTagId(tag, variables) {
  const idKey = tag.type === 'dest_ga' || tag.type === 'dest_aw' ? 'destinationId'
    : tag.type === 'googtag' ? 'tagId'
      : tag.type === 'gaawc' ? LEGACY_CONFIG_ID_KEY
        : undefined;
  const entry = (tag.parameter || []).find((parameter) => parameter && parameter.key === idKey);
  return entry === undefined ? undefined : resolveConstant(entry.value, variables);
}

function parameterValue(resource, key) {
  const entry = (resource.parameter || []).find((parameter) => parameter && parameter.key === key);
  return entry === undefined ? undefined : entry.value;
}

// The one record-to-tag rule generate-desired-state.md states in prose: how
// the import file's Google Ads tags must agree with the google_ads record.
// Returns the disagreement lines, empty when the file matches the record.
// ga4_import/none hold no Ads tags at all; native_tags holds exactly the
// destination tag, the conversion linker and one conversion tag per label.
// Import-file IDs compare verbatim: both sides come from the same file.
function adsImportMismatches(containerVersion, googleAds) {
  const tags = (containerVersion.tag || []).filter((tag) => tag && typeof tag === 'object');
  const mismatches = [];
  // A null record (no record in the file, or native_tags scoped out by
  // blueprint) takes this same arm: Ads tags in the import are stale and
  // rejected, while the native checks below never fire for it.
  if (!googleAds || googleAds.method !== 'native_tags') {
    const target = googleAds ? 'method ' + googleAds.method : 'an absent google_ads record';
    for (const tag of tags.filter((entry) => entry.type === 'dest_aw' || entry.type === 'awct' || entry.type === 'gclidw')) {
      mismatches.push('extra tag: ' + tag.type + ' "' + tag.name + '" in an import file for ' + target);
    }
    return mismatches;
  }
  const wantedId = googleAds.conversion_id;
  const wantedDigits = wantedId.replace(/^AW-/, '');
  const destinationTags = tags.filter((tag) => tag.type === 'dest_aw');
  const linkers = tags.filter((tag) => tag.type === 'gclidw');
  const conversions = tags.filter((tag) => tag.type === 'awct');
  if (destinationTags.length === 0) mismatches.push('missing tag: no dest_aw destination tag for ' + wantedId);
  if (destinationTags.length > 1) mismatches.push('duplicate tag: ' + destinationTags.length + ' dest_aw destination tags (want 1)');
  for (const tag of destinationTags) {
    if (parameterValue(tag, 'destinationId') !== wantedId) mismatches.push('wrong ID: dest_aw "' + tag.name + '" destinationId is ' + JSON.stringify(parameterValue(tag, 'destinationId')) + ', want ' + wantedId);
  }
  if (linkers.length === 0) mismatches.push('missing tag: no gclidw conversion linker');
  if (linkers.length > 1) mismatches.push('duplicate tag: ' + linkers.length + ' gclidw conversion linkers (want 1)');
  const labels = googleAds.labels || {};
  for (const key of ['generate_lead', 'phone_call']) {
    const count = conversions.filter((tag) => parameterValue(tag, 'conversionLabel') === labels[key]).length;
    if (count === 0) mismatches.push('missing tag: no awct with conversionLabel ' + JSON.stringify(labels[key]) + ' for ' + key);
    if (count > 1) mismatches.push('duplicate tag: ' + count + ' awct tags with conversionLabel ' + JSON.stringify(labels[key]) + ' for ' + key + ' (want 1)');
  }
  for (const tag of conversions) {
    const keys = (tag.parameter || []).map((parameter) => parameter && parameter.key);
    const extra = keys.filter((key) => key !== 'conversionId' && key !== 'conversionLabel');
    if (extra.length > 0) mismatches.push('extra parameter key: awct "' + tag.name + '" carries ' + extra.join(', '));
    if (parameterValue(tag, 'conversionId') !== wantedDigits) mismatches.push('wrong digits: awct "' + tag.name + '" conversionId is ' + JSON.stringify(parameterValue(tag, 'conversionId')) + ', want ' + wantedDigits);
    const label = parameterValue(tag, 'conversionLabel');
    const key = Object.keys(labels).find((name) => labels[name] === label);
    if (key === undefined) {
      mismatches.push('wrong label: awct "' + tag.name + '" conversionLabel ' + JSON.stringify(label) + ' is not a recorded label');
    } else {
      const gaawe = tags.find((entry) => entry.type === 'gaawe' && parameterValue(entry, 'eventName') === key);
      if (gaawe === undefined || JSON.stringify(tag.firingTriggerId) !== JSON.stringify(gaawe.firingTriggerId)) {
        mismatches.push('wrong trigger: awct "' + tag.name + '" fires on ' + JSON.stringify(tag.firingTriggerId) + ', the ' + key + ' gaawe fires on ' + JSON.stringify(gaawe === undefined ? undefined : gaawe.firingTriggerId));
      }
    }
  }
  return mismatches;
}
const IMPORT_CONSENT_TYPE_PARAMETER = Object.freeze({
  type: 'LIST',
  key: 'consentType',
  list: Object.freeze([
    Object.freeze({ type: 'TEMPLATE', value: REQUIRED_CLARITY_CONSENT })
  ])
});
const INTRINSIC_VARIABLE_NAMES = new Set(['_event']);
const BUILTIN_VARIABLE_TYPES = Object.freeze({
  'Click Classes': 'CLICK_CLASSES',
  'Click Element': 'CLICK_ELEMENT',
  'Click ID': 'CLICK_ID',
  'Click Target': 'CLICK_TARGET',
  'Click Text': 'CLICK_TEXT',
  'Click URL': 'CLICK_URL',
  'Event': 'EVENT',
  'Form Classes': 'FORM_CLASSES',
  'Form Element': 'FORM_ELEMENT',
  'Form ID': 'FORM_ID',
  'Form Target': 'FORM_TARGET',
  'Form Text': 'FORM_TEXT',
  'Form URL': 'FORM_URL',
  'Page Hostname': 'PAGE_HOSTNAME',
  'Page Path': 'PAGE_PATH',
  'Page URL': 'PAGE_URL',
  'Referrer': 'REFERRER'
});
const NESTED_TYPE_ENUMS = Object.freeze({
  template: 'TEMPLATE',
  boolean: 'BOOLEAN',
  integer: 'INTEGER',
  list: 'LIST',
  map: 'MAP',
  tagReference: 'TAG_REFERENCE',
  triggerReference: 'TRIGGER_REFERENCE',
  equals: 'EQUALS',
  contains: 'CONTAINS',
  startsWith: 'STARTS_WITH',
  endsWith: 'ENDS_WITH',
  matchRegex: 'MATCH_REGEX',
  cssSelector: 'CSS_SELECTOR',
  urlMatches: 'URL_MATCHES',
  less: 'LESS',
  lessOrEquals: 'LESS_OR_EQUALS',
  greater: 'GREATER',
  greaterOrEquals: 'GREATER_OR_EQUALS'
});
const TRIGGER_TYPE_ENUMS = Object.freeze({
  always: 'ALWAYS',
  pageview: 'PAGEVIEW',
  domReady: 'DOM_READY',
  windowLoaded: 'WINDOW_LOADED',
  click: 'CLICK',
  linkClick: 'LINK_CLICK',
  formSubmission: 'FORM_SUBMISSION',
  customEvent: 'CUSTOM_EVENT',
  historyChange: 'HISTORY_CHANGE',
  jsError: 'JS_ERROR',
  timer: 'TIMER',
  scrollDepth: 'SCROLL_DEPTH',
  youTubeVideo: 'YOU_TUBE_VIDEO',
  elementVisibility: 'ELEMENT_VISIBILITY',
  init: 'INIT',
  consentInit: 'CONSENT_INIT',
  serverPageview: 'SERVER_PAGEVIEW',
  triggerGroup: 'TRIGGER_GROUP'
});
const ENUM_FIELD_VALUES = Object.freeze({
  tagFiringOption: Object.freeze({
    unlimited: 'UNLIMITED',
    oncePerEvent: 'ONCE_PER_EVENT',
    oncePerLoad: 'ONCE_PER_LOAD'
  }),
  consentStatus: Object.freeze({
    notSet: 'NOT_SET',
    notNeeded: 'NOT_NEEDED',
    needed: 'NEEDED'
  })
});
const CONTAINER_PUBLIC_ID = /^GTM-[A-Z0-9]+$/;
const NESTED_TYPE_VALUES = new Set(Object.values(NESTED_TYPE_ENUMS));
const TRIGGER_TYPE_VALUES = new Set(Object.values(TRIGGER_TYPE_ENUMS));
const TAG_FIRING_OPTION_VALUES = new Set(Object.values(ENUM_FIELD_VALUES.tagFiringOption));
const CONSENT_STATUS_VALUES = new Set(Object.values(ENUM_FIELD_VALUES.consentStatus));

function consentTypeValues(consentType) {
  if (Array.isArray(consentType)) return consentType;
  if (!consentType || consentType.type !== 'LIST' || !Array.isArray(consentType.list)) return [];
  return consentType.list.map((entry) => entry && entry.value);
}

function hasRequiredClarityConsent(consentSettings) {
  // consentStatus arrives in either dialect: API camelCase from source
  // templates, canonical UPPER_SNAKE from an emitted import. Unknown values
  // fail the comparison rather than throwing — this is a predicate.
  const status = Object.prototype.hasOwnProperty.call(ENUM_FIELD_VALUES.consentStatus, consentSettings && consentSettings.consentStatus)
    ? ENUM_FIELD_VALUES.consentStatus[consentSettings.consentStatus]
    : consentSettings && consentSettings.consentStatus;
  return Boolean(consentSettings)
    && status === REQUIRED_CLARITY_CONSENT_STATUS
    && consentTypeValues(consentSettings.consentType).includes(REQUIRED_CLARITY_CONSENT);
}

function hasSupportedImportConsentType(consentType) {
  return Boolean(consentType)
    && consentType.type === IMPORT_CONSENT_TYPE_PARAMETER.type
    && consentType.key === IMPORT_CONSENT_TYPE_PARAMETER.key
    && Array.isArray(consentType.list)
    && consentType.list.length === 1
    && consentType.list[0].type === IMPORT_CONSENT_TYPE_PARAMETER.list[0].type
    && consentType.list[0].value === IMPORT_CONSENT_TYPE_PARAMETER.list[0].value;
}

function isNonEmptyRequiredValue(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function importRequirementsOf(desiredState) {
  if (!isRecord(desiredState)) return null;
  if (!isRecord(desiredState._metadata)) return null;
  return isRecord(desiredState._metadata.import_requirements)
    ? desiredState._metadata.import_requirements
    : null;
}

function referencedVariableNames(value) {
  if (Array.isArray(value)) return value.flatMap(referencedVariableNames);
  if (value !== null && typeof value === 'object') {
    return Object.values(value).flatMap(referencedVariableNames);
  }
  if (typeof value !== 'string') return [];
  return Array.from(value.matchAll(/\{\{([^{}]+)\}\}/g), (match) => match[1]);
}

function canonicalizeEnum(table, canonicalValues, value, field) {
  if (typeof value === 'string' && canonicalValues.has(value)) return value;
  if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(table, value)) return table[value];
  throw new Error(field + ' ' + JSON.stringify(value) + ' is not a supported enum value');
}

function normalizeNestedValue(value) {
  if (Array.isArray(value)) return value.map(normalizeNestedValue);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(function(entry) {
    var key = entry[0];
    var child = entry[1];
    if (key === 'type') {
      return [key, canonicalizeEnum(NESTED_TYPE_ENUMS, NESTED_TYPE_VALUES, child, 'type')];
    }
    if (key === 'tagFiringOption') {
      return [key, canonicalizeEnum(ENUM_FIELD_VALUES.tagFiringOption, TAG_FIRING_OPTION_VALUES, child, key)];
    }
    if (key === 'consentStatus') {
      return [key, canonicalizeEnum(ENUM_FIELD_VALUES.consentStatus, CONSENT_STATUS_VALUES, child, key)];
    }
    return [key, normalizeNestedValue(child)];
  }));
}

function normalizeResourceEnums(kind, resource) {
  return Object.fromEntries(Object.entries(resource).map(function(entry) {
    var key = entry[0];
    var value = entry[1];
    if (key === 'type') {
      return kind === 'trigger'
        ? [key, canonicalizeEnum(TRIGGER_TYPE_ENUMS, TRIGGER_TYPE_VALUES, value, 'type')]
        : [key, value];
    }
    if (key === 'tagFiringOption') {
      return [key, canonicalizeEnum(ENUM_FIELD_VALUES.tagFiringOption, TAG_FIRING_OPTION_VALUES, value, key)];
    }
    if (key === 'consentStatus') {
      return [key, canonicalizeEnum(ENUM_FIELD_VALUES.consentStatus, CONSENT_STATUS_VALUES, value, key)];
    }
    return [key, normalizeNestedValue(value)];
  }));
}

function isCanonicalEnum(canonicalValues, value) {
  return typeof value === 'string' && canonicalValues.has(value);
}

function collectNonCanonicalNested(value, location, findings) {
  if (Array.isArray(value)) {
    value.forEach(function(child, index) {
      collectNonCanonicalNested(child, location + '[' + index + ']', findings);
    });
    return;
  }
  if (value === null || typeof value !== 'object') return;
  for (var entry of Object.entries(value)) {
    var key = entry[0];
    var child = entry[1];
    var childPath = location + '.' + key;
    if (key === 'type') {
      if (!isCanonicalEnum(NESTED_TYPE_VALUES, child)) findings.push({ path: childPath, value: child });
    } else if (key === 'tagFiringOption') {
      if (!isCanonicalEnum(TAG_FIRING_OPTION_VALUES, child)) findings.push({ path: childPath, value: child });
    } else if (key === 'consentStatus') {
      if (!isCanonicalEnum(CONSENT_STATUS_VALUES, child)) findings.push({ path: childPath, value: child });
    } else {
      collectNonCanonicalNested(child, childPath, findings);
    }
  }
}

function nonCanonicalEnums(kind, resource, location) {
  var findings = [];
  for (var entry of Object.entries(resource)) {
    var key = entry[0];
    var value = entry[1];
    var childPath = location + '.' + key;
    if (key === 'type') {
      if (kind === 'trigger' && !isCanonicalEnum(TRIGGER_TYPE_VALUES, value)) findings.push({ path: childPath, value: value });
    } else if (key === 'tagFiringOption') {
      if (!isCanonicalEnum(TAG_FIRING_OPTION_VALUES, value)) findings.push({ path: childPath, value: value });
    } else if (key === 'consentStatus') {
      if (!isCanonicalEnum(CONSENT_STATUS_VALUES, value)) findings.push({ path: childPath, value: value });
    } else {
      collectNonCanonicalNested(value, childPath, findings);
    }
  }
  return findings;
}

function builtinVariableEntries(names) {
  return names.map(function(name) {
    var type = BUILTIN_VARIABLE_TYPES[name];
    if (!type) {
      throw new Error('UNKNOWN_BUILTIN_VARIABLE: ' + JSON.stringify(name) + ' is not a GTM built-in variable name');
    }
    return { type: type, name: name };
  });
}

module.exports = {
  SUPPORTED_EXPORT_FORMAT_VERSION,
  REQUIRED_CLARITY_CONSENT_STATUS,
  CLARITY_TAG_NAME,
  CLARITY_VARIABLE_NAME,
  INTERNAL_KEYS,
  IMPORT_CONSENT_TYPE_PARAMETER,
  INTRINSIC_VARIABLE_NAMES,
  BUILTIN_VARIABLE_TYPES,
  NESTED_TYPE_ENUMS,
  TRIGGER_TYPE_ENUMS,
  ENUM_FIELD_VALUES,
  CONTAINER_PUBLIC_ID,
  hasRequiredClarityConsent,
  hasSupportedImportConsentType,
  isNonEmptyRequiredValue,
  importRequirementsOf,
  referencedVariableNames,
  normalizeResourceEnums,
  nonCanonicalEnums,
  builtinVariableEntries,
  MEASUREMENT_PARAMETER_KEYS,
  measurementParameter,
  configTagId,
  resolveConstant,
  adsImportMismatches
};
