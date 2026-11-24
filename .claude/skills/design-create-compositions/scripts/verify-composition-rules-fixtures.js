#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const skillRoot = path.resolve(__dirname, '..');
const fixtureRoot = path.join(skillRoot, 'kit', 'fixtures', 'composition-rules');
const validatorPath = path.join(skillRoot, 'subroutines', 'finalize', 'composition-validator.md');
const contentAuthorityPath = path.join(
  repoRoot,
  '.claude',
  'skills',
  'dev-build-astro',
  'scripts',
  'lib',
  'composition',
  'content-authority.js',
);
const { normalizeContentAuthority } = require(contentAuthorityPath);
const { propsOnlyFieldErrors } = require(path.join(path.dirname(contentAuthorityPath), 'section-contract.js'));
const { componentRequiresShape } = require(
  path.join(repoRoot, '.claude', 'skills', '_shared', 'schemas', 'section-shape-contract.ts'),
);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function collectCase(name, action) {
  try {
    action();
    console.log(`PASS ${name}`);
    return false;
  } catch (error) {
    console.log(`FAIL ${name} ${error instanceof Error ? error.message : String(error)}`);
    return true;
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

const GEO_PROJECTIONS = new Set(['county-grouped-cities', 'location-family-routes']);

function sectionsOf(composition) {
  return composition.contentArea ? composition.contentArea.sections : composition.sections;
}

function declaredRoles(section) {
  const roles = [];
  if (section.shape) roles.push(section.shape);
  for (const atom of section.content_atoms || []) {
    roles.push(atom.role);
  }
  return roles;
}

function pageLabel(composition) {
  return composition.page || composition.templateType;
}

function customSlug(composition) {
  const trimmed = composition.page.replace(/^\/+|\/+$/g, '');
  return trimmed === '' ? 'home' : trimmed;
}

function validateGeoSurface(composition) {
  const geoSections = sectionsOf(composition).filter(
    (section) =>
      declaredRoles(section).includes('service-area-grid') ||
      (section.dataSource && GEO_PROJECTIONS.has(section.dataSource.projection)),
  );
  if (geoSections.length > 1) {
    return `GEO_SURFACE_MULTIPLE: ${pageLabel(composition)}, ${geoSections
      .map((section) => section.component)
      .join(',')}`;
  }
  return null;
}

function validateAuthority(fixture) {
  for (const composition of Object.values(fixture.compositions)) {
    for (const section of sectionsOf(composition)) {
      try {
        normalizeContentAuthority(section);
      } catch (error) {
        const code = error && error.code ? error.code : 'CONTENT_AUTHORITY_ERROR';
        return `${code}: ${pageLabel(composition)} (${error.message})`;
      }
    }
  }
  return null;
}

function validatePropsOnly(fixture) {
  for (const composition of Object.values(fixture.compositions)) {
    for (const section of sectionsOf(composition)) {
      if (normalizeContentAuthority(section).kind !== 'props-only') continue;
      const errors = propsOnlyFieldErrors(section, section.props || {});
      if (errors.length > 0) {
        return `SECTION_FIELD_EMPTY: ${pageLabel(composition)}/${section.consumer}:${errors.map(({ role, field }) => `${role}:${field}`).join(', ')}`;
      }
    }
  }
  return null;
}

function writerSources(section) {
  const normalized = normalizeContentAuthority(section);
  return normalized.kind === 'writer' ? normalized.sources : [];
}

function validateOrphan(fixture) {
  for (const composition of Object.values(fixture.compositions)) {
    const declared = new Set(
      sectionsOf(composition).flatMap((section) => writerSources(section)),
    );
    const slugs =
      composition.$schema === 'template-composition-v1'
        ? composition.pages || []
        : [customSlug(composition)];
    for (const slug of slugs) {
      const written = (fixture.writtenSections && fixture.writtenSections[slug]) || [];
      for (const id of written) {
        if (!declared.has(id)) {
          return `ORPHAN_SECTION: ${slug}, ${id}`;
        }
      }
    }
  }
  return null;
}

function validateSourceMarkers(fixture) {
  for (const composition of Object.values(fixture.compositions)) {
    const slugs =
      composition.$schema === 'template-composition-v1'
        ? composition.pages || []
        : [customSlug(composition)];
    for (const slug of slugs) {
      const written = fixture.writtenSections && fixture.writtenSections[slug];
      if (!written) continue;
      const markers = new Set(written);
      for (const section of sectionsOf(composition)) {
        const sources = writerSources(section);
        if (section.conditional === true) {
          const present = sources.filter((id) => markers.has(id));
          if (present.length === 0) continue;
          if (present.length < sources.length) {
            const absent = sources.find((id) => !markers.has(id));
            return `UNRESOLVED_CONTENT_SOURCE: ${slug}, ${absent}`;
          }
        }
        for (const id of sources) {
          if (!markers.has(id)) {
            return `CONTENT_SOURCE_UNKNOWN: ${slug}, ${id}, order=${section.order}`;
          }
        }
      }
    }
  }
  return null;
}

function backgroundNameDeclares(value, declared) {
  const name = value.replace(/^bg-surface-/, '');
  return declared.has(name);
}

function validateBackgrounds(fixture) {
  const declared = new Set(
    fixture.declaredBackgrounds || ['base', 'card', 'elevated'],
  );
  for (const composition of Object.values(fixture.compositions)) {
    if (
      typeof composition.bodyBackground === 'string' &&
      composition.bodyBackground !== '' &&
      !backgroundNameDeclares(composition.bodyBackground, declared)
    ) {
      return `BACKGROUND_UNDECLARED: ${pageLabel(composition)}, bodyBackground ${composition.bodyBackground}`;
    }
    for (const section of sectionsOf(composition)) {
      const background = section.background;
      if (
        typeof background === 'string' &&
        background !== '' &&
        !backgroundNameDeclares(background, declared)
      ) {
        return `BACKGROUND_UNDECLARED: ${pageLabel(composition)}, ${section.component}, ${background}`;
      }
    }
  }
  return null;
}

function validatePagesRequired(composition) {
  if (composition.$schema !== 'template-composition-v1') return null;
  if (Array.isArray(composition.pages) && composition.pages.length > 0) return null;
  return `PAGES_REQUIRED: ${pageLabel(composition)}`;
}

function validateCompositionRules(fixture) {
  for (const composition of Object.values(fixture.compositions)) {
    const halt = validatePagesRequired(composition);
    if (halt) return halt;
  }

  for (const composition of Object.values(fixture.compositions)) {
    const halt = validateGeoSurface(composition);
    if (halt) return halt;
  }

  const authorityHalt = validateAuthority(fixture);
  if (authorityHalt) return authorityHalt;

  const propsHalt = validatePropsOnly(fixture);
  if (propsHalt) return propsHalt;

  const orphanHalt = validateOrphan(fixture);
  if (orphanHalt) return orphanHalt;

  const sourceHalt = validateSourceMarkers(fixture);
  if (sourceHalt) return sourceHalt;

  const backgroundHalt = validateBackgrounds(fixture);
  if (backgroundHalt) return backgroundHalt;

  const shapeHalt = validateShapeMembership(fixture);
  if (shapeHalt) return shapeHalt;

  return null;
}

function sectionLabel(section) {
  return section.consumer || section.content_mapping || section.content_source || `order:${section.order}`;
}

function validateShapeMembership(fixture) {
  // No component map in the fixture: membership cannot be resolved. In the live
  // gate the website lane always passes --component-library, and an unknown
  // component inside a resolved map is the bindings check's refusal, not this
  // one's.
  const componentMap = fixture.componentMap;
  if (!componentMap) return null;
  const components = componentMap.components || {};
  for (const [componentId, entry] of Object.entries(components)) {
    if (componentRequiresShape(componentId, entry)) {
      const declared = Array.isArray(entry.consumes_shape) ? entry.consumes_shape : [];
      if (declared.length === 0) {
        return `COMPONENT_SHAPE_UNDECLARED: ${componentId}`;
      }
    }
  }
  for (const composition of Object.values(fixture.compositions)) {
    for (const section of sectionsOf(composition)) {
      const roles = declaredRoles(section);
      if (roles.length === 0 || !section.component) continue;
      const entry = components[section.component];
      if (!entry) continue;
      const declared = Array.isArray(entry.consumes_shape) ? entry.consumes_shape : [];
      if (declared.length === 0) {
        return `COMPONENT_SHAPE_UNDECLARED: ${pageLabel(composition)}/${sectionLabel(section)} shape=${roles.join(',')} component=${section.component}`;
      }
      const missing = roles.filter((role) => !declared.includes(role));
      if (missing.length > 0) {
        return `COMPONENT_SHAPE_MISMATCH: ${pageLabel(composition)}/${sectionLabel(section)} shape=${missing.join(',')} component=${section.component}`;
      }
    }
  }
  return null;
}

function assertFixture(name) {
  const fixture = readJson(path.join(fixtureRoot, `${name}.json`));
  const halt = validateCompositionRules(fixture);

  if (fixture.expectedHalt === null) {
    assert(halt === null, `${name} should pass without halt, got ${halt}`);
    return;
  }

  assert(halt !== null, `${name} should halt with ${fixture.expectedHalt}`);
  assert(halt.startsWith(fixture.expectedHalt), `${name} should assert ${fixture.expectedHalt}, got ${halt}`);
}

let failures = 0;

if (collectCase('module: content-authority.js exists', () =>
  assert(
    fs.existsSync(contentAuthorityPath),
    `shared normalizer module must exist at ${contentAuthorityPath}`,
  ))) failures += 1;

const validatorMarkdown = fs.readFileSync(validatorPath, 'utf8');
for (const code of [
  'GEO_SURFACE_MULTIPLE',
  'ORPHAN_SECTION',
  'BACKGROUND_UNDECLARED',
  'CONTENT_AUTHORITY_AMBIGUOUS',
  'CONTENT_SOURCE_UNKNOWN',
  'COMPONENT_SHAPE_UNDECLARED',
  'COMPONENT_SHAPE_MISMATCH',
]) {
  if (collectCase(`docs: ${code} documented`, () =>
    assert(
      validatorMarkdown.includes(`HALT: ${code}`),
      `composition-validator must document ${code}`,
    ))) failures += 1;
}

if (collectCase('docs: component_library_path input documented', () =>
  assert(
    validatorMarkdown.includes('component_library_path'),
    'composition-validator must document the component_library_path input',
  ))) failures += 1;

if (collectCase('docs: --component-library passed at Gates 12 and 13', () => {
  // Counting raw occurrences proves nothing: prose mentions alone reach 2.
  // The flag must sit inside each website gate's fenced command block (the
  // blocks whose command takes <content_path>; census blocks never carry it).
  const blocks = [];
  let open = false;
  let buffer = [];
  for (const line of validatorMarkdown.split('\n')) {
    if (/^```/.test(line)) {
      if (open) blocks.push(buffer.join('\n'));
      open = !open;
      buffer = [];
      continue;
    }
    if (open) buffer.push(line);
  }
  const gateCommands = blocks
    .filter((block) => block.includes('check-candidate-bindings.js') && block.includes('<content_path>'));
  assert(gateCommands.length >= 2, `composition-validator should carry Gates 12 and 13 website commands, found ${gateCommands.length}`);
  const withFlag = gateCommands.filter((block) => block.includes('--component-library'));
  assert(withFlag.length === gateCommands.length, `composition-validator must pass --component-library in each website gate command, ${gateCommands.length - withFlag.length} missing`);
})) failures += 1;

for (const name of [
  'positive',
  'early-form-positive',
  'hero-action-positive',
  'policy-positive',
  'geo-surface-multiple-negative',
  'orphan-section-negative',
  'background-parity-negative',
  'background-component-owned-positive',
  'background-undeclared-negative',
  'multi-source-positive',
  'content-source-duplicate-negative',
  'content-source-empty-list-negative',
  'content-authority-ambiguous-negative',
  'orphan-by-removed-assignment-negative',
  'props-only-empty-negative',
  'props-only-item-field-negative',
  'pages-required-negative',
  'shown-unbound-negative',
  'shape-membership-negative',
  'shape-membership-undeclared-negative',
  'shape-membership-positive',
  'shape-membership-atom-negative',
  'shape-membership-atom-positive',
]) {
  if (collectCase(name, () => assertFixture(name))) failures += 1;
}

if (failures > 0) {
  process.exit(1);
}

console.log('[PASS] composition rules fixtures verified');

module.exports = { validateCompositionRules };
