# Implementation report: withdrawn-dilutor-drop

## Base and head

- Base at implement start: `8db219ee4b6b06c4abc6b573b2a798843cde317f` (= origin/main at session open; no refresh needed at start).
- Refresh before implement-end verify: main had moved to `a565da8da13ad2248cb2fedc4c9f981f94279c8b` (ranked-window-cover-all, provider-path-resolve, advance-phase leaves landed meanwhile); lane rebased clean onto it, zero conflicts, 12 commits replayed.
- Final committed head: `2c768438d58479dd2631e75ca59a2cbba55e7561`.

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` (U1) — `selectSwapCandidates` collects exhaustion unconditionally and writes `lists`/`byIndex` for every covered idea even under partial exhaustion; `repeatsRejectedCandidates` gained the optional `withdrawn` param returning false for a withdrawn `replace_url`; the mutable re-share loop passes the withdrawn set; `replannedPairs` marking moved ahead of the no-change check so a drained-empty mutable re-selecting empty is never unreplanned.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (U4) — `DilutorSwap.dilutor_url` widened to `string | null`; null arm strips `replace_url` wherever it appears on a page row (row survives empty), absent `replace_url` is a no-op; `DILUTOR_SWAP_SOURCE_MISSING` still fires only for a non-null replacement when neither URL is present.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (U4) — `collectSwaps` no longer skips applied outcomes with `dilutor_url: null`, so replans honor the null record and drift normalization treats the removal as recorded.
- `.claude/skills/write-network-link-plan/dilutors.schema.json` + `SKILL.md` (U4) — per-page `dilutors` `minItems` 1→0 (a drop leaves rows empty; replan writes pass through schema validation), maxItems 10 untouched.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (U2) — `applyDilutorResolutions` drop arm: withdrawn `replace_url` + no valid non-withdrawn choice (valid null choice, missing/invalid/stale choice, empty or all-withdrawn candidate list, or stored `rejected/NO_REPLACEMENT_CHOSEN`) drops instead of swapping; the drop rides the same `applyDilutorSwaps` pass as a null `DilutorSwap` scoped to the union of idea slugs, dilutors rows carrying the URL and manifest rows linking it; manifest links removed outright, `placed_dilutor_urls` entries dropped without replacement push, no placeholder fabrication on the null lane; outcome `{status:'applied', slugs, dilutor_url: null}` (`slugs` = the idea's own slugs when it carries them, the union only for legacy slug-less ideas — worker deviation accepted by A, see below); outcome writes fire for drop-only runs; `checkPage`'s `outbound_link_unplanned` suppresses URLs whose drop the ledger already recorded at load time so a settled drop halts `VERIFY_WITHDRAWN_DILUTOR_LINK` instead of re-emitting the repair forever, while the drop run itself still emits the repair in the same pass because resolution mutates the in-memory manifest before page checks. Mixed lists keeping one live candidate never drop.
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (U3) — same drop arm in `resolveCycleSite` (valid null choice on a withdrawn URL drops, never `NO_REPLACEMENT_CHOSEN`); cycle resolution moved ahead of manifest construction so manifest links and `placed_dilutor_urls` build from the post-drop document; non-drop runs byte-identical.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (U5) — a pending `dilutor_refresh` with no non-withdrawn candidate emits no `dilutor_choice` unit and no refusal; the withdrawn set threads from the loaded ledger into `resolveSiteIdeas`.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (U6) — empty candidate selection on a withdrawn `replace_url` records the idea with `candidate_urls: []` and continues exit 0; `PREDEPLOY_NO_CANDIDATES` survives only for non-withdrawn exhaustion; uncovered selector indexes fill `[]` so mutable re-selects rewrite stored lists to `[]` in place; the `repeatsRejectedCandidates` call passes `lockedWithdrawn`; header rewritten to current behavior.
- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md` + `.claude/workspaces/seo/satellite-network/runbook.md` (U8) — candidate-less withdrawn ideas never emit the unit; the verify paragraph describes the drop lane with the pinned remedy strings; the withdrawal paragraph (line 47) now states the empty-candidate continuation with only non-withdrawn exhaustion halting (final docs commit `2c768438d5`).
- `rebalance-dilutors.ts` — untouched (U7 boundary): the overlap lane's `REBALANCE_NO_CANDIDATES`/`REBALANCE_SAME_CANDIDATES` rules stand for non-withdrawn URLs.

## Workers

- Wave 1: U1 dilutor-opener selection (commit `6a6d105ee7`, cherry-picked as `d657200297`) ‖ U4 allocator/network-plan/schema (commit `0d60027b5e`, cherry-picked as `0ad7dcb33f`). Both clean returns, no mismatches.
- Wave 2: U2 verify-network drop (commit `fd90e2072f`, cherry-picked as `5c1353d2a5` post-rebase) ‖ U3+U5+U8 finalize/prepare-briefs/docs (commit `f1a047e8ea`, cherry-picked as `016fad41de` post-rebase) ‖ U6+U7+U10 predeploy opener (commit `8faf913950`, cherry-picked as `50b99f2c60` post-rebase).
- All five worker worktrees removed; no leftovers.

## Test corrections (A, each with Test-Change trailer)

- `9040c3f6f2` — criterion-9 finalize fixture: the wave-2 test patched the ledger through an unimported `networkLedgerPath` against the real control root and seeded `iso_timestamp`; corrected to patch the fixture ledger directly with the `{url, withdrawn_at, cycle_id}` shape (worker U3+U5+U8's mismatch, cited `ReferenceError`).
- `f552d4d668`+fixup (landed as `d5405ced2b` pre-rebase) — the cadence-drain test transitively required the removed halt: its run 1 expected `PREDEPLOY_NO_CANDIDATES` for an empty group on a withdrawn URL, which the brief forbids. Restructured faithfully: the drain and the same-site repair group now share one withdrawal run (the exact ledger-mutation interaction 6c47f20aba fixed), all interaction assertions preserved.
- `d90f794324` — `carrierRows`/`ledgerOutcome` hoisted verbatim from the `dilutor page groups` describe to file scope; the drop proofs use them outside it (`ReferenceError` in worker U2's runs).
- `638746d0ed` — deleted the suppressed-swaps test's obsolete assembly-of-the-withdrawn-link leg: after the drop strips the URL, that body is correctly assembly-refused (`ASSEMBLY_FINDING links outbound_link_unplanned`); replaced with the post-drop carrier-row assertion.
- `346c1e5055` (rebased `04f5b039cf`) — artifact-contracts `loadDilutors` INVALID break vector: the empty row it broke schema with is now legal (minItems 0), so the break moved to the surviving per-page bound maxItems 10.

## Deviation accepted

- U2 worker's outcome-`slugs` shape: the brief said the outcome slugs equal the full strip union; the worker implemented the idea's own `slugs` when present (union only for legacy slug-less ideas), because the strip union would re-open every carrier row as this idea's pages. The strip scope is the full union either way (the leaf's core guarantee), the shape matches update-cycle's applied-swap convention (`outcome.slugs` = where the swap applied), and all wave-2 proofs were written against it. Accepted as the smaller correct reading.

## Commands run and results (rebased head `346c1e5055`, all through `akrogon run-check`)

- `check rebased-satellite-content: 0` — `bun test --isolate` write-satellite-content + shared libs, 1006/1006 green. Covers brief criteria 1, 2, 3, 4, 5, 6, 7, 9, 10 proofs (predeploy opener empty-candidate recording, verify drop end-to-end, tainted-list exclusion, rejection conversion, finalize drop, replan eligibility interplay via fixture, doc pins).
- `check rebased-network-plan: 0` — arch-plan-satellite-network, 310/310 green. Covers criterion 5's replan proof (null-swap removal, no refill, no drift).
- `check pick-u4-typecheck: 0` — `bun run hooks:typecheck`.
- `akrogon verify` on head `2c768438d5`: **green** (`verify leaf 2c768438d58479dd2631e75ca59a2cbba55e7561: green`; runs setup + cheap on a fresh checkout).
- Pre-rebase greens superseded by the rerun rule: `pick-u2-plan`, `pick-u2-select`, `pick-u1-predeploy` (pre-U6), `pick-u4-finalize` 21/21, `pick-u4-prep` 65/65, `pick-u3-verify` 207/207, `post-u5-predeploy` 50/50, `final-satellite-content` 998/998, `final-network-plan2` 310/310.
- Red-first evidence: `w2-verify-c3-red`, `w2-verify-c34-red`, `w2-verify-red` (e2e), `w2-finalize-red`, `w2-predeploy-red` (8 red), wave-1 reds recorded in `cf643c890c`'s authoring session; `cadence-fixed-red` for the cadence correction.

Logs under `implementation/check-*.log`.

## Done-criteria mapping

1. Criterion 1 (predeploy opens empty-candidate ideas, exit 0) — 'criterion 2: an empty candidate set writes the withdrawal plus empty-candidate ideas and exits 0' + 'criterion 4 (fair share): capacity exhaustion writes empty-candidate ideas beside covered ones' green in the predeploy suite.
2. Criteria 2+3+10 (verify drops end to end, repair in the same run, clean pass with one fewer dilutor, terminal applied-null record) — 'withdrawn drop end to end' green.
3. Criterion 4 (empty/all-withdrawn lists drop; tainted mixed lists never cover) — 'criterion 4: empty and all-withdrawn candidate lists drop; a tainted mixed list stays uncovered' green.
4. Open-cycle rejection conversion — 'criterion 3: a refresh idea rejected NO_REPLACEMENT_CHOSEN on a withdrawn URL converts to the applied drop' green.
5. Criterion 5 (replan honors the null record, slot stays empty) — 'withdrawn-drop replan' green in network-plan.
6. Criterion 6 (update-path preservation; eligibility already filters withdrawn) — proven by the same replan test's eligible-pool construction plus unchanged update-path tests green.
7. Criterion 7 (prepare-briefs emits no choice unit, no refusal) — prepare-briefs suite 65/65 green including the skip harness behavior (worker-verified) and full-suite byte-identity.
8. Criterion 8 (drained live pendings keep empty lists, exit 0, byte-quiet retries) — 'a swap-made grouped live pending drained by a later swap keeps its empty list and exits 0' + 'an exhausted live group drains beside a healthy pending and is byte-quiet on retry' green.
9. Criterion 9 (finalize drops before manifest construction) — 'criterion 9: finalize applies the drop on a never-deployed site' green in the finalize suite.
10. Withdrawal dedup + rerun idempotence — 'withdrawal: recorded once, deduplicated, and a rerun is never refused as unbound' green.
11. Boundary preservation — every pre-existing test in all three suites green unchanged (1006 + 310), including non-withdrawn `PREDEPLOY_NO_CANDIDATES` halts, `REBALANCE_NO_CANDIDATES` overlap-lane behavior, AC6.3/6.4/6.5 byte-identity, `DILUTOR_SWAP_SOURCE_MISSING` cases.

## Known limitations / unverified criteria

- None unverified.
- U3+U5+U8's noted edge: two ideas in one site sharing a `replace_url` where exactly one drops could halt `DILUTOR_SWAP_SOURCE_MISSING` depending on order — a ledger state the opener never produces (one idea per URL per site per cycle); left as-is per YAGNI.

## check.fix round 1 (2026-12-03)

- Rejected head: `2c768438d58479dd2631e75ca59a2cbba55e7561`; base `a565da8da1`.
- Plan corrections first: notes N9 (per-idea drop scope), N10 (no recorded-drop suppression), N11 (shared finalize/verify predicate), N12 (criterion-4 consequence) in `plan.md`; each carries its executable check.
- Test lock `bbc2d66c11`: reproductions committed red-first — criterion-9 null-choice/stored-reject modes red in `check fix-c9-red: 1 implementation/check-fix-c9-red-*.log`; finalize-first e2e red in `check fix-e2e-red: 1 implementation/check-fix-e2e-red-*.log`; criterion-4 scope correction red in `check fix-c4-red: 1 implementation/check-fix-c4-red-*.log`; mixed-fate end-to-end red on the union strip.
- Repair `0289da0d2b`: handed items A/F1, A/F2 = B/F2 and B/F1. B/F3 = A/F3 was already repaired by B in `4c638eb152` and the repair keeps that proof green.
- Scope: one worker wave would have held exactly one unit — all three repairs share the resolution logic in verify-network.ts/finalize-network.ts and the same test files — so A repaired inline in one pass.
- Proof on the committed head: satellite suite 1011 pass 0 fail (`check fix-satellite-full: 0 implementation/check-fix-satellite-full-1796306310593-316007.log`), arch-plan suite 310 pass 0 fail (`check fix-network-plan-full: 0 implementation/check-fix-network-plan-full-1796307123886-472864.log`), typecheck clean (`check fix-typecheck: 0 implementation/check-fix-typecheck-1796306383515-327124.log`), plan-note executable checks green (`check fix-scope: 0`, `check fix-finalize-verify: 0`, `check fix-finalize-trigger: 0` in implementation/check-fix-*.log), `akrogon verify` green on `0289da0d2bf8248ddcde9692dab8d54cb60d9a36` (`verify cheap: 0 implementation/check-cheap-1796307174540-818643.log`).
- No merge_checks run: only the land run's `akrogon verify --attempt` runs them.
- No doc edits: the runbook and dilutor-choice unit already promised this behavior; the repair restores it.
