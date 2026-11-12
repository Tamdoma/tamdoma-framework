# Review A: weave-recorder-session-limit

Base `d41fd0ce3f` (== origin/main), reviewed head `568b25117c` on `ccdd4ed50a`. Two commits: tests then product.

## Verdict: ready

## Evidence

- `check recorder-usage-guards: 0` — 13 usage rows pass: missing/non-whole/`<1`/`>24` `--max-sessions` all exit 2, old 2026-11-05 literal refused (criteria 1, 4).
- `check recorder-green: 0` — named-repair green recording under `--max-sessions 4`; `recording-meta.json` `capture_command` contains the flag and value (criteria 2, 4).
- `check recorder-limit-trips: 0` — three deliberate-break cases, each exiting 1 with `session guard: session <n+1> exceeds --max-sessions <n>`, launch-stub events proving exactly `n` sessions ran, scratch absent, fixture bytes unchanged (criterion 3).
- `check recorder-ceilings: 0` — batch ceiling trips at 23/`budget 22` under `--max-sessions 24`; judgment ceiling trips at the third `judgmentSession` call/`bound 2` (criterion 5).
- `check recorder-full-files: 0` — 28 pass across both test files; `check plan-typecheck: 0`; `akrogon verify` green on head.
- Red proofs recorded in `plan.md` (`plan-red-*` checks): each trip case fails when its guard is removed (`UNEXPECTED_PAID_LAUNCH` at the launch stub, or a later `tierCheck` crash); each ceiling case fails when its constant is widened.

## Judgments

- Launch coverage: every session the invocation launches passes the counter — `guardBatch` pre-counts create jobs (line 866 loop before `runBatchChunk` at 867), guards each repair wave before `runRepairSession` (955→959), and `judgmentSession` checks before `launchChecked` (top of function, before the handoff write). No other launch site exists in the file.
- Ceiling ordering: existing ceilings check before the new limit in both guards, so criterion 5's messages (`budget 22`, `bound 2`) survive under a higher `--max-sessions`.
- `parseArgs` refuses `--max-sessions` right after the grant check, before `mkdtempSync` — usage errors precede any file change. `^\d+$` covers `1.5`/`abc`/`-1`; `> MAX_INVOCATION_SESSIONS (24)` covers `25`.
- `captureCommand(maxSessions)` drops `--units` relative to nothing — the old `CAPTURE_COMMAND` never carried it; the flag is what the design required to show.
- Design exclusions held: no page-defect plant, no money/time limit, `launchChecked` and `run-satellite-live-replay.ts` untouched, nothing under `issues/` in the diff, no fixture recordings or control config touched.
- Docs: one `AREA.md`-adjacent doc changed (fixture README under `## Recorded inputs`/`## Command inventory`) and it states the argument and literal correctly. No other documented behavior changed; recorder header comment updated in step.
- Test-review rules: new cases assert real boundary outcomes (exit codes, launch-stub events, file hashes); the green-case `capture_command` assertion pins the metadata field the criterion names. No existing expectation was weakened; the file-1 usage loop's `'session'` failure pin is a launch-safety addition, not a weakened assertion.
- Count audit: `grants[]` empty; `check-*` logs show only free bun-test runs. The one debug `claude` spawn is disclosed in `plan.md` notes, ended before dispatch, and no paid artifact claims it — information, not a hidden overrun.
- Report complete: criteria mapped, commands with results, known limitations named (limit on a real paid session proven by the two paid leaves' grants).

## Findings

None blocking. Two observations below the Fix bar:

- Nit (not recorded as blocking): a duplicated `--max-sessions` flag takes the first occurrence (`indexOf`), same semantics as `--grant`/`--units`. Deferred: no realistic source hits it (operator-run paid leaves pass a single flag); promotion evidence would be a caller that emits duplicates.
- Nit: `capture_command` omits `--units`, matching the pre-change constant. Deferred: the criterion names the limit argument only; a consumer needing the units would promote it.
