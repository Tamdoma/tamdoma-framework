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
// both normalize to kind 'ref' with refs[]. {projection: "<name>"} is a
// projection: the writer fills the prop from the named page-plan projection,
// so it resolves to no writer value here. {literal: v} is a literal; any
// other shape is treated as a literal so misfit checks still run.
function propBinding(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if (typeof value.ref === 'string') return { kind: 'ref', refs: [value.ref] };
    if (Array.isArray(value.ref) && value.ref.length > 0 &&
        value.ref.every((entry) => typeof entry === 'string')) {
      return { kind: 'ref', refs: value.ref.slice() };
    }
    if (typeof value.projection === 'string') return { kind: 'projection', projection: value.projection };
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
  if (bound.kind === 'projection') return { value: undefined, units: [], dangling: [] };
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

// --------------------------------------------------------------------------
// blankShownCovered
// --------------------------------------------------------------------------

const NORM_INLINE = /!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]*)\]\(([^)]+)\)/g;
// Blocks supply their own units. The remaining envelope fields carry no copy.
const STRUCTURAL_ENTRY_KEYS = new Set(['sectionId', 'parseStatus', 'component', 'sourceRawKey', 'blocks', 'meta']);

// Rendered-copy normalization for shown-coverage compares: images and links
// collapse to alt/label, formatting markers strip, whitespace folds,
// lowercase. The same reduction check-extracted-entries' norm applies.
function normText(value) {
  return String(value)
    .replace(NORM_INLINE, (match, alt, _src, label) => (alt !== undefined ? alt : label))
    .replace(/(\*\*|__|~~|`+)/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function scalarLeaves(node, out) {
  if (node === null || node === undefined) return out;
  if (typeof node !== 'object') {
    out.push(node);
    return out;
  }
  for (const value of Array.isArray(node) ? node : Object.values(node)) {
    scalarLeaves(value, out);
  }
  return out;
}

// blankShownCovered(prop, { props, render, units, evidence, collectionProps,
// scalarCopyKinds, listCollectionProps, unionCollectionProps }) -> boolean:
// true means a blank shown prop stays covered and its blank-shown finding
// drops; false leaves the per-prop rule standing. props is the caller's
// binding prop map; render maps prop -> claimed unit ids (or unit objects),
// as a Map or plain object; units is the caller's inventory ({units:[...]} or
// the bare array). A prop needs a ref binding that can carry body text.
//
// collectionProps is an optional Set or array of the role's collection prop
// names: coverage is a scalar rule, so a judged prop in it returns false
// immediately — blank collections are valid or not by the caller's declared
// thin state, never by another prop's coverage. Callers passing no
// collectionProps behave exactly as before.
//
// Own-copy rule (order-free-claims rule 7 as corrected): when the caller
// passes scalarCopyKinds (prop name -> kind from the section role's scalar
// component_props, or the union vocabulary when no role is declared), only
// a non-mark lead/prose prop is coverable, and only by a list collection
// the role declares (listCollectionProps: items/steps/groups specs, never
// cta or a link collection) rendering non-heading units of the same writer
// source. Headings, quotes, marks (eyebrow, subhead, subheadline) and
// *Text labels are never covered. A shown prop outside the scalar kinds
// keeps legacy sibling cover only when it is a collection-prop name in the
// union vocabulary (unionCollectionProps, the section-intro items member);
// any other outside prop (title) is not covered. scalarCopyKinds null (no
// role known, no union passed) or absent keeps the legacy sibling rule:
// another ref-bound prop rendering non-heading body text of the blank
// prop's own ref sources (heading-equal text does not count).
//
// evidence null selects the render-claim form: the claimed units themselves
// carry that text. With evidence present ({sourceHeadings, bodyTexts,
// entry}), a bodyTexts Map swaps the substrate to propTexts — rendered
// entry scalar leaves plus joined top-level values, normalized — matched
// against the source's bodyTexts on normalized equality or either-way
// includes with an 8-char shorter side; bodyTexts null keeps render claims.
// Either way every H1/H2 text of each ref source must appear in propTexts:
// sourceHeadings null derives them from units (kind 'heading', level <= 2).
// In the own-copy form the list-cover render claim must hold as well, so a
// body match through a sibling scalar never covers.
function blankShownCovered(prop, options) {
  const opts = options || {};
  const collectionProps = opts.collectionProps === undefined || opts.collectionProps === null
    ? new Set()
    : new Set(opts.collectionProps);
  if (collectionProps.has(prop)) return false;
  const props = opts.props && typeof opts.props === 'object' && !Array.isArray(opts.props)
    ? opts.props
    : {};
  const bound = propBinding(props[prop]);
  if (bound.kind !== 'ref') return false;
  const refs = bound.refs.map(parseRef);
  if (refs.every(({ headingOnly }) => headingOnly)) return false;
  const unitList = Array.isArray(opts.units)
    ? opts.units
    : (opts.units && Array.isArray(opts.units.units) ? opts.units.units : []);
  const refSources = [...new Set(refs.map(({ source }) => source))];
  const ownUnits = bound.refs.flatMap((ref) => resolveRefTargets(ref, { units: unitList }).units);
  if (ownUnits.length > 0 && ownUnits.every(isHeading)) return false;

  const render = opts.render;
  const claimsOf = (name) => render instanceof Map
    ? (render.get(name) || [])
    : (render && typeof render === 'object' && !Array.isArray(render) ? (render[name] || []) : []);
  const unitById = new Map(unitList.map((unit) => [unit.id, unit]));
  const headingTextsBySource = new Map();
  const headingTextsOf = (source) => {
    if (!headingTextsBySource.has(source)) {
      headingTextsBySource.set(source, new Set(unitList
        .filter((unit) => unit.source_ref === source && isHeading(unit))
        .map((unit) => normText(unit.text || ''))));
    }
    return headingTextsBySource.get(source);
  };
  const renderClaimsCover = (onlyProps) => {
    for (const other of Object.keys(props)) {
      if (other === prop) continue;
      if (onlyProps !== undefined && !onlyProps.has(other)) continue;
      if (propBinding(props[other]).kind !== 'ref') continue;
      for (const claim of claimsOf(other)) {
        const unit = typeof claim === 'string' ? unitById.get(claim) : claim;
        if (unit === null || typeof unit !== 'object') continue;
        if (isHeading(unit) || !refSources.includes(unit.source_ref)) continue;
        const text = normText(unit.text || '');
        if (text.length === 0 || headingTextsOf(unit.source_ref).has(text)) continue;
        return true;
      }
    }
    return false;
  };

  // Own-copy form selection. kinds absent or null: legacy sibling cover.
  // kinds present: only a non-mark lead/prose prop (never a *Text label)
  // is coverable, and only by a role-declared list collection; a prop
  // outside the scalar kinds keeps legacy cover solely as a union
  // collection name.
  const PRE_HEADLINE_MARKS = new Set(['eyebrow', 'subhead', 'subheadline']);
  const scalarCopyKinds = opts.scalarCopyKinds;
  let ownCopyOnly = null;
  if (scalarCopyKinds !== undefined && scalarCopyKinds !== null) {
    const kind = scalarCopyKinds[prop];
    if (kind === undefined) {
      const unionCollectionProps = new Set(opts.unionCollectionProps || []);
      if (!unionCollectionProps.has(prop)) return false;
    } else if (kind !== 'lead' && kind !== 'prose') {
      return false;
    } else if (PRE_HEADLINE_MARKS.has(prop) || /Text$/.test(prop)) {
      return false;
    } else {
      ownCopyOnly = new Set(opts.listCollectionProps || []);
    }
  }
  const listRenderCover = () => renderClaimsCover(ownCopyOnly);

  const evidence = opts.evidence;
  if (!evidence) return ownCopyOnly === null ? renderClaimsCover() : listRenderCover();

  const propTexts = new Set();
  const entry = evidence.entry;
  if (entry !== null && typeof entry === 'object') {
    for (const [key, value] of Object.entries(entry)) {
      if (STRUCTURAL_ENTRY_KEYS.has(key)) continue;
      const leaves = scalarLeaves(value, []);
      for (const leaf of leaves) {
        const text = normText(leaf);
        if (text.length > 0) propTexts.add(text);
      }
      const joined = normText(leaves.join(' '));
      if (joined.length > 0) propTexts.add(joined);
    }
  }
  const sourceHeadingTexts = (source) => {
    const map = evidence.sourceHeadings;
    const texts = map instanceof Map
      ? (map.get(source) || [])
      : unitList
        .filter((unit) => unit.source_ref === source && isHeading(unit) && unit.level <= 2)
        .map((unit) => unit.text || '');
    return texts.map(normText).filter((text) => text.length > 0);
  };
  const headingsCovered = refSources.every((source) =>
    sourceHeadingTexts(source).every((text) => propTexts.has(text)));
  if (!headingsCovered) return false;
  if (!(evidence.bodyTexts instanceof Map)) return ownCopyOnly === null ? renderClaimsCover() : listRenderCover();
  const bodyMatch = refSources.some((source) => {
    const excluded = new Set(sourceHeadingTexts(source));
    const bodies = (evidence.bodyTexts.get(source) || [])
      .map(normText)
      .filter((text) => text.length > 0);
    return bodies.some((body) => [...propTexts].some((propText) =>
      !excluded.has(propText) &&
      (propText === body ||
        (Math.min(propText.length, body.length) >= 8 &&
          (propText.includes(body) || body.includes(propText))))));
  });
  if (ownCopyOnly === null) return bodyMatch;
  return bodyMatch && listRenderCover();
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
  STRUCTURAL_ENTRY_KEYS,
  blankShownCovered,
};
