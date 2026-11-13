# Review A: keyword-duplicates

Base `a6f4f7379a`. Reviewed head `9f9fcb0f10`. Verdict: **nits**.

## Evidence

- Diff: 5 files. New test, new check script, a two-line `map-unit-types.ts` change, the SKILL.md section plus contract sentence, and one apply-change.md bullet. It matches plan D1-D7 and the U1/U2 change lists. No process kit, meta planning or write-content prose was touched, as the design excludes.
- Criterion proofs come from report.md on `9f9fcb0f10`: P1 8/8 green, C3 grep, C5 `package.json` unchanged. `akrogon verify` was green on the same head. I did not rerun them because nothing changed after them.
- Live surface (realistic source, the #603 Flexadur IA): `bun .claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts /home/ivan/Work/mutual/flexadur/.spec/workspaces/website/deliverables/architecture/ia/flexadur.md` exits 1 and names exactly the three reported pairs:
  - `"garage floor tiles" | /shop/garages/ | /products/garage-floor-tiles/`
  - `"podloga protiv umora" | /shop/industry-workplace/ | /products/anti-fatigue-mat/`
  - `"gumeni pod za štalu" | /shop/stables-animals/ | /products/cow-mat/`

  Log: `check a-review-flexadur: 1 .../implementation/check-a-review-flexadur-1794529581787-2099140.log`.
- C4: `mapRows` builds `MappedPage` field by field, so `keyword` cannot reach the emitted YAML. The seven-key test was shown red at planning by a break that emitted it.
- C3: SKILL.md names all four routes, gives the command, and says to fix and rerun until exit 0 before DONE. The contract sentence stops a routed run from skipping the check. apply-change.md carries the same instruction. The `kit/contracts.md` "Keyword Ownership" anchor it cites exists (line 133).
- Docs: no doc references `parseIaRows` or `IaRow`. `write-content/subroutines/prep/extract-unit-specs.md` Step 4 describes map-unit-types output, which is unchanged. No `AREA.md` is in the diff. No other documented behavior changed.
- Tests: there are no `Test-Change` trailers in `a6f4f7379a..HEAD`, and none are needed. The only test file is new and was committed at planning. No planned test was skipped, filtered or edited after planning.

## Fixes

None.

## Nits

- N1. SKILL.md places the new check after "Final Step: Write Execution Log". If a keyword fix follows the check, the execution log describes the IA as it was before the fix. Deferred because no consumer reads keywords from the log, and the IA file itself is checked and fixed. It becomes a Fix with evidence that a downstream step reads keyword decisions from the execution log.
- N2. `skills:typecheck` has a fixed file list that excludes the new script and `map-unit-types.ts` (U1 report). The types were checked with a direct `tsc --strict` run. Deferred because the gap is a pre-existing config property outside the leaf's scope. It becomes a Fix if a type error in either file reaches a run.
- N3. `parseIaRows` skips leading-pipe markdown tables, so an IA whose only listing is such a table is not checked (plan N2/N3, accepted by the design). Deferred because it is a locked design choice and every architecture template uses the `## Page Hierarchy` tree. It becomes a Fix with a real IA from the skill that lists keywords only in a leading-pipe table.
