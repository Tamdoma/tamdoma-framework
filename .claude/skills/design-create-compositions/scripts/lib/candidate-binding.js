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
 * Unit kinds: heading | paragraph | list | table-row | ordered-step | link |
 * image-ref. Heading units are containers: binding a heading claims every unit
 * nested under it until the next heading of same or shallower level. Local
 * ids: headings use their slug; other kinds use "<kind>-<n>" per source.
 * link units carry .href, image-ref units carry .src, caption paragraphs carry
 * .caption, table-row units carry .cells.
 *
 * checkBinding(binding, inventory, componentProps, page, producer)
 *   binding:        { consumer_id, sources: string[], component,
 *                     props: { <prop>: { ref: "<source>[#<unit-or-h3-slug>]" }
 *                                     | { literal: <any> } },
 *                     shown: string[], shared_with?: (string|{...binding})[] }
 *   componentProps: { <prop>: { required?, shape?: 'scalar'|'array'|'object',
 *                             itemFields?: string[] } }
 *   page:           { slug: string, routes: string[] }
 *   producer:       string stamped on every finding
 *                   (default 'design-create-compositions'), or
 *                   { producer?: string, siblings?: [{...binding}] } where
 *                   siblings are this page's other binding objects; supplying
 *                   them enables shared-source unbound-unit coverage and the
 *                   two-bindings-claim-one-unit n1-unresolved case.
 *   -> findings [{ page, consumerId, target, rule, producer }]; rule is one of
 *      unbound-unit | broken-relation | n1-unresolved | props-misfit |
 *      blank-shown | unresolved-ref.
 *
 * loadComponentProps(astroSource) parses an .astro file's frontmatter
 * "interface Props" via @babel/parser into the componentProps shape above
 * (itemFields = required member names of array-of-object items). Absent or
 * unparseable Props returns {}.
 */

const babelParser = require('@babel/parser');
const { slugifyN1Heading } = require('../../../dev-build-astro/scripts/lib/composition/n1-source.js');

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
const PRICE_CELL = /(?:\d|[$€£])/;

const HREF_PROP = /href$/i;
const ACTION_PROP = /^action$/i;
const SUBMIT_PROP = /submit/i;
const LABEL_PROP = /text$|label$|title$/i;
const MEDIA_PROP = /^(media_path|mediaPath|src|image|photo|poster)$/;
const CAPTION_PROP = /caption|^alt$/i;

const EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const ASSET_EXT = /\.(png|jpe?g|gif|webp|avif|svg|mp4|webm|mov|pdf|ico)$/i;

function isHeading(unit) {
  return unit.kind === 'heading';
}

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
// runs unit -> href string; the other three run unit -> unit.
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
    let previousPriceRow = null;
    let previousStep = null;
    let linkCounter = 0;
    for (const unit of sourceUnits) {
      if (unit.kind === 'table-row') {
        const priced = unit.cells.some((cell) => PRICE_CELL.test(cell));
        if (priced && previousPriceRow) {
          relations.push({ kind: 'price-of', from: previousPriceRow.id, to: unit.id });
        }
        previousPriceRow = priced ? unit : null;
        continue;
      }
      previousPriceRow = null;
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
      } else if (stack.length > 0) {
        unit.container = stack[stack.length - 1].id;
      }
    }
  }
}

function buildInventory(normalizedSources) {
  const sources = Array.isArray(normalizedSources) ? normalizedSources : [];
  const units = [];
  const sourceIds = [];
  for (const source of sources) {
    if (!source || typeof source.id !== 'string') continue;
    sourceIds.push(source.id);
    units.push(...parseSourceUnits(source.id, cleanSourceMarkdown(source.markdown)));
  }
  const relations = deriveRelations(units);
  assignContainers(units);
  return { sources: sourceIds, units, relations };
}

// --------------------------------------------------------------------------
// ref resolution
// --------------------------------------------------------------------------

function parseRef(ref) {
  const hash = ref.indexOf('#');
  if (hash === -1) return { source: ref, frag: null };
  return { source: ref.slice(0, hash), frag: ref.slice(hash + 1) };
}

// A bare "<source>" ref claims every unit of that source. A "<source>#<frag>"
// ref claims the matching unit and, for heading targets, its nested content.
function resolveRefTargets(ref, inventory) {
  const { source, frag } = parseRef(ref);
  const sourceUnits = inventory.units.filter((unit) => unit.source_ref === source);
  if (frag === null) return { units: sourceUnits, missing: sourceUnits.length === 0 };
  const exact = sourceUnits.filter((unit) => unit.localId === frag || unit.slug === frag);
  if (exact.length === 0) return { units: [], missing: true };
  const claimed = new Set(exact.map((unit) => unit.id));
  for (const target of exact) {
    if (!isHeading(target)) continue;
    for (const unit of sourceUnits) {
      if (unit.container === target.id) claimed.add(unit.id);
    }
  }
  return { units: sourceUnits.filter((unit) => claimed.has(unit.id)), missing: false };
}

function propBinding(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if (typeof value.ref === 'string') return { kind: 'ref', ref: value.ref };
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
// under /.spec/ or /public/.
function refValueResolves(value, media, routes) {
  const text = String(value).trim();
  if (/^(javascript|data):/i.test(text)) return false;
  if (/(^|\/)\.\.(\/|$)/.test(text)) return false;
  if (/^\/\//.test(text)) return false;
  if (media) return text.startsWith('/.spec/') || text.startsWith('/public/');
  if (/^https?:\/\//i.test(text)) return URL.canParse(text);
  if (/^(tel|mailto|sms):\S+$/i.test(text)) return true;
  if (EXTERNAL_SCHEME.test(text)) return false;
  if (text.startsWith('#')) return text.length > 1;
  if (!text.startsWith('/')) return false;
  return routes.has(normalizeRouteValue(text));
}

function looksLikeRef(value) {
  const text = String(value).trim();
  return text.startsWith('/') || text.startsWith('.') || text.startsWith('#') ||
    EXTERNAL_SCHEME.test(text) || ASSET_EXT.test(text);
}

// --------------------------------------------------------------------------
// value helpers
// --------------------------------------------------------------------------

function valueBlank(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

// Resolved prop value for shape/blank checks. Refs produce unit text; array
// props take one item per claimed non-link unit, scalars join the text.
function resolvePropValue(propSpec, bound, inventory) {
  if (bound.kind === 'literal') return { value: bound.value, units: [], missing: false };
  const resolved = resolveRefTargets(bound.ref, inventory);
  const texts = resolved.units.filter((unit) => unit.kind !== 'link').map((unit) => unit.text || '');
  const wantArray = propSpec && propSpec.shape === 'array';
  return {
    value: wantArray ? texts : texts.join('\n'),
    units: resolved.units,
    missing: resolved.missing,
  };
}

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
  return Array.isArray(value) && value.length > 0;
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

  const claimed = new Set();
  const propUnits = {};
  const propValues = {};
  const danglingRefs = [];
  for (const [prop, raw] of Object.entries(bindingProps)) {
    const bound = propBinding(raw);
    const resolved = resolvePropValue(props[prop], bound, inventory);
    propValues[prop] = resolved.value;
    propUnits[prop] = resolved.units;
    for (const unit of resolved.units) claimed.add(unit.id);
    if (bound.kind === 'ref' && resolved.missing) danglingRefs.push(bound.ref);
  }

  // Sibling claims: units claimed by the other bindings this binding shares
  // sources with, for collision detection and shared-source coverage.
  const siblingClaims = new Map();
  for (const sibling of siblings) {
    const sibId = sibling.consumer_id || sibling.id || sibling.consumer || 'unknown';
    for (const raw of Object.values(bindingPropsOf(sibling))) {
      const bound = propBinding(raw);
      if (bound.kind !== 'ref') continue;
      for (const unit of resolveRefTargets(bound.ref, inventory).units) {
        if (!siblingClaims.has(unit.id)) siblingClaims.set(unit.id, sibId);
      }
    }
  }

  const sharedSources = new Set(mySources.filter((source) =>
    siblings.some((sibling) => {
      const sibSources = Array.isArray(sibling.sources) ? sibling.sources : [];
      if (sibSources.includes(source)) return true;
      return Object.values(bindingPropsOf(sibling)).some((raw) => {
        const bound = propBinding(raw);
        return bound.kind === 'ref' && parseRef(bound.ref).source === source;
      });
    })
  ));
  const sharedIdsOnly = siblings.length === 0 &&
    (Array.isArray(binding.shared_with) ? binding.shared_with : [])
      .some((entry) => typeof entry === 'string');
  if (sharedIdsOnly) for (const source of mySources) sharedSources.add(source);

  // --- n1-unresolved -------------------------------------------------------
  const n1Seen = new Set();
  const uniqueH3Match = (source, frag) => inventory.units.filter((unit) =>
    unit.source_ref === source && unit.kind === 'heading' && unit.level === 3 &&
    (unit.slug === frag || unit.localId === frag)).length === 1;
  for (const ref of danglingRefs) {
    const { source, frag } = parseRef(ref);
    if (frag !== null && sharedSources.has(source)) {
      emitOnce(n1Seen, 'n1-unresolved', ref);
    } else {
      emit('unresolved-ref', ref);
    }
  }
  for (const [prop, raw] of Object.entries(bindingProps)) {
    const bound = propBinding(raw);
    if (bound.kind !== 'ref') continue;
    const { source, frag } = parseRef(bound.ref);
    if (sharedSources.has(source)) {
      const sliceOk = frag !== null && !danglingRefs.includes(bound.ref) && uniqueH3Match(source, frag);
      if (!sliceOk) emitOnce(n1Seen, 'n1-unresolved', bound.ref);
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
  // caption bound to a different image than its caption-of partner: a
  // caption/alt prop resolves to a caption unit whose partner is not the
  // image unit bound to its paired image prop (the only image prop, or the
  // one sharing the prop's numeric suffix, e.g. caption1 <-> image1). A
  // caption prop resolving to an image unit while a different image's bound
  // caption exists is the same crossing.
  const suffixOf = (name) => {
    const match = String(name).match(/(\d+)$/);
    return match ? match[1] : '';
  };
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
  const pairedImageUnits = (prop) => {
    if (imageProps.length === 1) return imageProps[0].imageUnits;
    const suffix = suffixOf(prop);
    const match = imageProps.find((entry) => suffixOf(entry.prop) === suffix && suffix !== '');
    return match ? match.imageUnits : [];
  };
  for (const entry of captionProps) {
    const targets = pairedImageUnits(entry.prop);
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
  const unresolvedSeen = new Set(danglingRefs.filter((ref) => n1Seen.has(ref)));
  for (const relation of inventory.relations) {
    if (relation.kind !== 'link-target') continue;
    if (!claimed.has(relation.from)) continue;
    if (!refValueResolves(relation.to, false, routes)) {
      emitOnce(unresolvedSeen, 'unresolved-ref', relation.from + ' -> ' + relation.to);
    }
  }
  for (const unit of inventory.units) {
    if (unit.kind === 'image-ref' && claimed.has(unit.id) && unit.src &&
        !refValueResolves(unit.src, true, routes)) {
      emitOnce(unresolvedSeen, 'unresolved-ref', unit.id + ' -> ' + unit.src);
    }
  }
  for (const [prop, raw] of Object.entries(bindingProps)) {
    const bound = propBinding(raw);
    if (bound.kind !== 'literal') continue;
    const media = MEDIA_PROP.test(prop);
    const checkValue = (value) => {
      if (typeof value !== 'string') return;
      if (!media && !looksLikeRef(value)) return;
      if (!refValueResolves(value, media, routes)) {
        emitOnce(unresolvedSeen, 'unresolved-ref', prop + '=' + value);
      }
    };
    if (Array.isArray(bound.value)) bound.value.forEach(checkValue);
    else if (bound.value && typeof bound.value === 'object') {
      Object.values(bound.value).forEach(checkValue);
    } else checkValue(bound.value);
  }

  // --- props-misfit ----------------------------------------------------------
  for (const [prop, value] of Object.entries(propValues)) {
    if (propsMisfit(props[prop], value)) emit('props-misfit', prop);
  }

  // --- blank-shown -----------------------------------------------------------
  const blankSeen = new Set();
  const shown = Array.isArray(binding.shown) ? binding.shown : [];
  for (const prop of shown) {
    if (!Object.prototype.hasOwnProperty.call(bindingProps, prop) || valueBlank(propValues[prop])) {
      emitOnce(blankSeen, 'blank-shown', prop);
    }
  }

  // --- CTA rule ----------------------------------------------------------------
  // Link CTA: a required href-like prop means both the href and its label prop
  // must be bound and non-blank; href resolvability comes from the value check
  // above. Form CTA: action/submit props mean an href prop carrying a literal
  // that is not a route is a fake href (unresolved-ref).
  const isForm = Object.keys(props).some((name) => ACTION_PROP.test(name) || SUBMIT_PROP.test(name));
  for (const hrefProp of Object.keys(props).filter((name) => HREF_PROP.test(name))) {
    if (isForm) {
      const bound = propBinding(bindingProps[hrefProp]);
      const value = propValues[hrefProp];
      if (bound.kind === 'literal' && typeof value === 'string' && value.trim().length > 0 &&
          !refValueResolves(value, false, routes)) {
        emitOnce(unresolvedSeen, 'unresolved-ref', hrefProp + '=' + value);
      }
      continue;
    }
    if (!props[hrefProp] || !props[hrefProp].required) continue;
    if (!Object.prototype.hasOwnProperty.call(bindingProps, hrefProp) || valueBlank(propValues[hrefProp])) {
      emitOnce(blankSeen, 'blank-shown', hrefProp);
    }
    const stem = hrefProp.replace(/href$/i, '').toLowerCase();
    for (const name of Object.keys(props)) {
      if (name === hrefProp || !LABEL_PROP.test(name)) continue;
      if (stem.length > 0 && !name.toLowerCase().startsWith(stem)) continue;
      if (!Object.prototype.hasOwnProperty.call(bindingProps, name) || valueBlank(propValues[name])) {
        emitOnce(blankSeen, 'blank-shown', name);
      }
    }
  }

  // --- unbound-unit -------------------------------------------------------------
  // Without sibling objects a bare shared_with id list cannot certify sibling
  // coverage, so frag-referenced sources are exempt (their unclaimed H3 slices
  // may belong to the sibling bindings).
  const suppressedSources = new Set();
  if (sharedIdsOnly) {
    for (const raw of Object.values(bindingProps)) {
      const bound = propBinding(raw);
      if (bound.kind === 'ref' && bound.ref.includes('#')) {
        suppressedSources.add(parseRef(bound.ref).source);
      }
    }
  }
  for (const unit of inventory.units) {
    if (!mySourcesSet.has(unit.source_ref)) continue;
    if (claimed.has(unit.id) || siblingClaims.has(unit.id)) continue;
    if (suppressedSources.has(unit.source_ref)) continue;
    if (unit.container && !claimed.has(unit.container) && !siblingClaims.has(unit.container)) {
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
    return {};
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
      props[name] = entry;
    }
  }
  return props;
}

module.exports = { buildInventory, checkBinding, loadComponentProps };
