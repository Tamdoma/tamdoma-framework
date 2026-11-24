#!/usr/bin/env node
/**
 * check-section-shape-membership — CLI for the finalize validator's shape
 * membership gate (Gate 4.7).
 *
 * Usage:
 *   check-section-shape-membership.js <composition file or dir> <_component-map.json>
 *
 * A directory argument reads *.json compositions under its custom/ and
 * templates/ directories; any other JSON beside them is never touched.
 * `components` is read from the component map; an absent components object
 * defers (no refusal).
 *
 * Two passes, section pass first. The section pass binds each declared role
 * to its consuming component — content_atoms[].{role, atom} when the array is
 * present, else {roles: [shape], component: section.component} — and a bound
 * entry refusing a role prints
 *   COMPONENT_SHAPE_UNDECLARED: [page]/[sectionId] shape=[declared roles] component=[component]
 *   COMPONENT_SHAPE_MISMATCH:   [page]/[sectionId] shape=[missing roles] component=[component]
 * The map sweep then checks every map entry componentRequiresShape rules
 * shape-required for a non-empty consumes_shape:
 *   COMPONENT_SHAPE_UNDECLARED: [componentId]
 *
 * Prints the first halt line and exits 1; prints a PASS line and exits 0;
 * exits 2 with usage on bad arguments.
 */

const fs = require('fs');
const path = require('path');
const { componentRequiresShape } = require(
  path.resolve(__dirname, '..', '..', '_shared', 'schemas', 'section-shape-contract.ts'),
);

const USAGE =
  'usage: check-section-shape-membership.js <composition file or dir> <_component-map.json>';

function sectionsOf(composition) {
  return composition.contentArea ? composition.contentArea.sections : composition.sections;
}

function pageLabel(composition) {
  return composition.page || composition.templateType;
}

function sectionLabel(section) {
  return section.consumer || section.content_mapping || section.content_source || `order:${section.order}`;
}

// Role -> consuming component pairs for one section. Atom mode binds each
// declared role to its own atom (never the wrapper); a section without
// content_atoms binds its shape to section.component.
function rolePairs(section) {
  if (Array.isArray(section.content_atoms)) {
    return section.content_atoms
      .filter((atom) => atom && atom.role && atom.atom)
      .map((atom) => ({ role: atom.role, component: atom.atom }));
  }
  return [{ roles: [section.shape], component: section.component }];
}

function shapeMembershipHalt(compositions, components) {
  if (!components) return null;

  // Section pass first: a bound section names its page, section id, roles and
  // consuming component, which the bare map-sweep line cannot.
  for (const composition of Object.values(compositions)) {
    for (const section of sectionsOf(composition)) {
      // Roles bound to the same component check together; role-less or
      // component-less pairs defer.
      const byComponent = new Map();
      for (const pair of rolePairs(section)) {
        const roles = (pair.roles || [pair.role]).filter(Boolean);
        if (roles.length === 0 || !pair.component) continue;
        const bound = byComponent.get(pair.component) || [];
        bound.push(...roles);
        byComponent.set(pair.component, bound);
      }
      for (const [component, roles] of byComponent) {
        const entry = components[component];
        if (!entry) continue;
        const declared = Array.isArray(entry.consumes_shape) ? entry.consumes_shape : [];
        if (declared.length === 0) {
          return `COMPONENT_SHAPE_UNDECLARED: ${pageLabel(composition)}/${sectionLabel(section)} shape=${roles.join(',')} component=${component}`;
        }
        const missing = roles.filter((role) => !declared.includes(role));
        if (missing.length > 0) {
          return `COMPONENT_SHAPE_MISMATCH: ${pageLabel(composition)}/${sectionLabel(section)} shape=${missing.join(',')} component=${component}`;
        }
      }
    }
  }

  // Map sweep second: a shape-required entry no bound section already named.
  for (const [componentId, entry] of Object.entries(components)) {
    if (componentRequiresShape(componentId, entry)) {
      const declared = Array.isArray(entry.consumes_shape) ? entry.consumes_shape : [];
      if (declared.length === 0) {
        return `COMPONENT_SHAPE_UNDECLARED: ${componentId}`;
      }
    }
  }

  return null;
}

function walkJson(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJson(full));
    else if (entry.isFile() && entry.name.endsWith('.json')) out.push(full);
  }
  return out;
}

// Compositions live under custom/ and templates/ — the loadCompositions
// contract — so companion artifacts and every other JSON beside them stay
// out of the gate.
function compositionFiles(target) {
  if (!fs.existsSync(target)) return null;
  if (fs.statSync(target).isDirectory()) {
    return ['custom', 'templates'].flatMap((folder) => {
      const dir = path.join(target, folder);
      return fs.existsSync(dir) ? walkJson(dir) : [];
    });
  }
  return [target];
}

function main() {
  const args = process.argv.slice(2);
  if (args.length !== 2) {
    console.error(USAGE);
    process.exit(2);
  }
  const [compositionTarget, componentMapPath] = args;
  const files = compositionFiles(compositionTarget);
  if (!files || !fs.existsSync(componentMapPath)) {
    console.error(USAGE);
    process.exit(2);
  }
  const compositions = {};
  for (const file of files) {
    compositions[file] = JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  const componentMap = JSON.parse(fs.readFileSync(componentMapPath, 'utf8'));
  const halt = shapeMembershipHalt(compositions, componentMap && componentMap.components);
  if (halt) {
    console.log(halt);
    process.exit(1);
  }
  console.log('PASS: shape membership');
  process.exit(0);
}

if (require.main === module) {
  main();
}

module.exports = { shapeMembershipHalt };
