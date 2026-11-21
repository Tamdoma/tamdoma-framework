# Slot B review

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Reviewed head `bb0e375c77a52776d4f1e1cfbd29ee892e3251e9`. Verdict `fix`.

## Fixes

- **F1. The slot-11 test can pass while PreToolUse refuses the dispatch.** The positive case at `.claude/hooks/tests/pretool-skill.test.ts:923` checks the effort decision log and the absence of one refusal code. `.claude/hooks/pretool/pretool-skill.ts:479` writes the effort `allow` before `runEnforcement` at line 485. The hook can still exit 2. In a scratch fixture, I copied `work.parallel_max: 5` from the recorded pre-Fable `mockup-bundle-mockups-r1-b1.json` handoff. The real hook exited 2 with `handoff-schema-invalid` and the existing positive test still passed. See `implementation/check-review-b-admission-proof-gap-1795097079441-611144.log`. Brief criterion 2 and design Q2 require the leaf's own test to prove admission at the real hook boundary. Assert child exit 0 in the positive case and retain the pin record check and slot-1 refusal. The observed capacity refusal demonstrates the proof gap and is correct for that handoff.

## Verification

- C1 passed through the planned `bun run hooks:verify` on `886fb0ae2`, with 5696 selftests passing, zero failing, and `contracts: ok`. See `implementation/check-c1-hooks-verify-1795096851525-346326.log`. The run includes the changed replay tests, slot regeneration and both C2 cases. Reviewed head has the same tree `86254dee9216330e6f2f8bc5240fcb8297548ffc`, and the review receipt was reused on that tree. The configured `cheap` check passed in `implementation/check-cheap-1795096886582-515314.log`. `git diff --check` passed.
- The planned C2 command reported 2 passes in `implementation/check-c2-fable-slot-1795096686953-343575.log`. The base run failed on the missing slot-11 file and on the Opus slot allowing the old Opus worker. See `implementation/check-fable-slot-red-1795096252954-4123284.log`. The deliberate slot-11 pin break failed at the hook, in the oracle checks and in the regeneration test. Restoring the old live-pin assertions with Fable frontmatter failed three replay tier tests. See the four `check-break-*.log` entries in the plan.
- An observation-only rerun of the current C2 cases showed hook exit 0 for slot 11 and exit 2 with `slot-worker-pin-mismatch` for slot 1. See `implementation/check-review-b-slot-boundary-1795097019932-580430.log`. F1 concerns whether the committed test detects a refusal of slot 11.
- The Fable group, generated slots, two skill pins, pin basis, three oracle entries and regenerated coverage agree with #734. The recording checks use the captured model and effort, and the capture scripts supply those metadata from the pins they check. The planning, finalize, audit and Lens pins have no diff. No proof command corrections, test skips or runner changes.
- The orchestrator's `parallel.md` derives capacity from the worker's group and selects a free slot from that group. `batch-lane.ts` uses the same pin to generate new handoffs with capacity 1. The mockup kit's page-mode flow is separate. No dispatch instructions require a doc change. No `AREA.md` changes. The family-only allowlist case remains the explicitly excluded limitation, with the chart reporting no such settings on this host.
- No covered operations. Readiness has no grants. All 24 local check starts, completions and kept logs matched at review time.

## Test-Change trailers

All five paths match the lifecycle rule in `src/test-files.ts`. Each cited source supports the change.

- `856f21049` · `.claude/hooks/tests/pretool-skill.test.ts`. Criterion 2 requires these two cases. Existing assertions are unchanged. The red evidence matches the new cases. F1 applies to the positive assertion.
- `f1e965bb9` · `.claude/hooks/tests/skill-effort-pins.test.ts`. The committed Fable group adds slot 11, so regeneration must cover all 11.
- `886fb0ae2` · `.claude/hooks/tests/declared-surfaces.test.ts`. The #734 per-stage `recordedPin` matches the retained Opus/medium recordings. A later live pin change no longer alters the replay expectation.
- `886fb0ae2` · `.claude/hooks/tests/media-intake-spine.test.ts`. The #734 `session.tier_check` values come from the pins used at capture. The committed stage 4 and 5 sessions have string model and effort values. The replay still compares the child transcript with both captured pin fields.
- `bb0e375c7` · `.claude/hooks/tests/context-loading-coverage.md`. The trailer cites the scan and new slot. The regenerated row appears in `f1e965bb9`. The citation-only commit preserves the verified tree.

## 2026-11-19 check.repair

Both reviews cover `bb0e375c77a52776d4f1e1cfbd29ee892e3251e9`. Slot A recorded no Fixes. F1 is the open proof correction. The existing runner and hook helper already return the final process exit status. The observation and deliberate refusal above establish the difference between the intermediate pin decision and the final admission verdict.

## Handed to A

- **F1** · Correct the test expectation for criterion 2 in `.claude/hooks/tests/pretool-skill.test.ts`. Use the existing `runGuardedSkill` Bun test to assert exit 0 for the committed slot-11 case while retaining its pin assertions and the slot-1 refusal case.

## 2026-11-19 check.review after check.fix round 1

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Prior reviewed head `bb0e375c77a52776d4f1e1cfbd29ee892e3251e9`. Reviewed head `34b0efd19f41bb15bc33701e17fcfb9b052d7048`. Verdict `ready`.

- **F1 resolved.** The range-diff shows one added commit. The slot-11 case now asserts exit 0 from the real hook. The pin assertions and slot-1 refusal still run. The `Test-Change` trailer names the modified test and cites criterion 2 and the observed post-guard refusal.
- The deliberate refusal had the hook exit 2 and failed the new assertion in `implementation/check-f1-break-postguard-1795097205530-629461.log`. The unchanged planned C2 test invocation passed both cases with the new assertion in `implementation/check-c2-fable-slot-f1-1795097206310-629727.log`.
- The post-commit C1 run included both C2 cases and passed 5696 selftests with zero failures. See `implementation/check-c1-hooks-verify-f1-1795097299598-632314.log`. The configured `cheap` check passed in `implementation/check-cheap-1795097333735-727913.log`. `git diff --check` passed. These results cover the repaired tree.
- All 29 local check starts, completions and logs match. No covered operations or new findings. No documented behavior changed.
