# Review A: dilutor-page-groups

Base `fe9b363b3709a61f738a3fd6aa77186c11edd4a8`, reviewed head `707c1ffdc14a2e93edf19abcd27f5e0d1235acdd` (7 commits). Diff inspected: all 8 script/doc/source files plus the planned tests; `akrogon verify` green on this head, criterion sweep 338/0 red in `implementation/check-criterion-sweep-1793802569481-3486501.log`.

## Fixes

**F1 — `resolveDilutorEntry` marks a `judged_sources: []` choice applied.** In `update-units.ts` (~L107), the rewrite dropped the old `choice.judged_sources.length > 0` guard. For a legacy `dilutor_refresh` idea (no `slugs`), a hand-written or truncated choice file with an empty `judged_sources` array passes `isValidChoiceFile` (as before) but now resolves `applied === true`, so `applyDilutorResolutions`/finalize records `outcome: { status: 'applied', slugs: [], dilutor_url }` — schema-valid (applied `slugs` has no `minItems`) — while no page ever swaps. Realistic source: a truncated or mis-edited `update-choices/<cycle>/<idea>.json` (files are operator/tool-written artifacts). Consequence today: a permanently wrong ledger outcome — the URL is never replaced, the entry stops re-flagging `dilutor_choice_stale` (choice stays valid), and the over-cap site eventually halts `VERIFY_DILUTOR_SITE_OVERLAP` against a ledger that claims the swap applied. Old behavior stayed `pending` and re-emitted the unit. Hits: criterion 4/5 (choice validity drives correct outcomes; nothing may record applied for work never done).

**F2 — a grouped idea with a removed member emits an unresolvable choice unit.** In `prepare-briefs.ts` the grouped branch emits `update.sources` = surviving `idea.slugs` members (keepSet/pageExists filtered), but `isValidChoiceFile` requires `judged_sources` to equal the full `slugs`. When a re-plan prune removes a group member and another member still links `replace_url`, the unit re-emits forever with sources the unit can never satisfy: any choice the worker writes is invalid (missing member), and any stale stored choice is deleted each run. The idea can never apply or reject — the cycle never closes for it. Realistic source: the existing `content-prune` test proves the realistic path (re-plan drops a page mid-cycle; its F1 case enshrines "re-plan choice sources and existing-choice validation use surviving pages" so a legacy unit is always re-judgeable). Consequence today: an unclosable pending idea plus an infinite emit/delete loop where legacy ideas recovered. Hits: criterion 4/5 (the unit must resolve its group; `SOURCE_MISSING` exists exactly for the un-judgeable case — a pruned member should take the same refusal path or an equivalent resolution, not a silent dead end).

## Nits

- **N1 — early-return receipt drift.** Both openers' `ideas.length === 0` fast path prints `not_covered` without the closed-entry sites `recordSwapIdeas` append-mode adds, and reports `cycle_id` of the closed last cycle when no cycle would be created. Operator-facing receipt fields only; no criterion or ledger consequence observed. Promotion evidence: a consumer of `not_covered`/`cycle_id` on no-op runs.
- **N2 — `dilutor-choice.md` keeps the legacy clause** "update.sources … pages whose body links the idea's replace_url", stale for grouped ideas whose sources include already-swapped members. Doc wording only; the required pins (`slugs`, `judged_sources`, group) are present and the behavior is pinned by tests. Promotion: an operator misreads the doc to expect link-filtered sources.
- **N3 — shadowed `ideas` in `ideasFor`** (`rebalance-dilutors.ts`, `predeploy-dilutor-swap.ts`) re-binds the module-scope `ideas` list inside the callback; correct today, a rename hazard on any later read of the outer list. Cosmetic.

## Verification evidence

- `check criterion-sweep: 0` (338 pass) on head `707c1ffdc1` — `implementation/check-criterion-sweep-1793802569481-3486501.log`.
- `akrogon verify`: `verify leaf 707c1ffdc14a2e93edf19abcd27f5e0d1235acdd: green`.
- AREA.md: none in the diff. Docs reviewed (`dilutor-choice.md`, `repair-links.md`, runbook): wording matches code except N2.
- Covered-operation audit: 5 worker launches (sa-1..sa-5), no paid or live operations; count consistent with `implementation/report.md` and check logs.

## Verdict

`fix` — F1 and F2 are real-behavior defects on paths the leaf itself newly creates; both repairs are inside owned surfaces (`update-units.ts`, `prepare-briefs.ts` + a regression case each).
