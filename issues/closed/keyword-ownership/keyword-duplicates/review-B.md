# Review B: keyword-duplicates

- Phase: check.review (initial, blind)
- Base: `a6f4f7379a0326a5f19c3e98a3fd298165bf8150`
- Reviewed head: `9f9fcb0f100aa23cb6b68912ffd24867287dac0b`
- Verdict: **nits**

## Verification evidence

- P1 (plan's proof command) on the reviewed head: 8 pass, 0 fail. `check review-b-p1: 0 .../implementation/check-review-b-p1-1794529604007-2104016.log`. The test file is unchanged since `176d7ed131` and no product file changed after the report's `final-p1` run, so the report's proof is current.
- Realistic source (#603 shape, template line format, category and product holding "garage floor tiles" / "Garage Floor Tiles", plus a `-` cart row): exit 1, `KEYWORD_DUPLICATE "garage floor tiles" | /shop/garage-floor-tiles/ | /products/garage-tile-x/`. `check review-b-flexadur-scenario: 1 .../implementation/check-review-b-flexadur-scenario-1794529609042-2104620.log`.
- Shipped e-commerce template: check exits 0 (the repeated `/products/[slug]/` placeholder rows dedupe on route+type).
- `akrogon verify` on the reviewed head: green (report). Not rerun: no code change since.
- `git diff a6f4f7379a -- package.json`: empty (C5).

## Criteria

- C1: five refusal cases cover every brief case (case/whitespace, shared " / " part, `&amp;`, NFC, quotes). Each normalization step has a recorded red at planning (plan table).
- C2: one pass case covers diacritics, suffix, `-`, `""` and a second listing repeating routes (one under a different TYPE). Red breaks recorded for fold, prefix, dash, empty and route-claim.
- C3: SKILL.md names all four routes, the command, fix-and-rerun, and "Do not return DONE until it exits 0". The Subroutine Execution Contract now says the check is never skipped, so the `targeted` route (which skips post-dispatch sequencing) still reaches it. `apply-change.md` carries the same instruction.
- C4: spine fixture prints `pages: []` (as at base), and the seven-key case on the e-commerce template guards emitted YAML (red break recorded). `mapRows` builds `MappedPage` field by field, so `keyword` cannot leak.
- C5: file is under `./.claude/hooks/tests`, run by `hooks:selftest`, no package script.
- Design: one parser (`parseIaRows`), no new dependency, shared `decodeHtml` reused (plan N1), no process-file change.

## Tests and trailers

- `Test-Change:` trailers in `a6f4f7379a..HEAD`: none. No existing test file changed (only the new `keyword-duplicates.test.ts`), so none is needed.
- No test mocks the unit under test. Tests drive the real CLI.

## Docs

- No `AREA.md` in the diff. The changed behavior's docs are `arch-create-ia/SKILL.md` and `subroutines/targeted/apply-change.md`, both changed by this leaf and accurate. `kit/contracts.md` Keyword Ownership (cited by the new section) exists. `write-content/subroutines/prep/extract-unit-specs.md` describes map-unit-types output, which did not change. No other documented behavior changed.

## Count

No grants, no paid or live launches. Nothing to audit.

## Nits

- NB1. The check section sits after "Final Step: Write Execution Log", so a keyword fixed after a refusal leaves the already-written log describing the pre-fix keywords. Deferred: the IA (the deliverable) is correct and the brief only requires the check before reporting done. Promote if a downstream step is shown reading keywords from the log instead of the IA.
- NB2. `keyword-duplicates.test.ts` creates a `mkdtemp` dir per case under `os.tmpdir()` and never removes it. Deferred: a few bytes per run, no test reads another's dir. Promote if temp growth is shown affecting a host or a test.
- NB3. `skills:typecheck` is a fixed file list and `tsconfig.hooks.json` covers only hooks and workflow, so no configured check type-checks `check-keyword-duplicates.ts` or `map-unit-types.ts`. U1 ran a direct `tsc --strict` instead (report). Deferred: the files compile today. Promote when a type error in a skill script ships green through `framework:verify:cheap`. Recorded as a reusable lesson (see below).

## Operator actions

None. Plan N4 (blocking change waits on signposts row N4) is a recorded design note, not a gate on any done-criterion.

## Lessons recorded

- NB3 in the registered checkout's `learnings/LESSONS.md` with history `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`, left for the operator to commit.
- NB3 seeded: https://github.com/Tamdoma/tamdoma-framework/issues/621
