One point, and I accept 2a.

2a is right that the picker is per field: a blocks field has one `allowedTypes` list, so every entry in a collection sees the same types (reference/field-types.mdx:571-572). A collection per offer is the only way to give each offer its own picker without new code. Two pitfalls belong under it, because each offer collection is a routable collection to the other locks:

- seo-surfaces 3a enables SEO explicitly per routable collection, and 1a's kit sitemap enumerates collections and carries every listed collection's cache tag. The add-offer path therefore also sets `supports: ["seo", ...]` on the new collection and the sitemap route must discover collections, not list them in code. Otherwise a new offer is missing from the sitemap and the post-publish purge.
- Ended offers stay in the sidebar. landing-fleet 3a keeps their data, so after a few campaigns the client sees a list of dead offers. The seed and schema API have `hidden` (sidebar and quick action off, still reachable by URL and API) and `group` (one collapsible folder) per collection (themes/seed-files.mdx:199-201). The end-of-offer step sets `hidden: true`, and offers share one `group` so the sidebar shows one folder. These are collection fields, so the agency sets them through the schema API with no new mechanism.

Facts checked and agreed: insert-or-skip only (extension-composition.md:9), signed preview links (guides/preview.mdx:8-17), `migrateBlocks` (guides/blocks.mdx:178).
