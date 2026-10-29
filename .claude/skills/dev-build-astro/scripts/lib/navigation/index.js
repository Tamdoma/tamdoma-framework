const fs = require('fs');

function normalizeRouteHref(href) {
  const noFragment = href.split('#')[0].trim().toLowerCase();
  if (noFragment === '/') return '/';
  return noFragment.endsWith('/') ? noFragment.slice(0, -1) : noFragment;
}

function pageRouteSlug(href) {
  const normalized = normalizeRouteHref(href);
  if (normalized === '/') return 'home';
  return normalized.split('/').filter(Boolean).join('-');
}

// Reference implementation for the related-page-routes Step 2.6 projection:
// resolve the consuming page's navigation container in dropdown groups ->
// mega-menu categories -> footer columns order, then emit the container's
// sibling links with exact normalized-href self-exclusion. Returns null when
// the page is not navigation-resident (CANONICAL_VARIANT_UNKNOWN) and an
// empty array for a family of one (CANONICAL_DATASET_EMPTY).
function projectRelatedPageRoutes(navigationSpec, pageHref) {
  const target = normalizeRouteHref(pageHref);
  const items = navigationSpec.desktop.items;
  const containers = [
    ...items
      .filter((item) => item.type === 'dropdown' && Array.isArray(item.groups))
      .flatMap((item) => item.groups.map((group) => group.items)),
    ...items
      .filter((item) => item.type === 'mega-menu' && Array.isArray(item.categories))
      .flatMap((item) => item.categories.map((category) => category.items)),
    ...navigationSpec.footer.columns.map((column) => column.links.filter((link) => typeof link.href === 'string'))
  ].filter((links) => Array.isArray(links));
  const container = containers.find((links) => links.some((link) => normalizeRouteHref(link.href) === target));
  if (!container) return null;
  return container
    .filter((link) => typeof link.href === 'string')
    .filter((link) => normalizeRouteHref(link.href) !== target)
    .map((link) => {
      const segments = normalizeRouteHref(link.href).split('/').filter(Boolean);
      return {
        id: pageRouteSlug(link.href),
        slug: segments.length > 0 ? segments[segments.length - 1] : 'home',
        label: link.label,
        href: link.href,
        ...(link.isFeatured === undefined ? {} : { isFeatured: link.isFeatured })
      };
    });
}

function classifyNavigationHref(href) {
  if (href.startsWith('/') && !href.startsWith('//')) return 'internal';
  return 'skip';
}

function addHref(entries, href, label, container, source) {
  if (typeof href === 'string') {
    entries.push({ href, label, container, source });
  }
}

function collectNavigationClosureHrefs(navigationSpec) {
  const entries = [];
  addHref(entries, navigationSpec.logo?.href ?? '/', navigationSpec.logo?.alt ?? navigationSpec.logo?.text ?? 'Home', 'logo', 'logo');

  for (const item of navigationSpec.desktop.items) {
    if (item.type === 'link' || item.type === 'cta') {
      addHref(entries, item.href, item.label, item.type, item.type);
      continue;
    }

    if (item.type === 'dropdown') {
      addHref(entries, item.href, item.label, 'dropdown', 'trigger');
      for (const group of item.groups) {
        if (group.headerClickable) {
          addHref(entries, group.headerHref, group.header, 'dropdown', 'group-header');
        }
        for (const link of group.items) {
          addHref(entries, link.href, link.label, 'dropdown', 'item');
        }
      }
      continue;
    }

    if (item.type === 'mega-menu') {
      addHref(entries, item.href, item.label, 'mega-menu', 'trigger');
      for (const category of item.categories) {
        for (const link of category.items) {
          addHref(entries, link.href, link.label, 'mega-menu', 'item');
        }
      }
    }
  }

  for (const column of navigationSpec.footer.columns) {
    for (const link of column.links) {
      addHref(entries, link.href, link.label, 'footer', 'item');
    }
  }

  return entries;
}

const NAVIGATION_ACTIONS = ['consent-open'];

function invalidLink(link, label) {
  if (link === null || typeof link !== 'object') return `${label} must be an object`;
  if (typeof link.label !== 'string') return `${label}.label must be a string`;
  if (link.action !== undefined) return `${label}.action is not allowed`;
  if (typeof link.href !== 'string') return `${label}.href must be a string`;
  return null;
}

function invalidFooterLink(link, label) {
  if (link === null || typeof link !== 'object') return `${label} must be an object`;
  if (typeof link.label !== 'string') return `${label}.label must be a string`;
  if (link.action !== undefined) {
    if (link.href !== null) return `${label}.href must be null when action is set`;
    if (typeof link.action !== 'string' || link.action === '') return `${label}.action must be a non-empty string`;
    if (!NAVIGATION_ACTIONS.includes(link.action)) return `${label}.action must be one of: ${NAVIGATION_ACTIONS.join(', ')}`;
    return null;
  }
  return invalidLink(link, label);
}

function invalidNavigationItem(item, index) {
  const label = `desktop.items[${index}]`;
  if (item === null || typeof item !== 'object') return `${label} must be an object`;
  if (typeof item.label !== 'string') return `${label}.label must be a string`;
  if (item.action !== undefined) return `${label}.action is not allowed`;
  if (item.href !== undefined && item.href !== null && typeof item.href !== 'string') return `${label}.href must be a string`;

  if (item.type === 'link' || item.type === 'cta') {
    return invalidLink(item, label);
  }

  if (item.type === 'dropdown') {
    if (!Array.isArray(item.groups)) return `${label}.groups must be an array`;
    for (const [groupIndex, group] of item.groups.entries()) {
      const groupLabel = `${label}.groups[${groupIndex}]`;
      if (group === null || typeof group !== 'object') return `${groupLabel} must be an object`;
      if (typeof group.header !== 'string') return `${groupLabel}.header must be a string`;
      if (typeof group.headerClickable !== 'boolean') return `${groupLabel}.headerClickable must be a boolean`;
      if (group.headerClickable && typeof group.headerHref !== 'string') return `${groupLabel}.headerHref must be a string when headerClickable is true`;
      if (!Array.isArray(group.items)) return `${groupLabel}.items must be an array`;
      for (const [linkIndex, link] of group.items.entries()) {
        const linkError = invalidLink(link, `${groupLabel}.items[${linkIndex}]`);
        if (linkError !== null) return linkError;
      }
    }
    return null;
  }

  if (item.type === 'mega-menu') {
    if (!Array.isArray(item.categories)) return `${label}.categories must be an array`;
    for (const [categoryIndex, category] of item.categories.entries()) {
      const categoryLabel = `${label}.categories[${categoryIndex}]`;
      if (category === null || typeof category !== 'object') return `${categoryLabel} must be an object`;
      if (typeof category.label !== 'string') return `${categoryLabel}.label must be a string`;
      if (!Array.isArray(category.items)) return `${categoryLabel}.items must be an array`;
      for (const [linkIndex, link] of category.items.entries()) {
        const linkError = invalidLink(link, `${categoryLabel}.items[${linkIndex}]`);
        if (linkError !== null) return linkError;
      }
    }
    return null;
  }

  return `${label}.type must be link, cta, dropdown, or mega-menu`;
}

function invalidNavigationSpec(spec) {
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) return 'navigation spec must be an object';
  if (spec.$schema !== 'navigation-spec-v1') return '$schema must be navigation-spec-v1';
  if (spec.logo !== undefined && (spec.logo === null || typeof spec.logo !== 'object')) return 'logo must be an object';
  if (spec.logo?.href !== undefined && typeof spec.logo.href !== 'string') return 'logo.href must be a string';
  if (!spec.desktop || !Array.isArray(spec.desktop.items)) return 'desktop.items must be an array';
  for (const [index, item] of spec.desktop.items.entries()) {
    const itemError = invalidNavigationItem(item, index);
    if (itemError !== null) return itemError;
  }
  if (!spec.footer || !Array.isArray(spec.footer.columns)) return 'footer.columns must be an array';
  for (const [columnIndex, column] of spec.footer.columns.entries()) {
    const columnLabel = `footer.columns[${columnIndex}]`;
    if (column === null || typeof column !== 'object') return `${columnLabel} must be an object`;
    if (!Array.isArray(column.links)) return `${columnLabel}.links must be an array`;
    for (const [linkIndex, link] of column.links.entries()) {
      const linkError = invalidFooterLink(link, `${columnLabel}.links[${linkIndex}]`);
      if (linkError !== null) return linkError;
    }
  }
  return null;
}

function loadNavigationSpec(specPath) {
  let spec;
  try {
    spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  } catch (error) {
    return { ok: false, detail: `${specPath}:${error.message}` };
  }

  const specError = invalidNavigationSpec(spec);
  if (specError !== null) return { ok: false, detail: `${specPath}:${specError}` };

  return { ok: true, spec };
}

module.exports = {
  NAVIGATION_ACTIONS,
  normalizeRouteHref,
  projectRelatedPageRoutes,
  collectNavigationClosureHrefs,
  classifyNavigationHref,
  loadNavigationSpec
};
