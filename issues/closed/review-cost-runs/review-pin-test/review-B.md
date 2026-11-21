# Review B — review-pin-test

Date: 2026-11-20  
Base: `31b108679c04f3e5c63d38e3ae99b5d59b5b7d20`  
Reviewed head: `376b7fb3dc0c9c92d00cc3ea34096de20229a2d2`  
Verdict: **fix**

## Fixes

### F1. Satellite recording replaces the fixture after its verifier refuses the run

The real `capture-review.ts --case record` launch on `6eed5d2308` exited 0 and logged the satellite fixture as recorded (`implementation/check-record-review-1795190075239-1963025.log`). Its saved output in `e1b559c43d:.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/verify-network.json` shows status 1 and `VERIFY_PHASE_ENTRY: blueprint_bindings.network_id is undefined`. The current committed fixture records status 0.

Removing the premature verifier in `rebindSatellite` gets both capture cases past the old refusal. In record mode the next verifier at `capture-review.ts:438` still runs without the bound content-verify phase entry. The verifier also requires a matching copy verdict. The driver serializes its failure and then deletes and replaces the fixture at lines 576–581. A real re-record after a pin change can therefore overwrite a working artifact with a failed verification and claim success. This breaks the driver's documented stop-on-failure contract and plan D9's satellite verify capture. The green spine replay sets up its own phase state and copy verdict and exercises the reviewer output independently of this captured status. Repair the record path at the verify boundary and cover the observed refusal before fixture replacement.

### F2. The permanent record treats edits to prohibited satellite text as clean-text failures

The record says each lane's control passage was clean and must stay byte-identical. In the actual satellite packet the control was the contact opening, which includes a claim that messages cannot be sent or stored. The contact page's live rule forbids copy about sending, storage and the absence of a form (`.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md:23`). Both Opus runs and Sonnet high corrected that passage. Sonnet medium kept it. The three real satellite diffs and edit logs show the correction and the unaffected opening paragraph, while the unchanged Sonnet medium lane has no contact-body diff. The raw capture flags accurately show bytes changed. The permanent record supplies the wrong interpretation of those flags and never carries forward A's own correction from the plan and implementation report. Once the packet and diffs are discarded, the record would report three clean-text failures for compliant edits. C1 requires each candidate's actual clean-text result. Keep the raw rows, explain the control defect and record what the saved diffs establish about the clean portion.

Evidence: `implementation/pin-evidence/pin-evidence-2/pin-test/{opus55-medium,opus55-high,sonnet55-high,sonnet55-medium}/satellite/{diff.txt,log.md,result.json}` and `implementation/pin-evidence/packet/satellite.json`.

### F3. The pin reason credits a pitch repeat fix that removed the sourced fact

The real Sonnet medium pitch capture removed both copies of the planted, sourced statement about 60 local service-business sites in section `s3` and removed the count from the narration. It kept the approved line about 80 sites and replaced the supported statement with a general line about healthcare and trades. The other three candidates kept one copy of the sourced statement. Step 4 of `write-review-copy/SKILL.md` says to keep one and remove the rest. The packet's existing `at_most_once` check accepts zero, so the raw green flag is evidence that the duplicate disappeared. The diff shows that the source fact disappeared with it. The permanent reason at `.claude/workflow/effort-pins/write-review-copy.md:1353` says every candidate caught every plant and credits Sonnet medium as the Q2-2a pick without weighing that loss. C1 requires the actual per-lane result and an evidence-based reason. Read the edit against the live rule and carry that result into the reason. The operator's amended decision to keep Opus medium is independently supported by the Summit replay.

Evidence: `implementation/pin-evidence/pin-evidence/pin-test/{sonnet55-medium,sonnet55-high,opus55-medium,opus55-high}/pitch/{diff.txt,log.md,result.json}`, `implementation/pin-evidence/packet/pitch.json` and `.claude/skills/write-review-copy/SKILL.md`, Step 4.

## Verification

- C1: all 16 recorded rows match their capture results verbatim. Each contains candidate-model token usage, lane wall time and cost. The totals round to $1.27 for Sonnet medium, $1.73 for Sonnet high, $2.99 for Opus medium and $3.88 for Opus high. The replayed Sonnet medium website `after/location-pages/summit.md` in `e1b559c43d` lacks hours. The committed Opus medium diff restores the hours. That directly confirms the report's F2 and the operator's November 20 B2 amendment.
- C2: the skill frontmatter, oracle operator basis and recorded choice agree. `check contracts-final: 0 implementation/check-contracts-final-1795190812169-2194368.log` reports `contracts: ok`.
- C3: final pin proof has five passes and the spine plus adaptations proof has 194 passes. Read back `check pin-final: 0 implementation/check-pin-final-1795190794023-2188697.log` and `check spine-final: 0 implementation/check-spine-final-1795190810755-2189973.log`. The recording tree and adaptations test match base byte-for-byte. The C3 walk includes local/recording.
- Commands: final results follow the last test, fixture and record changes. The pin test and spine use the planned `bun test --isolate` invocations. Contracts uses the planned script. Only the run-check labels differ. Runner and package configuration match base. The planning logs show the record missing, a missing candidate, a mismatched choice and basis, an old transcript pin, and out-of-order producer and consumer each failing. The configured `cheap` receipt is green on the reviewed head (`implementation/check-cheap-1795190850119-2198128.log`; exit 0 in timings). `git diff --check` passed.
- Documentation: checked the capture CLI's module guide and the satellite recording README against the real capture. The stop-on-failure contradiction is F1. The pin record interpretation is covered by F2 and F3. No AREA.md changed.
- Grant audit: the kept logs and `issues/timings.jsonl` reconcile to pin-test 2/2 (first exit 1, 12 paid lane runs; second exit 0, four paid satellite lane runs) and review record 1/2 (exit 0, four lanes, later reverted). Verify, rewrite and ecommerce recorded zero invocations. The three cleanup logs confirm the original scratch roots are absent and their trust-entry counts are zero. The evidence copy under `implementation/pin-evidence/` remains for review and must be discarded at the plan's post-review cleanup. This pass launched no covered operation.

## Test-Change trailers

Compared all commits in `31b108679c..376b7fb3dc` against `src/test-files.ts`. Every changed or deleted existing path matched by the rule has a trailer. The groups below list each trailer path once within its commit, under its cited source. New paths also named by a trailer are listed with their batch.


### `a33b639b78`

Accepted. The brief directly adds Sonnet high and actual token capture. The live results carry both.

Source and reason from the trailer (1): brief What: Sonnet high row added to the pin-test candidates and actual tokens recorded (LaneResult.model_usage); no existing expectation changed

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`

### `0d313b271b`

Accepted at that commit. The local re-record relay and then-current criterion excluded local fixture replacement. The later B2 amendment restores the walk, as shown below.

Source and reason from the trailer (1): brief criterion 3 (operator relay t1xw 2026-11-20, issues/chart/capture-local-wipe/INTAKE.md): the walk skips local/recording by one named exemption pointing at local-recording-tie-rerecord; no other expectation changed

- `.claude/hooks/tests/write-review-copy-pin.test.ts`

### `bad82b6cc3`

The cited first launch and retained phase-entry error support removing the premature verifier. The shared record path has a further defect, F1.

Source and reason from the trailer (1): real output: pin-test run 1 failed every satellite lane with 'verify-network (planted) exited 1 ... VERIFY_PHASE_ENTRY: snapshot is "unreadable"' (implementation/check-pin-test-1-1795187670391-1546671.log); the pre-review verify-network step is removed, rebind and gate handoff placement stay

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`

### `e1b559c43d`

Accepted as capture provenance. The launch log and committed meta show four real moved-pin captures. That support does not establish green replay or successful satellite verification (F1).

Source and reason from the trailer (147): real output: capture-review.ts --case record on 6eed5d2308 re-recorded the four review lanes at the moved pin claude-sonnet-5-5/medium (review-pin-test brief criterion 3; implementation/check-record-review-1795190075239-1963025.log)

- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/posttool-toolu_01JEdBY4WUuSuJxAcCoJDKEB.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/posttool-toolu_01VkqjDzvjWDG2eEAQRmVRMb.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/pretool-toolu_01JEdBY4WUuSuJxAcCoJDKEB.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/pretool-toolu_01VkqjDzvjWDG2eEAQRmVRMb.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/subagentstop-a7b9ce32de5ed4a13.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/subagentstop-adece41e31c8f44f7.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/handoff.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/posttool-toolu_01EX1vq65xhyPR2sKp1rReaZ.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/posttool-toolu_01TRVLhEwUfqE7zrhM5tnDw3.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/pretool-toolu_01EX1vq65xhyPR2sKp1rReaZ.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/pretool-toolu_01TRVLhEwUfqE7zrhM5tnDw3.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/subagentstop-a63998fbdf8ee34c7.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/subagentstop-aa4ccb9e3b5a3e0d2.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/handoff.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/after/landing-page.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/verify-log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/posttool-toolu_01FnRME8q2ADbWJG1YwnU8sj.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/posttool-toolu_01Sz63ZKs8UsxfhDPtDKQx4G.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/pretool-toolu_01FnRME8q2ADbWJG1YwnU8sj.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/pretool-toolu_01Sz63ZKs8UsxfhDPtDKQx4G.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/subagentstop-a3d37a2eadbb38e3a.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/subagentstop-a850d5a6abc5fa061.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/handoff.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/after/pitch-copy.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/posttool-toolu_016GysTqsakBVtmkq2CTtb8p.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/posttool-toolu_01V813pD66fia7FpKKmtD4PM.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/pretool-toolu_016GysTqsakBVtmkq2CTtb8p.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/pretool-toolu_01V813pD66fia7FpKKmtD4PM.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/subagentstop-a05778e8a458689b3.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/subagentstop-a57c437f58dcce723.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/handoff.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/README.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/08-review/findings.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/08-review/repairs.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/_content-manifest.yaml`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/link-rank-windows.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/about.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/home.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/contact.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/editorial-direction.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/about.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/home.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/walking-back-after-a-knee-injury.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/refusals.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/weave-manifest.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/08-review/findings.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/08-review/repairs.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/_content-manifest.yaml`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/link-rank-windows.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/contact.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/editorial-direction.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/refusals.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/weave-manifest.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/bodies/about.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/bodies/home.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/contact.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/evidence/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/evidence/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/pages/about.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/pages/home.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/weave-manifest.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/bodies/about.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/bodies/home.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/contact.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/evidence/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/evidence/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/pages/about.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/pages/home.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/weave-manifest.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/verify-network.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/posttool-toolu_01DHPpjSX72eEfncfx3ZgDaz.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/posttool-toolu_01VFsaiWjtkfnrvkMotFUrB5.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/pretool-toolu_01DHPpjSX72eEfncfx3ZgDaz.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/pretool-toolu_01VFsaiWjtkfnrvkMotFUrB5.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/subagentstop-a323b7bb171599868.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/subagentstop-ac568f1340356bab2.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/posttool-toolu_017QG4qyphpepWzJfrcbdZqU.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/posttool-toolu_01JUZiHjY1S7oCcwwqGhg4eW.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/pretool-toolu_017QG4qyphpepWzJfrcbdZqU.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/pretool-toolu_01JUZiHjY1S7oCcwwqGhg4eW.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/subagentstop-a3c22ea261dd8a33f.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/subagentstop-a67fdafec6dfcc776.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/core-pages/homepage.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/custom-pages/new-patients.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/custom-pages/services.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/location-pages/summit.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/service-pages/sports-injury.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/unit-outcomes.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/verify-log.md`

### `3035558f7b`

Accepted at that commit. The fresh capture lacks the satellite adaptation layer that the removed expectations describe. The next revert restores both the layer and its checks.

Source and reason from the trailer (1): real output: fresh capture-review.ts --case record review/satellite carries no post-capture adaptation (plan D11); removed the review/satellite transforms, its meta-layer root and its diff.txt check, satellite-write/recording half unchanged

- `.claude/hooks/tests/client-voice-spine-adaptations.test.ts`

### `1f712d0464`

Accepted. The operator B2 relay and amended brief require the original recordings at the restored pin. The reverted recording and adaptation paths match base.

Source and reason from the trailer (148): brief amendment 2026-11-20 (operator relay t1xw, pin revert B2, issues/chart/review-copy-cost/INTAKE.md): the pin stays claude-opus-5-5/medium, so the claude-sonnet-5-5/medium review re-record (e1b559c43d) and its D11 adaptations edit (3035558f7b) are reverted to the committed Opus medium recordings

- `.claude/hooks/tests/client-voice-spine-adaptations.test.ts`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/posttool-toolu_01JEdBY4WUuSuJxAcCoJDKEB.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/posttool-toolu_01VkqjDzvjWDG2eEAQRmVRMb.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/pretool-toolu_01JEdBY4WUuSuJxAcCoJDKEB.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/pretool-toolu_01VkqjDzvjWDG2eEAQRmVRMb.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/subagentstop-a7b9ce32de5ed4a13.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/captures/subagentstop-adece41e31c8f44f7.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/handoff.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/01-review/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/posttool-toolu_01EX1vq65xhyPR2sKp1rReaZ.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/posttool-toolu_01TRVLhEwUfqE7zrhM5tnDw3.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/pretool-toolu_01EX1vq65xhyPR2sKp1rReaZ.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/pretool-toolu_01TRVLhEwUfqE7zrhM5tnDw3.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/subagentstop-a63998fbdf8ee34c7.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/captures/subagentstop-aa4ccb9e3b5a3e0d2.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/handoff.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/02-verify/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/after/landing-page.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/landing/verify-log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/posttool-toolu_01FnRME8q2ADbWJG1YwnU8sj.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/posttool-toolu_01Sz63ZKs8UsxfhDPtDKQx4G.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/pretool-toolu_01FnRME8q2ADbWJG1YwnU8sj.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/pretool-toolu_01Sz63ZKs8UsxfhDPtDKQx4G.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/subagentstop-a3d37a2eadbb38e3a.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/captures/subagentstop-a850d5a6abc5fa061.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/handoff.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/01-review/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/after/pitch-copy.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/pitch/result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/posttool-toolu_016GysTqsakBVtmkq2CTtb8p.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/posttool-toolu_01V813pD66fia7FpKKmtD4PM.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/pretool-toolu_016GysTqsakBVtmkq2CTtb8p.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/pretool-toolu_01V813pD66fia7FpKKmtD4PM.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/subagentstop-a05778e8a458689b3.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/captures/subagentstop-a57c437f58dcce723.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/handoff.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/01-review/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/README.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/08-review/findings.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/08-review/repairs.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/_content-manifest.yaml`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/link-rank-windows.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/about.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/home.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/contact.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/editorial-direction.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/about.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/home.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/walking-back-after-a-knee-injury.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/refusals.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/weave-manifest.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/08-review/findings.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/08-review/repairs.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/_content-manifest.yaml`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/link-rank-windows.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/contact.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/editorial-direction.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/refusals.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/weave-manifest.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/bodies/about.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/bodies/home.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/contact.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/evidence/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/evidence/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/pages/about.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/pages/home.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/weave-manifest.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/bodies/about.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/bodies/home.body.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/contact.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/walking-back-after-a-knee-injury.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/evidence/about.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/evidence/home.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/pages/about.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/pages/home.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/weave-manifest.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/verify-network.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/posttool-toolu_01DHPpjSX72eEfncfx3ZgDaz.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/posttool-toolu_01VFsaiWjtkfnrvkMotFUrB5.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/pretool-toolu_01DHPpjSX72eEfncfx3ZgDaz.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/pretool-toolu_01VFsaiWjtkfnrvkMotFUrB5.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/subagentstop-a323b7bb171599868.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/captures/subagentstop-ac568f1340356bab2.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/01-review/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/posttool-toolu_017QG4qyphpepWzJfrcbdZqU.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/posttool-toolu_01JUZiHjY1S7oCcwwqGhg4eW.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/pretool-toolu_017QG4qyphpepWzJfrcbdZqU.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/pretool-toolu_01JUZiHjY1S7oCcwwqGhg4eW.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/subagentstop-a3c22ea261dd8a33f.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/captures/subagentstop-a67fdafec6dfcc776.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/claude-result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/return.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/session.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/02-verify/transcript-child.jsonl`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/core-pages/homepage.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/custom-pages/new-patients.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/custom-pages/services.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/location-pages/summit.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/service-pages/sports-injury.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/after/unit-outcomes.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/diff.txt`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/log.md`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/meta.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/result.json`
- `.claude/hooks/tests/fixtures/client-voice-spine/review/website/verify-log.md`

### `376b7fb3dc`

Accepted. Amended criterion 3 requires the full walk and the local S6 capture already matches Opus medium. The file equals its planning-era version.

Source and reason from the trailer (1): brief criterion 3 amendment 2026-11-20 (operator relay t1xw, pin revert B2, issues/chart/review-copy-cost/INTAKE.md): with the pin at claude-opus-5-5 medium the walk covers every recording with no exemption, since local/recording's S6 already ran at the live pin; the file now matches its planning-era form

- `.claude/hooks/tests/write-review-copy-pin.test.ts`

No trailers required in `aed2aaf886`, `6eed5d2308`, `2b635fb345`.

## check.repair — 2026-11-20

Started at `376b7fb3dc` and handed off `4cc7d76a16`.

- F1 repaired in reproduction `3148f0e843` and fix `28b0fb9a5c`. The earlier repair removed the invalid pre-review call, so it missed the post-review call used only in record mode. Searched the review capture's verifier calls and fixture copies. The post-review call is the sole satellite verifier in the driver, and the sole fixture replacement is downstream in `runRecord`. A nonzero verify exit now propagates before replacement, with the exit and output kept in failure evidence. The CLI regression replays the existing review model output and runs the actual verifier into the same phase-entry refusal. Read back `check satellite-record-overwrite-red: 1 implementation/check-satellite-record-overwrite-red-1795191312375-2545912.log` (the prior status 0 file was replaced by status 1, `VERIFY_PHASE_ENTRY`) and `check satellite-record-overwrite-green: 0 implementation/check-satellite-record-overwrite-green-1795191358741-2552965.log` (exit 1 from capture and the prior file survived). A successful future satellite capture still needs a real bound content-verify phase and copy verdict. The amended brief calls for no re-record at the retained pin.
- F2 repaired in `4cc7d76a16`. Before, the record said each lane ran beside “one clean passage that must stay byte-identical.” It now identifies the satellite control's prohibited copy, which runs corrected it and what all four preserved. Checked the linked contact page rule and the saved diffs. The complete JSON record, including its raw flags, chosen pin and reason, matches the reviewed head.
- Planned proofs on `4cc7d76a16`: `check pin-repair: 0 implementation/check-pin-repair-1795191349420-2552963.log` (5 pass), `check spine-repair: 0 implementation/check-spine-repair-1795191362693-2552960.log` (194 pass), and `check contracts-repair: 0 implementation/check-contracts-repair-1795191350560-2552961.log` (`contracts: ok`). `check hooks-typecheck-repair: 0 implementation/check-hooks-typecheck-repair-1795191359640-2552964.log` and `git diff --check` passed.
- No paid or live capture ran. The retained packet and capture diffs under `implementation/pin-evidence/` are still needed to resolve F3 and review the revised reason. Cleanup stays due after review.

## Handed to A

- F3 is a recorded model choice. Re-read the Sonnet medium pitch diff against the keep-one rule and record the result in the reason using the saved four-candidate pitch evidence named above. Preserve the operator's Opus medium decision and the Summit replay evidence. This uses recorded output.

## check.review re-check — 2026-11-20

Base `31b108679c04f3e5c63d38e3ae99b5d59b5b7d20`. Reviewed A's repair `4cc7d76a16..c770737dcea08e02618c853b6a8b1b9fcba803ef`. Base did not move. Verdict **ready**.

- F3 resolved. The four saved pitch diffs and conflict logs confirm that Sonnet medium removed both copies of the sourced line and its narration count. The other three retained one copy. All four flagged the approved-text conflict. The revised reason distinguishes the raw repeat check, which accepts zero copies, from the actual edit and retains the Summit brief miss as the basis for the operator's Opus medium decision.
- F1 and F2 remain resolved. A changed only the pin record's reason. Compared the JSON before and after and confirmed the same 16 raw runs and the same chosen pin. No test or fixture changed in A's repair, and no `Test-Change` trailer is required. `git diff --check` passed.
- Read back `check pin-f3: 0 implementation/check-pin-f3-1795191430083-2560797.log` (5 pass) and `check contracts-f3: 0 implementation/check-contracts-f3-1795191431288-2560878.log` (`contracts: ok`). The final-head configured check passed (`implementation/check-cheap-1795191462471-2561831.log`). The spine (194 pass) and satellite overwrite regression (1 pass) still apply because their inputs did not change. No new paid activity appears in the leaf check logs or timings.
- Completed plan step 5 after reviewing the record. `check cleanup-pin-review-copy: 0 implementation/check-cleanup-pin-review-copy-1795191521467-2576717.log` confirms the temporary packet and copied evidence root are absent and no trust entries remain under that root.

## Merge attempt 9219e808-951b-4113-a093-62545fa06c9d — 2026-11-20

Applied target `31b108679c04f3e5c63d38e3ae99b5d59b5b7d20`, tested head `c770737dcea08e02618c853b6a8b1b9fcba803ef`. Automatic land ran `akrogon verify --attempt 9219e808-951b-4113-a093-62545fa06c9d`. Rejected run `38563e1e-de69-4414-affd-9b251c8f8430` invoked `bun run framework:verify`, exit 1. Read back `implementation/check-verify-1795192345126-2578279.log`.

- F4. `hooks:selftest` failed in `.claude/hooks/tests/capture-review.test.ts:76`, “satellite record keeps the prior fixture when the verifier exits nonzero.” The capture child printed its evidence root, then the runner killed a dangling process after the 30-second test timeout. The child status was null (expected 1), and no verifier refusal was reached. This leaf added the test. Its preload invokes `createReplayConsumer`, which archives a whole checkout and installs dependencies before reaching the tested boundary. The isolated test previously passed in under ten seconds. Under the configured merge run that setup exhausted the test budget. The log does not locate the stall inside setup. Slot A needs to make the reproduction cheap enough for the normal runner while preserving its refusal and fixture-preservation assertions. The narrow test invocation is `bun test --isolate ./.claude/hooks/tests/capture-review.test.ts`; the failing run used the normal `bun run hooks:selftest` lane within the full merge command.
- F5. `bun run test:ahrefs-env-runner` also failed in `fixture-runner-aggregation.test.ts:77`. “kit-smoke-check rejects duplicate resolver rows in the root index” timed out after 5000 ms with the first Python process status null.
- F6. `bun run test:emdash-routes` also failed “a later published offer is committed to the served-route record and listed in the sitemap.” `offer-hub-publish.ts:116` reports the local hub did not answer again after restart. The backlink and Emdash code and runner configuration match base. Neither failure is established as known-red.

F4 has a direct cause in the leaf's diff. The check is ineligible for an unchanged-head known-red cover. Route the merge test repair to A in `check.fix`; the refused top was never pushed.

## check.review after red merge — 2026-11-20

Base `31b108679c04f3e5c63d38e3ae99b5d59b5b7d20`. Reviewed `c770737dcea08e02618c853b6a8b1b9fcba803ef..36ff9651e0a0f210a4a68a89248d57e455b864ad`. Base did not move. Verdict **nits**.

- F4 cleared for the next merge attempt. The rejected `bun run framework:verify` log confirms the 30-second timeout and null child status for the satellite regression. The same `bun run hooks:selftest` invocation on the rejected head passed without the full merge load (`implementation/check-selftest-repro-1795192566678-2980692.log`). The repair only gives this test 120 seconds. The verifier refusal, child exit status and prior fixture assertions are unchanged. The narrow command passed in 5.6 seconds (`implementation/check-capture-review-narrow-1795192705830-3069138.log`) and `bun run hooks:selftest` passed all 5,821 tests (`implementation/check-selftest-fixed-1795192792662-3069950.log`) on the repaired head. The 120-second budget still needs the full merge run under load.
- F5 and F6 passed their narrow retries on the rejected head. Read back `implementation/check-retry-ahrefs-env-runner-1795192597739-3061651.log` (63 pass) and `implementation/check-retry-emdash-routes-1795192694172-3062007.log` (15 pass). Neither suite changed. The original full merge result remains red.
- The repair's `Test-Change: .claude/hooks/tests/capture-review.test.ts` trailer cites the real timeout and identifies the budget change. The receipt for `36ff9651e0` shows configured `cheap` exit 0 (`implementation/check-cheap-1795192817937-3149759.log`). No change to the pin, capture driver, recording inputs or verification commands. `git diff --check` passed.
- N1. The new comment cites the same budget as `capture-failure-mode.test.ts`. The two 120-second cases in that file exercise cleanup without a spawned capture, while the test that spawns the two replay consumers uses 480 seconds. The local comment error leaves the executable 120-second budget and assertions clear. A repeat timeout on the full merge run would reopen F4 on the actual budget evidence.
