# Review A: satellite-upgrade-seed-release

Base `bce7309df`, reviewed head `7935f1a48` (3 commits). Diff: `variant-assignment.ts` (+21/-12 net) and `variant-assignment.test.ts` (+401).

## Evidence

- `akrogon verify` green receipt on the reviewed head: `check-cheap-1792741331193-1671178.log` (`verify leaf 7935f1a48: green`).
- Criterion proofs green on head: `check-c1-1792741292755-1668879.log`, `check-c2-1792741292911-1669050.log`, `check-c3-1792741293065-1669199.log`; red-on-base logs cited in `plan.md` and `report.md` (`check-c1-1792741042682-1460557.log` etc.).
- `Test-Change:` trailers present on all three commits touching the test file; each names the added/corrected cases and states no existing expectation changed.
- Report's in-run plan correction (D1 predicate shape) is recorded and `plan.md` carries the corrected form; the landed code matches it.

## Judgment against plan, criteria, design

- **Predicate correctness.** `protectedHolder = built ? !(isTarget && upgradeListed && file.source==='seed') : (review|fixture)`. Unbuilt seeds stay unprotected (old behavior, proven by `net-pp-f` and the chrome-exhaustion test, both green); review/fixture protected at any build state; built non-listed and listed non-targets protected — exactly the Q2 2a matrix. `file === null` never reaches the predicate in a holder position (pair/profile null), so no phantom protection.
- **Shared predicate.** Both pair dims and the profile dim use the hoisted function — the Q2 2a "one shared protection predicate" is met; the two `protectedFlag` copies are gone.
- **Halt text.** Both surviving two-protected-holders halts name both sites, the dimension, the value, the version and `renderer_upgrade` (criterion 2's route naming). Unconditional append is the plan's D3 choice; consistent with the binding.
- **Keeper rule and ordering.** Unchanged: protected wins, else lowest site id; dedupe still groups by `plannedVersion` after steps 1-2 (lesson order preserved).
- **Excluded surfaces untouched.** Step 1, `render-sites.ts`, `apply-review-repair.ts` unmodified; exclusions held.
- **Tests.** Three new cases cover every criterion clause: keepers byte-identical, losers redrawn, distinctness on all three dimensions, non-colliding dims kept, both upgrade modes, protected wins for review/unlisted/listed-non-target, route-named halt under active upgrade, pair and eligible-profile exhaustion before writes, rerun writes nothing. No test mocks the unit under test; all run the real `ensureNetworkAssignments` on temp-root fixtures reading the real frozen tables and pools. Red-on-base evidence exists for all three.
- **Docs.** `SKILL.md` never documented the protection rule; the step-3 doc comment carries it and was updated. No `AREA.md` in the diff; no documented behavior beyond the comment needed updating.

## Findings

None.

## Verdict

`ready`
