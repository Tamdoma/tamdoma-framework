# Opening map merged (A, B, C), 2026-11-23, HEAD cd021adb3d

Sources: slots/map-A.md, map-B.md, map-C.md, written blind. Tags name the slots whose own map holds the line.

## System model

- Constraint: host compute during the merge verify. Per-test limits act as the load sensor (A,B,C). A diff meets the full suite first at merge, because leaf `checks` run `cheap` only (A,B). Red follows CPU pressure: 29 of 39 reds in the top quartile, 14 of 37 in the lowest (B). The green verify median grew from 283 s (11-06) to 591 s (11-23) (B).
- Loops:
  - L-stock: the test stock has inflow with every leaf and no outflow, +70 files in 8 days (A,B,C). Signpost 5a adds the outflow.
  - L-knob: a load red pushes the repair seat to raise a limit or add a wait. The limit goes stale and reds return. 793f363567 → f0c8cf52de → 18669087e4 revert (A,B,C).
  - L-unwired: `TAMDOMA_VERIFY_JOBS` is read at `run-verify-stages.ts:144`, but nothing sets it and `pass_env` omits it. 13 core lanes start at once, and hooks:selftest adds `--parallel=8` (B, medium confidence).
  - L-copy: `verify-history-free.test.ts:152-161` reruns `test:satellite-content`, which `framework:verify:rest-b` (package.json:198) already runs (A,B,C).
  - L-lostlog: red logs leave with the leaf, so the next fixer has a test name and no cause (B).
- Duplicate truth: an observer rebuilds a step's state instead of the owner writing it once (A, with B's L7, L8, L9 and C's R2, R3).
  - Status from mutable bytes or the clock: #835, #800, #860.
  - The same rule in two places that disagree: #861, #859, #801, #842, #853.
  - A halt leaves no record: #854, #848.
- Late sensor: a producing step has no rule and the last gate or the operator catches the defect. Cases: #837-#846, #857, #862, #863, #853 (A,B,C). Every late catch costs a full rebuild and review round (B,C).

## Groups and smallest change (removal first)

- G1 merge suite (#849, #850, #851). Delete the nested rerun and prove history-freedom on the one direct run (A,B,C). Connect the existing lane limit on the merge path after measuring HEAD (B). #851: spawn `process.execPath` (69 files already do) (B,C), and `capture-audit.ts:195-208` reports `build.error` (C). #850: measure on HEAD first (A,B). C proposes lazy-loading Playwright and fontkitten in `capture-chain-evidence.ts:28-29` (C, not seen by A or B).
- G2 walk-stop truth (#801, #802, #836, #848, #854, #858, #859, #862).
  - One exit path writes the log with the halt code through `writeLogFacts` (`log-facts.ts:482`), and the hand-written log writers go (B). A and C say the same as "log on every exit".
  - #862: collect every finding, write the design requests, halt once (A,B,C). Commit 57872ac966 chose today's order on purpose (B).
  - #859: admission reads the fact that advance uses, and the DONE-log shortcut goes (A,B,C). `computePhaseSlots` parallel slots must keep working (C).
  - #858: a worker's shells end at its terminal return, `hook-state-tracking.ts:1918-1923` (B). A and C say the same as "completion does not wait on the worker's own wait shell".
  - #801: the rule admits the phase's own `approval_skill` (A,B,C), without reopening agent self-approval (B).
  - #836: segment test, same size, and the `../secret.md` refusal stays (A,B,C).
  - #802: the mirror's causal chain is unsupported (the commit path never reads `held_files`, `step-commit.ts:712`). Probe before charting (B). A and C took the mirror's cause.
  - #848: cause unknown, transcript unread. The hook reports "returned without a log" (B).
- G3 satellite state truth (#800, #856, #860, #861).
  - #860: drop `iso_timestamp` (its one reader ignores it, `audit-core.ts:151`) and use the existing `atomicWriteIfChanged` (B,C). A said "no run-time stamp".
  - #861: review verify and readiness call the same `staleBuildInputs` (A,B,C). It lands with or after #860, otherwise verify halts after every finalize (B).
  - #800: a window admits only its own worker's declared outputs (B,C). A said "worker writes only its handoff's outputs". C adds a shared evidence validator at sync. B keeps status logic.
  - #856: a read scope, the necessary addition under signpost 4 (A,B,C).
- G4 website at source (#838-#844, #846).
  - #838: delete the four-trade list. Compositions read `photo-map.json` (A,B,C).
  - #839: a template's own assignment covers its family (A,B,C). Partly delivered by template-image-slots (B).
  - #840: the mirror is contradicted. The library reads writer pages, but only sampled ones (B).
  - #841: no `a` rule exists in `pattern-mockup-template.html`, and `wcag-contrast.md:68` already states the rule (B).
  - #842: delete the composition chrome zones, because the layout already mounts chrome (B).
  - #843: same form inside a family, in the existing `meta-plan-summary.js` helper (B,C). It depends on one-home-per-fact `h1-from-seo-plan` for the H1 home (C).
  - #844: one brief rule replaces the 12 unit-file copies (B).
  - #846: port the walk's verified menu and delete the unused strategy name (B,C).
- G5 satellite design fit (#857, #863).
  - #863: call the existing 360 px header capture function at design save (B). C prefers deterministic CSS rules over a browser at save, because a browser feeds the load loop. Disagreement, see Forks.
  - #857: the designer reads the existing photo `direction` field (B), and photo-altering filters are refused (C). A said "operator photo instructions reach the designer".
- G6 spend and live edge (#852, #853, #855). Approval shows the renewal cost that is already parsed (`domain-purchase-core.ts:571`) (A,B,C). `per-network.md` routes to preflight (A,B,C). Deploy sets HTTPS and www and url-smoke checks both, a necessary addition (A,B,C). C recommends a zone redirect rule over a Worker and decommission cleanup.
- G7 consumer tooling (#799, #803). Port the list option (A,B,C). #803: the updater installs the root only (`run-factory-update.ts:716-738`), and the hang cause is unverified (B). C recommends a phase-1 satellite preflight over an updater install, because the install adds 179 MB for non-satellite consumers.

## Delivered, duplicate, owned elsewhere

- #798: delivered by f3afaeff0b (deploy-core-waits) on main (A,B,C). 83bee6e921 is not an ancestor (B). Close.
- #835, #837, #845: owned by open chart page-data-by-script (B). A and C placed #835 there. #837 is page-data shape (C).
- #849, #850: the reported cause was addressed by akrogon#148 and 18669087e4. Only 3 merges since (A,B,C).
- #839: partly delivered by template-image-slots and template-family-key (B).
- Mirrors contradicted on HEAD: #840, #841, #844, #802 (B).
- #801 and #859 are not delivered by checkpoint-approval-by-agent and walk-gates-carry-phase (B).

## Past merge mistakes and the rule each would have needed

1. Limits sized to one load moment, reverted (A,B,C). Rule: a limit change is never a fix, and a test around a real process start has no tight wall-clock limit (B).
2. Fixes not connected on the merge path, for example the lane limit (B). Rule: done when observed on the merge path.
3. One instance of a class fixed at a time: one bare `bun` spawn before #851, one message of four before #801 (B). Also local patches instead of the shared lane (C). Rule: fix at the shared helper.
4. Prose rules patched one by one: dev-build-astro 16 fix commits, `_shared` 14 (A,B,C). Rule: the rule moves into the script that owns the step.
5. Same-day fix and revert pairs on recordings and tallies, #631 and 1f712d0464 (A,B,C). Rule: a recording changes only in its own leaf, from content, not time.
6. Post-spend preflight: the pages-wrangler-home leaf created a folder that nothing installs (B,C).

## Split (A's pick under full autopilot, signposts 9a)

1. merge-suite-truth: #849, #850, #851. #798 closed as delivered.
2. walk-stop-truth: #801, #802, #836, #848, #854, #858, #859, #862 (B's C2 plus #862 with #854, since both live in one exit path of `verify-rendered-review.ts`, A,B).
3. satellite-state-truth: #800, #856, #860, #861 (B,C).
4. website-at-source: #838, #839, #840, #841, #842, #843, #844, #846 (B, with C's G6).
5. satellite-design-fit: #857, #863 (A,B).
6. satellite-live-edge: #852, #853, #855 (A,B,C).
7. consumer-tooling: #799, #803 (A,B,C).
8. #835, #837, #845 added as intake to open chart page-data-by-script (B), resumed with the five other waiting charts last.

Rejected: A's separate hook-misfires and client-isolation charts (B,C fold them into walk-stop-truth and satellite-state-truth, whose surfaces they share). C's #862 in satellite-design-fit (its mechanism is the gate's halt order and exit path, same function as #854).

## Needs added

- Buffalo walk diff read access for #837-#846 (A,B,C). Observe whether `gh` reaches Tamdoma/buffalo-exterminators before asking.
- Fork transcript `dbdc902c` for #848 (B). It lives in the consumer repo, and the leaf design may name it as an open question.
- akrogon-side gaps (red logs kept, `tested_top` on red rows) go to akrogon through seed-issue (B). Filing under the lesson and seed rules is the door's, not an operator need.

## Rebuttals applied (map-rebuttal-B.md, map-rebuttal-C.md)

- #845 moves to website-at-source (B,C): page-data-build-entry keeps `shared-data-prepass` outside derivation, and the contact list is site chrome beside #842. Split item 4 gains #845, item 8 keeps #835 and #837.
- #843 has no `blocked-by` on h1-from-seo-plan (B): the planned H1 is already in the meta mapping records (`meta-mapping.js:57`, 79d361fb1c) that `meta-plan-summary.js` reads.
- Tag corrections: #838 "compositions read photo-map.json" is (A,C) only. B: `image-slot-assignment.ts assign --pool-map` is already the one pool reader, look where compositions pre-fill a reviewed `media_path` (`page-composition.md:54,116`, medium). #846 "delete the unused strategy name" is (B) only. C: the lock asks for drawer styles, motion and a11y. #858 "worker shells end at its return" is (B). C fixes the producer (`run-sites.ts` without a self-matching `pgrep -f` shell). Fork in walk-stop-truth.
- #842 (C): `BaseLayout.astro` mounts header and footer only, not ActionBar, ContactPopup or drawer (`kit/README.md:390`). `contracts.md:267` binds composition `chrome` to the fragment-anchor resolver. The lock's first half (section components own their band) stays. Fork in website-at-source.
- #863 (B vs C) stays a fork in satellite-design-fit. B: design save runs in a consumer walk, not in the merge suite, and CSS rules would be a second definition of "fits at 360 px" (signpost 3a). C: the capture needs a built site and a live browser.
- #860 (B): `iso_timestamp` is schema-required, has three writers (`finalize-network.ts:495`, `assemble-page.ts:747`, `verify-network.ts:1258`) and is typed for recorded fixtures (`record-fixture-weave.ts:223`). Dropping it needs one leaf across schema, writers and a re-record. Keeping the prior stamp, as `assemble-page.ts:736-747` does, is the smaller option. Fork in satellite-state-truth.
- #802 cite (B): the commit path is `commitStepOutputs` (`step-commit.ts:441-598`), which only records holds (`:582`). Line 712 is the releasing reader.
- Verify median (B): 283 s (11-06), peak 804 s (11-20), 591 s (11-23) after suite-regrowth and 01569d27e7. Removal already lowered it.
- akrogon gap (B): admission by host load is the one that acts on the constraint. 171 of 184 merge verifies since 11-21 ran with no other merge verify, so the load comes from active leaves (`max_active` 3 in repo config, 9 in `~/.akrogon/config.yaml`). It is akrogon-owned, so it is filed through seed-issue, not built here.
- #799 VPS (C): recorded as consumer-tooling Fog under signpost 7a (charting proofs read-only or recorded). Not an operator row unless a fork needs a live crawl.
