// Pure binding resolvers shared by the composition checks and the extraction
// gate (brief U1): given a section binding and an inventory of content units,
// resolve each `binding.props` entry to its rendered value. No filesystem,
// parser or file-local state — callers supply the inventory.
//
// The set moved here verbatim from
// design-create-compositions/scripts/lib/candidate-binding.js so
// dev-build-astro can resolve `binding.shown` coverage through the same code
// that design-create-compositions uses for its blank-shown rule.

function isHeading(unit) {
  return unit.kind === 'heading';
}

function parseRef(ref) {
  const hash = ref.indexOf('#');
  if (hash === -1) return { source: ref, frag: null };
  const frag = ref.slice(hash + 1);
  if (frag.endsWith('@heading')) {
    return { source: ref.slice(0, hash), frag: frag.slice(0, -'@heading'.length), headingOnly: true };
  }
  return { source: ref.slice(0, hash), frag };
}

// A bare "<source>" ref claims every unit of that source. A "<source>#<frag>"
// ref claims the matching unit and, for heading targets, its nested content.
// Claiming a row or one of its parts claims the row's part units.
function resolveRefTargets(ref, inventory) {
  const { source, frag, headingOnly } = parseRef(ref);
  const sourceUnits = inventory.units.filter((unit) => unit.source_ref === source);
  const withRowParts = (resolved) => {
    const ids = new Set(resolved.units.map((unit) => unit.id));
    return { ...resolved, units: [...resolved.units, ...sourceUnits.filter((unit) =>
      unit.kind === 'table-row-part' && ids.has(unit.container) && !ids.has(unit.id))] };
  };
  if (frag === null) return withRowParts({ units: sourceUnits, missing: sourceUnits.length === 0 });
  const exact = sourceUnits.filter((unit) => unit.localId === frag || unit.slug === frag);
  if (exact.length === 0) return { units: [], missing: true };
  if (headingOnly) {
    return exact.length === 1 && isHeading(exact[0])
      ? { units: exact, missing: false }
      : { units: [], missing: true };
  }
  const claimed = new Set(exact.map((unit) => unit.id));
  for (const target of exact) {
    if (!isHeading(target)) continue;
    for (const unit of sourceUnits) {
      if (unit.container === target.id) claimed.add(unit.id);
    }
  }
  return withRowParts({ units: sourceUnits.filter((unit) => claimed.has(unit.id)), missing: false });
}

// {ref: "<source>[#frag]"} or the ordered list form {ref: ["a", "b#frag"]}
// both normalize to kind 'ref' with refs[]. {literal: v} is a literal; any
// other shape is treated as a literal so misfit checks still run.
function propBinding(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if (typeof value.ref === 'string') return { kind: 'ref', refs: [value.ref] };
    if (Array.isArray(value.ref) && value.ref.length > 0 &&
        value.ref.every((entry) => typeof entry === 'string')) {
      return { kind: 'ref', refs: value.ref.slice() };
    }
    if (Object.prototype.hasOwnProperty.call(value, 'literal')) {
      return { kind: 'literal', value: value.literal };
    }
  }
  return { kind: 'literal', value };
}

function bindingPropsOf(binding) {
  return binding && binding.props && typeof binding.props === 'object' && !Array.isArray(binding.props)
    ? binding.props
    : {};
}

function valueBlank(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

// Resolved prop value for shape/blank checks. Refs produce unit text in
// ref-list order (one prop may consume several sources); array props take
// one item per claimed non-link unit, scalars join the text. dangling lists
// the ref elements that resolved to nothing.
function resolvePropValue(propSpec, bound, inventory) {
  if (bound.kind === 'literal') return { value: bound.value, units: [], dangling: [] };
  const units = [];
  const seen = new Set();
  const dangling = [];
  for (const ref of bound.refs) {
    const resolved = resolveRefTargets(ref, inventory);
    if (resolved.missing) dangling.push(ref);
    for (const unit of resolved.units) {
      if (seen.has(unit.id)) continue;
      seen.add(unit.id);
      units.push(unit);
    }
  }
  const texts = units.filter((unit) => unit.kind !== 'link').map((unit) => unit.text || '');
  const wantArray = propSpec && propSpec.shape === 'array';
  return {
    value: wantArray ? texts : texts.join('\n'),
    units,
    dangling,
  };
}

// Resolved prop values without the claim bookkeeping: values maps each
// binding prop to its resolved value (literals verbatim, refs joined in
// ref-list order per resolvePropValue), units maps it to claimed units.
// checkBinding inlines the same call for its single-pass claim tracking.
function resolvePropValues(binding, inventory, componentProps) {
  const props = componentProps && typeof componentProps === 'object' ? componentProps : {};
  const values = {};
  const units = {};
  for (const [prop, raw] of Object.entries(bindingPropsOf(binding))) {
    const resolved = resolvePropValue(props[prop], propBinding(raw), inventory);
    values[prop] = resolved.value;
    units[prop] = resolved.units;
  }
  return { values, units };
}

module.exports = {
  isHeading,
  parseRef,
  resolveRefTargets,
  propBinding,
  bindingPropsOf,
  valueBlank,
  resolvePropValue,
  resolvePropValues,
};
