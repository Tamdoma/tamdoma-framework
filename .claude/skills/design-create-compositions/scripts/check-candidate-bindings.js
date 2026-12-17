#!/usr/bin/env node
/**
 * check-candidate-bindings — CLI for the finalize validator's binding gate
 * (plan.md D6; brief AC5).
 *
 * Usage:
 *   check-candidate-bindings.js <composition-json> <content-root> <component-map-json> <asset-root> [ia-path]
 *     [--business <dir>] [--phone <value>] [--email <value>] [--forms-config <forms.yaml>] [--intake-root <dir>]
 *     [--mockup <file>] [--component-library <file>] [--compositions <dir>]
 *     [--landing-census <dir> --offer-slug <slug>]
 *
 * asset-root is the filesystem root media values resolve under: after the
 * /.spec/ or /public/ prefix gate a bound media path must exist on disk
 * beneath it, else unresolved-ref.
 *
 * --component-root binds the component root a matched map entry's
 * astroComponent resolves under (the project's src/components, or
 * src/offers/<slug>/components for an offer build); entries whose status is
 * not 'matched' are never read, and a matched entry that is empty, missing,
 * a directory or has no bound root prints a props-unavailable finding as
 * <component>:unreadable instead of reading a file or crashing.
 *
 * ia-path names the IA deliverable (architecture.md) whose site-tree routes
 * join the known-route set for unresolved-ref checks; pass "-" when no IA
 * file applies and routes fall back to writer frontmatter routes + member
 * slugs.
 *
 * --landing-census <dir> --offer-slug <slug> read a landing copy deliverable
 * as the writer side: its files register by file stem (landing-page,
 * disclaimer, privacy-policy) bound to the offer routes the shared
 * offerRoutes owner emits, so link and fragment targets resolve against the
 * offer's real pages. The base file's sources are its `##` blocks keyed by the
 * census section names in sequence order — the census is the section
 * authority — and a block/name count mismatch keeps one source named for the
 * file stem instead of inventing ids. Both flags are required together and
 * ia-path must then be "-": an IA file and a census never merge.
 *
 * --business names the business data folder: when facts/gbp-profiles.yaml
 * exists under it, its nonblank offices[].phone values join --phone as the
 * allowed phone set. --phone/--email carry the business-source contact
 * values (read by the agent from the business profile lane); phone/email
 * props and tel:/mailto: hrefs must match them (contact-mismatch). Absent
 * flags and an absent record skip the rule.
 * --forms-config points at forms.yaml for form provenance (form-provenance
 * on mismatch): an entry matches a wired action on (page route, action) —
 * entry.source must normalize to the page's route and entry.action must
 * equal the wired value — so one form_id rendered on several routes carries
 * one entry per route. It requires --intake-root, under which each matched
 * entry's source_ref (the provision receipt path) must resolve. Without
 * --forms-config, wired forms print an UNVERIFIED line each (delivery
 * unproven, never a finding) and exit 0.
 *
 * --mockup <file> binds the page's approved mockup markup: its quoted
 * id="..." attributes join the page's rendered section consumer ids
 * (and writer heading slugs in landing census mode).
 * Valid only on single-page compositions; a template
 * composition never carries one bound mockup and halts INVALID_INPUT. Absent
 * the flag no mockup is read and anchors resolve on section consumer ids
 * (plus writer heading slugs in landing census mode).
 * Landing-copy files (write-draft-landing-copy contract H1 'Landing Page
 * Copy:') treat their `##`/`###` headings as structural labels, not required
 * copy units.
 *
 * --component-library <file> binds the component library HTML for a template
 * composition: each member page's fragment anchors additionally gain the
 * inner ids of the components that member mounts — components whose map
 * entry carries mount: "layout", each active section's component
 * (conditional sections only where they resolve), and each active section's
 * content_atoms whose condition is 'always'. Inner ids are the id attributes inside a comp-*
 * block's range, excluding the block's own wrapper id; an atom under any
 * other condition and a component no member mounts approve nothing. Members
 * without a writer page or route fall back to /<slug> for both the anchor
 * list and same-page refs. Valid only on template compositions; a
 * single-page composition or a named missing file halts INVALID_INPUT.
 *
 * --compositions <dir> binds the compositions output root: every
 * custom/*.json and templates/*.json under it adds, for each page route it
 * renders (a single page's `page`, or each template member's route), the
 * consumer ids of its active sections as fragment anchors. The composition
 * under check always adds its own sections' consumer ids for its own page
 * routes. A section offers '#<consumer id>' as the id the build renders on
 * the section root, so a sliced section whose consumer ID is the bare
 * writer section id does offer '#<writer section id>', and a section with a
 * different consumer id never does.
 *
 * Composed website routes resolve fragments against rendered section consumer ids
 * plus bound mockup ids or bound mounted-component ids. Routes with no
 * supplied composition and landing census routes retain writer heading slugs;
 * '#top' always passes and unknown routes pass unproven.
 *
 * id-collision: an active section's consumer id that equals an id in the
 * page's bound markup (the --mockup file, or a template member's mounted
 * component inner ids) on an element that is not a data-section root is a
 * finding; the data-section root carrying the consumer id is expected. Two
 * non-canonical writer sections on one page resolving to one consumer id
 * (the section's consumer field, else the bare writer source id) collide
 * the same way.
 *
 * Iterates the composition's sections, builds the writer-source inventory per
 * page, runs checkBinding per (page, section) and prints one line per finding:
 *   <page> <consumerId> <rule> <target> <producer>
 * Sections without a binding emit a "binding-missing" finding (target is the
 * component id). A matched entry emits "props-unavailable" when the shared
 * component loader cannot resolve or parse the file, or cannot read its
 * declared Props contract. Conditional sections whose sources are all absent
 * on a page are skipped for that page. Exits 1 when any finding prints, else 0.
 *
 * page.routes = normalized writer frontmatter routes + member page routes +
 * site-tree routes parsed from ia-path + "#" anchors, which stands in for
 * recorded IA routes inside this CLI.
 *
 * A page the writer manifest under the content root lists, found by the
 * manifest unit_id the build uses, is also read with the build's own
 * section reader: every bound ref must resolve there too, or it prints
 * unresolved-ref (n1-unresolved on a shared source). Pages with no
 * manifest entry keep the check above unchanged.
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { normalizeContentAuthority, consumerId } = require('../../dev-build-astro/scripts/lib/composition/content-authority.js');
const { buildInventory, checkBinding, checkCoverageChoices, isLandingCopyMarkdown } = require('./lib/candidate-binding.js');
const { componentPropsFor } = require('../../_shared/libraries/component-loader/index.js');
const { componentIdOf, sectionComponent } = require('../../dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js');
const { collectionRoleOf, thinFormDeclares, thinFormKeyOf } = require('../../dev-build-astro/scripts/lib/composition/section-contract.js');
const { checkActionSection } = require('./lib/action-check.js');
const { attrValue, extractCompSections, scanElements } = require('../../dev-build-astro/scripts/lib/comp-section-scan.js');

const PRODUCER = 'design-create-compositions';

const MARKERS = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '..', '..', '_shared', 'constants', 'section-markers.json'), 'utf8'));
const BOUNDARY = JSON.parse(fs.readFileSync(
  path.resolve(__dirname, '..', '..', '_shared', 'constants', 'metadata-boundary.json'), 'utf8'));

const SECTION_START = new RegExp(MARKERS.pattern_regex);
const SECTION_END = /^<!-- \/section -->$/;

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

function parseFrontmatter(source) {
  const normalized = source.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines[0] !== '---') return { frontmatter: {}, body: normalized, bodyOffset: 0 };
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end === -1) return { frontmatter: {}, body: normalized, bodyOffset: 0 };
  const parsed = yaml.load(lines.slice(1, end).join('\n'));
  const frontmatter = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  return { frontmatter, body: lines.slice(end + 1).join('\n'), bodyOffset: end + 1 };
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

// Census mode: the landing copy files carry no route frontmatter, so each file
// stem names the route suffix it serves on the offer. The empty suffix is the
// offer's own route, which offerRoutes emits first.
const CENSUS_ROUTE_SUFFIX = new Map([
  ['landing-page', ''],
  ['disclaimer', '/disclaimer'],
  ['privacy-policy', '/privacy'],
]);

const SHARED_OFFER_ROUTES = path.resolve(__dirname, '..', '..', '_shared', 'scripts', 'offer-routes.ts');

// Routes come from the shared owner only; a second route rule here would drift
// from the reservation. A missing module stops the run naming it.
function censusOfferRoutes(slug) {
  if (!fs.existsSync(SHARED_OFFER_ROUTES)) {
    halt('INVALID_INPUT', 'landing census needs the shared route owner ' + SHARED_OFFER_ROUTES);
  }
  return require(SHARED_OFFER_ROUTES).offerRoutes(slug, []);
}

// Census section name -> source id: a parenthetical is a qualifier, everything
// outside [a-z0-9] becomes a single '-' ("Form (CTA)" -> "form-cta").
function kebabId(name) {
  return String(name)
    .replace(/\([^)]*\)/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// One block per `##` heading: the heading line plus everything nested under it.
// Text above the first `##` belongs to no census section.
function splitH2Blocks(body) {
  const blocks = [];
  let buffer = null;
  for (const line of body.split('\n')) {
    if (/^##\s/.test(line.trim())) {
      if (buffer !== null) blocks.push(buffer.join('\n'));
      buffer = [line];
      continue;
    }
    if (buffer !== null) buffer.push(line);
  }
  if (buffer !== null) blocks.push(buffer.join('\n'));
  return blocks;
}

// The census is the section authority: the Nth `##` block takes the Nth census
// name. Extra trailing blocks (the writer template's metadata H2s after the
// last census section) key under the file stem, which no census name claims.
// Fewer blocks than names is a real shape break: the whole file keys by stem
// rather than inventing ids for a missing section.
function censusSections(body, names, stem) {
  const blocks = splitH2Blocks(body);
  if (blocks.length < names.length) return new Map([[stem, body]]);
  const sections = new Map(names.map((name, index) => [kebabId(name), blocks[index]]));
  if (blocks.length > names.length) sections.set(stem, blocks.slice(names.length).join('\n'));
  return sections;
}

function walkMarkdown(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdown(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function normalizeRouteValue(route) {
  let normalized = String(route).toLowerCase().split('#')[0].split('?')[0];
  if (!normalized.startsWith('/')) normalized = '/' + normalized;
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized.length === 0 ? '/' : normalized;
}

// ---------------------------------------------------------------------------

// Site-tree routes from the IA deliverable: tree/table lines carry paths like
// /services/plumbing/; fragments and queries are stripped by normalizeRouteValue.
function iaRoutes(iaPath) {
  if (!iaPath || iaPath === '-' || !fs.existsSync(iaPath)) return [];
  const source = fs.readFileSync(iaPath, 'utf8');
  const out = new Set();
  for (const match of source.matchAll(/(?<![\w.])(\/[a-z0-9\-\/]*\/)\s*[|\)]/gi)) out.add(match[1]);
  for (const match of source.matchAll(/(?<![\w.])\/(?=[|\s])/g)) out.add('/');
  return [...out].map(normalizeRouteValue);
}

function sectionsOf(composition) {
  return composition.contentArea && Array.isArray(composition.contentArea.sections)
    ? composition.contentArea.sections
    : (Array.isArray(composition.sections) ? composition.sections : []);
}

function authorityOf(section) {
  try {
    const normalized = normalizeContentAuthority(section);
    return { normalized, consumer: consumerId(section, normalized), authorityError: null };
  } catch (error) {
    return { normalized: null, consumer: null, authorityError: error };
  }
}

// A conditional writer section is active on a page only where one of its
// sources is present on that page's writer page.
function activeOn(entry, writerPage) {
  return !entry.normalized || entry.normalized.kind !== 'writer' ||
    entry.section.conditional !== true ||
    (writerPage !== null && entry.normalized.sources.some((source) => writerPage.sections.has(source)));
}

// Ids on elements that are not a data-section root: a section consumer id
// equal to one of them renders twice on the page.
function looseIds(elements) {
  return elements
    .filter((el) => attrValue(el.openTag, 'data-section') === null)
    .map((el) => attrValue(el.openTag, 'id'))
    .filter((id) => id !== null);
}

// A composition without a slug goes by its file name, as in the build.
function readComposition(file) {
  const composition = readJson(file, 'composition');
  return { ...composition, slug: composition.slug || path.basename(file, '.json') };
}

function readCompositionDir(dir) {
  return ['custom', 'templates']
    .map((folder) => path.join(dir, folder))
    .filter((folder) => fs.existsSync(folder))
    .flatMap((folder) => fs.readdirSync(folder).filter((name) => name.endsWith('.json')).sort()
      .map((name) => readComposition(path.join(folder, name))));
}

function main() {
  const rawArgs = process.argv.slice(2);
  if (rawArgs.includes('--help') || rawArgs.includes('-h')) {
    console.log('usage: check-candidate-bindings.js <composition-json> <content-root> <component-map-json> <asset-root> [ia-path] [--business <dir>] [--phone <v>] [--email <v>] [--forms-config <p>] [--intake-root <r>] [--component-root <dir>] [--mockup <f>] [--component-library <f>] [--compositions <dir>] [--landing-census <dir> --offer-slug <slug>]');
    process.exit(0);
  }
  const positionals = [];
  const flags = {};
  for (let i = 0; i < rawArgs.length; i += 1) {
    const token = rawArgs[i];
    if (token === '--coverage-log' || token === '--business' || token === '--phone' || token === '--email' || token === '--forms-config' || token === '--intake-root' || token === '--component-root' || token === '--mockup' || token === '--component-library' || token === '--compositions' || token === '--landing-census' || token === '--offer-slug') {
      const value = rawArgs[i + 1];
      if (typeof value !== 'string' || value.startsWith('--')) halt('INVALID_INPUT', token + ' needs a value');
      flags[token] = value;
      i += 1;
    } else if (token.startsWith('--')) {
      halt('INVALID_INPUT', 'unknown flag ' + token);
    } else {
      positionals.push(token);
    }
  }
  const [compositionPath, contentRoot, componentMapPath, assetRoot, iaPath] = positionals;
  if (!compositionPath || !contentRoot || !componentMapPath || !assetRoot) {
    halt('INVALID_INPUT', 'usage: check-candidate-bindings.js <composition-json> <content-root> <component-map-json> <asset-root> [ia-path]');
  }
  const censusDir = flags['--landing-census'];
  const offerSlug = flags['--offer-slug'];
  if ((censusDir === undefined) !== (offerSlug === undefined)) {
    halt('INVALID_INPUT', '--landing-census and --offer-slug are required together');
  }
  if (censusDir !== undefined && iaPath !== '-') {
    halt('INVALID_INPUT', 'census mode takes the ia-path positional as "-", never an IA file');
  }
  let census = null;
  if (censusDir !== undefined) {
    const { readLandingCensus } = require('../../_shared/libraries/landing-census.ts');
    try {
      census = readLandingCensus(censusDir);
    } catch (error) {
      halt('INVALID_INPUT', error.message);
    }
  }
  if (flags['--forms-config'] && !flags['--intake-root']) {
    halt('INVALID_INPUT', '--forms-config requires --intake-root');
  }
  let formsConfig = null;
  if (flags['--forms-config']) {
    if (!fs.existsSync(flags['--forms-config'])) halt('INVALID_INPUT', 'forms-config missing: ' + flags['--forms-config']);
    let parsed = null;
    try {
      parsed = yaml.load(fs.readFileSync(flags['--forms-config'], 'utf8'));
    } catch (error) {
      halt('INVALID_INPUT', 'forms-config unparseable: ' + error.message);
    }
    const entries = parsed && Array.isArray(parsed.forms) ? parsed.forms : [];
    formsConfig = { entries, intakeRoot: flags['--intake-root'] };
  }
  // --business binds the business data folder: an existing
  // facts/gbp-profiles.yaml under it contributes its nonblank office phones
  // to the contact-mismatch allowed set alongside --phone. An absent record
  // under a passed dir behaves as no record; a malformed one halts naming
  // the file through the reader's own error.
  let recordPhones = [];
  if (flags['--business']) {
    const { resolveDeclaredArtifact } = require('../../_shared/libraries/repo-paths/index.ts');
    const { factsFileExists, readGbpProfiles, GBP_FILE, BusinessFactsError } =
      require('../../admin-add-business-records/scripts/business-facts.ts');
    const businessDir = resolveDeclaredArtifact(flags['--business']);
    if (factsFileExists(businessDir, GBP_FILE)) {
      try {
        const profiles = readGbpProfiles(businessDir);
        recordPhones = profiles.offices
          .map((office) => office.phone)
          .filter((phone) => typeof phone === 'string' && phone.trim().length > 0);
      } catch (error) {
        if (error instanceof BusinessFactsError) halt('INVALID_INPUT', error.message);
        throw error;
      }
    }
  }
  const businessContact = (recordPhones.length > 0 || flags['--phone'] || flags['--email'])
    ? { phones: recordPhones, phone: flags['--phone'], email: flags['--email'] }
    : undefined;
  const composition = readComposition(compositionPath);
  const componentMap = readJson(componentMapPath, 'component-map');
  // --component-root binds the root astroComponent resolves under (the
  // project's src/components, or src/offers/<slug>/components for an offer
  // build). The map's own folder is never a component root; a matched entry
  // with no bound root reports props-unavailable instead of guessing.
  const componentRoot = flags['--component-root'];
  const components = componentMap && typeof componentMap === 'object' && componentMap.components
    ? componentMap.components
    : (componentMap || {});

  const isTemplate = Array.isArray(composition.pages);
  const sections = sectionsOf(composition);
  if (sections.length === 0) {
    halt('INVALID_INPUT', compositionPath + ': no sections (contentArea.sections or sections)');
  }

  // Bound mockup markup supplies fragment anchors for the composition's one
  // page. A template composition has no single bound mockup and halts.
  let mockupAnchors = null;
  let mockupLooseIds = new Set();
  if (flags['--mockup']) {
    if (isTemplate) halt('INVALID_INPUT', '--mockup is valid only on single-page compositions');
    if (!fs.existsSync(flags['--mockup'])) halt('INVALID_INPUT', 'mockup missing: ' + flags['--mockup']);
    const markup = fs.readFileSync(flags['--mockup'], 'utf8');
    mockupAnchors = [...new Set(
      [...markup.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map((match) => match[1]))];
    mockupLooseIds = new Set(looseIds(scanElements(markup)));
  }

  // Bound component library supplies fragment anchors for template members:
  // the inner ids inside each comp-* block, keyed by the block's compId and
  // excluding the wrapper's own id. The flag is valid only on template
  // compositions; a named missing file halts like a missing mockup.
  let libraryAnchors = null;
  const libraryLooseIds = new Map();
  if (flags['--component-library']) {
    if (!isTemplate) halt('INVALID_INPUT', '--component-library is valid only on template compositions');
    if (!fs.existsSync(flags['--component-library'])) halt('INVALID_INPUT', 'component library missing: ' + flags['--component-library']);
    const libraryHtml = fs.readFileSync(flags['--component-library'], 'utf8');
    const { sections: compBlocks, elements: libraryElements } = extractCompSections(libraryHtml);
    libraryAnchors = new Map();
    for (const block of compBlocks) {
      const innerElements = libraryElements.filter((el) => el.start > block.start && el.start < block.end);
      libraryAnchors.set(block.compId, innerElements.map((el) => attrValue(el.openTag, 'id')).filter((id) => id !== null));
      libraryLooseIds.set(block.compId, looseIds(innerElements));
    }
  }

  // Discover writer pages: <slug>.md anywhere under content-root, keyed by
  // frontmatter slug.
  const writerPages = new Map();
  const writerRoutes = new Map();
  // Pages the build derives, by manifest unit_id: the key the build uses.
  // The manifest and the build's reader load only when a manifest exists,
  // so node-started runs without one never load a .ts module.
  const buildPages = new Map();
  const manifestPath = path.join(contentRoot, 'manifest.yaml');
  const units = fs.existsSync(manifestPath)
    ? require('../../_shared/scripts/family-membership.ts').loadWriterManifest(manifestPath).units
    : [];
  if (fs.existsSync(contentRoot)) {
    for (const file of walkMarkdown(contentRoot)) {
      const raw = fs.readFileSync(file, 'utf8');
      const { frontmatter, body: fullBody, bodyOffset } = parseFrontmatter(raw);
      const body = truncateAtMetadataBoundary(fullBody);
      const slug = typeof frontmatter.slug === 'string' && frontmatter.slug.length > 0
        ? frontmatter.slug
        : path.basename(file, '.md');
      writerPages.set(slug, {
        slug,
        file,
        route: typeof frontmatter.route === 'string' ? frontmatter.route : null,
        sections: parseSections(body),
        landingCopy: isLandingCopyMarkdown(raw),
      });
      for (const unit of units) {
        if (unit.path === null || path.join(contentRoot, unit.path) !== file) continue;
        const { parseWriterSections } = require('../../dev-build-astro/scripts/lib/page-data/writer-units.ts');
        buildPages.set(unit.unit_id, {
          ...writerPages.get(slug),
          buildUnits: parseWriterSections(body, bodyOffset).sections.flatMap((section) => section.units),
        });
      }
      if (typeof frontmatter.route === 'string' && frontmatter.route.length > 0) {
        writerRoutes.set(normalizeRouteValue(frontmatter.route), writerPages.get(slug));
      }
    }
  }
  // Census mode: every census file joins writerPages by file stem with its
  // offer route bound, and the base file's sections come from the census
  // sequence instead of marker parsing. The walk above still runs, so frontmatter
  // routes on other writer files keep joining the known-route set.
  const censusRoutes = [];
  if (census) {
    const offer = censusOfferRoutes(offerSlug);
    censusRoutes.push(...offer.routes, ...offer.optional_routes);
    for (const file of [census.basePage, ...census.legalPages.map((page) => page.file)]) {
      const stem = path.basename(file, '.md');
      const suffix = CENSUS_ROUTE_SUFFIX.get(stem);
      if (suffix === undefined) halt('INVALID_INPUT', 'census file ' + file + ' has no offer route');
      const route = suffix === ''
        ? offer.routes[0]
        : censusRoutes.find((candidate) => candidate.endsWith(suffix));
      if (route === undefined) {
        halt('INVALID_INPUT', 'offerRoutes emits no route ending ' + suffix + ' for census file ' + file);
      }
      const absolute = path.join(censusDir, file);
      const raw = fs.readFileSync(absolute, 'utf8');
      const { body } = parseFrontmatter(raw);
      const truncated = truncateAtMetadataBoundary(body);
      const entry = {
        slug: stem,
        file: absolute,
        route,
        sections: file === census.basePage
          ? censusSections(truncated, census.sections, stem)
          : parseSections(truncated),
        landingCopy: isLandingCopyMarkdown(raw),
      };
      writerPages.set(stem, entry);
      writerRoutes.set(normalizeRouteValue(route), entry);
    }
  }

  const knownRoutes = new Set(
    [...writerPages.values()].filter((p) => p.route).map((p) => p.route));
  for (const route of iaRoutes(iaPath)) knownRoutes.add(route);
  for (const route of censusRoutes) knownRoutes.add(route);

  // Fragment map: normalized writer route -> heading anchor slugs, built from
  // the same writer markdown the inventories parse. Routes without a writer
  // page stay unknown (unprovable, never failed).
  const fragments = {};
  for (const writerPage of writerPages.values()) {
    const writerRoute = writerPage.route ||
      (isTemplate && libraryAnchors !== null ? '/' + writerPage.slug : null);
    if (!writerRoute) continue;
    const pageInventory = buildInventory(
      [...writerPage.sections.entries()].map(([id, markdown]) => ({ id, markdown })));
    fragments[normalizeRouteValue(writerRoute)] = pageInventory.units
      .filter((unit) => unit.kind === 'heading')
      .map((unit) => unit.slug || unit.localId)
      .filter((slug) => typeof slug === 'string');
  }

  const findings = [];
  const report = (page, consumer, rule, target) => {
    findings.push({ page, consumerId: consumer, rule, target, producer: PRODUCER });
  };

  // Normalized section descriptors shared across member pages.
  const normalizedSections = sections.map((section, index) => {
    const label = 'section order=' + (section.order !== undefined ? section.order : index + 1);
    const { normalized, consumer, authorityError } = authorityOf(section);
    const resolvedEntry = typeof section.component === 'string'
      ? sectionComponent(section.component, section, components) : null;
    const layoutMounted = resolvedEntry !== null && resolvedEntry.mount === 'layout';
    // A resolver finding names the resolved id; the loader reports that entry.
    const mapEntry = resolvedEntry && resolvedEntry.finding
      ? components[resolvedEntry.component] : resolvedEntry;
    const loadedEntry = componentPropsFor(section.component, mapEntry, componentRoot);
    const componentProps = loadedEntry.props || {};
    const unreadableComponent = loadedEntry.finding === 'unreadable' ? componentIdOf(mapEntry, components) : null;
    const authority = {
      consumerId: consumer,
      component: typeof section.component === 'string' ? section.component : undefined,
      sources: normalized && normalized.kind === 'writer' ? normalized.sources : [],
    };
    const role = collectionRoleOf(section);
    // One thin-resolution rule everywhere: the effective key follows the
    // image-variant selection regardless of build status, so a needs-creation
    // base entry with variant "image" reads the variant's declaration.
    const thinKey = thinFormKeyOf(section, components);
    const thinForm = thinFormDeclares(components[thinKey], thinKey);
    return { section, label, normalized, consumer, authorityError, layoutMounted, componentProps, unreadableComponent, authority, role, thinForm };
  });

  // Pages a composition renders: each template member on its writer route, or
  // '/' + slug when the member has no writer page or no route frontmatter;
  // a single-page composition on its own page route.
  const compositionPages = (comp) => {
    if (Array.isArray(comp.pages)) {
      return comp.pages.map((slug) => {
        const writerPage = buildPages.get(slug) || writerPages.get(slug) || null;
        return { slug, writerPage, route: normalizeRouteValue(writerPage && writerPage.route ? writerPage.route : '/' + slug) };
      });
    }
    const route = typeof comp.page === 'string' ? normalizeRouteValue(comp.page) : null;
    const slug = route === null ? 'unknown' : (route.replace(/^\//, '') || 'home');
    return [{ slug, writerPage: buildPages.get(comp.slug) || writerPages.get(slug) || (route === null ? null : writerRoutes.get(route) || null), route }];
  };
  const pages = compositionPages(composition);

  // Rendered section ids: every composition's active sections render their
  // consumer id on the section root, so those ids replace website writer
  // heading slugs. Landing census keeps its own anchor contract.
  const renderedCompositions = [
    ...(flags['--compositions'] ? readCompositionDir(flags['--compositions']) : []),
    composition,
  ];
  for (const comp of renderedCompositions) {
    const entries = sectionsOf(comp).map((section) => ({ section, ...authorityOf(section) }));
    for (const page of compositionPages(comp)) {
      if (page.route === null) continue;
      const ids = entries
        .filter((entry) => entry.consumer !== null && activeOn(entry, page.writerPage))
        .map((entry) => entry.consumer);
      const headingAnchors = census ? (fragments[page.route] || []) : [];
      fragments[page.route] = [...new Set([...headingAnchors, ...ids])];
    }
  }

  // With a bound component library a pre-pass joins the inner ids of the
  // components each member actually mounts — components whose map entry
  // carries mount: "layout", each active section's component (conditional
  // sections count only where they resolve), and each active section's
  // content_atoms whose condition is 'always' — into that member route's
  // anchor list before any member check runs, so same-page and cross-route
  // fragment refs resolve per member.
  // Members without a writer route also gain that route as their own so
  // '#frag' resolves against it. The mounted ids that are not
  // a data-section root are the member's bound markup for id-collision.
  const memberLooseIds = new Map();
  if (isTemplate && libraryAnchors !== null) {
    for (const { slug, writerPage: memberWriterPage, route: memberRoute } of pages) {
      const mounted = new Set();
      for (const [id, mapEntry] of Object.entries(components)) {
        if (mapEntry && mapEntry.mount === 'layout') mounted.add(id);
      }
      for (const entry of normalizedSections) {
        if (!activeOn(entry, memberWriterPage)) continue;
        if (typeof entry.section.component === 'string') mounted.add(entry.section.component);
        for (const atom of Array.isArray(entry.section.content_atoms) ? entry.section.content_atoms : []) {
          if (atom && atom.condition === 'always' && typeof atom.atom === 'string') mounted.add(atom.atom);
        }
      }
      const joined = new Set(fragments[memberRoute] || []);
      for (const compId of mounted) {
        for (const id of libraryAnchors.get(compId) || []) joined.add(id);
      }
      fragments[memberRoute] = [...joined];
      memberLooseIds.set(slug, new Set([...mounted].flatMap((compId) => libraryLooseIds.get(compId) || [])));
    }
  }

  for (const { slug, writerPage, route: memberRoute } of pages) {
    const pageArg = {
      slug,
      routes: [...knownRoutes, slug + ''],
      route: writerPage && writerPage.route
        ? writerPage.route
        : (isTemplate ? memberRoute
          : (typeof composition.page === 'string' ? composition.page : null)),
    };
    if (writerPage && writerPage.route) pageArg.routes.push(writerPage.route);

    // Bound mockup ids join the page's rendered section consumer ids.
    if (mockupAnchors) {
      const mockupRoutes = new Set();
      if (typeof pageArg.route === 'string') mockupRoutes.add(normalizeRouteValue(pageArg.route));
      if (typeof composition.page === 'string') mockupRoutes.add(normalizeRouteValue(composition.page));
      for (const route of mockupRoutes) {
        if (route.length === 0) continue;
        fragments[route] = [...(fragments[route] || []), ...mockupAnchors];
      }
    }

    const active = normalizedSections.filter((entry) => activeOn(entry, writerPage));

    const boundLooseIds = isTemplate ? (memberLooseIds.get(slug) || new Set()) : mockupLooseIds;
    for (const entry of active) {
      if (entry.consumer !== null && (boundLooseIds.has(entry.consumer) || active.some((other) =>
        other !== entry && other.consumer === entry.consumer &&
        entry.normalized.kind !== 'canonical' && other.normalized.kind !== 'canonical'))) {
        report(slug, entry.consumer, 'id-collision', entry.consumer);
      }
    }

    // Page inventory covers every writer source in the file so refs and
    // sibling claims resolve even when a section lists a subset.
    const normalizedSources = writerPage
      ? [...writerPage.sections.entries()].map(([id, markdown]) =>
        ({ id, markdown, landingCopy: writerPage.landingCopy }))
      : [];
    const inventory = buildInventory(normalizedSources);

    for (const entry of active) {
      const consumer = entry.consumer ||
        (entry.section.binding && entry.section.binding.consumer_id) ||
        entry.section.component || 'unknown';
      if (entry.authorityError) {
        report(slug, consumer, 'error', entry.authorityError.code + ': ' + entry.authorityError.message);
        continue;
      }
      if (entry.layoutMounted) {
        report(slug, consumer, 'layout-mounted', entry.section.component);
        continue;
      }
      if (entry.unreadableComponent !== null) {
        report(slug, consumer, 'props-unavailable',
          entry.unreadableComponent + ':unreadable');
      }
      const binding = entry.section.binding;
      if (!binding || typeof binding !== 'object') {
        report(slug, consumer, 'binding-missing',
          typeof entry.section.component === 'string' ? entry.section.component : entry.label);
        continue;
      }
      const siblings = active.filter((other) =>
        other !== entry &&
        entry.normalized.kind === 'writer' && other.normalized && other.normalized.kind === 'writer' &&
        entry.normalized.sources.some((source) => other.normalized.sources.includes(source)))
        .map((other) => other.section.binding)
        .filter((other) => other && typeof other === 'object');
      const sectionFindings = checkBinding(binding, inventory, entry.componentProps, pageArg, {
        producer: PRODUCER,
        sectionProps: entry.section.props,
        siblings,
        authority: entry.authority,
        assetRoot,
        fragments,
        buildUnits: writerPage?.buildUnits,
        businessContact,
        role: entry.role,
        thinForm: entry.thinForm,
      });
      findings.push(...sectionFindings);
      const conditionResolved = entry.normalized && entry.normalized.kind === 'writer' &&
        entry.section.conditional === true && writerPage
        ? entry.normalized.sources.some((source) => writerPage.sections.has(source))
        : true;
      const actionResult = checkActionSection({
        section: entry.section,
        binding,
        inventory,
        page: pageArg,
        formsConfig,
        conditionResolved,
        producer: PRODUCER,
      });
      findings.push(...actionResult.findings);
      for (const item of actionResult.unverified) {
        console.log(['UNVERIFIED', item.page, item.consumerId, 'delivery-unverified', item.action].join(' '));
      }
    }
  }

  if (flags['--coverage-log']) {
    const errors = checkCoverageChoices(fs.readFileSync(flags['--coverage-log'], 'utf8'),
      findings.filter((finding) => finding.rule === 'unbound-unit').map((finding) => ({ page: finding.page, target: finding.target })));
    if (errors.length > 0) halt('INVALID_COVERAGE_CHOICE', errors.join('; '));
  }

  for (const finding of findings) {
    const line = [finding.page, finding.consumerId, finding.rule, finding.target, finding.producer].join(' ');
    // Unmatched writer units are printed evidence for the model, never a
    // blocking finding (extraction-coverage-evidence, #644).
    console.log(finding.rule === 'unbound-unit' ? 'EVIDENCE ' + line : line);
  }
  process.exit(findings.some((finding) => finding.rule !== 'unbound-unit') ? 1 : 0);
}

main();
