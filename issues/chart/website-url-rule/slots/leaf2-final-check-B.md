# Leaf second final check B

## LR2-6: the storefront key misses the current approved data paths

`slots/leaf-drafts-2/emdash-routes/brief.md:23` recognizes only `src/data/products/` and `src/data/categories/`. Current page assembly loads named-family data from `src/data/_approved/<family>/` (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:245`) and binds the imported entry data file (`:260`). The merged real stage-10 output likewise imports `../data/_approved/services/plumbing.json` (`.claude/hooks/tests/fixtures/composition-spine/recordings/stage-10/output/site/src/pages/[...service].astro:9`).

Thus a current product binding at `src/data/_approved/products/skillet.json` misses the proposed storefront condition, and its root rest file can be converted instead of retained. The cited existing static-route reader does not establish correctness here: `build-seed.ts:625-628` returns the segment immediately after `src/data/`, which is `_approved` for this path.

Recognize the actual approved-mirror family as well as the legacy data layout, and use the current producer's data paths in criterion 7's fixture. The present brief carries LR2-6 faithfully, but the correction itself is unsound.

## LR2-4: validating each parent segment adds an unintended refusal

`slots/leaf-drafts-2/emdash-routes/brief.md:29` calls `toSchemaSlug` separately on every parent segment. That helper requires each argument to start with a letter (`.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts:9-14`). A numeric segment is legal in a kept live URL, for example a deep custom page `/blog/2024/launch`. The URL Rule preserves live paths without a letter-only parent restriction (`arch-create-ia/kit/contracts.md`, Kept URLs).

Free probe on the real helper: `toSchemaSlug("2024")` throws `SCHEMA_SLUG_INVALID`, while `toSchemaSlug("pages_blog_2024")` returns `pages_blog_2024`. No scratch was created.

Join the parent segments into the prefixed collection name before validating that complete name. This fixes the slash problem without requiring every URL segment to be a valid standalone collection slug. Keep the literal served parent unchanged and retain the existing duplicate-name refusal.
