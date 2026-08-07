const SUPPORTED_EXPORT_FORMAT_VERSION = 2;
const REQUIRED_CLARITY_CONSENT = 'analytics_storage';
const REQUIRED_CLARITY_CONSENT_STATUS = 'required';
const CLARITY_TAG_NAME = 'Clarity - Session Recording';
const CLARITY_VARIABLE_NAME = 'Clarity Project ID';
const INTERNAL_KEYS = new Set(['_metadata', '_notes', '_trigger_ref']);
const IMPORT_CONSENT_TYPE_PARAMETER = Object.freeze({
  type: 'LIST',
  key: 'consentType',
  list: Object.freeze([
    Object.freeze({ type: 'TEMPLATE', value: REQUIRED_CLARITY_CONSENT })
  ])
});

function consentTypeValues(consentType) {
  if (Array.isArray(consentType)) return consentType;
  if (!consentType || consentType.type !== 'LIST' || !Array.isArray(consentType.list)) return [];
  return consentType.list.map((entry) => entry && entry.value);
}

function hasRequiredClarityConsent(consentSettings) {
  return Boolean(consentSettings)
    && consentSettings.consentStatus === REQUIRED_CLARITY_CONSENT_STATUS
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

module.exports = {
  SUPPORTED_EXPORT_FORMAT_VERSION,
  REQUIRED_CLARITY_CONSENT_STATUS,
  CLARITY_TAG_NAME,
  CLARITY_VARIABLE_NAME,
  INTERNAL_KEYS,
  IMPORT_CONSENT_TYPE_PARAMETER,
  hasRequiredClarityConsent,
  hasSupportedImportConsentType,
  isNonEmptyRequiredValue,
  importRequirementsOf,
  referencedVariableNames
};
