# Merged map: satellite-batch-state

Sources: map-A.md, map-B.md, map-C.md (blind, 2026-11-24). Tags name the slots that wrote the line.

## Facts

- M1 #872 has three causes, not one. (1) `supersedeReviewedPages` returns for non-website lanes (A,B,C). (2) The satellite before record holds no hashes, so lifting the guard matches nothing (A,B,C). (3) Repair attempts record into the store beside the frozen `<gate>.repairs.json`, not the content store; `hooks/tests/gate-repairs-adapter.test.ts` pins that store and `advance-phase.ts` repair-record classification depends on that `manifest_path` (A,B,C).
- M2 The satellite review marks its own pages pending inside its own run: `lanes/satellite.md` ends with `finalize-network.ts`, whose `main` runs `batch-lane sync` before the completion hook could supersede (B,C).
- M3 A satellite page unit's `artifact_revision` covers the page file and its evidence file; `assemble-page.ts` rewrites both (B,C).
- M4 The lane already has one home for "page is whole": `page-evidence.ts` `checkPageEvidence` (page body hash vs `generation.body_sha256` and anchor judgments), used by `evaluateUnits`, finalize preflight, `verify-network.ts` and `body-binding.ts` (B). Every page rewriter goes through `assemble-page.ts` (B).
- M5 No record says which text a copy review read; `body-binding.ts` passes any assembly, a repair's included. #868 shows the binding held while review had not happened, so the satellite-gate-rework Q3 reason "proves what the binding proves" is contradicted (A,B,C). "New schema" and "self-written" remain design constraints (B,C).
- M6 Review freshness cannot live in the outcome store: (a) "complete" must stay true for a repaired page while its review is due, else `prepare-briefs.ts` re-dispatches the writer over it (B); (b) 0.4.0 update cycles shrink `_content-manifest.yaml` to open-cycle ideas and void prior requests, while the build must check every keep-set page (C). A's F7 (the `reviewed` attempt as the receipt) is withdrawn on these facts.
- M7 Satellite review cannot scope pages today: `check-review-edit.ts` refuses `--units` outside website, and `write-review-copy` `unit_ids` is website-only (B,C).
- M8 Verify already binds its own verdict to `body_sha256` and rechecks only changed pages, bounded at 2 repair rounds; re-entering content-verify resets `copy-judgment-state.json` (new `phase_entered_at`), clearing the bound and recorded accepts (B F11, C P7).
- M9 Review phase placement is pinned for every lane (`review-phase-placement.test.ts`); the website lane has the same #868 class (B,C). Off route for this chart.

## Forks (ordered)

1. page-status (#872): derive satellite page status from page evidence (B) or supersede and record repairs into the content store (A,C).
2. review-binding (#868): home (network file (B) or per-site file (C)), writer (script at review exit (B) or completion-time write after a passing dispatch (C)), covered text (assembled `body_sha256` (A,B,C); meta description scope open (B,C)), scoped page selection (explicit `unit_ids` (B,C 5a) or auto-due (C 5b)), walks in flight (lock 8a).
3. review-loop (#868): due review runs inside content-verify (A,B,C), which needs `write-review-copy` admitted in that phase (C; B Q4 not inspected); bound (review rounds uncharged (B) or charged (A)); build floor beside `assertBodyBindings` (B,C yes; A unsure).

## Split

Two leaves (A,B,C). Dependency: B says none (shared files only); A and C say #868's loop relies on #872's current status. Settled after fork 1.

## Pitfalls

- Lifting only the lane guard changes nothing (A,B,C).
- Tying review to completeness re-dispatches the writer over repaired pages (B).
- Changing the repair handoff's `manifest_path` breaks repair-record classification in every lane (C).
- Rewind-based loops reset the verify bound and accepts (B,C).
- A re-review must reassemble swap-repaired pages with `briefs/repairs/<slug>.json`, not the prep brief, or assembly fails `no_natural_host` (C Q1, P9).
- Review and repair can undo each other; the re-review needs the repair `direction` (B P4).
- Replays that advance past content-review (`run-satellite-update-replay.ts`, `record-satellite-write-stage.ts`) need a synthetic record under a hard check (B F13, C Q5).
- Failed, halted or effort-mismatched reviews must write no review record (C P11).
