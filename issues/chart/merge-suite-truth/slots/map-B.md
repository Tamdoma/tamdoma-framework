# Opening map: slot B

HEAD `cd021adb3d`. Evidence method: five read-only agents read all 34 mirrors and checked each cited mechanism on HEAD. I spot-checked the lines behind #836, #859, #848, #854, #860, #801, #798 and the verify lane code, and I computed the merge figures from `issues/verify-runs.jsonl` and `issues/merge-attempts.jsonl`. Claims marked (agent) rest on an agent's read only.

## 1. System model

The constraint is host compute during the merge verify. Per-test time limits act as the load sensor, so load shows up as red tests.

- Green merge verify median: 283 s (11-06), 804 s (11-20), 591 s (11-23). Test files: 809 (11-15), 879 (HEAD).
- Since 11-21: 97 red merge verifies, 16.6 of 39.0 attempt-hours spent in red attempts. Red follows CPU pressure: 29 of 39 in the top quartile, 14 of 37 in the lowest.
- In the 5 red logs still on disk, 26 of 32 failing names sit in `hooks:selftest`, most as timeouts.
- 17 of 97 reds are proven load flakes (the identical tree and base went green later). The rest cannot be classified: 92 of 97 red logs are gone, and red attempt rows hold no `tested_top`.

Loops:

- L1, reinforcing. A load red sends the leaf to a repair seat that must act. It raises a limit, adds a wait or adds a test. The limit goes stale or the suite gets heavier, and reds return. Evidence: 793f363567 tripled limits, f0c8cf52de fixed the probe that broke, 18669087e4 reverted all of it a day later.
- L2, stock with no outflow. Tests arrive with every leaf (+70 files in 8 days). Removal happens only in occasional cut leaves (test-cpu 10-16, suite-regrowth 11-22). Signpost 5a adds the outflow.
- L3, balancing loop not connected. The lane limit `TAMDOMA_VERIFY_JOBS` (leaf verify-load, 11-18) is read at `run-verify-stages.ts:144`. Nothing sets it, and `issues/config.yaml` `pass_env` omits it. So 13 core lanes start at once and `hooks:selftest` adds `--parallel=8` (`package.json:8,193`). Medium confidence on the env filter.
- L4, delay and lost information. A diff meets the full suite only at merge (1934 leaf runs are all `cheap`). The red log leaves with the leaf, so the next fixer has a name and no cause. This feeds L1.
- L5, second copy. `verify-history-free.test.ts:152-161` runs `test:satellite-content` a second time (rest-b runs it directly, `package.json:198`) and copies the checkout twice (`buildConsumerScratch`, lines 153 and 164).
- L6, late sensor in the product lanes. A defect made at an early step is sensed only at the last gate or by the operator: #861, #863, #862, #853, #837-#846. Each late catch costs a full rebuild and review round.
- L7, status from mutable bytes or the clock: #835, #800, #860. The result is false stale (rework) or false complete (silent loss).
- L8, a halt leaves no record: #854, #848. The completion hook reads "no log" as "killed", and recovery reruns the work.
- L9, one rule with two owners that disagree: #801, #859, #842, #853.

## 2. Root-cause groups

### G1. Merge suite load sensitivity: #849, #850, #851, #798

- Mechanism: L3 and L5 above. #850: `chain-evidence.test.ts:219-241` puts a 15 s limit around a real script start (`capture-chain-evidence.ts` loads Playwright before it reaches the stub, per the mirror). #851: `capture-audit.ts:195-208` spawns `"bun"` with the env from `scriptEnv` (`satellite-replay-consumer.ts:42-44`), which has no PATH when the test passes `env: {}`.
- Smallest change: delete the nested rerun and prove history-freedom on the one direct run (Q1). Set the existing lane limit in the repo's own verify script. In `seedTechPack`, spawn `process.execPath` (69 files already do, 200 spawn by name). #850 gets no change until HEAD is measured (signpost 6a).
- Could break: a lane cap lengthens a green verify. The history-free proof weakens if it moves carelessly.

### G2. Status from mutable bytes or the clock: #835, #800, #860, #861

- #835: `unit-outcomes.ts:231-246` hashes whole files. `image-prop-wiring.md:117` (agent step) and `site-media-publisher.ts:883` both rewrite page data after extraction (agent). Change: page-data-by-script already deletes extraction outcome records. Image props are derived at build, not written into page data.
- #800: the hash is taken at record time (`unit-outcomes.ts:537`), and `hook-state-tracking.ts:2591-2592` admits a path covered by any live window (agent). Change: a window admits only its own worker's declared outputs. Status logic stays.
- #860: `finalize-network.ts:384,495` stamps run time on every row and `:540` writes unconditionally. `assemble-page.ts:736-747` keeps prior stamps. Change: drop `iso_timestamp` (its one reader ignores it, `audit-core.ts:151`, agent) and use the existing `atomicWriteIfChanged`.
- #861: `staleBuildInputs` (`build-record.ts:179`) is called by approval and deploy preflight, not by review verify or readiness (`audit-core.ts:887`). Change: both call the same function.
- Could break: #861 without #860 halts verify after every finalize. Dropping a manifest field makes recorded replays stale.

### G3. A halt leaves no record: #854, #848, #862

- `skill-completion.ts:291-295` treats a missing log as a killed worker. `verify-rendered-review.ts` writes its log at `:1327-1352`, after the throws at `:648` and `:1116`, and exits at `:1370`.
- Change: one exit path writes the log with the halt code through `writeLogFacts` (`log-facts.ts:482`). The two hand-written log writers (verify and prepare) are deleted.
- #848: the worker writes its own log, so no script owns it. Low confidence on cause. The transcript was never read.
- #862: `mergeReviewFindings` throws at `:644-651` before `mergeVarietyFindings` at `:1139`. Change: collect every finding, write the design requests, then halt once.

### G4. Phase and gate rules that disagree: #801, #859, #802, #858, #836, #856

- #801: `user-phase-gate.ts:53-59` blocks every Skill in a user phase and never reads `approval_skill`. Three messages still say to run it (`hook-state-checkpoint.ts:486`, `approve-checkpoint.ts:45`, `checkpoint-gate.ts:175`). Change: the rule admits the phase's own `approval_skill`.
- #859: `validate-phase-sequence.ts:670-680` admits the next slot on a DONE log, while `recheck-completion.ts:699` later refuses to advance. Change: admission reads the fact that advance uses, and the DONE-log shortcut goes.
- #802: holds are set at `hook-state-checkpoint.ts:987-992` and released only by the reader (`step-commit.ts:712`). The commit path never reads `held_files`, so the mirror's causal chain is unsupported. Probe before charting a fix.
- #858: `hook-state-tracking.ts:1918-1923` waits on any running launched shell. Change: a worker's shells end at its terminal return.
- #836: `path-security.ts:55` tests a substring. Change: test path segments equal to `..`, same size. No later containment check exists, so the line cannot simply be deleted.
- #856: no read scope exists (`pretool-read.ts:71-82` covers the business folder only). This is a necessary addition under signpost 4.

### G5. Website defects with no owner at the producing step: #837-#846

- #837: `section-contract.js:190-202` returns `{title, description: ''}`, and `section-shape-contract.ts:20-33` requires no fields. The mirror blames the agent prompt only.
- #838: `verify-local-business-coverage.ts:57-58` hard-codes four trades, repeated in three prose files. Compositions never read `photo-map.json`. Change: delete the trade list.
- #839: `image-slot-assignment.ts:469-482`. A per-member reviewed form exists (`:350-364`), with no family-wide form. Change: a template's own assignment covers its family.
- #840: the mirror's cause is contradicted. The library already reads writer pages, but only sampled ones (`whole-skill-default.md:155-197`).
- #841: `pattern-mockup-template.html:112-155` has no `a` rule. `wcag-contrast.md:68` already states the rule.
- #842: chrome is mounted by the layout (`layouts.md:72-76`) and by compositions (`page-assembly.md:251`). Change: delete composition chrome zones.
- #843: `meta-plan-summary.js:28-39` has a duplicate helper for title and description. Records already carry `h1`.
- #844: the placement rule sits in 12 unit files, not in `writer-brief.md:45`. Change: one brief rule replaces the 12.
- #845: `shared-data-prepass.md:240` is prose with a single `contact`. The office list already exists (`business-facts.ts:237`).
- #846: `typed-mobile-nav-template.astro:52-66` uses `strategy` only in a class name. Neither strategy has a toggle or motion.

### G6. Satellite design fit: #857, #863

- #863: `check-site-design.ts` runs no browser. The 360 px header capture and judgment exist after build (`satellite-site-capture.ts:390-395`, `verify-rendered-review.ts:290-296`). Change: call the same function at design save.
- #857: design keys are a closed set (`check-design-instructions.ts:25`), and the photo `direction` is read only by `photo-generate.ts`. Change: the designer reads that existing field.

### G7. Spend and live edge: #852, #853, #855

- #852: `purchase-domains.ts:474`. `renewal_cost` is already parsed (`domain-purchase-core.ts:571`) and unused. The gate prints caps only (`resolve-gate.ts:206`).
- #853: `SKILL.md:87,140` require preflight, and `per-network.md` never calls it.
- #855: no zone setting or `www` route exists. `url-smoke/index.ts:115-117` checks https apex only. Necessary addition.

### G8. Consumer tooling: #799, #803

- #799: `pull.ts:5-21` has no list option. Port the consumer's edit.
- #803: `run-factory-update.ts:716-738` installs the root only. The hang cause is unverified, because the updater should have installed a missing root `node_modules`.

## 3. Delivered, duplicate or owned elsewhere

- X1. #798 is delivered by f3afaeff0b on main. 83bee6e921 is not an ancestor of HEAD.
- X2. #849, #850: the reported cause was addressed by akrogon#148 and 18669087e4. Only 3 merge attempts since. The structural residue is in G1.
- X3. #835, #837, #845 belong to open chart page-data-by-script (Destination: one script, typed shape, no extraction outcome records). It waits on N3.
- X4. #839 is partly delivered by template-image-slots and template-family-key.
- X5. #801 is not delivered by checkpoint-approval-by-agent (1c28106cfc). #859 is not delivered by walk-gates-carry-phase (d419ba6407).
- X6. #803: leaf pages-wrangler-home (11-19) created the folder nothing installs.
- X7. Mirrors contradicted on HEAD: #840, #844, #802 (above), #841 (no `.prose` CSS rule exists).
- No closed leaf names any of the 34 seed numbers.

## 4. Past merge mistakes

- P1. Limits sized to one load moment: merge-gate (10-16), verify-flakes (11-18), c488ed3bf3 (11-19), full-suite-load-flakes (11-21), 793f363567 (11-22), reverted 11-23. Rule: a limit change is never a fix, and a test around real process start carries no tight wall-clock limit.
- P2. One limit in two files: f0c8cf52de. Rule: one home per constant.
- P3. Real work inside the gate: the 105-128 s `.rejects` test, a real 30 s wait, the nested suite. Rule: record once, replay (lesson line 15).
- P4. A balancing fix never connected to the merge path: the lane limit (11-18), then 01569d27e7 hard-coded 19 lanes to 13. Rule: a fix is done when it is observed on the merge path.
- P5. Same-day fix and revert pairs: #631 (496f123dbb, 0ff35a6bdd, 9ba1f200b8, f591fa9933, def6a2465a) and 1f712d0464 (148 files). Rule: a recording changes only in its own leaf.
- P6. One instance of a class fixed at a time: portable-framework-tests fixed one bare `bun` spawn and #851 is the next. checkpoint-approval-by-agent removed one message of four. Rule: fix at the shared helper.
- P7. Prose rules patched one at a time: dev-build-astro 16 fix commits, `_shared` 14. Rule: the rule moves into the script that owns the step.

## 5. Proposed split

- C1. merge-suite-truth: #849, #850, #851, #798 (close). Surface: `package.json` verify scripts, `run-verify-stages.ts`, `verify-history-free.test.ts`, `capture-audit.ts`.
- C2. Walks stop for true reasons: #854, #848, #859, #801, #802, #858, #836. Surface: `.claude/hooks`, `log-facts.ts`, the review scripts' exit path.
- C3. Satellite state truth: #860, #861, #800, #856, #862. The #862 leaf is blocked by C2's #854 leaf (same function). #861 is blocked by #860.
- C4. Website defect stops at its step: #838-#844, #846. #835, #837 and #845 join page-data-by-script as sources.
- C5. Satellite design fit: #857, #863.
- C6. Satellite spend and live edge: #852, #853, #855.
- C7. Consumer tooling: #799, #803.

Signpost 9a implies this order, then the six waiting charts.

## 6. Forks and pitfalls

- Q1 (C1). How is history-freedom proven without the nested rerun? Recommend running the direct lane once in the consumer shape. Cost: one checkout copy per verify.
- Q2 (C1). Where is the lane limit set? Recommend the repo's verify script, after measuring merge runs on HEAD. Cost: a longer green verify.
- Q3 (C1). Which gaps go to akrogon? Recommend filing three: red logs kept after the leaf closes, `tested_top` and failing names on red rows, admission by host load.
- Q4 (C2). #859: admit on which fact? Recommend completion passed. Cost: inline phases need a path.
- Q5 (C2). #848: recommend the hook says "returned without a log", not "killed". Probe the transcript first.
- Q6 (C3). #860: drop the timestamp or keep the prior one? Recommend drop. Cost: recordings holding the field go stale.
- Q7 (C3). #862: recommend collect, write, then halt once. Cost: a design repair may repeat after a photo change. Commit 57872ac966 chose the current order on purpose.
- Q8 (C3). #856: recommend refusing worker reads outside the repo root. Cost: false blocks on tool paths.
- Q9 (C4). #843: exact duplicate or same form? Recommend same form inside a family, in the existing helper. Cost: false positives.
- Q10 (C4). #846: recommend porting the walk's verified menu and deleting the unused strategy name.
- Q11 (C5). #863: recommend one function called at save, and the review reuses its record when inputs are unchanged.

Pitfalls:

- R1. Every proof adds tests. Apply the 5a removal duty and name the lane.
- R2. G2 and G3 change log and manifest bytes, which makes recorded replays stale (P5).
- R3. Narrowing #801 must not reopen agent self-approval.
- R4. #836 keeps the `../secret.md` refusal (`path-security.test.ts:25`).
- R5. The Buffalo fixes live in a consumer repo and HEAD differs.

## 7. Needs

- N-a. Read access and the path to the Buffalo walk's diff for #837-#846.
- N-b. Authority to file the Q3 reports in the akrogon repository.
- N-c. The fork transcript `dbdc902c` for #848.
- N-d. Whether `TAMDOMA_VERIFY_JOBS` is set in the environment akrogon runs under.
