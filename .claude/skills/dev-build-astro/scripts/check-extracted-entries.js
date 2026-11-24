#!/usr/bin/env bun
/**
 * check-extracted-entries — post-extraction function check (agent-content-extraction D3/D4).
 *
 * Usage:
 *   check-extracted-entries.js --data <page-data.json|dir> --writer <dir>
 *     --component-map <json> --manifest <yaml>
 *     (--writer-manifest <yaml> [--secondary <file>]
 *      | --landing-census <dir> --offer-slug <slug>)
 *     [--composition <composition.json|dir>] [--log <md>]
 *     [--asset-root <dir>] [--ia <md>] [--component-root <dir>]
 *
 * --landing-census names the landing copy deliverable folder (landing-page.md,
 * disclaimer.md, privacy-policy.md, prep/section-sequence.md) and pairs with
 * --offer-slug: the shared family-membership census reader supplies the writer
 * units, their offer routes and the secondary list, replacing
 * --writer-manifest and --secondary on offer runs (landing prep writes no
 * writer manifest).
 *
 * Each manifest unit's composition resolves from the unit's own
 * context_paths row (prep names custom/<unit_id>.json or
 * templates/<family>.json there): the first .json entry that exists and
 * parses to an object holding sections or contentArea.sections wins, so one
 * command covers a manifest mixing custom and template units. The
 * --composition file-or-dir applies only to a unit whose manifest row
 * carries no context_paths key.
 *
 * Each unit's batch log resolves from unit-outcomes.json beside --manifest:
 * the union of evidence.log_path from development-data-extraction requests,
 * resolved the same repo-rooted way the outcome writer declares paths.
 * With --log, only the supplied batch log is checked.
 *
 * --secondary names a file of unit IDs, one per line (the planner
 * secondary_pages.pages list). A listed unit never reads a composition: its
 * extraction contract is the page-assembly prose wrapper — the data file
 * carries `meta` and `content` (writer markdown for `md()`). Missing data
 * yields missing-unit, a missing `content` key props-misfit, blank content
 * blank-shown, dead link targets unresolved-ref and uncovered writer units
 * printed as EVIDENCE lines; nothing in the secondary contract halts the
 * run. A unit with no composition file outside the set still halts
 * INVALID_INPUT.
 *
 * --component-root binds the component root a matched map entry's
 * astroComponent resolves under (the project's src/components, or
 * src/offers/<slug>/components for an offer build); entries whose status is
 * not 'matched' are never read, and a matched entry that is empty, missing,
 * a directory or has no bound root prints a props-unavailable finding as
 * <component>:unreadable instead of reading a file or crashing.
 *
 * For each manifest unit it rebuilds the writer-source inventory with the
 * merged candidate-binding contract, synthesizes per-prop refs by matching
 * entry values against inventory unit texts (normalized exact match for
 * atomic values, containment for prose, greedy in traversal order, numbers
 * as rendered), and calls checkBinding. Each finding names the producer
 * whose output it judges: composition bindings (design-create-compositions),
 * built component Props (dev-build-astro) or extracted data
 * (dev-extract-batch).
 * Scalar-only props pass as {literal} for Props-type, blank-shown, and CTA
 * checks. Shared-source sections collapse to one H3 slice ref when every
 * matched unit sits under one H3. Literal prop values judge by shape — a
 * path, scheme, anchor or asset name is a declared target, every other
 * string is a literal — never by prop name, so an action hook like
 * shopify-cart-add is not a link.
 *
 * Grouping rules inside one entry object: a price part certifies only with
 * its row service, a caption only with its partner image, a link only with
 * both label and href present. A writer paragraph made only of links and
 * separators certifies when each parsed link pair's label and href sit in
 * one extracted record or one embedded markdown pair.
 *
 * Coverage is audited from direct value matches (headings never emit refs,
 * so nothing is expansion-masked); checkBinding's unbound-unit findings are
 * replaced by this audit. Every unbound-unit result — from this audit, from
 * checkSecondaryUnit, or from any other caller — prints as an EVIDENCE line
 * that never counts toward the exit code; the finalize model reads it and
 * records its per-page coverage choice (finalize/coverage.md). Relations,
 * N:1, Props, blank, CTA, and ref rules come from checkBinding unchanged.
 *
 * A manifest unit with no data file, or absent from every resolved log's
 * frontmatter units[] (read via the shared log-facts reader, body ignored),
 * yields a missing-unit finding — never a self-certified pass. A missing
 * log file reports the unit missing; a malformed log halts INVALID_INPUT.
 *
 * --composition accepts one composition file (template families) or a
 * directory holding <unit_id>.json per unit (custom pages, mirroring the
 * production custom/[slug].json layout).
 *
 * Prints one line per finding:
 *   <unit_id> <consumer_id> <kind> <source_ref> <producer>
 * Exits 1 when any finding prints, else 0.
 *
 * Known limits: an H2 framing heading inside an N:1-shared source cannot be
 * certified (any non-H3 ref on a shared source trips n1-unresolved); shared
 * slices carrying price/step/caption relations of their own may add noise.
 * Fixtures keep N:1 slices to plain H3 paragraph slices.
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { normalizeContentAuthority, consumerId } = require('./lib/composition/content-authority.js');
const { buildInventory, checkBinding, checkCoverageChoices, isLandingCopyMarkdown, EXTERNAL_SCHEME, ASSET_EXT } = require('../../design-create-compositions/scripts/lib/candidate-binding.js');
const { componentPropsFor } = require('../../_shared/libraries/component-loader/index.js');
const { blankShownCovered, bindingPropsOf, propBinding } = require('../../_shared/libraries/binding-resolution/index.js');
const { componentIdOf, sectionComponent } = require('./lib/architecture/composition-page-map-resolver.js');
const { FIELD_ROLES_BY_ROLE, declaredSectionRoles, splitTitleDescription } = require('./lib/composition/section-contract.js');
const { parseLogFacts } = require('../../../hooks/infrastructure/log-facts.ts');
const { loadCensus } = require('../../_shared/scripts/family-membership.ts');
const { resolveRepoPathField } = require('../../_shared/libraries/repo-paths/index.ts');

const PRODUCER = 'dev-extract-batch';
// Findings name the producer whose artifact is wrong: composition bindings
// (design-create-compositions), built component Props (dev-build-astro) or
// extracted data (dev-extract-batch). props-misfit stays out of both sets:
// the binding call site decides its producer from the artifact the misfit
// blames (B LR1, D LR6).
const COMPOSITION_RULES = new Set(['binding-missing', 'binding-invalid', 'n1-unresolved']);
const COMPONENT_RULES = new Set(['props-unavailable']);

function producerOf(rule) {
  if (COMPOSITION_RULES.has(rule)) return 'design-create-compositions';
  if (COMPONENT_RULES.has(rule)) return 'dev-build-astro';
  return PRODUCER;
}

const MARKERS = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '..', '..', '_shared', 'constants', 'section-markers.json'), 'utf8'));
const BOUNDARY = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '..', '..', '_shared', 'constants', 'metadata-boundary.json'), 'utf8'));

const SECTION_START = new RegExp(MARKERS.pattern_regex);
const SECTION_END = /^<!-- \/section -->$/;
const MD_INLINE = /!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]*)\]\(([^)]+)\)/g;
const STRUCTURAL_SKIP = new Set(['sectionId', 'parseStatus', 'component']);
const PLACEHOLDER_TOKENS = new Set([
  'todo', 'tbd', 'xxx', 'placeholder', 'lorem', 'lorem-ipsum', 'changeme',
  'change-me', 'your-link-here', 'link-here', 'insert-link-here',
  'coming-soon', 'null', 'undefined', 'test', 'example',
]);
const PLACEHOLDER_HOSTS = new Set(['example.com', 'example.org', 'example.net']);

function halt(code, detail) {
  console.error('HALT: ' + code + ': ' + detail);
  process.exit(1);
}

function readJson(filePath, label) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    halt('INVALID_INPUT', label + ' ' + filePath + ': ' + error.message);
  }
}

function readYaml(filePath, label) {
  try {
    return yaml.load(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    halt('INVALID_INPUT', label + ' ' + filePath + ': ' + error.message);
  }
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) halt('INVALID_INPUT', 'expected --flag, got ' + key);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) halt('INVALID_INPUT', 'missing value for ' + key);
    out[key.slice(2)] = value;
    i += 1;
  }
  return out;
}

function parseFrontmatter(source) {
  const normalized = source.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines[0] !== '---') return { frontmatter: {}, body: normalized };
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end === -1) return { frontmatter: {}, body: normalized };
  const parsed = yaml.load(lines.slice(1, end).join('\n'));
  const frontmatter = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  return { frontmatter, body: lines.slice(end + 1).join('\n') };
}

function truncateAtMetadataBoundary(body) {
  const lines = body.split('\n');
  const delimiterIndex = lines.findIndex((line) => line.includes(BOUNDARY.delimiter));
  if (delimiterIndex !== -1) return lines.slice(0, delimiterIndex).join('\n');
  const fallbacks = BOUNDARY.fallback_headings.map((heading) => new RegExp(heading, 'i'));
  const fallbackIndex = lines.findIndex(
    (line) => /^##\s/.test(line.trim()) && fallbacks.some((pattern) => pattern.test(line)));
  return fallbackIndex === -1 ? body : lines.slice(0, fallbackIndex).join('\n');
}

function parseSections(body) {
  const sections = new Map();
  let currentId = null;
  let buffer = [];
  const flush = () => {
    if (currentId !== null) sections.set(currentId, buffer.join('\n'));
    buffer = [];
  };
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    const start = trimmed.match(SECTION_START);
    if (start) {
      flush();
      currentId = start[1];
      continue;
    }
    if (SECTION_END.test(trimmed)) {
      flush();
      currentId = null;
      continue;
    }
    if (currentId !== null) buffer.push(line);
  }
  flush();
  return sections;
}

function normalizeRouteValue(route) {
  let normalized = String(route).toLowerCase().split('#')[0].split('?')[0];
  if (!normalized.startsWith('/')) normalized = '/' + normalized;
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized.length === 0 ? '/' : normalized;
}

function iaRoutes(iaPath) {
  if (!iaPath || iaPath === '-' || !fs.existsSync(iaPath)) return [];
  const source = fs.readFileSync(iaPath, 'utf8');
  const out = new Set();
  for (const match of source.matchAll(/(?<![\w.])(\/[a-z0-9\-\/]*\/)\s*[|\)]/gi)) out.add(match[1]);
  for (const match of source.matchAll(/(?<![\w.])\/(?=[|\s])/g)) out.add('/');
  return [...out].map(normalizeRouteValue);
}

// ---------------------------------------------------------------------------
// value -> unit synthesis
// ---------------------------------------------------------------------------

function norm(text) {
  // Markdown values compare as rendered copy: images reduce to alt text and
  // links to labels before formatting markers strip on both sides, so a
  // cleaned value certifies its marked or linked source unit. Link relation
  // checks extract pairs from the raw value separately below.
  return String(stripInline(text)).replace(/(\*\*|__|~~|`+)/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function stripInline(text) {
  return String(text).replace(MD_INLINE, (m, alt, _u, label) => (alt !== undefined ? alt : label));
}

function sourceFitsValue(source, value) {
  return Math.min(source.length, value.length) < 4 ? source === value : value.includes(source);
}

// Field paths walk entry keys; `x[].f` matches every array element's `f`.
// Each leaf records its concrete path (x[0].f) and its wildcard path (x[].f).
function entryLeafPaths(value, key, paths) {
  const collect = (node, leafPath, vocabPath) => {
    if (node !== null && typeof node === 'object') {
      if (Array.isArray(node)) {
        for (const [index, item] of node.entries()) {
          collect(item, leafPath + '[' + index + ']', vocabPath + '[]');
        }
        return;
      }
      for (const [childKey, childValue] of Object.entries(node)) {
        collect(childValue, leafPath + '.' + childKey, vocabPath + '.' + childKey);
      }
      return;
    }
    paths.push({ path: vocabPath, leafPath, value: node });
  };
  collect(value, key, key);
  return paths;
}

// Vocabulary leaf paths (x[].f) vs entry leaf paths (x[0].f).
function isFieldPath(value, declared) {
  const normalized = value.replace(/\[\d+\]/g, '[]');
  return declared.has(value) || declared.has(normalized);
}

// Field roles for one section, merged over its declared roles (atoms else
// shape). Returns null when the section declares no known role.
function fieldRolesOf(section) {
  const roles = declaredSectionRoles(section);
  const out = new Map();
  for (const role of roles) {
    const map = FIELD_ROLES_BY_ROLE.get(role);
    if (!map) continue;
    for (const [path, kind] of map) if (!out.has(path)) out.set(path, kind);
  }
  return out;
}

// Leaf-path classification for collectValues and the literal/misfit passes:
// 'asset' | 'link' | 'structure' | 'copy' (declared or undeclared copy).
// An undeclared leaf whose value is a root-relative media file is an asset
// whatever its name (image candidates[].url); other undeclared media/target
// leaf names classify by the checkBinding prop-name rule so SectionImage
// fields and hrefs behave the same nested as top-level.
const MEDIA_LEAF = /^(media_path|mediaPath|src|image|photo|poster)$/i;
const TARGET_LEAF = /href$/i;
const MEDIA_VALUE = (value) => typeof value === 'string' &&
  /^\/(?!\/)/.test(value.trim()) && ASSET_EXT.test(value.trim());
function leafRoleOf(leafPath, path, roles, value) {
  const normalized = path.replace(/\[\d+\]/g, '[]');
  const declared = roles !== null ? roles.get(normalized) : undefined;
  if (declared) return declared;
  if (MEDIA_VALUE(value)) return 'asset';
  const leaf = leafPath.slice(leafPath.lastIndexOf('.') + 1).replace(/\[\d+\]/g, '');
  if (leaf === 'url' && roles.get(normalized.replace(/\.url$/, '.media_path')) === 'asset') return 'asset';
  if (MEDIA_LEAF.test(leaf)) return 'asset';
  if (TARGET_LEAF.test(leaf)) return 'link';
  return 'copy';
}

function collectValues(node, key, group, out, leafPath, roles, skip) {
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
    const leafPathName = leafPath === undefined ? key : leafPath;
    const role = leafRoleOf(leafPathName, leafPathName.replace(/\[\d+\]/g, '[]'), roles, node);
    // Declared asset/structure leaves are extractor-owned; media-named
    // leaves still collect so image-ref units certify against their src.
    if (skip && skip.has(role)) {
      const leaf = leafPathName.slice(leafPathName.lastIndexOf('.') + 1).replace(/\[\d+\]/g, '');
      if (!(role === 'asset' && MEDIA_LEAF.test(leaf))) return;
    }
    out.push({ key, group, raw: node, text: norm(String(node)), path: leafPathName });
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      const sub = item !== null && typeof item === 'object' && !Array.isArray(item) ? index : group;
      collectValues(item, key, sub, out,
        (leafPath === undefined ? key : leafPath) + '[' + index + ']', roles, skip);
    });
    return;
  }
  if (node !== null && typeof node === 'object') {
    for (const [childKey, value] of Object.entries(node)) {
      // Object keys carry header semantics (e.g. item {service, price} keys
      // certify a price-table header row); keys match header rows only.
      out.push({ key, group, raw: childKey, text: norm(childKey), keyValue: true });
      collectValues(value, key, group, out,
        (leafPath === undefined ? key : leafPath) + '.' + childKey, roles, skip);
    }
  }
}

function isHeading(unit) {
  return unit.kind === 'heading';
}

function h3Root(unit, byId) {
  let current = unit;
  while (current) {
    if (current.kind === 'heading' && current.level === 3) return current;
    current = current.container ? byId.get(current.container) : null;
  }
  return null;
}

function synthesize(entry, section, normalized, cons, inventory, unitsById, sharedSources) {
  const sources = normalized.kind === 'writer' ? [...normalized.sources] : [];
  const binding = {
    consumer_id: cons,
    sources,
    component: section.component,
    props: {},
    shown: section.binding && Array.isArray(section.binding.shown) ? [...section.binding.shown] : [],
    outside: section.binding && section.binding.outside !== undefined ? section.binding.outside : undefined,
  };
  const direct = new Set();
  const roles = fieldRolesOf(section);
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return { binding, direct, roles, claimedByProp: new Map() };
  if (normalized.kind !== 'writer') {
    for (const [key, value] of Object.entries(entry)) {
      if (!STRUCTURAL_SKIP.has(key)) binding.props[key] = {
        literal: MEDIA_LEAF.test(key) ? mediaBindingValue(value) : value,
      };
    }
    return { binding, direct, roles, claimedByProp: new Map() };
  }
  const candidates = inventory.units.filter((unit) => sources.includes(unit.source_ref));
  const rowsWithParts = new Set(candidates
    .filter((unit) => unit.kind === 'table-row-part')
    .map((unit) => unit.container));
  const pricePartner = new Map();
  for (const unit of candidates) {
    if (unit.kind === 'table-row-part' && unit.localId.endsWith('.price')) {
      const service = candidates.find((other) =>
        other.kind === 'table-row-part' && other.container === unit.container &&
        other.localId.endsWith('.service'));
      if (service) pricePartner.set(unit.id, service.id);
    }
  }
  const captionPartner = new Map();
  for (const relation of inventory.relations) {
    if (relation.kind === 'caption-of') captionPartner.set(relation.from, relation.to);
  }

  const values = [];
  const SKIP_ROLES = new Set(['asset', 'structure']);
  for (const [key, value] of Object.entries(entry)) {
    if (!STRUCTURAL_SKIP.has(key)) collectValues(value, key, 0, values, key, roles, SKIP_ROLES);
  }
  const matched = new Map();
  const claimedByProp = new Map(Object.entries(bindingPropsOf(section.binding))
    .filter(([, raw]) => propBinding(raw).kind === 'ref')
    .map(([prop]) => [prop, new Set()]));
  const groupOf = (key, group) => key + '#' + group;

  // Row cells match exactly (a cell word inside a long prose value must not
  // claim the row); parted rows expose no cells (parts certify instead).
  const textsOf = (unit) => {
    switch (unit.kind) {
      case 'paragraph': {
        const raw = norm(unit.text || '');
        return { fuzzy: [raw, norm(stripInline(unit.text || ''))], exact: [] };
      }
      case 'table-row':
        return rowsWithParts.has(unit.id)
          ? { fuzzy: [norm(unit.text || '')], exact: [] }
          : { fuzzy: [norm(unit.text || '')], exact: (unit.cells || []).map((cell) => norm(cell)) };
      case 'link':
        return { fuzzy: [], exact: [] };
      default:
        return { fuzzy: [norm(unit.text || '')], exact: [] };
    }
  };

  const fits = (unit, text) => {
    const candidates = textsOf(unit);
    return candidates.exact.some((candidate) => candidate === text) ||
      candidates.fuzzy.some((candidate) => sourceFitsValue(candidate, text));
  };

  // One value claims every unit it fits: content present in the entry is
  // covered even when several units share one value (e.g. an H3 kept at
  // the head of a body string). Grouping constraints still apply per unit.
  // Shown coverage also credits ref-bound props that repeat a matched unit.
  for (const item of values) {
    if (item.text.length === 0) continue;
    const propClaims = claimedByProp.get(item.key);
    for (const unit of candidates) {
      const alreadyMatched = matched.has(unit.id);
      if ((alreadyMatched && !propClaims) || unit.kind === 'link') continue;
      if (unit.kind === 'table-row' && rowsWithParts.has(unit.id)) continue;
      if (item.keyValue && (unit.kind !== 'table-row' || rowsWithParts.has(unit.id))) continue;
      if (unit.kind === 'table-row-part') {
        if (norm(unit.text || '') !== item.text) continue;
        const need = pricePartner.get(unit.id);
        if (need && (!matched.has(need) || matched.get(need).group !== groupOf(item.key, item.group))) continue;
      } else if (unit.kind === 'paragraph' && unit.caption) {
        const need = captionPartner.get(unit.id);
        if (!need || !matched.has(need) || matched.get(need).group !== groupOf(item.key, item.group)) continue;
        if (!fits(unit, item.text)) continue;
      } else if (unit.kind === 'image-ref') {
        if (norm(unit.src || '') !== item.text) continue;
      } else if (!fits(unit, item.text)) {
        continue;
      }
      if (!alreadyMatched) {
        matched.set(unit.id, { key: item.key, group: groupOf(item.key, item.group), at: values.indexOf(item) });
      }
      propClaims?.add(unit.id);
    }
  }

  // The extractor splits list lines into fields of one item. Credit that
  // item's prop even when an earlier block already claimed the whole line.
  const listProps = [...claimedByProp].filter(([key]) => Array.isArray(entry[key]));
  for (const unit of candidates) {
    if (unit.kind !== 'list') continue;
    const { title, description } = splitTitleDescription(unit.text);
    if (description.length === 0) continue;
    const titleText = norm(title);
    const descriptionText = norm(description);
    for (const [key, propClaims] of listProps) {
      const group = entry[key].findIndex((item) =>
        typeof item?.title === 'string' && typeof item.description === 'string' &&
        norm(item.title) === titleText && norm(item.description) === descriptionText);
      if (group === -1) continue;
      if (!matched.has(unit.id)) matched.set(unit.id, { key, group: groupOf(key, group) });
      propClaims.add(unit.id);
    }
  }

  // Joint coverage: a unit split across consecutive values (e.g. a bold
  // lead-in stored as a block heading plus its body, or a step stored as
  // {title, body}) certifies when their join contains its complete text.
  // Grouping-sensitive units (parts, captions, links, images, table rows)
  // never certify jointly.
  // An ordered step joins only values of one array item ({title, body}), so
  // fragments spread across items never certify a step out of order.
  const JOINABLE = new Set(['paragraph', 'heading', 'list', 'ordered-step']);
  const arrayItemOf = (leafPath) => {
    const match = String(leafPath || '').match(/^(.*\[\d+\])/);
    return match ? match[1] : null;
  };
  const contentItems = values.filter((item) => !item.keyValue);
  const stepFields = new Map();
  for (const item of contentItems) {
    const match = item.path.match(/^((.*)\[\d+\])\.(title|body)$/);
    if (!match) continue;
    const [, step, array, field] = match;
    if (!stepFields.has(step)) stepFields.set(step, { array });
    stepFields.get(step)[field] = item;
  }
  // Components render the named title before the body regardless of JSON order.
  const stepItems = contentItems.flatMap((item) => {
    const fields = stepFields.get(arrayItemOf(item.path));
    if (!fields?.title || !fields.body) return [item];
    return item === fields.title
      ? [{ ...item, text: item.text + ' ' + fields.body.text, at: values.indexOf(item) }]
      : [];
  });
  const joinTarget = (unit) => unit.kind === 'paragraph'
    ? [norm(unit.text || ''), norm(stripInline(unit.text || ''))]
    : [norm(unit.text || '')];
  for (const unit of candidates) {
    if (matched.has(unit.id) || !JOINABLE.has(unit.kind)) continue;
    if (unit.kind === 'paragraph' && unit.caption) continue;
    const targets = joinTarget(unit).filter((text) => text.length > 0);
    if (targets.length === 0) continue;
    const items = unit.kind === 'ordered-step' ? stepItems : contentItems;
    for (let start = 0; start < items.length; start += 1) {
      let window = '';
      const owner = items[start];
      const startItem = arrayItemOf(owner.path);
      for (let end = start; end < items.length; end += 1) {
        if (unit.kind === 'ordered-step' &&
            (startItem === null || arrayItemOf(items[end].path) !== startItem)) break;
        window = window.length === 0 ? items[end].text : window + ' ' + items[end].text;
        if (targets.some((target) => window.includes(target))) {
          matched.set(unit.id, { key: owner.key, group: groupOf(owner.key, owner.group), at: owner.at ?? values.indexOf(owner) });
          break;
        }
      }
      if (matched.has(unit.id)) break;
    }
  }

  // Links certify with both label and href present in entry values, either
  // split across values (structured ctaText/ctaHref props) or as an embedded
  // markdown pair inside one value (verbatim body copy). Writer-internal
  // .md hrefs normalize to the page route through routeForWriterFile.
  const valueTexts = new Set(values.map((item) => item.text));
  // Href equality is route-insensitive: '/privacy-policy/' and
  // '/privacy-policy' are one target.
  const hrefEquals = (a, b) =>
    a === b || (a.startsWith('/') && b.startsWith('/') &&
      normalizeRouteValue(a) === normalizeRouteValue(b));
  const embeddedPairs = [];
  for (const item of values) {
    const re = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;
    let match;
    const raw = String(item.raw ?? '');
    while ((match = re.exec(raw)) !== null) {
      embeddedPairs.push({ label: norm(match[1]), href: norm(routeForWriterFile(match[2])), key: item.key, group: item.group });
    }
  }
  for (const unit of candidates) {
    if (unit.kind !== 'link' || matched.has(unit.id)) continue;
    const label = norm(unit.text || '');
    const href = norm(unit.href || '');
    const pairHit = embeddedPairs.some((pair) =>
      sourceFitsValue(label, pair.label) && hrefEquals(pair.href, href));
    const labelHit = [...valueTexts].some((text) => sourceFitsValue(label, text));
    const hrefHit = [...valueTexts].some((text) => hrefEquals(text, href));
    if (pairHit || (labelHit && hrefHit)) {
      const owner = values.find((item) => sourceFitsValue(label, item.text));
      matched.set(unit.id, { key: owner ? owner.key : '', group: '' });
    }
  }

  // A writer paragraph made only of markdown links and separators certifies
  // when every parsed link pair's label and href sit together in one
  // extracted record — the leaf-path record prefix (links[0].label and
  // links[0].href belong to links[0]; a leaf without a dot is its own
  // record) holding the label in one leaf and the href in another — or in
  // one embedded markdown pair. Crossed records and stray label/href text
  // do not certify.
  const LINK_PARA_SEP = /^[\s·•|\/,;\-–—]*$/;
  const byRecord = new Map();
  for (const item of values) {
    if (typeof item.path !== 'string') continue;
    const dot = item.path.lastIndexOf('.');
    const record = dot === -1 ? item.path : item.path.slice(0, dot);
    if (!byRecord.has(record)) byRecord.set(record, []);
    byRecord.get(record).push(item);
  }
  for (const unit of candidates) {
    if (unit.kind !== 'paragraph' || unit.caption || matched.has(unit.id)) continue;
    const text = String(unit.text || '');
    const re = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;
    const pairs = [...text.matchAll(re)].map((m) =>
      ({ label: norm(m[1]), href: norm(routeForWriterFile(m[2])) }));
    if (pairs.length === 0) continue;
    if (!LINK_PARA_SEP.test(text.replace(re, ' '))) continue;
    let owner = null;
    const ok = pairs.every((pair) => {
      const record = [...byRecord.values()].find((items) =>
        items.some((labelItem) => sourceFitsValue(pair.label, labelItem.text) &&
          items.some((item) => item !== labelItem && hrefEquals(item.text, pair.href))));
      if (record) {
        owner = owner || record[0];
        return true;
      }
      const embedded = embeddedPairs.find((ep) =>
        sourceFitsValue(pair.label, ep.label) && hrefEquals(ep.href, pair.href));
      if (embedded) {
        owner = owner || embedded;
        return true;
      }
      return false;
    });
    if (ok) matched.set(unit.id, { key: owner ? owner.key : '', group: '' });
  }

  for (const id of matched.keys()) direct.add(id);

  const stepRecords = [...stepFields.values()];
  const crossedStepIds = candidates
    .filter((unit) => unit.kind === 'ordered-step' && !direct.has(unit.id))
    .filter((unit) => {
      const text = norm(unit.text);
      return stepRecords.some((step) => {
        if (!step.title?.text || !text.startsWith(step.title.text + ' ')) return false;
        const body = text.slice(step.title.text.length + 1);
        return stepRecords.some((other) =>
          other !== step && other.array === step.array && other.body?.text === body);
      });
    })
    .map((unit) => unit.id);

  // Refs per key, excluding headings: a heading ref would expansion-claim its
  // nested units and mask drops, so headings certify through the audit below.
  // Units order by the value that claimed them, so ordered steps claimed in
  // different passes keep document order; links claim no value position.
  const byKey = new Map();
  const valueAt = ([, info]) => (typeof info.at === 'number' ? info.at : values.length);
  for (const [id, info] of [...matched].sort((a, b) => valueAt(a) - valueAt(b))) {
    if (isHeading(unitsById.get(id))) continue;
    if (!byKey.has(info.key)) byKey.set(info.key, []);
    byKey.get(info.key).push(id);
  }

  const collapseToSlice = sharedSources.size > 0 && matched.size > 0 &&
    [...matched.keys()].every((id) => h3Root(unitsById.get(id), unitsById) !== null) &&
    new Set([...matched.keys()].map((id) => {
      const root = h3Root(unitsById.get(id), unitsById);
      return root.source_ref + '#' + root.id;
    })).size === 1;
  // A slice ref expands in writer order. Keep the extracted order for the relation check.
  const orderedStepUnits = collapseToSlice
    ? [...byKey.values()].map((ids) => ids.map((id) => unitsById.get(id)))
    : undefined;
  if (collapseToSlice) {
    const root = h3Root(unitsById.get([...matched.keys()][0]), unitsById);
    const slice = root.source_ref + '#' + (root.slug || root.localId);
    const firstKey = [...byKey.keys()][0];
    for (const key of byKey.keys()) byKey.delete(key);
    if (firstKey !== undefined) byKey.set(firstKey, [slice]);
  }

  for (const [key, value] of Object.entries(entry)) {
    if (STRUCTURAL_SKIP.has(key)) continue;
    if (byKey.has(key)) {
      const refs = byKey.get(key).map((id) => {
        if (id.includes('#')) return id;
        const unit = unitsById.get(id);
        return unit.source_ref + '#' + unit.localId;
      });
      binding.props[key] = { ref: refs.length === 1 ? refs[0] : refs };
    } else {
      binding.props[key] = { literal: MEDIA_LEAF.test(key) ? mediaBindingValue(value) : value };
    }
  }
  for (const [id, info] of matched) {
    claimedByProp.get(info.key)?.add(id);
  }
  return { binding, direct, roles, claimedByProp, orderedStepUnits, crossedStepIds };
}

// Coverage audit over direct matches. Mirrors checkBinding's unbound-unit
// shape: a row whose parts all matched counts as matched; a unit whose
// container is itself uncovered is skipped (the container reports instead);
// units checkBinding already flagged broken are skipped.
function auditCoverage(mySources, unitsById, direct, siblingDirect, brokenTargets) {
  const covered = new Map();
  const isCovered = (id) => {
    if (covered.has(id)) return covered.get(id);
    const unit = unitsById.get(id);
    let result = direct.has(id) || siblingDirect.has(id);
    if (!result && unit && unit.kind === 'table-row') {
      const parts = [...unitsById.values()].filter((other) =>
        other.kind === 'table-row-part' && other.container === id);
      if (parts.length > 0) result = parts.every((part) => direct.has(part.id) || siblingDirect.has(part.id));
    }
    covered.set(id, result);
    return result;
  };
  const gaps = [];
  for (const unit of unitsById.values()) {
    if (!mySources.includes(unit.source_ref)) continue;
    if (unit.role === 'label') continue;
    if (isCovered(unit.id) || brokenTargets.has(unit.id)) continue;
    if (unit.container && unitsById.get(unit.container).role !== 'label' && !isCovered(unit.container)) continue;
    if (unit.kind === 'table-row' && [...unitsById.values()].some((other) =>
      other.kind === 'table-row-part' && other.container === unit.id && brokenTargets.has(other.id))) continue;
    gaps.push(unit.id);
  }
  return gaps;
}

function compositionSections(compositionPath) {
  const composition = readJson(compositionPath, 'composition');
  const sections = composition.contentArea && Array.isArray(composition.contentArea.sections)
    ? composition.contentArea.sections
    : (Array.isArray(composition.sections) ? composition.sections : []);
  if (sections.length === 0) halt('INVALID_INPUT', compositionPath + ': no sections');
  return { composition, sections };
}

// Writer-internal .md hrefs normalize to the page route the writer
// manifest gives the linked file (privacy-policy.md -> /privacy-policy/);
// unmapped files keep the raw value. Bound at unit scope by makeRouteFor.
let routeForWriterFile = (href) => href;
function makeRouteFor(writerUnits) {
  const byFile = new Map();
  for (const unit of writerUnits) {
    if (typeof unit.path !== 'string') continue;
    const stem = path.basename(unit.path).replace(/\.md$/, '');
    if (!byFile.has(stem)) byFile.set(stem, normalizeRouteValue(unit.route || stem));
  }
  return (href) => {
    const text = String(href).trim();
    const match = text.match(/^\.\/?([^/]+)\.md$/) || text.match(/^([^/#?]+)\.md$/);
    if (!match) return text;
    return byFile.get(match[1]) || '/' + match[1] + '/';
  };
}

// Project canonical SectionImage objects onto their src and published URLs
// onto the project-public paths understood by the shared binding reader.
function mediaBindingValue(value) {
  const src = value !== null && typeof value === 'object' && !Array.isArray(value) ? value.src : value;
  if (typeof src !== 'string') return src;
  const text = src.trim();
  return text.startsWith('/') && !text.startsWith('//') &&
    !text.startsWith('/.spec/') && !text.startsWith('/public/')
    ? '/public' + text : text;
}

// Verdict helpers retain the shared target rules and resolve published
// media under the project's public root.
function leafMediaResolves(value, assetRoot) {
  const text = String(mediaBindingValue(value)).trim();
  if (/^(javascript|data):/i.test(text) || /(^|\/)\.\.(\/|$)/.test(text) || /^\/\//.test(text) || text.includes('\\')) return false;
  if (!text.startsWith('/.spec/') && !text.startsWith('/public/')) return false;
  return typeof assetRoot === 'string' && assetRoot.length > 0
    ? fs.existsSync(path.join(assetRoot, text))
    : true;
}

function leafTargetVerdict(value, routes) {
  const text = String(value).trim();
  if (/^(javascript|data):/i.test(text) || /(^|\/)\.\.(\/|$)/.test(text) || /^\/\//.test(text)) return 'bad';
  if (/^https?:\/\//i.test(text)) return URL.canParse(text) ? 'ok' : 'bad';
  if (/^(tel|mailto|sms):\S+$/i.test(text)) return 'ok';
  let bare = text.startsWith('#') ? text.slice(1) : text;
  bare = bare.replace(/^(mailto|tel|sms|fax):/i, '');
  if (text === '#' || PLACEHOLDER_TOKENS.has(bare.toLowerCase())) return 'placeholder';
  const hostMatch = bare.toLowerCase().match(/^(?:[a-z][a-z0-9+.-]*:\/\/)?([^/:?#\s]+)/);
  if (hostMatch && PLACEHOLDER_HOSTS.has(hostMatch[1].replace(/^www\./, ''))) return 'placeholder';
  if (EXTERNAL_SCHEME.test(text)) return 'bad';
  const hash = text.indexOf('#');
  const base = hash === -1 ? text : text.slice(0, hash);
  if (base.length > 0) {
    if (!base.startsWith('/')) return 'bad';
    if (!routes.has(normalizeRouteValue(base))) return 'bad';
    return 'ok';
  }
  return hash !== -1 && text.slice(hash + 1).length > 0 ? 'ok' : 'bad';
}

// Scalar leaf targets under array items are outside checkBinding's
// per-prop object walk; classify them by field role/leaf name and run the
// same verdicts checkBinding applies to literal props. Top-level leaves
// stay with the literal pass so nothing reports twice.
function checkLeafTargets(entry, roles, routes, assetRoot, report, cons) {
  const paths = [];
  for (const [key, value] of Object.entries(entry)) {
    if (!STRUCTURAL_SKIP.has(key)) entryLeafPaths(value, key, paths);
  }
  for (const { path: vocabPath, leafPath, value } of paths) {
    if (typeof value !== 'string') continue;
    if (!/\[\d+\]/.test(leafPath)) continue;
    const leaf = leafPath.slice(leafPath.lastIndexOf('.') + 1).replace(/\[\d+\]/g, '');
    const role = leafRoleOf(leafPath, vocabPath, roles, value);
    if (role === 'asset' || MEDIA_LEAF.test(leaf) || /^\/(?:\.spec|public)\//.test(value.trim())) {
      // Media-named leaves check every value; other declared asset leaves
      // (slot, source) check only values that look like paths.
      const pathLike = /^\.?\.?\//.test(value.trim());
      if ((MEDIA_LEAF.test(leaf) || leaf === 'url' || pathLike) && !leafMediaResolves(value, assetRoot)) {
        report(cons, 'unresolved-ref', leafPath + '=' + value);
      }
      continue;
    }
    if (role === 'link' || TARGET_LEAF.test(leaf) ||
        (roles.get(vocabPath) !== 'copy' && (/^(\/|\.\.?\/|#)/.test(value.trim()) ||
          EXTERNAL_SCHEME.test(value.trim()) ||
          ASSET_EXT.test(value.trim())))) {
      const verdict = leafTargetVerdict(value, routes);
      if (verdict === 'placeholder') report(cons, 'placeholder-target', leafPath + '=' + value);
      else if (verdict === 'bad') report(cons, 'unresolved-ref', leafPath + '=' + value);
      continue;
    }
  }
}

// The secondary extraction contract (page-assembly's prose wrapper): the
// data file carries meta + content markdown; the writer body is the whole
// inventory. Findings never halt.
function checkSecondaryUnit(unit, dataDir, singleFile, writerRaw, body, routes, assetRoot, report) {
  let dataFile = null;
  if (singleFile) {
    dataFile = singleFile;
  } else if (typeof unit.path === 'string') {
    for (const candidate of [path.join(dataDir, unit.path), path.join(dataDir, path.basename(unit.path))]) {
      if (fs.existsSync(candidate)) {
        dataFile = candidate;
        break;
      }
    }
  }
  if (!dataFile) {
    report(unit.unit_id, '', 'missing-unit', typeof unit.path === 'string' ? unit.path : '(no path)');
    return;
  }
  const pageData = readJson(dataFile, 'page-data');
  const content = pageData !== null && typeof pageData === 'object' && !Array.isArray(pageData)
    ? pageData.content : undefined;
  if (content === undefined) {
    report(unit.unit_id, '', 'props-misfit', 'content');
    return;
  }
  if (typeof content !== 'string' || norm(content).length === 0) {
    report(unit.unit_id, '', 'blank-shown', 'content');
    return;
  }
  const meta = pageData.meta;
  if (meta === null || typeof meta !== 'object' || Array.isArray(meta) || typeof meta.title !== 'string') {
    report(unit.unit_id, '', 'props-misfit', 'meta.title');
  } else if (norm(meta.title).length === 0) {
    report(unit.unit_id, '', 'blank-shown', 'meta.title');
  }
  const inventory = buildInventory([{ id: unit.unit_id, markdown: body,
    landingCopy: isLandingCopyMarkdown(writerRaw) }]);
  const contentNorm = norm(content);
  const covered = new Set();
  for (const inv of inventory.units) {
    if (inv.role === 'label') continue;
    const present = inv.kind === 'image-ref'
      ? content.includes(inv.src || '')
      : inv.kind === 'link'
        ? contentNorm.includes(norm(inv.text || ''))
        : contentNorm.includes(norm(inv.text || ''));
    if (!present) {
      report(unit.unit_id, '', 'unbound-unit', inv.id);
      continue;
    }
    covered.add(inv.id);
  }
  for (const relation of inventory.relations) {
    if (relation.kind !== 'link-target' || !covered.has(relation.from)) continue;
    const target = routeForWriterFile(relation.to);
    const verdict = leafTargetVerdict(target, routes);
    if (verdict === 'placeholder') {
      report(unit.unit_id, '', 'placeholder-target', relation.from + ' -> ' + target);
    } else if (verdict === 'bad') {
      report(unit.unit_id, '', 'unresolved-ref', relation.from + ' -> ' + target);
    }
  }
}

// ---------------------------------------------------------------------------

function main() {
  const args = parseArgs(process.argv.slice(2));
  for (const key of ['data', 'writer', 'component-map', 'manifest']) {
    if (!args[key]) halt('INVALID_INPUT', 'missing --' + key);
  }
  const censusMode = typeof args['landing-census'] === 'string';
  if (censusMode) {
    if (!args['offer-slug']) halt('INVALID_INPUT', '--landing-census requires --offer-slug');
    if (args['writer-manifest']) {
      halt('INVALID_INPUT', '--landing-census replaces --writer-manifest; pass one');
    }
  } else if (!args['writer-manifest']) {
    halt('INVALID_INPUT', 'missing --writer-manifest');
  }
  const dataStat = fs.existsSync(args.data) ? fs.statSync(args.data) : null;
  if (!dataStat) halt('INVALID_INPUT', '--data not found: ' + args.data);
  const dataDir = dataStat.isDirectory() ? args.data : path.dirname(args.data);
  const singleFile = dataStat.isDirectory() ? null : path.resolve(args.data);

  const compositionDir = typeof args.composition === 'string'
    ? (fs.existsSync(args.composition)
      ? (fs.statSync(args.composition).isDirectory() ? args.composition : null)
      : halt('INVALID_INPUT', '--composition not found: ' + args.composition))
    : null;
  const componentMap = readJson(args['component-map'], 'component-map');
  const dispatchManifest = readYaml(args.manifest, 'manifest');
  const secondaryUnits = new Set();
  let writerUnits;
  if (censusMode) {
    // The shared census reader supplies writer units, their offer routes and
    // the secondary list; landing prep writes no writer manifest.
    let census;
    try {
      census = loadCensus(args['landing-census'], args['offer-slug']);
    } catch (error) {
      halt('INVALID_INPUT', args['landing-census'] + ': ' +
        (error instanceof Error ? error.message : String(error)));
    }
    writerUnits = census.manifest.units;
    for (const id of census.secondaryUnitIds) secondaryUnits.add(id);
  } else {
    const writerManifest = readYaml(args['writer-manifest'], 'writer-manifest');
    writerUnits = Array.isArray(writerManifest.units) ? writerManifest.units : [];
    if (typeof args.secondary === 'string') {
      if (!fs.existsSync(args.secondary)) halt('INVALID_INPUT', '--secondary not found: ' + args.secondary);
      for (const line of fs.readFileSync(args.secondary, 'utf8').split('\n')) {
        const id = line.trim();
        if (id.length > 0 && !id.startsWith('#')) secondaryUnits.add(id);
      }
    }
  }
  // --component-root binds the root astroComponent resolves under (the
  // project's src/components, or src/offers/<slug>/components for an offer
  // build). The map's own folder is never a component root; a matched entry
  // with no bound root reports props-unavailable instead of guessing.
  const componentRoot = args['component-root'];
  const components = componentMap && typeof componentMap === 'object' && componentMap.components
    ? componentMap.components
    : (componentMap || {});

  const manifestUnits = Array.isArray(dispatchManifest.units) ? dispatchManifest.units : [];
  if (manifestUnits.length === 0) halt('INVALID_INPUT', args.manifest + ': no units');
  const writerById = new Map(writerUnits.map((unit) => [unit.unit_id, unit]));
  routeForWriterFile = makeRouteFor(writerUnits);
  // Every manifest unit's route joins the target set so cross-page links
  // resolve without an IA entry.
  const allRoutes = new Set();
  for (const unit of manifestUnits) allRoutes.add(normalizeRouteValue(unit.unit_id));
  for (const unit of writerUnits) {
    if (typeof unit.route === 'string') allRoutes.add(normalizeRouteValue(unit.route));
  }

  const findings = [];
  const report = (unitId, consumer, kind, sourceRef, producer = producerOf(kind)) => {
    findings.push({ unit_id: unitId, consumer_id: consumer, kind, source_ref: sourceRef, producer });
  };

  // Log-facts gate: every dispatched unit must appear in a worker log.
  // Logs resolve per unit from unit-outcomes.json beside the manifest
  // (evidence.log_path, union over extraction requests).
  const manifestDir = path.dirname(path.resolve(args.manifest));
  const outcomeLogsByUnit = new Map();
  const outcomesPath = path.join(manifestDir, 'unit-outcomes.json');
  if (args.log === undefined && fs.existsSync(outcomesPath)) {
    const outcomes = readJson(outcomesPath, 'unit-outcomes');
    const requests = outcomes && typeof outcomes === 'object' ? outcomes.requests : null;
    if (requests && typeof requests === 'object') {
      for (const request of Object.values(requests)) {
        const units = request && request.phase === 'development-data-extraction' ? request.units : null;
        if (!units || typeof units !== 'object') continue;
        for (const [unitId, record] of Object.entries(units)) {
          const logPath = record && record.evidence && typeof record.evidence.log_path === 'string'
            ? record.evidence.log_path
            : null;
          if (logPath === null) continue;
          if (!outcomeLogsByUnit.has(unitId)) outcomeLogsByUnit.set(unitId, []);
          const resolved = resolveRepoPathField(logPath);
          if (!outcomeLogsByUnit.get(unitId).includes(resolved)) {
            outcomeLogsByUnit.get(unitId).push(resolved);
          }
        }
      }
    }
  }
  const logFactsCache = new Map();
  const unitLogVerdict = (unitId) => {
    const logs = args.log === undefined ? (outcomeLogsByUnit.get(unitId) || []) : [args.log];
    if (logs.length === 0) return { logged: false, ref: 'log:no-outcome-record' };
    for (const logPath of logs) {
      if (!fs.existsSync(logPath)) continue;
      if (!logFactsCache.has(logPath)) {
        try {
          logFactsCache.set(logPath,
            new Set(parseLogFacts(fs.readFileSync(logPath, 'utf8'), null).units
              .map((entry) => entry.unit_id)));
        } catch (error) {
          halt('INVALID_INPUT', logPath + ': ' + error.message);
        }
      }
      if (logFactsCache.get(logPath).has(unitId)) return { logged: true };
    }
    const first = logs[0];
    return {
      logged: false,
      ref: fs.existsSync(first) ? 'log:' + path.basename(first) : 'log:missing',
    };
  };
  for (const unit of manifestUnits) {
    const verdict = unitLogVerdict(unit.unit_id);
    if (!verdict.logged) report(unit.unit_id, '', 'missing-unit', verdict.ref);
  }

  const normalizeSections = (sections, compositionPath) => sections.map((section, index) => {
    let normalized = null;
    let cons = null;
    try {
      normalized = normalizeContentAuthority(section);
      cons = consumerId(section, normalized);
    } catch (error) {
      halt('INVALID_INPUT', compositionPath + ' section order=' +
        (section.order !== undefined ? section.order : index + 1) + ': ' + error.message);
    }
    const resolvedEntry = typeof section.component === 'string'
      ? sectionComponent(section.component, section, components) : null;
    // A resolver finding names the resolved id; the loader reports that entry.
    const mapEntry = resolvedEntry && resolvedEntry.finding
      ? components[resolvedEntry.component] : resolvedEntry;
    const loadedEntry = componentPropsFor(section.component, mapEntry, componentRoot);
    const componentProps = loadedEntry.props || {};
    const unreadableComponent = loadedEntry.finding === 'unreadable' ? componentIdOf(mapEntry, components) : null;
    return {
      section, normalized, cons, componentProps, unreadableComponent,
      authority: {
        consumerId: cons,
        component: typeof section.component === 'string' ? section.component : undefined,
        sources: normalized.kind === 'writer' ? normalized.sources : [],
      },
    };
  });

  const writerSource = censusMode ? args['landing-census'] : args['writer-manifest'];
  for (const unit of manifestUnits) {
    const writerUnit = writerById.get(unit.unit_id);
    if (!writerUnit || typeof writerUnit.path !== 'string') {
      halt('INVALID_INPUT', writerSource + ': no path for unit ' + unit.unit_id);
    }
    const writerFile = path.join(args.writer, writerUnit.path);
    if (!fs.existsSync(writerFile)) {
      halt('INVALID_INPUT', 'writer page not found at ' + writerFile);
    }
    const writerRaw = fs.readFileSync(writerFile, 'utf8');
    const { frontmatter, body } = parseFrontmatter(writerRaw);
    const routes = [...allRoutes, ...(typeof frontmatter.route === 'string'
      ? [normalizeRouteValue(frontmatter.route)] : []), ...iaRoutes(args.ia)];
    const pageArg = { slug: unit.unit_id, routes };

    // Secondary units check against their own extraction contract: the data
    // file carries {meta, content} and content renders the writer markdown
    // (page-assembly's prose wrapper). No composition is read and nothing
    // here halts the run.
    if (secondaryUnits.has(unit.unit_id)) {
      checkSecondaryUnit(unit, dataDir, singleFile, writerRaw, body,
        new Set(routes), args['asset-root'],
        (unitId, cons, kind, target) => report(unitId, cons, kind, target, PRODUCER));
      continue;
    }

    // The manifest row's context_paths names the unit's own composition
    // (custom/<unit_id>.json or templates/<family>.json); --composition
    // applies only to a row without the key.
    let compositionPath;
    if (Array.isArray(unit.context_paths)) {
      compositionPath = unit.context_paths
        .filter((entry) => typeof entry === 'string' && entry.endsWith('.json'))
        .map((entry) => resolveRepoPathField(entry))
        .find((filePath) => {
          if (!fs.existsSync(filePath)) return false;
          try {
            const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            return parsed !== null && typeof parsed === 'object' &&
              (Array.isArray(parsed.sections) ||
                (parsed.contentArea && Array.isArray(parsed.contentArea.sections)));
          } catch (error) {
            return false;
          }
        });
      if (compositionPath === undefined) {
        halt('INVALID_INPUT', unit.unit_id + ': context_paths names no composition');
      }
    } else {
      if (args.composition === undefined) {
        halt('INVALID_INPUT', unit.unit_id + ': no context_paths and no --composition');
      }
      compositionPath = compositionDir !== null
        ? path.join(compositionDir, unit.unit_id + '.json')
        : args.composition;
      if (compositionDir !== null && !fs.existsSync(compositionPath)) {
        halt('INVALID_INPUT', compositionPath + ': no composition for unit ' + unit.unit_id);
      }
    }
    const unitComposition = compositionSections(compositionPath);
    const composition = unitComposition.composition;
    const normalizedSections = normalizeSections(unitComposition.sections, compositionPath);
    const pageSections = parseSections(truncateAtMetadataBoundary(body));
    const landingCopy = isLandingCopyMarkdown(writerRaw);
    const inventory = buildInventory(
      [...pageSections.entries()].map(([id, markdown]) => ({ id, markdown, landingCopy })));
    // Writer .md hrefs resolve to the manifest route map on both the unit
    // and the relation side so link certification and link-target verdicts
    // see the same normalized target.
    for (const inv of inventory.units) {
      if (inv.kind === 'link' && typeof inv.href === 'string') inv.href = routeForWriterFile(inv.href);
    }
    for (const relation of inventory.relations) {
      if (relation.kind === 'link-target' && typeof relation.to === 'string') {
        relation.to = routeForWriterFile(relation.to);
      }
    }
    const unitsById = new Map(inventory.units.map((unit) => [unit.id, unit]));

    const active = normalizedSections.filter((entry) => {
      if (!entry.normalized || entry.normalized.kind !== 'writer') return true;
      if (entry.section.conditional !== true) return true;
      return entry.normalized.sources.some((source) => pageSections.has(source));
    });

    let dataFile = null;
    if (singleFile) {
      dataFile = singleFile;
    } else if (typeof unit.path === 'string') {
      for (const candidate of [path.join(dataDir, unit.path), path.join(dataDir, path.basename(unit.path))]) {
        if (fs.existsSync(candidate)) {
          dataFile = candidate;
          break;
        }
      }
    }
    if (!dataFile) {
      report(unit.unit_id, '', 'missing-unit', typeof unit.path === 'string' ? unit.path : '(no path)');
      continue;
    }
    const pageData = readJson(dataFile, 'page-data');
    // composition-v1 (custom/landing) wraps entries in sections; script-derived
    // template data (pageType TEMPLATE, plan D9) uses the same envelope; older
    // template files stay flat-keyed.
    const pageEntries = composition.$schema === 'composition-v1' || pageData.pageType === 'TEMPLATE'
      ? pageData.sections
      : pageData;
    if (pageEntries === null || typeof pageEntries !== 'object' || Array.isArray(pageEntries)) {
      halt('INVALID_INPUT', dataFile + ': not a page-data entry map');
    }

    const sharedOf = (entry) => entry.normalized.kind === 'writer'
      ? entry.normalized.sources.filter((source) => active.some((other) => other !== entry &&
          other.normalized && other.normalized.kind === 'writer' &&
          other.normalized.sources.includes(source)))
      : [];
    const synthesized = active.map((entry) => ({
      entry,
      ...synthesize(pageEntries[entry.cons], entry.section, entry.normalized,
        entry.cons, inventory, unitsById, new Set(sharedOf(entry))),
    }));

    for (const current of synthesized) {
      const { entry, binding, direct } = current;
      if (entry.unreadableComponent !== null) {
        report(unit.unit_id, entry.cons, 'props-unavailable',
          entry.unreadableComponent + ':unreadable');
      }
      if (!entry.section.binding || typeof entry.section.binding !== 'object') {
        report(unit.unit_id, entry.cons, 'binding-missing', String(entry.section.component));
        continue;
      }
      const siblings = synthesized
        .filter((other) => other.entry !== entry &&
          entry.normalized.kind === 'writer' &&
          other.entry.normalized && other.entry.normalized.kind === 'writer' &&
          entry.normalized.sources.some((source) => other.entry.normalized.sources.includes(source)))
        .map((other) => other.binding);
      const siblingDirect = new Set();
      for (const other of synthesized) {
        if (other === current) continue;
        for (const id of other.direct) siblingDirect.add(id);
      }
      const sectionFindings = checkBinding(binding, inventory, entry.componentProps, pageArg, {
        producer: PRODUCER,
        siblings,
        authority: entry.authority,
        assetRoot: args['asset-root'],
        orderedStepUnits: current.orderedStepUnits,
      });
      const brokenTargets = new Set(sectionFindings
        .filter((finding) => finding.rule === 'broken-relation')
        .map((finding) => finding.target));
      const rawEntry = pageEntries[entry.cons];
      for (const finding of sectionFindings) {
        if (finding.rule === 'unbound-unit' || finding.rule === 'props-misfit') continue;
        // blank-shown fires on the entry's rendered value: a prop claimed
        // only by link units resolves to empty text while the entry value
        // itself still carries rendered copy.
        if (finding.rule === 'blank-shown' && rawEntry && typeof rawEntry === 'object' &&
            norm(String(rawEntry[finding.target] ?? '')).length > 0) continue;
        if (finding.rule === 'blank-shown' &&
            blankShownCovered(finding.target, {
              props: bindingPropsOf(entry.section.binding),
              render: current.claimedByProp,
              units: inventory,
              evidence: { sourceHeadings: null, bodyTexts: null, entry: rawEntry },
            })) continue;
        report(unit.unit_id, finding.consumerId, finding.rule, finding.target);
      }
      // An entirely crossed list can leave no claimed endpoint for the relation check.
      if (current.crossedStepIds?.length &&
          ![...brokenTargets].some((id) => unitsById.get(id).kind === 'ordered-step')) {
        for (const id of current.crossedStepIds) {
          if (siblingDirect.has(id)) continue;
          report(unit.unit_id, entry.cons, 'broken-relation', id);
          brokenTargets.add(id);
        }
      }
      // The literal pass proves Props fit for entry keys the Props map or
      // the vocabulary declares; extractor-owned envelope keys (blocks,
      // images, and role-declared field paths) stay out.
      const sectionRoles = current.roles;
      const declaredFieldPaths = sectionRoles === null ? new Set() : new Set(sectionRoles.keys());
      const hasProp = (key) => entry.componentProps &&
        Object.prototype.hasOwnProperty.call(entry.componentProps, key);
      // A shown prop whose vocabulary coverage is entirely non-copy
      // (asset/structure/link leaves, e.g. images) is extractor-owned: it
      // leaves shown so its absence cannot read as an unrendered copy prop.
      const shown = binding.shown.filter((key) => {
        if (hasProp(key)) return true;
        const covered = [...declaredFieldPaths].filter((path) =>
          path === key || path.startsWith(key + '.') || path.startsWith(key + '[]'));
        if (covered.length === 0) return true;
        return covered.some((path) => {
          const role = sectionRoles === null ? undefined : sectionRoles.get(path);
          return role === undefined || role === 'copy';
        });
      });
      const valueBinding = {
        ...binding,
        shown,
        props: Object.fromEntries(Object.entries(rawEntry || {})
          .filter(([key]) => !STRUCTURAL_SKIP.has(key))
          .filter(([key, value]) => {
            const leafPaths = entryLeafPaths(value, key, []);
            const allSkipped = leafPaths.length > 0 && leafPaths.every(({ path, value: leafValue }) =>
              ['asset', 'structure'].includes(leafRoleOf(path, path, sectionRoles, leafValue)));
            if (allSkipped) return false;
            return hasProp(key) || isFieldPath(key, declaredFieldPaths);
          })
          .map(([key, value]) => [key, { literal: value }])),
      };
      for (const finding of checkBinding(valueBinding, inventory, entry.componentProps, pageArg, {
        producer: PRODUCER,
        authority: entry.authority,
        assetRoot: args['asset-root'],
      })) {
        if (finding.rule === 'props-misfit') {
          // A shown prop the component's Props lack is a composition defect.
          report(unit.unit_id, finding.consumerId, finding.rule, finding.target,
            shown.includes(finding.target) && !hasProp(finding.target)
              ? 'design-create-compositions' : undefined);
        }
      }
      if (rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry)) {
        checkLeafTargets(rawEntry, sectionRoles, new Set(pageArg.routes.map(normalizeRouteValue)),
          args['asset-root'], (cons, rule, target) => report(unit.unit_id, cons, rule, target), entry.cons);
      }
      const mySources = entry.normalized.kind === 'writer' ? entry.normalized.sources : [];
      for (const gap of auditCoverage(mySources, unitsById, direct, siblingDirect, brokenTargets)) {
        report(unit.unit_id, entry.cons, 'unbound-unit', gap);
      }
    }
  }

  if (args['coverage-log']) {
    const errors = checkCoverageChoices(fs.readFileSync(args['coverage-log'], 'utf8'),
      findings.filter((finding) => finding.kind === 'unbound-unit').map((finding) => ({ page: finding.unit_id, target: finding.source_ref })));
    if (errors.length > 0) halt('INVALID_COVERAGE_CHOICE', errors.join('; '));
  }

  for (const finding of findings) {
    const line = [finding.unit_id, finding.consumer_id, finding.kind, finding.source_ref, finding.producer].join(' ');
    // Unmatched writer units are printed evidence for the model, never a
    // blocking finding (extraction-coverage-evidence, #644).
    console.log(finding.kind === 'unbound-unit' ? 'EVIDENCE ' + line : line);
  }
  process.exit(findings.some((finding) => finding.kind !== 'unbound-unit') ? 1 : 0);
}

main();
