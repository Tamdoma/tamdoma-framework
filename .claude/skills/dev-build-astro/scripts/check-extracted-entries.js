#!/usr/bin/env bun
/**
 * check-extracted-entries — post-extraction function check (agent-content-extraction D3/D4).
 *
 * Usage:
 *   check-extracted-entries.js --data <page-data.json|dir> --writer <dir>
 *     --writer-manifest <yaml> --composition <composition.json|dir>
 *     --component-map <json> --manifest <yaml> --log <md>
 *     [--asset-root <dir>] [--ia <md>] [--component-root <dir>]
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
 * as rendered), and calls checkBinding with producer dev-extract-batch.
 * Scalar-only props pass as {literal} for Props-type, blank-shown, and CTA
 * checks. Shared-source sections collapse to one H3 slice ref when every
 * matched unit sits under one H3.
 *
 * Grouping rules inside one entry object: a price part certifies only with
 * its row service, a caption only with its partner image, a link only with
 * both label and href present.
 *
 * Coverage is audited from direct value matches (headings never emit refs,
 * so nothing is expansion-masked); checkBinding's unbound-unit findings are
 * replaced by this audit. Relations, N:1, Props, blank, CTA, and ref rules
 * come from checkBinding unchanged.
 *
 * A manifest unit with no data file, or absent from the log frontmatter
 * units[] (read via the shared log-facts reader, body ignored), yields a
 * missing-unit finding — never a self-certified pass. A missing log file
 * reports every unit missing; a malformed log halts INVALID_INPUT.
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
const { buildInventory, checkBinding, isLandingCopyMarkdown } = require('../../design-create-compositions/scripts/lib/candidate-binding.js');
const { componentPropsFor } = require('../../_shared/libraries/component-loader/index.js');
const { parseLogFacts } = require('../../../hooks/infrastructure/log-facts.ts');

const PRODUCER = 'dev-extract-batch';

const MARKERS = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '..', '..', '_shared', 'constants', 'section-markers.json'), 'utf8'));
const BOUNDARY = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '..', '..', '_shared', 'constants', 'metadata-boundary.json'), 'utf8'));

const SECTION_START = new RegExp(MARKERS.pattern_regex);
const SECTION_END = /^<!-- \/section -->$/;
const MD_INLINE = /!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]*)\]\(([^)]+)\)/g;
const STRUCTURAL_SKIP = new Set(['sectionId', 'parseStatus', 'component']);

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
  // Formatting markers are presentational: bold/italic/code runs strip on
  // both sides so a cleaned value still certifies its marked source unit.
  // Links keep their markup here; link pairs extract separately below.
  return String(text).replace(/(\*\*|__|~~|`+)/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function stripInline(text) {
  return String(text).replace(MD_INLINE, (m, alt, _u, label) => (alt !== undefined ? alt : label));
}

function sourceFitsValue(source, value) {
  return Math.min(source.length, value.length) < 4 ? source === value : value.includes(source);
}

function collectValues(node, key, group, out) {
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
    out.push({ key, group, raw: node, text: norm(String(node)) });
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      const sub = item !== null && typeof item === 'object' && !Array.isArray(item) ? index : group;
      collectValues(item, key, sub, out);
    });
    return;
  }
  if (node !== null && typeof node === 'object') {
    for (const [childKey, value] of Object.entries(node)) {
      // Object keys carry header semantics (e.g. item {service, price} keys
      // certify a price-table header row); keys match header rows only.
      out.push({ key, group, raw: childKey, text: norm(childKey), keyValue: true });
      collectValues(value, key, group, out);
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
  };
  const direct = new Set();
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return { binding, direct };
  if (normalized.kind !== 'writer') {
    for (const [key, value] of Object.entries(entry)) {
      if (!STRUCTURAL_SKIP.has(key)) binding.props[key] = { literal: value };
    }
    return { binding, direct };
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
  for (const [key, value] of Object.entries(entry)) {
    if (!STRUCTURAL_SKIP.has(key)) collectValues(value, key, 0, values);
  }
  const matched = new Map();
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
  for (const item of values) {
    if (item.text.length === 0) continue;
    for (const unit of candidates) {
      if (matched.has(unit.id) || unit.kind === 'link') continue;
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
      matched.set(unit.id, { key: item.key, group: groupOf(item.key, item.group) });
    }
  }

  // Joint coverage: a unit split across consecutive values (e.g. a bold
  // lead-in stored as a block heading plus its body) certifies when their
  // join contains its complete text. Grouping-sensitive units (parts,
  // captions, links, images, table rows, ordered steps) never certify jointly.
  const JOINABLE = new Set(['paragraph', 'heading', 'list']);
  const contentItems = values.filter((item) => !item.keyValue);
  const joinTarget = (unit) => unit.kind === 'paragraph'
    ? [norm(unit.text || ''), norm(stripInline(unit.text || ''))]
    : [norm(unit.text || '')];
  for (const unit of candidates) {
    if (matched.has(unit.id) || !JOINABLE.has(unit.kind)) continue;
    if (unit.kind === 'paragraph' && unit.caption) continue;
    const targets = joinTarget(unit).filter((text) => text.length > 0);
    if (targets.length === 0) continue;
    for (let start = 0; start < contentItems.length; start += 1) {
      let window = '';
      for (let end = start; end < contentItems.length; end += 1) {
        window = window.length === 0 ? contentItems[end].text : window + ' ' + contentItems[end].text;
        if (targets.some((target) => window.includes(target))) {
          matched.set(unit.id, { key: contentItems[start].key, group: groupOf(contentItems[start].key, contentItems[start].group) });
          break;
        }
      }
      if (matched.has(unit.id)) break;
    }
  }

  // Links certify with both label and href present in entry values, either
  // split across values (structured ctaText/ctaHref props) or as an embedded
  // markdown pair inside one value (verbatim body copy).
  const valueTexts = new Set(values.map((item) => item.text));
  const embeddedPairs = [];
  for (const item of values) {
    const re = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;
    let match;
    const raw = String(item.raw ?? '');
    while ((match = re.exec(raw)) !== null) {
      embeddedPairs.push({ label: norm(match[1]), href: norm(match[2]) });
    }
  }
  for (const unit of candidates) {
    if (unit.kind !== 'link' || matched.has(unit.id)) continue;
    const label = norm(unit.text || '');
    const href = norm(unit.href || '');
    const pairHit = embeddedPairs.some((pair) =>
      sourceFitsValue(label, pair.label) && pair.href === href);
    const labelHit = [...valueTexts].some((text) => sourceFitsValue(label, text));
    const hrefHit = valueTexts.has(href);
    if (pairHit || (labelHit && hrefHit)) {
      const owner = values.find((item) => sourceFitsValue(label, item.text));
      matched.set(unit.id, { key: owner ? owner.key : '', group: '' });
    }
  }

  for (const id of matched.keys()) direct.add(id);

  // Refs per key, excluding headings: a heading ref would expansion-claim its
  // nested units and mask drops, so headings certify through the audit below.
  const byKey = new Map();
  for (const [id, info] of matched) {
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
      binding.props[key] = { literal: value };
    }
  }
  return { binding, direct };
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

// ---------------------------------------------------------------------------

function main() {
  const args = parseArgs(process.argv.slice(2));
  for (const key of ['data', 'writer', 'writer-manifest', 'composition', 'component-map', 'manifest', 'log']) {
    if (!args[key]) halt('INVALID_INPUT', 'missing --' + key);
  }
  const dataStat = fs.existsSync(args.data) ? fs.statSync(args.data) : null;
  if (!dataStat) halt('INVALID_INPUT', '--data not found: ' + args.data);
  const dataDir = dataStat.isDirectory() ? args.data : path.dirname(args.data);
  const singleFile = dataStat.isDirectory() ? null : path.resolve(args.data);

  const compositionStat = fs.existsSync(args.composition) ? fs.statSync(args.composition) : null;
  if (!compositionStat) halt('INVALID_INPUT', '--composition not found: ' + args.composition);
  const compositionDir = compositionStat.isDirectory() ? args.composition : null;
  const componentMap = readJson(args['component-map'], 'component-map');
  const dispatchManifest = readYaml(args.manifest, 'manifest');
  const writerManifest = readYaml(args['writer-manifest'], 'writer-manifest');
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
  const writerById = new Map((Array.isArray(writerManifest.units) ? writerManifest.units : [])
    .map((unit) => [unit.unit_id, unit]));

  const findings = [];
  const report = (unitId, consumer, kind, sourceRef) => {
    findings.push({ unit_id: unitId, consumer_id: consumer, kind, source_ref: sourceRef, producer: PRODUCER });
  };

  // Log-facts gate: every dispatched unit must appear in the worker log.
  if (!fs.existsSync(args.log)) {
    for (const unit of manifestUnits) report(unit.unit_id, '', 'missing-unit', 'log:missing');
  } else {
    let facts;
    try {
      facts = parseLogFacts(fs.readFileSync(args.log, 'utf8'), null);
    } catch (error) {
      halt('INVALID_INPUT', args.log + ': ' + error.message);
    }
    const logged = new Set((facts.units || []).map((unit) => unit.unit_id));
    for (const unit of manifestUnits) {
      if (!logged.has(unit.unit_id)) report(unit.unit_id, '', 'missing-unit', 'log:' + path.basename(args.log));
    }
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
    const mapEntry = typeof section.component === 'string' ? components[section.component] : null;
    const loadedEntry = componentPropsFor(section.component, mapEntry, componentRoot);
    const componentProps = loadedEntry.props || {};
    const propsUnavailable = loadedEntry.finding === 'unreadable';
    return {
      section, normalized, cons, componentProps, propsUnavailable,
      authority: {
        consumerId: cons,
        component: typeof section.component === 'string' ? section.component : undefined,
        sources: normalized.kind === 'writer' ? normalized.sources : [],
      },
    };
  });

  for (const unit of manifestUnits) {
    const compositionPath = compositionDir !== null
      ? path.join(compositionDir, unit.unit_id + '.json')
      : args.composition;
    if (compositionDir !== null && !fs.existsSync(compositionPath)) {
      halt('INVALID_INPUT', compositionPath + ': no composition for unit ' + unit.unit_id);
    }
    const unitComposition = compositionSections(compositionPath);
    const composition = unitComposition.composition;
    const normalizedSections = normalizeSections(unitComposition.sections, compositionPath);
    const writerUnit = writerById.get(unit.unit_id);
    if (!writerUnit || typeof writerUnit.path !== 'string') {
      halt('INVALID_INPUT', args['writer-manifest'] + ': no path for unit ' + unit.unit_id);
    }
    const writerFile = path.join(args.writer, writerUnit.path);
    if (!fs.existsSync(writerFile)) {
      halt('INVALID_INPUT', 'writer page not found at ' + writerFile);
    }
    const writerRaw = fs.readFileSync(writerFile, 'utf8');
    const { frontmatter, body } = parseFrontmatter(writerRaw);
    const pageSections = parseSections(truncateAtMetadataBoundary(body));
    const landingCopy = isLandingCopyMarkdown(writerRaw);
    const inventory = buildInventory(
      [...pageSections.entries()].map(([id, markdown]) => ({ id, markdown, landingCopy })));
    const unitsById = new Map(inventory.units.map((unit) => [unit.id, unit]));
    const routes = [...(typeof frontmatter.route === 'string' ? [frontmatter.route] : []),
      unit.unit_id, ...iaRoutes(args.ia)];
    if (typeof writerUnit.route === 'string') routes.push(writerUnit.route);
    const pageArg = { slug: unit.unit_id, routes };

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
    const pageEntries = composition.$schema === 'composition-v1' ? pageData.sections : pageData;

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
      if (entry.propsUnavailable) {
        report(unit.unit_id, entry.cons, 'props-unavailable',
          String(entry.section.component) + ':unreadable');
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
      });
      const brokenTargets = new Set(sectionFindings
        .filter((finding) => finding.rule === 'broken-relation')
        .map((finding) => finding.target));
      for (const finding of sectionFindings) {
        if (finding.rule === 'unbound-unit' || finding.rule === 'props-misfit') continue;
        report(unit.unit_id, finding.consumerId, finding.rule, finding.target);
      }
      const valueBinding = {
        ...binding,
        props: Object.fromEntries(Object.entries(pageEntries[entry.cons] || {})
          .filter(([key]) => !STRUCTURAL_SKIP.has(key))
          .map(([key, value]) => [key, { literal: value }])),
      };
      for (const finding of checkBinding(valueBinding, inventory, entry.componentProps, pageArg, {
        producer: PRODUCER,
        authority: entry.authority,
        assetRoot: args['asset-root'],
      })) {
        if (finding.rule === 'props-misfit') {
          report(unit.unit_id, finding.consumerId, finding.rule, finding.target);
        }
      }
      const mySources = entry.normalized.kind === 'writer' ? entry.normalized.sources : [];
      for (const gap of auditCoverage(mySources, unitsById, direct, siblingDirect, brokenTargets)) {
        report(unit.unit_id, entry.cons, 'unbound-unit', gap);
      }
    }
  }

  for (const finding of findings) {
    console.log([finding.unit_id, finding.consumer_id, finding.kind, finding.source_ref, finding.producer].join(' '));
  }
  process.exit(findings.length > 0 ? 1 : 0);
}

main();
