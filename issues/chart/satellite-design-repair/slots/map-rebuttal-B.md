# Map rebuttal, slot B: satellite-design-repair

## Fork F950

- R1. I withdraw "design versus repair lives in the spec". A is right: `design-prep.ts` `siteHandoff` sets `inputs.repair` on the handoff, and `run-satellite-live-replay.ts` already reads it. I now back O2 with all four derived, so the command is `--handoff <path>` alone.
- R2. Against C keeping `--network` and `DESIGN_LOG_PATH`. That leaves three destination rules with a precedence order, where one is enough. All three handoff kinds `design-prep.ts` emits (plan, site, display-copy) hold `inputs.network_id`. C's `inputs.network_root` fallback does not work as a single rule: the site handoff from `siteHandoff` holds no `network_root`, only the plan and display-copy handoffs do.
- R3. Wrong in O2's revision rule: "package manifest revision, else handoff id tail". For site handoffs the id tail never matches. The callers' pattern is `/-(\d+)$/` and the site id ends `-c<cycle>-r<revision>` (`siteHandoff`), so `-r2` fails the pattern. The tail only matches plan ids (`-plan-<generation>`). So today a site row takes its revision from the manifest only, and when a dispatch fails before saving, the log records the old revision or `null`. The handoff id holds the dispatched revision. The script should parse `-r<n>` from the id and not read the manifest, which also removes a second source.
- R4. C's objection that deriving breaks synthetic-handoff tests is true but is not a reason to keep the flags. The two tests write `inputs: {}` handoffs (`record-design-step-timing.test.ts`, `design-step-log.test.ts`). Signpost 4a: the fixture follows the producer's shape, so the tests get a handoff shaped like `siteHandoff` output.
- R5. The test-root question in the pitfalls has an answer. `networkArtifactRoot` goes through `resolveInRepo`, and `detectRepoRoot` in `.claude/skills/_shared/libraries/repo-paths/index.ts` takes the root from `CLAUDE_PROJECT_DIR` or the git toplevel of the working directory. It does not read `TAMDOMA_TEST_SPEC_ROOT`. So the seam already exists: run the script with its working directory inside a temp git repo, which is what both workflow callers do (`runBun(..., consumer.root, ...)`). `DESIGN_LOG_PATH` can go without a new seam.

## Fork F951

- R6. Missing pitfall on the stamp. `repair_cycle_id` "carried spec to worker to manifest like `repairs_used`" extends a weak link. I found no script that compares the manifest's `cycle`, `revision` or `repairs_used` to the spec: `check-design-instructions.ts` checks the spec's keys only, and `design-prep.ts` `readPackage` checks types only. The loop bound then rests on a model copying four values. The leaf should have the save check compare those manifest fields to the spec, or have a script write them. This is my P6 and S1, which the merged notes cite but do not turn into a rule.
- R7. Missing case in C's rule: a rebind. `design-prep.ts` carries `repairs_used` verbatim for `kind: 'rebind'` so a rebind spends nothing. The stamp must also be carried verbatim on a rebind, or a rebind in a new walk either spends that walk's repair or clears the old stamp.
- R8. On the open question (a content-only update cycle gives the reviewer one fresh repair): I accept it. Each walk ends in a review, and one bounded repair per walk is the loop the allowance was built for.
- O2 to O5 and the pitfalls list: none.

## Split

- None.
