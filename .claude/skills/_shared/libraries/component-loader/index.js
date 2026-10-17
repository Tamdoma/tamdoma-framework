// Shared component loader for the checks that read component Props
// (check-accuracy/component-loader, #276).
//
// One state- and root-aware read serves Gate 12
// (design-create-compositions/scripts/check-candidate-bindings.js), the
// post-extraction check (dev-build-astro/scripts/check-extracted-entries.js)
// and the composition-coverage purity source
// (dev-build-astro/scripts/verify-composition-coverage.js).
//
// The component map entry's status decides whether a file is read at all:
// entries whose status is not 'matched' (inline, needs-creation, or absent)
// never touch the filesystem. A matched entry's astroComponent resolves under
// the component root its caller binds — <project>/src/components, or
// <project>/src/offers/<slug>/components for an offer build — never the map's
// own folder. A matched entry that cannot produce a parsed Props map is
// 'unreadable': no bound root, an empty astroComponent, a missing path, a
// directory, an unparseable file, or a parseable interface Props yielding no
// props. Callers report it as the named props-unavailable finding.

const fs = require('fs');
const path = require('path');
const babelParser = require('@babel/parser');

// Resolves the file a component map entry points at.
//   componentId:   comp-* map key (unused here; callers name it in findings)
//   mapEntry:      the components[componentId] object
//   componentRoot: caller-bound component root; absent means unbound
// Returns { path } | { finding: 'unreadable' } | null (no file to read).
function componentFileFor(componentId, mapEntry, componentRoot) {
  if (!mapEntry || typeof mapEntry !== 'object') return null;
  if (mapEntry.status !== 'matched') return null;
  if (typeof componentRoot !== 'string' || componentRoot.length === 0) {
    return { finding: 'unreadable' };
  }
  if (typeof mapEntry.astroComponent !== 'string' || mapEntry.astroComponent.length === 0) {
    return { finding: 'unreadable' };
  }
  const abs = path.join(componentRoot, mapEntry.astroComponent);
  let stat = null;
  try {
    stat = fs.statSync(abs);
  } catch (_) {
    stat = null;
  }
  if (stat === null || !stat.isFile()) return { finding: 'unreadable' };
  return { path: abs };
}

// --------------------------------------------------------------------------
// loadComponentProps (moved verbatim from
// design-create-compositions/scripts/lib/candidate-binding.js)
// --------------------------------------------------------------------------

const SHAPE_PRIORITY = { scalar: 1, object: 2, array: 3 };

function collectItemFields(node, itemFields) {
  const literal = node && node.type === 'TSTypeLiteral' ? node
    : (node && node.typeAnnotation && node.typeAnnotation.type === 'TSTypeLiteral'
      ? node.typeAnnotation : null);
  if (!literal) return;
  for (const member of literal.members || []) {
    if (member.type !== 'TSPropertySignature' || member.optional) continue;
    const key = member.key && (member.key.name !== undefined ? member.key.name : member.key.value);
    if (typeof key === 'string' && !itemFields.includes(key)) itemFields.push(key);
  }
}

function tsTypeShape(annotation, itemFields) {
  if (!annotation) return 'scalar';
  const node = annotation.typeAnnotation || annotation;
  switch (node.type) {
    case 'TSArrayType':
      collectItemFields(node.elementType, itemFields);
      return 'array';
    case 'TSTupleType':
      return 'array';
    case 'TSTypeLiteral':
      collectItemFields(node, itemFields);
      return 'object';
    case 'TSTypeReference': {
      const name = node.typeName && node.typeName.name;
      if (name === 'Array' || name === 'ReadonlyArray') {
        const arg = node.typeParameters && node.typeParameters.params &&
          node.typeParameters.params[0];
        if (arg) collectItemFields(arg, itemFields);
        return 'array';
      }
      return 'object';
    }
    case 'TSObjectKeyword':
      return 'object';
    case 'TSUnionType': {
      let best = 'scalar';
      for (const member of node.types) {
        const shape = tsTypeShape(member, itemFields);
        if (SHAPE_PRIORITY[shape] > SHAPE_PRIORITY[best]) best = shape;
      }
      return best;
    }
    default:
      return 'scalar';
  }
}

// Primitive TS type name for a scalar member, else null ('string' | 'number'
// | 'boolean'). Unions and literals collapse to null (kept lenient).
function tsScalarType(annotation) {
  const node = annotation && annotation.typeAnnotation ? annotation.typeAnnotation : annotation;
  if (!node) return null;
  switch (node.type) {
    case 'TSStringKeyword': return 'string';
    case 'TSNumberKeyword': return 'number';
    case 'TSBooleanKeyword': return 'boolean';
    case 'TSUnionType': {
      const kinds = new Set(node.types.map((member) => tsScalarType(member)).filter((t) => t !== null));
      return kinds.size === 1 ? [...kinds][0] : null;
    }
    default:
      return null;
  }
}

// Parses the frontmatter "interface Props". Returns {} when the source is
// parseable but declares no Props interface; returns null when the source
// cannot be parsed at all (callers treat null as unavailable, {} as a
// legitimate empty contract).
function loadComponentProps(astroSource) {
  const source = String(astroSource == null ? '' : astroSource);
  const fence = source.match(/^---\r?\n([\s\S]*?)\n---/);
  const script = fence ? fence[1] : source;
  let ast;
  try {
    ast = babelParser.parse(script, {
      sourceType: 'module',
      plugins: ['typescript'],
      allowImportExportEverywhere: true,
    });
  } catch (_) {
    return null;
  }
  const props = {};
  for (const node of ast.program.body) {
    const decl = node.type === 'ExportNamedDeclaration' && node.declaration
      ? node.declaration
      : node;
    if (decl.type !== 'TSInterfaceDeclaration' || !decl.id || decl.id.name !== 'Props') continue;
    for (const member of decl.body.body) {
      if (member.type !== 'TSPropertySignature') continue;
      const name = member.key && (member.key.name !== undefined ? member.key.name : member.key.value);
      if (typeof name !== 'string') continue;
      const itemFields = [];
      const entry = {
        required: !member.optional,
        shape: tsTypeShape(member.typeAnnotation, itemFields),
      };
      if (itemFields.length > 0) entry.itemFields = itemFields;
      entry.tsType = tsScalarType(member.typeAnnotation);
      props[name] = entry;
    }
  }
  return props;
}

// Full Props read for one map entry: state, root, resolution and parse.
// Returns { props } | { props: null } (no file contract) |
// { props: null, finding: 'unreadable' }.
function componentPropsFor(componentId, mapEntry, componentRoot) {
  const resolved = componentFileFor(componentId, mapEntry, componentRoot);
  if (resolved === null) return { props: null };
  if (resolved.finding) return { props: null, finding: resolved.finding };
  const source = fs.readFileSync(resolved.path, 'utf8');
  const loaded = loadComponentProps(source);
  if (loaded === null ||
      (Object.keys(loaded).length === 0 && /interface\s+Props\b/.test(source))) {
    return { props: null, finding: 'unreadable' };
  }
  return { props: loaded };
}

module.exports = { componentFileFor, componentPropsFor, loadComponentProps };
