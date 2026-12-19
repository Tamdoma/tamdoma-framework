const fs = require('fs');
const path = require('path');
const {
  bindingPropsOf,
  blankShownCovered,
  parseRef,
  propBinding,
  resolvePropValues,
  STRUCTURAL_ENTRY_KEYS,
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

// Raw object-tree parse of a component_props literal: strings, numbers,
// booleans, nulls, arrays and nested object literals survive verbatim;
// anything else yields undefined at that leaf. An object-valued property is
// a collection spec — collectionPropNames keys off that shape alone.
function rawLiteralValue(node) {
  const expression = unwrapExpression(node);
  if (!expression) return undefined;
  if (expression.type === 'StringLiteral') return expression.value;
  if (expression.type === 'NumericLiteral') return expression.value;
  if (expression.type === 'BooleanLiteral') return expression.value;
  if (expression.type === 'NullLiteral') return null;
  if (expression.type === 'ArrayExpression') {
    return expression.elements.map((element) => rawLiteralValue(element));
  }
  if (expression.type === 'ObjectExpression') {
    const record = {};
    for (const property of expression.properties) {
      const name = propertyName(property);
      if (name === null) return undefined;
      record[name] = rawLiteralValue(property.value);
    }
    return record;
  }
  return undefined;
}

function loadSectionShapeContract(root) {
  const contractPath = path.join(root, '.claude', 'skills', '_shared', 'schemas', 'section-shape-contract.ts');
  const source = fs.readFileSync(contractPath, 'utf8');
  const ast = babelParser.parse(source, { sourceType: 'module', plugins: ['typescript'] });
  const requiredFieldsByRole = new Map();
  const fieldsByRole = new Map();
  const fieldRolesByRole = new Map();
  const componentPropsByRole = new Map();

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
        const componentPropsProperty = objectProperty(entry, 'component_props');
        const role = roleProperty ? stringValue(roleProperty.value) : null;
        const requiredFields = requiredFieldsProperty ? stringArrayValue(requiredFieldsProperty.value) : null;
        const fields = fieldsProperty ? stringArrayValue(fieldsProperty.value) : null;
        const fieldRoles = fieldRolesProperty ? stringRecordValue(fieldRolesProperty.value) : null;
        const componentProps = componentPropsProperty ? rawLiteralValue(componentPropsProperty.value) : null;
        if (role && requiredFields) requiredFieldsByRole.set(role, requiredFields);
        if (role && fields) {
          fieldsByRole.set(role, fields);
          fieldRolesByRole.set(role, fieldRolesForEntry(contractPath, role, fields, fieldRoles));
        }
        if (role && componentProps && typeof componentProps === 'object' && !Array.isArray(componentProps)) {
          componentPropsByRole.set(role, componentProps);
        }
      }
    }
  });

  if (requiredFieldsByRole.size === 0) {
    throw new Error(`No section-shape required_fields entries found in ${contractPath}`);
  }

  return { requiredFieldsByRole, fieldsByRole, fieldRolesByRole, componentPropsByRole };
}

const {
  requiredFieldsByRole: SECTION_REQUIRED_FIELDS_BY_ROLE,
  fieldsByRole: SECTION_FIELDS_BY_ROLE,
  fieldRolesByRole: FIELD_ROLES_BY_ROLE,
  componentPropsByRole: COMPONENT_PROPS_BY_ROLE
} = loadSectionShapeContract(repoRoot);

// Object-valued component_props entries are collection specs; scalar string
// entries are scalar kinds. Roles absent from the vocabulary carry no
// collection props — every prop judges scalar.
function collectionPropNames(role) {
  const props = typeof role === 'string' ? COMPONENT_PROPS_BY_ROLE.get(role) : undefined;
  if (!props) return new Set();
  return new Set(Object.keys(props).filter((name) =>
    props[name] !== null && typeof props[name] === 'object'));
}

// The section's vocabulary role: content_atoms[].role entries else shape,
// first one present in the vocabulary.
function collectionRoleOf(section) {
  return declaredSectionRoles(section).find((role) => COMPONENT_PROPS_BY_ROLE.has(role));
}

// Own-copy coverage inputs (order-free-claims rule 7): a role's scalar
// component_props as prop -> kind, and its list-collection props (specs
// named items/steps/groups of a list kind, never cta or a link collection).
// The union forms merge every role's vocabulary for callers whose section
// declares no role.
const LIST_COLLECTION_KINDS = new Set(['collection', 'prose-units', 'ordered-steps', 'groups']);
const LIST_COLLECTION_NAMES = new Set(['items', 'steps', 'groups']);

function scalarCopyKindsForRole(role) {
  const props = typeof role === 'string' ? COMPONENT_PROPS_BY_ROLE.get(role) : undefined;
  if (!props) return null;
  const kinds = {};
  for (const [name, spec] of Object.entries(props)) {
    if (typeof spec === 'string') kinds[name] = spec;
  }
  return kinds;
}

function listCollectionPropsForRole(role) {
  const props = typeof role === 'string' ? COMPONENT_PROPS_BY_ROLE.get(role) : undefined;
  if (!props) return [];
  return Object.keys(props).filter((name) =>
    LIST_COLLECTION_NAMES.has(name)
    && props[name] !== null && typeof props[name] === 'object'
    && LIST_COLLECTION_KINDS.has(props[name].kind));
}

function unionScalarCopyKinds() {
  const kinds = {};
  for (const role of COMPONENT_PROPS_BY_ROLE.keys()) Object.assign(kinds, scalarCopyKindsForRole(role));
  return kinds;
}

function unionListCollectionProps() {
  const names = new Set();
  for (const role of COMPONENT_PROPS_BY_ROLE.keys()) {
    for (const name of listCollectionPropsForRole(role)) names.add(name);
  }
  return [...names];
}

function unionCollectionPropNames() {
  const names = new Set();
  for (const props of COMPONENT_PROPS_BY_ROLE.values()) {
    for (const [name, spec] of Object.entries(props)) {
      if (spec !== null && typeof spec === 'object') names.add(name);
    }
  }
  return [...names];
}

// Effective component-map key for thin form resolution: the base entry's
// imageVariant key when the section selects variant "image" and the base
// entry carries a nonempty imageVariant string, else the section's own
// component key. Mirrors composition-page-map-resolver.js sectionComponent
// lines 144-161 without the status findings: a needs-creation entry
// resolves the same way, so every gate and the derivation read the thin
// declaration of the entry that actually renders.
function thinFormKeyOf(section, components) {
  const component = section && typeof section.component === 'string' ? section.component : undefined;
  const entry = component !== undefined && components ? components[component] : undefined;
  return section && section.variant === 'image' && entry && typeof entry.imageVariant === 'string' && entry.imageVariant !== ''
    ? entry.imageVariant
    : component;
}

// thin_form declares when it is exactly "comp-section-note" or exactly the
// component's own map key; any other value counts as undeclared.
function thinFormDeclares(mapEntry, componentKey) {
  if (!mapEntry || typeof mapEntry !== 'object') return false;
  return mapEntry.thin_form === 'comp-section-note'
    || (typeof mapEntry.thin_form === 'string' && mapEntry.thin_form === componentKey);
}

// Framework-owned multi-word disclaimer markers (operator lock: no single-token entries;
// the fixture runner asserts every entry contains whitespace).
const DISCLAIMER_PHRASES = ['privacy policy', 'opt out', 'personal information', 'written permission'];

// Narrative string paths the purity walk inspects, per role. Role-local by design:
// vocabulary `fields` arrays include non-narrative paths (slugs, hrefs, shape enums),
// so classification lives here while the vocabulary owns path existence. New narrative
// roles must register their paths here (see section-shape-contract.ts).
const NARRATIVE_FIELD_PATHS_BY_ROLE = {
  'body-prose': ['content', 'intro', 'items[].content'],
  'section-intro': ['body'],
  'list-items': ['intro', 'content', 'items[].content'],
  'child-listing': ['intro', 'outro', 'items[].content'],
  'testimonials': ['intro', 'items[].content'],
  'office-directory': ['intro', 'outro'],
  'faq': ['outro', 'items[].answer'],
  'process-steps': ['content', 'steps[].content'],
  'related-links': ['intro'],
  'client-gallery': ['subhead', 'photos[].caption'],
  'cta': ['body', 'content'],
  'hero': ['content'],
  'callout': ['quote']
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

function splitTitleDescription(text) {
  const leadIn = text.trim().match(/^\*\*([^*]+)\*\*\s+(.+)$/);
  if (leadIn) {
    return {
      title: leadIn[1].trim(),
      description: leadIn[2].replace(/\*\*/g, '').trim(),
    };
  }
  const clean = text.replace(/\*\*/g, '').trim();
  const match = clean.match(/^([^:—]+)[:—]\s*(.+)$/);
  if (match) return { title: match[1].trim(), description: match[2].trim() };
  return { title: clean, description: '' };
}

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

// An entry without blocks holds its copy in named fields, so every ref targets
// the prop's own field. With blocks, a bare ref targets by prop kind
// (rule 9): a heading only its own field or block headings, a non-mark
// lead/prose only its own field or block content (never when two or more
// lead/prose props bare-ref the same source's blocks with no own field),
// a mark or *Text label only its own field. Fragment and @heading refs
// keep the prior field-or-ref rule. Props outside the role's scalar kinds
// keep the prior rule.
const PRE_HEADLINE_MARKS = new Set(['eyebrow', 'subhead', 'subheadline']);
function propTargetedProps(binding, inventory, role) {
  const kinds = scalarCopyKindsForRole(role);
  const fieldIds = new Set(inventory.units
    .filter((unit) => unit.localId.startsWith('field-'))
    .map((unit) => unit.id));
  const fieldTextOf = (source, prop) => {
    const unit = inventory.units.find((candidate) => candidate.id === source + '#field-' + prop);
    return unit && typeof unit.text === 'string' ? unit.text.trim() : '';
  };
  const blockSources = new Set(inventory.units
    .filter((unit) => !unit.localId.startsWith('field-'))
    .map((unit) => unit.source_ref));
  const isLeadProse = (prop) => kinds !== null && (kinds[prop] === 'lead' || kinds[prop] === 'prose')
    && !PRE_HEADLINE_MARKS.has(prop) && !/Text$/.test(prop);
  // Lead/prose props bare-refing one source's blocks with no own field:
  // none of them may take the block content.
  const multiLeadProseSources = new Set();
  if (kinds !== null) {
    const counts = new Map();
    for (const [prop, raw] of Object.entries(bindingPropsOf(binding))) {
      if (!isLeadProse(prop)) continue;
      const bound = propBinding(raw);
      if (bound.kind !== 'ref') continue;
      for (const ref of bound.refs) {
        const { source, frag, headingOnly } = parseRef(ref);
        if (frag !== null || headingOnly) continue;
        if (fieldTextOf(source, prop) !== '') continue;
        counts.set(source, (counts.get(source) || 0) + 1);
      }
    }
    for (const [source, count] of counts) if (count >= 2) multiLeadProseSources.add(source);
  }
  const props = {};
  for (const [prop, raw] of Object.entries(bindingPropsOf(binding))) {
    const bound = propBinding(raw);
    if (bound.kind !== 'ref') {
      props[prop] = raw;
      continue;
    }
    const refs = bound.refs.flatMap((ref) => {
      const { source, frag, headingOnly } = parseRef(ref);
      const fieldId = source + '#field-' + prop;
      if (headingOnly) {
        const blockHeading = inventory.units.some((unit) => unit.kind === 'heading' && !unit.localId.startsWith('field-') && unit.source_ref === source && (unit.slug === frag || unit.localId === frag));
        return [blockHeading ? ref : fieldId + '@heading'];
      }
      if (frag !== null) {
        return [!blockSources.has(source) ? fieldId : ref];
      }
      if (kinds !== null && kinds[prop] === 'heading') {
        if (fieldTextOf(source, prop) !== '') return [fieldId];
        const blockHeadings = inventory.units
          .filter((unit) => unit.kind === 'heading' && !unit.localId.startsWith('field-') && unit.source_ref === source)
          .map((unit) => source + '#' + unit.localId + '@heading');
        return blockHeadings.length > 0 ? blockHeadings : [fieldId];
      }
      if (kinds !== null && (PRE_HEADLINE_MARKS.has(prop) || (/Text$/.test(prop) && kinds[prop] !== undefined))) {
        return [fieldId];
      }
      if (isLeadProse(prop)) {
        if (fieldTextOf(source, prop) !== '' || !blockSources.has(source) || multiLeadProseSources.has(source)) {
          return [fieldId];
        }
        const blockContents = inventory.units
          .filter((unit) => unit.localId.startsWith('content-') && unit.source_ref === source)
          .map((unit) => source + '#' + unit.localId);
        return blockContents.length > 0 ? blockContents : [fieldId];
      }
      return [!blockSources.has(source) || fieldIds.has(fieldId) ? fieldId : ref];
    });
    props[prop] = { ref: refs };
  }
  return { props };
}

// Declared outside-source props: an object map prop -> producer name the
// composer writes for data a step outside the writer file fills. Mirrors the
// all-or-nothing validity rule in candidate-binding.js: malformed maps exempt
// nothing (binding-invalid owns them upstream).
function outsidePropsOf(binding) {
  const outside = binding && binding.outside;
  if (outside === null || typeof outside !== 'object' || Array.isArray(outside)) return new Set();
  if (!Object.values(outside).every((value) => typeof value === 'string' && value.trim().length > 0)) return new Set();
  return new Set(Object.keys(outside));
}

// A shown prop covers when its binding resolves to non-blank text, the same
// rule checkBinding's blank-shown uses, or when it is a bound item prop and
// the entry already holds a non-empty array under it — the same
// Array.isArray(entry[key]) presence rule check-extracted-entries' list-prop
// coverage applies (steps[], items[]). The array exemption requires the prop
// in binding.props; an unbound shown prop's entry array is stale page data and
// the prop still reports. Scalar entry fields still judge by binding
// resolution, so a non-heading field never satisfies a heading-only ref. A
// shown prop absent from binding.props resolves to nothing and is reported,
// unless declared outside or blankShownCovered holds for it
// (evidence null keeps the render-claim gate form; a populated evidence map
// swaps in writer source text).
function shownFieldErrors(section, entry, evidence, thinForm) {
  const binding = section && section.binding;
  const shown = binding && Array.isArray(binding.shown) ? binding.shown : [];
  if (shown.length === 0) return [];
  const inventory = entryInventory(section, entry);
  const role = collectionRoleOf(section);
  const targeted = propTargetedProps(binding, inventory, role);
  const { values, units } = resolvePropValues(targeted, inventory, {});
  const outside = outsidePropsOf(binding);
  const collectionProps = collectionPropNames(collectionRoleOf(section));
  return shown
    .filter((field) => !outside.has(field)
      && !(collectionProps.has(field) && thinForm)
      && !(Object.prototype.hasOwnProperty.call(targeted.props, field)
        && Array.isArray(entry[field]) && entry[field].length > 0)
      && (!Object.prototype.hasOwnProperty.call(values, field) || valueBlank(values[field]))
      && !blankShownCovered(field, {
        props: targeted.props, render: units, units: inventory, evidence, collectionProps,
        scalarCopyKinds: scalarCopyKindsForRole(role),
        listCollectionProps: listCollectionPropsForRole(role),
        unionCollectionProps: unionCollectionPropNames(),
      }))
    .map((field) => ({ role: 'shown', field }));
}

function sectionBound(section) {
  const binding = section && section.binding;
  return binding !== null && typeof binding === 'object' && !Array.isArray(binding);
}

function requiredSectionFieldErrors(section, entry, evidence, thinForm) {
  if (sectionBound(section)) return shownFieldErrors(section, entry, evidence, thinForm);
  return declaredSectionRoles(section).flatMap((role) =>
    (SECTION_REQUIRED_FIELDS_BY_ROLE.get(role) || [])
      .filter((field) => normalizeRequiredFieldValue(entry[field]).length === 0)
      .map((field) => ({ role, field }))
  ).concat(shownFieldErrors(section, entry, evidence, thinForm));
}

function validateRequiredSectionFields({ scope, page, sectionId, section, entry, strict, violations, warnings, thinForm }) {
  for (const { role, field } of requiredSectionFieldErrors(section, entry, undefined, thinForm)) {
    recordMessage(`${scope}: SECTION_FIELD_EMPTY:${page}/${sectionId}:${role}:${field}`, strict, violations, warnings);
  }
}

function propsOnlyFieldErrors(section, entry, evidence, thinForm) {
  if (sectionBound(section)) return requiredSectionFieldErrors(section, entry, evidence, thinForm);
  const errors = requiredSectionFieldErrors(section, entry, evidence, thinForm)
    .map(({ role, field }) => ({ role, field: role !== 'shown' && field === 'stats' ? 'stats (count=0)' : field }));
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

function validatePropsOnlySectionFields({ scope, page, sectionId, section, entry, strict, violations, warnings, thinForm }) {
  for (const { role, field } of propsOnlyFieldErrors(section, entry, undefined, thinForm)) {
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

function validateSectionContentPurity({ scope, page, sectionId, section, entry, strict, violations, warnings }) {
  const roles = declaredSectionRoles(section);
  for (const role of roles) {
    const narrativePaths = NARRATIVE_FIELD_PATHS_BY_ROLE[role] || [];
    for (const fieldPath of narrativePaths) {
      for (const value of narrativeValuesAtPath(entry, fieldPath)) {
        if (isFullyParenthesized(value) || containsDisclaimerPhrase(value)) {
          recordMessage(
            `${scope}: SECTION_DISCLAIMER_IN_NARRATIVE:${page}/${sectionId}:${role}:${fieldPath} — disclaimer/legal copy in a narrative field; move it to the section's "disclaimer" field (section-shape-contract.ts) or de-parenthesize genuine narrative`,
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
  splitTitleDescription,
  outsidePropsOf,
  requiredSectionFieldErrors,
  validateRequiredSectionFields,
  propsOnlyFieldErrors,
  validatePropsOnlySectionFields,
  validateSectionContentPurity,
  DISCLAIMER_PHRASES,
  NARRATIVE_FIELD_PATHS_BY_ROLE,
  FIELD_ROLES_BY_ROLE,
  COMPONENT_PROPS_BY_ROLE,
  collectionPropNames,
  collectionRoleOf,
  scalarCopyKindsForRole,
  listCollectionPropsForRole,
  unionScalarCopyKinds,
  unionListCollectionProps,
  unionCollectionPropNames,
  thinFormKeyOf,
  thinFormDeclares
};
