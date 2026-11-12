# Review B: renderer-address-binding

Date: 2026-11-11. Phase: check.review, initial blind review.
Base: `1a3c6108f2fce656983bcc85e29f1a0dca5fc876`.
Reviewed head: `718a0021c6d1def9ce24ce30290d2e26dd572313`.
Verdict: **fix**.

## F1 — Fix: provider root URLs are rewritten as site-owned URLs

Location: `.claude/skills/dev-render-satellite/scripts/site-dist.ts:456–476`, especially the unconditional `item === siteRoot` branch at line 472. The same rule ships in `renderers/1.17.0/render.js:30312`.

Real source: provider dossier `website.value` flows through `schema-mapper.ts:375` into `provider.website`, then the existing `arch-discover-page-schema/templates/review-provider.json:16` places it in `WebPage.about.url` on a nested `LocalBusiness` with no site-owned `@id`. A provider homepage may equal the old origin plus `/`. The brief explicitly requires preserving a provider URL sharing the old origin, and neither the producer nor the design excludes its root URL.

Concrete scenario: use criterion 2's existing homepage-chain site-2 arm, changing only its provider URL from `https://tucsonplumbingscout.example/catalina-real-official` to `https://tucsonplumbingscout.example/`. Run the real `write-site-domain` CLI to record `southsidepipes.example`, then call the same `renderSites(..., {dev_source: true})` entry. The built provider node becomes:

```json
{"@type":"LocalBusiness","name":"Catalina Pipe Services","url":"https://southsidepipes.example/"}
```

The original provider homepage disappears. The renderer now publishes the satellite's new address as the provider's website. `rebaseValue` visits arbitrary nested objects, inherits their ancestor's id, and treats every matching root URL as site-owned. Position identifies this as a provider URL, even when its value coincides with a site-owned URL.

Criterion/contract: brief criterion 2 and design Address Q2's requirement to bind only site-owned graph positions and preserve client/provider values sharing the old origin. Plan D4's extra exclusion for foreign root URLs narrows those requirements without a corresponding design decision. The current criterion 2 test uses a non-root path, so it misses this reachable case.

Evidence: temporary copy of the existing criterion 2 test, with imports pointed at the reviewed worktree and only the provider value changed as above. `check review-b-provider-root: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-review-b-provider-root-1794413881229-50077.log`. Read back through `akrogon log`: 0 pass, 1 fail, 9 filtered out; expected original root URL absent. The same log contains the changed LocalBusiness URL quoted above. This is a failure of the named criterion and has a direct cause in this diff, so the unrelated-red retry rule does not apply.

Required repair: identify site-owned URL positions from their own graph nodes rather than matching the root value anywhere or inheriting ownership through unrelated nested objects. Preserve `about.url` for this case, add its reproduction, and deliver the correction in the frozen renderer using the existing release workflow. Keep earlier released bundles unchanged.

## Verification and coverage

- V1: Read the brief, design, plan, implementation report, reference index, skills area, renderer SKILL/run/quickref pages, schema producer contract/templates and mapper, shared lookup, freeze/bundle entries, source diff, new frozen closure, and all new criterion tests. No AREA.md file changes and no lesson removals are present. Changed documentation describes the binding, but its broad provider-preservation claim cannot hold until F1 is repaired.
- V2: Original bug evidence read back with `akrogon log`: `check crit1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-crit1-red-1794412320936-1840495.log` fails on the expected new organization id. The report's `criteria-final` green run predates the final freeze, so it was not accepted as evidence for the final frozen bytes. Review reran the planned full file after setup on the reviewed head: `check review-b-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-review-b-current-1794413880553-46394.log`, 10 pass, 0 fail, 817 assertions. This covers the current frozen artifact as well as source wiring. No planned tests, runner settings or cases were removed, skipped or disabled.
- V3: Existing required-check evidence: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-cheap-1794413738433-3987775.log`, read back through `akrogon log`. The report records successful `akrogon verify` at `0606a98d306fda1df1d6ddbb9eec11686da2eb31`; that commit and reviewed HEAD have the identical tree `4739a0e8dab21f2029b8d00cca071ecceafdc9ca`. No full-suite rerun was needed. Current release closure assertions pass, and the diff changes no earlier frozen renderer files.
- V4: Read back the successful `freeze-pinned2`, `exp-verify-1.4.4`, and `chain-evidence-capture2` logs. The freeze recorded 1.17.0 using pinned Bun 1.4.3. Expectation verification reproduces all frozen releases and current-source parity on Bun 1.4.4. Chain capture records all three fixture states at 1.17.0. The criterion 7 test and existing resolver retain the earlier renderer and explicitly adopt the new release. The report names the minimum fixed version and adoption intent, although its table mistakenly calls the tested 1.16.0 pin 1.15.1; this does not affect the criterion result.

Review setup evidence: `check review-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-review-b-setup-1794413878499-45807.log`, using the configured frozen-lockfile install under the repository install lock. Review ran only local fixture proofs. `grants[]` is empty and no covered, paid, or external operation was launched. Every review run produced its completed check log. Temporary test/runner directory and fixture copies were removed; temporary runner directory absence was checked. No tracked code or test files were edited or committed during review.

## Test-Change trailers in base..HEAD

1. `49a0872296a2ee23d49d449dabdffa012247bd50`: `Test-Change: .claude/skills/dev-render-satellite/test/site-address-binding.test.ts the chain site-1 about page builds at /awards-and-recognition (real sitemap), and DomainPurchaseHalt carries its code on .code, not inside .message (real thrown error observed in check dev-arms)`.
   Accepted: fixture route and concrete thrown-error contract justify the two assertion corrections. The current review run executes both corrected assertions successfully.
2. `c095635f095ef852970a2eec63ab7dabc5a0ebc1`: `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json recaptured by bun run chain-evidence:capture under renderer 1.17.0 (chain-evidence-capture2); the manifest's versions.renderer_version pin must equal RENDERER_VERSION`.
   Accepted: the real renderer version changed, the existing evidence-key inputs include that version and upgrade intent, and the kept capture records all three states. This trailer is in a later metadata-only commit citing the manifest change in `0606a98d30`.
3. `718a0021c6d1def9ce24ce30290d2e26dd572313`: `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.17.0.json recorded by bun freeze-renderer.ts at renderer 1.17.0 under the repo-pinned Bun 1.4.3 (freeze-pinned2), verified on 1.4.4 (exp-verify-1.4.4)`.
   Accepted: new version's expectations are produced by the existing freeze step, not a weakened old expectation, and the cited verification reproduces them. This is also a later metadata-only citation.

The changed-test path rule was checked against akrogon's `src/test-files.ts`. No proof-command replacement is recorded or required for the original 10 cases. F1 needs the missing provider-root case, not a runner change. No unresolved Nits or operator actions.


## 2026-11-11 check.repair

Repair input: both initial reviews of `718a0021c6d1def9ce24ce30290d2e26dd572313`. A had no Fixes. B F1 was the only behavior Fix. Repair head: `90fc256e5e9478fbab50ebe19133f7b0b6c41da7`; base remains `1a3c6108f2fce656983bcc85e29f1a0dca5fc876`. No branch refresh or rebase occurred.

### F1 product repair

- Reproduction commit: `327ba61dfedbc4c2ff961e67d87388d4b30e5723`. Added one test to the existing criterion file, preserving all existing cases and assertions. It stages the real provider-root value, invokes the ledger CLI, and checks the provider node after source and frozen builds. Its Test-Change trailer cites the provider dossier → mapper → `review-provider.about.url` source and brief criterion 2.
- Fix commit: `90fc256e5e9478fbab50ebe19133f7b0b6c41da7`. `rebaseValue` no longer carries ancestor ownership into nested objects. It rewrites `url` only on an object with its own `@id`, preserving the provider's `about.url` while moving the publisher/page ids and URLs. The only ownership walk is this source function; the shipped duplicate is generated by freeze. Template inspection confirms provider/client URL objects lack their own site-owned ids. No sibling source implementation needs a separate patch.
- Release: the existing freeze refuses overwriting 1.17.0, so the fix uses new renderer **1.17.1** through the unchanged `freeze-renderer.ts`. Every previously frozen version, including 1.17.0, is unchanged in the repair diff. New expectations were generated by freeze, then reproduced on Bun 1.4.4. The fix commit includes their Test-Change citation. The plan has one dated implementation note tying the ownership correction to criterion 2 and recording this required patch release.

### Verification

All cited logs were read back with `akrogon log`.

- V5: `check repair-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-repair-b-setup-1794414201705-553460.log`. Configured install command under the repository install lock, before dependency-using proofs.
- V6: `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-repair-b-f1-red-1794414202397-553456.log`. Before the product repair, the new reproduction fails: expected provider URL `https://tucsonplumbingscout.example/`, received `https://southsidepipes.example/`.
- V7: `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-repair-b-f1-green-1794414262698-630245.log`. The identical command, `bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts -t "provider URL equal to the old site root"`, passes after the fix, including both source and new frozen builds.
- V8: `check repair-b-freeze-1.17.1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-repair-b-freeze-1.17.1-1794414261890-628910.log`. Freeze ran using the repository-pinned Bun 1.4.3 via `env PATH="$PWD/node_modules/.bin:$PATH" bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, generating five closure files and new expectations.
- V9: `check repair-b-expectations: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-repair-b-expectations-1794414317813-637704.log`. Existing `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` verifies every frozen release, current-source parity with 1.17.1, and old-pin/removed-module scenarios. It adds verified Bun 1.4.4 support to the newly generated release registry only.
- V10: `check repair-b-final-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-repair-b-final-criteria-1794414362866-781197.log`. Ran the plan's full command, `bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts`, on the final committed repair head after the runtime registry update. All 11 tests pass with 827 assertions. The original ten planned tests were written by A, and their passing results accept this repair independently of B's new reproduction. All affected done-criterion proofs were rerun; none relies on an earlier green result over changed inputs.
- V11: `check repair-b-manifest: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-repair-b-manifest-1794414318278-628891.log`. The existing `bun test ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts -t "manifest evidence keys recompute"` fails at line 208 because the committed manifest still records renderer 1.17.0. `chainEvidenceInputs` includes the current renderer version and upgrade intent in its key. Expected old key `8582392598555fc57662c8a6bde5afa779b43e0cb0ec921c6365a640d23f05ce`, current key `b59d02ee588c0842f33a6bce79ff02b14a86ac125233251802f1c56d5437715e`. This red is directly caused by the necessary patch release, not an unrelated base failure, so no unrelated-red retry or known-red cover applies.

The earlier `repair-b-criteria` full run also passed, but V10 supersedes it after expectation verification updated the new runtime registry. `git diff --check` passes and the code worktree is clean after the two commits. Fixtures clean up in the existing finally blocks. All repair commands printed completed check lines, and all three program terminals were removed. No covered, paid, or external operation was launched (`grants[]` empty). No operator actions or reusable Nits are held by B. No brief/design text or old test expectations were edited.

### Handed to A

- F1 release follow-through: recapture `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json` using the existing `bun run chain-evidence:capture`, then rerun V11 and the affected fixture proofs. Exception: correction of an existing recorded test expectation belongs to A. The capture runner, fixtures, and command already exist; no missing proof machinery or unmerged dependency is involved.

A also retains doc/index authorship: update the release text and `implementation/report.md` to the corrected minimum fixed renderer **1.17.1**, preserving the explicit existing `renderer-upgrade.json` adoption step for #592. The current source/frozen behavior repair is complete, but the leaf is not merge-ready until the existing recording and release text are refreshed. No `akrogon verify` or merge checks run in this repair pass because its destination is `check.fix`; required-check verification remains pending on the completed handoff.


## 2026-11-11 check.review after check.fix

Verdict: **ready**. F1 and its release follow-through are resolved. No new Fixes, held Nits, or operator actions.

Reviewed base: `a791482f0230999cb8e8fc7bb5c58f66a4a96173`.
Reviewed head: `153c0324189cceec5107ee27139eff917c11eda5`.
Prior initial reviewed head: `718a0021c6d1def9ce24ce30290d2e26dd572313`.
B's prior repair handoff: `90fc256e5e9478fbab50ebe19133f7b0b6c41da7`, on base `1a3c6108f2fce656983bcc85e29f1a0dca5fc876`.

### Repair scope and finding disposition

Computed the report's refresh comparison independently:

```sh
git range-diff 1a3c6108f2fce656983bcc85e29f1a0dca5fc876..90fc256e5e9478fbab50ebe19133f7b0b6c41da7 a791482f0230999cb8e8fc7bb5c58f66a4a96173..153c0324189cceec5107ee27139eff917c11eda5
```

V12: `check recheck-b-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-recheck-b-range-diff-1794415048343-1792722.log`, read back with `akrogon log`. All eight earlier commits map with `=`. There are no changed replayed commits or conflict resolutions. The sole added commit is `153c032418`, containing the existing audit-manifest recapture and two release-document version updates. Main's commits were excluded from repair review. The original six reviewed commits remain unchanged as patches; the reproduction/fix map from `327ba61dfe`/`90fc256e5e` to `6aaaa6460a`/`99f1a52912`.

F1: inspected the current binding and reproduction again. Nested provider objects no longer inherit ancestor ownership, and `url` rewriting requires the containing object's own `@id`. The provider-root case passes for both source and frozen 1.17.1 builds. Existing V6/V7 retain the red-before/green-after evidence, and the rebased proof below confirms the repaired behavior on the handed-off head. The new release's freeze and expectation evidence remains valid because its replayed patch and renderer files are unchanged.

F1 handoff: inspected the complete `99f1a52912..153c032418` diff. The manifest now records renderer 1.17.1 and the corresponding upgrade-intent hash and evidence keys for all three states. No measurement payload or test assertion was removed or weakened. Opened the renderer SKILL and run procedure: both identify 1.17.1, matching the current source version. The implementation report's current close text names minimum fixed renderer 1.17.1 and retains the explicit `renderer-upgrade.json` adoption step. This resolves the release text handoff. No AREA.md or lesson files changed in the repair.

### Current verification evidence

Read every cited log back with `akrogon log`, and checked the corresponding completed, exit-0 timing records. No proof rerun was needed because these runs cover the final repaired inputs.

- V13: `check capture-1.17.1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-capture-1.17.1-1794414934365-867391.log`. Existing capture command records site-1, site-2, and site-2-repair with the new release.
- V14: `check v11-rerun: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-v11-rerun-1794414940900-1671357.log`. The same manifest-key recomputation that failed in V11 now passes, accepting the actual recorded expectation correction.
- V15: `check criteria-checkfix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-criteria-checkfix-1794414982409-1712249.log`. Full planned criterion file: 11 pass, 0 fail, 827 assertions. Includes F1's root-provider reproduction, both renderer entries, unchanged-address bytes, cross-release equality, lookup refusal/override, frozen closures, and pin/adoption behavior. This run follows the rebase and recapture and covers reviewed head `153c0324189cceec5107ee27139eff917c11eda5`. No tests, cases, or runner settings changed in A's final repair commit.
- V16: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-cheap-1794415007111-1720419.log`. Required checks passed through A's recorded `akrogon verify` on the reviewed head. The log confirms the pinned Bun and completion of the configured cheap suite. No known-red cover or blocked check is being treated as a pass.
- V17: `check fixture-network: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-fixture-network-1794414943792-1673213.log`. Existing fixture-runner tests: 3 pass, 0 fail. The required cheap suite also completes its separate satellite-fixture-network command.

The re-check was not triggered by a rejected merge, so rejected-merge evidence requirements do not apply. No proof-command correction was made. Prior unrelated A Nits are not new defects introduced by this repair and were not widened into repair scope.

### Test-Change trailers after refresh

The first three trailers listed in the initial review have unchanged sources and judgments, mapped respectively to `8818802fca`, `7069de1228`, and `23fa1a70a0`. Additional trailers in the current base..HEAD range:

4. `6aaaa6460a8f3b2007fbbf137f630fdaef69953c`: `Test-Change: .claude/skills/dev-render-satellite/test/site-address-binding.test.ts review-B F1: provider dossier website.value reaches review-provider about.url; brief criterion 2 requires preserving it even when it equals the old site root`.
   Accepted: adds the single demonstrated F1 reproduction without changing existing expectations; V6 is red before repair and V15 is green on the reviewed head.
5. `99f1a52912d33984a3e266e47d4c37b229748be2`: `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.17.1.json generated by freeze-renderer.ts under pinned Bun 1.4.3 for review-B F1 and verified by record-expectations.ts on Bun 1.4.4`.
   Accepted: generated expectations for a new frozen release, with V8/V9 proving the cited source and V15 validating the unchanged frozen closure after refresh.
6. `153c0324189cceec5107ee27139eff917c11eda5`: `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json recaptured by bun run chain-evidence:capture under renderer 1.17.1 (capture-1.17.1); the manifest's versions.renderer_version pin must equal RENDERER_VERSION`.
   Accepted: necessary existing-recording update after the real version/upgrade input change, produced by the existing capture command. V13 proves capture and V14 proves recomputation. Checked against the live `src/test-files.ts` path rule.

No code or test files were edited or committed in this re-check. Worktree is clean. Review launched only the kept local git comparison, with no covered or paid activity. The capture and verification runs have completed logs; no abandoned run needs recovery. No reusable Nits are held by B, so no lesson write is needed. Ready for merge verification.


## 2026-11-11 merge: rejected full verification

Attempt: `2671401e-2cb1-4e8b-bc49-f5fa7b105ed2`.
Prior reviewed head: `153c0324189cceec5107ee27139eff917c11eda5`.
Rebase target / merge base: `8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc`.
Rejected tested head and applied top: `80e90b3ce28178aeafe598c791fa20a10466f138`.
Rejected tree: `b529b2d5379f50ea8d48cac94f9a19b9d2df1412`.
Verify run: `862de650-eba1-410a-b645-7196337b0129`.

The command applied the rebase and ran `akrogon verify --attempt 2671401e-2cb1-4e8b-bc49-f5fa7b105ed2`. Its receipt in `issues/verify-runs.jsonl` records the failing configured command exactly as **`bun run framework:verify`**, exit **1**, setup 0, ending normally at 2026-11-11T16:51:02.190Z. Evidence: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-verify-1794415861275-2499727.log`, read through `akrogon log`. The log ends with `framework:verify:core` and `framework:verify` exiting 1. This is a completed red run, not a killed or abandoned capture.

### F2 — Full-suite fixtures have no site-owned ids

Twelve tests fail through this leaf's `bindSchemaSiteOrigin` zero-origin guard. Representative output:

```text
SiteRenderHalt: fm-apostrophe home: site-owned @ids carry 0 origins ()
code: "SCHEMA_SITE_ORIGIN_SPLIT"
```

The stack runs through the newly added binding at `site-dist.ts:446`, `fillSchemaPayload`, and the real package renderer. The failing files/cases are:

- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`: two package-era gate cases, criteria 2 and 4. Its added `thank-you-extra` schema node at line 311 has `@type` and `name` but no `@id`.
- `.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts`: six render-success cases, covering apostrophe/quoted frontmatter decoding, extra keys, photo content hashes, and body preservation. The shared `makeSite` helper at line 81 stages `payload: []` for home/contact/thank-you.
- `.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts`: three footer/rank/home placement cases. Its fixture at line 87 also uses empty payloads.
- `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`: `AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green`. Its setup at lines 415–418 supplies empty payloads for home/contact/thank-you.

The reported 11 failures in `test:render-satellite` and one failure in `test:satellite-content` have this same cause. They hit required merge checks. The leaf's plan D3 deliberately refuses zero ids, whereas these existing synthetic fixtures previously rendered without any ids. A must reconcile the fixture inputs with the intended schema contract while preserving the tests' existing behavior assertions. No test is to be skipped or weakened.

### F3 — Previously unavailable renderer version now exists

`.claude/skills/_shared/scripts/check-site-design.test.ts:851–855`, test `resolution order: upgrade file over build record over RENDERER_VERSION`, writes a 1.17.0 build pin and expects `RENDERER_VERSION_UNAVAILABLE`. This leaf adds the real frozen 1.17.0 bundle, so the check succeeds:

```text
Expected: 1
Received: 0
```

This is the one failure in `test:homepage-design`. Its premise is contradicted by the actual new release, so the unavailable-version fixture/expectation needs correction by A, retaining the resolution-order and unavailable-version checks.

### Merge judgment and handoff

Both groups have direct causes in `git diff 8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc...HEAD`: the new zero-origin halt and the added 1.17.0 release. They are not unrelated base reds. No unchanged full-suite retry, known-red cover, or base-red issue filing applies. B changes no fixtures or expectations at merge under merge-issue's explicit test-expectation repair exception. The earlier 11 green criterion tests and cheap checks do not replace this failed full merge suite.

A should reproduce with the narrowest failing commands under `akrogon run-check`, using repository-pinned Bun as the rejected suite did. Suitable boundaries are the individual files above; for photo-gate select `package-era gates`, for readable-outbound-links select `AC5.1/AC5.3`, and for check-site-design select `resolution order`. Do not rerun the full merge suite on run-check. Record rejected base/head, exact reproductions and their red/green results, then run the required verification through the normal phase flow.

No worktree edit, commit, fetch, rebase, merge gate or push was performed by B in this pass. HEAD remains the rejected top and the worktree is clean. No operator action or new covered operation is needed. Returning F2/F3 to `check.fix` under this held attempt.


## 2026-11-11 check.review after merge-rejection repair

Verdict: **ready**. F1 remains resolved. F2 and F3 are resolved, with no new Fixes, held Nits, or operator actions.

Reviewed base: `8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc`.
Repair comparison: rejected merge head `80e90b3ce28178aeafe598c791fa20a10466f138` to current head `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`. This pass adds four commits directly on the rejected top; no further rebase or refresh occurred. Reviewed only this repair diff, including the new frozen release, expectations, and recording.

### Findings confirmed

F2: `10b833e2ed` returns a payload with no ids unchanged. Such a payload supplies no site-owned origin to bind. This is consistent with the design's graph-ownership rule and avoids imposing a new refusal on existing renderer inputs. The plan's dated implementation note records the correction to its prior empty-set decision. Unparseable ids and multiple origins still halt. Existing frontmatter, client-link, and photo-gate assertions are unchanged and exercise the restored behavior. The original provider-root reproduction and the split-origin criterion still pass.

The readable-outbound-links file exposed a second fixture problem after the zero-id repair: its three provider nodes declared ids on three different external hosts. The producer templates emit site-derived ids, with provider business objects carrying their external `url` without their own ids. Commit `83a3b9485` removes only those three synthetic id fields from the fixture. I checked the live review-provider/top-N templates and the existing e2e assertions: all provider URL values, their exact URL assertions, link placement assertions, and the rest of the test remain intact. The failed intermediate `f2-green-c` run is not counted as passing; `f2-green-c2` proves the final fixture correction.

F3: `efbd083106` changes the unavailable-version pin from newly present 1.17.0 to absent 1.99.0. The status, refusal-code, deciding-record, and upgrade-membership assertions remain. I reran this test after the final version bump because A's earlier F3 green preceded the new current renderer.

Release `46f03ccc3a` freezes 1.17.2 through the existing freeze step and updates the audit recording and release docs. Earlier frozen versions are untouched. Opened the changed renderer SKILL/run documentation: both identify 1.17.2. The report's close text uses minimum fixed renderer 1.17.2 with the existing explicit adoption intent. No AREA.md, lesson, runner configuration, or check command changed.

### Rejected-run and current proof chain

The rejected command, output, base/head, and receipt remain recorded in the merge entry above: `bun run framework:verify`, exit 1, base `8f33da9f14e42d8e60e35783d2bb54fb1cbc6cdc`, rejected head `80e90b3ce28178aeafe598c791fa20a10466f138`, run `862de650-eba1-410a-b645-7196337b0129`. The report's round-2 section identifies that same rejected attempt, its causes, narrow reproductions, repair commits and current green head. Read all logs below through `akrogon log` and checked their completed timing records. No proof-command replacement or disabled test was used.

- V18: `check f2-red-a: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-f2-red-a-1794416108407-3399406.log`. The unchanged frontmatter file has 6 failures, with the same zero-origin halt as the rejected merge. This run precedes the product fix and F3's test commit; it therefore reproduces on the rejected product/test state.
- V19: `check f2-red-c: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-f2-red-c-1794416142380-3445852.log`. The whole photo-gate file has the two merge-reported failures, 25 pass/2 fail. The report correctly distinguishes filtered runs that passed from this full-file reproducer.
- V20: `check f2-green-a: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-f2-green-a-1794416952873-427162.log` gives 18 passes across frontmatter and client-link files. `check f2-green-b: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-f2-green-b-1794416966291-432099.log` gives 27 photo-gate passes. `check f2-green-c2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-f2-green-c2-1794417146059-670921.log` gives 10 readable-outbound-links passes after its final fixture change. These cover all 12 F2 cases and precede no later changes to their exercised inputs.
- V21: `check f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-f3-red-1794416105274-3389196.log` shows the original unavailable-version expectation failing. `check recheck-round2-f3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-recheck-round2-f3-1794417354069-949059.log` proves the final current head with exact command `env PATH="$PWD/node_modules/.bin:$PATH" bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts -t "resolution order"`, pinned Bun 1.4.3, 1 pass/16 assertions. Review setup ran the configured install under the repository install lock first: `check recheck-round2-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-recheck-round2-setup-1794417352367-949063.log`.
- V22: `check freeze-1.17.2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-freeze-1.17.2-1794416440996-3884680.log`, `check exp-verify-1.17.2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-exp-verify-1.17.2-1794416469424-3887360.log`, and `check capture-1.17.2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-capture-1.17.2-1794416942829-3919171.log` confirm pinned freeze, expectation/source parity on Bun 1.4.4, and capture of all three audit states.
- V23: `check criteria-round2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-criteria-round2-1794417163620-703665.log`. Full planned criterion file on the final head: 11 pass, 0 fail, 832 assertions, after all source/fixture/release changes. The same command and original cases remain.
- V24: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/site-address-binding/renderer-address-binding/implementation/check-cheap-1794417184774-711171.log`. Verified leaf receipt `6ff48f72-e1db-40de-b7ae-0e6697f06c5b` records `bun run framework:verify:cheap`, exit 0, on head `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`. This is a leaf receipt. The full merge suite remains for the next merge attempt and is not reported as green here.

### New Test-Change trailers

Earlier trailers retain their prior source judgments. The four new trailer entries were checked against the live `src/test-files.ts` path rule:

7. `efbd083106`: `Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts the leaf froze renderer 1.17.0, so a 1.17.0 build pin no longer produces RENDERER_VERSION_UNAVAILABLE; 1.99.0 has no bundle and preserves the same resolution-order and refusal checks`. Accepted against the actual new release and V21.
8. `83a3b9485`: `Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/schema-payloads/best-tucson-hvac.json the payload carried LocalBusiness @ids on provider hosts, a shape no planner template emits (every template @id is site.base_url-derived; provider about nodes carry url only); binding's disagreeing-origin halt refused it. Removed the @id lines; every url assertion is unchanged`. Accepted against the producer templates and the unchanged URL assertions. The intermediate red and final green logs establish the correction's effect without weakening coverage of the actual behavior under test.
9. `46f03ccc3a`: `Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.17.2.json generated by freeze-renderer.ts under pinned Bun 1.4.3 for merge-rejection F2 and verified by record-expectations.ts on Bun 1.4.4`. Accepted as new generated release expectations, confirmed by V22/V23.
10. `46f03ccc3a`: `Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json recaptured by bun run chain-evidence:capture under renderer 1.17.2 (capture-1.17.2); the manifest's versions.renderer_version pin must equal RENDERER_VERSION`. Accepted against the changed version/upgrade inputs and V22's capture.

Worktree is clean and the repair diff passes `git diff --check`. No code or test edits/commits were made in review. No covered or paid operations were launched. Review's two local checks completed, their logs were read back, and its program terminal was removed. No reusable Nit is held, so no lesson write is needed. Ready for merge verification.
