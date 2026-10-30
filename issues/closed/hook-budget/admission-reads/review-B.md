# Review B: admission-reads

Date: 2026-10-29. Phase: check.review. Verdict: **fix**.

Base: `4561e7959c8530d6afbb64efd35ec554e64ed151`.
Reviewed head: `152c6e35eb401cfe65a6023468ab43a06f214b0e`.
Reviewed the complete initial diff, brief, design, plan, implementation report and affected live contracts. No product edits or commits. Worktree clean at the reviewed head. Review conducted without reading the peer review.

## Fixes

### F1: Returning error admissions omit the timing warning

Location: `.claude/hooks/pretool/pretool-skill.ts:640-655`.

Source: a parsed Skill admission whose registry lookup throws. A dangling symlink in the symlink-based skill catalog reaches `findSkillFiles` → `statSync` → `main`'s outer catch. The existing test clock seam pins this returning admission past 6000 ms. This also directly exercises brief criterion 3's outcome, which includes admissions that return before host cancellation.

Consequence: the catch logs `pretool-skill-error` and exits 2 without calling the timing logger. Slow error admissions remain invisible to the new timing sensor. D5 explicitly revised the plan to include this catch, but the implementation and report's claim that every parsed admission return is covered omit it.

Proof: scratch catalog with `test-broken` pointing to a removed target, valid Skill stdin, `TAMDOMA_TEST_ADMISSION_STARTED_MS=Date.now()-7000`, spawned real `pretool-skill.ts`. Observed `{"status":2,"elapsed_ms":7021,"timing_warning_count":0}` and `pretool-skill-error`; the exactly-one-warning assertion failed. The scratch directory was removed. The scratch lacked Git metadata, so the separate ledger append also reported that fact after the missing-warning path was reached.

Evidence: `check review-b-error-warning-real: 1 implementation/check-review-b-error-warning-real-1793263700925-2754989.log` (read back with `akrogon log`). The earlier `review-b-error-warning` capture executed empty Python stdin and is **not proof**.

Required repair: include the error return in the once-only timing emission, retain the non-Skill/invalid-stdin exclusions, and add a regression at the CLI boundary. Criterion 3 and plan D5 block this finding.

### F2: Reclaim still reads transcripts while holding the state lock

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:259-273`.

Source: reopening a handoff with an unfinished blueprint dispatch, the same real admission/reclaim flow used by criterion 4's scratch session. `openDeclaredOutputWindow` enters `mutateHookStateStrict`, then calls `sessionTranscriptEnded`, which opens and reads the caller transcript. `mutateHookStateStrict` acquires the exclusive state lock before invoking the callback (`hook-state-core.ts:945-961`).

Consequence: transcript I/O still holds the shared hook-state lock. Longer last lines and slow transcript storage extend every competing state writer's wait, which has a 5000 ms acquisition limit. Tail reading reduces bytes but does not implement the binding design decision, “transcript reads outside mutateHookStateStrict.” The plan omitted that required step.

Proof: seeded an unfinished blueprint record and ended transcript in a temporary spec root, called the real `openDeclaredOutputWindow`, and observed the lock file when its transcript was opened. Output: `{"transcript_opens_with_state_lock":[true]}`. The design assertion failed. Fixture cleanup completed in `finally`.

Evidence: `check review-b-lock-proof: 1 implementation/check-review-b-lock-proof-1793263779536-2757348.log` (read back). Static lock/caller trace: `check review-b-lock-contract: 2 implementation/check-review-b-lock-contract-1793263725444-2756252.log`; its exit 2 is the unrelated missing receipt glob, not a product check failure.

Required repair: move the transcript observation outside the strict mutation while preserving dispatch identity and reclaim concurrency correctness. Append the missing step under plan Implementation notes as the repair skill requires. This is doable product work under the existing design, not a design change.

### F3: The tail-read tests permit reading the entire transcript

Location: `.claude/hooks/tests/admission-tail-reads.test.ts:101-108,337-349`.

Gap: criterion 1 requires stopping at the needed tail boundary, but every byte-budget assertion now accepts `totalBytes === fileSize`. A reader using `readSync` once at position 0 for the full file satisfies all assertions: zero `readFileSync` calls, positive bytes, `totalBytes <= fileSize`, and `minPosition >= fileSize-totalBytes` (0 >= 0). The same applies to both reclaim tests and version tests, including the case named “stops at the needed boundary.” No other test constrains these transcript read sizes.

Consequence today: the central criterion-1 optimization lacks a proof that distinguishes bounded tail reading from whole-file reading through the chosen API. The base red proves removal of `readFileSync`, not the required bounded read. This is the missing criterion proof, not a request for extra coverage.

The report's exception for a small transcript whose final line spans the first window is valid. Applying that relaxation to every fixture removed the required assertion for large transcripts with a short final line. Retain the long-line allowance, but assert a strict smaller-than-file budget on the large short-tail fixtures for each consumer, and show a whole-file-read deliberate break turns those cases red. Route any existing expectation correction to A under the repair split.

Evidence: `check review-b-line-references: 0 implementation/check-review-b-line-references-1793263813278-2760191.log`. The current source and all four criterion test files were inspected.

## Verification and proof audit

Read the kept logs with `akrogon log`. Existing proof commands match the plan's commands and run the named complete test files. No runner, configured check, skip, filter or existing test changed in the diff. No proof-command correction was recorded or needed. The final tail-read log includes the relaxed assertion. No fresh full-suite run was needed on this unchanged head.

| Evidence | Result |
|---|---|
| `check tail-reads: 0 implementation/check-tail-reads-1793263406091-2695643.log` | 15 pass, subject to F3 |
| `check catalog: 0 implementation/check-catalog-1793263409421-2695771.log` | 4 pass |
| `check timing: 0 implementation/check-timing-1793263409719-2695864.log` | 5 pass, outer catch absent from cases |
| `check scratch-479: 0 implementation/check-scratch-479-1793263414816-2696040.log` | 2 pass, recorded base allow/reclaim parity |
| `check adjacent: 0 implementation/check-adjacent-1793263421202-2696180.log` | 89 pass, includes duplicate-name/first-registration behavior |
| `check cheap: 0 implementation/check-cheap-1793263511116-2699251.log` | configured check green, includes hooks typecheck |

The report records `akrogon verify` green on the reviewed head. Base red logs were also read: tail-reads `1793263208034-2691548` (9 fail), catalog `1793263242229-2692441` (2 fail), timing `1793263244594-2692557` (4 fail), scratch `1793263246894-2692691` (2 pass). The catalog fixture intentionally excludes nested library registrations per the binding one-depth design. The real-tree base comparison passed. The new version-stamp exception matches the brief. Baseline hashing and excluded transcript scans remain unchanged.

The two new failing probes are caused by missing requirements in this leaf, so they are not unrelated base-red checks. No known-red waiver or filing applies. No live service, paid launch, environment secret or external fixture was used. Dependency setup ran under the configured install lock: `check review-b-proof-setup: 0 implementation/check-review-b-proof-setup-1793263663222-2754298.log`.

## Test-Change trailers

`4561e7959c8530d6afbb64efd35ec554e64ed151..HEAD` contains no `Test-Change:` trailers. `63cf9d20ae121d4b88c7e546d383a48073e76249` adds four new test files. `152c6e35eb401cfe65a6023468ab43a06f214b0e` changes product files only. No existing file matched by `src/test-files.ts` changed, so no trailer was required. The assertion relaxation concerns a newly added test and is judged on its criterion coverage in F3.

## Documentation and operator actions

Opened `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/docs/semantic-routing.md`, and the Skill Discovery section of `.claude/docs/architecture.md` via `docs/reference-index.md`. No documented behavior changed. No AREA.md is in the diff. No lesson removal is in the diff. No Nits or operator actions remain.

## 2026-10-29 check.repair B

Starting reviewed head: `152c6e35eb401cfe65a6023468ab43a06f214b0e`.
Repaired handoff head: `9e659a2dc71e96c75fda492f483f3361c610f4f7`.
Remaining verdict: **fix**, for the A-owned items below. No branch refresh or rebase occurred.

### Repairs completed

- F1 (also review A F1): reproduction commit `753ce8e243`, product commit `64fd7f0884`. The outer catch now records its error stage and emits the timing warning for Skill admissions. Normal allow paths warn after completion notices, so an exception delivering notices cannot follow an already emitted timing warning. Non-Skill and invalid-stdin exclusions remain. The one new regression invokes the actual CLI with a dangling catalog symlink and a pinned slow start, checks the error exit and exactly one structured warning, and removes its link in `finally`.
- F2: reproduction commit `ec627ea9f2`, product commit `13c91b64d` (metadata amendment of `a7bd666735`). Reclaim reads a fresh dispatch and its transcript before the strict mutation. Under the lock it matches session, admission time, handoff, tool-use ID and transcript path before applying that observation. A replaced dispatch stays held. The one new regression uses the existing sandbox and real state mutation to replace the dispatch during lock-free transcript observation, then checks refusal and preservation of the replacement. Existing reclaim/long-line/refusal cases remain unchanged. The missing design-required step was appended as one dated line under plan Implementation notes before implementation.

Each behavior Fix has a separate reproduction commit and fix commit. Both modified test files have `Test-Change:` trailers citing their review source. B added only these two reproductions and corrected no existing expectation. No documented behavior changed. Deferred review A N1–N3 were not expanded into repairs. No operator actions are open.

### Red and green evidence

All cited logs below were read back with `akrogon log`. F1's new case failed on the original product (`5 pass / 1 fail`, zero warnings). F2's new case failed before its product repair (`15 pass / 1 fail`, reclaim incorrectly succeeded while observation held the lock).

- `check repair-f1-red-path: 1 implementation/check-repair-f1-red-path-1793264092622-2772156.log`
- `check repair-f2-red-final: 1 implementation/check-repair-f2-red-final-1793264180435-2776169.log`

Final runs below used committed product head `a7bd666735`, after the last changes to either reproduction and their product inputs. Its tree is identical to the final handoff head after citation-only commit metadata changes. The commands are the plan's same test files with an explicit `./` path prefix, subject to F4's formal correction. The pre-existing C3 allow/block cases and unchanged C4 scratch proof were written by A and pass on the repaired product; acceptance does not rely only on B's new reproductions.

| Proof | Command | Kept result |
|---|---|---|
| C1 and F2 | `bun test ./.claude/hooks/tests/admission-tail-reads.test.ts` | `check repair-final-tail: 0 implementation/check-repair-final-tail-1793264219382-2777234.log` — 16 pass; F3 remains |
| C2 | `bun test ./.claude/hooks/tests/admission-skill-catalog.test.ts` | `check repair-final-catalog: 0 implementation/check-repair-final-catalog-1793264219449-2777233.log` — 4 pass |
| C3 and F1 | `bun test ./.claude/hooks/tests/admission-timing.test.ts` | `check repair-final-timing: 0 implementation/check-repair-final-timing-1793264219532-2777232.log` — 6 pass |
| C4 | `bun test ./.claude/hooks/tests/admission-scratch-479.test.ts` | `check repair-final-scratch: 0 implementation/check-repair-final-scratch-1793264219888-2777235.log` — 2 pass |
| Adjacent consumers | `bun test ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/pretool-skill.test.ts` | `check repair-final-adjacent: 0 implementation/check-repair-final-adjacent-1793264297872-2790523.log` — 78 pass |

`akrogon verify` completed: `verify leaf a7bd66673545dc78911ba4c9a37ddd0a328301da: green`. Its configured cheap-check log, including hooks typecheck, is `implementation/check-cheap-1793264241139-2777751.log` (read back). No merge checks ran. Final diff/commit audit found only the two product repairs and their two reproduction tests, with a clean worktree. All runs completed, and scratch cleanup is covered by the existing fixture teardown plus the new link's `finally` cleanup. No external fixtures or paid actions were used.

The first handoff attempt was refused by the frozen-file citation guard, which also requires `Test-Change` citations for the two reviewed product files: `check repair-b-handoff: 1 implementation/check-repair-b-handoff-1793264421232-2835325.log` (read back). F2's fix commit was amended to carry its citation; F1's citation is in separate empty commit `9e659a2dc`. No file bytes changed. On final head `9e659a2dc71e96c75fda492f483f3361c610f4f7`, `akrogon verify` returned `reuse receipt 8afd9e6f-983a-4955-b477-e6e357d8a800 tree=06855cea5ec552ce77ef1ebd04d2d6c5908b633e`. A direct Git tree diff also confirmed identical content.

### F4: Planned proof commands need explicit file paths

Correction to the initial proof audit: the plan's four `bun test .claude/...` commands and the report's effective explicit-path invocation are not identical. On installed Bun 1.4.4, the literal C3 plan command is a filter and finds no tests. Evidence: `check repair-f1-red: 1 implementation/check-repair-f1-red-1793264061430-2771694.log` (read back), reporting “filters did not match any test files” and advising `bun test ./.claude/hooks/tests/admission-timing.test.ts`.

This is a proof-command defect, not a failing product case or an unrelated base-red test. The explicit-path runs above execute the same complete files without skips or filtering. F1's failing reproduction and final passing run show that the explicit-path command detects the behavior break. B leaves the formal correction record to A under the proof-command rule and changes no existing plan command text.

### Handed to A

- F3 — Criterion 1, existing `bun:test` runner and `assertTailOnly` fixtures: correct the large short-tail expectations so a whole-file `readSync` fails for both consumers, preserving the long-line allowance, and record the deliberate break. Exception: existing test-expectation correction and missing criterion proof case belong to A.
- F4 — Criteria 1–4 proof-command correction: record the old `bun test .claude/...` commands, explicit-path `bun test ./.claude/...` commands, Bun's no-match error, and the same-files/same-cases/deliberate-break equivalence evidence in the implementation report. Exception: proof-command correction belongs to A.

Next requested phase: `check.fix`, slot A. B has finished every doable product Fix.

## 2026-10-29 check.review B after check.fix

Verdict: **ready**. No remaining Fixes or B-held Nits.

Base: `4561e7959c8530d6afbb64efd35ec554e64ed151`.
Prior reviewed head: `152c6e35eb401cfe65a6023468ab43a06f214b0e`.
B repair handoff: `9e659a2dc71e96c75fda492f483f3361c610f4f7`.
Reviewed head: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`.

Reviewed the repair changes only. Computed `git range-diff 4561e7959c8530d6afbb64efd35ec554e64ed151..152c6e35eb401cfe65a6023468ab43a06f214b0e 4561e7959c8530d6afbb64efd35ec554e64ed151..dbeb9a1de9af1debb099c1b2defd47e2971e4d54` after the report's refresh record. It shows the original two commits unchanged and six added repair/citation commits. The base did not move, no conflicts were resolved, and no main commits entered the review. A's additional code diff from B's handoff changes only `admission-tail-reads.test.ts`.

### Findings resolved

- F1: confirmed the catch emits timing for parsed Skill errors, normal allows emit after completion notices, and the CLI regression remains present. Product and timing-test bytes are unchanged since B's accepted repair proofs.
- F2: confirmed transcript observation precedes the strict mutation and reclaim rechecks dispatch identity under the lock. The replacement-race regression passes in A's latest C1 run. No change to this repair since B's handoff.
- F3: resolved by `dbeb9a1de9`. Five short-tail cases now require `totalBytes < fileSize`; only the two long-line cases allow a full-file read. Read the deliberate-break log: replacing the reader with one full-file `readSync` produces exactly five byte-budget failures, with both long-line cases still passing. The restored reader passes all 16 cases. This directly supplies the missing criterion-1 proof without weakening the required long-line behavior.
- F4: accepted the correction record in plan.md and implementation/report.md under the plan.synthesis equivalence rule. It names the old filter-form commands, new explicit `./` file paths, Bun's no-match reason and the deliberate-break evidence. The four commands select the same complete files and cases, with no skips or runner changes. No live action was widened.

### Evidence

- Repair diff, range-diff, source citations and clean starting worktree: `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1793264656765-2859087.log` (read back with `akrogon log`).
- Deliberate whole-file break: `check f3-deliberate-break: 1 implementation/check-f3-deliberate-break-1793264561555-2846583.log` (read back), 11 pass / 5 expected byte-budget failures.
- Current C1 source restored, after the last test/helper change: `check tail-reads-f3: 0 implementation/check-tail-reads-f3-1793264568335-2847217.log` (read back), 16 pass / 0 fail.
- C2, C3, C4 and the adjacent proofs retain B's green results above. A changed no product file, fixture or helper used by those proofs. Only the C1 test helper changed, and its complete file was rerun.
- Current configured check: `implementation/check-cheap-1793264613167-2848209.log` (read back), green as recorded by A's completed `akrogon verify` on `dbeb9a1de9`.
- B's `akrogon verify` confirmed the current tree with `reuse receipt a9180db2-20e1-4c1c-82d3-79fe9b86716e tree=e31282e4ecd83fe8a2fee4f922531580a92ed4f9`. No redundant check rerun was needed.

### Test-Change trailer audit

Listed the trailers in `4561e7959c8530d6afbb64efd35ec554e64ed151..dbeb9a1de9af1debb099c1b2defd47e2971e4d54`:

- `753ce8e243`: `Test-Change: .claude/hooks/tests/admission-timing.test.ts Review F1 and brief C3: a dangling catalog symlink makes a returning Skill admission fail after the warning threshold.` Accepted: adds the demonstrated CLI reproduction.
- `ec627ea9f2`: `Test-Change: .claude/hooks/tests/admission-tail-reads.test.ts Review F2: blueprint reclaim opens its caller transcript under the state lock, contrary to design Q2; reproduce lock-free observation with a competing dispatch replacement.` Accepted: adds the lock/concurrency reproduction.
- `13c91b64df`: `Test-Change: .claude/hooks/infrastructure/hook-state-tracking.ts Review B F2 and design Q2 require transcript observation outside the state lock with dispatch identity rechecked before reclaim.` Accepted: citation for the reviewed product repair required by the frozen-file guard.
- `9e659a2dc7`: `Test-Change: .claude/hooks/pretool/pretool-skill.ts Reviews A and B F1 and brief C3 require a timing warning when a slow Skill admission exits through the outer error handler.` Accepted: citation-only commit for the reviewed timing repair.
- `dbeb9a1de9`: `Test-Change: .claude/hooks/tests/admission-tail-reads.test.ts Review B F3 and brief criterion 1: the relaxed <= byte budget let a whole-file readSync pass on transcripts whose needed boundary is a short tail; strict <fileSize everywhere except the long-last-line cases where the boundary spans the file.` Accepted: directly restores criterion 1's byte-budget distinction and preserves its long-line case.

No other trailers occur. No existing test was deleted or skipped. The changed expectations have the cited criterion and deliberate-break evidence.

Reopened the hook area and hook README. No documented behavior changed, no AREA.md is in the repair diff, and no lessons were removed. No reusable Nit is held by B, so no lesson write is required. No operator action is open. No code edits or commits were made during this re-check.
