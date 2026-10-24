# Implementation brief 5 — satellite lane recapture under grant (plan D10, criterion 4)

## 1. Goal

Re-run the satellite-write spine recording so `recorded/` reflects writer pages with reader headings: per-unit `## Subroutine: targeted/page-kind-<name>` contexts, no h1 in recorded bodies, `home` opening and closing unheaded, meta carrying the leaf's grant, real cost, session ids, and the recorder revision. This unit spends the operator grant — follow its bounds exactly.

## 2. Acceptance criteria

- After the recapture commits, `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'satellite lane recording'` passes the new `(d2)`/`(f)` asserts (grant literal, `total_cost_usd > 0`, `source_revision` 40-hex ancestor, per-unit page-kind subroutine markers, no h1 in recorded bodies, home first/last non-empty lines unheaded).
- All pre-existing spine tests still pass (stages 1–4, stage 5 assertions on `source/` unchanged).
- Meta: `grant` = `2026-10-21 operator grant, satellite-page-structure writer-page-headings`; `total_cost_usd > 0`; `session_ids` non-empty; `source_revision` = `git rev-parse HEAD` at record time.

## 3. Read-first list

- `.claude/workflow/scripts/record-satellite-write-stage.ts` — the recorder (wave-3 version on your lane) and its `claude` invocation; `capture-review.ts --case record --lanes satellite` for the review lane.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` — the capture script and its `--case record --lanes satellite` form.
- `.claude/hooks/tests/client-voice-spine.test.ts` — `(d2)`/`(f)` and the `handoffs` glob for the batch handoff file.
- `.claude/hooks/tests/fixtures/client-voice-spine/recorded/` — the current satellite lane layout.
- `.claude/hooks/tests/fixtures/client-voice-spine/README.md` — recording conventions.
- Leaf `readiness.yaml` — the grant you are spending.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/fixtures/client-voice-spine/recorded/write-satellite-content-*` and the satellite lane handoff/`meta.json` under `recorded/` — everything the two capture commands rewrite. Also `bun.lock`/`package.json` only if the commands legitimately change them (they should not).

Run exactly, from your worktree root, each at most once unless a run fails before completing (≤2 capture attempts per capture command under the grant; a "capture command" is one `bun <script>` invocation):

1. `bun .claude/workflow/scripts/record-satellite-write-stage.ts`
2. `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes satellite`

Grant bounds (readiness.yaml `approved.grant`): operator Claude Code login; ≤6 top-level sessions total per capture attempt, 2 stage-5 proof calls already consumed — the write-stage recorder spawns ~10-11 `claude -p` calls; keep total top-level `claude` processes at or under 6 for the stage-5 write run by letting the recorder run normally ONCE (its own session count is what the grant sized; do not add extra `claude` calls of your own); each `claude` run must carry the operator login — never add flags or env that switch auth. If a run exits non-zero or produces no `recorded/` output, report it and stop rather than retrying past the 2-attempt bound.

After captures: `bun install --frozen-lockfile --backend=copyfile` if needed, run the section-7 commands, confirm the spine tests pass on the new `recorded/`; then commit every changed file under `recorded/` (and nothing else) as `test: satellite-write spine recapture under writer-page-headings grant` with `Test-Change:` trailers naming each changed recorded file (they are `src/test-files.ts`-matched paths) and the reason "writer-page-headings criterion 4: satellite lane recorded under leaf grant after writer-heading change".

## 5. Do-not, reasons and exceptions

- Do not run any `claude` command outside the two listed — every extra call consumes grant sessions.
- Do not touch `source/` — the recorded-output rule keeps stage 5's `source/` unchanged.
- Do not edit tests, the recorder, `capture-review.ts`, `review-plants.ts`, templates, or `assemble-page.ts` — all locked or owned by landed units; a red planned test after a correct recapture is a mismatch returned to A.
- Do not print `.env` or session tokens; the grant uses the operator's existing `claude` login.
- Do not stop the `claude` runs by pattern; let them finish or report a stuck run.
- Reasons and exceptions restated: a conflicting requirement or grant-out-of-bounds need returns a mismatch with evidence to A, never a widened capture.

## 6. Ordered steps

1. `git status` clean; `bun install --frozen-lockfile --backend=copyfile`.
2. Run capture command 1; wait on its exit; check `recorded/` refreshed.
3. Run capture command 2; wait on its exit.
4. Run section-7 commands; confirm `(d2)`/`(f)` green and prior spine tests green.
5. Commit `recorded/` changes with the trailer format above; return the commit id plus the meta.json `total_cost_usd`, `session_ids`, `source_revision` values.

Advisory size: recorded data files only; 2 long-running commands plus 2 test commands, under 40 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'satellite lane recording'`
- `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` — the whole spine file must stay green.

## 8. Done-when, evidence and report

Commit id returned, section-7 commands green with pasted tail output, `meta.json` field values pasted, report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
