# Implementation report: reviewed-pages-stay-complete

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`, committed head `0f8d20de919a58fce3a3d599b1e088ec32cd298e`. Mode: delegated. Wave 1 was U1, U2 and U4 in parallel. Wave 2 was U3. Both refreshes found `origin/main` at the base, so the branch never moved. No grants used, no paid or live calls, no credentials.

## Commits

- `6fb1f5a3a` test: the planned criterion test (plan.synthesis)
- `84a2f97b2` U1, `.claude/skills/write-review-copy/scripts/check-review-edit.ts`: D1. `WebsitePage.sha256` is the hex sha256 of the page text. `check` does not compare it.
- `cae931dd8` U2, `.claude/skills/_shared/scripts/unit-outcomes.ts`: D4, D5. Exports `supersedeReviewedArtifacts`. It appends a `reviewed` attempt to a complete record whose stored hash equals the page's pre-review hash and whose file has since changed. `input_revision` is copied. The store is untouched when absent and written only on change. A repeat `(attempt_id, log_fingerprint)` is skipped.
- `257223a3c` U4, `.claude/workflow/orchestrator/parallel.md:114`: the closing sentence now states the new rule (criterion 4).
- `0f8d20de9` U3, `.claude/hooks/posttool/skill-completion.ts`: D2, D3, D6, D7. After the final verdict, a passing `write-review-copy` completion reads `<log stem>.before.json`. When the lane is `website`, it calls the supersede with the pages dir from `outputs.deliverable_dir`. Any error turns the pass into blocked `SKILL_FAILURE` and is recorded on the dispatch.

## Criteria → evidence (all on `0f8d20de9`)

| Criterion | Proof | Result |
|---|---|---|
| 1 | `bun test --isolate ./.claude/hooks/tests/reviewed-pages-stay-complete.test.ts`: cases for the before-file sha256, the reviewed unit being complete and current, create not re-emitting, and the gate reader reading the superseding record | `check criterion-proof: 0 …/implementation/check-criterion-proof-1795098846461-1522997.log` (11 pass) |
| 2 | same command: outside, after and specdrift cases | same log |
| 3 | same command: FAILED review case, plus the older before shape (D6) | same log |
| 4 | `parallel.md:114` rewritten (`257223a3c`) | read by reviewing seat |

Red-first and per-condition red evidence are in `plan.md`: `red-main`, and V1–V5 against a discarded throwaway implementation.

## Commands run

- Worker U1: `check-review-edit-selection` and `review-copy-edit` tests, `check u1-existing: 0 …/check-u1-existing-1795098714588-1509776.log`. The `-t 'pre-review sha256'` case, `check u1-sha256: 0 …/check-u1-sha256-1795098714903-1510656.log`.
- Worker U2: `unit-outcome-consumers` and `unit-outcome-spine` tests (49 pass), `check u2-tests: 0 …/check-u2-tests-1795098731638-1513014.log`. Typecheck, `check u2-typecheck: 0 …/check-u2-typecheck-1795098741287-1513406.log`.
- Worker U4: `check diff: 0 …/check-diff-1795098712797-1509262.log`.
- Worker U3: leaf test (11 pass), `check rpsc: 0 …/check-rpsc-1795098816810-1519126.log`. `unit-outcome-consumers` and `failure-path-close` tests (20 pass), `check consumers: 0 …/check-consumers-1795098817496-1519271.log`. Typecheck, `check typecheck: 0 …/check-typecheck-1795098826817-1519422.log`.
- A: `akrogon verify` on `0f8d20de9`: `verify leaf 0f8d20de919a58fce3a3d599b1e088ec32cd298e: green` (wall 27s).

## Known limitations

- A passing `write-review-copy` completion with no readable before file now blocks with `SKILL_FAILURE` (D7). Every lane's SKILL.md Step 3 writes the file.
- The before-file hash is taken over the page text read as UTF-8. It equals the raw-byte hash `artifact_revision` stores for valid UTF-8 pages, which is what writer pages are.
- `advance-phase.ts:526-545`: a superseded unit's `attempt_id` is the review id, so the hard-break replacement path does not count it. This was no better before, because the unit was stale then.
- Committed recordings are not re-recorded. c2 is unchanged.

## Unverified criteria

None. Criterion 4 is a doc line for the reviewing seat.

## 2026-11-19 check.fix (A): F1 blocked on a locked decision

The refresh found `origin/main` at base `7556d9d9b`. The branch did not move. Head is `dc4e14074` (B's F2 repair on top of reviewed head `0f8d20de9`). The only input is `review-B.md` → `Handed to A` → **F1**. No code changed in this pass. No test was written.

**Blocker.**
- **Finding:** F1, "Completion credits an independent page edit to the review" (`review-B.md`).
- **Locked decision it needs changed:** `design.md` → "Review edits and writer outcome records (forks/writer-outcomes.md, Taken a)". It fixes the supersede's evidence as the before file's pre-review sha256 plus "the reviewed hash and the review log as its source", and keeps `check-review-edit.ts check` read-only (Exclusions).
- **Attempted operation:** find a dispatch-bound source, inside the locked evidence, that proves the review wrote a page's current bytes, so that an independent save during the review window still voids.
- **What was searched and why each fails:**
  1. Hook state (`step-baseline.ts`, `step-commit.ts`, `hook-state-tracking.ts`) records only `git status` over the declared roots per dispatch window. It has no per-write record, so an external save inside the window looks the same as a review write.
  2. The review log's structured frontmatter has `inventory:` (the review's scope), not the pages it edited. See `fixtures/client-voice-spine/website/rewrite/artifacts/.../2026-11-15-hollow-brook-content-writing-review.md:1-11`. The `## Edits` table is model-written prose. Deciding supersede by matching it is the standing-design model-choice defect. It also cannot catch an external save to a page the review did edit.
  3. An mtime bound (page not newer than the log) would wrongly refuse a real review. `SKILL.md` Step 6 has the reviewer fix its own edits and rerun `check` after the log is written.
  4. Recording post-edit hashes needs either `check` to write, which the locked Exclusions forbid, or a new review step. A new step changes the model-facing `write-review-copy` instructions, so under signpost 4a the website review recording must be re-recorded with an operator grant.
- **Identity reference:** none. No credential or live call is involved.
- **Error:** no attribution source exists within the locked evidence contract. Criterion 2 ("a page edited outside a review … still read pending") cannot be shown for an edit made during the review window.
- **Owner:** operator, through the chart `issues/chart/review-copy-cost/` (forks/writer-outcomes.md).
- **Exact operator action:** reopen forks/writer-outcomes.md and pick the attribution source. Choices:
  - (1) Add a `write-review-copy` step that records per-page post-edit sha256 to `<log stem>.after.json` after Step 6's last `check`. Completion then supersedes only pages whose current hash equals that recorded hash. This needs a model-facing change and a re-record grant.
  - (2) Add hook-level per-dispatch tracking of Edit/Write tool calls with resulting hashes, as a new hook surface outside this leaf.
  - (3) Accept the in-window race and narrow criterion 2 to edits made before the review records or after it completes. Then F1 becomes a documented limitation.

  Then re-chart or amend this leaf.
- **Next action:** after the operator's pick, the leaf is replanned or its design is amended. F2's repair (`2b451bd26`, `dc4e14074`) stays on the branch.

## 2026-11-19 check.fix (A), second pass: F1 resolved by operator choice 3

- **Input.** The operator picked choice 3, accepting the in-window race (design.md correction 2026-11-19, operator's words). Brief criterion 2 is narrowed to match.
- **Refresh.**
  - Prior reviewed base `7556d9d9b`, head `0f8d20de9`.
  - B's repaired head `dc4e14074` was rebased onto `origin/main` `7f930daf6`. The rebased head is `0c88ba382`, with no conflicts.
  - Handed-off base `7f930daf6`, head `72bcc998f`.
- **Change.** Commit `72bcc998f` edits `parallel.md:114` only:
  - "A page edited outside a review" becomes "A page edited before the review records or after it completes".
  - It adds a sentence saying that an edit by something else between the review's `record` and its completion is credited to the review.

  No code or test changed.
- **Known limitation (F1).** The supersede credits the review with any bytes that differ from the pre-review hash at completion. A page saved by another editor or process between `check-review-edit.ts record` and the review's completion therefore reads complete with the review as source, not pending. The design accepts this (choice 3). It is not tested as pending.
- **Proof on `72bcc998f`.**
  - Criteria 1-3: `bun test --isolate ./.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` → `check fix2-criterion-proof: 0 implementation/check-fix2-criterion-proof-1795108636228-2267589.log`. This covers the 11 planned cases and B's F2 regression case.
  - Criterion 4: `parallel.md:114`, as above.
  - `akrogon verify` → `verify leaf 72bcc998fe5f6a200fef3094bdd3d68374e1deda: green`, wall time 26s.

## 2026-11-19 check.fix (A), third pass: red merge, source-text expectation correction

- **Rejected run.**
  - Merge attempt `228410af-387f-4ac1-80ce-2bebc577eeb0`, rerun `1f42355a-1fe1-46e3-9e3b-234658bbf1e2`.
  - Base `5dc02de2ae6314d44e74bc0dbcc3b898762b0a7a`, head `755fca9c4dd3d8118d752cfe9f0e6dce8eda6520`.
  - Recorded command `bun run framework:verify` (core `bun run hooks:selftest`) → `verify verify: 1 implementation/check-verify-1795114867220-1376907.log`.
  - Failing output:
    - `Expected: 2 / Received: 1` (hook-runtime-overhead "fail-open boundary").
    - Twice `Verified completion dispatch should exist` (verification-gates :644 and :668).
    - `Core verification/progression dispatch must be guarded by the failure flags or an excused gate run` (:686).
- **Reproducing command.** `bun test --isolate ./.claude/hooks/tests/hook-runtime-overhead.test.ts ./.claude/hooks/tests/verification-gates.test.ts`.
  - Red on the rejected head `755fca9c4` (after the refresh: up to date with `5dc02de2a`): `check merge-repro-red: 1 implementation/check-merge-repro-red-1795114928689-1763037.log`.
- **Cause.** The F2 repair (`dc4e14074`) changed the code layout these four checks read as text, not the behavior they guard.
  - Step commit now has one shared try-wrapped call (`skill-completion.ts:443`).
  - `processVerifiedSkillCompletion` became `evaluateSkillCompletion`, with progression in the caller (:406, :452).
  - The guard became `logPath && (failureEvidence === null || gateExcused) && effortEligible` (:405).
- **Repair.** Commit `11b1175ac` is a test-only expectation correction with two `Test-Change:` trailers citing the run's output.
  - The step-commit call count changes from 2 to 1. The try/catch checks are unchanged.
  - The completion and progression anchors move to `evaluateSkillCompletion(skillName` and `processProgression(completion.progression`. It also checks that the verification evaluation sits in the evaluator and that progression comes after it.
  - The guard literal is updated.
  - No product change.
- **Deliberate break check.** Three temporary product breaks, reverted unchanged:
  - remove the try around the step commit;
  - call progression before evaluation;
  - drop the failure-flag guard.

  Under these breaks the three repaired checks went red: fail-open boundary, consumes-before-progression and guarded-by-flags. The deferred-verification check stayed green because no break touched the gate-before-completion order it guards.
- **Rerun on `11b1175ac`.** Base `5dc02de2a`, no further rebase needed.
  - Reproducing command: `check fix3-repro-rerun: 0 implementation/check-fix3-repro-rerun-1795114972589-1813761.log`.
  - Criteria 1-4 proof: `check fix3-criterion-proof: 0 implementation/check-fix3-criterion-proof-1795114970300-1812439.log`.
  - `akrogon verify` → `verify leaf 11b1175acd7f609d405345de5071f20929720066: green`, wall time 60s.
- **Not run.** The whole merge suite (`framework:verify` core) is left to the merge turn.
- **Repair commits.** Before `755fca9c4`, after `11b1175ac`.
