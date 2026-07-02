function isMetadataSectionId(value) {
  return typeof value === 'string' && /^[a-z0-9-]+$/.test(value);
}

const CANONICAL_DATA_SOURCE_KIND = 'canonical';
const CANONICAL_DATA_SOURCE_SOURCE = 'navigation-spec-v1';

function getCanonicalDataSource(section) {
  if (!section || typeof section !== 'object' || Array.isArray(section)) return null;
  if (!Object.prototype.hasOwnProperty.call(section, 'dataSource')) return null;
  return section.dataSource;
}

function hasCanonicalDataSource(section) {
  return !!section
    && typeof section === 'object'
    && !Array.isArray(section)
    && Object.prototype.hasOwnProperty.call(section, 'dataSource');
}

function validateCanonicalDataSource(dataSource, label) {
  const errors = [];
  if (!dataSource || typeof dataSource !== 'object' || Array.isArray(dataSource)) {
    return [`${label}: dataSource must be an object`];
  }
  if (dataSource.kind !== CANONICAL_DATA_SOURCE_KIND) {
    errors.push(`${label}: dataSource.kind must be "${CANONICAL_DATA_SOURCE_KIND}"`);
  }
  if (dataSource.source !== CANONICAL_DATA_SOURCE_SOURCE) {
    errors.push(`${label}: dataSource.source must be "${CANONICAL_DATA_SOURCE_SOURCE}"`);
  }
  if (!isMetadataSectionId(dataSource.projection)) {
    errors.push(`${label}: dataSource.projection must be a kebab-case projection name`);
  }
  if (dataSource.variant !== undefined && !isMetadataSectionId(dataSource.variant)) {
    errors.push(`${label}: dataSource.variant must be a kebab-case variant name`);
  }
  return errors;
}

function canonicalVariant(dataSource) {
  return dataSource.variant || 'default';
}

function canonicalDatasetStem(projection, variant) {
  return variant === 'default' ? projection : `${projection}--${variant}`;
}

module.exports = {
  isMetadataSectionId,
  getCanonicalDataSource,
  hasCanonicalDataSource,
  validateCanonicalDataSource,
  canonicalVariant,
  canonicalDatasetStem,
};
