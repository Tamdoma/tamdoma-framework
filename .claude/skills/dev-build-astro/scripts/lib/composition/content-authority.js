/**
 * content-authority — the single shared normalizer for composition-section
 * content declarations (plan.md D1, D2, D3; contracts.md rule 13).
 *
 * Every declaration normalizes to one union:
 *   { kind: 'writer', sources: string[] }        // scalar or ordered list
 *   { kind: 'props-only' }                       // reserved "props" token
 *   { kind: 'canonical', dataset: <dataSource> } // canonical-data-source.js
 *
 * Error surface: these functions throw Error instances carrying a string
 * .code property; callers HALT on the code.
 *   CONTENT_AUTHORITY_MISSING            no authority branch declared
 *   CONTENT_AUTHORITY_AMBIGUOUS          >=2 branches declared, or a "props"
 *                                        token inside a writer list
 *   CONTENT_AUTHORITY_INVALID_DATASOURCE dataSource fails canonical validation
 *   CONTENT_SOURCE_EMPTY_LIST            writer list is []
 *   CONTENT_SOURCE_INVALID_ID            non-string item or non-kebab-case ID
 *   CONTENT_SOURCE_DUPLICATE             same ID twice in one writer list
 *   CONSUMER_ID_INVALID                  consumer field non-string, empty or
 *                                        non-kebab-case
 *   CONSUMER_ID_REQUIRED                 consumer ID cannot be derived
 */

const {
  isMetadataSectionId,
  getCanonicalDataSource,
  hasCanonicalDataSource,
  validateCanonicalDataSource,
  canonicalVariant,
  canonicalDatasetStem,
} = require('./canonical-data-source');

const PROPS_TOKEN = 'props';
const WRITER_KEYS = ['content_source', 'content_mapping'];

function authorityError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function isSectionObject(section) {
  return !!section && typeof section === 'object' && !Array.isArray(section);
}

function sectionLabel(section) {
  return isSectionObject(section) && typeof section.order === 'number'
    ? `Section order=${section.order}`
    : 'Section (no order)';
}

function normalizeWriterAuthority(value, key, label) {
  if (typeof value === 'string') {
    if (value === PROPS_TOKEN) return { kind: 'props-only' };
    if (!isMetadataSectionId(value)) {
      throw authorityError(
        'CONTENT_SOURCE_INVALID_ID',
        `${label}: ${key} "${value}" is not a valid writer section ID (^[a-z0-9-]+$)`
      );
    }
    return { kind: 'writer', sources: [value] };
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      throw authorityError('CONTENT_SOURCE_EMPTY_LIST', `${label}: ${key} list is empty`);
    }
    if (value.includes(PROPS_TOKEN)) {
      throw authorityError(
        'CONTENT_AUTHORITY_AMBIGUOUS',
        `${label}: ${key} list contains the reserved "${PROPS_TOKEN}" token — "${PROPS_TOKEN}" is a scalar marker, never a list member`
      );
    }
    const seen = new Set();
    for (const item of value) {
      if (typeof item !== 'string' || !isMetadataSectionId(item)) {
        throw authorityError(
          'CONTENT_SOURCE_INVALID_ID',
          `${label}: ${key} list item ${JSON.stringify(item)} is not a valid writer section ID (^[a-z0-9-]+$)`
        );
      }
      if (seen.has(item)) {
        throw authorityError(
          'CONTENT_SOURCE_DUPLICATE',
          `${label}: ${key} list repeats writer section ID "${item}"`
        );
      }
      seen.add(item);
    }
    return { kind: 'writer', sources: value.slice() };
  }
  throw authorityError(
    'CONTENT_SOURCE_INVALID_ID',
    `${label}: ${key} must be a writer section ID string or an ordered list of IDs`
  );
}

function normalizeContentAuthority(section) {
  const label = sectionLabel(section);
  const writerKeys = isSectionObject(section)
    ? WRITER_KEYS.filter((key) => Object.prototype.hasOwnProperty.call(section, key))
    : [];
  const hasCanonical = hasCanonicalDataSource(section);
  if (writerKeys.length === 0 && !hasCanonical) {
    throw authorityError(
      'CONTENT_AUTHORITY_MISSING',
      `${label}: declares no content authority (content_source, content_mapping or dataSource)`
    );
  }
  if (writerKeys.length + (hasCanonical ? 1 : 0) > 1) {
    const branches = writerKeys.concat(hasCanonical ? ['dataSource'] : []);
    throw authorityError(
      'CONTENT_AUTHORITY_AMBIGUOUS',
      `${label}: declares multiple content authorities (${branches.join(', ')}) — exactly one is allowed`
    );
  }
  if (hasCanonical) {
    const dataset = getCanonicalDataSource(section);
    const errors = validateCanonicalDataSource(dataset, label);
    if (errors.length > 0) {
      throw authorityError('CONTENT_AUTHORITY_INVALID_DATASOURCE', errors.join('; '));
    }
    return { kind: 'canonical', dataset };
  }
  return normalizeWriterAuthority(section[writerKeys[0]], writerKeys[0], label);
}

function consumerId(section, normalized) {
  const label = sectionLabel(section);
  if (isSectionObject(section) && Object.prototype.hasOwnProperty.call(section, 'consumer')) {
    if (typeof section.consumer !== 'string' || !isMetadataSectionId(section.consumer)) {
      throw authorityError(
        'CONSUMER_ID_INVALID',
        `${label}: consumer must be a non-empty kebab-case ID (^[a-z0-9-]+$)`
      );
    }
    return section.consumer;
  }
  if (normalized.kind === 'writer' && normalized.sources.length === 1) {
    return normalized.sources[0];
  }
  if (normalized.kind === 'canonical') {
    return canonicalDatasetStem(normalized.dataset.projection, canonicalVariant(normalized.dataset));
  }
  throw authorityError(
    'CONSUMER_ID_REQUIRED',
    `${label}: consumer ID cannot be derived — multi-source and props-only sections must declare an explicit consumer field`
  );
}

module.exports = { normalizeContentAuthority, consumerId };
