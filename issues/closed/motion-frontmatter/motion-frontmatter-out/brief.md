# Brief: motion-frontmatter-out

## What

Motion coverage (`.claude/skills/_shared/libraries/motion-vocabulary/index.js`, `extractMarkupSourceRecords`) stops analyzing Astro frontmatter: no frontmatter JavaScript record is produced, and the HTML parse, the `<style|script>` element scan and the `style=` attribute scan run only on the template after the frontmatter. Template findings keep their exact line and column. The `frontmatter` parse-error row of the offset table in `motion-vocabulary/scripts/verify-fixtures.ts`, which tests the removed behavior, is deleted with its reason.

## Why

A correct `.astro` file fails the motion gate when its frontmatter holds the text `<script>` (cut out as a fake script element up to the next real `</script>`) or returns at top level, which Astro allows (Tamdoma/tamdoma-framework#889). Frontmatter runs at build time and cannot hold a browser reveal driver, so it cannot change a motion verdict.

## Done-criteria

1. A source project holding an `.astro` file whose frontmatter has a string constant containing `<script>` and a top-level `return`, followed by a template with a driven `[data-animate]` reveal (hide rule, terminal rule, and one real executable `<script>` driver) and no motion defect, so the template script is parsed (C), passes motion coverage (the `dev-build-astro/scripts/verify-motion-coverage.js` CLI or the library's own fixture test exits green on it); on the base the same project fails with `MOTION_JS_PARSE_ERROR`. Shown red on the base, green after.
2. The same template preceded by empty frontmatter (`---` directly followed by `---`) gives the same result: the frontmatter is skipped and the template is analyzed. This case is not red on the base (B).
3. Template findings keep their location: the `embedded-style-offset` case in `motion-vocabulary/fixtures/corpus.json` (frontmatter before a `<style>` block) reports its findings at the same lines and columns as on the base, and the `script` row of the offset table in `scripts/verify-fixtures.ts` passes unchanged (B,C).
