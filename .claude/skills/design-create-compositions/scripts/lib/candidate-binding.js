/**
 * candidate-binding — shared function-check module for candidate bindings and
 * extracted entries (plan.md D3, D4, D5; brief AC1-AC4).
 *
 * buildInventory(normalizedSources) parses writer markdown into addressable
 * units and relations. normalizedSources is an ordered array
 *   [{ id: "<source-id>", markdown: "<writer markdown>" }, ...]
 * Each source's markdown is section or page body text; HTML comments, the
 * "<!-- METADATA -->" tail and authoring markers never produce units.
 *
 *   -> { sources: string[],
 *        units:   [{ id: "<source>#<local-id>", kind, source_ref }],
 *        relations: [{ kind: 'price-of'|'step-order'|'link-target'|'caption-of',
 *                      from, to }] }
 *
 * Unit kinds: heading | paragraph | list | table-row | table-row-part |
 * ordered-step | link | image-ref. Heading units are containers: binding a
 * heading claims every unit nested under it until the next heading of same
 * or shallower level. Local ids: headings use their slug; other kinds use
 * "<kind>-<n>" per source. A table-row carrying a priced cell emits two
 * child part units — "<row-localId>.service" (first cell) and
 * "<row-localId>.price" (first priced cell) — with .container = the row id;
 * price-of runs part -> part inside the same row. link units carry .href,
 * image-ref units carry .src, caption paragraphs carry .caption, table-row
 * units carry .cells.
 *
 * checkBinding(binding, inventory, componentProps, page, producerOrOptions)
 *   binding:        { consumer_id, sources: string[], component,
 *                     props: { <prop>: { ref: "<source>[#<unit-or-h3-slug>]"
 *                                     |    ["<source>[#<unit-or-h3-slug>]", ...]
 *                                     | { literal: <any> } },
 *                     shown: string[], settings?: string[],
 *                     shared_with?: (string|{...binding})[] }
 *                   A ref list claims each ref's units in list order, so one
 *                   prop may consume several sources.
 *   componentProps: { <prop>: { required?, shape?: 'scalar'|'array'|'object'|null,
 *                             tsType?: 'string'|'number'|'boolean'|null,
 *                             itemFields?: string[] } }
 *   page:           { slug: string, routes: string[], route?: string }
 *                   route is the page's own normalized route, used for
 *                   same-page '#frag' lookups; absent means unprovable.
 *   options:        string stamped on every finding as producer
 *                   (default 'design-create-compositions'), or an object:
 *                   { producer?: string,
 *                     siblings?: [{...binding}],   // this page's other binding
 *                                                  // objects; enables shared-
 *                                                  // source coverage and n1
 *                     authority?: { consumerId?: string,   // expected
 *                                   component?: string,    // section authority;
 *                                   sources?: string[] },  // mismatches emit
 *                                                          // binding-invalid
 *                     assetRoot?: string,          // absolute path root; media
 *                                                  // values must exist on disk
 *                                                  // beneath it
 *                     assetExists?: (path) => boolean,   // injected resolver;
 *                                                  // derived from assetRoot
 *                                                  // when absent
 *                     fragments?: Record<string, string[]>,  // normalized
 *                                                  // route -> anchor slugs;
 *                                                  // absent keeps legacy
 *                                                  // lenient '#' handling
 *                     buildUnits?: WriterUnit[], // the page-data build's units
 *                                                  // for a manifest-listed page:
 *                                                  // a ref that resolves here
 *                                                  // but not in the build's
 *                                                  // reader is dangling;
 *                                                  // absent skips that check
 *                     sectionProps?: Record<string, unknown>, // the section
 *                                                  // entry's own props;
 *                                                  // composed values there
 *                                                  // can witness a settings
 *                                                  // path
 *                     businessContact?: { phone?: string,    // business-
 *                                        email?: string } } // source values;
 *                                                  // absent skips contact-
 *                                                  // mismatch
 *   -> findings [{ page, consumerId, target, rule, producer }]; rule is one of
 *      unbound-unit | broken-relation | n1-unresolved | binding-invalid |
 *      props-misfit | blank-shown | unresolved-ref | placeholder-target |
 *      contact-mismatch. (props-unavailable is emitted by the CLI driver,
 *      not checkBinding.) Placeholder wins over unresolved-ref at every
 *      link-target call site; broken '#frag' anchors are unresolved-ref.
 *      unbound-unit is a printed-evidence rule: both CLI drivers emit it as
 *      an EVIDENCE line that never counts toward the exit code. Literal prop
 *      values judge by value shape — paths, schemes, anchors and asset names
 *      are declared targets, every other string is a literal — never by prop
 *      name. binding.outside, an object map prop -> producer name, declares a
 *      shown prop fed by a step outside the writer file; a declared prop is
 *      exempt from blank-shown and a malformed map is binding-invalid.
 *      binding.settings, an optional list of field paths in vocabulary form
 *      (`linkTarget`, `items[].icon`), names composed values that are not
 *      visitor text; each listed path must hold a composer-written value, as
 *      a binding literal or in section.props (options.sectionProps). A path
 *      bound by a ref or a projection, a path naming no composed value, or a
 *      settings value that is not a list of non-blank strings is
 *      binding-invalid.
 *
 * resolvePropValues(binding, inventory, componentProps) resolves every
 * binding prop to { values, units } without claim bookkeeping, for callers
 * (action-check) that need values but not findings. The resolvers themselves
 * live in _shared/libraries/binding-resolution and are re-exported here.
 *
 * The shared component loader's loadComponentProps parses frontmatter
 * "interface Props" without extends and "type Props = {...}" into the map
 * above. It returns {} for parseable source with no Props contract and null
 * for unparseable source or a declared contract it cannot read.
 * itemFields names required fields in array items. tsType names a primitive
 * scalar type. A null shape means the member's shape is unknown.
 */

const babelParser = require('@babel/parser');
const fs = require('fs');
const path = require('path');
const { slugifyN1Heading } = require('../../../dev-build-astro/scripts/lib/composition/n1-source.js');
const { collectionPropNames } = require('../../../dev-build-astro/scripts/lib/composition/section-contract.js');
const {
  parseRef,
  resolveRefTargets,
  propBinding,
  bindingPropsOf,
  valueBlank,
  resolvePropValue,
  resolvePropValues
} = require('../../../_shared/libraries/binding-resolution/index.js');

const SECTION_MARKER = /^<!--\s*\/?section[^>]*-->$/;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const METADATA_BOUNDARY = '<!-- METADATA -->';
const FRONTMATTER = /^---\n[\s\S]*?\n---\n/;

const HEADING = /^(#{1,6})\s+(.+)$/;
const ORDERED_ITEM = /^\s*\d+\.\s+\S/;
const UNORDERED_ITEM = /^\s*[-*+]\s+\S/;
const TABLE_LINE = /^\|.*\|$/;
const TABLE_SEPARATOR = /^\|[\s:|-]*-{3,}/;
const MD_LINK = /!?\[([^\]]*)\]\(([^)]+)\)/g;
const MD_IMAGE = /^!\[([^\]]*)\]\(([^)]+)\)$/;
const MEDIA_PATH_LINE = /^media_path\s*:\s*(\S+)$/;
const CAPTION_LINE = /^(?:\*([^*]+)\*|_([^_]+)_|caption\s*:\s*(.+))$/i;
// A price cell is a non-label cell (never cells[0]) holding a digit run
// immediately beside $, € or £ (one space allowed), or a standalone
// currency-code token beside a digit run. Digits alone — dimensions, steel
// grades, model codes — are not price evidence (price-cell-evidence, 2a).
const PRICE_CELL = /\d ?[$€£]|[$€£] ?\d|\b(?:EUR|USD|GBP|AUD|CAD|NZD|CHF|HRK) \d|\d \b(?:EUR|USD|GBP|AUD|CAD|NZD|CHF|HRK)\b/;

const HREF_PROP = /href$/i;
const ACTION_PROP = /^action$/i;
// Deferred pre-provision intent token: a form action carrying this literal
// means the delivery endpoint is wired after provisioning, not a URL.
const PROVIDER_MARKERS = new Set(['formspark']);

// Landing-copy roles: the producer contract
// (write-draft-landing-copy/kit/landing-page-copy.template.md) names its H1
// title and marks every `##`/`###` heading in the written file as a structural
// label, not rendered copy. Sources whose file carries that title get a
// `landingCopy` flag from their reader; headings at the contract's label
// levels inside them are `role: 'label'` units — still parseable, claimable
// and valid containers, only exempt from required-copy findings.
const LANDING_COPY_CONTRACT = path.resolve(__dirname,
  '../../../write-draft-landing-copy/kit/landing-page-copy.template.md');
const LANDING_COPY_TITLE = /^#\s+Landing Page Copy:/m;

// isLandingCopyMarkdown(text) -> boolean: the file declares the contract's
// H1 title line.
function isLandingCopyMarkdown(text) {
  return typeof text === 'string' && LANDING_COPY_TITLE.test(text);
}

// landingLabelLevels() -> Set<number>: the heading levels the contract
// declares, read from the template file once per process. An unreadable or
// heading-less contract yields an empty set — no label roles, never a halt
// inside a check.
let cachedLabelLevels = null;
function landingLabelLevels() {
  if (cachedLabelLevels !== null) return cachedLabelLevels;
  cachedLabelLevels = new Set();
  try {
    const contract = fs.readFileSync(LANDING_COPY_CONTRACT, 'utf8');
    for (const line of contract.split('\n')) {
      const heading = line.trim().match(HEADING);
      if (heading) cachedLabelLevels.add(heading[1].length);
    }
  } catch (error) {
    // absent contract: no label roles
  }
  return cachedLabelLevels;
}
const SUBMIT_PROP = /submit/i;
const LABEL_PROP = /text$|label$|title$/i;
const MEDIA_PROP = /^(media_path|mediaPath|src|image|photo|poster)$/;
const CAPTION_PROP = /caption|^alt$/i;
const PHONE_PROP = /(phone|telephone|fax|(^|_)tel(_|$|[A-Z]))/i;
const EMAIL_PROP = /e-?mail/i;

const EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:\S/i;
const ASSET_EXT = /\.(png|jpe?g|gif|webp|avif|svg|mp4|webm|mov|pdf|ico)$/i;
const PLACEHOLDER_TOKENS = new Set([
  'todo', 'tbd', 'xxx', 'placeholder', 'lorem', 'lorem-ipsum', 'changeme',
  'change-me', 'your-link-here', 'link-here', 'insert-link-here',
  'coming-soon', 'null', 'undefined', 'test', 'example',
]);
const PLACEHOLDER_HOSTS = new Set(['example.com', 'example.org', 'example.net']);

// --------------------------------------------------------------------------
// buildInventory
// --------------------------------------------------------------------------

function cleanSourceMarkdown(markdown) {
  let text = String(markdown == null ? '' : markdown).replace(/\r\n/g, '\n');
  const metaIndex = text.indexOf(METADATA_BOUNDARY);
  if (metaIndex !== -1) text = text.slice(0, metaIndex);
  text = text.replace(FRONTMATTER, '');
  return text.replace(HTML_COMMENT, '').split('\n');
}

function captionText(line) {
  const match = line.match(CAPTION_LINE);
  if (!match) return null;
  const body = (match[1] || match[2] || match[3] || '').trim();
  return body.length > 0 ? body : null;
}

function parseSourceUnits(sourceId, lines) {
  const units = [];
  const counters = {};
  const localId = (kind) => {
    counters[kind] = (counters[kind] || 0) + 1;
    return kind + '-' + counters[kind];
  };
  const make = (kind, extra) => {
    const unit = {
      id: sourceId + '#' + extra.localId,
      kind,
      source_ref: sourceId,
    };
    for (const [key, value] of Object.entries(extra)) {
      if (key !== 'localId') unit[key] = value;
    }
    unit.localId = extra.localId;
    units.push(unit);
    return unit;
  };

  let paragraph = [];
  const flushParagraph = () => {
    const text = paragraph.join(' ').trim();
    paragraph = [];
    if (text.length === 0) return;
    make('paragraph', { localId: localId('paragraph'), text });
  };

  let inFence = false;
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (/^(```|~~~)/.test(trimmed)) {
      inFence = !inFence;
      flushParagraph();
      continue;
    }
    if (inFence) continue;
    if (trimmed.length === 0 || SECTION_MARKER.test(trimmed)) {
      flushParagraph();
      continue;
    }
    const heading = trimmed.match(HEADING);
    if (heading) {
      flushParagraph();
      const level = heading[1].length;
      const text = heading[2].trim();
      const slug = slugifyN1Heading(text) || localId('heading');
      make('heading', { localId: slug, slug, level, text });
      continue;
    }
    if (ORDERED_ITEM.test(rawLine)) {
      flushParagraph();
      make('ordered-step', {
        localId: localId('ordered-step'),
        text: trimmed.replace(/^\d+\.\s+/, ''),
      });
      continue;
    }
    if (UNORDERED_ITEM.test(rawLine)) {
      flushParagraph();
      make('list', {
        localId: localId('list'),
        text: trimmed.replace(/^[-*+]\s+/, ''),
      });
      continue;
    }
    if (TABLE_LINE.test(trimmed)) {
      flushParagraph();
      if (TABLE_SEPARATOR.test(trimmed)) continue;
      const cells = trimmed.slice(1, -1).split('|').map((cell) => cell.trim());
      make('table-row', { localId: localId('table-row'), cells, text: cells.join(' ') });
      continue;
    }
    const mediaLine = trimmed.match(MEDIA_PATH_LINE);
    if (mediaLine) {
      flushParagraph();
      make('image-ref', { localId: localId('image-ref'), src: mediaLine[1], text: mediaLine[1] });
      continue;
    }
    const image = trimmed.match(MD_IMAGE);
    if (image) {
      flushParagraph();
      make('image-ref', {
        localId: localId('image-ref'),
        src: image[2].trim(),
        alt: image[1].trim(),
        text: image[1].trim(),
      });
      continue;
    }
    const caption = captionText(trimmed);
    if (caption !== null) {
      flushParagraph();
      make('paragraph', { localId: localId('paragraph'), text: caption, caption: true });
      continue;
    }
    paragraph.push(trimmed);
  }
  flushParagraph();
  return units;
}

// Inline link extraction plus the four structural relations. link-target
// runs unit -> href string; the other three run unit -> unit. A priced
// table-row also gains service/price part units and a same-row price-of.
function deriveRelations(units) {
  const relations = [];
  const bySource = new Map();
  for (const unit of units) {
    if (!bySource.has(unit.source_ref)) bySource.set(unit.source_ref, []);
    bySource.get(unit.source_ref).push(unit);
  }
  for (const [sourceId, sourceUnits] of bySource) {
    let lastImage = null;
    let blockedImage = null;
    let previousStep = null;
    let linkCounter = 0;
    for (const unit of sourceUnits) {
      if (unit.kind === 'table-row') {
        const priceCell = unit.cells.slice(1).find((cell) => PRICE_CELL.test(cell));
        if (priceCell !== undefined) {
          const parts = [
            { localId: unit.localId + '.service', text: unit.cells[0] || '' },
            { localId: unit.localId + '.price', text: priceCell },
          ];
          for (const part of parts) {
            units.push({
              id: sourceId + '#' + part.localId,
              kind: 'table-row-part',
              source_ref: sourceId,
              localId: part.localId,
              text: part.text,
              container: unit.id,
            });
          }
          relations.push({
            kind: 'price-of',
            from: sourceId + '#' + parts[0].localId,
            to: sourceId + '#' + parts[1].localId,
          });
        }
        continue;
      }
      if (unit.kind === 'ordered-step') {
        if (previousStep) relations.push({ kind: 'step-order', from: previousStep.id, to: unit.id });
        previousStep = unit;
        continue;
      }
      previousStep = null;
      if (unit.kind === 'image-ref') {
        lastImage = unit;
        blockedImage = null;
        continue;
      }
      if (unit.kind === 'paragraph' && unit.caption && lastImage && lastImage !== blockedImage) {
        relations.push({ kind: 'caption-of', from: unit.id, to: lastImage.id });
        blockedImage = lastImage;
      } else if (unit.kind === 'paragraph' && lastImage) {
        lastImage = null;
      }
      const text = unit.text || '';
      let match;
      MD_LINK.lastIndex = 0;
      while ((match = MD_LINK.exec(text)) !== null) {
        if (match[0].startsWith('!')) continue;
        linkCounter += 1;
        const linkUnit = {
          id: sourceId + '#link-' + linkCounter,
          kind: 'link',
          source_ref: sourceId,
          localId: 'link-' + linkCounter,
          text: match[1].trim(),
          href: match[2].trim(),
          container: unit.id,
        };
        units.push(linkUnit);
        relations.push({ kind: 'link-target', from: linkUnit.id, to: linkUnit.href });
      }
    }
  }
  return relations;
}

// Heading containment: a heading claims every unit nested until the next
// heading of same-or-shallower level; other units record the closest heading.
function assignContainers(units) {
  const bySource = new Map();
  for (const unit of units) {
    if (!bySource.has(unit.source_ref)) bySource.set(unit.source_ref, []);
    bySource.get(unit.source_ref).push(unit);
  }
  for (const sourceUnits of bySource.values()) {
    const stack = [];
    for (const unit of sourceUnits) {
      if (unit.kind === 'heading') {
        while (stack.length > 0 && stack[stack.length - 1].level >= unit.level) stack.pop();
        if (stack.length > 0) unit.container = stack[stack.length - 1].id;
        stack.push(unit);
      } else if (stack.length > 0 && unit.kind !== 'table-row-part') {
        unit.container = stack[stack.length - 1].id;
      }
    }
  }
}

function buildInventory(normalizedSources) {
  const sources = Array.isArray(normalizedSources) ? normalizedSources : [];
  const units = [];
  const sourceIds = [];
  const labelLevels = landingLabelLevels();
  for (const source of sources) {
    if (!source || typeof source.id !== 'string') continue;
    sourceIds.push(source.id);
    const parsed = parseSourceUnits(source.id, cleanSourceMarkdown(source.markdown));
    if (source.landingCopy === true && labelLevels.size > 0) {
      for (const unit of parsed) {
        if (unit.kind === 'heading' && labelLevels.has(unit.level)) unit.role = 'label';
      }
    }
    units.push(...parsed);
  }
  const relations = deriveRelations(units);
  assignContainers(units);
  return { sources: sourceIds, units, relations };
}

// --------------------------------------------------------------------------
// sibling bindings
// --------------------------------------------------------------------------

function siblingObjects(binding) {
  const shared = Array.isArray(binding.shared_with) ? binding.shared_with : [];
  return shared.filter((entry) => entry && typeof entry === 'object' && !Array.isArray(entry));
}

// --------------------------------------------------------------------------
// unresolved-ref helpers
// --------------------------------------------------------------------------

function normalizeRouteValue(route) {
  let normalized = String(route).toLowerCase().split('#')[0].split('?')[0];
  if (!normalized.startsWith('/')) normalized = '/' + normalized;
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized.length === 0 ? '/' : normalized;
}

// Allowed ref values: no javascript:/data:/.. segments or protocol-relative URLs;
// internal links must normalize onto page.routes; media values must live
// under /.spec/ or /public/ and, when assetExists is supplied, exist on disk.
// A '#frag' suffix resolves against the fragments map (normalized route ->
// anchor slugs) when supplied: same-page links use ownRoute, '/route/#frag'
// uses its route. Unknown routes and a null map pass (unprovable, not
// broken); '#top' is HTML top-of-document navigation and always passes.
function refValueResolves(value, media, routes, assetExists, fragments, ownRoute) {
  const text = String(value).trim();
  if (/^(javascript|data):/i.test(text)) return false;
  if (/(^|\/)\.\.(\/|$)/.test(text)) return false;
  if (/^\/\//.test(text)) return false;
  if (media) {
    if (!text.startsWith('/.spec/') && !text.startsWith('/public/')) return false;
    return typeof assetExists === 'function' ? assetExists(text) : true;
  }
  if (/^https?:\/\//i.test(text)) return URL.canParse(text);
  if (/^(tel|mailto|sms):\S+$/i.test(text)) return true;
  if (EXTERNAL_SCHEME.test(text)) return false;
  const hash = text.indexOf('#');
  if (hash === -1) {
    if (!text.startsWith('/')) return false;
    return routes.has(normalizeRouteValue(text));
  }
  const base = text.slice(0, hash);
  const frag = text.slice(hash + 1);
  if (base.length > 0) {
    if (!base.startsWith('/')) return false;
    if (!routes.has(normalizeRouteValue(base))) return false;
  }
  if (frag.length === 0) return base.length > 0;
  if (frag.toLowerCase() === 'top') return true;
  if (fragments === undefined || fragments === null) return true;
  const targetRoute = base.length > 0 ? normalizeRouteValue(base) : ownRoute;
  if (typeof targetRoute !== 'string' || targetRoute.length === 0) return true;
  const anchors = fragments[targetRoute];
  if (!Array.isArray(anchors)) return true;
  const wanted = frag.toLowerCase();
  return anchors.some((anchor) => String(anchor).toLowerCase() === wanted);
}

// Placeholder targets: bare '#' counts, as does a whole value (one leading
// '#' stripped, scheme prefixes stripped) matching a placeholder token or a
// placeholder host. Whole-value only: '/test/' is a route, 'test' is not.
function isPlaceholderTarget(value) {
  const text = String(value).trim();
  if (text === '#') return true;
  let bare = text.startsWith('#') ? text.slice(1) : text;
  bare = bare.replace(/^(mailto|tel|sms|fax):/i, '');
  if (PLACEHOLDER_TOKENS.has(bare.toLowerCase())) return true;
  const at = bare.lastIndexOf('@');
  if (at !== -1 && !bare.slice(at).includes('/')) {
    const domain = bare.slice(at + 1).toLowerCase().replace(/^www\./, '');
    if (PLACEHOLDER_HOSTS.has(domain)) return true;
  }
  const hostMatch = bare.toLowerCase().match(/^(?:[a-z][a-z0-9+.-]*:\/\/)?([^/:?#\s]+)/);
  if (!hostMatch) return false;
  return PLACEHOLDER_HOSTS.has(hostMatch[1].replace(/^www\./, ''));
}

function looksLikeRef(value) {
  const text = String(value).trim();
  return /^(\/|\.\.?\/|#)/.test(text) || EXTERNAL_SCHEME.test(text) || ASSET_EXT.test(text);
}

// --------------------------------------------------------------------------
// props misfit
// --------------------------------------------------------------------------

function propsMisfit(spec, value) {
  if (!spec || !spec.shape) return false;
  if (spec.shape === 'array') {
    if (!Array.isArray(value)) return !valueBlank(value);
    const itemFields = Array.isArray(spec.itemFields) ? spec.itemFields : [];
    if (itemFields.length === 0) return false;
    return value.some((item) => {
      if (item === null || typeof item !== 'object' || Array.isArray(item)) return true;
      return itemFields.some((field) => valueBlank(item[field]));
    });
  }
  if (spec.shape === 'object') {
    return !valueBlank(value) && (typeof value !== 'object' || Array.isArray(value));
  }
  if (spec.tsType) return typeof value !== spec.tsType;
  return Array.isArray(value) && value.length > 0;
}

// Scalar paths a composed value tree holds, in vocabulary form: object
// fields join with '.', array items append '[]'.
function composedScalarPaths(value, path, out) {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    if (path.length > 0) out.add(path);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) composedScalarPaths(item, path + '[]', out);
    return out;
  }
  if (value !== null && typeof value === 'object') {
    for (const [fieldName, child] of Object.entries(value)) {
      composedScalarPaths(child, path.length > 0 ? path + '.' + fieldName : fieldName, out);
    }
  }
  return out;
}

// --------------------------------------------------------------------------
// checkBinding
// --------------------------------------------------------------------------

function checkBinding(binding, inventory, componentProps, page, producer) {
  const options = producer && typeof producer === 'object' && !Array.isArray(producer)
    ? producer
    : { producer };
  const producerName = typeof options.producer === 'string' ? options.producer : 'design-create-compositions';
  const siblings = Array.isArray(options.siblings) ? options.siblings : siblingObjects(binding);
  const props = componentProps && typeof componentProps === 'object' ? componentProps : {};
  const routes = new Set((page && Array.isArray(page.routes) ? page.routes : []).map(normalizeRouteValue));
  const assetExists = typeof options.assetExists === 'function'
    ? options.assetExists
    : (typeof options.assetRoot === 'string' && options.assetRoot.length > 0
      ? (p) => fs.existsSync(path.join(options.assetRoot, p))
      : null);
  const fragments = options.fragments && typeof options.fragments === 'object' && !Array.isArray(options.fragments)
    ? options.fragments
    : null;
  const ownRoute = page && typeof page.route === 'string' && page.route.length > 0
    ? normalizeRouteValue(page.route)
    : null;
  // Single choke point for link-target verdicts: placeholder wins over
  // unresolved-ref at every call site.
  const targetVerdict = (href) => {
    if (isPlaceholderTarget(href)) return 'placeholder';
    return refValueResolves(href, false, routes, assetExists, fragments, ownRoute) ? 'ok' : 'bad';
  };
  const consumerId = binding && typeof binding.consumer_id === 'string'
    ? binding.consumer_id
    : (binding && typeof binding.consumer === 'string' ? binding.consumer : 'unknown');
  const findings = [];
  const emit = (rule, target) => {
    findings.push({ page: page.slug, consumerId, target, rule, producer: producerName });
  };
  const emitOnce = (seen, rule, target) => {
    if (seen.has(target)) return;
    seen.add(target);
    emit(rule, target);
  };

  const bindingProps = bindingPropsOf(binding);
  const mySources = Array.isArray(binding.sources) ? binding.sources : [];
  const mySourcesSet = new Set(mySources);
  const unitsById = new Map(inventory.units.map((unit) => [unit.id, unit]));

  // --- binding-invalid -------------------------------------------------------
  // Authority comparison (options.authority) and contract rule 21 (every ref
  // element's source must be declared in binding.sources). Each defect emits
  // its own deduped finding.
  const invalidSeen = new Set();
  const authority = options.authority && typeof options.authority === 'object' ? options.authority : null;
  if (authority) {
    if (typeof authority.consumerId === 'string' && authority.consumerId.length > 0 &&
        binding.consumer_id !== authority.consumerId) {
      emitOnce(invalidSeen, 'binding-invalid', 'consumer_id=' + binding.consumer_id);
    }
    if (typeof authority.component === 'string' && authority.component.length > 0 &&
        binding.component !== authority.component) {
      emitOnce(invalidSeen, 'binding-invalid', 'component=' + binding.component);
    }
    if (Array.isArray(authority.sources) &&
        (mySources.length !== authority.sources.length ||
         mySources.some((source, index) => source !== authority.sources[index]))) {
      emitOnce(invalidSeen, 'binding-invalid', 'sources=' + JSON.stringify(mySources));
    }
  }
  // Declared outside-source props: an object map prop -> producer name the
  // composer writes for data a step outside the writer file fills (4a).
  const outside = new Set();
  if (binding.outside !== undefined) {
    const valid = binding.outside !== null && typeof binding.outside === 'object' &&
      !Array.isArray(binding.outside) &&
      Object.values(binding.outside).every((value) =>
        typeof value === 'string' && value.trim().length > 0);
    if (valid) Object.keys(binding.outside).forEach((prop) => outside.add(prop));
    else emitOnce(invalidSeen, 'binding-invalid', 'outside=' + JSON.stringify(binding.outside));
  }

  const claimed = new Set();
  const propUnits = {};
  const propValues = {};
  const propBound = {};
  const danglingRefs = [];
  for (const [prop, raw] of Object.entries(bindingProps)) {
    // One prop holds one source: a raw value carrying projection beside ref
    // or literal is refused before propBinding can shadow the extra key.
    if (raw !== null && typeof raw === 'object' && !Array.isArray(raw) &&
        Object.prototype.hasOwnProperty.call(raw, 'projection') &&
        (Object.prototype.hasOwnProperty.call(raw, 'ref') ||
         Object.prototype.hasOwnProperty.call(raw, 'literal'))) {
      emitOnce(invalidSeen, 'binding-invalid', prop);
    }
    const bound = propBinding(raw);
    propBound[prop] = bound;
    const resolved = resolvePropValue(props[prop], bound, inventory);
    propValues[prop] = resolved.value;
    propUnits[prop] = resolved.units;
    for (const unit of resolved.units) claimed.add(unit.id);
    if (bound.kind === 'ref') {
      for (const ref of bound.refs) {
        if (resolved.dangling.includes(ref) ||
            (options.buildUnits && resolveRefTargets(ref, { units: options.buildUnits }).missing)) {
          danglingRefs.push(ref);
        }
        if (!mySourcesSet.has(parseRef(ref).source)) {
          emitOnce(invalidSeen, 'binding-invalid', 'ref=' + ref);
        }
      }
    }
  }
  // Declared settings: each listed path must name a composed scalar value,
  // from a binding literal or section.props; a ref- or projection-bound root
  // prop is writer or projected copy and can never be listed.
  if (binding.settings !== undefined) {
    const validSettings = Array.isArray(binding.settings) &&
      binding.settings.every((entry) => typeof entry === 'string' && entry.trim().length > 0);
    if (!validSettings) {
      emitOnce(invalidSeen, 'binding-invalid', 'settings=' + JSON.stringify(binding.settings));
    } else {
      const composed = new Set();
      for (const [prop, bound] of Object.entries(propBound)) {
        if (bound.kind === 'literal') composedScalarPaths(bound.value, prop, composed);
      }
      const sectionProps = options.sectionProps && typeof options.sectionProps === 'object' &&
        !Array.isArray(options.sectionProps) ? options.sectionProps : {};
      composedScalarPaths(sectionProps, '', composed);
      for (const entry of binding.settings) {
        const root = entry.match(/^[^.[]*/)[0];
        if (propBound[root] && propBound[root].kind !== 'literal') {
          emitOnce(invalidSeen, 'binding-invalid', entry);
        } else if (!composed.has(entry)) {
          emitOnce(invalidSeen, 'binding-invalid', entry);
        }
      }
    }
  }

  // Claiming a row part counts as claiming its container row.
  for (const unit of inventory.units) {
    if (unit.kind === 'table-row-part' && claimed.has(unit.id)) claimed.add(unit.container);
  }

  // Sibling claims: units claimed by the other bindings this binding shares
  // sources with, for collision detection and shared-source coverage.
  const siblingClaims = new Map();
  for (const sibling of siblings) {
    const sibId = sibling.consumer_id || sibling.id || sibling.consumer || 'unknown';
    for (const raw of Object.values(bindingPropsOf(sibling))) {
      const bound = propBinding(raw);
      if (bound.kind !== 'ref') continue;
      for (const ref of bound.refs) {
        for (const unit of resolveRefTargets(ref, inventory).units) {
          if (!siblingClaims.has(unit.id)) siblingClaims.set(unit.id, sibId);
        }
      }
    }
  }

  const sharedSources = new Set(mySources.filter((source) =>
    siblings.some((sibling) => {
      const sibSources = Array.isArray(sibling.sources) ? sibling.sources : [];
      if (sibSources.includes(source)) return true;
      return Object.values(bindingPropsOf(sibling)).some((raw) => {
        const bound = propBinding(raw);
        return bound.kind === 'ref' &&
          bound.refs.some((ref) => parseRef(ref).source === source);
      });
    })
  ));
  const sharedIdsOnly = siblings.length === 0 &&
    (Array.isArray(binding.shared_with) ? binding.shared_with : [])
      .some((entry) => typeof entry === 'string');
  if (sharedIdsOnly) for (const source of mySources) sharedSources.add(source);

  // --- n1-unresolved -------------------------------------------------------
  const n1Seen = new Set();
  const unresolvedSeen = new Set();
  const uniqueH3Match = (source, frag) => inventory.units.filter((unit) =>
    unit.source_ref === source && unit.kind === 'heading' && unit.level === 3 &&
    (unit.slug === frag || unit.localId === frag)).length === 1;
  const uniqueHeadingMatch = (source, frag) => inventory.units.filter((unit) =>
    unit.source_ref === source && unit.kind === 'heading' &&
    (unit.slug === frag || unit.localId === frag)).length === 1;
  for (const ref of danglingRefs) {
    const { source, frag } = parseRef(ref);
    if (frag !== null && sharedSources.has(source)) {
      emitOnce(n1Seen, 'n1-unresolved', ref);
    } else {
      emitOnce(unresolvedSeen, 'unresolved-ref', ref);
    }
  }
  for (const [prop, bound] of Object.entries(propBound)) {
    if (bound.kind !== 'ref') continue;
    for (const ref of bound.refs) {
      const { source, frag, headingOnly } = parseRef(ref);
      if (sharedSources.has(source)) {
        const sliceOk = frag !== null && !danglingRefs.includes(ref) &&
          (headingOnly ? uniqueHeadingMatch(source, frag) : uniqueH3Match(source, frag));
        if (!sliceOk) emitOnce(n1Seen, 'n1-unresolved', ref);
      }
    }
    for (const unit of propUnits[prop] || []) {
      const other = siblingClaims.get(unit.id);
      if (other) emitOnce(n1Seen, 'n1-unresolved', unit.id + ' also claimed by ' + other);
    }
  }

  // --- broken-relation -----------------------------------------------------
  const brokenSeen = new Set();
  for (const relation of inventory.relations) {
    if (relation.kind === 'link-target') continue;
    const fromBound = claimed.has(relation.from);
    const toBound = claimed.has(relation.to);
    if (fromBound !== toBound) {
      emitOnce(brokenSeen, 'broken-relation', fromBound ? relation.to : relation.from);
      continue;
    }
  }
  // Ordered steps claimed by one prop must arrive in document order.
  const docIndex = new Map(inventory.units.map((unit, index) => [unit.id, index]));
  for (const units of options.orderedStepUnits ?? Object.values(propUnits)) {
    let max = -1;
    for (const unit of units) {
      if (unit.kind !== 'ordered-step') continue;
      const index = docIndex.get(unit.id);
      if (index < max) emitOnce(brokenSeen, 'broken-relation', unit.id);
      if (index > max) max = index;
    }
  }
  // caption bound to a different image than its caption-of partner: a
  // caption/alt prop resolves to a caption unit whose partner is not the
  // image unit bound to the single image prop. A caption prop resolving to
  // an image unit while a different image's bound caption exists is the
  // same crossing.
  const imageProps = [];
  const captionProps = [];
  for (const [prop, units] of Object.entries(propUnits)) {
    const captionUnits = units.filter((unit) => unit.kind === 'paragraph' && unit.caption);
    const imageUnits = units.filter((unit) => unit.kind === 'image-ref');
    if (CAPTION_PROP.test(prop)) {
      if (captionUnits.length > 0 || imageUnits.length > 0) {
        captionProps.push({ prop, captionUnits, imageUnits });
      }
      continue;
    }
    if (imageUnits.length > 0) imageProps.push({ prop, imageUnits });
  }
  for (const entry of captionProps) {
    const targets = imageProps.length === 1 ? imageProps[0].imageUnits : [];
    if (targets.length === 0) continue;
    for (const captionUnit of entry.captionUnits) {
      const partner = inventory.relations.find((relation) =>
        relation.kind === 'caption-of' && relation.from === captionUnit.id);
      if (!partner) continue;
      if (targets.every((unit) => unit.id !== partner.to)) {
        emitOnce(brokenSeen, 'broken-relation', captionUnit.id);
      }
    }
    for (const imageUnit of entry.imageUnits) {
      const wrongCaption = inventory.relations.find((relation) =>
        relation.kind === 'caption-of' && relation.to !== imageUnit.id &&
        claimed.has(relation.from) && claimed.has(relation.to) &&
        unitsById.has(relation.to) &&
        unitsById.get(relation.to).source_ref === imageUnit.source_ref);
      if (wrongCaption) emitOnce(brokenSeen, 'broken-relation', wrongCaption.from);
    }
  }

  // --- unresolved-ref --------------------------------------------------------
  const placeholderSeen = new Set();
  for (const ref of danglingRefs) {
    if (n1Seen.has(ref)) unresolvedSeen.add(ref);
  }
  for (const relation of inventory.relations) {
    if (relation.kind !== 'link-target') continue;
    if (!claimed.has(relation.from)) continue;
    const verdict = targetVerdict(relation.to);
    if (verdict === 'placeholder') {
      emitOnce(placeholderSeen, 'placeholder-target', relation.from + ' -> ' + relation.to);
    } else if (verdict === 'bad') {
      emitOnce(unresolvedSeen, 'unresolved-ref', relation.from + ' -> ' + relation.to);
    }
  }
  for (const unit of inventory.units) {
    if (unit.kind === 'image-ref' && claimed.has(unit.id) && unit.src &&
        !refValueResolves(unit.src, true, routes, assetExists)) {
      emitOnce(unresolvedSeen, 'unresolved-ref', unit.id + ' -> ' + unit.src);
    }
  }
  // The deferred-marker shape is binding-side: a bound action plus a bound,
  // non-blank submit prop marks a form CTA. Component Props stay out of the
  // test — pre-provision maps may carry unmatched entries (no readable Props),
  // the contract point in #248.
  for (const [prop, bound] of Object.entries(propBound)) {
    if (bound.kind !== 'literal') continue;
    const media = MEDIA_PROP.test(prop);
    // href and media props always check their literal target; every other
    // prop judges only the value's shape — a path, scheme, anchor or asset
    // name is a declared reference, any other string is a literal (#643:
    // an action hook like shopify-cart-add is not a link). Placeholder
    // tokens fail wherever they sit.
    const always = media || HREF_PROP.test(prop);
    const checkValue = (value) => {
      if (typeof value !== 'string') return;
      if (media) {
        if (!refValueResolves(value, media, routes, assetExists)) {
          emitOnce(unresolvedSeen, 'unresolved-ref', prop + '=' + value);
        }
        return;
      }
      const verdict = targetVerdict(value);
      if (verdict === 'placeholder') {
        emitOnce(placeholderSeen, 'placeholder-target', prop + '=' + value);
      } else if (verdict === 'bad' && (always || looksLikeRef(value))) {
        emitOnce(unresolvedSeen, 'unresolved-ref', prop + '=' + value);
      }
    };
    if (Array.isArray(bound.value)) bound.value.forEach(checkValue);
    else if (bound.value && typeof bound.value === 'object') {
      Object.values(bound.value).forEach(checkValue);
    } else checkValue(bound.value);
  }

  // --- props-misfit ----------------------------------------------------------
  // Membership: when the component's Props map is known, bound and shown prop
  // names must exist in it — a phantom key cannot certify source coverage.
  const knownProps = Object.keys(props);
  const misfitSeen = new Set();
  if (knownProps.length > 0) {
    for (const prop of Object.keys(bindingProps)) {
      if (!Object.prototype.hasOwnProperty.call(props, prop)) {
        emitOnce(misfitSeen, 'props-misfit', prop);
      }
    }
  }
  for (const [prop, value] of Object.entries(propValues)) {
    // Shape judgment applies only to literals: a ref carries provenance, not
    // the projected value — extraction re-judges the real extracted value.
    if (propBound[prop].kind !== 'literal') continue;
    if (propsMisfit(props[prop], value)) emitOnce(misfitSeen, 'props-misfit', prop);
  }

  // --- blank-shown -----------------------------------------------------------
  // A blank collection prop is valid when the component declares a thin
  // form for the section's shape role; scalar props judge exactly as before.
  const collectionProps = collectionPropNames(options.role);
  const thinForm = options.thinForm === true;
  const blankSeen = new Set();
  const shown = Array.isArray(binding.shown) ? binding.shown : [];
  if (knownProps.length > 0) {
    for (const prop of shown) {
      if (!Object.prototype.hasOwnProperty.call(props, prop)) {
        emitOnce(misfitSeen, 'props-misfit', prop);
      }
    }
  }
  for (const prop of shown) {
    if (outside.has(prop)) continue;
    if (collectionProps.has(prop) && thinForm) continue;
    if (propBound[prop] && propBound[prop].kind === 'projection') continue;
    if (!Object.prototype.hasOwnProperty.call(bindingProps, prop) || valueBlank(propValues[prop])) {
      emitOnce(blankSeen, 'blank-shown', prop);
    }
  }

  // --- CTA rule ----------------------------------------------------------------
  // Link CTA (no action/submit prop shown or bound): every bound-or-required
  // href prop must resolve as a link target and keep its paired label prop
  // bound and non-blank. A ref-bound href resolves when one of its claimed
  // link units resolves or, absent claimed link units, when the joined
  // resolved text carries a resolvable href. Form CTA (the binding shows or
  // binds an action/submit prop): shown form props follow blank-shown, and a
  // literal href value that is not a route is a fake href (unresolved-ref).
  // Form-ness is binding-side: component Props stay out of the test — one
  // component may serve form and form-less variants, and pre-provision maps
  // may carry unmatched entries (no readable Props), the contract point in
  // #248.
  // A Props-required action/submit prop must be bound whatever the binding
  // shows — this sweep is the only catcher of a required form prop the
  // section leaves empty; optional unshown props stay silent.
  const isForm = [...shown, ...Object.keys(bindingProps)]
    .some((name) => ACTION_PROP.test(name) || SUBMIT_PROP.test(name));
  const mdLinksOf = (text) => {
    const hrefs = [];
    let match;
    MD_LINK.lastIndex = 0;
    while ((match = MD_LINK.exec(text)) !== null) {
      if (!match[0].startsWith('!')) hrefs.push(match[2].trim());
    }
    return hrefs;
  };
  const hrefVerdictOf = (prop) => {
    const bound = propBound[prop];
    if (!bound) return 'bad';
    if (bound.kind === 'literal') {
      if (typeof bound.value !== 'string') return 'bad';
      return targetVerdict(bound.value);
    }
    const units = propUnits[prop] || [];
    const linkUnits = units.filter((unit) => unit.kind === 'link');
    const hrefs = linkUnits.length > 0
      ? linkUnits.map((unit) => unit.href)
      : mdLinksOf(propValues[prop]);
    let verdict = 'bad';
    for (const href of hrefs) {
      const one = targetVerdict(href);
      if (one === 'ok') return 'ok';
      if (one === 'placeholder') verdict = 'placeholder';
    }
    return verdict;
  };
  for (const name of Object.keys(props)) {
    if (!ACTION_PROP.test(name) && !SUBMIT_PROP.test(name)) continue;
    if (!(props[name] && props[name].required)) continue;
    if (outside.has(name)) continue;
    if (!Object.prototype.hasOwnProperty.call(bindingProps, name) || valueBlank(propValues[name])) {
      emitOnce(blankSeen, 'blank-shown', name);
    }
  }
  if (isForm) {
    for (const hrefProp of Object.keys(props).filter((name) => HREF_PROP.test(name))) {
      const bound = propBound[hrefProp];
      const value = propValues[hrefProp];
      if (bound && bound.kind === 'literal' && typeof value === 'string' && value.trim().length > 0) {
        const verdict = targetVerdict(value);
        if (verdict === 'placeholder') {
          emitOnce(placeholderSeen, 'placeholder-target', hrefProp + '=' + value);
        } else if (verdict === 'bad') {
          emitOnce(unresolvedSeen, 'unresolved-ref', hrefProp + '=' + value);
        }
      }
    }
  } else {
    for (const hrefProp of Object.keys(props).filter((name) => HREF_PROP.test(name))) {
      const required = !!(props[hrefProp] && props[hrefProp].required);
      const bound = propBound[hrefProp];
      const stem = hrefProp.replace(/href$/i, '').toLowerCase();
      const labels = Object.keys(props).filter((name) =>
        name !== hrefProp && LABEL_PROP.test(name) &&
        (stem.length === 0 || name.toLowerCase().startsWith(stem)));
      const labelUsed = labels.some((name) => propBound[name] || shown.includes(name));
      if (!bound && !required && !labelUsed) continue;
      if (bound && bound.kind === 'projection') continue;
      if (!bound || valueBlank(propValues[hrefProp])) {
        emitOnce(blankSeen, 'blank-shown', hrefProp);
      } else {
        const verdict = hrefVerdictOf(hrefProp);
        if (verdict !== 'ok') {
          const target = bound.kind === 'literal'
            ? hrefProp + '=' + bound.value
            : hrefProp + '=' + bound.refs.join(',');
          if (verdict === 'placeholder') {
            emitOnce(placeholderSeen, 'placeholder-target', target);
          } else {
            emitOnce(unresolvedSeen, 'unresolved-ref', target);
          }
        }
      }
      for (const name of labels) {
        if (!Object.prototype.hasOwnProperty.call(bindingProps, name) || valueBlank(propValues[name])) {
          emitOnce(blankSeen, 'blank-shown', name);
        }
      }
    }
  }

  // --- contact-mismatch ------------------------------------------------------
  // Phone/email props and tel:/mailto: href values must equal the business
  // source (options.businessContact). Absent contact info skips silently;
  // blanks and non-strings stay with blank-shown/props-misfit.
  const businessContact = options.businessContact && typeof options.businessContact === 'object'
    ? options.businessContact : null;
  if (businessContact !== null) {
    // Digits-only compare; an 11-digit value starting with 1 drops that 1
    // (NANP country code) so '+1 (555) 010-0100' equals '(555) 010-0100'.
    // Other international prefixes stay distinct — last-10-digit compare
    // would conflate them (review-A F1, B's Handed-to-A constraint).
    const normPhone = (raw) => {
      const digits = String(raw).replace(/^(tel|sms|fax):/i, '').replace(/\D/g, '');
      return digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
    };
    const normEmail = (raw) => String(raw).replace(/^mailto:/i, '').trim().toLowerCase();
    // Allowed phone set: record office phones in file order, then --phone,
    // deduped on first occurrence. Empty set skips every phone check.
    const recordPhones = Array.isArray(businessContact.phones)
      ? businessContact.phones
          .filter((value) => typeof value === 'string' && value.trim().length > 0)
          .map(normPhone)
      : [];
    const expectedPhones = [...new Set(
      typeof businessContact.phone === 'string' && businessContact.phone.trim().length > 0
        ? [...recordPhones, normPhone(businessContact.phone)]
        : recordPhones)];
    const expectedEmail = typeof businessContact.email === 'string' && businessContact.email.trim().length > 0
      ? normEmail(businessContact.email) : null;
    const contactSeen = new Set();
    const contactValues = [
      ...Object.entries(propValues),
      ...inventory.units
        .filter((unit) => unit.kind === 'link' && claimed.has(unit.id))
        .map((unit) => [unit.id, unit.href]),
    ];
    for (const [prop, value] of contactValues) {
      if (typeof value !== 'string' || valueBlank(value)) continue;
      const trimmed = value.trim();
      const isTelHref = /^(tel|sms|fax):/i.test(trimmed);
      const isMailHref = /^mailto:/i.test(trimmed);
      const isPhoneProp = !isTelHref && !isMailHref && PHONE_PROP.test(prop);
      const isEmailProp = !isTelHref && !isMailHref && !isPhoneProp && EMAIL_PROP.test(prop);
      if (!isPhoneProp && !isEmailProp && !isTelHref && !isMailHref) continue;
      const wantPhone = isPhoneProp || isTelHref;
      const expected = wantPhone ? expectedPhones : (expectedEmail === null ? [] : [expectedEmail]);
      if (expected.length === 0) continue;
      const found = wantPhone ? normPhone(trimmed) : normEmail(trimmed);
      if (!expected.includes(found)) {
        emitOnce(contactSeen, 'contact-mismatch', 'prop=' + prop + ' expected=' + expected.join(',') + ' found=' + found);
      }
    }
  }

  // --- unbound-unit -------------------------------------------------------------
  // Without sibling objects a bare shared_with id list cannot certify sibling
  // coverage, so frag-referenced sources are exempt (their unclaimed H3 slices
  // may belong to the sibling bindings).
  const suppressedSources = new Set();
  if (sharedIdsOnly) {
    for (const bound of Object.values(propBound)) {
      if (bound.kind !== 'ref') continue;
      for (const ref of bound.refs) {
        if (ref.includes('#')) suppressedSources.add(parseRef(ref).source);
      }
    }
  }
  for (const unit of inventory.units) {
    if (!mySourcesSet.has(unit.source_ref)) continue;
    if (unit.role === 'label') continue;
    if (claimed.has(unit.id) || siblingClaims.has(unit.id)) continue;
    if (suppressedSources.has(unit.source_ref)) continue;
    if (unit.container && unitsById.get(unit.container).role !== 'label' &&
        !claimed.has(unit.container) && !siblingClaims.has(unit.container)) {
      continue;
    }
    if (brokenSeen.has(unit.id)) continue;
    emit('unbound-unit', unit.id);
  }

  return findings;
}

// --------------------------------------------------------------------------
// loadComponentProps
// --------------------------------------------------------------------------

// The Props parser moved to the shared component loader
// (_shared/libraries/component-loader) so every Props-reading check — this
// one, check-extracted-entries and the composition-coverage source — runs the
// same state- and root-aware read (#276). Re-exported here unchanged.
const { loadComponentProps } = require('../../../_shared/libraries/component-loader/index.js');

function checkCoverageChoices(log, evidence) {
  const errors = [];
  const records = new Map();
  for (const line of log.split(/\r?\n/)) {
    if (!line.startsWith('EVIDENCE-CHOICE ')) continue;
    const match = /^EVIDENCE-CHOICE\s+(\S+)\s+choice=(\S+)\s+reason=(.*?)\s+evidence=(.*)$/.exec(line);
    if (!match) {
      errors.push('invalid record: ' + line);
      continue;
    }
    const [, page, choice, reason, targets] = match;
    if (records.has(page)) errors.push(page + ': duplicate coverage choice');
    if (!['kept', 'missing'].includes(choice)) errors.push(page + ': invalid choice=' + choice);
    if (!reason.trim()) errors.push(page + ': blank reason');
    records.set(page, targets.split(',').map((target) => target.trim()));
  }
  const pages = new Map();
  for (const { page, target } of evidence) {
    if (!pages.has(page)) pages.set(page, new Set());
    pages.get(page).add(target);
  }
  for (const [page, targets] of pages) {
    if (!records.has(page)) {
      errors.push(page + ': missing coverage choice');
      continue;
    }
    for (const target of records.get(page)) {
      if (!targets.has(target)) errors.push(page + ': invalid evidence reference=' + target);
    }
  }
  return errors;
}

module.exports = { checkCoverageChoices, PROVIDER_MARKERS, EXTERNAL_SCHEME, ASSET_EXT, buildInventory, checkBinding, isLandingCopyMarkdown, loadComponentProps, resolvePropValues, normalizeRouteValue };
