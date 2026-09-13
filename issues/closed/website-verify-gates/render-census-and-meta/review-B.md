# Review B: render-census-and-meta

Base: `99ec6e93c53bd63afe1c7c0df2b3668c10e21065`
Reviewed head: `c76d292efddc68f5d450a40eb3bcf49c502d98f9`

## Verification evidence

- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` → 2/2 PASS (fail fixture exits 1 naming `/about/` `missing_count: 1`; pass fixture exits 0).
- `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` → 21/21 PASS (writer-extractor refactor is behavior-preserving).
- `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` → PASS including new `assertMetaPlanSummary`.
- `bun run hooks:parity` → 36 pass; `bun run contracts:verify` → ok (pre-existing warnings).
- Full `framework:verify:core` tail run green except three failures reproduced identically on clean base `99ec6e93c` (`lifecycle.ts --self-test`, `docs:check-merge-recipe-coverage`, one `lens-closure-proof` test) — pre-existing, not this diff.

## Findings

### Fix

**F1 — Census honors `mockup-skip` markers and can halt with undocumented codes.**
`data-extractor.ts` feeds data-JSON content into `extractParagraphsFromLines`, which interprets `<!-- mockup-skip: <reason> -->` lines as skip markers and throws `CoverageHalt` (`MARKER_EMPTY_REASON`, `MARKER_NO_TARGET`). Consequences: (a) a writer/data paragraph preceded by a mockup-gate marker is silently `SKIPPED:MOCKUP_SKIP` in the render census — the render gate has no such skip contract, so a dropped paragraph can be legitimately hidden; (b) a malformed marker exits 2 with a code `render-coverage.md` does not list, breaking the subroutine's "propagate the halt code" contract. Reproducible: a data `content` string containing `<!-- mockup-skip: x -->\n\n<paragraph>` yields SKIPPED instead of MATCHED/MISSING. Fix: use a paragraph splitter without marker semantics for data content (or strip comment lines before splitting), and either document or eliminate the `CoverageHalt` catch in `run-coverage.ts`.

**F2 — `stripInlineMarkdown` misses single-marker emphasis, causing false MISSING.**
`data-extractor.ts` strips `**`/`__`/`~~` and backticks but not single `*` or `_`. `normalizeText`/`stripOuterPunctuation` (mockup normalizer) does not strip `*` or `_` either. A data paragraph containing `*italic*` or `_italic_` keeps the markers while the rendered HTML text does not → `MISSING` on present content → false FAIL. Reproducible: `content: "We offer *same-day* service."` vs `<p>We offer same-day service.</p>`. Fix: strip single `*`/`_` emphasis markers too (or strip all markdown emphasis runs).

**F3 — The mandated `kit/section-content.ts` copy step is unexecutable in the batch lane.**
`page-assembly.md` now says "copy `kit/section-content.ts` to `src/utils/section-content.ts`" before generating page files, and `dev-assemble-batch/SKILL.md` forbids local block parsing. But `dev-assemble-batch` workers are restricted to reading only `work.items` paths ("Do not read any file other than the paths named in `work.items`"), and `inject-context.ts` injects only `kit.quickref` + `kit.contracts` — never `kit/section-content.ts`. So the batch worker cannot read the file it must copy and cannot see the helper signatures it must call; the primary blueprint lane (dev-assemble-batch workers) cannot satisfy the mandate. Fix: move the copy step to `finalize/page-assembly-finalize.md` (single-writer, full file access), and/or embed the reader's source/signature block inside `page-assembly.md` so injected context carries it.

### Nits

**N1 — `collectContentStrings` collects `content` recursively at every level.** Plan D5 and INDEX.md scope the census to `blocks[].content` plus top-level `content` (SECONDARY). The code collects any `content` string anywhere in the JSON tree (e.g. a nested `cta.content`, `meta.content`), which can produce false MISSING on fields that are not rendered paragraphs. Either narrow to the documented scope or document the broader scope deliberately.

**N2 — `meta-plan-summary.js` propagates `extract-meta-slice.js` exit codes other than 2** (e.g. `MISSING_DIST` exits 1). `meta-content-coverage.md` maps only exit 2 → `META_PLAN_UNREADABLE`; a dist failure has no named verdict path. Minor: stderr still carries the extractor's code.

**N3 — `meta-content-coverage.md` sequencing:** the discovery section says "run `meta-plan-summary.js --mapping <resolved> --dist <dist_path>`" but `dist_path` is only resolved in Cross-reference step 1, after discovery. Order the invocation after dist resolution.

**N4 — `route-pairing.ts` `normalizeRoute` does not lowercase** while `meta-slice` `normalizeRouteKey` does; a `page` field with uppercase would `PAIRING_UNMATCHED_FILE`. Harmless halt, inconsistent normalization.

**N5 — `ParagraphReport.writer_file` reused for data JSON paths** (disclosed by worker) and synthetic `line` offsets across concatenated content strings. Cosmetic; consider renaming the field or documenting it.

**N6 — `test-verify/SKILL.md` subroutine table** still lists `previous_phase_handoff_path` as a `verify/render-coverage` key input; the new subroutine no longer reads it.

## Verdict

`fix` — F1, F2, F3 are concrete defects (silent suppression/undocumented halts, false FAIL on italic markdown, unexecutable mandated step). Nits recorded for repair context.
