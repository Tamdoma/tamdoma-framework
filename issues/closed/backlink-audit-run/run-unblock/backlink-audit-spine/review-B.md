# Review B: backlink-audit-spine

Date: 2026-10-14
Base: 8e93f3da23dfc4a4ff75e731d17156049668ee03
Reviewed head: 9e5463a95dac520470ae13460f5ece5a3cc40859
Verdict: fix

## F1: Capture snapshots input after the session, losing manifest writes

Location: `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts:184-192,304`.

Real source: the recorded analysis session updates the seeded manifest through toxicity-tiering and disavow-tail-build. These writes are declared by the unchanged subroutine contracts (`analysis/toxicity-tiering.md:27-28,131` and `analysis/disavow-tail-build.md:37-38`). The committed child transcript's Write of `/tmp/bl-driver/analysis.ts` includes `manifest.toxicity_summary = toxicitySummary` and an atomic manifest write. The committed input manifest also contains disavow_summary.

Trace: compare `recordings/analysis-happy/input/manifest.json` to `kit/fixtures/pull-slice/manifest.json` plus the two additions made by capture's seedRun (`toxicity_window_days: 90`, disavow_justification). The recorded input has two extra keys: `toxicity_summary` and `disavow_summary`. All actual seed keys are equal. `recordings/analysis-happy/output/manifest.json` does not exist.

Cause: capture remembers only seed file names before launch. recordRun copies those files into input after launch, then compares the same post-session bytes against the newly copied input. Every modified seed file therefore appears unchanged and is excluded from output.

Consequence today: replay seeds analysis-generated manifest summaries as upstream input and never replays the actual manifest mutation. The committed recording cannot represent the documented pre-session input and post-session output boundary. The 10 green tests do not catch this because they check input paths and only a subset of output content.

Contract hit: plan D2 and D5 (pre-session input, run-tree output diff, replay agent outputs), brief criteria 1 and 3 (replay from the slice using genuine capture artifacts). The fixture README also claims input is the seeded run tree.

Required repair: snapshot seeded bytes before launch, diff the final tree against that snapshot, and include changed manifest bytes in output. Add a boundary regression that catches this real manifest-write mechanism. Re-capture through the corrected driver and rerun the planned proof. Do not hand-edit agent recordings. Repair needs a live run and therefore belongs to A under check.repair's handoff rule.

## Verification

- Read brief, plan, design, implementation report, ponytail, affected README, whole-skill-analysis and service-page-coverage contracts, and toxicity/disavow manifest-writer contracts. Debate is disabled, so no positions/rebuttal artifacts were expected. No peer review read.
- Clean worktree. The report names 8272f998a, but `git diff 8272f998a..9e5463a95dac520470ae13460f5ece5a3cc40859` is empty: the later commit adds citations only.
- Ran configured setup under the git-path install lock: exit 0, no dependency changes.
- Ran `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` on the reviewed head: exit 0, 10 pass / 0 fail, 67 assertions. Real rebuild, coverage and completion scripts run with the no-network preload. Known-good and refusal scenarios pass, but F1 remains untested.
- Reused completed implementation check evidence because the tree has not changed: `/tmp/spine-selftest/log` contains 3764 pass / 0 fail and `/tmp/spine-selftest/exit` is 0. `/tmp/spine-testchanged/log` and its exit file show completed changed-test proof, exit 0. The saved implementation run-check logs include `check-test_changed-1791963194583-4027609.log` and the green cheap run `check-cheap-1791962212106-4000435.log`. No new red check or comparison run was needed.
- `/tmp/spine-run-backlink/log` records wall_ms=589645, one dispatch, evidence_dir_gone=true and trust_entries_under_root=0. Session and meta agree on the skill, launch tier and session ID. No live capture was rerun in review.
- No AREA.md, lesson removal, production script, check-runner or package/config change occurs in this diff. Existing hook documentation still describes selftest discovery correctly. The fixture README's pre-session-input claim is incorrect as explained in F1.
- No operator actions and no deferred Nits.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` includes all fixtures and tests here. All files are new relative to the target base. The later test edit is grounded in the real capture's repository-path resolution and literal coverage unavailable_reason, matching the recorded output. No existing regression assertion was removed. The final citation-only commit repeats the new-fixture source for the recorded paths. Full trailers/messages containing trailers follow.

```text
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/README.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01Jxw8gGNSyJe2DUYf8JDfnk.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01Jxw8gGNSyJe2DUYf8JDfnk.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-ab790da595d2f3c27.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/handoff.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/manifest.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/anchors.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/backlinks.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/competitors/fixture-rival-test/anchors.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/competitors/fixture-rival-test/backlinks.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/competitors/fixture-rival-test/manifest.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/competitors/fixture-rival-test/referring-domains.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/referring-domains.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/meta.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/clustered-anchors.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/competitor-benchmark.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/coverage-findings.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/diff.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/link-grades.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/shares.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-client.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-team.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-client.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-team.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/classification.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/cluster.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/competitor-benchmark.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-cumulative.txt new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-tld-aggressive.txt new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow.txt new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-client.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-team.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links-summary.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-client.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-team.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/unit-outcomes.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/unit-outcomes.json.lock new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/return.txt new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/session.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts new recording/fixture added by this leaf; the spine test consumes it.

Recordings from one real claude -p dispatch on 6987b4b3e (wall 590s, claude 2.1.299); capture cleanup verified absent. Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts real output — repo root needs ../../.. and the coverage entry embeds --shared-pack-root verbatim in unavailable_reason.
```

## check.repair: 2026-10-14

Head: 9e5463a95dac520470ae13460f5ece5a3cc40859 (unchanged, clean worktree).
Read both initial reviews. A records no Fixes. B F1 is the only Fix.
No code edits or commits in this pass. No operator actions remain. No repaired behavior exists to verify, so prior check evidence is retained and checks are not rerun before handoff.

### Handed to A

- F1: Correct the pre-session snapshot boundary, prove the real manifest-write regression red before and green after the fix, then re-capture through the corrected driver and rerun planned proof and configured checks. Reason: the product defect requires a live Claude Code rerun and replacement of genuine capture artifacts. check.repair explicitly assigns such repairs to A. Do not hand-edit agent recordings. This is existing machinery with a proven product defect, not missing evidence machinery requiring a failed stop.

Requested destination: check.fix, slot A.


## Re-check B: 2026-10-14

Prior reviewed base: 8e93f3da23dfc4a4ff75e731d17156049668ee03.
Prior reviewed head: 9e5463a95dac520470ae13460f5ece5a3cc40859.
Handed-off base: 1394befa26da21553cddc7afcb442d2e1e407324.
Reviewed head: f9a2c2a3ddc777ee6458afcf266ec6fbf5363215.
Verdict: ready.

### F1 resolved

Computed `git range-diff 8e93f3da2..9e5463a95 1394befa2..f9a2c2a3d`: all five prior commits are unchanged, with only bee9884ab (snapshot repair and boundary regression) and f9a2c2a3d (real recapture) added. Reviewed these repairs, not main's commits.

The capture now snapshots every seed file's bytes before launch. Input is written from that snapshot, and the final run tree is compared against it. The fresh input manifest lacks toxicity_summary/disavow_summary. The output manifest carries both, and all other keys equal the input. Replay overlays that actual session-written manifest. The unchanged fixture README's seeded-input/run-diff contract is now correct.

The new boundary regression has observed fail-before evidence from the implementation session: 10 pass / 1 fail, Received: true at the assertion rejecting toxicity_summary in input. Saved the original output in `implementation/recheck-B-fail-before.log`. Current rerun of `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` on f9a2c2a3d: exit 0, 11 pass / 0 fail, 73 assertions. The known-good completion gate and all deliberate-break scenarios pass.

The replacement recording names real Claude Code session 73326385-4101-4b20-99c7-e1c20a034cb8, captured 2026-10-14T09:02:36.055Z on afd7369575438f4094c2c3702afcc8192fe7f531. The capture script at that pre-rebase revision and the reviewed head have identical SHA-256: 36d08f6c9fb017a3861c35c32aa1b95ec9dd3776fd1b3f505830fceab57653fd. Tier/provenance and recorded deterministic invocation checks pass. No agent outputs were hand-edited.

Verified the actual recapture root through its original session file under `~/.claude/projects/-tmp-akr-1000-6855-559b606a-backlink-spine-capture-DaqqF0-consumer/73326385-4101-4b20-99c7-e1c20a034cb8.jsonl`. Read-back for `/tmp/akr-1000/6855/559b606a/backlink-spine-capture-DaqqF0`: evidence_dir_gone=true, trust_entries_under_recapture_root=0. No live run or trust-store mutation performed during review.

Reused current completed configured verify evidence in `implementation/check-verify-1791991098968-1433980.log`: its baseline explicitly records base 1394befa2 and head f9a2c2a3d, fast exits 0 (line 50), core exits 0 (line 2927), and selftest includes the new boundary regression and all spine cases (lines 3470–3544). Implementation reports the whole run exit 0. No test/helper/fixture changed after this run. No checks were skipped or disabled. Review setup under the install lock succeeded without dependency changes. Worktree is clean and repair diff passes `git diff --check`.

No new blocking defects, deferred Nits, operator actions, AREA.md changes, lesson removals, or changed production/check scripts in the repair. No red-merge replay requirement applies. No documented behavior changed beyond correcting the recording to match its existing documented boundary.

### Test-Change trailers, current target..HEAD

Each repair trailer cites F1's real session manifest-write mechanism or its genuine recapture. The changed assertion adds coverage without changing an old expectation. Recording replacements/deletions belong to the new real session and are supported by its session ID, transcript, captures and provenance. Prior trailers remain accepted as recorded above. Complete current-range list:

```text
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01GCbDiD2jURoeRuHyivpAvh.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01Jxw8gGNSyJe2DUYf8JDfnk.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01GCbDiD2jURoeRuHyivpAvh.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-ab790da595d2f3c27.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-aea47b9bfdc99e08b.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/manifest.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/meta.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/competitor-benchmark.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/link-grades.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-client.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-team.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-client.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-team.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/competitor-benchmark.csv real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/manifest.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-client.md real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-team.md real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links-summary.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-client.md real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-team.md real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/return.txt real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/session.json real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl real Claude Code recapture after pre-session snapshot fix for review-B F1, no hand-patched agent output.
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts real session manifest writes — records the pre-session input boundary (review-B F1).
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts same fix, pre-session snapshot boundary.
Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/README.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/posttool-toolu_01Jxw8gGNSyJe2DUYf8JDfnk.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/pretool-toolu_01Jxw8gGNSyJe2DUYf8JDfnk.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/captures/subagentstop-ab790da595d2f3c27.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/handoff.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/manifest.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/anchors.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/backlinks.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/competitors/fixture-rival-test/anchors.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/competitors/fixture-rival-test/backlinks.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/competitors/fixture-rival-test/manifest.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/competitors/fixture-rival-test/referring-domains.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/input/raw/referring-domains.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/meta.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/clustered-anchors.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/competitor-benchmark.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/coverage-findings.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/diff.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/link-grades.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/shares.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-client.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/source-citation-team.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-client.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/analysis/validation-pass-1-team.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/classification.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/cluster.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/competitor-benchmark.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-cumulative.txt new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow-tld-aggressive.txt new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/disavow.txt new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/findings.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-client.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/pass-2-note-team.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links-summary.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/raw/toxic-links.csv new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-client.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/report-team.md new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/unit-outcomes.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/output/unit-outcomes.json.lock new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/return.txt new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/session.json new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl new recording/fixture added by this leaf; the spine test consumes it.
Test-Change: .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts new recording/fixture added by this leaf; the spine test consumes it.
Recordings from one real claude -p dispatch on 6987b4b3e (wall 590s, claude 2.1.299); capture cleanup verified absent. Test-Change: .claude/hooks/tests/backlink-audit-spine.test.ts real output — repo root needs ../../.. and the coverage entry embeds --shared-pack-root verbatim in unavailable_reason.
```


## Merge B: 2026-10-14

Attempt: 686c1c3c-fc8f-4d17-aa5f-dbcbc69070e7.
Built on: 71c55531f83ff5499e2e499534466569f0e8c032.
Tested top: 6b835b104260d839fb762d6ccf6998a56e59a1f5.
Members: none. Worktree clean. No fetch, rebase, edits or commits performed.

Computed `git range-diff 1394befa2..f9a2c2a3d 71c55531f83ff5499e2e499534466569f0e8c032..6b835b104260d839fb762d6ccf6998a56e59a1f5`: all seven reviewed commits unchanged.

Configured checks.verify is covered by merge_checks.verify. Ran the exact filtered merge command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Run: dad842ba-5211-4efc-af73-8fd18dcc0fd7. Terminal exit 0.
Saved log: `implementation/check-verify-1791992093418-257193.log`.
verify-stage framework:verify:fast wall_time=213.5s exit_code=0
verify-stage framework:verify:core wall_time=387.2s exit_code=0
No failing test lines, no advisory commands, no comparison records needed.

`akrogon phase backlink-audit-spine merged --slot B --check --attempt 686c1c3c-fc8f-4d17-aa5f-dbcbc69070e7` returned `ok`, stamping this tested top.

Read completion scope: run-unblock remains open because promotion-script is in plan.synthesis. No issue or epic completion owner is closed by this memberless batch.

Final move: `akrogon phase backlink-audit-spine merged --slot B --attempt 686c1c3c-fc8f-4d17-aa5f-dbcbc69070e7` exited 0 and printed `moved merged` and `deployed 71c55531f83f..6b835b104260`. No issue complete or epic complete lines were printed, so no broadcast is due.
