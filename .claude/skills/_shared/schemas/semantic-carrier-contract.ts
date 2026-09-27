export const SEMANTIC_SURFACE_PREFIX = 'bg-surface-';

export const SEMANTIC_TEXT_PREFIX = 'text-role-';

export const SEMANTIC_CARRIER_PREFIXES = [SEMANTIC_SURFACE_PREFIX, SEMANTIC_TEXT_PREFIX] as const;

export const SEMANTIC_SURFACE_ROLES = ['base', 'card', 'elevated'] as const;

export const SEMANTIC_TEXT_ROLES = ['body', 'heading', 'muted', 'link', 'inverse'] as const;

export type SurfaceRole = typeof SEMANTIC_SURFACE_ROLES[number];
export type TextRole = typeof SEMANTIC_TEXT_ROLES[number];

export const SEMANTIC_SURFACE_CLASS_PATTERN = new RegExp(`^${SEMANTIC_SURFACE_PREFIX}(?:${SEMANTIC_SURFACE_ROLES.join("|")})$`);
export const SEMANTIC_TEXT_CLASS_PATTERN = new RegExp(`^${SEMANTIC_TEXT_PREFIX}(?:${SEMANTIC_TEXT_ROLES.join("|")})$`);

export const isSemanticCarrierToken = (token: string): boolean => SEMANTIC_CARRIER_PREFIXES.some((prefix) => token.startsWith(prefix));

// #59 legacy build path: repair replaces a carrier the contract does not admit
// (bg-surface-<other>, e.g. tint) with one of the closed surface roles. Only
// base, card and elevated may be produced; a token already on a role survives.
// Whole attribute lists are repaired so a duplicate role collapses to one class.
export const repairLegacyCarrierClasses = (tokens: string[]): string[] =>
  [...new Set(tokens.map((token) => {
    if (!token.startsWith(SEMANTIC_SURFACE_PREFIX) || SEMANTIC_SURFACE_CLASS_PATTERN.test(token)) return token;
    return SEMANTIC_SURFACE_PREFIX + 'base';
  }))];
