#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const skillRoot = path.resolve(__dirname, '..');
const fixtureRoot = path.join(skillRoot, 'kit', 'fixtures', 'composition-rules');
const validatorPath = path.join(skillRoot, 'subroutines', 'finalize', 'composition-validator.md');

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

function validateCtaTerminal(composition) {
  const sections = sectionsOf(composition);
  const terminal = sections.reduce((highest, section) =>
    section.order > highest.order ? section : highest,
  );
  if (terminal.conditional === true || !declaredRoles(terminal).includes('cta')) {
    return `CTA_TERMINAL_MISSING: ${pageLabel(composition)}`;
  }
  return null;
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

function validateOrphan(fixture) {
  for (const composition of Object.values(fixture.compositions)) {
    if (composition.$schema === 'template-composition-v1') {
      const mapped = new Set(
        sectionsOf(composition)
          .map((section) => section.content_mapping)
          .filter(Boolean),
      );
      for (const slug of composition.pages || []) {
        const written = (fixture.writtenSections && fixture.writtenSections[slug]) || [];
        for (const id of written) {
          if (!mapped.has(id)) {
            return `ORPHAN_SECTION: ${slug}, ${id}`;
          }
        }
      }
    } else {
      const sourced = new Set(
        sectionsOf(composition)
          .map((section) => section.content_source)
          .filter(Boolean),
      );
      const slug = customSlug(composition);
      const written = (fixture.writtenSections && fixture.writtenSections[slug]) || [];
      for (const id of written) {
        if (!sourced.has(id)) {
          return `ORPHAN_SECTION: ${slug}, ${id}`;
        }
      }
    }
  }
  return null;
}

function validateBackgroundParity(composition) {
  const sections = sectionsOf(composition);
  for (let index = 1; index < sections.length; index += 1) {
    const previous = sections[index - 1];
    const current = sections[index];
    if (previous.background && previous.background === current.background) {
      return `BACKGROUND_PARITY: ${pageLabel(composition)}, ${previous.component},${current.component}`;
    }
  }
  return null;
}

function validateCompositionRules(fixture) {
  for (const composition of Object.values(fixture.compositions)) {
    const halt = validateCtaTerminal(composition);
    if (halt) return halt;
  }

  for (const composition of Object.values(fixture.compositions)) {
    const halt = validateGeoSurface(composition);
    if (halt) return halt;
  }

  const orphanHalt = validateOrphan(fixture);
  if (orphanHalt) return orphanHalt;

  for (const composition of Object.values(fixture.compositions)) {
    const halt = validateBackgroundParity(composition);
    if (halt) return halt;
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

const validatorMarkdown = fs.readFileSync(validatorPath, 'utf8');
for (const code of [
  'CTA_TERMINAL_MISSING',
  'GEO_SURFACE_MULTIPLE',
  'ORPHAN_SECTION',
  'BACKGROUND_PARITY',
]) {
  if (collectCase(`docs: ${code} documented`, () =>
    assert(
      validatorMarkdown.includes(`HALT: ${code}`),
      `composition-validator must document ${code}`,
    ))) failures += 1;
}

for (const name of [
  'positive',
  'cta-terminal-negative',
  'conditional-cta-negative',
  'geo-surface-multiple-negative',
  'orphan-section-negative',
  'background-parity-negative',
]) {
  if (collectCase(name, () => assertFixture(name))) failures += 1;
}

if (failures > 0) {
  process.exit(1);
}

console.log('[PASS] composition rules fixtures verified');
