import { routeKey } from '../../_shared/scripts/route-key';

export type Scope = 'LOCAL' | 'NATIONAL' | 'ECOMMERCE';
type ScopeLabel = 'All' | 'Local' | 'National' | 'Ecommerce';
export type UnitType =
  | 'core-homepage' | 'core-about' | 'core-contact' | 'legal-page' | 'core-pricing'
  | 'service-page' | 'location-page' | 'solution-page' | 'industry-page'
  | 'case-study-page' | 'resource-page' | 'product-page' | 'category-page'
  | 'buying-guide' | 'comparison-page' | 'commerce-functional' | 'custom-page';

type UrlRule = { routes: readonly string[]; unitType: UnitType; scope: ScopeLabel };
type TypeRule = { types: readonly string[]; routePrefix?: string; unitType: UnitType; scope: ScopeLabel };

// URL-keyed rows bind before TYPE-keyed rows. Routes match on the
// slash-free key so rows resolve under either producer route spelling.
const URL_RULES: readonly UrlRule[] = [
  { routes: ['/'], unitType: 'core-homepage', scope: 'All' },
  { routes: ['/about'], unitType: 'core-about', scope: 'All' },
  { routes: ['/contact'], unitType: 'core-contact', scope: 'All' },
  { routes: ['/privacy', '/terms'], unitType: 'legal-page', scope: 'All' },
  { routes: ['/pricing'], unitType: 'core-pricing', scope: 'National' },
];

// A routePrefix rule claims only strict descendants of that prefix (RESOURCE /case-studies/*).
const TYPE_RULES: readonly TypeRule[] = [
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

const scopeApplies = (label: ScopeLabel, scope: Scope, hasEcommerce: boolean): boolean =>
  label === 'All'
  || (label === 'Local' && scope === 'LOCAL')
  || (label === 'National' && scope === 'NATIONAL')
  || (label === 'Ecommerce' && (scope === 'ECOMMERCE' || hasEcommerce));

export const routeSegments = (route: string): string[] => route.split('/').filter((segment) => segment !== '');

const strictDescendant = (parent: string, child: string): boolean => {
  const parentSegments: string[] = routeSegments(parent);
  const childSegments: string[] = routeSegments(child);
  return childSegments.length > parentSegments.length
    && parentSegments.every((segment, index) => childSegments[index] === segment);
};

export function classify(entry: { route: string; type: string }, scope: Scope, hasEcommerce: boolean): UnitType | null {
  const key: string = routeKey(entry.route);
  const url: UrlRule | undefined = URL_RULES.find((rule) => rule.routes.includes(key) && scopeApplies(rule.scope, scope, hasEcommerce));
  if (url !== undefined) return url.unitType;
  const typed: TypeRule | undefined = TYPE_RULES.find((rule) => rule.types.includes(entry.type)
    && (rule.routePrefix === undefined || strictDescendant(rule.routePrefix, entry.route))
    && scopeApplies(rule.scope, scope, hasEcommerce));
  return typed?.unitType ?? null;
}
