# Independent territory map B

## Evidence and limits

Read only the assigned brief and INTAKE.md within this chart. No implementation changes. Inspection date: 2026-10-27. Paths below are relative to the framework root unless absolute.

**F1. All six reported failures reproduce independently.** On checkout `b64d897ba5e7cee23fba144a841115f657479e31`, Bun `1.4.4`, the following invocation exited 1 in 29.27 seconds with **35 pass, 6 fail, 164 assertions**:

```sh
bun test --isolate \
  ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts \
  ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts \
  ./.claude/skills/dev-build-emdash/test/content-update.test.ts \
  ./.claude/skills/dev-build-emdash/test/import.test.ts \
  ./.claude/skills/dev-build-emdash/test/build-seed.test.ts \
  ./.claude/skills/dev-build-emdash/test/route-cli.test.ts
```

The failures were four unnamed setup failures, `happy path builds setup and fill seeds`, and `route-cli launch writes launch.json on stubbed success`. Output directly identified USAGE, exit 2, the image count mismatch, and `LIVENESS_HTTP_ERROR` 404 respectively. This map preserves the command and result. No separate log file was written.

**F2. Four failures are two stale write-profile invocations, not four independent product bugs.** The shared content helper omits `--composition-maps` at `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts:66`; import setup omits it at `test/import.test.ts:108`. The three content suites call that helper at `test/content-fix-flow.test.ts:28`, `test/content-update-lock.test.ts:16`, and `test/content-update.test.ts:25`. Both setup paths already supply the maps directory to build-seed (`helpers/content-fixture.ts:78`, `import.test.ts:117`). The CLI requires the flag (`scripts/write-profile.ts:100`) because it runs conversion-fit validation against those maps before writes (`scripts/write-profile.ts:240`). The independent run confirmed all four stop here.

**F3. The fixture now intentionally has two images.** `test/build-seed.test.ts:222` still expects one, while `test/fixture/src/data/pages/home.json:52` declares gallery-1 and gallery-2. Media records are keyed by public source (`scripts/lib/offer-content.ts:106`) and sorted by source (`scripts/lib/offer-content.ts:307`), then written to the media plan (`scripts/build-seed.ts:581`). The run returned two. The second image supports a real same-size image-swap regression (`test/crawl-compare.test.ts:256`), so deleting it would undermine existing coverage.

**F4. The route test's success stub omits a newly required HTTP surface.** `test/route-cli.test.ts:190` supplies setup/auth/manifest/admin responses and defaults to 404 at line 217. The failing test uses it at line 352. Launch now checks the worker's public routes after verified import and before closing the gate (`scripts/launch-core.ts:884`, `:912`). The fixture has no explicit `liveness_routes` (`test/fixture/inputs/deploy.yaml:16` identifies its worker URL), so launch probes `/`. The real checker requires both HTTP 200 and `text/html` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1118`). Returning 200 without the HTML content type would leave the repair red.

**F5. The package lane and the configured leaf gate are separate surfaces.** `package.json:61` defines conversion tests, with content-fixes at line 62 and launch/upgrade/offer-join at lines 214–216. The framework verify commands at lines 177–182 and 221 omit these lanes. `test:emdash-kit` at line 60 targets the Astro kit, not this conversion directory. `akrogon config` on 2026-10-27 reports only `framework:verify:cheap` under `checks`, `merge_checks.verify = akrogon verify --attempt <id>`, and empty `full` and `advisory` arrays. Installed verification selects configured checks and merge checks rather than inferring package lanes (`/home/ivan/.akrogon/releases/f85cc67067752ca0e3d3557cee594ec75093d6ed/src/verify.ts:104`). Therefore, adding a command only to framework core would not make it a leaf check under the currently inspected configuration.

**F6. The provenance mostly holds, with two qualifications.** `git diff 022d40cf1 b64d897ba -- .claude/skills/dev-build-emdash` is empty, so the independently reproduced EmDash sources match both named commits. This checkout's package scripts predate isolation. `git show 022d40cf1:package.json` confirms all five named EmDash scripts gain `--isolate`, so preserve that landing when editing scripts. Inspection of the named commits confirms: `65c9ec983` introduced required maps, `7a10e4153` added gallery-2, and `0af9d2af5` added post-import liveness. The intake's quoted phrase about the Oct 16 break appears in `7a10e4153`'s message, not `86c2df233`'s. The latter still independently confirms repairs of other missing-map call sites. These history details do not alter the three reproduced causes.

## Material forks

**D1. Repair test setup or relax the production CLI contract.** Recommend supplying the existing composition-map directory in the two stale invocations. Making the flag optional would remove required input from the conversion-fit check and widen product behavior for a test-fixture problem. Existing production validation already catches the omission, so add no duplicate validator or fixture orchestration. Evidence: F2 and `test/build-seed.test.ts:50`, which already shows the valid invocation.

**D2. Update the image expectation or change the shared fixture.** Recommend retaining both images and asserting the expected media sources and their relevant metadata in the existing happy-path test. A bare count change is the smallest repair but does not verify the second image's identity. Avoid deriving the whole expected result with the same production helper, which could repeat its bug. Removing gallery-2 would damage the swap regression, while creating a separate one-image fixture adds upkeep without a demonstrated requirement. Evidence: F3 and the existing first-image metadata assertions at `test/build-seed.test.ts:223`.

**D3. Extend the HTTP stub or replace liveness with a dependency stub.** Recommend adding a narrowly matched root GET response with HTML and the correct content type to the existing fetch stub. This keeps the real launch-to-liveness wiring exercised and preserves the existing default 404 for unexpected URLs. Injecting a successful `checkLiveness` result is possible through `scripts/launch-core.ts:366`, but would remove that wiring from this CLI success test. A blanket success response could conceal wrong paths. No production liveness bypass is justified. Evidence: F4. Existing launch-sequence tests cover liveness ordering, gated headers, persisted smoke, and refusal on login redirects (`test/launch-sequence.test.ts:419`, `:443`), so do not duplicate that suite here.

**D4. Restore the baseline only or also close the gate gap.** Baseline-only is a small test repair but leaves the condition that allowed drift. Gating the six files catches these exact regressions but introduces a selected list that future changes can outgrow. Reusing the existing conversion-directory script covers future discovered files without a second inventory, but its reported approximately 25-minute cost is intake evidence, not a timing reproduced by this map. Recommendation: chart baseline restoration as one cohesive leaf, and decide gate ownership explicitly before opening a dependent gate leaf. Do not create a runner, dispatcher, pool, or broad script reorganization. Evidence: F1, F5, and `package.json:61`.

**D5. Which verification boundary should enforce conversion coverage?** Adding conversion to `framework:verify:core` makes it part of manually invoked full framework verification, after cheap succeeds. Adding an explicit akrogon check makes it part of leaf verification under the inspected config. A merge-only choice defers discovery until integration. These are different cost and feedback choices, not interchangeable names for one action. Select the intended boundary and prove invocation and exit propagation there. `run-verify-stages.ts:112` already propagates a failed stage and marks later stages unrun, so reuse that behavior. Evidence: F5 and `.claude/hooks/scripts/run-verify-stages.ts:86`.

## Questions that change the plan

**Q1. Does this chart own preventing future ungated EmDash drift, or only restoring the six baseline failures?** The intake identifies both. Answering this settles whether D4 produces one leaf or a repair leaf followed by a gate leaf. Evidence: INTAKE.md, “Scope” and “Agent findings”; F5.

**Q2. Should the expensive lane block every leaf, only merge, or full framework verification?** The inspected config and package graph differ, and the full-directory runtime has not been independently measured here. Set the intended boundary before accepting a gate change. Evidence: F5 and D5.

**Q3. What appears after setup succeeds?** Four failed beforeAll hooks prevent their real content/import tests from running. No current evidence proves that supplying maps is the only remaining repair needed in those suites. Require their complete rerun, then classify any newly exposed defect by cause and scope instead of treating “six failures” as a permanent ceiling. Evidence: F1, `test/import.test.ts:104`, and `helpers/content-fixture.ts:66` through `:99`.

## Lifetime pitfalls and sufficient proof

**R1. Partial green can hide unexecuted behavior.** A passing profile invocation alone does not prove fill, local runtime, import, or content mutation. Existing fixture setup proceeds through seed, fill, and local startup (`helpers/content-fixture.ts:76`, `:93`, `:99`), and import prepares an export package (`import.test.ts:115` through `:127`). Preserve and run those existing tests after repairing setup. Do not replace them with argument-string checks.

**R2. Shared fixture edits have several consumers.** Keep the two-image fixture intact and repair its stale expectation locally. If a future implementation changes the fixture anyway, its crawl/image consumers become affected proof surfaces. Evidence: F3 and `test/crawl-compare.test.ts:256`.

**R3. Isolation must survive the package edit.** Direct `--isolate` reproduced the failures, while `022d40cf1` supplies isolation to package invocations. Starting an edit from this older root package could accidentally discard that fix. Preserve the landed script behavior instead of reopening global-stub cleanup. Evidence: F6 and `git show --stat 022d40cf1`.

**R4. Gate proof must show actual execution and failure propagation.** A script-name or exact-text assertion cannot prove the selected gate executes the suite. Use the existing command boundary and show one deliberate failure blocks that boundary, then restore it and show success. Do not add a copied test-file inventory or proof machinery. A claim that the whole directory is green requires a whole-directory run at implementation time; this map intentionally ran only the six allowed files. Evidence: F5, D5, and the assigned brief's “Task”.

**A1. Baseline repair acceptance:** existing six-file invocation passes completely after the two missing inputs, stale media expectation, and root HTTP stub are repaired. Keep the existing meaningful assertions and show the before/after result. Any additional exposed failure is reported, not suppressed. This map provides the red baseline in F1.

**A2. Gate acceptance, if selected:** the chosen configured boundary reaches the conversion suite, retains isolation, and exits nonzero when the suite fails. Prefer one invocation of the existing directory script to overlapping conversion and subset runs. Measure the selected lane at that point and record its artifact and runtime. Evidence: `package.json:61`, `:62`, `:214`–`:216` show the overlap; F5 establishes the missing connection.

**A3. Apply the standing test rules without expanding scope.** Read `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, “Standing design lines”. Its cheapest-sufficient-proof and regression rules favor repairing and running the existing real CLI/runtime tests, with no new runner. Its outdated-expectation rule supports removing the false one-image expectation while retaining the test. Its no-copied-inventory rule favors directory discovery. Existing launch tests already cover the consequential liveness refusal, so no duplicate negative suite is needed. Fresh browser or model runs are not justified by these fixture repairs. The standing “Never mock auth” rule is not a reason to extend this task into rewriting existing launch doubles; add no new auth stubs.

Recommended opening: one baseline-repair leaf, grouped by the common stale-test-contract problem. Make the verification-boundary decision explicit. If gate work is included, give it a dependent leaf with its own measurable execution criterion so fixture restoration can be reviewed independently of repository-wide gate cost.
