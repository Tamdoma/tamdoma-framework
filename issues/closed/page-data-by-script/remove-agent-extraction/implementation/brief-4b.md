# Implementation brief 4b: check-extracted-entries writer-manifest mode removal + census migration (U4b)

Worktree: `/home/ivan/.akrogon/worktrees/framework/remove-agent-extraction-u5` (all reads/edits here only). Leaf branch base commit: `d9da60ecf9302a6c71e1114d068d124574b6cb16`.

## 1. Goal

Remove the `--writer-manifest`/`--secondary` input mode and the website-lane handling from `check-extracted-entries.js` (leaf plan decision D6, criterion 6). The checker survives ONLY in census mode (`--landing-census` + `--offer-slug`) for the kept landing/offer lane. The 53-case fixture corpus and `extracted-entries-regressions.test.ts` are migrated or deleted case by case under the leaf's evidence rules. `targeted/missing-fields.md` stays verbatim — it is offer-lane behavior.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` contains no `writer-manifest` string (arg parsing, halts, docs header): the census mode becomes the only input mode; `--landing-census` requires `--offer-slug` (existing halt `'--landing-census requires --offer-slug'` stays). `--secondary` goes with the writer-manifest mode (census supplies secondary units). Kept verbatim: the `splitTitleDescription` credit and all per-unit checking logic, the EVIDENCE/unbound-unit machinery, the `--coverage-log` validation. Remove website-lane-only branches (anything keyed off the absence of census/offer binding that exists to serve website data layouts); where a branch serves both lanes it stays.
2. `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` contains no `writer_manifest` handling — the runner passes census args only (fixture field docs updated).
3. Corpus migration (the bulk): every case dir under `.claude/skills/dev-build-astro/test/check-extracted-entries/` either converts to census mode or is deleted, per case:
   - CONVERT cases that exercise landing/offer-lane behavior: the `fixture.json` gains `landing_census` + `offer_slug` (drop `writer_manifest`/`secondary`), the writer inputs rearrange into the census layout (`offer-census/` is the exemplar: `landing_copy/` dir, `manifest.yaml`, `outcomes-full.json`, `component-map.json`, `output/` trees; study it first), and `@root` substitutions continue to work. A converted case must keep its expectStatus/expectIncludes/expectEvidence semantic unchanged — same bug caught.
   - DELETE cases that only exercise website-lane input shapes the mode removal makes impossible to express (writer manifest over website page data with no offer binding) — but only after checking the corpus for an existing census-expressible case catching the same bug. Record every deletion in your report with the covering case name or the reason the behavior is gone with the lane.
   - REQUIRED: the census migration must carry at least one census-mode case exercising the `splitTitleDescription` list-item title/description credit — today `ref-list-or-prose-body` covers it in writer-manifest mode. Convert that case (or verify another census case covers the same credit; `offer-census` does not) so criterion 6's kept-lane coverage survives.
   - The `165-*`, `pass-*`, `fail-*`, `landing-*`, `ref-list-or-prose-*`, `props-*`, `image-*`, `form-*` cases: judge each by its fixture content — landing-shaped converts, website-only deletes. `landing-full`/`landing-labels` are landing-shaped by name; verify, don't assume.
4. `.claude/hooks/tests/extracted-entries-regressions.test.ts`: migrate its invocations to census mode. It has two invocation shapes: `checkEntries` (composition-spine family fixtures, website-shaped) and `checkLanding` (landing-full copy). The landing invocations convert to census form; the website-shaped invocation (`--writer-manifest` over `composition-spine` fixtures) cannot survive mode removal — for each of the 8 tests, decide: convert to a census-expressible fixture or delete the test with the naming-the-covering-test rule (check whether the migrated 53-case corpus already catches the same regression — most of these look like corpus duplicates: "array URL fields resolve page routes", "secondary pages require metadata", "blank media targets", "canonical SectionImage targets", "source-backed blocks fit Props", "truncated substring", "CUSTOM entries sections envelope"). Test 8 (`finalize CLIs validate coverage choice records`) may test the coverage-log machinery — that machinery is KEPT; migrate it to census mode rather than deleting. `Test-Change:` trailer required citing this brief.
5. `.claude/hooks/tests/removal-pins.test.ts` criterion-6 pins flip green: no `writer-manifest` in the checker, `'--landing-census requires --offer-slug'` present, `splitTitleDescription` present, every corpus fixture.json declaring `landing_census` + `offer_slug`, no writer-manifest fixture runner references.
6. `.claude/skills/dev-build-astro/subroutines/targeted/missing-fields.md` is byte-untouched (kept offer-lane repair lane).
7. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`: NOT yours — unit 1 edits it for mirror removal. If its writer-manifest references overlap with your work, note the overlap in your report but do not edit it; A resolves at cherry-pick.
8. All green-on-base tests touching your files stay green: the fixture runner suite (`test:check-extracted-entries` = `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`) must exit 0 with the migrated corpus, meaning EVERY remaining case passes in census mode.

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/check-extracted-entries/offer-census/` — THE exemplar census-mode case: fixture.json shape, landing_copy layout, manifest.yaml, outcomes-full.json. Read it completely first.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — whole file (1307 lines); understand `loadCensus` usage, per-unit flow, what writer-manifest mode feeds that census doesn't.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/remove-agent-extraction/implementation/scout-extract-batch.md` (read-only).
- `.claude/hooks/tests/removal-pins.test.ts` criterion-6 block (read-only).
- `verify-check-extracted-entries-fixtures.ts` whole header docstring — the fixture contract you migrate.

## 4. Change list and needed interfaces

Owned paths: `check-extracted-entries.js`, `verify-check-extracted-entries-fixtures.ts`, everything under `.claude/skills/dev-build-astro/test/check-extracted-entries/`, `.claude/hooks/tests/extracted-entries-regressions.test.ts`, `.claude/hooks/tests/fixtures/composition-spine/extracted-entries/` if the regression migration strands it (delete only if nothing else consumes — grep first). Do NOT edit: `content-extraction.md`, `coverage.md`, blueprints, `parallel.md`, outcome files, `dev-extract-batch/` skill tree, `missing-fields.md`, `package.json` (unit 4a removes only the approved-page-data entry; `test:check-extracted-entries` stays for both).

Chunks that must land first: none. Shared test resources: none.

Commits: 2-4 logical commits (checker+runner, corpus migration, regressions migration). Test-tree changes carry `Test-Change: <exact path> <source and reason>` trailers per file (fixture dirs count where they are tracked test inputs — the corpus root is a test tree; use the trailer on the commit message listing the corpus root path once if individual files are impractical, plus per-file for `extracted-entries-regressions.test.ts`).

## 5. Do-not, reasons and exceptions

- Do not weaken a case's expectations during conversion: expectIncludes/expectEvidence strings keep catching the same defect. Exception: harness-noise differences in finding-line wording caused by the input-mode change itself (e.g. a producer label or unit-source line that differs because census supplies the units) — adjust the exact string and note it in the report per case.
- Do not delete a regression test without naming the corpus case (after migration) that catches the same bug, in your report. Exception: the behavior is gone with the website lane — say so explicitly.
- Do not change `splitTitleDescription` or any per-entry checking logic — kept behavior byte-for-byte. Exception: none.
- Do not run `git stash`; WIP-commit then `git reset --soft d9da60ecf9302a6c71e1114d068d124574b6cb16` and recommit. Exception: none.
- Return a mismatch with evidence if the corpus conversion reveals census mode cannot express a landing-lane case (that would be a checker gap, not a case to silently drop). Exception: a revised brief from A.
- scale warning: this is the leaf's largest unit. If honest scoping after reading 10+ cases shows conversion exceeds ~80 turns, return a mismatch with the per-case conversion-cost evidence early rather than halfway through.

Restating: exclusions guard kept-lane semantics and other units' files; only A authorizes deviations.

## 6. Ordered steps

1. Study `offer-census` exemplar and `loadCensus` usage; write down the census input contract (what files/keys it reads) in your working notes.
2. Remove the writer-manifest/secondary mode from the checker (criterion 1) and the runner (criterion 2); smoke-test with the `offer-census` case alone (`CHECK_EXTRACTED_FIXTURE_ROOT` env var can point at a single-case copy — verify the runner supports that, else run full corpus).
3. Triage the 53 case dirs: classify each convert/delete with one-line evidence in your notes (criterion 3).
4. Convert the convert-set mechanically; ensure `ref-list-or-prose-body` (or its covering case) lands in census form. Iterate the full runner to green.
5. Migrate `extracted-entries-regressions.test.ts` (criterion 4).
6. Full runner + pins + regressions green; `_approved` and `writer-manifest` sweeps clean in your owned paths.
7. Commits with trailers; report including the per-case convert/delete table.

Advisory size: 55+ fixture dirs plus 4 code files, under 100 turns. Scale beyond that is a mismatch per section 5.

## 7. Commands

Via `akrogon run-check --name <label> -- <cmd>`, citing printed `check <label>: <exit> <path>` lines:

```
akrogon run-check --name u4b-corpus -- bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts
akrogon run-check --name u4b-regressions -- bun test --isolate .claude/hooks/tests/extracted-entries-regressions.test.ts
akrogon run-check --name u4b-pins -- bun test --isolate .claude/hooks/tests/removal-pins.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold, corpus runner exits 0, pins green. Report must include the per-case convert/delete table with covering-case names for deletions.

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check-label log citations>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
