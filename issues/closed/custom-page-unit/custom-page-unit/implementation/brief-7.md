# Sub-brief U7: review re-capture (paid, grant 3)

## 1. Goal

Re-record `review/website/` once so the recorded reviewer handles all seven website plants — two prior recordings missed the `brief_miss` plant (an invisible mid-sentence deletion; it is now rebound to a spec-asserted bullet drop under `### Services at this clinic` in `location-pages/summit.md`, committed at HEAD). Grant 3 (readiness.yaml, approved 2026-10-20) allowed at most 2 more `capture-review.ts --case record --lanes website` runs; run 1 was spent on the second miss. THIS IS THE LAST RUN. Never retry.

## 2. Acceptance criteria

- `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website` exits 0 on a clean committed worktree.
- The new `review/website/after/location-pages/summit.md` restores `- Post-surgical rehabilitation` under `### Services at this clinic` (the plant's `expect.present`); `before/` is regenerated identically by `applyReviewPlants` (test (a) stays green by construction).
- The whole `review/website/` diff is committed.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` header (record semantics, stops at first failure)
- `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts` website block (the seven plants; `brief_miss` now binds `location-pages/summit.md` dropping `- Post-surgical rehabilitation`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owned: `.claude/hooks/tests/fixtures/client-voice-spine/review/website/` only. Nothing else.
- Chunks landed already: happy recording, rebind plants, refine inputs — all in your worktree's HEAD.

## 5. Do-not

- Run the capture EXACTLY ONCE through `akrogon run-check` (§7), shell timeout ≥ 1800s, with the named `--evidence-root`. A failure is reported with its `failures/`/`failure-*` dir — never retried (one run left after this one, reserved for A).
- Do not hand-edit any recording or `review-plants.ts`, `inputs/`, or any test file.
- Do not touch `verify/website/`, `website/refine/`, `website/repair/` — verify stays valid (stage-6 replays the live checker on your new after/).

## 6. Ordered steps

1. Confirm `git status --short` clean; `bun install --frozen-lockfile --backend=copyfile` if `node_modules` absent.
2. Run the §7 capture once.
3. On exit 0: verify `grep -cF -- '- Post-surgical rehabilitation' review/website/after/location-pages/summit.md` ≥ 1; commit `review/website/` — message `test(custom-page-unit): recapture website review recording under grant 3`, trailer `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/website/ re-recorded under grant 3 after two prior recordings missed the brief_miss plant; produced output, no hand edits`.
4. Run the §7 replay checks.

## 7. Commands

- `akrogon run-check --name u7-review-capture -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website --evidence-root /home/ivan/.akrogon/worktrees/framework/custom-page-unit-u7/.temp/evidence`
- After commit:
  - `akrogon run-check --name u7-replay-review -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'website lane'`
  - `akrogon run-check --name u7-replay-fresh -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'newer than the happy recording'`

## 8. Done-when

Green capture, `- Post-surgical rehabilitation` present in `after/location-pages/summit.md`, recording committed, replay checks green (a lane assert failing on a *pre-existing* non-website path is noted, not yours); report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and check-line results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
