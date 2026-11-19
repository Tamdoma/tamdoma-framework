# Review A: page-briefs-take-the-stem-brief

check.review, slot A, 2026-11-19. Base `122ebe5e5`, reviewed head `a7f53662f`.

## Scope read

- Commits `dd5dd683a` (tests), `d8cb668a9` (script plus 77 regenerated briefs), `6a637b476` (prose), `a7f53662f` (trailer-only). 80 files, +826/-727.
- Read `brief.md`, `design.md`, `plan.md`, `implementation/report.md`, `brief-1.md`, `brief-2.md`.

## Against the plan and criteria

- D1: `assemble-wireframes.ts:152` sets `resolution_brief: section.resolution_brief`. `liveCards` still feeds `heading_directive` (first live card, a design exclusion) and `word_ceiling`. Matches.
- D2: `assemble-wireframes.ts:144` filters card sub-points by `!view.banned.has(text) && !operatorRequired.has(text)`. `view.banned` is the page's own full ban set (built per page, lines 243-250). `operatorRequired` is the stem set built inside the stem loop (line 122). The parent keeps its source. Matches the design's correction to point 3.
- D4: confirmed. `verify-section-traceability.ts` reads no `resolution_brief`, and no other `.ts`/`.js` outside the reader and tests does.
- D5: the regenerated briefs differ only in `resolution_brief:` lines (report: 0 other lines). Assembly is the single writer, and the replay comparison (`replayFrom` snapshot equality) re-derives them on every run, so a hand edit would fail `[wf-c1]`/`[wf-c8]`/`[e2e-c3]`.
- D6, criterion 4: the `apply-change.md` bullet says a finalize rerun rewrites every sidecar, names the four `OVERRIDES` keys (`wireframe.ts:222-224`) as the only lasting home, operator-written, and says a brief text change must be re-applied. The earlier "Change only the stem's sidecar" bullet is unchanged. Meets the criterion.
- Criterion 1: `[psb-c1]` covers a split stem (`/mosquitoes/buffalo-ny`) and a geo page (`/locations/buffalo-ny/amherst`), each asserted live. The edit-and-rerun half asserts `CHANGED` equals exactly the stem's briefed routes and that each carries the new text.
- Criterion 2: `[psb-c2]` covers an operator ban, an evidence ban (`not_offered`), an operator required topic keyed to another section (`faq`, emitted once with `operator`), a kept sub-point, and the cross-stem hub that keeps the city stem's operator topics. The four violating edits were shown red at planning (plan K4-K7).
- Criterion 3: `[psb-c3]` checks buffalo, national, ecommerce replays and Buffalo `first/`. The full suite is green.

## Verification evidence

- `check psb-c1: 0 .../implementation/check-psb-c1-1795058051646-800471.log`
- `check psb-c2: 0 .../implementation/check-psb-c2-1795058052093-800722.log`
- `check psb-suite: 0 .../implementation/check-psb-suite-1795058072182-801303.log` (135 pass, 0 fail)
- `akrogon verify`: green on `6a637b476`, receipt reused on `a7f53662f` (same tree `efcc43b6`).
- All proofs ran after the last change to the tests, script and fixtures (the trailer commit changes no file). No rerun is needed.
- Red-first evidence: `check-psb-red-base-1795057728541-530064.log` on the base code, all three cases failing for their criterion's reason.

## Docs

- `kit/contracts.md` §Briefs names no source for a section brief, so it stays true. `finalize/pool-stems.md:64` already says the sidecar brief applies "on every page of the stem", and now the code matches it. The write-content carry (`wireframe.ts` `sectionBriefs`) copies the page brief unchanged in shape. No documented behavior is made wrong.
- No `AREA.md` in the diff.

## Tests and trailers

- New cases only. No existing assertion changed. The test commit carries a `Test-Change` trailer for `ia-spine.test.ts`.
- 77 recorded briefs changed, each cited in `a7f53662f` with plan D5 and brief criteria 1 and 3 as the source. That is a cited brief outcome the old expectation contradicts.

## Findings

No Fix.

- N1 (Nit, docs): `fixtures/ia-spine/README.md` §Stage 6 describes `first/` as "the deliverables when the first finalize closed". Its briefs are now re-derived by today's assembly from the first-round cards and sidecars, not the bytes that run wrote. No test or reader depends on that provenance, and briefs are script output in both cases. Deferred because there is no consequence today. It becomes a Fix if a consumer treats `first/` briefs as the model run's own output, for example a re-record diff or an audit of that run.
- N2 (Nit, recordings): stage 7's README re-record trigger names "the case recorded wireframes", whose brief text changed. The `[seo-c1]`/`[seo-c2]` replays pass on the replayed briefs. The plan records this (N2). Deferred because no paid re-record is in scope and nothing fails today. It becomes a Fix if a stage 7 check starts reading `resolution_brief` text, or if the stage 6 re-record by claims-need-a-record lands without a stage 7 re-record.

## Verdict

nits
