# Review B — video-fixtures

Verdict: ready
Base: `3008d9008bf73b20cba2d208b96dd3b945db2534`
Reviewed head: `abe73d4c1a4c96eff1ecafe9151bf5076bc73d35`

## Scope and contract review

Read brief, design, plan including its implementation note, implementation report, reference index, hooks/skills area entry points, fixture README, and the local-business website blueprint's intake contract (line 677). Debate is off, so no B position/rebuttal artifacts exist. Reviewed the entire base-to-head diff, all preserved assertions and binary-resolution refusal call sites. No AREA.md changed. No documented user-facing behavior changed.

The encode gate preserves the mid-encode collision check, independent output probe, size hold, quality judgment, listening-review binding and publication/retirement flow. The output key already includes source hash, role, recipe version, caption inputs and poster declaration. Fixture substitutions retain the existing expectations and real optimizer/ffprobe boundaries. Refusal-only binary placeholders are used on paths rejected before spawn; successful CLI paths still use real binaries.

Poster reuse is additional to the plan's stated open limitation. It uses the same deterministic stem and existing poster publication path, and remains within the brief's reduction of redundant intake work. The report discloses this extension. Inspection found no concrete incorrect outcome from it. This discrepancy alone is not a Fix under the concrete-defect rule.

## Verification

- Criterion 1: original red proof is `implementation/check-video-fixtures-plan-1792003034270-1172837.log`: F2 fails on the filename-collision hold before the encode gate. The unchanged F2 assertion is green in the final-head selftest log. Its replacement bytes distinguish an actual encode from reuse and assert judge/output hash and byte identity.
- Criteria 2/3: diff inspection confirms media-generation helpers are deleted, committed reads replace all generated inputs, and existing output assertions remain. Final-head `check-hooks%3Aselftest-1792007901956-54505.log` records 3764 pass, 0 fail, including all 25 video cases. No test or fixture changed after this run. Worktree is clean.
- Required deliberate-break proof supplied during review: isolated temporary copy of HEAD, encoder scale 1920 changed to 1918. C1 failed with Expected 1920 / Received 1918. Restoring the source made C1 pass, with 29 assertions. Command and full output: `implementation/review-B-deliberate-break.log`. No repository files were mutated, and the temporary copy was deleted.
- Criterion 4: live `du -sb .claude/hooks/tests/fixtures/video-intake-optimizer` = 554031 bytes, below 5 MB.
- Criterion 5: independently parsed both recorded JUnit XML files. Their 25 video testcases total 2.085073 s and 1.955573 s. The complete green rerun passes the design's better-of-two rule. Both runs postdate the final fixture commit (21:48:35 +02:00). Report records load approximately 10–18 and 11. Durable copies saved as `implementation/review-B-video-junit-final.xml` and `implementation/review-B-video-junit-final2.xml`.
- Required checks: report records final-head `akrogon verify` green, with latest cheap log `implementation/check-cheap-1792008077671-437892.log`; reviewed that log and the final-head hooks:selftest log (3764 pass, 0 fail, 79.28 s). No skip/filter/runner changes in the diff. The earlier system-Bun pin failure is followed by complete green pinned-Bun runs, with both failure and correction disclosed.
- `git diff --check <base>...HEAD` passes. No full-check rerun needed because current-head evidence exists. Review's dependency-using proof was preceded by the configured setup under the install lock.

## Test-Change trailers

Compared trailers with `src/test-files.ts` in the installed akrogon checkout: the test source and all fixture paths match. All existing test-file changes have trailers. Input swaps cite the brief's committed-fixture requirement, duration reductions cite criterion 5 (with caption-floor constraints), and refusal-only placeholders cite the real resolution boundary and criterion 5. No existing assertion was removed or weakened. New-file trailers are harmless. The env-key string concatenation is unnecessary but preserves the exact runtime key and assertion behavior.

```text
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/silent-24.mp4 recaptured at 0.5 s; 0.4 s encodes under the 0.400 s VTT cue floor
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/silent-25.mp4 recaptured at 0.5 s; same floor
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/h264-aac-25.mp4 recaptured at 0.4 s; criterion-5 budget
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/h264-aac-50.mp4 recaptured at 0.4 s; criterion-5 budget
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/sixch-51.mp4 recaptured at 0.4 s; criterion-5 budget
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/README.md capture commands updated
Test-Change: .claude/hooks/tests/video-intake-optimizer.test.ts copyBinaryPkg gains a stub variant for the C8 missing/env-override/outside-symlink cases that refuse before spawn; copying 139 MB of binaries per call kept the file over the 2 s criterion-5 budget and success cases still copy the real binary. No assertion changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/README.md capture command updated for the recaptured clip
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/hevc-4k60.mp4 recaptured at 0.05 s; the decode+slow-encode of this clip dominated the file's 2 s criterion-5 budget and a 3-frame 4K60 source still proves the downscale
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/README.md capture command updated
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/hevc-4k60.mp4 recaptured at 0.12 s; brief criterion 5 budgets the file at 2 s and the 4K decode+slow-encode dominated it
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/h264-aac-25.mp4 recaptured at 0.25 s; same budget
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/h264-aac-50.mp4 recaptured at 0.25 s; same budget
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/README.md capture commands updated to match the recaptured clips
Test-Change: .claude/hooks/tests/video-intake-optimizer.test.ts swap every gen* helper call for fixtureBytes reads of committed clips under fixtures/video-intake-optimizer/, delete the ffmpeg/lavfi generation helpers, copy committed poster.png in C3, probe committed rgb48.mov/rgba64.mov in A-F1, and build the encoder env-override name at runtime so the FFMPEG grep stays empty; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/alpha.mov ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/deep10-hevc.mp4 ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/h264-aac-50.mp4 ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/hdr-hevc.mp4 ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/hevc-4k60.mp4 ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/poster.png ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/rgb48.mov ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/rgba64.mov ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/silent-25.mp4 ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/sixch-51.mp4 ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/subtitled.mp4 ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/video-intake-optimizer/README.md ffmpeg lavfi capture, new committed input clip for the fixture-swap rewrite; no existing expectation changed
Test-Change: .claude/hooks/tests/video-intake-optimizer.test.ts add the F2 second-intake case on committed clip fixtures; it holds red on the filename-collision hold until the product skips encoding when the content-addressed output exists
```

## Findings

No blocking defects or retained Nits. No operator actions, live grants or lessons to record.

## Merge verification — 2026-10-14

Attempt: `3b679c3b-c515-4f81-b26b-33418bff1c05`. Rebased top and tested HEAD: `382d63eef0fa6504fd80b7e93f194010fba33b24`. Rebase target: `57d386df7adc1dcc994a1d56724d46b30faac393`. Worktree clean. `git range-diff 3008d9008bf73b20cba2d208b96dd3b945db2534..abe73d4c1a4c96eff1ecafe9151bf5076bc73d35 HEAD~10..HEAD` shows all ten leaf commits equivalent, with no conflict resolutions or content changes.

`akrogon verify --attempt 3b679c3b-c515-4f81-b26b-33418bff1c05` exited 0 and printed `verify merge 382d63eef0fa6504fd80b7e93f194010fba33b24: green`. Run ID `87b29ada-f276-4dfb-9deb-1f428947f739`; configured merge-check run ID `1beff9ee-7254-4f76-87cb-4f0b18a10943`. No repairs, failed checks, advisory failures, live actions or cleanup required. Gathered all available leaf briefs under completion owner `test-cpu`, plus EPIC.md and hooks-selftest/ISSUE.md.
