# Leaf review + rebuttal: technical-seo-cap (slot C)

## 1. Rebuttal (`slots/technical-seo-cap-merged.md`)

- `slots/technical-seo-cap-merged.md:23`: attributes `capture-page-inventory-ingest.ts` `stageBundle` to `(C, D)`—C checked only `capture.ts`; D found `capture-page-inventory-ingest.ts`.
- `slots/technical-seo-cap-merged.md:16`: exact `gzip -n -9` sum is 387,985 B (~388 KB / 379 KiB), not "about 386 KB".

## 2. Leaf review defects (`technical-seo-fixture-gzip`)

- **`brief.md:21` contradicts `brief.md:11` & `brief.md:23` (unpassable):** Criterion 3 forbids changing any file under `.claude/skills/test-audit-technical-seo/scripts/`, yet `brief.md:11` and Criterion 5 require updating `.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts:113-120` (`stageBundle`) to unpack `.csv.gz`. **Fix:** Restrict `brief.md:21` to product scripts (`ingest-spider-findings.ts`, `map-sitemap-membership.ts`, etc.), explicitly allowing `capture-page-inventory-ingest.ts` `stageBundle`.
- **`design.md:20` (wrong helper folder for `skills:typecheck`):** Putting the shared helper under `.claude/hooks/tests/lib/` forces `capture-page-inventory-ingest.ts` (typechecked by `tsconfig.skills.json`, which includes only `.claude/skills/**/*.ts` and `.claude/shared/**/*.ts`) to import from `.claude/hooks/tests/`. **Fix:** Place the helper under `.claude/skills/_shared/scripts/` or `.claude/skills/_shared/libraries/`.
- **`brief.md:11,22` vs `design.md:9,28` (stale reader list after trim):** `technical-seo-fixture-gzip` runs *after* `shared-workflow-trim-area`, which may delete/trim listed `test-audit-technical-seo/test/` files; also `ingest-recording.test.ts` and `stop-recordings.test.ts` do not stage raw CSVs. **Fix:** Scope Criterion 4 to every surviving listed reader on the leaf's base.
- **`verify-area-collapse/state.yaml:5-36`:** Does not yet list `technical-seo-fixture-gzip` in `blocked-by` (add at handoff, along with `technical-seo-fixture-gzip/state.yaml`).
