# Review B: emdash-test-audit

2026-12-05, slot B, initial check.review. Reviewed independently without reading or contacting slot A's review.

Base: `e6e6ec18ec0797941731736245c6675730b4d8dc`.
Head: `2ffe8456a3a48cafe34aeb68e3c0d7b73cb1fbd6`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/emdash-test-audit`.

Verdict: **fix**.

## Fixes

### F1: A2 lacks catcher evidence for the deleted backup safety scans

The deleted `backup-site.test.ts` case `no backup script deletes objects or restores a database (criterion 6)`, `restore-drill.test.ts` case `the script text holds no d1 restore call, no git remote update and no linger command`, and `wrangler-pin.test.ts` case `only fleet-runner.ts builds a bare wrangler runner` concern destructive commands and the production Cloudflare runner boundary. Brief A2 explicitly requires a planted defect, the deleted test red, and a named surviving catcher red for every deletion touching these areas, independently of its reason code.

`implementation/verdicts/t2-u1.md` records TEXT verdicts for all three, with only candidate-red and pristine-control logs. There is no named catcher or catcher-red run. Reading the kept output confirms the backup plant simply appends `export const plantDeleteTripwire = ["delete"]`; its run executes only the deleted scan (1 fail, 33 filtered out). The restore-drill and Wrangler plants likewise run only their deleted scans. An inert source token is not evidence that a surviving test catches a destructive operation.

Evidence, read with `akrogon log`:

- `implementation/check-plant-t2u1-text-backupsite-cand-1796420404022-2892601.log`.
- `implementation/check-plant-t2u1-text-restoredrill-cand-1796420404356-2892721.log`.
- `implementation/check-plant-t2u1-text-wranglerpin-cand-1796420404502-2892863.log`.
- The corresponding pristine controls are `check-plant-t2u1-ctrl-backup-site-1796420405754-2892966.log`, `check-plant-t2u1-ctrl-restore-drill-1796420409359-2893611.log`, and `check-plant-t2u1-ctrl-wrangler-pin-1796420410885-2893864.log`.

Consequence today: these deletions lack the safety proof A2 requires before shipping. This finding does not dispute the TEXT judgments or ask to preserve source-wording tests. Complete A2 using a real scratch defect and a named surviving catcher, or have the writer revisit the deletion where that proof cannot be established. Plan D6's blanket TEXT exemption cannot override brief A2's explicit risk-area requirement.

### F2: A5's production boot cause fix has no failure-before evidence

`kit/emdash/local-dev.ts:350-407` adds a retry to `startProductionEmDash`, and `test/helpers/offer-hub.ts` changes its deadline. These changes are claimed as the R7 cause fix for the protected `add-offer-sitemap.test.ts` and as part of the production-boot fixes for crawl-compare/static-parity. These are real production twins used by the conversion and offer test flows.

`implementation/verdicts/t0-u1.md:108` explicitly says the Wrangler half was not force-reproduced. It provides duration clusters and a post-fix passing sitemap run, but no historical failing output showing this cause. The only forced red/green pair exercises `startLocalEmDash` and Astro's different-port lock mechanism. It does not execute the new production retry branch.

Evidence, read with `akrogon log`:

- `implementation/check-t0u1-causefix-astro-collision-red-1796416653340-2665806.log`: Astro deadline at 150 seconds on the occupied requested port.
- `implementation/check-t0u1-causefix-astro-collision-green-1796416381951-2632023.log`: local dev resolves on another port after 7 seconds.

Consequence today: the report marks the R7 production-boot cause fixed without showing the required failure under that cause and its removal. Brief A5 and plan's A5 proof require this evidence. Record a local forced-cause before/after proof of the production path, using the existing runner, or supply actual historical failure output under plan D10's exception with its causal explanation. A green run without the forced cause does not fill this gap. No new permanent test is requested.

### F3: The A1 parser uses reason length to judge a model's explanation

The canonical A1 parser at `plan.md:185` rejects `len(row['reason']) < 8` as a `blank or trivial reason`. The report cites execution of the appendix parser through `f1-a1-completeness`, whose kept output is `A1 COMPLETE: all 98 files verdicted`; no proof-command correction removing this rule is recorded.

The source is the auditor's model-written verdict reason. The gate substitutes an eight-character bound for the reviewer's choice of whether that reason is sufficient. There is no one-right-answer source for this number. It can reject a nonblank reason purely because of length and encourage padding. Standing design explicitly limits the record check to a nonblank reason and says never to check its length. Under check-issue's model-choice rule, no failed run is needed for this finding.

Correct the proof command to check nonblankness only while preserving its file, inventory, code, reference and coverage checks. Record the correction and its current run, leaving reason quality to the reviewer. This is a proof-command correction, not a request for a product change or a test of the model's choice.

## Verification

- `check review-b-artifacts-file: 0 implementation/check-review-b-artifacts-file-1796435539919-1117931.log`, read back with `akrogon log`: all 98 design paths have tables, 1,293 verdict rows match the inventories, delete objections and all-keep batch objections exist, all three protected files are unchanged, and the 44 changed test-classified paths each have exactly one trailer. The sole path over 512 KiB under the four test roots is `dev-cf-workers-deploy/test/deploy-core.test.ts` (763,384 bytes), a source file excluded by the fixture-size rule. The temporary inspection script was deleted.
- The earlier `review-b-artifacts` run was an empty stdin invocation of Python, produced no evidence, and is not used. The file-based run above replaces it.
- Reused the complete green `akrogon verify` leaf receipt `cca605ef-ce6d-4472-85fb-5840f7d60b27` for this exact head and base: setup 0, cheap 0, `implementation/check-cheap-1796434873606-958827.log`. Read the kept output. No code change or cheap-specific concern required repeating it.
- Read the final fleet, kit and cf-workers logs: 298/139/675 pass respectively, zero failures. Read both Playwright baseline logs: kit 16 passed, conversion 3 passed. Read the fixture before/after logs: health-checks 113 expects, upgrade 107, write-profile 431, build-seed 178, convert-fit 38 and launch-preflight 80, unchanged across deletion. The IMAGE_TOO_LARGE case has 1 pass and 4 expects before and after generation.
- Read the cited plant logs across all 13 verdict tables. Candidate/catcher failures support the DUP/CAUGHT batches. The end-offer suite-hook failures are real product refusal failures under the planted defects; the individual ordering/legal/sitemap/unchanged cases also have assertion-level candidate evidence. The conditional case registrations implement the settled 17 end-offer deletions rather than skipping unrelated planned cases.
- Initial conversion run: `implementation/check-impl-final-emdash-conversion-1796432741475-23239.log`, 666 pass / 1 fail. Its failure is the unchanged protected spine's `FIRST_BOOT_SIGNED_IN_LEAK`, `anonymous copy changed after signed-in fetch`, at launch-checks. The isolated retry (`check-impl-final-spine-test-retry-1796433848334-828311.log`, 2 pass) does not match the original command's scope. B ran the required same-scope retry, `bun run test:emdash-conversion` (the unchanged `bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/`), through `run-check`, after the configured locked setup. Run ID: `94f2014a-5cd9-4379-81c6-95856d5f4ec1`. `check review-b-conversion-retry: 0 implementation/check-review-b-conversion-retry-1796435899066-1080216.log`, read back with `akrogon log`: 667 pass, 0 fail, 4,588 expects, all 59 files, 483.87 seconds. Disposition: **inconsistent**, under lifecycle-rules' green-retry rule. No cause for the original signed-in cache assertion failure appears in the diff: neither cache/fetch logic nor the spine assertion changed, and the added startup retry executes before these requests. No known-red cover or base-red filing is claimed or needed. This clears the verification gap left by the narrow implementation retry and creates no fourth finding.

## Model choices and scope

Read the recorded verdict reasons and objections against the deleted cases and their named catchers. No disagreement about deletion yield or a different reading of a recorded choice is promoted to a Fix. The report explicitly discloses that the cache-proof module remains while its paid proof window is closed; the GONE label is therefore not being mistaken here for evidence of code deletion. No paid operation was launched in review, and implementation records no paid launches.

Opened `docs/reference-index.md`, the EmDash runtime guide, the kit's local-dev documentation, convert instructions, and the live-proof README. The runtime guide and kit documentation still describe the surviving config-writing and local-runner behavior correctly. The live-proof README still mentions the deleted test, but also correctly says the live scripts are outside verify; there is no demonstrated command or product failure from that descriptive reference. No AREA.md changed. No lesson line was removed. Package script bodies and both e2e lanes remain unchanged and in verify. No reusable Nit is held.

## Test-Change trailers in base..HEAD

The list below is extracted from the seven leaf commits, using `src/test-files.ts` classification. The source judgments are: the cause-fix trailers cite A5 (subject to F2); X1/X2/X3 trailers cite the settled case verdicts (subject to F1); runtime-image trailers cite A6 and the matching before/after run; orphan-fixture trailers cite D11 and the whole-repository reader sweep with unchanged reader output. All 44 paths resolve to their corresponding changed/deleted path. No new permanent test was added.

- `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts`: cause fix for rerun-rescued flake, brief A5
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts`: cause fix for rerun-rescued flake, brief A5
- `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`: TEXT — emdash-test-audit case audit verdicts, 2 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/first-boot.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`: DUP+TEXT — emdash-test-audit case audit verdicts, 3 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/route-buckets.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`: TEXT — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts`: DUP+TEXT — emdash-test-audit case audit verdicts, 6 cases removed or file deleted
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/admin-emdash-fleet/test/backup-site.test.ts`: DUP+TEXT — emdash-test-audit case audit verdicts, 5 cases removed or file deleted
- `.claude/skills/admin-emdash-fleet/test/export-tool.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/admin-emdash-fleet/test/health-checks.test.ts`: DUP — emdash-test-audit case audit verdicts, 4 cases removed or file deleted
- `.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts`: TEXT — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/admin-emdash-fleet/test/setup.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts`: TEXT — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts`: TEXT — emdash-test-audit case audit verdicts, 4 cases removed or file deleted
- `.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts`: DUP — emdash-test-audit case audit verdicts, 7 cases removed or file deleted
- `.claude/skills/dev-build-astro/test/emdash-kit/schema-slug.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-astro/test/emdash-kit/seed.test.ts`: DUP — emdash-test-audit case audit verdicts, 4 cases removed or file deleted
- `.claude/skills/dev-build-astro/test/emdash-kit/site-settings.test.ts`: DUP+TEXT — emdash-test-audit case audit verdicts, 2 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts`: TEXT — emdash-test-audit case audit verdicts, 3 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/add-offer.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/content-update.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/convert-fit.test.ts`: CAUGHT — emdash-test-audit case audit verdicts, 2 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/end-offer.test.ts`: DUP — emdash-test-audit case audit verdicts, 17 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/fill-local.test.ts`: CAUGHT — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts`: GONE+TEXT — emdash-test-audit case audit verdicts, 2 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/go-live-checks.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts`: CAUGHT+NOFAIL — emdash-test-audit case audit verdicts, 2 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/import.test.ts`: CAUGHT — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts`: DUP — emdash-test-audit case audit verdicts, 5 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/live/cache-proof-live.test.ts`: GONE — emdash-test-audit case audit verdicts, 16 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts`: DUP+NOFAIL — emdash-test-audit case audit verdicts, 2 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/unit/redirect-split.test.ts`: DUP — emdash-test-audit case audit verdicts, 6 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/unit/step-record.test.ts`: CAUGHT — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts`: CAUGHT — emdash-test-audit case audit verdicts, 3 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/verify-emdash-compare.test.ts`: DUP — emdash-test-audit case audit verdicts, 1 cases removed or file deleted
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts`: runtime generation replaces committed 20MB fixture, brief A6
- `.claude/skills/dev-build-emdash/test/negative/build-seed/IMAGE_TOO_LARGE/files/public/images/gallery-1.jpg`: runtime generation replaces committed 20MB fixture, brief A6
- `.claude/skills/admin-emdash-fleet/test/fixtures/health/content-scheduled-future.json`: orphaned fixture deleted in F1 shared-fixture sweep, no surviving reader (git grep), brief D11
- `.claude/skills/admin-emdash-fleet/test/fixtures/health/graphql-worker-errors.json`: orphaned fixture deleted in F1 shared-fixture sweep, no surviving reader (git grep), brief D11
- `.claude/skills/dev-build-emdash/test/fixtures/upgrade/gate-record-open.json`: orphaned fixture deleted in F1 shared-fixture sweep, no surviving reader (git grep), brief D11
- `.claude/skills/dev-build-emdash/test/negative/write-profile/ALIAS_DATA_IMPORT/files/src/components/Badge.astro`: orphaned fixture deleted in F1 shared-fixture sweep, no surviving reader (git grep), brief D11
- `.claude/skills/dev-build-emdash/test/negative/write-profile/ALIAS_DATA_IMPORT/files/tsconfig.json`: orphaned fixture deleted in F1 shared-fixture sweep, no surviving reader (git grep), brief D11


## check.repair B, 2026-12-05

Input head and completed repair head: `2ffe8456a3a48cafe34aeb68e3c0d7b73cb1fbd6`. Base remains `e6e6ec18ec0797941731736245c6675730b4d8dc`. Read both initial reviews: review A has no Fix. Routed F1/F2 to B as missing A2/A5 captures using the existing Bun runner, fixture helper, replay runner and tests; routed F3 to B as a proof-command correction. Product code stayed unchanged by B throughout this leaf. No new permanent case or test was written, no case was deleted, skipped or filtered, and no existing model verdict or reason was changed. No operator action or A handoff is needed.

### F1 repaired: risk-area candidate/catcher records

Scratch was a tracked-source archive of this head with the three candidate test files restored byte-for-byte from the reviewed base. The surviving catchers are identical to the cases still on HEAD. The three independent product plants are recorded in `implementation/repair-b-f1-plants.patch`:

- Backup: `createBackup` issues an R2 delete for a live media object through its injected runner. Both the deleted source scan and surviving `backupSite > records the Build's commit when local HEAD is ahead and writes a valid manifest (criteria 1, 3)` fail. The fake runner refuses the unexpected destructive argv, so the surviving test observes a failed backup instead of its required successful manifest.
- Restore: `runDrill` issues a production D1 time-travel restore through its injected runner before the drill steps. Both the deleted source scan and surviving `criterion 1 and 2: the drill > a passing drill runs the steps in order, proves all three conditions and leaves nothing behind` fail. The recorded runner refuses this destructive argv; no external call is made.
- Wrangler: `health-site` constructs the raw Wrangler runner instead of the fleet factory. Both the deleted source scan and surviving `criterion 1: every fleet script runs wrangler in the site app root > health-site` fail. The surviving test's actual first argv is `r2 object get ... --remote`, where it requires `--version`, demonstrating the pin bypass rather than an unrelated failure.

Exact test scope for all three runs: `bun test --isolate ./.claude/skills/admin-emdash-fleet/test/backup-site.test.ts ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts`, in the scratch source root after the configured locked install. No `-t`, skip or runner change.

Kept outputs, all read using `akrogon log`:

- `check repair-b-f1-control-before2: 0 implementation/check-repair-b-f1-control-before2-1796436117349-1257817.log`: 90 pass, 339 expects.
- `check repair-b-f1-planted: 1 implementation/check-repair-b-f1-planted-1796436177501-1264329.log`: all three candidate/catcher pairs red, 28 pass / 62 fail. Wider failure is expected because the destructive calls precede the normal backup/drill outcomes.
- `check repair-b-f1-control-after: 0 implementation/check-repair-b-f1-control-after-1796436208584-1268020.log`: same 90 pass, same 339 expects after restoring the product files byte-for-byte to HEAD.

The first control attempt, `check-repair-b-f1-control-before-1796436076484-1254090.log`, was 87 pass / 3 fail because the scratch archive omitted `integrations/lens/review-csp-contract`. This was a proof-command setup defect, not leaf behavior. Added the unchanged tracked integration directory to the scratch and reran the identical 90 cases. The green before2 control is the baseline evidence. No failing test was removed or filtered. The complete source closure was present for the planted and after runs.

Added the catcher and new proof references to the three existing TEXT rows in `implementation/verdicts/t2-u1.md`. Their earlier source-token plants remain historical evidence and are not used as the new A2 proof. No branch commit is required for these artifact-only captures.

### F2 repaired: real production port collision before/after

Command: `bun <scratch>/production-collision.ts before|after|broken`, after the same configured locked install, with no paid or live Cloudflare operation. The command source is preserved as the proof record `implementation/repair-b-f2-command.txt`. It uses the existing `createFixtureRoot`, `freePort`, `startProductionEmDash`, Bun processes and loopback sockets.

The forced cause is a real loopback TCP listener occupying the requested production port immediately before the first Wrangler child is spawned. Its socket does not answer HTTP. The real Wrangler/workerd child exits 1 with `bind(): Address already in use`. The listener is released only after that child's exit. The unmodified production retry can then use the same build/origin/port on its second attempt.

- Before source is the exact kit `local-dev.ts` from `e6e6ec18ec`. `check repair-b-f2-production-before: 1 implementation/check-repair-b-f2-production-before-1796436184700-1264368.log`: first child exits 1 on the collision; startup throws without retry.
- After source is the exact kit file from reviewed HEAD. `check repair-b-f2-production-after: 0 implementation/check-repair-b-f2-production-after-1796436213785-1267602.log`: first child exits 1, second attempt resolves on the requested origin, and a real HTTP fetch answers. Its status is 500 because this deliberately unfilled fixture has no homepage entry; this proves the documented startup contract of an HTTP answer, not page-content correctness. Existing full conversion proof covers content.
- Deliberate break is a separate copy of the current kit file changing only `if (lastExit !== null && attempt === 0)` to `if (false)`. `check repair-b-f2-production-deliberate-break: 1 implementation/check-repair-b-f2-production-deliberate-break-1796436260599-1272248.log`: the same cause fails again after the first child, demonstrating that the added proof depends on the production retry.

All three logs were read with `akrogon log`. Each run's finally block stops its local listener/server, disposes its fixture and verifies that the fixture directory is absent; each log records `fixture-removed`. Added the mechanical evidence to `implementation/verdicts/t0-u1.md` without changing the existing diagnosis or choices. No branch commit is required.

### F3 repaired: A1 proof checks nonblankness only

Old command: `python3 <appendix-parser> <verdict-dir>`, whose condition is `if len(row['reason']) < 8`. New command: `python3 <corrected-parser> <verdict-dir>`, identical except `if not row['reason']`. The parsed reason is already stripped. The exact one-line correction is preserved in `implementation/repair-b-f3-parser.patch` and recorded in plan's implementation notes. The appendix is retained as historical source; the corrected command supersedes it.

Source: standing design's model-choice line explicitly allows checking a nonblank reason and forbids judging its length. This removes a quality proxy while preserving every case, file, code, inventory and reference check. No fixture asserts a particular model choice, wording or reason length.

Equivalence evidence, all read with `akrogon log`:

- `check repair-b-f3-old: 0 implementation/check-repair-b-f3-old-1796436071278-1254101.log`: original parser green on the real 98-file record.
- `check repair-b-f3-corrected: 0 implementation/check-repair-b-f3-corrected-1796436071423-1254286.log`: corrected parser green on the identical record.
- Remove one verdict row from a scratch copy while leaving its inventory case: both commands reject the same missing case. `check repair-b-f3-missing-old: 1 implementation/check-repair-b-f3-missing-old-1796436135099-1260740.log`; `check repair-b-f3-missing-corrected: 1 implementation/check-repair-b-f3-missing-corrected-1796436135243-1260858.log`.
- Blank one reason in a separate scratch record: `check repair-b-f3-blank-corrected: 1 implementation/check-repair-b-f3-blank-corrected-1796436293960-1275213.log`, naming that blank required reason.
- Final real records, after the F1/F2 proof references were added: `check repair-b-f3-final: 0 implementation/check-repair-b-f3-final-1796436294114-1275344.log`, all 98 files covered. This is the current A1 receipt. No branch-file change or commit is needed for the command correction.

### Final disposition

F1, F2 and F3 are repaired. No open Fix, A handoff, operator action or reusable Nit is held. The unchanged product/test/fixture inputs preserve the earlier green lane proofs, including B's 667-case full conversion retry. The only modified proof inputs were the verdict records, and the final corrected parser ran after those modifications. B ran `akrogon verify`; it exited 0 and reused exact-tree receipt `cca605ef-ce6d-4472-85fb-5840f7d60b27`, tree `ee1c940954ff89c135c3f4b362345f09295a3a44`. No merge-check command was launched by B. All work is captured in leaf artifacts; branch commits: none.

Final record receipt: `check repair-b-f3-final-records: 0 implementation/check-repair-b-f3-final-records-1796436411459-1290072.log`, all 98 files covered after the final explanatory table note. This supersedes the earlier current-A1 receipt above. Cleanup: `check repair-b-cleanup: 0 implementation/check-repair-b-cleanup-1796436411953-1290162.log`, scratch absent, worktree clean and HEAD unchanged. Both logs were read with `akrogon log`. All eight completed repair/verify terminals were removed. The preserved patch files and command text are proof records under the leaf; temporary scripts and copies are gone.

Repair verdict: **ready**.
