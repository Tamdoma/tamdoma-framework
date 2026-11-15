# C2 check D: live-dilutor-repair

HEAD 1ad01e58c0. Paths are under `.claude/`.

## 1. Review items C2 or the drafts still miss or misstate

Items 1 to 3 and 5 to 15 are in C2 and the drafts as asked. Item 4 is answered, but the answer has a defect (N1 below).

- M1 (item 3, design only). The design's "C2 pending rules" line says "A `slugs`-less pending is fixed" with no scope. Brief criterion 4 scopes it to live sites' open entries. On never-deployed sites a `slugs`-less pending with no valid choice is mutable today: `dilutor-opener.ts` `collectPendingSwapIdeas` sends it to the selector through `citingPagesFor`. Read unscoped, the line changes never-deployed behavior, which Q1 forbids. Change, in design.md line 22 and the fork's C2 "Pending rules" line: "On a live site's open entry, a `slugs`-less pending is fixed: ...". Never-deployed `slugs`-less pendings stay as today.

## 2. New defects C2 introduced

- N1 (C2 pending rules, brief criterion 4). The named way forward, `/admin-satellite-discard` then a swap rerun, fails in the scenario this leaf targets. Three facts:
  - a. `skills/admin-satellite-discard/scripts/discard-update.ts` `updateRunInProgress` refuses `UPDATE_RUN_IN_PROGRESS` while `state.md` holds a `satellite-network-v2` run bound to this network below `network-human-gate`. The intake run stopped at `network-build`, and the Q5 order re-enters at `content-review`. Both sit below the gate (`workspaces/seo/blueprints/satellite-network-v2.md` line 106).
  - b. Discard closes the entry as `discarded` (`closeCycleSite(..., 'discarded')`) and drops every idea on it, including the new grouped idea this same swap run appended when that site cites the URL. The rerun must then place a new entry for the site. `republish.ts` `republishSite` halts `REPUBLISH_CYCLE_BUSY` when the last cycle holds a non-open entry for the site and any other site is still open. The Q5 order opens an entry for every live upgrade target, so other sites are open, and under Q3 that halt is a pre-write refusal of the whole rerun.
  - c. When the site does not cite the URL, the discard alone removes the empty idea and the rerun has nothing to do.

  Change, in criterion 4, the design's C2 pending-rules line and the fork: the halt text says the write is complete, and that the way forward is `/admin-satellite-discard` for that site, which runs only when no network run sits before the human gate. It says a swap rerun is needed only when that site cites the withdrawn URL, and that the rerun plans that site only after the open cycle closes (or at once when the site held the cycle's only open entry). If A wants a shorter rule, the other option from my review item 4 still works: no halt for a `slugs`-less idea drained to empty, list it in the receipt.

- N2 (C2 shared function, brief criteria 2 and 3). Two points the design leaves to a guess, both forced by "`republishSite` keeps its behavior":
  - a. `REPUBLISH_BASELINE_MISSING` is raised in `republishSite` on a null snapshot, before the lock and outside the ledger-side checks. The design says the shared function "takes the caller's ... captured snapshot" and also lists `REPUBLISH_BASELINE_MISSING` among "the shared function's codes". Change: state that the function takes the snapshot as nullable and raises `REPUBLISH_BASELINE_MISSING` itself, so the swap does not write a second copy of that halt.
  - b. `republishSite` returns `already_open` for a site that holds an open entry before it reads the snapshot or compares the deploy hash. Criterion 2 says an existing open entry keeps its baseline. Criterion 3 refuses a deployed citing site with no snapshot or a differing one, with no exception. For a citing site that already holds an open entry the two disagree. Change: one line in the design and in criterion 3: the snapshot-present and baseline-match checks apply only when the swap builds a new entry. A citing site with an open entry gets the live-state check and the append.

## liveness-prepass

None. `audit-core.ts` `checkDilutorLiveness` throws `CheckResultHalt` with the rows in `checkResult.details` for all three cases (no rows, challenge or unverified, dead), which is what C2's check-entry line relies on.
