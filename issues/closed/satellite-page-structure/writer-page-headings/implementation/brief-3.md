# Implementation brief 3 — recorder grant/cost/revision meta + README (plan D7, criterion 4 spine prep)

## 1. Goal

`record-satellite-write-stage.ts` writes the new meta fields so the next satellite recapture (a later unit, not yours) produces meta that satisfies the committed spine tests (commit 578bda1): literal `grant`, `total_cost_usd` from the result file, `session_ids`, and a 40-hex `source_revision`. README records the spine-recording convention.

## 2. Acceptance criteria

- `bun test ./.claude/workflow/scripts/record-satellite-write-stage.test.ts` stays green (existing recorder tests).
- `git diff origin/main...HEAD` on your lane adds `grant`, `total_cost_usd`, `session_ids`, `source_revision` handling in the recorder and one README paragraph.

## 3. Read-first list

- `.claude/workflow/scripts/record-satellite-write-stage.ts` — `RecordingMeta` interface (~line 62), the `claude` call and `transcript.jsonl` copy (~line 260), `meta` write (~line 270).
- `.claude/workflow/scripts/session-trace.ts` — `result` block at line 199: `runDir + '/result-' + sid + '.json'` carries `total_cost_usd`; the transcript JSONL's `run_id` field carries the session id.
- `.claude/hooks/tests/client-voice-spine.test.ts` — `RecordingMeta` extension and the `(d2)`/`(f)` tests (~line 500) for the exact expected values.
- `.claude/hooks/tests/fixtures/client-voice-spine/README.md` — append the paragraph.
- `.claude/workflow/scripts/record-satellite-write-stage.test.ts` — existing recorder test expectations.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/record-satellite-write-stage.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/README.md`. Nothing else.

Recorder changes:
- `RecordingMeta` gains `grant: string`, `total_cost_usd: number`, `session_ids: string[]`, `source_revision: string`.
- After each `claude` run, read `runDir + '/result-' + run_id + '.json'` (same pattern as `session-trace.ts:199`), parse JSON, collect `total_cost_usd`; sum over all sessions into `total_cost_usd` and collect `session_ids` from the transcript lines' `run_id` (the script already greps `run_id` for the transcript copy — reuse that list).
- `grant` is the literal `'2026-10-21 operator grant, satellite-page-structure writer-page-headings'` — the readiness.yaml grant this leaf's recapture runs under. Source: leaf `readiness.yaml`.
- `source_revision`: `git rev-parse HEAD` at record time, trimmed 40-hex (use `execFileSync('git', ['rev-parse', 'HEAD'])`).
- README append: a paragraph stating the satellite lane's `recorded/` is a spine recording made under the readiness grant named in `meta.json`'s `grant`, with `source_revision` pinning the recorder's repo revision and `total_cost_usd`/`session_ids` summarizing the paid runs; regenerating it uses the same two commands and reuses the stage-5 captured `source/` unchanged.
- Write/edit no test — the spine tests are locked; a red planned test after correct code is a mismatch returned to A.

## 5. Do-not, reasons and exceptions

- Do not run the actual `claude` capture or `record-satellite-write-stage.ts` main — it spends the grant; the capture unit (wave 3) does that.
- Do not touch the satellite lane's `recorded/` or `source/` — your unit changes machinery only; wave 3 records the data.
- Do not touch `review-plants.ts`, `capture-review.ts`, `assemble-page.ts`, or test files.
- Do not read or print `.env` — none needed here.
- Reasons and exceptions restated: conflicting requirements or red planned tests return a mismatch with evidence to A, never a scope change or test edit.

## 6. Ordered steps

1. Read the recorder's meta path and `session-trace.ts` result block; add the interface fields and the post-run collection (criterion: meta fields populated).
2. `bun install --frozen-lockfile --backend=copyfile` if needed, run the section-7 command; keep existing recorder tests green.
3. Append the README paragraph.
4. Commit on the detached HEAD: `feat: satellite-write recorder writes grant, cost, session and revision meta` and return the commit id.

Advisory size: 2 files, under 16 turns.

## 7. Commands

- `bun test ./.claude/workflow/scripts/record-satellite-write-stage.test.ts` — the unit's targeted proof.

## 8. Done-when, evidence and report

Commit id returned, section-7 command green with pasted tail output, report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
