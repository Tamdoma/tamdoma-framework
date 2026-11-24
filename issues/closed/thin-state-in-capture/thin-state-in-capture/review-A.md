# Review A: thin-state-in-capture (check.review)

Base `c22ca5805e994a3355b53950187d9ad7534c0d7b`; reviewed head `86cbc37b12c6714c865d8aa663796af80da688dd` (4 commits: test `3b12262d9`, doc `e509947aab`, emit/type `9d0513db0`, selection `86cbc37b12`).

## Scope read

`plan.md`, `brief.md`, `design.md`, `implementation/report.md`, the full diff `c22ca5805e..HEAD` (7 files, +257/−15), `namesOf`/`minimalCover`/`preferredRoutes`/`lightKey`/`priorLightKey`/`pickEvidence` live, `EXPR_STRUCTURE` live, plus a repo grep for remaining "every section name" mentions (none outside the diff's own files) and `data-state` producers (none on this base — thin-states-declared is a sibling leaf; the interface is consumed verbatim as designed).

## Findings

No Fixes.

### N1 (nit) — stale comment in `site-capture-by-unit.test.ts` Buffalo oracle

The committed file's criterion-1+4 test comment still reads "Every section name each (file, template) pair's members show is shown by a selected member of that pair". The assertion below it (`lightNames` → `minimalCoverSize`) now models the name-only union, not the (section, state) union the code uses. Consequence today: none — every committed Buffalo light fixture carries no `state`, so name-only and pair-unions coincide and the test is green; if a future fixture adds `state` the comment is stale and the oracle could under- or over-count. Deferred because it is doc/oracle drift inside a test file with no failing behavior today. Promotion: a fixture or producer emitting `state` into Buffalo-cut light recordings would make this a Fix (oracle no longer matches the real cover rule).

### N2 (nit) — cherry-picked commits skip per-pick test runs

`implementation/report.md` records that the changed-tests ran once on the composed head rather than after each of the three cherry-picks; worker u1 documented the same composition dependency as its M1 mismatch (its acceptance test asserts unit 2's selection outcome). Consequence today: none — all 12 by-unit and 9 reuse tests are green on the committed head, and `akrogon verify` is green. Deferred: ordering nit only.

## Evidence

- `check thin-state-by-unit-full: 0` — `implementation/check-thin-state-by-unit-full-1795428594560-2340695.log` (12 pass, incl. the three new cases on the real-browser + stub boundaries).
- `check thin-state-reuse-full: 0` — `implementation/check-thin-state-reuse-full-1795428609536-2605693.log` (9 pass, incl. the data-state-only carry flip).
- `check skills-typecheck: 0` — `implementation/check-skills-typecheck-1795428618314-2665936.log`.
- `verify leaf 86cbc37b12…: green` — `implementation/check-cheap-1795428655322-2740297.log`.
- Plan red runs kept: `check-thin-state-crit12-base-red` (1), `check-thin-state-emit-break` (1, deliberate `data-section`→`state` break reverted), `check-thin-state-crit3-carry-base` (0, carry already green at base).

## Code judgment

- `EXPR_STRUCTURE` emits `state` only for a non-empty `data-state` via conditional spread; `data-state=""` and absent both yield no key; unattributed signatures are byte-identical — matches criterion 1 and design TS4.
- `namesOf` keys `section` vs `section\nstate`; `"\n"` is unambiguous for reachable inputs (DOM normalizes literal newlines in `data-state` to a space; `data-section` keys keep raw but a newline-carrying name is not a reachable producer). Empty `state` keys as bare `section`, consistent with the emit's own rule — the stricter reading actually strengthens criterion 2's "same as before" arm. Domination/covers/ordering untouched.
- Criterion 3's no-edit call holds: `lightKey`/`priorLightKey`/`pickEvidence` all consume the whole `structure_signature`, so a state-only change flips both the preferred set and the render key — proven by the demote case (red at base, green on head) and the carry case (green at base and head).
- `MeasuredPage.sections` stays `unknown[]`; no consumer reads `state` outside the selection/serialization paths (satellite-site-capture stub, review-variants section_order read unaffected).
- No AREA.md in diff; no lessons touched; no paid launches; no grants needed. `Test-Change` trailer on the planning-era test commit is B's check.
- Docs: behavior changed only where the diff says it changed; the three wording sites (site-capture header + minimalCover comment, run-site-capture header, finished-site-review.md routes[] description) match the new contract; no other doc claims found stale.

## Verdict

`nits` — merge-ready; two documentation-level nits above.
