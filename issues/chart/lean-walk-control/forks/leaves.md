# Leaves: first leaf and order

## Question

1. What is the first leaf (acceptance walk and the bench walk slice)?
2. In what order do the rebuild leaves run?

### Carries

lean-tests kept-set 1a ("the whole-blueprint walk ... becomes the first leaf of lean-walk-control, the acceptance test that rebuild runs against"; each new test fails on a broken copy first). lean-scoreboard bench.md S6 ("lean-walk-control's first leaf builds a walk slice ... 5 runs each on the old code"), S7 (bench tally: report against 70, wait past 100). Operator 2026-12-05: no framework leaf dispatch until the akrogon change (subagents removed, leaves split smaller) merges.

## Findings

map-merged.md W15, W16; map-rebuttal-B.md B9; -C.md 11, 12; -D.md W15, W16; picks-final-check-B.md N7; -C.md 7.

## Taken

A's pick under semi-autopilot, 2026-12-05.

1. Two first-wave leaves with no dependency between them; every rebuild leaf is blocked by both, so the before side exists before anything changes (C7 split; D's lock reading kept by the blocked-by). L1a acceptance walk: scripted, no model, in a disposable git checkout as cwd (D R4); a fixture blueprint with a plain phase, a `parallel-with` pair, a manifest phase, a `repairs_with` gate, a checkpoint, a user phase, a rewind, and the protection negatives the rebuild touches; spawned hook entries and walk commands; asserts boundary outcomes and exit status (advance refusals have no code on old code, B9); green on old code; each case red on a broken copy; after the last phase it reads the terminal tuple and calls advance only while the visit is still open (C11, D). Intended differences (resumed session admitted, log write allowed, hook no longer advances) flip in the leaf that changes them. L1b walk slice: a real headless 2-3 phase slice with one forked dispatch and one advance, 5 runs on old code with the bench machinery, recorded as the before side; counted in the bench tally; never in verify; states the `claude -p` same-turn serial limit (C).
2. Order: L2 dispatch binding; L3 fail-closed protection hooks with the `AI_AGENT` floor (after L2); L4 event file and phase-end record (after L2, B N7); L5 single writer and decide cutover: hook auto-advance off, gates and promotion moved to the advance, slots, accept-units, `unit-outcomes.json` writers, the nine external skill callers, the orchestrator text that teaches the flow, all in one leaf (C12); L6 approval ticket and `approval_skill` path (after L5); L7 owner replaces the lease (after L5, B N7); L8 retire completion judging, the effort scraper, log-route, state-transition, `revision:` and dead hook-state modules with their tests (after L5, L6, L7); L9 bench after side and the release note's old-usage messages. Each leaf is split further at the akrogon leaf limit once it merges. Rejected: one swap leaf (cannot fit a leaf, cannot be reviewed); a switch with old and new side by side (8a).
