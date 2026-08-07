const SUPPORTED_EXPORT_FORMAT_VERSION = 2;
const REQUIRED_CLARITY_CONSENT = 'analytics_storage';
const IMPORT_CONSENT_TYPE_PARAMETER = Object.freeze({
  type: 'LIST',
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
    && consentSettings.consentStatus === 'required'
    && consentTypeValues(consentSettings.consentType).includes(REQUIRED_CLARITY_CONSENT);
}

function isNonEmptyRequiredValue(value) {
  return typeof value === 'string' && value.trim() !== '';
}

module.exports = {
  SUPPORTED_EXPORT_FORMAT_VERSION,
  IMPORT_CONSENT_TYPE_PARAMETER,
  hasRequiredClarityConsent,
  isNonEmptyRequiredValue
};
