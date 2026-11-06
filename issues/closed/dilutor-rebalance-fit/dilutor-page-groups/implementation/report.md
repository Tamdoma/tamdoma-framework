# Report: dilutor-page-groups

Implementation of `plan.md` D1–D10 through five delegated units in three waves. All done-criteria green; `akrogon verify` green on the committed head.

## Base and head

- Opening refresh: base `8ab7ee8040` (pre-rebase `AKROGON_BASE`), head after refresh rebase of the test commit.
- Final refresh: base `fe9b363b3709a61f738a3fd6aa77186c11edd4a8` (`AKROGON_BASE`), head `b7c95ea08169b28ac635010d57d0235e04cee902`.
- `git diff fe9b363b..b7c95ea081` is the leaf's full diff (includes B's check.repair commits).

## check.fix pass 2026-11-04 (deliberate-break captures, `Handed to A` review-B F3)

B repaired review-A F1/F2 and review-B F1/F2 (reproduction + fix commits `a2e792fc`, `6ccbd1f9`, `41a64f66`, `c6aa275c`, `700884f4`, `8d47332f`, `b7c95ea0`). The remaining handoff item — the plan's kept-condition temp-edit captures — was recorded on head `b7c95ea081`, each edit applied, run red through `akrogon run-check`, and discarded (worktree clean, `git diff` empty afterwards):

| Condition | Temp edit (discarded) | Red capture |
|---|---|---|
| linked exclusion before grouping (C2) | drop `!page.linked.has(url)` from `groupCitingPages` filter | `check demo-linked: 1` `implementation/check-demo-linked-1793803522496-3854990.log` — split arm keeps one group |
| cap rejection before grouping (C2) | drop `maySiteTakeUrl` from same filter | `check demo-cap: 1` `implementation/check-demo-cap-1793803524969-3855514.log` — capped pages do not split |
| carrier reuse at cap (C2) | drop `carriers.has(siteId)` bypass in `maySiteTakeUrl` | `check demo-carrier: 1` `implementation/check-demo-carrier-1793803529635-3856986.log` — carried arm splits; carrier tests in two suites red |
| halt names group slugs (C3) | drop `pages=` from `REBALANCE_NO_CANDIDATES` detail | `check demo-halt-slugs: 1` `implementation/check-demo-halt-slugs-1793803533808-3858061.log` — `page-a` naming assertion fails |
| pending-group coverage (C5) | empty `covered` set at both call sites in `rebalance-dilutors.ts` | `check demo-pending-group: 1` `implementation/check-demo-pending-group-1793803537866-3859043.log` — rerun opens a duplicate group idea |
| legacy pending covers all (C5) | `coveredCitingSlugs` skips `slugs`-less ideas | `check demo-legacy-coverage: 1` `implementation/check-demo-legacy-coverage-1793803546998-3861776.log` — legacy arm re-opens |
| `SAME_CANDIDATES` group keying (C5) | drop the `slugs` equality lines from `repeatsRejectedCandidates` | `check demo-rejected-group: 1` `implementation/check-demo-rejected-group-1793803551823-3863883.log` — different-group arm halts wrongly |
| choice validated before `SOURCE_MISSING` (C4) | move `storedChoice() === true` after the grouped probes | `check demo-choice-order: 1` `implementation/check-demo-choice-order-1793803556833-3865462.log` — valid choice rejected `SOURCE_MISSING` |
| verify stale-choice source scoping (C4) | revert both `repairBrief` reads to `swapSources` | `check demo-verify-scope: 1` `implementation/check-demo-verify-scope-1793803562174-3867847.log` — carrier-drain + source scoping fail (page-membership assertion unreached; see below) |
| verify page-repair membership (C4) | revert only the L2320 membership read to `swapSources` | `check demo-verify-membership: 1` `implementation/check-demo-verify-membership-1793803943803-4167695.log` — sibling `idea-g1` leaks into page-02's `update.ideas`; restored green `check verify-membership-restored: 0` `implementation/check-verify-membership-restored-1793803953734-4176637.log` |
| never-linked member counts toward applied (C4) | revert `applied` to every-`swapped` | `check demo-never-linked: 1` `implementation/check-demo-never-linked-1793803572632-3873363.log` — never-linked test fails |

Restored green after discarding all edits:

- `check criterion-sweep-final: 0` `implementation/check-criterion-sweep-final-1793803585998-3877146.log` — 343 pass, 0 fail on `b7c95ea081` (includes B's three reproduction tests).
- `akrogon verify` on `b7c95ea081`: `verify leaf b7c95ea08169b28ac635010d57d0235e04cee902: green`.

## check.fix pass 2026-11-04, merge red replay (attempt c3ff3f10)

Merge replayed `bun run framework:verify` on rebased head `24a756182902c24a23159dfe202886e1d996dd6f`; red twice on `hooks:selftest` `run-with-root-state-guard.test.ts:518` "process-group SIGINT prints the stage line and re-raises the signal" (expected SIGINT, received null). The base receipt on merge-base `ae04800d` ran the same command green with that test passing, and the known-red comparison judged `fail`.

A's narrow reproduction on the rejected head, B's suggested command under `run-with-checkout-guard` and the project-pinned Bun:

- `check sigint-repro: 0` `implementation/check-sigint-repro-1793805348609-857321.log` — 39 pass, 0 fail; the named SIGINT case passes (57.42ms).
- `check sigint-repro-2: 0` `implementation/check-sigint-repro-2-1793805363824-882664.log` — 39 pass, 0 fail.

The leaf diff touches no hooks code, no signal handling, no `test:meta-content-coverage` inputs, and no runner configuration; the failing file's 39 tests pass twice in isolation on the tested head. Per the merge ending's narrow-rerun rule the green narrow proof requires no product repair and no test-expectation change; the flake pattern is a load-dependent signal-delivery race in the guard test, not attributable to this leaf. No base-red issue filed — the merge-base completed green with the same test passing.

## Pre-repair head evidence (kept)

## Waves and worker returns

| Wave | Unit | Worker | Commit (final sha after rebase) | Return summary |
|------|------|--------|----------------|----------------|
| 1 | U1 contract+grouping | sa-1 | `e16a5e09`→`d639b79d`-era; rebase sha `~e16a5e09` | `dilutor-opener.ts` (CitingPage/CitingGroup/groupCitingPages, `slugs`, keyed lists), `update-cycle.ts`, `ledger.schema.json`. opener-select 9/9, ledger-schema 18/18, hooks:typecheck clean. |
| — | A fixture correction | A | `efff343e`→rebased | Shared-arm test seeded NEW_X on 4 saved carriers making it over-cap; dropped it from site-3 per U2 mismatch. `Test-Change:` trailer citing the worker's mismatch evidence. |
| 2 | U2 openers | sa-2 | `2f577827`→rebased | `coveredCitingSlugs` in opener; both openers group, emit `slugs` ideas, keyed `idea_id`, group-keyed SAME_CANDIDATES, `pages=` halt detail; early no-write return for full coverage. One mismatch returned (the fixture defect above). |
| 2 | U3 choice/apply | sa-3 | `7ae8424e`→rebased | `isValidChoiceFile` group membership; `resolveDilutorEntry` unchanged-without-replace_url counts toward applied; `slugs` threaded in prepare-briefs literal. update-units 13/13. |
| 3 | U4 briefs/verify/assembly | sa-4 | `c2e29fd1`→rebased | prepare-briefs grouped branch (choice-first, member sources, no-links SOURCE_MISSING); verify `repairBrief` group scoping; `swapContexts` outcome.slugs filter. prepare 46, verify 126, assemble 90 — all pass. |
| 3 | U5 docs | sa-5 | `7f7add94`→rebased | `dilutor-choice.md`, `repair-links.md`, runbook entries. docs test 4/4, topic-fact-docs 5/5. |

Delegated launches (grant unit: worker launches by unit): 5 workers (sa-1..sa-5), one per unit, each completing inside its bound; no paid/live external calls.

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `CitingPage`/`CitingGroup`/`groupCitingPages` first-fit grouping (D1); `coveredCitingSlugs` shared coverage predicate; `SwapCandidateIdea.slugs`; selector `lists` keys carry first slug (D2).
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` — uncovered-slug filter replaces URL-level pending skip; `CitingPage[]` → `groupCitingPages` → per-group ideas with `slugs` and URL+first-slug `idea_id`; group-keyed `REBALANCE_SAME_CANDIDATES` (legacy rejected = all citing slugs); `pages=` in halt detail; early return under full coverage keeps the ledger byte-identical (D3, D4).
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — same shape over sitemap/body citing discovery; `PREDEPLOY_NO_CANDIDATES` names `pages=` (D3, D4).
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `isValidChoiceFile` order-free `judged_sources` == `slugs` when present; `resolveDilutorEntry` `applied` counts `unchanged`-without-`replace_url` members (D5; resolves the open item: never-linked members read `unchanged` and do not block applied).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — grouped ideas: choice validated before `SOURCE_MISSING`, member-slug sources including swapped members (D6).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `repairBrief` choice sources and page membership use `idea.slugs` for grouped ideas (D7).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `swapContexts` skips applied ideas whose `outcome.slugs` omit the page (D8).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `slugs?: string[]` on `dilutor_refresh` (D2).
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — optional `slugs` (unique, minLength 1, minItems 1) on `dilutor_refresh` (D2, criterion 6).
- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md`, `subroutines/targeted/repair-links.md`, `.claude/workspaces/seo/satellite-network/runbook.md` — group rule wording; runbook limits the fit-refresh remedy to `eligible_on_citing_pages=0` (D10).
- Tests (committed at planning + one correction): the eight touched test files plus new `dilutor-page-groups-docs.test.ts` — see `plan.md` Red record.

## Commands run and results

- `check criterion-sweep: 0` `implementation/check-criterion-sweep-1793802569481-3486501.log` — `bun test` over all nine touched test files: 338 pass, 0 fail on the final head.
- `akrogon verify` on head `707c1ffdc1`: `verify leaf 707c1ffdc14a2e93edf19abcd27f5e0d1235acdd: green` (full `checks` set incl. `framework:verify:cheap` on a fresh checkout).
- Worker-targeted runs cited in their returns: `check-dilutor-opener-select-…-3313412`, `check-ledger-schema-…-3314500`, `check-rebalance-…-3423742` (pre-fixture red), `check-predeploy-…-3423093`, `check-update-units-test-…-3386291`, `check-u4-prepare-briefs-…-3482534`, `check-u4-verify-network-…-3483252`, `check-u4-assemble-page-…-3484047`, `check-dilutor-page-groups-docs-…-3473018`, `check-topic-fact-docs-…-3474010` — all under `implementation/`.

## Done-criterion → proof

Note: proofs below ran pre-repair on `707c1ffd`; the identical planned tests rerun green on the repaired head via `check b-repair-criteria: 0` (review-B.md) and `check criterion-sweep-final: 0`.

1. Grouped ideas per disjoint sets in both openers: `dilutor page groups > criterion 1` (rebalance) and `disjoint eligible sets on one citing site open one idea per group` (predeploy) — pass.
2. First-fit ordering, linked exclusion, shared candidate single group, carrier reuse: `{A},{B},{A}`, linked-arm, shared-arm cases + `groupCitingPages` describe — pass.
3. `REBALANCE_NO_CANDIDATES` names site/URL/`pages=` slugs/four counts, ledger byte-identical — pass.
4. Group-scoped choice/brief/repair/assembly; carrier drains after every group applies; null rejects only its group — the three `verify-network` `dilutor page groups` cases, `swapContexts` scoping, both prepare-briefs cases, both update-units cases — pass.
5. Group-keyed rerun semantics, legacy coverage, `SAME_CANDIDATES`, stable `idea_id` — the criterion-5 rebalance cases — pass.
6. Schema accepts optional `slugs`; docs name the group rule — `ledger-schema` cases + `dilutor-page-groups-docs` — pass.

## Known limitations and unverified criteria

- Same-run cross-site capacity competition remains invisible at grouping time (design 2a's stated limit); `after_reserved` covers it.
- `pages=` is appended after the four counts in halt details to preserve the contiguous `replace <url> eligible_on_citing_pages=N …` substring an existing predeploy test pins.
- No unverified criteria; `finalize-network.ts`, `applyDilutorResolutions`, overlap rows and `updateFindings` are proven-unchanged consumers via the finalize-then-verify path in the new verify tests.
- Known-red handling: not needed — no red check lacked a cause in the leaf's diff.
