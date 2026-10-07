// surfaces.mjs — minimal reader for the seeded tokens.yaml surface model.
// Parses only the semantic.colors.<scheme> shape the U6 recordings emit:
// nested maps, quoted scalars, inline comments, and one-line flow maps.
import fs from 'node:fs';

const ROLE_NAMES = ['body', 'heading', 'muted', 'link', 'inverse'];

function parseScalar(raw) {
  const value = raw.replace(/(^|\s)#.*$/, '').trim();
  if (value === '') return null;
  const quoted = /^"(.*)"$|^'(.*)'$/.exec(value);
  if (quoted) return quoted[1] ?? quoted[2];
  if (value.startsWith('{')) {
    const inner = value.slice(1, value.lastIndexOf('}'));
    const map = {};
    for (const pair of inner.split(',')) {
      const m = /^\s*([^:\s]+)\s*:\s*(.+?)\s*$/.exec(pair);
      if (m) map[m[1]] = m[2].replace(/^"(.*)"$|^'(.*)'$/, '$1');
    }
    return map;
  }
  return value;
}

// Indentation-stacked subset parser: handles the tokens.yaml shape only.
function parseYamlSubset(text) {
  const root = {};
  const stack = [{ indent: -1, value: root }];
  for (const line of text.split('\n')) {
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue;
    const indent = line.length - line.trimStart().length;
    const content = line.trim();
    const splitAt = content.indexOf(':');
    if (splitAt < 0) continue;
    const key = content.slice(0, splitAt).trim();
    const rest = content.slice(splitAt + 1);
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const parent = stack[stack.length - 1].value;
    const scalar = parseScalar(rest);
    if (scalar === null) {
      const child = {};
      parent[key] = child;
      stack.push({ indent, value: child });
    } else {
      parent[key] = scalar;
    }
  }
  return root;
}

export function readTokens(filePath) {
  const parsed = parseYamlSubset(fs.readFileSync(filePath, 'utf8'));
  const colors = parsed?.semantic?.colors;
  if (colors === undefined || typeof colors !== 'object') {
    throw new Error('tokens-parse: semantic.colors absent in ' + filePath);
  }
  return colors;
}

// Resolve a role-map reference like "text.primary" or a literal "#hex" to a color.
function resolveRole(colors, scheme, ref) {
  const parts = ref.split('.');
  let node = colors[scheme];
  for (const part of parts) {
    if (node === null || typeof node !== 'object' || !(part in node)) return null;
    node = node[part];
  }
  return typeof node === 'string' ? node : null;
}

// Per-surface foreground roles, honoring the recorded surface_foreground map.
// A role absent from the surface map falls back to the scheme's flat role
// (text.<role>, then text_on_dark.<role>) so every emitted role is defined.
export function surfaceRoles(colors, scheme, surface) {
  const map = colors[scheme]?.surface_foreground?.[surface];
  const roles = {};
  for (const role of ROLE_NAMES) {
    const ref = map && typeof map === 'object' ? map[role] : null;
    let color = typeof ref === 'string' ? resolveRole(colors, scheme, ref) : null;
    if (color === null) color = resolveRole(colors, scheme, 'text.' + role);
    if (color === null) color = resolveRole(colors, scheme, 'text_on_dark.' + role);
    if (color !== null) roles[role] = color;
  }
  return roles;
}

export function schemeSurfaceColors(colors, scheme) {
  const surfaces = colors[scheme]?.surface;
  if (surfaces === undefined || typeof surfaces !== 'object') return {};
  return surfaces;
}
