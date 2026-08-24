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
