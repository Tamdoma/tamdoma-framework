// The unit-type mapping tables live here only: map-unit-types.ts maps with them and business-facts.ts checks
// page_types against PAGE_TYPES. It imports nothing, so loading it never closes an import cycle.

export type ScopeLabel = 'All' | 'Local' | 'National' | 'Ecommerce';
export type UnitType =
  | 'core-homepage' | 'core-about' | 'core-contact' | 'legal-page' | 'core-pricing'
  | 'service-page' | 'location-page' | 'solution-page' | 'industry-page'
  | 'case-study-page' | 'resource-page' | 'product-page' | 'category-page'
  | 'buying-guide' | 'comparison-page' | 'commerce-functional' | 'custom-page';

type UrlRule = { routes: readonly string[]; unitType: UnitType; scope: ScopeLabel };
type TypeRule = { types: readonly string[]; routePrefix?: string; unitType: UnitType; scope: ScopeLabel };

// URL-keyed rows bind before TYPE-keyed rows. Routes match on the
// slash-free key so rows resolve under either producer route spelling.
export const URL_RULES: readonly UrlRule[] = [
  { routes: ['/'], unitType: 'core-homepage', scope: 'All' },
  { routes: ['/about'], unitType: 'core-about', scope: 'All' },
  { routes: ['/contact'], unitType: 'core-contact', scope: 'All' },
  { routes: ['/privacy', '/terms'], unitType: 'legal-page', scope: 'All' },
  { routes: ['/pricing'], unitType: 'core-pricing', scope: 'National' },
];

// A routePrefix rule claims only strict descendants of that prefix (RESOURCE /case-studies/*).
export const TYPE_RULES: readonly TypeRule[] = [
  { types: ['SERVICE', 'SERVICE-LOCATION', 'SERVICE-AREA-COMBO'], unitType: 'service-page', scope: 'Local' },
  { types: ['LOCATION', 'SERVICE-AREA'], unitType: 'location-page', scope: 'Local' },
  { types: ['SOLUTION'], unitType: 'solution-page', scope: 'National' },
  { types: ['INDUSTRY'], unitType: 'industry-page', scope: 'National' },
  { types: ['RESOURCE'], routePrefix: '/case-studies/', unitType: 'case-study-page', scope: 'National' },
  { types: ['RESOURCE'], unitType: 'resource-page', scope: 'National' },
  { types: ['PRODUCT'], unitType: 'product-page', scope: 'Ecommerce' },
  { types: ['CATEGORY', 'COLLECTION'], unitType: 'category-page', scope: 'Ecommerce' },
  { types: ['BUYING-GUIDE'], unitType: 'buying-guide', scope: 'Ecommerce' },
  { types: ['COMPARISON'], unitType: 'comparison-page', scope: 'Ecommerce' },
  { types: ['FUNCTIONAL'], unitType: 'commerce-functional', scope: 'Ecommerce' },
  { types: ['CUSTOM', 'SECONDARY'], unitType: 'custom-page', scope: 'All' },
];

// The IA pageType values (arch-create-ia/kit/contracts.md pageType Values).
export const PAGE_TYPES: readonly string[] = [...new Set(TYPE_RULES.flatMap((rule: TypeRule) => rule.types))];
