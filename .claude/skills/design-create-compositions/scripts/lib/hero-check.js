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
 * shown subheadline/body props, or custom-named props with a fragment ref to a
 * hero paragraph; CTA props are shown ctaText/ctaHref props, or custom-named
 * props with a fragment ref to a link unit. Custom names need fragment refs
 * because a whole-source ref cannot tell display, CTA, and H1 apart.
 * Findings mirror checkBinding shape { page, consumerId, target, rule, producer }.
 * Rules: hero-h1-unbound | hero-h1-not-h1 | hero-display-missing |
 * hero-display-not-paragraph | hero-cta-missing | hero-component-missing.
 * Shown-but-empty values stay with the blank-shown rule; this module asserts
 * unit mapping (display resolves to paragraphs, CTA to a link unit or literal)
 * and render targets in the approved component.
 *
 * Precision limits (documented, not checked): a whole-source CTA ref is
 * satisfied by any link unit in the hero source; use fragment refs to pin the
 * CTA line. A body fragment ref to paragraph 1 while the extractor assigns
 * paragraph 2 positionally is not flagged; the spine composer uses
 * whole-source refs. Component tag matching is shared with the entry layer
 * through _shared/scripts/hero-render-scan.js.
 */

const { buildInventory } = require('./candidate-binding.js');
const { regions, interpolates, stripScanned } = require('../../../_shared/scripts/hero-render-scan.js');

const PRODUCER = 'hero-role-fields';
const H1_SLOT_NAMES = ['heading', 'headingLine1', 'headingLine2', 'eyebrow'];
const DISPLAY_SLOT_NAMES = ['subheadline', 'body'];
const CTA_SLOT_NAMES = ['ctaText', 'ctaHref'];

function refList(value) {
  if (!value || typeof value !== 'object' || value.ref === undefined) return [];
  return Array.isArray(value.ref) ? value.ref : [value.ref];
}

function hasLiteral(value) {
  return !!value && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, 'literal');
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

function checkHeroBinding({ binding, inventory, componentSource, page }) {
  const consumerId = binding.consumer_id;
  const pageSlug = page && page.slug ? page.slug : '';
  const findings = [];
  const shown = Array.isArray(binding.shown) ? binding.shown : [];
  const props = binding.props && typeof binding.props === 'object' ? binding.props : {};

  const heroUnits = inventory.units.filter((unit) => (binding.sources || []).includes(unit.source_ref));
  const h1 = heroUnits.find((unit) => unit.kind === 'heading');
  const hookParagraphs = heroUnits.filter((unit) => unit.kind === 'paragraph' && !unit.caption);
  const linkUnits = heroUnits.filter((unit) => unit.kind === 'link');

  const carriers = shown.filter((prop) => {
    if (h1 === undefined) return false;
    if (H1_SLOT_NAMES.includes(prop)) return propClaimsUnit(props[prop], h1);
    return refList(props[prop]).some((ref) => typeof ref === 'string' && ref.includes('#'))
      && propClaimsUnit(props[prop], h1);
  });
  const hasFragmentRef = (prop) => refList(props[prop]).some((ref) => typeof ref === 'string' && ref.includes('#'));
  const displayProps = shown.filter((prop) => {
    if (carriers.includes(prop)) return false;
    if (DISPLAY_SLOT_NAMES.includes(prop)) return true;
    if (CTA_SLOT_NAMES.includes(prop)) return false;
    return hasFragmentRef(prop) && hookParagraphs.some((unit) => propClaimsUnit(props[prop], unit));
  });
  if (displayProps.length === 0) return findings;

  const ctaProps = shown.filter((prop) => {
    if (CTA_SLOT_NAMES.includes(prop)) return true;
    if (carriers.includes(prop) || displayProps.includes(prop)) return false;
    return hasFragmentRef(prop) && linkUnits.some((unit) => propClaimsUnit(props[prop], unit));
  });

  if (carriers.length === 0) {
    findings.push({ page: pageSlug, consumerId, target: 'h1', rule: 'hero-h1-unbound', producer: PRODUCER });
  }

  for (const prop of displayProps) {
    if (hasLiteral(props[prop])) continue;
    const claimsParagraph = hookParagraphs.some((unit) => propClaimsUnit(props[prop], unit));
    const slotSatisfied = prop === 'body'
      ? hookParagraphs.length >= 2
      : prop === 'subheadline'
        ? hookParagraphs.length >= 1
        : true;
    if (!claimsParagraph || !slotSatisfied) {
      findings.push({ page: pageSlug, consumerId, target: prop, rule: 'hero-display-missing', producer: PRODUCER });
    }
  }

  for (const prop of ctaProps) {
    if (hasLiteral(props[prop])) continue;
    if (!linkUnits.some((unit) => propClaimsUnit(props[prop], unit))) {
      findings.push({ page: pageSlug, consumerId, target: prop, rule: 'hero-cta-missing', producer: PRODUCER });
    }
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
