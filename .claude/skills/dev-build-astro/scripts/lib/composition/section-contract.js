const fs = require('fs');
const path = require('path');
const { regions, interpolates, stripScanned } = require('../../../../_shared/scripts/hero-render-scan.js');
const {
  bindingPropsOf,
  parseRef,
  propBinding,
  resolvePropValues,
  valueBlank
} = require('../../../../_shared/libraries/binding-resolution/index.js');
const { slugifyN1Heading } = require('./n1-source.js');
const babelParser = require('@babel/parser');
const traverseModule = require('@babel/traverse');

const traverse = traverseModule.default || traverseModule;

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..', '..', '..');

function unwrapExpression(node) {
  let current = node;
  while (current && (
    current.type === 'TSAsExpression'
    || current.type === 'TSSatisfiesExpression'
    || current.type === 'TypeCastExpression'
  )) {
    current = current.expression;
  }
  return current;
}

function propertyName(property) {
  if (property.type !== 'ObjectProperty') return null;
  if (property.key.type === 'Identifier') return property.key.name;
  if (property.key.type === 'StringLiteral') return property.key.value;
  return null;
}

function objectProperty(objectExpression, name) {
  return objectExpression.properties.find((property) => propertyName(property) === name);
}

function stringValue(node) {
  return node && node.type === 'StringLiteral' ? node.value : null;
}

function stringArrayValue(node) {
  const expression = unwrapExpression(node);
  if (!expression || expression.type !== 'ArrayExpression') return null;
  const values = [];
  for (const element of expression.elements) {
    const value = stringValue(element);
    if (value === null) return null;
    values.push(value);
  }
  return values;
}

const SECTION_FIELD_ROLES = ['copy', 'link', 'asset', 'structure'];

function stringRecordValue(node) {
  const expression = unwrapExpression(node);
  if (!expression || expression.type !== 'ObjectExpression') return null;
  const record = new Map();
  for (const property of expression.properties) {
    const name = propertyName(property);
    const value = stringValue(property.value);
    if (name === null || value === null) return null;
    record.set(name, value);
  }
  return record;
}

function fieldRolesForEntry(contractPath, role, fields, fieldRoles) {
  if (fieldRoles === null) {
    throw new Error(`Section-shape vocabulary entry "${role}" has no field_roles object in ${contractPath}`);
  }
  for (const fieldPath of fields) {
    const fieldRole = fieldRoles.get(fieldPath);
    if (fieldRole === undefined) {
      throw new Error(`Section-shape vocabulary entry "${role}" field_roles declares no role for "${fieldPath}" in ${contractPath}`);
    }
    if (!SECTION_FIELD_ROLES.includes(fieldRole)) {
      throw new Error(`Section-shape vocabulary entry "${role}" field_roles["${fieldPath}"] is "${fieldRole}", expected one of ${SECTION_FIELD_ROLES.join(', ')} in ${contractPath}`);
    }
  }
  for (const fieldPath of fieldRoles.keys()) {
    if (!fields.includes(fieldPath)) {
      throw new Error(`Section-shape vocabulary entry "${role}" field_roles declares "${fieldPath}" absent from fields[] in ${contractPath}`);
    }
  }
  return fieldRoles;
}

function loadSectionShapeContract(root) {
  const contractPath = path.join(root, '.claude', 'skills', '_shared', 'schemas', 'section-shape-contract.ts');
  const source = fs.readFileSync(contractPath, 'utf8');
  const ast = babelParser.parse(source, { sourceType: 'module', plugins: ['typescript'] });
  const requiredFieldsByRole = new Map();
  const fieldsByRole = new Map();
  const fieldRolesByRole = new Map();

  traverse(ast, {
    VariableDeclarator(variablePath) {
      const node = variablePath.node;
      if (node.id.type !== 'Identifier' || node.id.name !== 'SECTION_SHAPE_VOCABULARY') return;
      const vocabulary = unwrapExpression(node.init);
      if (!vocabulary || vocabulary.type !== 'ArrayExpression') return;
      for (const element of vocabulary.elements) {
        const entry = unwrapExpression(element);
        if (!entry || entry.type !== 'ObjectExpression') continue;
        const roleProperty = objectProperty(entry, 'role');
        const requiredFieldsProperty = objectProperty(entry, 'required_fields');
        const fieldsProperty = objectProperty(entry, 'fields');
        const fieldRolesProperty = objectProperty(entry, 'field_roles');
        const role = roleProperty ? stringValue(roleProperty.value) : null;
        const requiredFields = requiredFieldsProperty ? stringArrayValue(requiredFieldsProperty.value) : null;
        const fields = fieldsProperty ? stringArrayValue(fieldsProperty.value) : null;
        const fieldRoles = fieldRolesProperty ? stringRecordValue(fieldRolesProperty.value) : null;
        if (role && requiredFields) requiredFieldsByRole.set(role, requiredFields);
        if (role && fields) {
          fieldsByRole.set(role, fields);
          fieldRolesByRole.set(role, fieldRolesForEntry(contractPath, role, fields, fieldRoles));
        }
      }
    }
  });

  if (requiredFieldsByRole.size === 0) {
    throw new Error(`No section-shape required_fields entries found in ${contractPath}`);
  }

  return { requiredFieldsByRole, fieldsByRole, fieldRolesByRole };
}

const {
  requiredFieldsByRole: SECTION_REQUIRED_FIELDS_BY_ROLE,
  fieldsByRole: SECTION_FIELDS_BY_ROLE,
  fieldRolesByRole: FIELD_ROLES_BY_ROLE
} = loadSectionShapeContract(repoRoot);

// Framework-owned multi-word disclaimer markers (operator lock: no single-token entries;
// the fixture runner asserts every entry contains whitespace).
const DISCLAIMER_PHRASES = ['privacy policy', 'opt out', 'personal information', 'written permission'];

// Narrative string paths the purity walk inspects, per role. Role-local by design:
// vocabulary `fields` arrays include non-narrative paths (slugs, hrefs, shape enums),
// so classification lives here while the vocabulary owns path existence. New narrative
// roles must register their paths here (see section-shape-contract.md § Field-Type Purity).
const NARRATIVE_FIELD_PATHS_BY_ROLE = {
  'body-prose': ['blocks[].content'],
  'section-intro': ['body', 'blocks[].content'],
  'client-gallery': ['blocks[].content'],
  'child-listing': ['items[].description']
};

for (const [role, narrativePaths] of Object.entries(NARRATIVE_FIELD_PATHS_BY_ROLE)) {
  const declaredFields = SECTION_FIELDS_BY_ROLE.get(role);
  if (!declaredFields) {
    throw new Error(`NARRATIVE_FIELD_PATHS_BY_ROLE registers unknown role "${role}" absent from the section-shape vocabulary`);
  }
  for (const fieldPath of narrativePaths) {
    if (!declaredFields.includes(fieldPath)) {
      throw new Error(`NARRATIVE_FIELD_PATHS_BY_ROLE registers path "${fieldPath}" for role "${role}" but the vocabulary does not declare it in fields[]`);
    }
  }
}

function recordMessage(message, strict, violations, warnings) {
  if (strict) violations.push(message);
  else warnings.push(message);
}

function declaredSectionRoles(section) {
  if (Array.isArray(section.content_atoms)) {
    return [...new Set(section.content_atoms
      .map((atom) => atom && typeof atom.role === 'string' ? atom.role : null)
      .filter(Boolean))];
  }
  return typeof section.shape === 'string' ? [section.shape] : [];
}

function normalizeRequiredFieldValue(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(normalizeRequiredFieldValue).join('').trim();
  return String(value).trim();
}

// Structural entry keys carry no copy: they are ids, status markers and the
// projected block list, which supplies its own units.
const STRUCTURAL_ENTRY_KEYS = new Set(['sectionId', 'parseStatus', 'component', 'sourceRawKey', 'blocks', 'meta']);

// Top-level heading fields emit heading-kind units so `<src>#<slug>@heading`
// refs resolve them; they carry no slug, since a text slug would collide with
// the same-text block heading under the resolver's unique-match contract.
const HEADING_FIELD_KEYS = new Set(['heading', 'headline', 'headingLine1', 'headingLine2']);

// The extracted entry as a resolver inventory: one heading unit plus one
// content unit per block, and one unit per copy field. Units repeat per
// declared binding source so any listed source resolves.
function entryInventory(section, entry) {
  const sources = Array.isArray(section && section.binding && section.binding.sources)
    ? section.binding.sources
    : [];
  const blocks = Array.isArray(entry.blocks) ? entry.blocks : [];
  const units = [];
  for (const source of sources) {
    blocks.forEach((block, index) => {
      if (block === null || typeof block !== 'object' || Array.isArray(block)) return;
      let headingId = null;
      if (typeof block.heading === 'string' && block.heading.trim().length > 0) {
        const localId = slugifyN1Heading(block.heading);
        headingId = source + '#' + localId;
        units.push({ id: headingId, kind: 'heading', source_ref: source, localId, slug: localId, text: block.heading });
      }
      const localId = 'content-' + index;
      const unit = { id: source + '#' + localId, kind: 'paragraph', source_ref: source, localId, text: block.content };
      if (headingId !== null) unit.container = headingId;
      units.push(unit);
    });
    for (const [key, value] of Object.entries(entry)) {
      if (STRUCTURAL_ENTRY_KEYS.has(key)) continue;
      const localId = 'field-' + key;
      units.push({ id: source + '#' + localId, kind: HEADING_FIELD_KEYS.has(key) ? 'heading' : 'paragraph', source_ref: source, localId, text: normalizeRequiredFieldValue(value) });
    }
  }
  return { sources, units };
}

// Bare refs target named fields when present, and missing fields in field-only
// entries stay empty. Props without a named field retain block resolution.
function propTargetedProps(binding, inventory) {
  const fieldIds = new Set(inventory.units
    .filter((unit) => unit.localId.startsWith('field-'))
    .map((unit) => unit.id));
  const blockSources = new Set(inventory.units
    .filter((unit) => !unit.localId.startsWith('field-'))
    .map((unit) => unit.source_ref));
  const props = {};
  for (const [prop, raw] of Object.entries(bindingPropsOf(binding))) {
    const bound = propBinding(raw);
    if (bound.kind !== 'ref') {
      props[prop] = raw;
      continue;
    }
    props[prop] = {
      ref: bound.refs.map((ref) => {
        const { source, frag, headingOnly } = parseRef(ref);
        const fieldId = source + '#field-' + prop;
        if (headingOnly) {
          const blockHeading = inventory.units.some((unit) => unit.kind === 'heading' && !unit.localId.startsWith('field-') && unit.source_ref === source && (unit.slug === frag || unit.localId === frag));
          return blockHeading ? ref : fieldId + '@heading';
        }
        return frag === null && (fieldIds.has(fieldId) || !blockSources.has(source)) ? fieldId : ref;
      })
    };
  }
  return { props };
}

// A shown prop covers when its binding resolves to non-blank text, the same
// rule checkBinding's blank-shown uses. A shown prop absent from
// binding.props resolves to nothing and is reported.
function shownFieldErrors(section, entry) {
  const binding = section && section.binding;
  const shown = binding && Array.isArray(binding.shown) ? binding.shown : [];
  if (shown.length === 0) return [];
  const inventory = entryInventory(section, entry);
  const { values } = resolvePropValues(propTargetedProps(binding, inventory), inventory, {});
  return shown
    .filter((field) => !Object.prototype.hasOwnProperty.call(values, field) || valueBlank(values[field]))
    .map((field) => ({ role: 'shown', field }));
}

function requiredSectionFieldErrors(section, entry) {
  return declaredSectionRoles(section).flatMap((role) =>
    (SECTION_REQUIRED_FIELDS_BY_ROLE.get(role) || [])
      .filter((field) => normalizeRequiredFieldValue(entry[field]).length === 0)
      .map((field) => ({ role, field }))
  ).concat(shownFieldErrors(section, entry));
}

function validateRequiredSectionFields({ scope, page, sectionId, section, entry, strict, violations, warnings }) {
  for (const { role, field } of requiredSectionFieldErrors(section, entry)) {
    recordMessage(`${scope}: SECTION_FIELD_EMPTY:${page}/${sectionId}:${role}:${field}`, strict, violations, warnings);
  }
}

function propsOnlyFieldErrors(section, entry) {
  const errors = requiredSectionFieldErrors(section, entry)
    .map(({ role, field }) => ({ role, field: field === 'stats' ? 'stats (count=0)' : field }));
  for (const role of declaredSectionRoles(section)) {
    if (role !== 'stats') continue;
    if (!Array.isArray(entry.stats)) {
      if (normalizeRequiredFieldValue(entry.stats).length > 0) errors.push({ role, field: 'stats (expected array)' });
      continue;
    }
    for (const [index, item] of entry.stats.entries()) {
      for (const field of ['value', 'label']) {
        const value = item !== null && typeof item === 'object' && !Array.isArray(item) ? item[field] : undefined;
        if (normalizeRequiredFieldValue(value).length === 0) errors.push({ role, field: `stats[${index}].${field}` });
      }
    }
  }
  return errors;
}

function validatePropsOnlySectionFields({ scope, page, sectionId, section, entry, strict, violations, warnings }) {
  for (const { role, field } of propsOnlyFieldErrors(section, entry)) {
    recordMessage(`${scope}: SECTION_FIELD_EMPTY:${page}/${sectionId}:${role}:${field}`, strict, violations, warnings);
  }
}

function narrativeValuesAtPath(entry, fieldPath) {
  let current = [entry];
  for (const segment of fieldPath.split('.')) {
    const isArraySegment = segment.endsWith('[]');
    const key = isArraySegment ? segment.slice(0, -2) : segment;
    const next = [];
    for (const value of current) {
      if (value == null || typeof value !== 'object') continue;
      const child = value[key];
      if (isArraySegment) {
        if (Array.isArray(child)) next.push(...child);
      } else {
        next.push(child);
      }
    }
    current = next;
  }
  return current.filter((value) => typeof value === 'string');
}

function isFullyParenthesized(value) {
  const trimmed = value.trim();
  return trimmed.length > 2 && trimmed.startsWith('(') && trimmed.endsWith(')');
}

function containsDisclaimerPhrase(value) {
  const lower = value.toLowerCase();
  return DISCLAIMER_PHRASES.some((phrase) => lower.includes(phrase));
}

const H1_LABEL_FIELDS = ['eyebrow', 'category', 'serviceCategory'];
const H1_SEPARATOR_PATTERN = /^[\s:|\-–—]+/;

function normalizeComparisonText(value) {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

// H1 carriers without a binding: the extractor's documented output slots.
// entry.heading (or its line splits) holds the H1 by extractor construction,
// not by name-guessing; Gate 12 halts unbound sections before this runs.
function legacyHeadingCandidates(entry) {
  const candidates = [];
  if (typeof entry.heading === 'string') {
    candidates.push({ fieldPath: 'heading', value: entry.heading, exclude: null });
  }
  if (typeof entry.headingLine1 === 'string') {
    candidates.push({ fieldPath: 'headingLine1', value: entry.headingLine1, exclude: null });
    if (typeof entry.headingLine2 === 'string') {
      candidates.push({ fieldPath: 'headingLine1+headingLine2', value: `${entry.headingLine1} ${entry.headingLine2}`, exclude: null });
    }
  }
  return candidates;
}

// H1 carriers with a binding: shown props the approved component renders
// inside <h1>. Custom prop names resolve by render site, never by name list.
function renderedHeadingCandidates(entry, shown, componentSource) {
  const h1Regions = regions(stripScanned(componentSource), 'h1');
  return shown
    .filter((prop) => typeof entry[prop] === 'string'
      && h1Regions.some((region) => interpolates(region, prop)))
    .map((prop) => ({
      fieldPath: prop,
      value: entry[prop],
      exclude: H1_LABEL_FIELDS.includes(prop) ? prop : null,
    }));
}

function heroLabelValues(entry, exclude) {
  return H1_LABEL_FIELDS
    .filter((field) => field !== exclude)
    .map((field) => ({ field, value: typeof entry[field] === 'string' ? normalizeComparisonText(entry[field]) : '' }))
    .filter((label) => label.value.length > 0);
}

// Prefix-duplication predicate: label + separator boundary + NON-EMPTY remainder.
// An H1 exactly equal to its label is equality, not prefix-duplication, and passes.
function hasLabelPrefixWithRemainder(candidate, label) {
  if (!candidate.startsWith(label)) return false;
  const rest = candidate.slice(label.length);
  const separatorMatch = rest.match(H1_SEPARATOR_PATTERN);
  if (!separatorMatch) return false;
  return rest.slice(separatorMatch[0].length).length > 0;
}

function validateSectionContentPurity({ scope, page, sectionId, section, entry, strict, violations, warnings, componentSource }) {
  const roles = declaredSectionRoles(section);
  for (const role of roles) {
    const narrativePaths = NARRATIVE_FIELD_PATHS_BY_ROLE[role] || [];
    for (const fieldPath of narrativePaths) {
      for (const value of narrativeValuesAtPath(entry, fieldPath)) {
        if (isFullyParenthesized(value) || containsDisclaimerPhrase(value)) {
          recordMessage(
            `${scope}: SECTION_DISCLAIMER_IN_NARRATIVE:${page}/${sectionId}:${role}:${fieldPath} — disclaimer/legal copy in a narrative field; move it to the section's "disclaimer" field (section-shape-contract.md § Field-Type Purity) or de-parenthesize genuine narrative`,
            strict, violations, warnings
          );
        }
      }
    }
  }
  if (roles.includes('hero')) {
    // Bound heroes resolve carriers through the approved render; without
    // component evidence the carrier is unknowable and Gate 12 (which
    // fail-closes on unresolvable components) owns the gap, so this skips.
    const shown = section.binding && Array.isArray(section.binding.shown) ? section.binding.shown : null;
    const candidates = shown === null
      ? legacyHeadingCandidates(entry)
      : (typeof componentSource === 'string' && componentSource.length > 0
        ? renderedHeadingCandidates(entry, shown, componentSource)
        : []);
    for (const candidate of candidates) {
      const normalizedCandidate = normalizeComparisonText(candidate.value);
      for (const label of heroLabelValues(entry, candidate.exclude)) {
        if (hasLabelPrefixWithRemainder(normalizedCandidate, label.value)) {
          recordMessage(
            `${scope}: HERO_H1_EYEBROW_DUPLICATION:${page}/${sectionId}:${candidate.fieldPath} — H1 duplicates the "${label.field}" label as a prefix; the H1 must be the bare canonical title`,
            strict, violations, warnings
          );
        }
      }
    }
  }
}

module.exports = {
  recordMessage,
  declaredSectionRoles,
  requiredSectionFieldErrors,
  validateRequiredSectionFields,
  propsOnlyFieldErrors,
  validatePropsOnlySectionFields,
  validateSectionContentPurity,
  DISCLAIMER_PHRASES,
  NARRATIVE_FIELD_PATHS_BY_ROLE,
  FIELD_ROLES_BY_ROLE
};
