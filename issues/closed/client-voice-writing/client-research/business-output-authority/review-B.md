# Slot B review: business-output-authority

Date: 2026-10-08
Phase: check.review
Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`
Reviewed head: `5c5d8f472dab59341402b621ad171ea58af2154f`
Verdict: **fix**

## F1. Criterion 3 Bash refusal is absent

- Source and boundary: the brief explicitly requires Bash writes and deletes to the business folder to be refused. `.claude/settings.json:123-129` routes real Bash invocations to `pretool/pretool-bash-lease.ts`. That hook checks only the session lease and forked `select-mockup.ts` calls. `getBusinessOperation` in `validate-orchestrator-work.ts:118-124` recognizes only Write/Edit, so the new business allowance cannot supply the missing Bash denial.
- Concrete verification: after the configured frozen install, invoked the actual `pretool-bash-lease.ts` with Bash payloads in a `TemporaryDirectory`, `CLAUDE_PROJECT_DIR` and test spec root pointing there, and `agent_id=research-worker`. Payload `printf 'replacement' > .spec/shared/business/brand/voice.md` returned exit 0, empty stdout/stderr. Payload `rm .spec/shared/business/brand/voice.md` also returned exit 0, empty stdout/stderr. Only the hook ran, neither shell command executed. The temporary project was removed.
- Consequence today: a worker using Bash can overwrite or delete business files without the exact declared-path/live-window restriction enforced for Write/Edit. This is also the explicitly named scenario in brief done-criterion 3, which remains unsatisfied regardless of the missing gate predating this diff.
- Plan N3 and the report accurately disclose the missing gate, but disclosure cannot prove a required refusal. The report's “Unverified criteria: None” conflicts with its next sentence admitting the Bash clause cannot be proven. There is no boundary test catching that clause.
- Required resolution: A must resolve the plan/brief scope conflict and supply the required live refusal and boundary proof if criterion 3 remains binding. This requires plan/design work or a missing planned outcome, rather than a speculative expansion by the review seat. Do not treat this finding as a request to restore general Bash enforcement.

## Remaining implementation review

Read brief, plan, design, implementation report, reference index, hooks area, and both affected documentation pages. No debate artifacts exist because debate is disabled. No changed AREA.md exists, so the area-pointer listing rule does not apply.

The diff implements D1-D10: admitted exact business paths remain separate from log/directory authority, admission uses the skill registry's produces, the gate checks rejected/from-client paths before consulting the live window, and Write/Edit passes caller agent id. Old windows grant no new business authority. The shared matcher retains expiration/pruning. Reachability shares admission classification. The path-only spec validator remains unchanged as explained by D6/N2. No additional defect found in these changes.

The documentation describes the new exact-file authority and reachability behavior. D7's optional persisted field and N4's path authority for any forked caller match the existing window contract. Stage 1 exercises actual hooks, and stages 2-6 are todo rather than counted as passed. No diagnostic stage-1 stand-in existed at base.

## Verification evidence

Reused implementation evidence at the unchanged reviewed head, rather than repeating passing checks:

- `/tmp/akrogon-1000/business-output-auth-e13504a2fd6d/boa-checks/proofs.log`: 416 pass, 5 todo, 0 fail across eight affected/consumer files.
- `typecheck.log`: tsc completed without errors. `parity.log`: 23 pass, 0 fail. `contracts.log` and `test.log`: contracts: ok, with warnings confined to untouched test-audit-backlink-portfolio outputs_written.
- `selftest.log`: 2515 pass, 7 todo, 0 fail across 176 files, including the new spine.
- Report records fail-before/pass-after for the Write allowance and reachability correction, plus deliberate breaks for admission, builder, denial ordering and spine.
- Review ran frozen install successfully, the targeted Bash boundary probe above, and `git diff --check b2a54c474...HEAD` successfully. Working tree remained clean. No live model/outside service run is required. Merge checks were not run.

Criteria 1, 2, 4, 5 (under D6's skill-aware interpretation), 6 and criterion 3's Write/Edit/user-phase portions have evidence. Criterion 3's Bash portion is blocked by F1. No failed configured check or incomplete base run occurred.

## Test-Change trailers

Listed from `b2a54c474..HEAD`, judged against the actual diff and brief outcomes:

- `deaaa6606`: `Test-Change: .claude/hooks/tests/declared-output-window.test.ts added business_paths window and matcher cases; no existing expectation changed` — additive proof of criterion 4 and D7/D8.
- `fb98b559e`: `Test-Change: .claude/hooks/tests/business-write-process.test.ts added declared business output allow/refuse cases and helper table; no existing expectation changed` — additive proof of criteria 1-3 for Write and the shared classifier.
- `866cf01ed`: `Test-Change: .claude/hooks/tests/write-lane-reachability.test.ts added business produces lane cases; no existing expectation changed` — additive proof of criterion 5 under D5/D6.
- `866cf01ed`: `Test-Change: .claude/hooks/tests/validate-spec-path.test.ts added business research path acceptance case; no existing expectation changed` — additive proof of D6's path-only acceptance.
- `35d97b3a4`: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added business_paths admission cases; no existing expectation changed` — additive proof of criterion 2 and D2/D4.
- `5c5d8f472`: `Test-Change: .claude/hooks/checksums.json regenerated for files changed on this lane; no expectation changed` — generator metadata. This path does not match `src/test-files.ts`; the extra trailer is harmless. Report explains nine pre-existing stale hashes and generator key reordering.

All changed existing test-matched paths carry trailers. No prior assertion, fixture expectation or recorded output was changed or deleted. The new spine requires no old-test trailer.

## Nits and operator actions

None. No reusable Nit is held and no operator-only access action is needed.

## check.repair — 2026-10-08

Reviewed both initial reviews for head `5c5d8f472dab59341402b621ad171ea58af2154f`. HEAD is unchanged and the code worktree is clean.

No doable implementation Fix remains. B-F1 and A-OA1 describe the same unmet Bash clause. A's review establishes the operator-owned scope decision: restoring the removed Bash gate reverses `79465165d` and exceeds the design's owned surfaces. B-F1 is therefore accounted for by OA1, not handed to A as an implementation repair. No code, plan or design was edited and no repair commit was created. Checks were not rerun because there was no repair and the remaining blocker cannot be resolved by rerunning them.

### Operator actions

OA1 remains open and gates brief done-criterion 3.

- Exact operator action: amend brief criterion 3 to remove the Bash refusal clause, recording the deliberate removal in `79465165d`, then re-dispatch this leaf. Alternatively, open a separate leaf restoring Bash business-folder refusal and resolve that criterion dependency before this leaf can proceed.
- Attempted operation: B's initial review invoked the actual configured Bash PreToolUse hook in a temporary project for business-file overwrite and delete payloads. Neither shell command executed.
- Identity: local hook invocation, no credentials, `agent_id=research-worker`.
- Observed result: both hook invocations exited 0 with empty stdout/stderr, so neither operation was refused.
- Owner: operator. The repair seat cannot waive the acceptance criterion or authorize reversal of the earlier removal.

Disposition: no doable Fix exists, so apply the skill's immediate operator-action failed stop. No items are handed to A and no merge path is requested.

## check.repair resumed — 2026-10-08

Head remains `5c5d8f472dab59341402b621ad171ea58af2154f`. The authoritative brief now explicitly excludes Bash in both What and done-criterion 3, citing deliberate enforcement removal `79465165d`. This resolves B-F1 and A-OA1. No code repair, plan/design edit or new commit is required. The previous failed disposition is superseded by this completed pass.

All remaining done-criteria have passing boundary evidence. Fresh verification logs are at `/tmp/akrogon-1000/business-output-auth-e13504a2fd6d/boa-repair-checks-dqqazl/`:

| Proof/check | Exit | Evidence |
|---|---|---|
| Frozen install | 0 | `setup.log` |
| Six criterion files, isolated | 0 | `proofs-explicit-paths.log`: 392 pass, 5 todo, 0 fail, 1593 assertions |
| hooks:typecheck | 0 | `typecheck.log` |
| configured parity | 0 | `parity.log` |
| configured contracts | 0 | `contracts.log` |
| configured test | 0 | `test.log` |
| configured test_changed, AKROGON_BASE set | 0 | `test_changed.log` |
| configured selftest | 0 | `selftest.log`: 2515 pass, 7 todo, 0 fail across 176 files, 170.14s |

The criterion files were business-write-process, validate-handoff-schema, declared-output-window, write-lane-reachability, validate-spec-path and client-voice-spine. The initial invocation without leading `./` matched no files and exited 1 (`proofs.log`), rather than running a red test. Correcting the arguments to explicit `./.claude/hooks/tests/...` paths ran those same files successfully. No assertion failure or base-defect comparison was involved.

Configured dependency checks used the frozen-install flock, and test_changed used the recorded base. Merge checks were not run. `git diff --check b2a54c474...HEAD` passed and the worktree remained clean after testing.

No Fix, operator action or Handed to A item remains. B holds no reusable Nit requiring a lesson entry. Disposition: move to merge.

## Solo merge — 2026-10-08

Attempt: `2ebc5c3e-6f6d-4332-b667-1bc11d3edceb`. Prior reviewed head: `5c5d8f472dab59341402b621ad171ea58af2154f`. Old base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`. Fetched origin and rebased onto `0892ca8e2e395504a1bafdbf727d74a50714faa8`. Resolved head: `a7751c48c6db3ccfed5b5fcf725b90208a17646a`. Refreshed AKROGON_BASE to the rebase target.

Only conflict was checksums.json. Regenerated with the existing generator to preserve hashes for both sides of the combined tree. No test expectation changed. Generation log: `$TMPDIR/boa-merge-checksum-generation.log`.

Range comparison before verification:

```text
1:  deaaa6606 = 1:  13ca8bc90 feat: add business_paths handoff output and window matcher
2:  fb98b559e = 2:  9c87406f1 feat: allow declared business outputs in the business write gate
3:  866cf01ed = 3:  25379fe5a fix: reject undeclared business produces in the write-lane reachability scan
4:  35d97b3a4 = 4:  b4256ab1c feat: refuse undeclared business_paths at handoff admission
5:  5c5d8f472 ! 5:  a7751c48c test: add client-voice spine stage 1 and document business_paths authority
    @@ .claude/docs/validation.md: The nav-closure build gate emits `NAV_CLOSURE_ORPHAN
     
      ## .claude/hooks/checksums.json ##
     @@
    - {
    --  "_generated": "2026-10-08T08:28:07.974Z",
    -+  "_generated": "2026-10-08T12:42:48.239Z",
    -   "_version": "1.0.0",
    -   "files": {
    -+    "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f",
    -     "infrastructure/blueprint-resolution.ts": "6015cde2fb4210726a6c3bf03cfa0c7d248d8deeaa320ca1a97a16a539791317",
    -     "infrastructure/browser-default-chain.ts": "88e32639479fc7c1b9b444aabe6af34e17d4ae299c628e5498a9b0ea28e9d968",
    -+    "infrastructure/browser-policy.ts": "d472cbfe20c5a6c5afe96d3ffd95847eeb59e093108822d4c6c3ce94e6410b2f",
    -     "infrastructure/check-skill-deps-sync.ts": "036fd9bd2eab9aa5088a6434861b9907e27eda4b9f57ebee87427918a2ab6c8a",
    -     "infrastructure/checksum-utils.ts": "f0c1a0ddf9ce7d99590978b023e5ea7dfb4296ad2276d2d8a978f6f245832017",
    -     "infrastructure/context-delivery.ts": "174700c4d3cd5855c7a5c5b4f788b82a076c7337f3f2e36480bdfffffe0bbdf6",
    -+    "infrastructure/default-browser-policy.ts": "067beb4d7370db2d1d02baafe77b1675ca36c6d6e65eeaa9fa48a1818f3be205",
    -     "infrastructure/deliverable-verification.ts": "b4d868b03d9eb229bc9f18069947e2f937f63d3b9900a852041c525fdb16da03",
    -     "infrastructure/effort-evidence.ts": "7c4063c4deb69f2b8ad284275a14f2e4d9d384807c3e653c35338633e573a7e6",
    -     "infrastructure/effort-guard.ts": "e7372ad468f09cbd64361839155e7c180cc28eedeb4350fd55900eeb46662a02",
    -     "infrastructure/effort-settings.ts": "70ade7b0828d71aec444eb38e13ebbb3e814bf1f7d594306aac929c67ee4d402",
    -+    "infrastructure/enforcement/engine.ts": "3241d8a239095a0f2aaab138c501162dd14cc2a65ba77d40e69c543ed250bcb1",
    -     "infrastructure/enforcement/index.ts": "3ec80c9ebaaae6311fc927dcd5b6247c395352fa73305d82e48e713319acc8a8",
    -     "infrastructure/enforcement/normalize.ts": "11292a18c7e727750a7da7d98a95f6bdf4b30f718f00bb7a4f681d40a8d26fdc",
    -     "infrastructure/enforcement/rule-path.ts": "1f4f438749681e5cdf0b21890bf48be1af45347e1a962066b5c45efa6f697a36",
    -+    "infrastructure/enforcement/rules/browser-path-policy.ts": "b3cfbf73819d43dbb568b87ab9e89916300e7ce6b5cebdcb3feec3b9b31ec70c",
    -     "infrastructure/enforcement/rules/checkpoint-gate.ts": "cedda522d9d454922a4bee704ee16227403bf6d34509443b5871a010ff6229c9",
    -     "infrastructure/enforcement/rules/context-embed.ts": "48c1752d5beb202e0a69d94aaf84f121184fcf82e7b0dadea716eebd228ee6dc",
    -     "infrastructure/enforcement/rules/handoff-schema.ts": "b97cec24b5253ddfd5b918b3b86a71b8259e508e788a75a01dcfaa1a34cfe1a0",
    -@@
    -     "infrastructure/enforcement/rules/phase-sequence.ts": "b573bdfafc3738ff5658c09bf978b6e7d5f20e87275f1417bbca7eea06faa0eb",
    -     "infrastructure/enforcement/rules/user-phase-gate.ts": "23bffd0480fcd1298c76ca33f48e23528e9cac8213b5876db448853055471e47",
    -     "infrastructure/enforcement/rules/verification-gate-failure.ts": "e2319dc50f8e782d3b25d24c737161852dfb78964a9e54642aff41d906f466c8",
    --    "infrastructure/enforcement/rules/browser-path-policy.ts": "b3cfbf73819d43dbb568b87ab9e89916300e7ce6b5cebdcb3feec3b9b31ec70c",
    --    "infrastructure/enforcement/engine.ts": "3241d8a239095a0f2aaab138c501162dd14cc2a65ba77d40e69c543ed250bcb1",
    -     "infrastructure/ensure-spec-exists.ts": "9175be4f243c29ac201c86ebab7e73c9e27d90f04d3d0011f51ec4fe1c6760d4",
    -     "infrastructure/extension-registry.ts": "0121dd1940059aa3399f68a92ebd645994c62d4edda107aefe2c95235a6b71b9",
    -     "infrastructure/frontmatter-utils.ts": "5fdc091cf33812d3500cb29f21137e9b42fc9316dda8a11114595962357c3591",
    -     "infrastructure/gates.ts": "a785dde5c1924fc60e8df4adac0ae2bfb809800f0623b183610130eb09ff5fb7",
    -     "infrastructure/git-config.ts": "44f325a1cf271e85462411730ba809f2a41c4c4105ad48b1c5072460f93aab80",
    -     "infrastructure/git-ops.ts": "509104e13f87d67d844df2031b72bc34904a4db6c28367124c94a5b4bbeac107",
    -+    "infrastructure/handoff-resolver.ts": "9105a1a02acc7704cf6926d01524b4d844d20ddc14c0fb2d08577035aac8fa7a",
    -     "infrastructure/handoff-route.ts": "f4dfb74d383affe8da2cca1cb56833d2428ec3b75bb490726fc2f738f0b13287",
    -     "infrastructure/handoff.ts": "9ffe415ea54a099d509d9d7b78049ffdb38c890d0976d403c66a6a6aeb4e1b0b",
          "infrastructure/hash-canonical.ts": "129ab297c4bd4771f01aca4be3cc5f2bc97b953464703ca380162e43b204be91",
          "infrastructure/hook-logger.ts": "dc5aa8de5cff39052a2959fb0cc8bba38513051c56269a02eb4614777b295629",
    +     "infrastructure/hook-state-checkpoint.ts": "713176a09997248c0811c1f666aaf3dbce26ef168d84ba342f064f1d44e32dac",
     -    "infrastructure/hook-state-core.ts": "70b82c823355fc461aa935924c10529bf9ff7e14d6579cc85a0985cda0608847",
    -+    "infrastructure/hook-state-checkpoint.ts": "713176a09997248c0811c1f666aaf3dbce26ef168d84ba342f064f1d44e32dac",
     +    "infrastructure/hook-state-core.ts": "02d04532431fbc60325c3d78b8bfca90151b89f578fbe76af4c29093fd74f98c",
          "infrastructure/hook-state-gates.ts": "b9686ba7e8060fe2d1bb38e49d49d35d571ff8726e5c540c2f947e03374d3dde",
     -    "infrastructure/hook-state-tracking.ts": "2d81fefe34337ce7b4aaf847b3c4012a6b97d1ddbdf33eb9e4e1dfcd3acf6041",
    @@ .claude/hooks/checksums.json
     +    "infrastructure/hook-state-tracking.ts": "7e62fdc162026d5c6e9ae8901ffe147c465a94c43b7b65b46bde565bccae0c93",
     +    "infrastructure/hook-state.ts": "7408b06611a6cd9e0d2700df2e6fc7850db896e7866dde25984ba2bb2f979f41",
          "infrastructure/interception-capability-registry.ts": "b1f5dce280d5d883aecd5b939840afd3dbbff5bf70098e0b43d69aa6b47135c6",
    -+    "infrastructure/log-facts.ts": "3e40fd63d1b6881db952da087f0ecdff8847e601b352ffb30cf333a4ee248515",
    +     "infrastructure/log-facts.ts": "3e40fd63d1b6881db952da087f0ecdff8847e601b352ffb30cf333a4ee248515",
          "infrastructure/operator-invariants.ts": "31ae85416f51ef9e5e3605c169e9bba440e9986347ab78206abc962c6f931508",
    -     "infrastructure/override-validator.ts": "c710c81bab9e49784a3d04f975f822c10b1af084edc1e0049c1bdf44a6909e9b",
    -     "infrastructure/pack-manifest-shared.ts": "b0dcf1e3f795b71cec4d700702565664e2186648b46edf4bb93c1fb3b29692d3",
     @@
    -     "infrastructure/secret-field-registry.ts": "e8524c842804efbdc8bf88470ea14f2189a2dcafdfe0c7d8fb81074535d9800b",
    -     "infrastructure/session-lease.ts": "617486cf6d766aac19e8fd05262f51c1caf952b1cda40ed2a5c5a63de7b73633",
    -     "infrastructure/shared-promotion.ts": "871c910425c502fc09973d3eedd4da008bd5346d72f1fb9028cd16ce3505aac1",
    -+    "infrastructure/skill-registry.ts": "69be0f7b747adbddf25c9ef4578bee8b16a3fa5b8720efac78087308e3e969ef",
    -     "infrastructure/step-commit.ts": "88b0302fd01f7e9c45da2d68a474e4ccc5b5f9fcc0b9b97889b551f7f5b24e5e",
    -     "infrastructure/subroutine-registry.ts": "cda87123cd6669d66bd7c3d7d83584eb33cb1a1b4b0b1bf50939146d3f0daa24",
    -+    "infrastructure/validation-profile.ts": "8691dba646bdeb3359e033a0af2bacf6f9eb98d184762307d8cf2ae8b329c5ff",
    -     "infrastructure/verify-deliverables.ts": "961ec15609de43732d4f3e3c815bb4e506c9af0b9060d007e68c545a61647420",
    -     "infrastructure/walk-receipt.ts": "c8ed4d294652844076e8a743f1ed8212251644f4037b3ec6538cb4d2c8fc2863",
    --    "infrastructure/browser-policy.ts": "d472cbfe20c5a6c5afe96d3ffd95847eeb59e093108822d4c6c3ce94e6410b2f",
    --    "infrastructure/default-browser-policy.ts": "067beb4d7370db2d1d02baafe77b1675ca36c6d6e65eeaa9fa48a1818f3be205",
    --    "infrastructure/validation-profile.ts": "8691dba646bdeb3359e033a0af2bacf6f9eb98d184762307d8cf2ae8b329c5ff",
    --    "infrastructure/log-facts.ts": "3e40fd63d1b6881db952da087f0ecdff8847e601b352ffb30cf333a4ee248515",
    --    "infrastructure/skill-registry.ts": "69be0f7b747adbddf25c9ef4578bee8b16a3fa5b8720efac78087308e3e969ef",
    --    "infrastructure/handoff-resolver.ts": "9105a1a02acc7704cf6926d01524b4d844d20ddc14c0fb2d08577035aac8fa7a",
    --    "infrastructure/hook-state-checkpoint.ts": "713176a09997248c0811c1f666aaf3dbce26ef168d84ba342f064f1d44e32dac",
    -     "posttool/dispatch-costs.ts": "e34b8d27193f3d0329be726afc6c0572cbf2ebd4cb4bc3605bdfb76028609595",
    -     "posttool/posttool-core.ts": "e5aa47bdf10513da61b9fe9b32410772cb28e812eacf4915311bbb516fb90c15",
    -     "posttool/posttool-failure-skill.ts": "d65bd79e167c46128d6918fd85841cfe2a16c330a4c0593db23bce5da0306c22",
    -     "posttool/posttool-read.ts": "19b9f9368647271d308514f93a364a5456312f2ec8d15155242a8d71899ea9fe",
    -     "posttool/posttool-skill.ts": "45b3f8cf785dd188ccacf78df3c09a6ecefc2836fbda8450edb23f3dcbc9f653",
          "posttool/posttool-taskstop-skill.ts": "f83ef31dd12fc165d10309497e98a43997952405ac3021db0a20b941d2c71b6d",
    --    "posttool/subagentstop-skill.ts": "42f8f605c58b1764ddcb6077ebfc8dea50e570721ce77c68570a557a4651889e",
    -     "posttool/skill-completion.ts": "0e4fca8d397e01f37a5d4b2ecb625e0fdb805618284dfafc66aca0abafe780b0",
    +     "posttool/skill-completion.ts": "73981570c5edac63cb9378d93202903bd3dced2b4cc027240c9eda1ec98351aa",
    +     "posttool/subagentstop-skill.ts": "42f8f605c58b1764ddcb6077ebfc8dea50e570721ce77c68570a557a4651889e",
     -    "pretool/declared-output-window.ts": "eaae0392685066f50b5fcf2ba160370c2fdb4a9202edd1dd3210f60308c6b030",
    -+    "posttool/subagentstop-skill.ts": "42f8f605c58b1764ddcb6077ebfc8dea50e570721ce77c68570a557a4651889e",
     +    "pretool/declared-output-window.ts": "3989bebb0962d063bef2db83bc8e3e5edb903fb096b81bd6a491c7f08aab9727",
    -+    "pretool/pretool-bash-lease.ts": "487b3898e84b8075df9882a329ffa1f337a5efcfd205d4ada7c2e4f95d47d9d6",
    +     "pretool/pretool-bash-lease.ts": "487b3898e84b8075df9882a329ffa1f337a5efcfd205d4ada7c2e4f95d47d9d6",
          "pretool/pretool-grep.ts": "5c035919cc1133bdca8eec4c93e1b42f30ccff8f66efb50b0fb87b67633380c9",
          "pretool/pretool-read.ts": "8fadae7d846492f6546bd680cfae3dc5d53f957119f4ae76c299752cc64cd1d3",
    -     "pretool/pretool-skill.ts": "caa70bda2915b9273f4a79fdc598da74d4a3a234e918688bcbabf3e004128edf",
    --    "pretool/pretool-bash-lease.ts": "487b3898e84b8075df9882a329ffa1f337a5efcfd205d4ada7c2e4f95d47d9d6",
    -     "tests/_concurrent-writer-helper.ts": "7f436912eeb487c0eb6b7cccbf0688d0ecc20a27845c5c816412640dede93037",
    -     "tests/_locked-mutation-helper.ts": "0bf2d0adf6f4704e9d40b658396be69a19b0ea4a7f5abaa02f39dc3b045c2bab",
    -     "tests/activate-before-scaffold.test.ts": "5e4c953843324232b578c4e7f70388e2fe899abe3fc68c9fc996a6f933dab88b",
    -+    "tests/analytics-config-contracts.test.ts": "9c59f75eeb7690ed710cfa45ce29bb704297ee5a9ff285ca83dd754c7d1cfb13",
    -+    "tests/apply-change-proof.test.ts": "f9f481a92445346f92cac13613c00087b23cc88ce8ec8d36aded8a27bd479824",
    -+    "tests/apply-change-routes.test.ts": "a4d1a9c53e52559adf1494d5e178cbb9d22aeeab6b611e964550f99309d0576e",
    -     "tests/audit-routes.test.ts": "06f6e8acc2ffcfb0924e8698052b3a428f888579a669c0310492df65ec62669b",
    -+    "tests/batch-assignment-staging.test.ts": "0576c82e39998d4cd688d5538ff8df992d6d7b16951e14b4bae3fb8606a19905",
    -+    "tests/batch-lane-fixtures.test.ts": "3f5971735bf91110bb579917f29e4a3b7e643acb2ff8deb3ef045b9c0af86cb8",
    -+    "tests/batch-scripts.test.ts": "eb0c84667b4ca5e4c77dc609de764f014e70cc49ca8c2a2a0edb94baf90deda0",
    -+    "tests/batch-size-fit.test.ts": "c80c9b34640970e275f11c181009a0027f5b62f486d4235ab0de618e1a9a8dfd",
    -     "tests/blueprint-call-refs.test.ts": "6da3a786b9ab9ed7f36099bc54d6e0367ff32afdf7591976792ed6ba98f3e423",
    -     "tests/blueprint-checkpoint-cadence.test.ts": "ea93c798a5717248311f66dc95b4e3f75042311b86174e0cc9d1ad123afe94c2",
    -     "tests/blueprint-pack-refs.test.ts": "aba521eb789c4a375b8c2b2c9470fbf66ea2271374648217028d810053bed435",
     @@
    -     "tests/blueprint-resolution.test.ts": "fa4b4c75ec3fc6e84910c20a1f81a884756ababaf267cdf5164917701907008f",
    -     "tests/browser-default-chain.test.ts": "8273f07358114b303890b186f77932ed5d2daefbb240229e30c01ea823ead6e9",
    -     "tests/browser-hook-registration.test.ts": "935ba078e27996dd5f9c6e694e3af592504487d19d1ba1615383f2cc94e2792a",
    -+    "tests/browser-path-policy.test.ts": "646f9fc61c7ea75ef8566789b44642980050303c3b8b45e36b374bef09468029",
    -+    "tests/browser-policy-hooks.test.ts": "6500e0a8721fb180466b519db9eedc16f9d547e2538eb30c81ab18555196f2d7",
    -+    "tests/browser-policy.test.ts": "8207f53d933e798b5f0b2329f77a8f774643582ebbcc138025ef050e46d51581",
    -+    "tests/bun-runtime-pin.test.ts": "5490e89d8475c43df8db12f2aeace0fdf5b3b3d735fb334d665f3c54d5d81a06",
    +     "tests/apply-change-routes.test.ts": "a4d1a9c53e52559adf1494d5e178cbb9d22aeeab6b611e964550f99309d0576e",
    +     "tests/audit-routes.test.ts": "06f6e8acc2ffcfb0924e8698052b3a428f888579a669c0310492df65ec62669b",
    +     "tests/batch-assignment-staging.test.ts": "0576c82e39998d4cd688d5538ff8df992d6d7b16951e14b4bae3fb8606a19905",
    +-    "tests/batch-lane-fixtures.test.ts": "ec392e8dc1d19ba08e2821dee30494649d79726496efc823956c6dfd7a05536b",
    ++    "tests/batch-lane-fixtures.test.ts": "5f17368a97f37d7de45ba5a27ce8ed07fbdd85467e2fd19d1547547894728d8e",
    +     "tests/batch-scripts.test.ts": "cf2282c08a44c513d1826144a7266af56480677e4f8ec8bb6ce9da9f8d76e232",
    +     "tests/batch-size-fit.test.ts": "c80c9b34640970e275f11c181009a0027f5b62f486d4235ab0de618e1a9a8dfd",
    +     "tests/blueprint-call-refs.test.ts": "6da3a786b9ab9ed7f36099bc54d6e0367ff32afdf7591976792ed6ba98f3e423",
    +@@
    +     "tests/browser-policy-hooks.test.ts": "6500e0a8721fb180466b519db9eedc16f9d547e2538eb30c81ab18555196f2d7",
    +     "tests/browser-policy.test.ts": "8207f53d933e798b5f0b2329f77a8f774643582ebbcc138025ef050e46d51581",
    +     "tests/bun-runtime-pin.test.ts": "5490e89d8475c43df8db12f2aeace0fdf5b3b3d735fb334d665f3c54d5d81a06",
    +-    "tests/business-write-process.test.ts": "3965ca23d00b39fa734b9262243f5a128588d1d46632116e49011dbf2cfd86bf",
     +    "tests/business-write-process.test.ts": "a34fbe18ec16bf36df9e9bebb4ae80eacec45380f2285afd8621d64a26842dbe",
          "tests/check-batch-lane-trace.test.ts": "6f9a1fa685a0effaafb1e5e7ad22fed4f86d503c2e29cf0b5fa22860a9ed338e",
          "tests/check-satellite-live-replay.test.ts": "f9aee2f99118573038b0a611a30ebc11652347ccd274b496038cf8f250fe1988",
    -+    "tests/check-shape-inline-trace.test.ts": "8e35205ba02fef85841e3ce36f1e8c49ec3adc7e8134d6ee30257cade3aefc85",
    +     "tests/check-shape-inline-trace.test.ts": "8e35205ba02fef85841e3ce36f1e8c49ec3adc7e8134d6ee30257cade3aefc85",
          "tests/check-slot-scratch-run.test.ts": "83120469f0b2dabb994d4efb13b29243baf68456bed2f01e8490fb42b75f7e7b",
          "tests/checksum-utils.test.ts": "4522de69c5439309d8744a89375b647bf8bec7a2dc08742ad4df7dbdb03c9e62",
    -+    "tests/composition-authority-spine.test.ts": "ed46641f4c695d0b7ba50992bda53d7f566ff5a525ade43d68ffc482c5f23d67",
    -+    "tests/composition-spine.test.ts": "6ba30c2984ffcfa65a3cca9b1dff63661013388bdd9bd9f1e4a2d4ad015fcc8c",
    -+    "tests/conditional-consumer-ts-binding.test.ts": "824e556fc9a9b3b1d0870f2979214c748d56992e62f1d63895cc69ebce5aa82f",
    -+    "tests/content-authority-normalizer.test.ts": "7acd319090e3ad2f42bbdbf31fd7ed482593b4c4d9dd1132c5c28838ddff0da3",
    -     "tests/content-path-matching.test.ts": "4c222d5102e6fc7b5f5ba93f7610f56e262ab0713db4100e0fa94ff177abb587",
    -+    "tests/context-acceptance-consumer-lock.test.ts": "41303c149c59a502f7593a5bdbea475697f0c99be99c2c4f04e2885205fd2bc2",
    -     "tests/context-delivery-recordings.test.ts": "11e585d2532b6dea8ab14e08366303f25fa8d0255d77352a4659563fbc243314",
    -     "tests/context-delivery.test.ts": "a021d7e868dee673314a526297b806fee11f0b19577c70fbc6f2091bf9469f72",
    -     "tests/context-embed.test.ts": "74cdb38c9c183cf0df24514a928f6cbe349a3f471fe777483bb3ed1f9ef6a355",
    -     "tests/context-page-cli.test.ts": "f34fb500e9656e09a6cebcbe9a59d0a0b57168f6b3ebd8f35597ccf662cd94d0",
    -     "tests/context-pages.test.ts": "2dcbb5769484cd7890819af27b1a075b088f1d2a6b928530870ab0347ecea32e",
    ++    "tests/client-voice-spine.test.ts": "acb964dc906a5261450c821cc1bbccefa8b1461ec505d90b593202680b1152c0",
    +     "tests/composition-authority-spine.test.ts": "98bcf18076b324683474d2dea9b7827618caf0859e31092c9a946c27e8b8372a",
    +     "tests/composition-spine.test.ts": "73b5955b964c33ba2e68aefcb970058998a7128f7e0b0bc2e1f819a1610347fb",
    +     "tests/conditional-consumer-ts-binding.test.ts": "824e556fc9a9b3b1d0870f2979214c748d56992e62f1d63895cc69ebce5aa82f",
    +@@
    +     "tests/csp-build-materialization.test.ts": "1fe1a2ee7973e06da1a2214ffe353f92054fbecce0da6bcd2e16d859abffbeae",
    +     "tests/csp-compiler.test.ts": "26d96815bf15856c7476ef3f40d4f87bda27f2c4149c0fdc94c550f5e0628c80",
    +     "tests/csp-spine.test.ts": "3e2b8cee37ce6666687cb70caa07a146241f37a21623a4b2f4c8c7236527ed2d",
     -    "tests/declared-output-window.test.ts": "5390b5acbc264a631165d1f4086b9bcd8f59d4444d44d3060ed526d938d8def9",
    -+    "tests/context-paging-walk.test.ts": "2de594ab388cd1237fd6e3f8865a9ab9bdde69b579ccfc4383f2f486b39661d9",
    -+    "tests/context7-connector.test.ts": "fe3bd4cf36d64ee5c82867211999a2c6016ad830562b07c3ae28dec267dd1078",
    -+    "tests/contracts-verify.test.ts": "9f78a89cc4c3c31a1de5efdd493af98ce8f624cd627a6496ac553d65a45ae5ce",
    -+    "tests/csp-build-materialization.test.ts": "29b7c98cb8b9ea56353d592a4088d13e5e5ca16d222c01828a4818e6e5d4350e",
    -+    "tests/csp-compiler.test.ts": "26d96815bf15856c7476ef3f40d4f87bda27f2c4149c0fdc94c550f5e0628c80",
    -+    "tests/csp-spine.test.ts": "3e2b8cee37ce6666687cb70caa07a146241f37a21623a4b2f4c8c7236527ed2d",
     +    "tests/declared-output-window.test.ts": "293c4e5cbb92c2bee187fc6affc0506c75b6ab72b316b65f653d9e4f9717adcc",
    -+    "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    +     "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
          "tests/deliverable-verification.test.ts": "2f9d0b70ff2019a184d5811d9133bbe16c0801ae75a67f53bc44e66b3bae635e",
          "tests/direct-variant-route.test.ts": "44f888bdc7243e224e01fbaf8594d346538ca023e56ae54bd0e1e39b230f431f",
    -+    "tests/dispatch-outcome.test.ts": "15c4178a2a015459b7b410b114444e59748eb1418aa66143f0c1d108eafc5e9a",
    -+    "tests/docs-identity-proof.test.ts": "75542652809e6bc11245b2b7af629363a830601902aafedb2567c745688919aa",
    -     "tests/effort-evidence-reconcile.test.ts": "d21aac0142559cb0765116a3e6571ae890c602f965146666d8d91d94ab95c6ea",
    -     "tests/effort-evidence.test.ts": "12a8bf65e17f05c403f9a4078c5b8c40dcb4124a24a220dddb2c1bb70f683d50",
    -     "tests/effort-failures.test.ts": "146a20b26ce119da4baa32fc7645651fa44106ce6bcfdd71c6b49fd5c7c1cff0",
     @@
    -     "tests/ensure-spec-exists.test.ts": "76681310f181ab76d17c90e457fe2d76da191de3055467731632fba92e76fba4",
    -     "tests/extension-selection-flow.test.ts": "0f1c837ce5c56d061f1b837204c96a5105ff0df3d5cd098e7e8d647f7b2852ca",
    -     "tests/extension-verify-gates.test.ts": "34f152ae45b9bcbbb68fdf7f7c5a9e51eedc04e1d9aeb22632bc5051d66c0210",
    -+    "tests/extract-worker-reads-proof.test.ts": "86268810c3731242023d3edbb720818c5658ce268784554ba33885eebd3cfc8d",
    -+    "tests/family-artifact.test.ts": "f4b63e8986b84e978dddb73b177d59cf8e81e5e929b5ab4a566edcc46b8a3f3f",
    -+    "tests/family-resolver.test.ts": "4d0ade650387818ed0c8c97b3655e6e435f96aec87e7d693ce8f97f7e9b5741a",
    -+    "tests/family-secondary-conflicts.test.ts": "f9acba456066513a59b436fe3cd9399106b4b02e2c617dbeaf647cc1dfdbd68f",
    -     "tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts": "2f7fce6dfd3f73f4a08bbcd9f2fc6e4f9f22d49b6efd91a0613453c7bfe0c623",
    -     "tests/fixtures/browser-policy/scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts": "455dcbeda5644a53d9ecca361c9178d6e954c200dba24112cfa8b1f27683b54d",
    -     "tests/fixtures/context-acceptance/scratch-hook.ts": "9a0e63292d7195b10a68f5f8b1346b72618bd0e353382662f424cbe409b81465",
    --    "tests/fixtures/size-fit/size-fit-copy.ts": "7c2b02667d5ea7699b4b0e9c85ac8ab2f09837568333778cb429cb3aed70ca3e",
    --    "tests/fixtures/spec-root-probe.ts": "0192b4b44c7bc55c2182942e5d22fe4a7bd4e22e5d2d39405d109551793d3c16",
          "tests/fixtures/internal-gate-function/recordings/fidelity/project/src/utils/inner-content-styles.ts": "c8c1e07f94357c89eedf636a7e6482f3efdeeadbf58bf6af2a3bc52844fcb08d",
          "tests/fixtures/internal-gate-function/recordings/fidelity/project/src/utils/markdown.ts": "60a503e109ed3dcf9757c024841d4f86b99f43339ef28058ff67b3e1d1974e4b",
          "tests/fixtures/reader-consistency/project/src/data/service/_registry.ts": "2029913ec326f8dfe5d6f4124f3cbbe7bffae1e2aa3f82cd01e5098fca42462e",
    -+    "tests/fixtures/size-fit/size-fit-copy.ts": "7c2b02667d5ea7699b4b0e9c85ac8ab2f09837568333778cb429cb3aed70ca3e",
    -+    "tests/fixtures/spec-root-probe.ts": "0192b4b44c7bc55c2182942e5d22fe4a7bd4e22e5d2d39405d109551793d3c16",
    ++    "tests/fixtures/schema-spine/fixture-site/src/utils/section-content.ts": "4b189a378c0eabd34144241d921c6bc48d740b080a8fb25b7697861d83a4e550",
    ++    "tests/fixtures/schema-spine/recordings/worker/output/site/src/utils/section-content.ts": "4b189a378c0eabd34144241d921c6bc48d740b080a8fb25b7697861d83a4e550",
    +     "tests/fixtures/size-fit/size-fit-copy.ts": "7c2b02667d5ea7699b4b0e9c85ac8ab2f09837568333778cb429cb3aed70ca3e",
    +     "tests/fixtures/spec-root-probe.ts": "0192b4b44c7bc55c2182942e5d22fe4a7bd4e22e5d2d39405d109551793d3c16",
          "tests/fork-scratch.test.ts": "710d2daa0f29b571fe358a8dd38f8c5b633bb49442bac1a68f6440cbf6e9af45",
    -     "tests/frontmatter-fence-closure.test.ts": "7d3b23d49fdce79a98bbb3a86b5dfa1d303de899c7592fc453994a269130bedc",
    -+    "tests/gate-findings-write.test.ts": "210315cf5d3928d94c37d96a171ffe1fce8bb0d06a019d08ab961b5b3b7a9be6",
    -+    "tests/gate-receipts-live-replay.test.ts": "9563aaf00a1f67b0634022311c5492893b0d3f5141596e16d6de2e9834a1ea8f",
    -+    "tests/gate-repairs-adapter.test.ts": "fc6f9d252901f01774196cde0c8983c73990241d205af15a9fdd80a55cb923d4",
    -+    "tests/gate-route-binding-live-list.test.ts": "c66e1a326c6de2c21ce89bd542b86e91d3e58ea0dbb3e313fb666417b514981f",
    -+    "tests/gate-route-binding-replay.test.ts": "dbdb17eb4e73073fdb4827742a115e8f752944f601a0a386464869337b1407b8",
    -+    "tests/gate-route-binding.test.ts": "36a0b3ce6d7364e1bb934b6623d9dbdd990e7f276160c59e25b0f98e75b5068c",
    -     "tests/gates.test.ts": "08bfc07cd7cf5f5cb8fc84d516f7cb789e2808eb0926bd0b3cf50ae60eecf1f5",
    -     "tests/git-ops.test.ts": "e70461384e8b889ccb10901e658547ad0e026626a3a109829ae34b5d9e34f650",
    -     "tests/handoff-fit.test.ts": "02ae010402d3944adfe0dc84ab5e2b90e4b7898966b6ce0034cf083eb6b30a9f",
    -+    "tests/handoff-resolver.test.ts": "2c071204c09d771c6092888267d8456d17b4b28e2905caf751f0a0f4933bf690",
    -     "tests/handoff-route.test.ts": "95a5d1c473f3953168af217c3b80f5b5ef750c1485afb138d7ac59a04530ca2b",
    -     "tests/handoff.test.ts": "ca6c2cd65326f687c9b0c9be45293f0249c8a7bed393291dcfc3c376921b6726",
    -     "tests/harness/index.ts": "fc6281ddc75e7304516e52e3a27f8a10c356415779e08698d68e2ce4da935edc",
     @@
    -     "tests/harness/temp-project-root.ts": "69b130843a1df74a796fb9c0eeb171c94b6eb4901616a78b5159ab52b1473405",
    -     "tests/hash-canonical.test.ts": "7fe10dab6114d0438f9ea5ef67e885fba09fbb73ea463488906a839585eea743",
    -     "tests/hook-runtime-overhead.test.ts": "a4261a6a9ed45723594fa94f55857f177862b0b215289f62d88ea009f94b3509",
    -+    "tests/hook-state.test.ts": "cbe629962765b78b1a8a35c09767682ce3f480468b3af9f0f6ab2503b5653c75",
    -+    "tests/hook-syntax.test.ts": "9a25bb664eb19a3b3ba732a53df15987ec797ecaf8f4b8861b9023fc9063c062",
          "tests/hooks-selftest-hermeticity.test.ts": "61a06c933570cb5ace27a98178363dbe5340b4cfe9e4a87a551743bd3fbb9889",
          "tests/hooks-verify-chain.test.ts": "1dcc8d2a3a7f30380546263e693899691ee4c355dd956dc2f9c06e96f446dce3",
    -+    "tests/inject-context.test.ts": "ba68dd55d413d8a4f6721361958eddb2929c7df2b0f1b7259b7a7b1918faa31e",
    -+    "tests/internal-gate-function.test.ts": "508d84a5bbcb4243dd9d5c7822f1d7d8508207969f887d10b1341164cef7c29e",
    -+    "tests/internal-gate-proof-resume.test.ts": "09c295d01b3c0fa9468f23c973a6c04f8c5acaf9c4a3eed73b6ab553adee1fde",
    -+    "tests/log-facts-contract.test.ts": "bacc46966066f25715ec48fdc1a235c033359c8006d9f7a933d5361e735149fe",
    -+    "tests/log-facts.test.ts": "e981166bdca7f7af8584b8a4f13c164aeeb7296792d2240441ff1cb72adc9649",
    -     "tests/manifest-enforcement.test.ts": "a92cfe570fb938de14f2c7726353103e3197e0b90c8684480a1fd5f3722c9f7f",
    -     "tests/manual-gate-entry.test.ts": "06b5268728ade1e962bb3804622792538c8b0e05d13a0d977a8c5c02dc1c07d9",
    -     "tests/media-manifest-relocation.test.ts": "d8078d90a0a2380da2a9309f8ddcd25ba861e0c4af3a434b1f02fef428e4f1a3",
    +     "tests/inject-context.test.ts": "aa2ab033200eabf3f95549250e28b366b7628eab653769a417c8873eb715b269",
    ++    "tests/inject-schema-facts.test.ts": "c7961d1dedc0a6dbeb5ae94819228b84ae4b933524416df469b6ac804f2aab09",
    +     "tests/internal-gate-function.test.ts": "508d84a5bbcb4243dd9d5c7822f1d7d8508207969f887d10b1341164cef7c29e",
    +     "tests/internal-gate-proof-resume.test.ts": "09c295d01b3c0fa9468f23c973a6c04f8c5acaf9c4a3eed73b6ab553adee1fde",
    +     "tests/log-facts-contract.test.ts": "bacc46966066f25715ec48fdc1a235c033359c8006d9f7a933d5361e735149fe",
     @@
    -     "tests/page-assembly-fidelity-carrier.test.ts": "498ee70800ca88b4a5a71820e45cccb1df8232717fceb43ad81d5da6d7e71687",
    -     "tests/page-line-contract.test.ts": "47fdf1cb59d94635a02ea425fa3dda418b5eaa8e3fcd37e19d8fcc08733a30ae",
    -     "tests/page-line-missing.test.ts": "c696803a1d7e8aafe7b96115c7e73082f85d0674ecab9f8e545d15fb388b2a03",
    -+    "tests/parallel-execution-mandate.test.ts": "6b0544b1b548f6596adaef5b4dbc92602eb1bffed760f62fd651599557bae1a9",
    -     "tests/parallel-execution-rule.test.ts": "60905ed1304096ca24416a49980824239cdd8b7c344c5349bbccf2f74e68346c",
    -     "tests/parallel-with-phase-flow.test.ts": "bf3009c4892351ba0e168315379c79bbcb1fe8f54d61d85ba8107aced92a015a",
    -     "tests/path-security.test.ts": "23294c78529a093465a596b70153a0c7f21f4a480e69e7ba7018a2261d0c4868",
    -     "tests/paths.test.ts": "b9dc5cd0a9246b53a5e62285d85046dced0a60394bad49d49f5d2fba91de50e3",
    -     "tests/pending-log-read.test.ts": "eaf0e7a8a3759917814efefc4a3e6986ceb288a6c6e20dbcdd0122b64d580b70",
    -     "tests/phase-actor.test.ts": "b41cd753cf0c2b103b83e2ad8ff4f5f5cf375122f044d5b889f755cb1f2080fc",
    -+    "tests/phase-advance-replays.test.ts": "5223c297a52cd523fd40c3e8872632d55d4b10b3b34b4fcaf181ab27bb676274",
    -     "tests/phase-decomposition-rules.test.ts": "c35ec268cc6c1b7c7b3498f48657884c563261001521349ee68589829d6beb66",
    -     "tests/phase-precondition.test.ts": "fbc67a127770d7372c2cc8d3109d00ff22f39d826f4a9381294e27641a48349d",
    -     "tests/posttool-progression.test.ts": "071abc77f1ccb8fd75b57e24dd18df89171999fc87d74f77731e819d35ee567c",
    -+    "tests/posttool-read.test.ts": "2b70723ef1f6b55cc130dbc6ed5b3498883496c970841819c10144b90624e5c2",
    -     "tests/posttool-skill.test.ts": "49022b2d336a973563a435e37ea0611d74793e1e98298b39b474d3d9e0b078c2",
    -+    "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    -     "tests/pretool-skill.test.ts": "c298067d419b0f14821b3931707be2af1c703c1104a01de608cd68df9273a1d0",
    -     "tests/producer-consumer-bindings.test.ts": "549e0932c53a51b97d01f6673299e06d421e7b165eca37bb6b2d56991ddaa000",
    -+    "tests/reader-consistency.test.ts": "78c4114696e4c6dc34007c2a587468d8bd14f0dfb6181c4e2f73dd467193ae68",
    -     "tests/recipe-validator.test.ts": "86fed05b1920278230401b668119682c8a5da138417148dba9d5f766e77cde5e",
    -     "tests/registry-path-normalization.test.ts": "c6efe421fe2bf3f657595575c86076cd2b52110b607403d03889e3fa01bbaf71",
    -     "tests/render-ready-core.test.ts": "76e1a4892225bf9ad1909d11c68346b497120cfdd16121388162c23a0b800493",
    -     "tests/republish.test.ts": "77b4b28a39b7d66fcc28b77a6bcd88fbef5969409b9ed630d1fbf66b7a102ba9",
    -     "tests/resolve-gate.test.ts": "f82710b0e11dfa3bedbf575b8b3d7c8b9dee2222685ba4570d1173872e0617f1",
    -     "tests/rule-path.test.ts": "547a8478ef395c12f5c11d3777de7554d09badee3e2fc1077eb77244402753f1",
    -+    "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
    -     "tests/run-manifest-validator.test.ts": "b32e139151a6e3c19b28cedcb9ccb65c39e125d18a6c604c5e52a16e62827756",
    -     "tests/run-with-root-state-guard.test.ts": "02926bbc5d98b74d4b465f420617c08947559a6406f42eec8557c4d235a63177",
    -     "tests/satellite-config-gate.test.ts": "be29927d3177bb31503473d63c7dbdd80c236f2ab6def98480ff27c857fe7081",
    -@@
    -     "tests/scan-section-shape-alignment.test.ts": "5705eef11e32cb08a8e517ecf7582bff4e4f1ba5cafb49ae6a5be4c877a6ee3b",
    +     "tests/scan-mojibake.ts": "15e8496ad929162490ec394215829b4c7098491a3274368ce42c25e99233cbed",
    +     "tests/scan-section-shape-alignment.test.ts": "05237ee25818afa82b7fef79346418582221a93a4166e991c7450ffe36a4e27a",
          "tests/scan-skill-shape.test.ts": "84655cab3f2a3fb50ba2e6476f71e1c30f8283906c156d4184e346a8210c90b7",
    ++    "tests/schema-spine.test.ts": "6366105ba32b7d66d980b378e1d0883816cdc56cb794059aaceb301bf0619bd3",
          "tests/secret-field-registry.test.ts": "4f91c9ace8668a194e4269969d9c760dc25e62cb5da48d2a2c890a29492ebf0f",
    -+    "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    -+    "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    -     "tests/session-lease-held.test.ts": "d6c0a22b208810928636a3a4528f9acd2546e4d12aaedd5af83f9ff824c1ee92",
    -+    "tests/session-lease-replay.test.ts": "eb74dd064e18d6da1b5206dc79215faa01e02fc905b4a9333317c97cdb65c38a",
    -     "tests/shared-promotion.test.ts": "a515ad83334927f46cc80c63056d304e94c3d2c5e3e42cd04647dc61a0cccf5b",
    -     "tests/site-state.test.ts": "f0ebf69d2429235fef1bdfd660c213ca04fa757a0ffecd4d14a1b6dbcccca4b4",
    -+    "tests/skill-effort-pins.test.ts": "6a4a574330f1817e3248a8f65f932d6dbcc1828f201200001c3de851c5bd4236",
    -     "tests/skill-invocation-guard.test.ts": "7f8cab8910ce97c8ed0bdf27a452994c106ca7ce7c2fc56ff09743b5daf562d1",
    -+    "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    -     "tests/slot-dispatch.test.ts": "bd153f4bc03f561f3b6928568877cd8673a654936fb635a11390a7c47a9b712a",
    -     "tests/slot-render-fit.test.ts": "b8844279bb7e04825564ff940330a88a7eb274abd4eecf54408e98d73a8cf21e",
    -+    "tests/slot-render.test.ts": "17d5df9ffb49d2d2a0f91bd419c0fed84835c227587b7569f3f67a24644b205f",
    -     "tests/spec-sandbox-paths.test.ts": "4dd54f432c593f8752718fbcc1a66703a0e9cb604f455186c50ae74dff482cb4",
    -     "tests/state-fixtures.test.ts": "f9be3170216cf8a797706d901592d0e12507835416fa9499d56b20c2333df7d7",
    -     "tests/step-commit-disposition.test.ts": "44bcd10cd64c7a73f567bc310cbec2b1aa834007ba78e82766a328bbe208ae5b",
    +     "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    +     "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
     @@
    -     "tests/subroutine-registry.test.ts": "e3ba12149439f81c18aca3d55ac2c4a389454be2f581adbc27dc30395d3365a0",
    -     "tests/team-data-relocation.test.ts": "757d8d1843320e992bcec18ffee52c59d7b793f983f0c3a15ddae58866cafcec",
    -     "tests/temp-project-root.test.ts": "cb4d439527e3101501cc0a52be00836b4a952a74d02304a531a65970133adf24",
    -+    "tests/template-shared-source.test.ts": "ac9875d008787a5de65859d23609e359231ec31dde75daa148d65573ec7f8072",
    -     "tests/test-satellite-network-paths.ts": "97e5a834d28962d5cf402ff3da91ce3a6ece1bd238e701836fa9c4d59237fae9",
    -     "tests/unit-execution-lanes.test.ts": "81444ac14c6709cfad8cd7cb24c26d662e20ffd56d229095013ed0100a1d0b9d",
    -     "tests/user-phase-gate.test.ts": "880c1fb440d7146b0529bd8c03e617f36bc75735d87cf7b5b6fbc0b7f5c2d245",
    -     "tests/userprompt-controls.test.ts": "6da4c8c9445911e653f9bb1c58c46ecdeb2919c0d9c9c755db84e762ed50bbd6",
    -+    "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
          "tests/validate-handoff-fixtures.test.ts": "f8a2620527a84ceb75e208fe173c7329aba3e9096d098e6a9684ab78d3e43059",
          "tests/validate-handoff-schema-at-most-one.test.ts": "8869b898f46848b8bd8c25f43d74f2c01d955489ff816f15b689b907663ac4d6",
          "tests/validate-handoff-schema-landing.test.ts": "f07274dbea17f7a8c3481b9ba812d1d53801b9e7de94905e42d6736a195a248f",
    -+    "tests/validate-handoff-schema.test.ts": "7053ea04595f2fad726c447b5df681e873df062f7cd3d35787b3e4b9ed5ff2a8",
    -+    "tests/validate-log-route.test.ts": "facf0d9f580a49a8ea365b4bbda224c4c052871ccedd1e75ae0f475943fa21d2",
    +-    "tests/validate-handoff-schema.test.ts": "2a28a257ad49b67df5ca441c1a68d72007cc2e4dba1616daabf97cc4d3cc289f",
    ++    "tests/validate-handoff-schema.test.ts": "5f3a812342e595c69b1dc386d32ae2439ecdd68cd9fa608d7724d9b7e362faf7",
    +     "tests/validate-log-route.test.ts": "facf0d9f580a49a8ea365b4bbda224c4c052871ccedd1e75ae0f475943fa21d2",
          "tests/validate-orchestrator-work.test.ts": "9d6daa990520b03c7622757017fc6d8682ad30cc8af15ce7ff1ec51b2c1cb2fd",
          "tests/validate-paragraph-rhythm.test.ts": "32fdfb14654e7734c524878d4ce276c7f5a3dbbc050ff08615dc5a1faf1f401e",
    +     "tests/validate-parallel-execution.test.ts": "d7d4ed043c5df80c7904bf18974e13ecb35ddc5feec78d8d4a3e82657a431c7b",
    +     "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    +     "tests/validate-phase-sequence.test.ts": "b022eaee9073b8013347a780d044f4b07af443ccd1c375e1dc2e447a289f1724",
     -    "tests/validate-spec-path.test.ts": "7f0ecfa8687adbfadc237ed8eb112e6631ba683baeeaa4e4180c41796c3f21a0",
    -+    "tests/validate-parallel-execution.test.ts": "d7d4ed043c5df80c7904bf18974e13ecb35ddc5feec78d8d4a3e82657a431c7b",
    -+    "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    -+    "tests/validate-phase-sequence.test.ts": "56f898078d08b85172a88ac102d6410315897a24afa452872bcec7357d84d3fb",
     +    "tests/validate-spec-path.test.ts": "e670dc23991fa1d262a968ca64db548bc5b511f71d798c6d30ecdfd2f9b0c70d",
    -+    "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
    -+    "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
    -+    "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
    -     "tests/verify-aliases.test.ts": "93e67847223c41fb8b3db4452810fd9b8ce8d1337a68569ccd277722d3fc0a57",
    +     "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
    +     "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
    +     "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
    +     "tests/verify-aliases.test.ts": "8ab1662508cf1fcd09b8abc8c0ed2e2de527f35d92d73d28d9657ffcc3dd6858",
          "tests/walk-receipt.test.ts": "26b80f067eb1d8ba8513cd3a193e20a98b780c7e91b780f3739d3163190ee3af",
          "tests/workflow-forbidden-phrases.test.ts": "83f7524c9463240b5a060f435e141c2725e4b73afa5725abb6981a4c2cdf2ee8",
    --    "tests/apply-change-proof.test.ts": "f9f481a92445346f92cac13613c00087b23cc88ce8ec8d36aded8a27bd479824",
    --    "tests/apply-change-routes.test.ts": "a4d1a9c53e52559adf1494d5e178cbb9d22aeeab6b611e964550f99309d0576e",
    --    "tests/batch-assignment-staging.test.ts": "0576c82e39998d4cd688d5538ff8df992d6d7b16951e14b4bae3fb8606a19905",
    --    "tests/browser-path-policy.test.ts": "646f9fc61c7ea75ef8566789b44642980050303c3b8b45e36b374bef09468029",
    --    "tests/browser-policy-hooks.test.ts": "6500e0a8721fb180466b519db9eedc16f9d547e2538eb30c81ab18555196f2d7",
    --    "tests/browser-policy.test.ts": "8207f53d933e798b5f0b2329f77a8f774643582ebbcc138025ef050e46d51581",
    --    "tests/business-write-process.test.ts": "3965ca23d00b39fa734b9262243f5a128588d1d46632116e49011dbf2cfd86bf",
    --    "tests/context-acceptance-consumer-lock.test.ts": "41303c149c59a502f7593a5bdbea475697f0c99be99c2c4f04e2885205fd2bc2",
    --    "tests/default-browser-policy.test.ts": "7dd4e6cc9a10cac88a1e0cbf81713311b3ec7a079a798e6d10e11acc201e64c3",
    --    "tests/extract-worker-reads-proof.test.ts": "86268810c3731242023d3edbb720818c5658ce268784554ba33885eebd3cfc8d",
    --    "tests/hook-syntax.test.ts": "9a25bb664eb19a3b3ba732a53df15987ec797ecaf8f4b8861b9023fc9063c062",
    --    "tests/inject-context.test.ts": "ba68dd55d413d8a4f6721361958eddb2929c7df2b0f1b7259b7a7b1918faa31e",
    --    "tests/pretool-bash-lease.test.ts": "a9bffff664e5243af484fc70ac86e04c7bc60b6de7d3bc7bc5a799d4a3d8b7ed",
    --    "tests/rule-pipeline-order.test.ts": "a7a64e4287a744d3e53d8f9eaff49e492ccade2fa938e94815aed0abc5484982",
    --    "tests/validate-deploy-accounts.test.ts": "0f6a25fa9b203a279f87fb78a156abf0da7b61129738c9206e940ea22e84f9ac",
    --    "tests/validate-partner-identity.test.ts": "a438c3e23f5854709c79cbaa61c0edf07d7ec725699813399234e172720ddd93",
    --    "tests/validate-yaml-frontmatter.test.ts": "5d2aa3e1dccca4d4e98ecc07e2b4f7676ce6839ba0b814140eecc0eb69323eab",
     -    "tests/write-lane-reachability.test.ts": "5b654c7e202ebd29e3e11c060c0cd096490b2e203b947e402e5e58ac3a9f6de3",
    --    "tests/batch-lane-fixtures.test.ts": "e399216b032c72afc95294d773afe959b0df904a5cd04ccfbff886bc41cedbae",
    --    "tests/batch-scripts.test.ts": "8ad40cea22744169010cfec72ba659d96783d19156572590fb467d39fb04f448",
    --    "tests/conditional-consumer-ts-binding.test.ts": "824e556fc9a9b3b1d0870f2979214c748d56992e62f1d63895cc69ebce5aa82f",
    --    "tests/content-authority-normalizer.test.ts": "7acd319090e3ad2f42bbdbf31fd7ed482593b4c4d9dd1132c5c28838ddff0da3",
    --    "tests/context7-connector.test.ts": "fe3bd4cf36d64ee5c82867211999a2c6016ad830562b07c3ae28dec267dd1078",
    --    "tests/dispatch-outcome.test.ts": "15c4178a2a015459b7b410b114444e59748eb1418aa66143f0c1d108eafc5e9a",
    --    "tests/docs-identity-proof.test.ts": "75542652809e6bc11245b2b7af629363a830601902aafedb2567c745688919aa",
    --    "tests/gate-repairs-adapter.test.ts": "f9d64b687eb445fcbe5039f44667137f3b5b874d30e1fcb11af4cee362722b37",
    --    "tests/hook-state.test.ts": "cbe629962765b78b1a8a35c09767682ce3f480468b3af9f0f6ab2503b5653c75",
    --    "tests/internal-gate-function.test.ts": "508d84a5bbcb4243dd9d5c7822f1d7d8508207969f887d10b1341164cef7c29e",
    --    "tests/internal-gate-proof-resume.test.ts": "09c295d01b3c0fa9468f23c973a6c04f8c5acaf9c4a3eed73b6ab553adee1fde",
    --    "tests/log-facts-contract.test.ts": "bacc46966066f25715ec48fdc1a235c033359c8006d9f7a933d5361e735149fe",
    --    "tests/log-facts.test.ts": "e981166bdca7f7af8584b8a4f13c164aeeb7296792d2240441ff1cb72adc9649",
    --    "tests/posttool-read.test.ts": "2b70723ef1f6b55cc130dbc6ed5b3498883496c970841819c10144b90624e5c2",
    --    "tests/session-lease-replay.test.ts": "eb74dd064e18d6da1b5206dc79215faa01e02fc905b4a9333317c97cdb65c38a",
    --    "tests/skill-registry.test.ts": "1b9983171df45a447e5a2813870e2aa8e5f09d4b0aeaefa17ff97cd86a5851b0",
    --    "tests/template-shared-source.test.ts": "ac9875d008787a5de65859d23609e359231ec31dde75daa148d65573ec7f8072",
    --    "tests/validate-log-route.test.ts": "facf0d9f580a49a8ea365b4bbda224c4c052871ccedd1e75ae0f475943fa21d2",
    --    "tests/validation-profile.test.ts": "382dc8bfd0cd6b905fac00c166f54ce29364bbc9fd925033e057779efad8c561",
    --    "tests/handoff-resolver.test.ts": "2c071204c09d771c6092888267d8456d17b4b28e2905caf751f0a0f4933bf690",
    --    "tests/phase-advance-replays.test.ts": "821696f2d49f2f5fc7828303c3055f4328d21c3bd9f725b0e5c7ed84e67de6f8",
    --    "tests/selection-fields.test.ts": "172474645eacfdfc2d16ee463d4dd32fef677caeb17bbc31b254e66c4b2b7b75",
    --    "tests/selection-import.test.ts": "a19993b12fccb39327349c09bdaf9c6b92a43c385987e687e350c2f923a7464d",
    --    "tests/analytics-config-contracts.test.ts": "9c59f75eeb7690ed710cfa45ce29bb704297ee5a9ff285ca83dd754c7d1cfb13",
    --    "tests/bun-runtime-pin.test.ts": "5490e89d8475c43df8db12f2aeace0fdf5b3b3d735fb334d665f3c54d5d81a06",
    --    "tests/check-shape-inline-trace.test.ts": "8e35205ba02fef85841e3ce36f1e8c49ec3adc7e8134d6ee30257cade3aefc85",
    --    "tests/context-paging-walk.test.ts": "2de594ab388cd1237fd6e3f8865a9ab9bdde69b579ccfc4383f2f486b39661d9",
    --    "tests/contracts-verify.test.ts": "9f78a89cc4c3c31a1de5efdd493af98ce8f624cd627a6496ac553d65a45ae5ce",
    --    "tests/csp-build-materialization.test.ts": "29b7c98cb8b9ea56353d592a4088d13e5e5ca16d222c01828a4818e6e5d4350e",
    --    "tests/csp-compiler.test.ts": "26d96815bf15856c7476ef3f40d4f87bda27f2c4149c0fdc94c550f5e0628c80",
    --    "tests/csp-spine.test.ts": "3e2b8cee37ce6666687cb70caa07a146241f37a21623a4b2f4c8c7236527ed2d",
    --    "tests/gate-route-binding-live-list.test.ts": "c66e1a326c6de2c21ce89bd542b86e91d3e58ea0dbb3e313fb666417b514981f",
    --    "tests/gate-route-binding-replay.test.ts": "dbdb17eb4e73073fdb4827742a115e8f752944f601a0a386464869337b1407b8",
    --    "tests/gate-route-binding.test.ts": "36a0b3ce6d7364e1bb934b6623d9dbdd990e7f276160c59e25b0f98e75b5068c",
    --    "tests/parallel-execution-mandate.test.ts": "6b0544b1b548f6596adaef5b4dbc92602eb1bffed760f62fd651599557bae1a9",
    --    "tests/skill-effort-pins.test.ts": "6a4a574330f1817e3248a8f65f932d6dbcc1828f201200001c3de851c5bd4236",
    --    "tests/slot-render.test.ts": "17d5df9ffb49d2d2a0f91bd419c0fed84835c227587b7569f3f67a24644b205f",
    --    "tests/validate-handoff-schema.test.ts": "967c502dc7214129bbd1ea2a0395cb39178af426c39183929e366bd7cd3524d1",
    --    "tests/validate-parallel-execution.test.ts": "d7d4ed043c5df80c7904bf18974e13ecb35ddc5feec78d8d4a3e82657a431c7b",
    --    "tests/validate-phase-sequence.test.ts": "56f898078d08b85172a88ac102d6410315897a24afa452872bcec7357d84d3fb",
    --    "tests/verification-gates.test.ts": "b35e5669282c0ac1da4b95e6de72d0111b0ba77c2e8a388cd7750712c5d5f028",
    --    "tests/family-resolver.test.ts": "4d0ade650387818ed0c8c97b3655e6e435f96aec87e7d693ce8f97f7e9b5741a",
    --    "tests/composition-authority-spine.test.ts": "c563e84a5358a9eb6773dbaa7957faddc4fc9fe0202e40eb19601e79e1925d85",
    --    "tests/batch-size-fit.test.ts": "d45f4eafdd0863b855721d2b4de63b62ea871e3c78355293cc4b5dc78245a874",
    --    "tests/family-artifact.test.ts": "f4b63e8986b84e978dddb73b177d59cf8e81e5e929b5ab4a566edcc46b8a3f3f",
    --    "tests/family-secondary-conflicts.test.ts": "f9acba456066513a59b436fe3cd9399106b4b02e2c617dbeaf647cc1dfdbd68f",
    --    "tests/composition-spine.test.ts": "6ba30c2984ffcfa65a3cca9b1dff63661013388bdd9bd9f1e4a2d4ad015fcc8c",
    --    "tests/reader-consistency.test.ts": "5df041f44efe364d6113d333249dee787a7df53436fb42a7e96de12838b325f6",
     -    "types/contracts.ts": "7e8c8dcced70ebaf4185c11ce3b3c2123356abe0bdbfe01e670165ea203dfe61",
     -    "types/index.ts": "9ce1081d43e62bcbccfebf75083064cc275b544939a67df76483df9f3f07af50",
     +    "tests/write-lane-reachability.test.ts": "cc03a754604dca02872400b20b3ccea2ab086400b5b9e7414ffd540dcb9bbb1d",
    -+    "tests/client-voice-spine.test.ts": "acb964dc906a5261450c821cc1bbccefa8b1461ec505d90b593202680b1152c0",
     +    "types/contracts.ts": "70fc59daa5a1af2d8dccdf5cfcde1cb5d1184126f76ffb4b79af4ac8fd073b4f",
     +    "types/index.ts": "4b1c9331559ac1bdbd5bd845fbca49928d521ba5244042e99072e5b3ad4e40c0",
          "userprompt/userprompt-controls.ts": "8757172cf2353d065d719ee70685712eb90f4ecc85d84d45236862183b9a1a74",
    +-    "validation/business-write-gate.ts": "e652ee459a9f0572cca30101dd0dfd7fe6890ca7c6ddf0d9829cd268a32c09f6",
     +    "validation/business-write-gate.ts": "6223602ac0dfd6f91d71054dd15a2b98bbfda491169144a57bed13d4fd320ad6",
          "validation/freshness-predicates.ts": "02e5ac061b5f00962ea64443eaf74e30e88dbd61760ef80b2830f4de928e80dc",
          "validation/skill-naming.ts": "6efc8ff3743f3bbb3b093ad037c4b1cf376b95e6d7fb3c1ffdd89bd8187bbfb7",
          "validation/validate-batch.ts": "35e745ed09d577b96dfb0f0f32abfd2512416f5a792ed8d62e3e4165d368a428",
    -     "validation/validate-body-blocks.ts": "1a33a158a6271301a10f0fee2480ef152ded01eb963f92482c4b16c47552b552",
    -+    "validation/validate-deploy-accounts.ts": "212de96705818eceac27ec507117b58b4d3e743d8b0dd164ecf95d8206011ad8",
    +@@
    +     "validation/validate-deploy-accounts.ts": "212de96705818eceac27ec507117b58b4d3e743d8b0dd164ecf95d8206011ad8",
          "validation/validate-fork-scratch.ts": "2095bf24c8def05e2218a29e28f0098788b9c835e0c2eca324a42b5d6563c54c",
          "validation/validate-handoff-fixtures.ts": "dc9c4170b61742dd36f4fb5255e94dadeae65b677d4e0835bf698fd24958e980",
    +-    "validation/validate-handoff-schema.ts": "43a9ec30fa5a4192dd8522b7d31ec539649f8c63afe09b6800683824a0ed1a9c",
     +    "validation/validate-handoff-schema.ts": "a65ca53ed5e21c5cf70bed574a79b81fc5e9508eaa744322a135ff55d8c4cfd2",
    -+    "validation/validate-log-route.ts": "3d82280ceba73a3d6d58f5c4883460097fd9d1e585368fff7f4bc690673e1261",
    +     "validation/validate-log-route.ts": "3d82280ceba73a3d6d58f5c4883460097fd9d1e585368fff7f4bc690673e1261",
          "validation/validate-log-size.ts": "b15cb211885b407907b40d61c4cbef63e090e13527f31aaf28b63d0a4b4d4b54",
     -    "validation/validate-orchestrator-work.ts": "e609db0ede024a4259a04804e149140da52f07e7ec21ea981f90280d9930be37",
     +    "validation/validate-orchestrator-work.ts": "8b2152f662600b706faf9956c4fe1bf070fd3018e99630e9796ccdb384d7e05a",
          "validation/validate-paragraph-rhythm.ts": "8fcfd5bb17fe39d13a4b67c52922bce641d6ed8c815e435b284db72bf59995c7",
          "validation/validate-parallel-execution.ts": "5a9f9eda78b4272879afa1c9f6cb53e75ce670a45c8c0cdc7f459d0d3609603a",
    -+    "validation/validate-partner-identity.ts": "199844517b0ec722b4e54c02aea803b4cd0d1e56eddc386f23a94e0ae425abd1",
    -+    "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
    -     "validation/validate-producer-consumer-bindings.ts": "d36a17d8a15b56ca2ea40cd24d6b63c1e53eea4987a53f5e4733e0d92fc366b4",
    -     "validation/validate-progression-tuple.ts": "e7e6f0efdb2dbea48efbfe9a2522637a38f549c078a60d452a37eccec51e12af",
    -     "validation/validate-section-contract.ts": "f9b7aad8be23b40b75e11e76d6178c9cbc8ce048c1b1608861773e6c052141d5",
    -+    "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
    -     "validation/validate-skill-deps.ts": "7272a6d5705495ddd1a014cc5d89932f3cfd029d393e1ff43121656b52306422",
    -+    "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
    +     "validation/validate-partner-identity.ts": "199844517b0ec722b4e54c02aea803b4cd0d1e56eddc386f23a94e0ae425abd1",
    +@@
    +     "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
          "validation/validate-state-transition.ts": "71e32a327c50c777e9e7e5b02233754525cc495366ca23d080eea0d781c20234",
          "validation/validate-tool-budget.ts": "3dad691d0629520c11b5244cc7cbd4c32860609b359e03b275efd2a0e018bdb5",
     -    "validation/validate-write-lane-reachability.ts": "f812ea6f2f2c2673b7c904cf5c38624c12392d99eea004fd34e045e3259d7c9b",
    --    "validation/business-write-gate.ts": "e652ee459a9f0572cca30101dd0dfd7fe6890ca7c6ddf0d9829cd268a32c09f6",
    --    "validation/validate-deploy-accounts.ts": "212de96705818eceac27ec507117b58b4d3e743d8b0dd164ecf95d8206011ad8",
    --    "validation/validate-handoff-schema.ts": "43a9ec30fa5a4192dd8522b7d31ec539649f8c63afe09b6800683824a0ed1a9c",
    --    "validation/validate-partner-identity.ts": "199844517b0ec722b4e54c02aea803b4cd0d1e56eddc386f23a94e0ae425abd1",
    --    "validation/validate-spec-path.ts": "3749c8b7005497e91427107f1d1ad3ef7b602d20ebafb8a6493a7013d262facb",
    --    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185",
    --    "validation/validate-log-route.ts": "3d82280ceba73a3d6d58f5c4883460097fd9d1e585368fff7f4bc690673e1261",
    --    "validation/validate-phase-sequence.ts": "3634a090be570a41a98bbc254897185facab0dc64b292032e8d6c4013421cb17",
    --    "validation/validate-selection-fields.ts": "1aa5c4b4c99b6a4cb77ebd81de3e9da00bef281d706a71eecd5cc97cc23ea330",
    --    "index.ts": "ec381977ee06d7fbedad73f6caf7d292376f8ef86a8c528edc1f71869684444f"
     +    "validation/validate-write-lane-reachability.ts": "d432daedd95cce1b4500faa3b814c218d490bd27e181034e1e1b87c1771dbe58",
    -+    "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185"
    +     "validation/validate-yaml-frontmatter.ts": "36097c3b6317680f5ed302be72ff15ba65a2cbc6ad28f6c3881f694a82fce185"
        }
      }
      \ No newline at end of file
```

### Merge verification result

All configured checks completed with exit 0 on `a7751c48c6db3ccfed5b5fcf725b90208a17646a`, with AKROGON_BASE `0892ca8e2e395504a1bafdbf727d74a50714faa8`. Logs: `/tmp/akrogon-1000/business-output-auth-e13504a2fd6d/boa-merge-checks-f2Whyt/`.

- parity.log, contracts.log, test.log, test_changed.log: exit 0, frozen install/lock used for each.
- selftest.log: exit 0, 2690 pass, 11 todo, 0 fail, 18266 assertions across 184 files, 111.36s.
- verify.log: configured merge check framework:verify exit 0. Its core/rest commands completed in 486.97s. Variant-parity's opacity failure was its intentional `fail-end-state` fixture, followed by `[PASS] fixture fail-end-state (expected failure on scenario:faq/open)`.
- git diff --check origin/main...HEAD passed. Removed only the untracked Python __pycache__ directory generated by verification. No implementation changes or additional commits after rebase.

Gathered all ten leaf briefs under the client-voice-writing epic for completion context. No unresolved Fix, operator action or held reusable Nit remains. Ready to record the tested head and invoke the command-owned push.
