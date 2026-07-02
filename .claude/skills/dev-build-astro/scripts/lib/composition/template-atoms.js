const { COMPONENT_ID_REGEX } = require('./constants.js');

const ATOM_CONDITIONS = new Set(['always', 'when_present']);
const CANONICAL_ATOM_ROLES = new Set([
  'section-intro',
  'body-prose',
  'callout',
  'list-items',
  'faq',
  'cta',
  'related-links',
  'child-listing',
  'stats',
  'process-steps',
  'hero'
]);

function validateTemplateSectionAtoms({
  templateType,
  section,
  strict,
  componentIds,
  vocabularyManifest,
  violations,
  warnings,
  atomValidation
}) {
  if (!Object.prototype.hasOwnProperty.call(section, 'content_atoms')) {
    return;
  }

  if (!Array.isArray(section.content_atoms)) {
    violations.push(`template/${templateType}: Section order=${section.order} content_atoms must be an array`);
    return;
  }

  if (section.content_atoms.length > 0) {
    atomValidation.templatesWithAtoms.add(templateType);
  }

  const sectionKey = section.content_mapping;
  const manifestEntry = sectionKey && vocabularyManifest && vocabularyManifest.sections
    ? vocabularyManifest.sections[sectionKey]
    : null;
  const manifestRoles = Array.isArray(manifestEntry && manifestEntry.roles) ? new Set(manifestEntry.roles) : new Set();

  for (let atomIndex = 0; atomIndex < section.content_atoms.length; atomIndex++) {
    const atom = section.content_atoms[atomIndex];
    const atomLabel = `template/${templateType}: Section order=${section.order} content_atoms[${atomIndex}]`;

    if (!atom || typeof atom !== 'object' || Array.isArray(atom)) {
      violations.push(`${atomLabel} must be an object`);
      continue;
    }

    if (typeof atom.role !== 'string' || atom.role.length === 0) {
      violations.push(`${atomLabel} missing valid role`);
    }

    if (!COMPONENT_ID_REGEX.test(atom.atom || '')) {
      const msg = `${atomLabel} has invalid atom ID "${atom.atom}"`;
      violations.push(msg);
      atomValidation.invalidAtomRefs.push(msg);
    } else if (componentIds && !componentIds.has(atom.atom)) {
      const msg = `${atomLabel} atom "${atom.atom}" was not found in _component-map.json`;
      violations.push(msg);
      atomValidation.invalidAtomRefs.push(msg);
    } else if (!componentIds && !atomValidation.componentMapWarnings.has(templateType)) {
      warnings.push(`template/${templateType}: _component-map.json was not available, so atom component existence could not be verified beyond comp-* format`);
      atomValidation.componentMapWarnings.add(templateType);
    }

    if (!ATOM_CONDITIONS.has(atom.condition)) {
      violations.push(`${atomLabel} has invalid condition "${atom.condition}"`);
    }

    if (typeof atom.role === 'string' && atom.role.length > 0) {
      const roleIsCanonical = CANONICAL_ATOM_ROLES.has(atom.role);
      const roleIsRegistered = manifestRoles.has(atom.role);
      if (!roleIsCanonical && vocabularyManifest && !roleIsRegistered) {
        const msg = `${atomLabel} role "${atom.role}" is not canonical and not registered in _vocabulary-manifest.json for section "${sectionKey}"`;
        atomValidation.missingRoles.push(msg);
        if (strict) violations.push(msg);
        else warnings.push(msg);
      } else if (!roleIsCanonical && !vocabularyManifest) {
        const msg = `${atomLabel} role "${atom.role}" is non-canonical and _vocabulary-manifest.json is absent, so registration could not be verified`;
        atomValidation.missingRoles.push(msg);
        warnings.push(msg);
      }
    }
  }
}

module.exports = { validateTemplateSectionAtoms };
