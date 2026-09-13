# Report 4 (check.fix round 1): repair review findings

Changed files and reasons:
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — F1: `stripHtmlComments` removes `<!--...-->` (replaced with a space, mirroring `extractMockupCorpus`) before paragraph splitting, so data content can never trigger `mockup-skip` marker semantics or `MARKER_*` halts. F2: `stripInlineMarkdown` now strips paired `*x*` and `_x_` emphasis; the `_` pattern requires non-word-boundary edges so `snake_case` keeps its underscore. N1: `collectContentStrings` narrowed to top-level `content` plus `content` on elements of `blocks[]` arrays at any depth (nested `cta.content` no longer collected). N2: `existsSync` guard on `src/data` throws `RenderCoverageHalt('MISSING_INPUT')` instead of raw ENOENT.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` — N4(B): `normalizeRoute` lowercases, matching meta-slice `normalizeRouteKey`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts` — F1: removed the mockup `CoverageHalt` catch and import; after the comment strip no path in the render census throws it.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — algorithm step 5 documents comment stripping and paired `*`/`_` emphasis stripping; the five halt codes already matched reality, unchanged.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` — criterion 9: new optional `skipped_paragraphs` expectation asserting `report.skipped.length`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-data-comments-emphasis/` — new fixture: data content carries a `<!-- mockup-skip: ... -->` comment plus `*same-day*`/`_weekend_` emphasis and a `snake_case` paragraph; a nested `cta.content` string is never rendered. Expected `status: pass`, `skipped_paragraphs: 0` proves MATCHED not SKIPPED/MISSING.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-missing-src-data/` — new fixture: project with `dist/` but no `src/data` expects `status: halt`, `halt_code: MISSING_INPUT`.
- `.claude/skills/test-verify/scripts/meta-plan-summary.js` — N2(B): any `extract-meta-slice.js` failure now writes its stderr verbatim and exits 2 (was propagating the extractor's exit code).
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` — N2(B)/N3(B): discovery step now records `meta_mapping_path` and the script invocation moved to Cross-reference step 2 after `dist_path` resolution; documents exit 2 → `META_PLAN_UNREADABLE:<path>` for mapping failures and exit 2 with extractor code on stderr (e.g. `MISSING_DIST`) for dist failures, plus a matching FAIL-threshold bullet.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — F3: removed the unexecutable `kit/section-content.ts` copy step; kept the mandated-API text naming the five helpers and noting finalize installs the reader.
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — F3: new Step 8 copies `../../kit/section-content.ts` to `[output_path]/src/utils/section-content.ts` (single-writer context); Return renumbered to Step 9; validation bullet added.
- `.claude/skills/test-verify/SKILL.md` — N6(B): `verify/render-coverage` row drops `previous_phase_handoff_path`.

Tests run:
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` → 4/4 PASS (fail-dropped-paragraph-nonfirst-route, halt-missing-src-data, pass-data-comments-emphasis, pass-restored).
- `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` → 21/21 PASS.
- `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` → `PASS meta-content-coverage smoke`.
- `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping <tmp>/meta-mapping.md --dist <tmp>/nonexistent-dist` → exit 2, stderr carries extractor output verbatim (`MetaSliceDistError: MISSING_DIST: expected built HTML under ...`).
- `AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio only).
- `bunx tsc --noEmit --strict` on the four changed render-coverage `.ts` files → clean.

Known limitations: the `_x_` emphasis pattern requires non-space content bounded by non-word characters, so `_a_b_` (underscore inside emphasized text) is not stripped; `*x*` requires non-space edges so stray asterisks survive. Both are deliberate to protect `snake_case` and non-emphasis markers.

Unverified criteria: none
