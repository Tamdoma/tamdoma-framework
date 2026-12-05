# Design: withdrawn-dilutor-drop

## Binding decisions, verbatim

Copied from the chart `issues/chart/walk-exits/`. A's picks and corrections are A's under the operator's Full autopilot words (2026-12-03), never operator words.

### Signposts (forks/signposts.md, Taken, with the picked options verbatim)

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words. 1a 2a 3a 4a 5a 6a 7a.

- 4a (recommended) Judge from current durable state, so the stuck state cannot form: a later dispatch that covers the same units supersedes the old deferral, a stopped worker is not judged from its frozen stop snapshot, an unreadable path fails as a path error. Hand-editing state files is never the exit, and no new override command is added. Steers: #1003, #1005, #1010.
- 3a (recommended) Keep one implementation where the job and the input shape are the same, and make both callers use it. Keep them apart only where the input shape truly differs (satellite copy-evidence.json vs website markdown). Steers: #1002, #1005, #1007 and every leaf that touches a shared library.
- 2a (recommended) Truth and the client printed inside its ranked list are hard rules. Variety yields: a smaller identity pool, or a repeated window, is accepted. A withdrawn dilutor with no replacement drops out through the existing repair lane and the page ships with one link fewer. Steers: #1003, #1006, #1008.
- 1a (recommended) Fix the earliest producer so it stops emitting what the page may not say. Add a downstream check only as a deterministic floor over evidence verify already records (#1007). Never add a new model veto layer or a growing list of prompt clauses. Steers: #1004, #1006, #1007, #1008, #1009.

### Exits fork (forks/exits.md, Taken)


A's picks under Full autopilot, 2026-12-03. Not operator words. The round was written in the door terminal and answered by A.

Q2 · combined 2b. When the URL is in the ledger's `withdrawn_dilutors` and a refresh idea resolves with a null choice, or its candidate list holds no non-withdrawn URL, the apply pass (`applyDilutorResolutions`, `verify-network.ts:1205-1273`, and finalize's `resolveCycleSite`, `finalize-network.ts:287-310`) removes the URL from each affected page's `dilutors.json` entry, keeping the page row even when empty. It drops the manifest link and `placed_dilutor_urls` entry and records the idea `{status: 'applied', slugs, dilutor_url: null}`. The existing `outbound_link_unplanned` page check then opens the links repair in the same verify run, and after the repair verify passes with one dilutor fewer. `predeploy-dilutor-swap.ts` with zero fitting candidates records the withdrawal and opens the refresh idea with an empty candidate list instead of halting `PREDEPLOY_NO_CANDIDATES`. So every withdrawn link has an exit: a swap, or a drop. A null choice for a URL that is not withdrawn keeps `rejected / NO_REPLACEMENT_CHOSEN` and its live link. `WITHDRAWN_DILUTOR_LINK` stays only for a withdrawn link whose site has no idea yet, and its remedy (run predeploy) now always ends in an idea. Read-only ledger peers keep today's behavior. Reason: signposts 2a and 4a. One existing writer, one existing repair, one existing outcome shape, and it runs before `checkPage`. Rejected: 2a (late by one run, strips swappable links, leaves no removal record), dropping at withdrawal (a fitting swap loses its row), and dropping on every null choice (deletes healthy links). Standing dissent: B would warn instead of halting for read-only peers, recorded only (no report covers peers).

Correction 2026-12-03 (A, after the final-shape check, slots/exits-final-check-B.md and exits-final-check-C.md). It replaces the parts of the picks above that it names.

- Q2 locks the result and the constraints, and leaves the no-candidate trigger to the plan:
  - Result: every page of an affected site that links a withdrawn URL reaches a swap, when a non-withdrawn candidate fits, or a drop through the existing `outbound_link_unplanned` links repair. It gets there in one verify-and-repair round, with no hand edit. Verify never halts on a withdrawn link with a remedy that cannot complete.
  - A drop filters the URL out of the page's `dilutors.json` entry and keeps the row even when empty. It drops the manifest link and `placed_dilutor_urls` entry, records `{status: 'applied', slugs, dilutor_url: null}`, and happens before `checkPage` in the same run.
  - Update replans honor that record as a removal. `collectSwaps` (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:246`) and `applyDilutorSwaps` (`link-allocator.ts:389-417`) accept `dilutor_url: null` as "remove `replace_url`, keep the row", so a replan reports no PLAN_DRIFT (C, check 2).
  - A stored `rejected / NO_REPLACEMENT_CHOSEN` idea whose `replace_url` is withdrawn resolves as a drop. This covers networks that hit #1003 and voluntary rejects later withdrawn (B, X1).
  - No `dilutor_choice` unit is emitted over a candidate list with no non-withdrawn URL (C, check 3).
  - A null choice for a URL that is not withdrawn keeps `rejected / NO_REPLACEMENT_CHOSEN` and its live link.
  - Open for the plan: how a withdrawal with zero fitting candidates reaches the drop. Either predeploy opens an empty-candidate idea instead of halting `PREDEPLOY_NO_CANDIDATES`, or the apply pass treats a withdrawn URL with no usable pending idea as a drop. The plan picks the one that changes fewer consumers, and it must not trip `REBALANCE_SAME_CANDIDATES` (`predeploy-dilutor-swap.ts:327-329`, B X1).
  - Tests that turn false, by the plan's choice (B X2, C check 4): `verify-network.test.ts:7253`, the empty and tainted arms of `:7281`, `:7116` and `:7175` where they contradict the result, and the zero-candidate `PREDEPLOY_NO_CANDIDATES` cases in `predeploy-dilutor-swap.test.ts` if predeploy changes. Docs: `subroutines/units/dilutor-choice.md:28` and `.claude/workspaces/seo/satellite-network/runbook.md:47`.

Correction 2026-12-03, second (A, after slots/exits-final-check2-B.md and exits-final-check2-C.md). Q1 and Q3 passed the check unchanged. For Q2 it replaces the "Open for the plan" trigger and the replan line of the first correction.

- Trigger, now locked: `predeploy-dilutor-swap.ts` with zero fitting candidates records the withdrawal and opens the refresh idea with an empty candidate list, instead of halting `PREDEPLOY_NO_CANDIDATES`. The apply pass drops a withdrawn URL whose idea holds no non-withdrawn candidate, with no choice file needed. The other option is withdrawn: verify cannot tell a predeploy that found nothing from a predeploy that has not run on that site yet, and a drop without an idea leaves no record for replans (B Y3, C 2).
- A stored reject on a withdrawn URL: in an open cycle site its outcome becomes the drop's applied record. In a cycle site that is no longer open (`update-cycle.ts:115-125`), the predeploy rerun named by the `WITHDRAWN_DILUTOR_LINK` remedy opens a fresh idea in the open cycle, and `REBALANCE_SAME_CANDIDATES` (`dilutor-opener.ts:583-597`) does not refuse an idea whose URL is withdrawn (B Y4).
- Replans: `applyDilutorSwaps` treats a `dilutor_url: null` record as an idempotent removal. An absent `replace_url` on either side is a no-op, never `DILUTOR_SWAP_SOURCE_MISSING` (B Y1, C 1). The replan's allocator gives no replacement to a page slot that a null-URL applied record emptied, so the fresh file matches the stored file and reports no PLAN_DRIFT. A fixture proves it: a dropped page with other eligible URLs still in the pool, then a replan (B Y2).
- No third final-shape check runs. Each line above adopts a fix the checking slots proposed, and the mandatory leaf review, where B and C review the drafts as implementers, reads these exact lines.


Exclusions: deferrals (leaf deferral-unit-supersede) and provider paths (leaf provider-path-resolve).

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md.

Interpretation: criterion 2 is the bug fix and shows its test red on the base (the reported loop). Every criterion runs the real scripts (`predeploy-dilutor-swap.ts`, `verify-network.ts`, `finalize-network.ts`, `network-plan.ts` replan) on the existing synthetic network fixtures, with no new machinery and no live call. `verify-network.test.ts:7253`, the `idea-empty` arm of `:7281` (`:7290`), the `PREDEPLOY_NO_CANDIDATES` cases in `predeploy-dilutor-swap.test.ts` (`:846`, `:857`, `:942`, `:1261`, `:1952`, `:1999`, `:2025`, `:2059`, `:2066`, `:2126`) and `:7013` if its fixture's `replace_url` is withdrawn are false expectations after this change. They are rewritten or deleted with that reason. `verify-network.test.ts:7116` (no idea yet, plus a read-only peer), `:7211`, the `idea-tainted` arm of `:7281` (`:7291`, which carries a non-withdrawn candidate), `finalize-network.test.ts:1111` and `rebalance-dilutors.test.ts` stay true. `:7175` stays true if its site is a read-only peer (C). The plan confirms it against criterion 9 (B). (A,B,C)

## Leaf architecture

Owned surfaces, all under `.claude/`:
- `skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`: zero fitting candidates opens an empty-candidate idea.
- `skills/write-satellite-content/scripts/verify-network.ts`: `applyDilutorResolutions` drops a withdrawn URL whose idea has a null choice, no non-withdrawn candidate, or a stored reject in an open cycle site, before `checkPage`. The `WITHDRAWN_DILUTOR_LINK` remedy and halt are kept for a withdrawn link whose site has no idea yet, for a pending idea whose candidates hold both withdrawn and non-withdrawn URLs (the predeploy rerun drains it, `workspaces/seo/satellite-network/lib/update-cycle.ts:71-76`), and for read-only peers. (A,B)
- `skills/write-satellite-content/scripts/finalize-network.ts`: the same drop in `resolveCycleSite`, run before the manifest and `placed_dilutor_urls` are built (`:504-518`), so `dilutors.json` and `weave-manifest.json` both use the post-drop dilutors. A page row with `dilutors: []` is kept and used, never the brief fallback (`:236-237`). (A,C)
- `skills/write-satellite-content/scripts/prepare-briefs.ts`: no `dilutor_choice` unit for an idea with no non-withdrawn candidate.
- `skills/write-satellite-content/scripts/dilutor-opener.ts`: `repeatsRejectedCandidates` returns false when `replace_url` is in the ledger's withdrawn set. Its callers are `predeploy-dilutor-swap.ts:333`, `rebalance-dilutors.ts:243` and `dilutor-opener.ts:926`. Rebalance behavior for URLs that are not withdrawn is unchanged. (A,B)
- `skills/arch-plan-satellite-network/scripts/link-allocator.ts`: `applyDilutorSwaps` accepts `dilutor_url: null` as an idempotent removal.
- `skills/arch-plan-satellite-network/scripts/network-plan.ts`: `collectSwaps` keeps null-URL records, and the allocator gives no replacement to a slot such a record emptied.
- Docs: `subroutines/units/dilutor-choice.md`, `workspaces/seo/satellite-network/runbook.md`.

Changed state and its consumers:
- `dilutors.json` page rows may be empty. Consumers: `finalize-network.ts` `manifestEntry`, which must read an empty row as empty, `verify-network.ts` `dilutorsBySlug` and `carriersByUrl`, `prepare-briefs.ts` repair briefs, and any per-page dilutor-count rule. Open for the plan: find every reader of a page's dilutor count, such as `dilutor_link_count` in the page-kind rules, and confirm a page with zero dilutors passes.
- The ledger outcome `applied` with `dilutor_url: null` on a `dilutor_refresh` idea. The type already allows it (`workspaces/seo/satellite-network/lib/update-cycle.ts:13`). Consumers: `collectSwaps` and `applyDilutorSwaps` (owned), and `updateFindings` in verify. Open for the plan: confirm that `updateFindings` treats the applied idea as settled and covers the page's link.
- Open for the plan: how `allocateEligibleDilutors` (`network-plan.ts:1548-1557`, `link-allocator.ts`) lowers the target count for each page slot a null-URL record emptied. A URL filter beside `:1539-1545` alone fails criterion 6 when other eligible URLs remain. (A,C)
- Open for the plan: which pass writes the drop for a deployed site (criterion 9), and what `verify-network.test.ts:7175` expects after it. (A,B)

Exclusions: dilutor URLs that are not withdrawn, and read-only ledger peers (B's warn-not-halt dissent is recorded in the chart, not taken).
