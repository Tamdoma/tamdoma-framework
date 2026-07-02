const fs = require('fs');
const path = require('path');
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

function loadSectionRequiredFields(root) {
  const contractPath = path.join(root, '.claude', 'skills', '_shared', 'schemas', 'section-shape-contract.ts');
  const source = fs.readFileSync(contractPath, 'utf8');
  const ast = babelParser.parse(source, { sourceType: 'module', plugins: ['typescript'] });
  const requiredFieldsByRole = new Map();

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
        const role = roleProperty ? stringValue(roleProperty.value) : null;
        const requiredFields = requiredFieldsProperty ? stringArrayValue(requiredFieldsProperty.value) : null;
        if (role && requiredFields) requiredFieldsByRole.set(role, requiredFields);
      }
    }
  });

  if (requiredFieldsByRole.size === 0) {
    throw new Error(`No section-shape required_fields entries found in ${contractPath}`);
  }

  return requiredFieldsByRole;
}

const SECTION_REQUIRED_FIELDS_BY_ROLE = loadSectionRequiredFields(repoRoot);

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

function validateRequiredSectionFields({ scope, page, sectionId, section, entry, strict, violations, warnings }) {
  for (const role of declaredSectionRoles(section)) {
    const requiredFields = SECTION_REQUIRED_FIELDS_BY_ROLE.get(role) || [];
    for (const field of requiredFields) {
      if (normalizeRequiredFieldValue(entry[field]).length === 0) {
        recordMessage(`${scope}: SECTION_FIELD_EMPTY:${page}/${sectionId}:${role}:${field}`, strict, violations, warnings);
      }
    }
  }
}

module.exports = { recordMessage, declaredSectionRoles, validateRequiredSectionFields };
