/**
 * URL-slug to EmDash schema-slug mapping (the single rule every leaf uses).
 * Copied into consumer projects at src/emdash/schema-slug.ts.
 * EmDash collection, block type and field slugs must match
 * ^[a-z][a-z0-9_]*$ (emdash api/schemas/common.ts:47); URL slugs carry
 * hyphens, so every hyphen becomes an underscore.
 */

const SCHEMA_SLUG_PATTERN = /^[a-z][a-z0-9_]*$/;

/** EmDash's collection-slug length bound (emdash api/schemas common.ts). */
export const SCHEMA_SLUG_MAX_LENGTH = 63;

export function toSchemaSlug(slug: string): string {
  const candidate = slug.replaceAll("-", "_");
  if (!SCHEMA_SLUG_PATTERN.test(candidate)) {
    throw new Error(`SCHEMA_SLUG_INVALID: "${slug}" -> "${candidate}" is not a valid EmDash schema slug`);
  }
  return candidate;
}
