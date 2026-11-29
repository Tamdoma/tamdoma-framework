# Plan: matcher-owns-label-pair

Date: 2026-11-29. Seat: A, plan.synthesis.

## Scope read

Brief done-criteria:

1. Mockup content coverage, run through `mockup-paragraph-coverage`'s `run-coverage.ts` CLI on a fixture, reports MATCHED for a writer item `- Label: body text` whose mockup renders the label and the body in separate elements with other text between them, and for the same item written `- **Label:** body text`; on the base both report MISSING. The fixture label appears nowhere else on the page. Shown red on the base, green after.
2. The same writer item reports MISSING when the mockup renders the label but not the body.
3. The render census fixture suite (`render-paragraph-coverage/scripts/verify-fixtures.ts`) passes with its fixtures unchanged, and the split rule has one definition, in `matcher.ts`.

Design bindings honored: the pair is derived from `sentence.normalized` inside `matchSentence` (1a); no word-stream fallback in the mockup matcher (2a); `WriterSentence.pair`, `labelBodyPair` and both `pair` spreads in render `data-extractor.ts` are deleted; the render word-stream fallback in `coverage-core.ts` stays (fork Q2 exclusion); `mockup-paragraph-coverage/INDEX.md` states the split rule; no live changes, no writes outside the framework repo.

## Decisions

- D1: `matchSentence` in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` derives the pair from `sentence.normalized`: exactly one `: ` occurrence (located by `indexOf`, a second occurrence disqualifies), the label side at most 80 characters with no `.`, `!` or `?`, both sides non-empty after trim. The fallback runs only after the direct containment check fails: both normalized sides must appear in `corpus.normalized_text`. The sides are already normalized, so no re-normalization happens at match time (the old census path re-normalized raw sides; the difference is dead on the render fixture corpus — see the parity evidence below). The derivation helper is named `labelBodyPair` and lives in `matcher.ts`, the one definition the brief names. `pairMatches` and its `normalizeText` import go; `normalizeText` is no longer used by `matcher.ts`.
- D2: `WriterSentence.pair` is deleted from `types.ts` (the field and its comment). In render `data-extractor.ts`: `labelBodyPair` (the 80-char copy), both `pair` computations in `toTypedResult`/`toRenderedParagraph` and both `...(pair === undefined ? {} : { pair })` spreads are deleted. Those functions keep producing `text` and `normalized` exactly as today — the new matcher reads only `normalized`, so the census input stream is unchanged in every other respect.
- D3: the fixture for criteria 1 and 2 is new `kit/fixtures/edge/split-label-body/` in the mockup library, one writer item written in both spellings (`- Meridian booking note: rooms open at nine` and `- **Meridian booking note:** rooms open at nine`), two mockups in variant-fan-out mode. `variant-01-split.html` renders the label as its own `<h3>` and the body as a separate `<p>` with an intervening `<p>` of other text, so direct containment fails and only the pair rule matches. `variant-02-bodyless.html` renders the label but not the body. `Meridian booking note` appears exactly once per mockup, in its own heading and inside no other text, so a pass cannot come from the label substring-matching inside other words (B R3, the brief's uniqueness mechanism). The harness seeds `_variant-assignments.yaml` from the html files, so both variants are checked; `expected.json` pins `status: fail`, `failed_files: [variant-02-bodyless.html]` and all six `expected_sentences` verdicts (two MATCHED + intro MATCHED in variant-01, two MISSING + intro MATCHED in variant-02).
- D4: criterion 1's CLI proof is a new test in `verify-fixtures.test.ts` that copies the fixture to temp, writes the handoffs with the existing `writeHandoffs` helper, spawns the real CLI process (`spawnSync('bun', [runnerPath, '--handoff', ...])` — the same spawn shape the existing CLI test uses), asserts exit 1 with `missing=2`, and reads the `_coverage-report.json` the CLI wrote to assert per-mockup per-spelling verdicts. The CLI is the boundary the brief locks; the fixture-test assertions inside `assertFixture` run the same behavior in-process.
- D5: criterion 3's second half is a scan test in the same file: `data-extractor.ts` contains no `labelBodyPair` and no `...(pair === undefined ? {} : { pair })` spread, `types.ts` declares no `pair?:` field, and `matcher.ts` does define `function labelBodyPair`. Open limitation: the scan keys on names and exact spread shape — a future copycat definition under an unrelated name in unrelated phrasing is not caught by it; it is caught only by review.
- D6: `mockup-paragraph-coverage/INDEX.md` gains the split rule in the Algorithm section (a sub-step of step 10's matching pass): after direct containment fails, a normalized sentence with exactly one `: ` separator, a label of at most 80 characters without `.`/`!`/`?` and both sides non-empty matches when both sides appear in the mockup corpus; deleting either side still fails. Render `INDEX.md` step 8's line "The mockup gate's matcher is unchanged." becomes "The mockup gate does not take this fallback." — it stays true and stops implying the mockup matcher is frozen. The render INDEX "Typed Payloads" line about split elements stays accurate (the rule survives, shared). No other doc names the pair field or the split rule.
- D7: serial-solo implementation. The only candidate split — census deletion vs. matcher plus docs — is not independent: deleting `pair` from `types.ts` type-breaks `toTypedResult`/`toRenderedParagraph` until the spreads are gone, so the census edit depends on the matcher/types state. Every wave would hold one unit; the plan rule makes the run serial-solo with A implementing.
- D8: proof commands use the repo's existing runner shapes. `validators:verify-mockup-coverage-fixtures` (`bun test --isolate` over `verify-fixtures.test.ts` plus `active-set-layout.test.ts`) and `validators:verify-render-coverage-fixtures` (`bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`) exist at `AKROGON_BASE` in `package.json`; the focused command `bun test --isolate ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` is one direct invocation of the same tests. No new proof machinery, no merge_checks addition the brief does not name. The merge-level `framework:verify` run already covers both validator scripts, unchanged.

## Interface needs

- `matchSentence`/`sentenceReport` signatures unchanged; `MockupCorpus` unchanged. `WriterSentence` loses `pair`; both extractors already never set it except the census paths being deleted, so no third-party construction breaks (checked: `matchSentence`/`WriterSentence` have no consumers outside the two coverage libraries; `integrations/` does not reference either library).
- No new package, no new env input. `akrogon status matcher-owns-label-pair` reports `env_names: []` and no `Missing:` lines; the design names no credentials. Nothing paid: fixture runs are local static HTML and markdown.
- No missing resources to report: the grounding index `docs/reference-index.md` exists (the leaf folder's `akrogon.yaml` is a leaf-local copy carrying only `issues_repo`; the live config with `grounding:` comes from `issues/config.yaml`).

## Read-first list

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` — the one file the rule moves into.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/types.ts` — `WriterSentence`, the deleted field.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer.ts` — `normalizeText` (`stripMarkdown` removes `` ` ``/`*`/`_`, so both spellings normalize identically; outer punctuation strip affects `: ` positions).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor.ts` — how `- Label: body` becomes one sentence (`stripListMarker`, `splitSentences` on normalized text).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts` — `extractHtmlText`/`structuredText`, what the corpus normalizes to.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` lines 344-396 — `toTypedResult`, `toRenderedParagraph`, `labelBodyPair` deletions.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts` — `matchParagraph` calls `matchSentence` first, word-stream fallback second; untouched.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` — fixture harness, `writeHandoffs`, existing CLI test shape.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` step 10 and the Prose Floor section — where the split rule is documented.
- `issues/chart/framework-small-fixes/forks/label-body-pair.md` — the fork's findings, decision and binding avoidance mechanisms.
- `learnings/LESSONS.md` — read; two lessons touch adjacent judgment habits (shared-detector input preparation 2026-10-26, ranked-list labels 2026-11-03); neither binds this leaf, and the 2026-11-21 async-expect lesson is irrelevant (tests here are synchronous).

## Waves and units

Serial-solo (D7): one unit, no workers.

- U1 `matcher-owns-pair` — owns `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`, `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/types.ts`, `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`, `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md`, `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md`. No live fixture, account or test site. Verification: the criterion proofs below, all green.

## Criterion proofs

### Criterion 1 — split label-body matches through the CLI, both spellings

- Mechanical behavior proven at the real boundary: the `run-coverage.ts` CLI process reading the fixture, writing `_coverage-report.json`, exiting 1 (because variant-02 misses). Before: `COVERAGE fail matched=2 missing=4` — all four item sentences MISSING including the split-rendered ones; after: `COVERAGE fail matched=6 missing=2` with the two variant-01 item sentences MATCHED and only the bodyless two MISSING. Product failure caught: the #912 gap, a writer item rendered as heading plus paragraph never matching when other text intervenes, in either markdown spelling.
- Test: `cli matches a label-body item split across elements in both spellings and misses a bodyless render` plus the fixture's own `expected_sentences` assertions in `verify-fixtures.test.ts`.
- Command: `akrogon run-check --name mockup-coverage-criteria -- bun test --isolate ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`. Size: seconds. Rerun trigger: any change to `matcher.ts`, `types.ts`, the mockup extractor stack, or the fixture.
- Red on the base: recorded below; both item spellings report MISSING in variant-01, so the fixture test, the CLI test and the scan test all fail.

### Criterion 2 — bodyless render misses

- Mechanical behavior: the same fixture's variant-02 renders `Meridian booking note` and drops the body; the item reports MISSING. Before (after implementation, per the violation trace below): a matcher deriving the pair but requiring only the label reports MATCHED and exits 0 — the exact failure mode the binding mechanism guards. After: MISSING, exit 1.
- Same test and command as criterion 1 (the fixture test's `expected_sentences` pin the MISSING verdicts; the CLI test asserts the bodyless statuses per mockup file).
- Red demonstration: the base cannot violate this criterion (its matcher already misses everything), so the violation is shown by a temporary edit — `matchSentence` deriving the split pair from `normalized` but checking only the label in the corpus — discarded before the test commit. Red output recorded below: `COVERAGE pass matched=6 missing=0` where exit 1 with two MISSING was expected.

### Criterion 3 — census suite unchanged, one definition

- Behavioral half: `akrogon run-check --name render-coverage-suite -- bun run validators:verify-render-coverage-fixtures`, exit 0. Size: seconds (~3s observed). Rerun trigger: any change to `data-extractor.ts`, the matcher, census fixtures or census lib. "Fixtures unchanged" is observed by `git diff main...HEAD -- .claude/skills/_shared/libraries/render-paragraph-coverage/kit/` producing no output in the leaf's final diff. Boundary: the real fixture suite, all 28 fixtures run through `runCoverage` against their pinned `expected.json`.
- Static half: scan test `the split label-body rule is defined only in the shared matcher` (D5), same command as criterion 1. Red on base: `data-extractor.ts` still carries the pair producer.
- Parity evidence already gathered at planning (below): the full census suite passes identically — 28 PASS lines, 0 FAIL — with the census pair producer deleted and the matcher deriving from `normalized`, so no census fixture verdict changes under the normalized split; the design's open question resolves to none.

### Decision-condition check (per plan rule)

- D1/D3 against criterion 1's condition "on the base both report MISSING": the violation-free base state is itself the red state; no temporary edit needed. The fixture red output (below) shows both spellings MISSING in variant-01. A count over cases where the pair happens to appear contiguously would not prove the split behavior; only the intervening-text fixture does, and the uniqueness mechanism (label in exactly one element) prevents a pass from substring accident.
- D1 against criterion 2's "the body side must still render": case is the violation edit above — red output recorded. The traced alternative (no edit needed because the base already misses) does not apply: the base misses for the wrong reason, so only the broken-implementation edit proves the test holds the body requirement.
- D2/D5 against criterion 3's "one definition": the violation exists live (`labelBodyPair` plus spreads in `data-extractor.ts`, `pair` field in `types.ts`); the scan is red at planning listing it. No temporary edit needed.
- No decision involves freshness windows, retries, cross-invocation state or paid calls; each match decision is computed and consumed inside one `matchSentence` call, so no traced async condition applies.

## Test red recordings (planning)

- Base red, all three tests: `check mockup-criteria-red-base: 1 implementation/check-mockup-criteria-red-base-1795912385538-3626488.log` (exit 1, 38 pass 3 fail). Criterion 1: fixture red with `failed_files [variant-01-split.html, variant-02-bodyless.html] != expected [variant-02-bodyless.html]` and the item sentences MISSING in both mockups; CLI red with `stdout "COVERAGE fail matched=2 missing=4 invented=4" does not report exactly the two bodyless sentences missing`. Criterion 3: scan red with `data-extractor.ts still carries the pair producer`.
- Criterion-2 violation red: `check mockup-criteria-red-bodyless-violation: 1 implementation/check-mockup-criteria-red-bodyless-violation-1795912396019-3629800.log`. The CLI test fails with `expected exit 1 (variant-02 misses its body), got exit 0: stdout "COVERAGE pass matched=6 missing=0 invented=4"` — the broken matcher passes the bodyless render, proving the test requires the body. The edit was `matcher.ts`-only, discarded before the test commit; the same log's scan failure is the pre-existing base state, unrelated to the violation.
- Base greens for comparison: `check mockup-suite-base: 0 implementation/check-mockup-suite-base-1795911530987-3028657.log`, `check render-suite-base: 0 implementation/check-render-suite-base-1795911536272-3045263.log` (28 PASS, 0 FAIL).
- New-matcher simulation greens (census producer deleted, matcher deriving from `normalized`, applied and reverted at planning): `check render-suite-newmatcher: 0 implementation/check-render-suite-newmatcher-1795911564193-3049155.log` (28 PASS, 0 FAIL — verdict parity), `check mockup-suite-newmatcher: 0 implementation/check-mockup-suite-newmatcher-1795911572550-3052332.log` (44 pass 0 fail — the wider fallback regresses no mockup fixture), `check skills-typecheck-newmatcher: 0 implementation/check-skills-typecheck-newmatcher-1795911585128-3058871.log` (no remaining `pair` consumers).

## Docs checklist

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` — edited: Algorithm states the split rule (design requirement).
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — edited: step 8's tail sentence re-scoped; "Typed Payloads" split line verified still accurate.
- `.claude/guides/testing.md` — no coverage-matcher content: no edit.
- `.claude/skills/AREA.md` — no pair/split-rule claims: no edit.
- `docs/reference-index.md` — no matcher-level content: no edit.
- `learnings/LESSONS.md` — no lesson touches this mechanism; no retirement applies.
- No other agent or human doc names the pair rule.

## Notes for review

- Brief-vs-design conflict: none found. The design's "Open for the plan" question — any census fixture whose verdict changes under the normalized split — resolves to none by direct evidence (28/28 PASS parity run, all `expected.json` metrics exact).
- The fallback's new reach is deliberate scope: any writer sentence with exactly one `: ` separator now splits, not only list items. This is monotone (only MISSING can become MATCHED), matches the fork's reasoning, and the mockup fixture suite staying green under the simulation is the evidence that no existing fixture verdict depends on the old narrower reach.
- Fixture naming: `edge/` group because split rendering is an input-shape edge of the writer/mockup relation, beside `heavy-markup` and `list-paragraphs`.
- The serial-solo call (D7) follows the plan rule mechanically; it costs little because the whole product edit is ~40 lines across five files.
