# Sub-brief U6: downstream recaptures (paid, grant-bound, serial)

## 1. Goal

Re-record the three committed recordings downstream of `website/happy/` in fixed serial order, each at its own committed head: `review/website` (capture-review), `verify/website` (capture-verify), `website/refine` + `website/repair` (capture-website refine+repair). Plan D7(c), leaf criterion 5. All are PAID runs under readiness.yaml grant 2 — exactly one run of each remains; never retry.

## 2. Acceptance criteria

- Each command exits 0 on its single run and the corresponding recording directory is re-committed with a fresh `meta.json recorded_at`.
- Order enforced by commits: run review → commit → run verify → commit → run refine+repair → commit. The worktree must be clean and committed before each capture (the driver archives HEAD). Each capture reads the recording the previous commit wrote.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` header (`--case record --lanes website` semantics; stops at first failure)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts` header (`--case record`; needs review/website already recorded)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` header (refine+repair pair, reads happy + seeded inputs)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Committed recording dirs: `.claude/hooks/tests/fixtures/client-voice-spine/review/website/`, `verify/website/`, `website/refine/`, `website/repair/`. Commit each capture's diff under its own dir(s).
- Chunks landed already: U4 happy recording, U5 rebuilt `inputs/refine/`, rebound `review-plants.ts`.
- Owned paths: the four recording dirs only.

## 5. Do-not

- Run each capture EXACTLY ONCE through `akrogon run-check` (§7). Grant 2 leaves one run of each; a failure is reported with its `failure-*`/`failures/` evidence dir, never retried.
- Do not hand-edit any recording — produced, never patched.
- Do not edit `inputs/`, `review-plants.ts`, test files, or anything outside the four recording dirs.
- Do not run the three captures in one command or in parallel — serial with commits between, per §2.
- A failed capture stops the wave: do not run later captures on a broken base (e.g., verify restores review/website's reviewed pages; refine+repair seeds from happy + the rebuilt inputs). Report the failure and stop.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` absent; confirm `git status --short` is clean.
2. Run `u6-review-capture` (§7). On exit 0, inspect `git status`/`git diff --stat` for `review/website/`, commit it: message `test(custom-page-unit): recapture website review recording`, trailer `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/website/ re-recorded at the implementation head under grant 2 on the rebound plants and new happy copy`.
3. Run `u6-verify-capture`. Commit `verify/website/` the same way (`verify/website/` dir name in trailer).
4. Run `u6-refine-repair-capture`. Commit `website/refine/` and `website/repair/` together (`refine+repair` runs in one consumer; both dirs in one commit with a Test-Change trailer naming both).
5. Run the §7 replay commands.

## 7. Commands

Each through `akrogon run-check` (cite the `check <name>: <exit> <path>` line), shell timeout ≥ 1800s each:

- `akrogon run-check --name u6-review-capture -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes website`
- `akrogon run-check --name u6-verify-capture -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts --case record`
- `akrogon run-check --name u6-refine-repair-capture -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case refine+repair`

After all three land:
- `akrogon run-check --name u6-replay-website -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'website lane'`
- `akrogon run-check --name u6-replay-fresh -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'newer than the happy recording'`
- `akrogon run-check --name u6-replay-verify -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'stage 6'`
- `akrogon run-check --name u6-writer-voice -- bun test ./.claude/hooks/tests/website-writer-voice.test.ts`

If a replay reads another lane's stale recording it may be red through no fault of yours — check the failing assertion's named path; website-owned paths are yours to report, other lanes are expected-red and noted as such.

## 8. Done-when

All three captures exit 0, four recording dirs committed in order (three commits), replay commands green or explained per §7; report the three commit ids.

Changed files and reasons: <paths and why>
Tests run: <commands and check-line results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
