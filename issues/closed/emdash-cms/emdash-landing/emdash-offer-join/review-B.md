# Review B: emdash-offer-join

Verdict: **fix**. Initial blind review, phase `check.review`.

- Base: `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`
- Reviewed head: `cec45302738dcabef27ac9e1c9c169b2e5d1a767`
- Worktree was clean. Debate is off, so positions/rebuttal artifacts are absent as expected. No peer review was read.

## Blocking findings

### F1. Required deployed proof and cleanup are missing

`implementation/report.md` explicitly says U7 was never started and criteria 10 and 12 are unverified. Live listing confirms there is no `implementation/hub-run/` directory. These criteria require provisioning the agency hub, adding the second offer, ending that offer with `gone`, keeping the deployed receipts/captures, and proving resource cleanup by listing, at the final commit. Local REST tests and a `joinDeploy` double cannot prove the Worker preview, Builds join gate, live cache purge or cleanup. This is a material verification gap against brief criteria 10/12 and plan U7, not an optional future production check. Complete that proof and retain its evidence before handoff.

### F2. Resume accepts a recorded media ID that no longer exists

Location: `.claude/skills/dev-build-emdash/scripts/add-offer.ts:417` (`verifyReceipt`), media step at line 490.

Realistic source: after schema uploads the offer's media, the agency admin deletes an uploaded item through EmDash's media API, then resumes the offer run. The receipt still records that ID. `verifyReceipt` reads collections, fields and draft entries only. `uploadOfferMedia` skips the done media step, and entry data continues to reference the deleted ID. Consequently resume does not stop with `RECEIPT_DRIFT` before further work and can carry missing media into routes/publish. This breaks brief criterion 6 and D6's recorded-ID read-back contract.

Live fixture evidence: the real authenticated DELETE returned 200, GET of that media ID returned 404, and `verifyReceipt` accepted the receipt. See `implementation/review-B-evidence.log`. The existing drift test deletes a collection and does not cover recorded media. Read the recorded media back before advancing and add the missing-ID resume case.

### F3. A valid draft checkpoint cannot finish after interruption

Location: `.claude/skills/dev-build-emdash/scripts/add-offer.ts:548`, lines 561–562, and line 712.

Realistic source: a process termination or failed disk write after the first awaited receipt save at line 561 but before the second save at line 562. The draft entry and its ID/revision are already persisted in `draft_entry`, but `entry_id` is absent. On restart `createDraftEntry` returns immediately because `draft_entry` is done, so it never finishes the second receipt step. The schema run reports success, then `runAddOfferRoutes` permanently refuses `STEP_NOT_DONE: ... entry_id`. The stored ID is sufficient to finish without another create.

This breaks brief criterion 6's stopped-after-entry-create resume scenario and D6. The existing resume test calls `createDraftEntry` to completion and therefore stops after both receipt writes. A diagnostic using the exact intermediate checkpoint on the real fixture reproduced `resume_entry_id_done=false` and the routes refusal. That constructed checkpoint is supplementary evidence of the traced production interruption window, not a separate source. Persist the related receipt state atomically or finish the missing step from the recorded draft ID. Add a check covering interruption between these saves.

### F4. Running offer variants are absent from the unchanged-output baseline

Location: `.claude/skills/dev-build-emdash/scripts/add-offer.ts:568–578`, `servedChecks` at line 934.

Realistic source: the existing launched `spring-sale` offer has the real `/spring-sale/v/alt` route, produced from the kit variant route and `test/landing/src/offers/spring-sale/variants.ts`. Adding `autumn-promo` discovers existing routes only from collection `urlPattern`, so it saves `/spring-sale` and omits `/spring-sale/v/alt`. `servedChecks` derives every running path exclusively from those saved keys. Its success therefore does not verify the running variant's status, HTML or assets.

Live fixture evidence: `/spring-sale/v/alt` returned 200 while `captures_before.routes` contained only `["/spring-sale"]`. See `implementation/review-B-evidence.log`. This is a current omission in the required proof, against brief criterion 9's **every running offer's routes** and D12. Existing tests cannot catch an unchanged main route with a broken running variant because that variant is never captured. Include the existing offers' real variant routes in the baseline and served checks, and test a variant-only failure.

## Verification and documentation

Read the plan including implementation notes, locked design, brief, report, reference index, skills/hooks area entry points, changed skill/subroutine/extension/blueprint docs, and affected kit/deploy contracts. No `AREA.md` changes occur in this diff. The changed docs' resume/read-back and every-running-offer proof claims are contradicted by F2–F4. No separate doc-only blocker or reusable lesson was added.

Accepted the saved passing evidence for required checks on this head (`final-cheap-cec453027.log`) and conversion (`test-emdash-conversion-leaf-cec453027.log`). The report records offer-join and launch suites passing on `7fc625b27`, with only conversion-test fixes between that commit and the reviewed head. No general suite rerun was needed. Independently ran a focused diagnostic against a newly copied real local EmDash fixture through the existing write-profile/build-seed/fill-local flow. It exited 0 and recorded the failures above as diagnostic results. The fixture server and scratch project were stopped/removed. The temporary diagnostic script was removed after preserving its result log.

No implementation code was changed during review. No `.env` file was opened or edited. No failed configured check occurred in this review, so no base-red rerun was triggered.

## Re-check after check.fix (2026-10-03)

Verdict: **fix**. F2–F4 are resolved. F1 remains a final-proof gap.

- Current base: `23fe386316be7f45e4d79e3eb171c936653a109c`.
- Previous reviewed head: `cec45302738dcabef27ac9e1c9c169b2e5d1a767`; its rebased equivalent is `89a41c2a1`.
- Reviewed head: `4afe7e83dbe54e651a18328bba4deb849bdeb81f`.
- `git range-diff` established the rebase mapping. Reviewed the repair range `89a41c2a1..4afe7e83d`, including the extension draft-stage binding, daemon startup/replay changes, end-offer legal-route check and changed docs. Worktree clean. No peer review was read.

### F1. Final-tree deployed proof remains unverified

The original absence of deployed evidence is repaired: run3 retains the completed add-offer receipt, three successful preview comparisons with captures and trace, successful served checks including `/spring-sale/v/alt`, a completed `gone` end receipt, successful ended checks, and authenticated cleanup inventories/read-backs. The inventory matches baseline with no named fixture remaining. Publish time-to-show was 16 seconds. The draft-stage bring-up correctly records the three new routes at 404 and the running routes at 200.

However, the report identifies run3 as a detached run at `eac327d6d`, with an uncommitted live repair to `end-offer.ts`. Its last end run finished around 07:20 UTC and cleanup around 07:21 UTC. The reviewed commit `4afe7e83d` was created at 08:36 UTC and also changes the local daemon startup used in conversion. There is no final-head live rerun or retained source snapshot/diff establishing that the successful run exercised the final reviewed tree. The fixture suites on the final head establish local correctness, not final-tree Worker proof.

This retains the existing F1 against plan U7's final-proof item, D14 and criterion 10's rerun trigger (any repair, final commit), plus criterion 12's deployed end proof after the end-offer repair. No new behavior defect is alleged. Complete the required live proof from the final tree, using the plan's verified-checkpoint restart boundaries, and retain receipts/captures plus cleanup listing evidence. If the live run already used identical final source despite its recorded HEAD, retain evidence of that source equivalence rather than relying on the earlier HEAD alone. This is required live verification for A, not an operator-only action or an in-scope code repair for B.

### Resolved findings

- F2: `verifyReceipt` reads every recorded media ID through `getMedia`; 404 becomes `RECEIPT_DRIFT`, while other errors propagate. The final-head suite records the real media-delete/resume test passing with no create request.
- F3: a completed `draft_entry` with no `entry_id` now completes that receipt step from the stored ID/revision without a new create or list. Both the direct helper and full schema-resume regression pass in the final-head suite.
- F4: the baseline includes the running offer's main route and names from its real `variants.ts`; served checks consume those baseline paths. The variant-only content-change regression passes, and run3 independently records `/spring-sale/v/alt` in the baseline and served checks.

### Verification and scope

Accepted `implementation/evidence/checkfix2-suites-4afe7e83d.log`: offer-join 133 pass, launch 133 pass, conversion 489 pass, each with zero failures. It includes the new media/checkpoint/variant regressions and the legal trailing-slash check. No repetition of those suites was needed.

Independently reran current-head checks because retained current-head hook/check logs were missing: `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:typecheck`, `bun run hooks:selftest`, and `bun run hooks:verify` all exited 0. Parity recorded 17 pass. Contracts emitted existing warnings in unrelated audit subroutines and returned `contracts: ok`. Hook/typecheck evidence is in `implementation/evidence/recheck-B-*-4afe7e83d.log`; parity/contracts terminal results were also retained in this review session.

Read the affected subroutine/extension docs and reference/area entry points. Their changed deploy-directory, token precedence and draft-stage claims match the live contracts. No `AREA.md` changed, so no changed-area path audit applies. No separate documentation defect or reusable lesson was found. The report's existing off-site end/deploy limitation was not introduced by the repair and does not become a new blocking finding in this restricted re-check.

No code was changed, no `.env*` was opened or edited, and no live resources were created during this review. All reruns passed, so no base-red comparison was triggered.

Phase result: `akrogon phase emdash-offer-join check.repair --slot B --verdict fix` returned `moved check.repair`.

## check.repair (2026-10-03)

Head remains `4afe7e83dbe54e651a18328bba4deb849bdeb81f`. Read the latest re-check findings: F1 is the only open Fix; F2–F4 are resolved. No operator-only action is open.

### Handed to A

- F1: establish the final-tree deployed proof for U7 and criteria 10/12, either through the required final-tree live run or retained evidence that the completed run used identical final source. Required live runs are excluded from B's repairs by the check-issue skill.

No doable code/documentation Fix remains for B. No implementation edits or commits were made. Current-head passing suites and configured checks remain the evidence recorded in the re-check above; without a code change or new concern, they were not repeated. No live resource was created and no `.env*` file was opened or edited. U7's final-tree verification remains unfulfilled and is explicitly handed to A rather than claimed complete.

Phase result: `akrogon phase emdash-offer-join check.fix --slot B` returned `moved check.fix`.

## Re-check of final-tree run4 (2026-10-03)

Verdict: **nits**. F1 is resolved; F2–F4 remain resolved. No blocking Fix or operator action remains.

- Base remains `23fe386316be7f45e4d79e3eb171c936653a109c`.
- Previous reviewed head: `4afe7e83dbe54e651a18328bba4deb849bdeb81f`.
- Current reviewed head: `018ab8bd58a45a1b460178bcd17f4a847e487a4e`.
- The repair diff is empty. The new commit contains metadata only: both heads have tree `6b2a15c7c1cbed3c3e2175264c79214cb38f53b3`. The framework worktree and retained detached U7 worktree are clean; the latter is still at `4afe7e83d`. There is no framework code change to flag or re-test.

### F1 resolved: final-tree deployed proof

Read `implementation/report.md`'s run4 entry and `implementation/hub-run/run4/RUN4.md`, then inspected the retained project and result artifacts. This establishes U7's final-tree proof and criteria 10/12, with the fixture notes below. The operator's recipe-correction and browser-skip decisions apply to this review.

- F5 PASS: the canonical hand patch `bc8e41c1f` is absent from the retained project's HEAD ancestry (`git merge-base --is-ancestor` exits 1). Project HEAD is `be4c5cd`, following `11ba751` plus offer source data, as documented in RUN4 N2/N3. `git diff -- src` is empty. Both generated autumn-promo routes retain the workers.dev `siteUrl`, not the manually pinned hub hostname. The remote reset/read-back and subsequent normal push are retained in `repo-reset.log`, `proj-sync-11ba751.log`, and `join-push-5.log`.
- F6 PASS: independently read the retained `dist-static/.build-origin.json` and `dist-emdash/.build-origin.json`; both name the same workers.dev origin. The approved main/early/late HTML canonical links use that origin too. `scripts/mkapproved.sh` obtains SITE from the build-origin file. The original PREVIEW_MISMATCH is the corrected run recipe, not a leaf defect.
- F7 PASS: the add-offer receipt has all twelve steps done; preview compare is ok for all three offer routes, with captures and `preview-compare/trace.zip` retained. Served checks are ok, all three offer routes and both running spring-sale routes are 200, and diffs are empty. Bring-up records `join_stage: draft`, new routes at 404 and running/setup routes at 200. The end receipt is complete; ended checks show three sources 410, both legal routes 200, sitemap omission, and nine unchanged routes with no diffs. `add-offer-publish-2.log` and `end-offer-2.log` each record exit 0. Cleanup inventory shows no named hub remaining and authenticated resource read-backs are 404; the custom domain is absent from the authenticated domain inventory. The build-token inventory exception is recorded as N2 below, not described as exact inventory equality.
- F8 PASS: run4's `head.txt` and the retained clean detached worktree establish execution at `4afe7e83d`. Current `018ab8bd5` contains exactly that tree. RUN4's recipe corrections did not modify framework code.

The browser failure does not need an environment skip now: the final `convert-5-run-gates.log` records script-execution passing and 16 pass, 0 fail, 0 skip after browser pin repointing. The earlier machine/browser failure and the operator-authorized recipe correction do not hold this leaf.

### Nonblocking notes

- N1: two uncommitted scratch fixture pages remain in the retained project (`src/pages/privacy.astro` and `src/pages/autumn-promo/disclaimer.astro`). RUN4 N4 explicitly records their addition and deploy after the first end attempt failed because the fixture lacked legal pages. These are fixture additions, not the removed canonical patch or edits to generated routes/framework source. The end proof is therefore conditional on this augmented fixture and a fresh unchanged baseline. Deferred because legal-page presence is an input of the intended offer-end flow and no defect in the leaf's preservation behavior is shown. Evidence that the leaf deletes/redirects existing legal pages, or that the additions hide an offer/running-route regression, would promote this to a Fix.
- N2: `cleanup-verify.log` shows removal of build token `744b5171-6276-4fca-b3d8-da8848835d19`, named `merino-baby build token`, which was present in the initial inventory. RUN4 calls it the run's own token but retains no creation/ownership proof alongside that claim. Hub-resource absence is proven; exact return to baseline is not. Deferred because the token's ownership and any affected integration are not established, and no leaf code defect is introduced by this evidence-only repair. Retained token creation/ownership evidence resolves the concern; evidence that an unrelated active build depended on the removed token would promote it to an operator finding with that owner and recovery action.

### Verification disposition

Reused current-tree passing offer-join/launch/conversion suite evidence and the independently passing configured checks recorded in the previous re-check. No source change, missing check evidence, or new code concern justifies repeating them. No AREA/documentation behavior changed in this repair. No code was edited, no `.env*` file was opened or edited, and no live mutation was performed during review.

Phase result: `akrogon phase emdash-offer-join merge --slot B --verdict nits` returned `moved merge`.

## Merge pass (2026-10-03)

- Prior reviewed head: `018ab8bd58a45a1b460178bcd17f4a847e487a4e`.
- Old base: `23fe386316be7f45e4d79e3eb171c936653a109c`.
- Fetched/rebased target: `origin/main` at `85ffb8cc32f7d49bd76f1a3049e81ee24e813023`.
- Rebased head: `aaab8aed701ce6916338067f5de4e62752fa476f`.
- Rebase completed without conflicts. `git range-diff 23fe386316be7f45e4d79e3eb171c936653a109c..018ab8bd58a45a1b460178bcd17f4a847e487a4e 85ffb8cc32f7d49bd76f1a3049e81ee24e813023..aaab8aed701ce6916338067f5de4e62752fa476f` maps all sixteen commits with `=`. Refreshed AKROGON_BASE is the fetched target above.

Configured checks ran sequentially in the worktree with that AKROGON_BASE. Parity, contracts, test, test_changed and selftest all exited 0; selftest reports 2066 pass and zero failures. Logs are retained as `implementation/evidence/merge-B-<key>-aaab8aed7.log`. `framework:verify` is still running at the time of this entry, with its output retained in the corresponding verify log. No push has been attempted yet.

Reviewed both seats' findings and the completion epic's ten leaf briefs. N1/N2 remain evidence-specific notes without an established reusable implementation mechanism, so no lesson was added. No code was changed, no live resources were mutated, and no `.env*` file was opened or edited by the merge seat; configured checks may read the committed non-secret template as permitted by the merge skill.

### Checks complete and pre-push gate

`bun run framework:verify` completed with exit 0. Every configured checks/merge_checks command is green, with its own log retained above. The long site-navigation integration runner recorded `ok: true` and no failed checks before the verification process exited normally.

Corrected inaccurate test-change citations in the rebased empty metadata commit: the route-fidelity/simple-banner changes address real daemon socket-path failures, not the media/resume/variant cases; the handoff-schema change records the known required/optional input conflicts. The extension citation now states that it adds cases without changing existing expectations. Final head is `1ceb1feb65d60f7e2aae64682d485e7532e9bd04`. Both the tested `aaab8aed7` and this head have tree `8f2af3fb6ad222102581cf6c67bd1c4d80529146`, so neither code nor integration changed and the successful checks are reused.

`akrogon phase emdash-offer-join merged --slot B --check` returned `ok`. No advisory commands are configured. No push was made before this gate.

### Push retry and confirmed result

The first `git push origin HEAD:main` was rejected non-fast-forward. Fetched target `6a37f3d3449e464f4ebb58769af69465a93b3e12` and rebased without conflicts to `c0e313137ae24f0d2e9428a6b9c2f908719a4dc2`. Refreshed AKROGON_BASE is that target. `git range-diff 85ffb8cc32f7d49bd76f1a3049e81ee24e813023..1ceb1feb65d60f7e2aae64682d485e7532e9bd04 6a37f3d3449e464f4ebb58769af69465a93b3e12..c0e313137ae24f0d2e9428a6b9c2f908719a4dc2` again maps all sixteen commits with `=`.

The remote advance contains only `issues/` records and `learnings/` entries. `git diff --name-only 1ceb1feb65d60f7e2aae64682d485e7532e9bd04..c0e313137ae24f0d2e9428a6b9c2f908719a4dc2 -- . ':!issues/**' ':!learnings/**'` returns no paths. Source, tests, dependencies, runtime configuration and configured checks are unchanged, so all successful checks are reused under the skill's unchanged-code/integration rule. The refreshed pre-push `--check` returned `ok`.

The second `git push origin HEAD:main` exited 0 and confirmed the fast-forward `6a37f3d34..c0e313137`. Completion-owner context (the ten EmDash epic leaf briefs) was gathered before the phase command can move the epic folder. The following lifecycle operation records merged completion; its observed terminal result is reported in the session.
