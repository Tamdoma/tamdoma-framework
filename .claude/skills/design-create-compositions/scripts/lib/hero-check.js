/**
 * hero-check — design-time hero assertions for small-H1 heroes (hero-role-fields D6).
 *
 * checkHeroSection({ section, sources, componentSource, page }) runs the hero
 * rule over one composition section. Non-hero sections, heroes without a
 * binding (Gate 12 owns binding-missing), and heroes whose binding shows no
 * display prop (the design did not pick the small-H1 hero) return [].
 *
 * H1 carriers are shown heading/headingLine1/headingLine2/eyebrow props claiming
 * the H1 unit, or any shown prop with a fragment ref to it; display props are
 * shown subheadline/body props (or any shown non-carrier prop claiming a hero
 * paragraph). Findings mirror checkBinding shape { page, consumerId, target, rule, producer }.
 * Rules: hero-h1-unbound | hero-h1-not-h1 | hero-display-not-paragraph |
 * hero-component-missing. Shown-but-empty values stay with the blank-shown
 * rule; this module only asserts render targets in the approved component.
 *
 * Component scan is a string heuristic over .astro sources (frontmatter and
 * HTML comments stripped): carriers interpolate inside <h1>, display props
 * inside <p>, never inside <h2>. ponytail: naive tag scan, no HTML parser;
 * upgrade path is parse5 regions if components grow conditional H1 branches.
 */

const { buildInventory } = require('./candidate-binding.js');

const PRODUCER = 'hero-role-fields';
const H1_SLOT_NAMES = ['heading', 'headingLine1', 'headingLine2', 'eyebrow'];
const DISPLAY_SLOT_NAMES = ['subheadline', 'body'];

function refList(value) {
  if (!value || typeof value !== 'object' || value.ref === undefined) return [];
  return Array.isArray(value.ref) ? value.ref : [value.ref];
}

function refTargetsUnit(ref, unit) {
  if (typeof ref !== 'string') return false;
  const hash = ref.indexOf('#');
  if (hash === -1) return unit.source_ref === ref;
  const source = ref.slice(0, hash);
  const frag = ref.slice(hash + 1);
  return unit.source_ref === source
    && (unit.id === ref || unit.localId === frag || unit.slug === frag);
}

function propClaimsUnit(propValue, unit) {
  return refList(propValue).some((ref) => refTargetsUnit(ref, unit));
}

function stripScanned(source) {
  let text = String(source == null ? '' : source).replace(/\r\n/g, '\n');
  if (text.startsWith('---')) {
    const end = text.indexOf('\n---', 3);
    if (end !== -1) text = text.slice(end + 4);
  }
  return text.replace(/<!--[\s\S]*?-->/g, '');
}

function regions(source, tag) {
  const matches = [];
  const pattern = new RegExp(`<${tag}(\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  let match = pattern.exec(source);
  while (match) {
    matches.push(match[2]);
    match = pattern.exec(source);
  }
  return matches;
}

function interpolates(region, prop) {
  return new RegExp(`\\{[^\\{\\}]*\\b${prop}\\b[^\\{\\}]*\\}`).test(region);
}

function checkHeroBinding({ binding, inventory, componentSource, page }) {
  const consumerId = binding.consumer_id;
  const pageSlug = page && page.slug ? page.slug : '';
  const findings = [];
  const shown = Array.isArray(binding.shown) ? binding.shown : [];
  const props = binding.props && typeof binding.props === 'object' ? binding.props : {};

  const heroUnits = inventory.units.filter((unit) => (binding.sources || []).includes(unit.source_ref));
  const h1 = heroUnits.find((unit) => unit.kind === 'heading');
  const hookParagraphs = heroUnits.filter((unit) => unit.kind === 'paragraph' && !unit.caption);

  const carriers = shown.filter((prop) => {
    if (h1 === undefined) return false;
    if (H1_SLOT_NAMES.includes(prop)) return propClaimsUnit(props[prop], h1);
    return refList(props[prop]).some((ref) => typeof ref === 'string' && ref.includes('#'))
      && propClaimsUnit(props[prop], h1);
  });
  const displayProps = shown.filter((prop) => {
    if (carriers.includes(prop)) return false;
    if (DISPLAY_SLOT_NAMES.includes(prop)) return true;
    return hookParagraphs.some((unit) => propClaimsUnit(props[prop], unit));
  });
  if (displayProps.length === 0) return findings;
  if (carriers.length === 0) {
    findings.push({ page: pageSlug, consumerId, target: 'h1', rule: 'hero-h1-unbound', producer: PRODUCER });
  }

  if (componentSource === null || componentSource === undefined) {
    findings.push({ page: pageSlug, consumerId, target: String(binding.component || ''), rule: 'hero-component-missing', producer: PRODUCER });
    return findings;
  }
  const scanned = stripScanned(componentSource);
  const h1Regions = regions(scanned, 'h1');
  const h2Regions = regions(scanned, 'h2');
  const pRegions = regions(scanned, 'p');

  for (const prop of carriers) {
    if (!h1Regions.some((region) => interpolates(region, prop))) {
      findings.push({ page: pageSlug, consumerId, target: prop, rule: 'hero-h1-not-h1', producer: PRODUCER });
    }
  }
  for (const prop of displayProps) {
    const inParagraph = pRegions.some((region) => interpolates(region, prop));
    const inH2 = h2Regions.some((region) => interpolates(region, prop));
    if (!inParagraph || inH2) {
      findings.push({ page: pageSlug, consumerId, target: prop, rule: 'hero-display-not-paragraph', producer: PRODUCER });
    }
  }
  return findings;
}

function declaredHero(section) {
  if (Array.isArray(section.content_atoms)) {
    return section.content_atoms.some((atom) => atom && atom.role === 'hero');
  }
  return section.shape === 'hero';
}

function checkHeroSection({ section, sources, componentSource, page }) {
  if (!declaredHero(section)) return [];
  const binding = section.binding;
  if (!binding || typeof binding !== 'object') return [];
  const inventory = buildInventory(sources);
  return checkHeroBinding({ binding, inventory, componentSource, page });
}

module.exports = { checkHeroSection, checkHeroBinding };
