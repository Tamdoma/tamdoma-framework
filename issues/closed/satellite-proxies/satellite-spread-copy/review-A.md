# Review A: satellite-spread-copy

- Base: `origin/main` `84fd038548` · Reviewed head: `5c257523db` (commits `83da70b5a4` test fail-first + `5c257523db` product)
- Evidence read: `plan.md`, `design.md` (`/Users/ivan` paths re-derived), `implementation/report.md`, full `origin/main...HEAD` diff, live `verify-network.ts`, `batch-lane.ts`, `gate-repairs.ts`, `repairs-envelope.ts`
- Proof runs: none re-run — A ran all six criterion proofs and `akrogon verify` green on this head during implement (logs `implementation/check-*-17949551*.log`); no code changed since, no specific concern to re-prove.

## Fix

**F1 — judge accepts leak into `operator_dispositions` on a colliding reference.**

`verify-network.ts` `copyDispositions` (~line 2773) emits `producer:'operator'` for every consumed accept when `decisions.some((d) => d.reference === c.reference)` — it never checks `c.decided_by`. Judge entries carry `emitted: true`, so the only door is the re-present clause.

Trace (all this leaf's new behavior, normal product usage): bound cycle halts `COPY_BOUND` and records awaiting `f0`; a run's verdict carries a residual at index 0, so `judgeConsumed` persists `consumed:{reference:'f0', decided_by:'judge', emitted:true}` post-rebase; a later run passes a decisions file `{reference:'f0', choice:'accept', reason:'…'}` for the bound entry — `byRef` resolves it against `awaiting` correctly and the operator accept lands, but `copyDispositions` also matches the older judge `f0` and emits a second `f0` disposition carrying `producer:'operator'` and the judge's reason. `gate-repairs` passes it through, `batch-lane.ts:481` prints `OPERATOR_DISPOSITION:f0:<judge reason>`, and the envelope records a decision the operator never made.

- Source: real network flow — a bound copy cycle whose operator answer lands in a run whose verdict also disposes a residual at the same snapshot index.
- Consequence today: a fabricated operator-disposition entry in `repairs.json`/`OPERATOR_DISPOSITION` output; the audit record misattributes the judge's acceptance.
- Hits: criterion 2's record contract — `verify.md` ("emits no repair and no operator disposition") and plan D4 ("operator_dispositions stays operator-only").
- Repair: `.filter((c) => c.decided_by !== 'judge')` (or equivalent) on the `copyDispositions` map source.

## Nits

- **N1** `check-homepage-directions.ts` comment claims counts "stand even when an enum violation also fails the file" — `main` prints `coverage` only on `result.valid`, so invalid files never see them. Comment-only misstatement, no behavior consequence today; a future reader may assume exit-1 stdout carries counts.
- **N2** Plan-interface drift: plan.md Interfaces records `axis_counts` (`Record<value,n>`) on the valid arm; the implementation returns preformatted `coverage: string[]`. Observable behavior identical; plan text now disagrees with the type it names.
- **N3** `decided_by` typed `string` (interface + cycle schema) rather than an enum; a hand-edited state file could relabel an operator accept `decided_by:'judge'`. Internal file, lenient-schema precedent; the loose typing is the smaller diff.
- **N4** A `disposition` on a *routable* finding is silently ignored. `verify.md` says "a residual … must carry" one, nothing about forbidden elsewhere; a stray `choice:'stop'` on a routed finding passes shape validation and does nothing. Ambiguity, not defect; a stricter `COPY_VERDICT_INVALID` for non-residual dispositions would surface writer mistakes earlier.
- **N5** Plan D9's evidence asks for a copied `copy-judgment-state.json` example or the tmp path named — the report names the run path, which is transient (tmp repo per run), so the reviewing seat cannot read the recorded choice at that path. The consumed-entry shape is asserted in tests; a committed sample would satisfy the plan more literally.
- **N6** `fixture-ctx.ts labelOf` now produces labels past the retired cap; any future fixture that routes `labelOf` output through a pre-1.18.0 frozen bundle hits `CHROME_COPY_INVALID` with no obvious cause. Today's old-bundle tests stage `chrome-pre-cap.json` instead; the trap is reachable only by a staging someone would have to write.

## Judgment calls

- Tests assert error codes, counts and the judge's *fixture-written* disposition strings (the test is the judge), never model output — no model-choice proxy violations.
- `Test-Change:` trailers present on both commits covering every test-layer file; the three `audit-evidence/*.json` recaptures carry trailers on the product commit.
- No AREA.md touched; doc pages describing the changed behavior (`verify.md`, `chrome-copy-instruction.md`, `repair-chrome.md`, `display-copy.md`, `repair-display.md`, `quickref.md`, `SKILL.md` ×2, `site-design.md`) all updated and match the shipped behavior.
- Catch gap stands as designed: peer-only wrongly-accepted collisions have no mechanical backstop beyond the judge's recorded disposition (named in plan §Catch gap).

## Verdict

`fix` — F1 is a concrete reachable record-corruption defect this leaf introduces.
