# Final-shape check (opening map round, all charts)

Same reading rule as before (named sections, bounded output, path:line for code). Change nothing except your return file.

These are A's autopilot picks after the rebuttals (map-rebuttal-B.md, map-rebuttal-C.md). Corrections versus map-merged.md are marked **[corrected]**. Run one focused check: for each marked item, say "holds" or give the concrete defect (path:line, what breaks). Do not reopen unmarked items. Under 60 lines.

## stale-dispatch-close

1. forked-final-reply: unchanged from merged D1 (all agree).
2. dead-session-close **[corrected after R1]**: `stop-excluded-worker.ts` gains a session-ended close. It passes only when all hold: (a) no process holds the recorded session's harness task directory `/tmp/claude-<uid>/<project-slug>/<session-id>/tasks` open (probe 2026-11-03: the live Claude Code process for a session holds exactly that directory open, fd listed under /proc/<pid>/fd; `fuser` on the session transcript `.jsonl` shows no holder, so it is not used); (b) for each recorded `background_tasks` entry with status running, its `<task-id>.output` file exists in that directory and no process holds it open (probe: a live `sleep` and its bash wrapper hold it; after exit `fuser` exits 1); (c) the existing `confirmStill` over the dispatch's write paths. Any missing directory or file, or any holder, refuses naming the exact missing proof. Writes `failure_evidence: 'killed run: session <id> ended'` and a termination record; units stay pending. Residual risk stated in the design: a descendant that closed every inherited descriptor and writes after the stillness window. Linux-only, like unit-outcomes' flock (unit-outcomes.ts:615-618).

## copy-bound-accept

3. copy-decision-replay: merged D3 (A,B; C withdrew). **[corrected after R2]** D4 adds one done-criterion: halt, then a newly admitted decision-bearing content-verify dispatch, then completion, then `advance-phase` succeeds with the failed attempt preserved and an unrelated failure still refusing; if that is green without product changes, the leaf adds the dispatch sentence to verify.md section 5 only.

## network-spread (#530, #536)

4. heading-floor-scale **[corrected after R3]**: the leaf proves current floor behaviour at 10-site scale (affected/peer mix, empty affected set, missing bodies) and fixes any defect it reproduces; it does not claim the historical cause. Consumer records were absent from main and master (not "every branch").
5. directions-variety-axes: lockup (integrated or separate) and header pinning (sticky or static) as declared per-site fields in homepage-directions.json; one rule shared by network-plan.md and check-homepage-directions.ts: for 3 or more sites, each axis takes at least two values and no value covers more than two thirds of sites (A's pick; B dissents: no evidence for a ratio; A's reason: "at least two values" alone passes 9/1, and the operator's own repair in the #536 intake, integrated on 5 of 10 and sticky on 6 of 10, sits inside the cap). site-design reads the fields; check-site-design.ts verifies pinning in the package deterministically (header `position: sticky|fixed`). **[corrected after R6]** Done-criteria are deterministic (validator, wiring, package check over hand-written fixtures); no claim that model output changes, stated as a limit.
6. **[corrected after R5]** #536 item 3 (per-kind about composition formula): Off route for this pass. A model-judged rule needs fresh judge calls under a grant; #536 stays open on GitHub as a partial match with item 3 uncovered and is not put into leaf sources.
7. package-text-repeat: deterministic cross-site comparison of package-authored literal sentences, renderer bindings and interface labels excluded, at the design-lane gate holding sibling packages (the plan picks the gate: check-site-design.ts with sibling packages, or the network-rendered-review prep); findings route to the package owner (A,B,C).

## about-titles

8. title-source: unchanged from merged; **[corrected after B]** uniqueness is enforced on allocated `display_title` values across the network's sites, not on unused pool entries.

## content-unit-change

9. outcome-transfer: B's explicit inventory transition (all agree). **[corrected after C]** mechanism note: a successor manifest is written at a new path; old records stay readable; only unchanged, revision-valid unit records carry into the successor request with provenance naming the predecessor request.
10. inventory-route and re-entry stay open for that chart's own round.

Write to exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/stale-dispatch-close/slots/final-shape-<your slot letter>.md`, then run exactly: `hc send t5 "done <your slot letter>: <absolute path of your file>"`
