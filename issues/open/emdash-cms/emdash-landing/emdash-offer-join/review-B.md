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
