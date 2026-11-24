# Slot B review

Verdict: **fix**. Reviewed `79ddb36cf274e794dc52a7617dc735103143c688` to `a792e7f68fae9b36e548dbf983fa067c88813b0b`.

## Fixes

### F1. The first page-assembly build runs before CSP includes the delivered fonts

The Astro prep routes run setup before font setup (`.claude/skills/dev-build-astro/SKILL.md:257` and `:266`). Setup runs the writer, and font setup then copies the design note to the project or offer path (`subroutines/phases/font-setup.md:61` and `:76`). The local business blueprint enters `page-assembly-finalize` before forms declaration and binds `forms_path` only on the later `development-build-verify` (`.claude/workspaces/website/blueprints/local-business-website.md:219`). The first route runs both build-verify and post-build-gate (`SKILL.md:299`), so the compile at `subroutines/phases/build-verify.md:135` is skipped and the freshness check at `subroutines/phases/post-build-gate.md:182` blocks on a font note the earlier compile could not discover. The new-site prep path with a supplied note is also documented and exercised by `.claude/workflow/scripts/run-context-acceptance.ts:747`.

I reproduced the order using the committed hosted-kit note, the base and head CLIs, and the production build-origin hook over a scratch build. The base setup compile with the design note granted `use.typekit.net` and freshness exited 0. The head setup compile ran before the copy, omitted the origin, and freshness exited 1 with `CSP_STALE reason=contributions_changed`. Running the head writer after the copy grants the origin with no font flag. The normal first build needs to compile after font delivery, including on the route that precedes forms declaration. This hits criterion 1 through the D6 setup/build-verify integration. The leaf's compiler and spine tests place the note before compiling and miss this order.

Evidence: `check review-b-csp-build-order-proof: 0 implementation/check-review-b-csp-build-order-proof-1795356661375-139796.log`. The harness asserts the expected exits. The first two diagnostic attempts did not reach the scenario because of stdin handling and an incorrect hook import. Only the completed proof is cited.

### F2. A successful Worker policy refresh blocks the next EmDash conversion rerun

The writer now writes the copied policy at `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:782`. The converter also copies it and tracks its bytes in `.emdash/written-hashes.json` (`.claude/skills/dev-build-emdash/scripts/write-profile.ts:388` and `:569`). Its supported rerun checks that ledger and rejects the change (`scripts/lib/convert-fit.ts:915`). A successful compile after a font change therefore causes the converter to reject its own generated policy as a manual edit. This breaks the design's shared ownership of the EmDash copy and the conversion rerun covered by criterion 4. The existing rerun test leaves the policy untouched between conversions.

I ran the real conversion on its committed project fixture, added the hosted-kit note, and ran the base compile to the root policy only. Conversion fit returned no findings. The new writer wrote the two equal copies, after which a real `write-profile.ts` rerun exited 1 with `CONVERT_UNFIT` and `GENERATED_FILE_CHANGED src/emdash/csp-policy.json`. The converter needs to accept a writer refresh while retaining its check for unrelated generated-file changes.

Evidence: `check review-b-csp-conversion-rerun: 0 implementation/check-review-b-csp-conversion-rerun-1795356759082-412933.log`. The harness asserts the rerun exits 1.

## Verification

- Configured `cheap` check green on the reviewed SHA. Read verify receipt `21ea06b6-7be5-43af-a8c8-473502a9e904` and `implementation/check-cheap-1795356233985-3948179.log`. No reason to rerun it in review.
- `bun run test:csp-spine` passed 20 tests in `implementation/check-impl-csp-spine-1795355670228-3195325.log`. Compiler-only proof passed 36 in `implementation/check-impl-csp-compiler-1795355663833-3192161.log`. The exact planned five-file batch passed all 90 in `implementation/check-review-b-csp-batch-1795356487201-13325.log`. The blueprint test is included.
- The targeted planned go-live remedy selection passed 9 in `implementation/check-review-b-deploy-remedy-1795356488070-14448.log`. The full `deploy-core.test.ts` passed 467 using the planned timeout in `implementation/check-review-b-deploy-core-1795356605796-13314.log`.
- `write-profile.test.ts` passed 55 using the original planned command in `implementation/check-review-b-write-profile-1795356575664-14893.log`. The implementation's longer-timeout runs kept the same files and case counts. The original commands are now green on this head, so the timeout substitution is unnecessary as proof. The two earlier `write-profile` runs were inconsistent. They timed out on different cases. The planning remedy failure was at its removed-flag assertions, and the phase-split failure was at the retired binding.
- The tracked-source flag sweep found no live caller. The remaining hits are in historic issue artifacts, CLI rejection code and assertions. The five blueprint phase input maps carry forms and analytics without the font key. The changed CSP guide and route docs resolve through the skill's index. No `AREA.md` changed. The route behavior gap is in F1.
- `grants: []`. No paid launches or live proofs. The local proof commands have completed check receipts.

## Test-Change trailers

Listed from `origin/main..HEAD`. All trailers are on `0058d6a77c`. The installed path rule matches the ten files in test or fixture paths. The blueprint fixture helper has an extra trailer and also has a cited source.

| Trailer path | Source and judgment |
| --- | --- |
| `.claude/hooks/tests/csp-compiler.test.ts` | Criteria 1–2 and D7 require discovered notes, fixed outputs and explicit removed-flag rejection. Existing font expectations still run. |
| `.claude/hooks/tests/csp-headers-freshness.test.ts` | D5 requires a font-only note to count as an input. Criteria 2 and 4 require removing obsolete output flags from the writer helper. |
| `.claude/hooks/tests/csp-headers-region.test.ts` | Criteria 2 and 4. Only the writer invocation changes. |
| `.claude/hooks/tests/csp-spine.test.ts` | Criteria 1–2 and D7. The same font note is discovered and the worker assertion now uses the writer's copy directly. |
| `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts` | Criteria 1–3 and D7. The same fixture input moves to the project path before the flag-free compile. The live script was reviewed as a caller. |
| `.claude/hooks/tests/blueprint-phase-split.test.ts` | Criterion 3 and D8 reverse the old build-verify font-binding expectation while preserving the forms and analytics bindings in the landing assertion. The current five affected phase definitions were checked directly. |
| `.claude/hooks/tests/csp-build-materialization.test.ts` | Criteria 2–3 and D6 replace the old literal flag requirements with the fixed file paths and flag absence. |
| `.claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts` | Criteria 2–3. Keeps the forms input and drops writer output flags. |
| `.claude/skills/dev-build-emdash/test/write-profile.test.ts` | Criteria 2 and 4. Keeps the conversion and policy assertions, with the writer's fixed paths. |
| `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | Criterion 3 explicitly adds the three removed-flag absence assertions to the go-live remedy. |
| `.claude/workflow/scripts/lib/blueprint-fixture.ts` | Criterion 3 and D6. The helper already seeds project and offer notes and now takes the writer's fixed paths. |

## 2026-11-22 check.repair

Reviewed head: `a792e7f68f`. Repair head: `993c9d5bd`.

- **F1** `993c9d5bd` moves the documented compile from scaffolding to the production build step, after font setup. The shared build phase runs it on the first page-assembly build without a forms manifest. The later route still binds forms and the default build uses the same setup command. Before, the compile required both an existing policy and a forms binding. The original order produced `CSP_STALE` in `implementation/check-review-b-csp-build-order-proof-1795356661375-139796.log`. With the repaired order, both CSP directives in built `_headers` contain `https://use.typekit.net` and freshness exits 0. Evidence: `check repair-b-f1-build-order: 0 implementation/check-repair-b-f1-build-order-1795357086098-672556.log`.
- **F2** `8051cacb72` adds the regression from the real conversion, CSP writer refresh, and conversion rerun. `8f542b3a1b` accepts a changed Worker policy when its hash matches the project policy. The drift check still checks the original ledger hash and reports divergent outputs. The completed red reproduction fails only on the conversion rerun's `GENERATED_FILE_CHANGED src/emdash/csp-policy.json`. Evidence: `check repair-b-f2-red-final: 1 implementation/check-repair-b-f2-red-final-1795357153199-717828.log`. Earlier attempts also hit the global fixture cleanup timeout. The reproduction cleans up its own fixture inside its test deadline and the red run above has no cleanup failure.

### Proofs on the repaired inputs

- `check repair-b-csp-batch-head: 0 implementation/check-repair-b-csp-batch-head-1795357293050-864033.log` — 90 passed in the planned five-file command.
- `check repair-b-launch-preflight: 0 implementation/check-repair-b-launch-preflight-1795357186831-761632.log` — 13 passed at the other caller of conversion fit.
- Retained the prior CSP spine and deploy proofs after tracing their inputs. The compiler, spine files and deploy inputs did not change during repair.
- No paid or live proofs. The forms declaration gate still requires `forms_path` on the later build-verify route.
- The planned write-profile command passed the F2 regression in both completed runs. The remaining failures shifted from 14 cases with the first run's shared cleanup timeouts and follow-on missing fixture file to a single cleanup timeout on an unrelated layout test in the exact retry. Evidence: `check repair-b-write-profile: 1 implementation/check-repair-b-write-profile-1795357453635-764331.log` (42/14) and `check repair-b-write-profile-retry: 1 implementation/check-repair-b-write-profile-retry-1795357650066-1044743.log` (55/1). The suite had the same cleanup symptoms on the reviewed head before repair. The isolated scratch rerun uses the same Bun executable, test arguments, case selection, and checkout. It puts only the fixture scratch directory on tmpfs, instead of the default disk-backed run root.
- The same 56 write-profile cases passed in 31 seconds with isolated tmpfs scratch, including F2 and the existing generated-file edit rejection. Evidence: `check repair-b-write-profile-tmpfs: 0 implementation/check-repair-b-write-profile-tmpfs-1795357687567-1210920.log`. The wrapper cleaned the scratch directory on exit. No Bun arguments or timeout settings changed.
- The first configured verify caught the initial repair making `forms_path` optional at admission on the later route. Evidence: `verify cheap: 1 implementation/check-cheap-1795357714356-1224235.log`. The shared build procedure runs later in page assembly, whose own receiving manifest already permits the missing forms path. Restored the existing required field on the shared procedure's receiving manifest. The actual resolver reports false for the first route and true for the later route in `check repair-b-forms-route-proof: 0 implementation/check-repair-b-forms-route-proof-1795357811828-1273063.log`. The dedicated-route handoff test passes in `check repair-b-forms-contract-final: 0 implementation/check-repair-b-forms-contract-final-1795357812200-1273012.log`.
- Re-ran the planned five-file CSP and blueprint command on final head `993c9d5bd`. All 90 passed. Evidence: `check repair-b-csp-batch-contract: 0 implementation/check-repair-b-csp-batch-contract-1795357820890-1278166.log`.
- Final `akrogon verify` is green on `993c9d5bd73f621c7b2c1ca648574efd49278107`, receipt `09fb6068-7318-4784-9921-a72390a94f6e`. Evidence: `verify cheap: 0 implementation/check-cheap-1795357893547-1279838.log`. Both fixes are closed for this pass.

## 2026-11-22 check.repair after red merge

Merge run `8304ac6a-2799-4235-998c-b5024f349a01` rejected top `993c9d5bd73f621c7b2c1ca648574efd49278107`. Its verify receipt records patch base `79ddb36cf274e794dc52a7617dc735103143c688`. The merge exit has no attached base verdict or gate refusal. `bun run framework:verify` exited 1. Read `implementation/check-verify-1795359034111-1783009.log` with `akrogon log`, including both named failures and the nested remote-image result. The earlier completed merge run `1f854bee-85ac-4aee-a087-0ab305a73de3` on that exact base had a green command and both named tests passed.

- **M1. Dilutor liveness.** The loopback fixture saw an extra `/` alongside its expected `/shared`. The branch leaves the probe, test server and suite configuration untouched. `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` passed all 24 on the same top. Evidence `check merge-red-dilutor-head: 0 implementation/check-merge-red-dilutor-head-1795359113237-2652787.log`.
- **M2. Effort receipt export.** The whole-tree fixture copy got `ENOENT` on the temporary renderer `1.99.9`, which the concurrent site-design test creates and removes under the source tree. The branch leaves both tests, the copier and runner configuration untouched. The same missing renderer path appears in the earlier unrelated merge run `5b6721b9-1833-47c0-9042-53e33ff4b320`. `bun test --timeout=30000 --isolate ./.claude/hooks/tests/effort-guard-export.test.ts` passed on the rejected top. Evidence `check merge-red-effort-head: 0 implementation/check-merge-red-effort-head-1795359167430-2653364.log`.
- **M3. Remote-image diagnostic.** The offline fixture reported a Shopify CDN CONNECT in the nested stage. The same diagnostic appears in the exact base run's kept log, and the merge receipt lists only M1 and M2 as failed units. The branch leaves the image kit, proxy and fixture unchanged. `node .claude/skills/dev-build-astro/test/remote-image/run.js` passed all assertions on the rejected top and recorded zero network attempts. Evidence `check merge-red-remote-image-head: 0 implementation/check-merge-red-remote-image-head-1795359183161-2652696.log`.

The isolated reruns cleared the observed failures and the diff has no plausible cause for either blocking failure. The original leaf proof and checks still apply to this unchanged top. Return to merge at the rejected top. The land run owns the full suite.

## 2026-11-22 check.repair after the second red merge

Merge run `0b8abc30-3c7d-4e87-85e7-da3441986f30` ran `bun run framework:verify` on top `993c9d5bd73f621c7b2c1ca648574efd49278107` against patch base `79ddb36cf274e794dc52a7617dc735103143c688`. It exited 1. Read `implementation/check-verify-1795360365486-3309461.log` with `akrogon log`. No base verdict or refusal was attached to this exit.

The two named failures from `8304ac6a-2799-4235-998c-b5024f349a01` passed in the second merge run. Its six failing units are different. All six passed in the focused reruns on the same top below. The earlier whole-green run `1f854bee-85ac-4aee-a087-0ab305a73de3` on the exact base shows the same units completing and passing.

- **M4. Fixture recorder.** The co-attributed findings repair and the chrome-only recorder case timed out at the 30s limit. The recorder, test hooks and fixture data have no leaf changes. Both isolated cases passed in 13.32s. Evidence `check merge2-recorder-head: 0 implementation/check-merge2-recorder-head-1795360501519-24791.log`.
- **M5. EmDash cache response.** The unnamed EmDash kit failure was a fixture hook timeout in `cache-response.test.ts`. The test, fixture installer and middleware kit are unchanged. All three cases passed in 6.94s. Evidence `check merge2-emdash-head: 0 implementation/check-merge2-emdash-head-1795360487947-19259.log`.
- **M6. History-free consumer.** Its nested satellite-content proof timed out at the 300s limit. The test, consumer wrapper and satellite-content suite are unchanged. The named case passed in 81.97s. Evidence `check merge2-history-free-head: 0 implementation/check-merge2-history-free-head-1795360627827-4180514.log`.
- **M7. Recorded satellite audit.** The replay worker exited before producing a result at its 75s deadline. Its input recordings, fixture runner and tools-under-test are unchanged. The named replay passed in 43.92s. Evidence `check merge2-chain-head: 0 implementation/check-merge2-chain-head-1795360545633-38606.log`.
- **M8. Variant review.** Its `review-variants.mjs --self-test` returned a browser-already-running error in `two-variants` and `playback-corrupt`. The self-test, browser wrapper and review fixtures are unchanged. All 22 cases passed, including both rejected cases. Evidence `check merge2-variant-head: 0 implementation/check-merge2-variant-head-1795360480727-4180640.log`.

The remote-image CONNECT diagnostic (M3) recurred in nested output. It is outside the blocking units of both merge receipts, appears in the exact base log, and its isolated pass from the prior review still applies. The six new failures are inconsistent with the focused reruns. No named blocker repeated, no uncovered main red remains, and no code or test changed during this pass. Return the leaf to merge on the same top. The isolated results do not replace the full merge suite.

## 2026-11-22 check.repair after the third red merge

Merge run `3a348743-fa67-402a-9250-40a60e624957` ran `bun run framework:verify` on top `c3076ba44cee7f10266aaee590129f45f53316b5` against patch base `89f8eb7d5f9d8984545425ed45d5b048daf37918`. It exited 1. Read `implementation/check-verify-1795374973091-1811687.log` with `akrogon log`. No refusal was attached. Base verdict `8c7c8a77-bb15-4867-ada8-556169d358a8` completed with exit 0 on the recorded base. Its kept log `implementation/check-verify-1795375583618-2985253.log` shows the history-free consumer test passing in 249.24 seconds.

- **M6. History-free consumer.** The sole recorded failure was `a consumer repo with no framework objects > test:satellite-content exits 0`. Bun reports the 300-second test timeout. The nested output was still reporting passing cases and has no completed failure from the satellite-content suite. The same title timed out on the earlier top. Under the current red-merge rule a timeout does not count as a repeated named failure. `git range-diff 79ddb36cf2..993c9d5bd 89f8eb7d5f..c3076ba44c` shows all five leaf commits patch-equivalent after rebase. The leaf changes neither the consumer test, satellite-content suite, nor verify runner. `bun test --timeout=30000 --isolate -t 'test:satellite-content exits 0' ./.claude/hooks/tests/verify-history-free.test.ts` passed on the rejected top in 50.78 seconds. Evidence `check merge3-history-free-head: 0 implementation/check-merge3-history-free-head-1795375692124-4031837.log`. The result is inconsistent. Neither receipt traces this timeout to the leaf or to a specific defect in the suite. Current `origin/main` at `b9c7bef498` independently fixes a shared baseline lock in that suite, but the rejected log does not establish that lock caused this timeout.
- **M3. Remote-image diagnostic.** The Shopify CONNECT assertion again appears in both head and base logs. Both nested stages continued and the assertion is absent from the blocking units in the receipt. The image path remains outside the leaf diff.

Return the clean leaf to merge on the recorded top. No code changes or handoff are required. The full merge verification stays with the land run.

## 2026-11-22 check.repair after the fourth red merge

Merge run `09c2e6cb-a831-4b6f-a1a4-cf70b0014575` ran `bun run framework:verify` on top `475a875650593620b53cb0e106c238215a2f5744` against patch base `cfc6951fa73c09d3763e600ef9f8ea448dea32c4`. It exited 1. No refusal was attached. Read `implementation/check-verify-1795379038056-746920.log` with `akrogon log`.

Base verdict `577683ce-685a-4def-b186-e730801292a7` completed with exit 0 on that exact base. Its kept log `check-verify-1795378272089-3640250.log` (recorded under `review-edit-guards`) explicitly shows all 27 failed titles passing. `git range-diff 89f8eb7d5f..c3076ba44c cfc6951fa7..475a875650` shows all five leaf commits patch-equivalent. The only match with a prior rejected title on this leaf is M6, which again reported its 300-second timeout. The rebase changed the top, and the current repeated-failure rule also excludes timeouts.

- **M9. Deploy checks.** The 22 failed titles divide into the real Astro noindex build (30s timeout) and 21 capture cases that could not open a context on the shared browser. The leaf changes only the go-live CSP remedy and assertions in those deploy files. The noindex fixture, browser setup, capture implementation and capture assertions are outside that diff. The log does not identify what closed the browser.
- **M10. Fixture recorder.** The three named cases timed out at 30s with null child exit codes. The recorder, fixtures and test file are outside the leaf diff.
- **M11. Recorded satellite audit.** The one-byte chrome mutation reached a null replay worker exit at the 12s deadline. Its runner, test and recordings are outside the diff.
- **M6. History-free consumer.** The nested suite failed to finish before the 300s limit. The consumer fixture builder, suite and runner are outside the diff.
- **M3. Remote-image diagnostic.** The nested Shopify CONNECT assertion appears in both head and base logs and in neither receipt's blocking units. Its earlier focused pass remains applicable to the unchanged image path.

The focused checks queued behind the active `walk-gates-carry-phase` land run before starting.

- The M9 rerun used the deploy runner's 30s timeout and `--parallel=3` with only `deploy-core.test.ts` and the noindex and capture case filter. All 25 selected cases passed in 16.42s. The kept log includes a pass for each of the 22 deploy failures. Evidence `check merge4-deploy-head: 0 implementation/check-merge4-deploy-head-1795379808468-2101574.log`.
- After a second land run took the lock, the remaining three focused commands ran serially under one check admission with their original args and separate exit statuses. M10's three recorder cases passed in 10.37s, M11's one-byte mutation case passed in 4.85s, and M6's history-free consumer passed in 91.50s. Evidence `check merge4-remaining-head: 0 implementation/check-merge4-remaining-head-1795380510070-3434551.log`.

All 27 failed titles passed in these focused reruns. The failures are inconsistent with the base and the focused results. The logs do not trace them to a specific defect on main or to the leaf changes. Return the clean leaf to merge on the same top with no repair commit or handoff. The full merge check remains pending.

## 2026-11-22 check.repair after the fifth red merge

Merge run `543d4c83-9386-4997-89f9-f84adf4dac59` ran `bun run framework:verify` on top `a24e9774efdef48410e451381d5cca605d194b72` against patch base `f0c8cf52def548f077d07e3b7b742e551b37d362`. It exited 1. No base verdict or refusal was attached. Read `implementation/check-verify-1795384822009-3029059.log` with `akrogon log`. The range-diff from the prior base and top (`cfc6951fa7..475a875650`) to this base and top matched all five patches. Neither failing test file nor its runner changed in the leaf.

- **M12. Scratch writer isolation.** The cast-draft-changelog case hit `ENOENT` when the watcher rescanned `/run/user/1000/pm-32c3c29e/w-xFo3U4`. The next six cases failed to create directories under the same runtime link. Earlier merge run `01606647-6c85-42bf-919d-b9a6b574041e` on the pages-public-liveness branch shows the same cast-draft-changelog rescan error followed by missing-parent errors. Neither log identifies what removed the path. The focused `bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests/scratch-writer-isolation.test.ts` passed all eight cases in 4.43 seconds, including all seven that failed at land.
- **M13. Satellite capture plan.** The missing-recording case hit its 15-second deadline with one child still running. Run `7e776788-b302-452b-9656-b14d9d07744a` on the runner-names-unbound-route branch shows the same deadline. The fixture uses local tools and stubs. The focused `bun test --isolate -t 'capture starts live collection when a matching state has a missing recording' ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts` passed in 3.36 seconds on the rejected top.

Both commands ran under one admission and recorded their own exit codes in `implementation/check-merge5-focused-head-1795385523875-461859.log`. All eight failed titles passed on the rejected top. Classify both groups as inconsistent. The logs show no causal link to the CSP patch and do not establish a specific defect on main. Return the clean top to merge.
