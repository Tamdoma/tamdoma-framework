# Review A: render-census-and-meta

Base: 99ec6e93c53bd63afe1c7c0df2b3668c10e21065
Reviewed head: c76d292efddc68f5d450a40eb3bcf49c502d98f9
Debate: off (`debate: 'no'`) — no positions/rebuttal artifacts expected.

## Verification evidence

- `AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio only).
- `bun run validators:verify-render-coverage-fixtures` → 2/2 PASS; fail fixture names `/about/` (non-first route) with `missing_count: 1`; pass fixture exits clean.
- `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` → 20/20 PASS (writer-extractor refactor is behavior-preserving).
- `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` → `PASS meta-content-coverage smoke` including new `assertMetaPlanSummary` case.
- `bunx tsc --noEmit --strict` on `run-coverage.ts`, `verify-fixtures.ts`, `section-content.ts` → clean. `skills:typecheck` uses an explicit file list that excludes `_shared/libraries` and kit files, so no list addition required (plan verification step 6).
- AREA.md check: no AREA.md files in the diff — vacuous.
- meta-content-coverage.md: all 13 pre-existing FAIL codes, thresholds, discovery rules, indexable filter, and `coverage_basis` preserved verbatim; steps 9–10 now read script `plan` records.
- render-coverage.md: rewritten to runner invocation with `RENDER_PARAGRAPH_MISSING:<route>:<count>` per failing route and halt-code propagation; `coverage_basis` now `scope=census`.
- D4 pairing verified against `verify-composition-coverage.js:122-124`: `home.json` probes `custom/home.json` then `custom/homepage.json`; `home`/`homepage`/`index` slugs fall back to `/`.
- Report written to `<log_path>.render-coverage.json` via `writeJsonReport`, never `log_path` (A99); fixture asserts both.
- `meta-plan-summary.js` spawns `extract-meta-slice.js` (L3), emits `{plan, plan_violations, rendered}`, exit 2 `META_PLAN_UNREADABLE:<path>` on unreadable mapping.
- `section-content.ts` exports all five helpers; `pattern-page-template.astro`, `page-assembly.md`, `dev-assemble-batch/SKILL.md`, `contracts.md`, kit `README.md` all updated per D7.

## Findings

### Nits

- **N1 — `collectContentStrings` collects `content` at any depth, docs say top-level.** `data-extractor.ts` recurses into every non-`content`/`blocks` key and collects any `content` string it finds; INDEX.md and D5 document only `blocks[].content` plus top-level `content`. Broader collection could flag a non-rendered `content` field as MISSING on an unusual data shape. Either narrow the walk or document the wider scope.
- **N2 — Missing `src/data` crashes raw instead of halting.** `walkFiles` calls `readdirSync` on `<project>/src/data` unguarded; a project with no data dir exits with an uncaught ENOENT (FAIL, no report) rather than a coded halt. A `MISSING_INPUT` halt would be louder and consistent with the runner's halt model.
- **N3 — Report count off by one.** report-1 claims "21/21" mockup fixtures; actual count is 20/20. Cosmetic, no material impact.
- **N4 — Unlisted halt codes propagate undocumented.** `run-coverage.ts` catches mockup `CoverageHalt` (MARKER_EMPTY_REASON, MARKER_NO_TARGET) and exits 2, but render-coverage.md lists only the five render codes. A data file containing a literal `mockup-skip:` line would halt with a code the subroutine doc does not name. Edge case, self-reported in report-1.

### Fixes

None.

## Verdict

nits — all four acceptance criteria verified with runnable evidence; no wrong behavior, broken contract, or concrete maintainability defect found.

---

# Re-check after check.fix (round 1)

Prior reviewed head: c76d292efddc68f5d450a40eb3bcf49c502d98f9
Repair head: 83325bc11 (repair diff only, per re-check rules)

## Verification evidence

- `bun run validators:verify-render-coverage-fixtures` → 4/4 PASS, including new `halt-missing-src-data` (MISSING_INPUT halt) and `pass-data-comments-emphasis` fixtures.
- `AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (same pre-existing warnings).
- `bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts` → 20/20 PASS.
- `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` → PASS.
- `bunx tsc --noEmit --strict` on `run-coverage.ts` + `verify-fixtures.ts` → clean.

## Earlier findings confirmed

- N1 fixed: `collectContentStrings` now collects `content` only at top level and inside `blocks[]` children; the `cta.content` fixture proves non-block nested content is no longer censused.
- N2 fixed: missing `src/data` now halts `MISSING_INPUT` with a fixture.
- N4 addressed: HTML comments are stripped before the marker scan, so data `mockup-skip:` comments cannot reach the mockup marker reader; `CoverageHalt` catch removed accordingly.
- N3 unchanged (report-1.md text, cosmetic).

## Repair-diff inspection

- New emphasis strip regexes verified against the fixture: `*same-day*`/`_weekend_` strip and match; `snake_case` preserved by the alphanumeric lookbehind/lookahead.
- `normalizeRoute` lowercasing is consistent for route comparison; data slugs are conventionally lowercase.
- `meta-plan-summary.js` extractor failure now exits 2 with extractor stderr; meta-content-coverage.md documents the FAIL mapping. All original FAIL codes still present.
- Copy step moved from page-assembly to `page-assembly-finalize` Step 8 with checklist entry; page-assembly.md now names finalize as installer. Consistent with batch workers not reading kit files.
- `test-verify/SKILL.md` render-coverage row drops `previous_phase_handoff_path`, matching the rewritten subroutine.

## Residual nit (non-blocking)

- A data content line beginning with a bare `mockup-skip:` marker (no HTML-comment wrapper) now throws an uncaught `CoverageHalt` (exit 1, no report) instead of a coded exit 2. Pathological input; fails loudly either way.

## Verdict

ready — all repair items verified with runnable evidence; no defect introduced by the repair.

---

# Merge rebase conflict (round 1)

Rebase target: `origin/main` = a89499d1c88e16cb1f2b2e4627dea393249963e5
Rebase left unfinished in the worktree for B.

## Conflicting files

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` (UU)
- `package.json` (UU — same-line `framework:verify:core` and script-list edits; retain both entries)

## Integration drift

Upstream commit `99df72f5a` ("mockup coverage: sentence granularity, pages filter, in-skill gate") rewrote the mockup-paragraph-coverage library our render-paragraph-coverage library reuses:

- `WriterParagraph` → `WriterSentence` (now carries `id`; granularity is sentences, not paragraphs)
- `ParagraphReport` → `SentenceReport`, `ParagraphStatus` → `SentenceStatus`
- `matchParagraph` → `matchSentence`, `paragraphReport` → `sentenceReport`
- `extractWriterParagraphs` → `extractWriterSentences(file, lines)`; our exported `extractParagraphsFromLines(lines, file)` helper no longer exists upstream — the sentence loop is `extractWriterSentences` internals
- `extractWriterFiles(contentPath, pages?)` gained a `pages` filter param
- `MockupCorpus` gained `sentences: string[]`

Our new library imports `extractParagraphsFromLines`, `BodyLine`, `ParagraphReport`, `WriterParagraph`, `matchParagraph`, `paragraphReport`, `extractMockupCorpus` — all renamed or removed upstream. `data-extractor.ts`, `coverage-core.ts`, `types.ts`, `run-coverage.ts` need re-pointing at the sentence-level API (or a local paragraph splitter if paragraph granularity must be kept — decide by what the render census actually needs; upstream chose sentences for the mockup gate, and D1/D5 specified paragraphs for the render census).

`MIN_PROSE_CHARS`/`normalizeText` still exist in `normalizer.ts` (verify during repair).

## Required after resolution

- Re-run `bun run validators:verify-render-coverage-fixtures` (4 fixtures), mockup `verify-fixtures.ts`, `test-meta-content-coverage.ts`, `hooks:parity`, `contracts:verify`, tsc on the render library.
- `package.json`: keep both `validators:verify-render-coverage-fixtures` and any upstream-added script lines.

Note: `akrogon phase` now requires a clean worktree (`requireClean` on every move), so the unfinished rebase could not be preserved — it was aborted after the conflict details above were recorded. B should re-run `git fetch origin && git rebase origin/main` (target a89499d1c) and resolve per the diagnosis.

---

# Re-check after check.fix (round 2 — rebase conflict repair)

Baseline: pre-rebase head e23d082ee (recorded conflict baseline)
Repair head: e378be1c9 (rebased onto a89499d1c; leaf commits replayed as 953d23940, c9b5275f2, e378be1c9)

## Verification evidence

- `bun run validators:verify-render-coverage-fixtures` → 4/4 PASS (fail-dropped, halt-missing-src-data, pass-data-comments-emphasis, pass-restored).
- `bun run validators:verify-mockup-coverage-fixtures` → 26 pass, 0 fail (upstream bun:test suite intact).
- `AKROGON_BASE=a89499d1c88e16cb1f2b2e4627dea393249963e5 bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (same pre-existing warnings).
- `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts` → PASS.
- `bunx tsc --noEmit --strict` on `run-coverage.ts` + `verify-fixtures.ts` → clean.

## Repair-diff inspection

- `types.ts`: `WriterParagraph`/`ParagraphReport`/`ParagraphStatus` aliased to upstream `WriterSentence`/`SentenceReport`/`SentenceStatus` — paragraph granularity kept per design lock (D1/D5), sentence-level matcher reused.
- New `lib/paragraph-splitter.ts`: local paragraph splitter mirroring upstream block rules (fences, tables, blockquotes, lists, headings, comment lines) without sentence splitting or `mockup-skip` handling — consistent with the round-1 repair (comments pre-stripped, no skip contract in the render census).
- `coverage-core.ts` calls `matchSentence`/`sentenceReport`; `data-extractor.ts` imports the local splitter. No remaining references to removed upstream names.
- `package.json` conflict resolved correctly: upstream `bun test .../verify-fixtures.test.ts` kept, `validators:verify-render-coverage-fixtures` added, `framework:verify:core` retains both entries.
- Upstream `99df72f5a` content (sentence granularity, pages filter, new defect fixtures, INDEX rewrite) preserved intact — no leaf edits to upstream files beyond the conflict resolution.

## Earlier findings confirmed

All round-1 findings remain resolved; no defect introduced by the repair.

## Verdict

ready — conflict repair verified with runnable evidence; the leaf now sits on a89499d1c with paragraph granularity intact.

---

# Merge check evidence

Rebase: HEAD already contains `origin/main` a89499d1c88e16cb1f2b2e4627dea393249963e5 (rebase completed during round-2 repair); fetch confirms no new upstream commits.

Checks (worktree, AKROGON_BASE=a89499d1c88e16cb1f2b2e4627dea393249963e5):
- `bun run hooks:parity` → 36 pass, 0 fail
- `bun run contracts:verify` → contracts: ok (pre-existing test-audit-backlink-portfolio warnings)
- `bun run hooks:selftest` → 1507 pass, 0 fail
- `bun run validators:verify-render-coverage-fixtures` → 4/4 PASS (prior evidence)
- `bun run validators:verify-mockup-coverage-fixtures` → 26 pass, 0 fail (prior evidence)
