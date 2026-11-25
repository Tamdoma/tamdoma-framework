// Shared metadata key exclusion set — keys not considered render-eligible.
// Used by orphan-key checks for both CUSTOM and TEMPLATE pages.
// NOTE: 'sections' is intentionally excluded — its sub-keys are checked individually.
const META_KEYS = new Set([
  'meta', 'seo', 'slug', 'title', 'route', 'pageType', 'type',
  'derived', 'rawSections', 'relatedServices'
]);

const COMPONENT_ID_REGEX = /^comp-[a-z0-9]+(-[a-z0-9]+)*$/;
// Defining props owned by the canonical dataSource pipeline per declared role.
// Composition props must never supply these — writer-bound and dataSource-bound alike.
const DATASOURCE_OWNED_DEFINING_PROPS = {
  'related-links': ['items']
};
// Projections that are per-consuming-page by contract: an explicit variant is mandatory.
const VARIANT_MANDATORY_PROJECTIONS = new Set(['related-page-routes']);

module.exports = {
  META_KEYS,
  COMPONENT_ID_REGEX,
  DATASOURCE_OWNED_DEFINING_PROPS,
  VARIANT_MANDATORY_PROJECTIONS,
};
