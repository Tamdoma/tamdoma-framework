# Sub-brief 4: Analytics collector successor

## 1. Goal

Plan D5: `.claude/workflow/scripts/collect-analytics.sh` — a successor to the history collector that emits `subroutines_read` and `handoff` columns per run.

## 2. Acceptance criteria

1. `.claude/workflow/scripts/collect-analytics.sh` exists, is executable, and is a copy of `issues/history/learnings-2026-09-08/analytics/collect-analytics.sh` with the changes below.
2. `PROJ_SLUG` resolves from `TAMDOMA_ANALYTICS_PROJECT` env var when set, else from the current working directory path slugified the same way (`-home-ivan-...` form); the hardcoded D&R slug is gone. `OUT` defaults to the script's own directory, overridable via `TAMDOMA_ANALYTICS_OUT`.
3. `agent-runs.tsv` gains two trailing columns: `subroutines_read` — count of Read `tool_use` entries in the run transcript whose `input.file_path` contains `/subroutines/`; and `handoff` — the handoff id (path minus `handoffs/` prefix and `.json` suffix) taken from the first user message, falling back to a transcript-wide grep for `handoffs/[^ ]*\.json` before emitting `(no handoff)`. No row shows `(no handoff)` when a handoff path appears anywhere in the transcript.
4. `summary.md`'s per-run table gains the `subroutines_read` column.
5. Verified: run the script against a small fixture transcript directory (a fake `tasks/*.output` JSONL with one Read call into `/subroutines/` and one handoff path) and show the row carries `subroutines_read=1` and the handoff id. Fixture lives under `.claude/hooks/tests/fixtures/runs/` or a tmp dir — do not commit throwaway fixtures under `issues/`.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/batch-model/run-trace-and-advance/plan.md` (D5)
- `issues/history/learnings-2026-09-08/analytics/collect-analytics.sh` — the file to copy
- `.claude/workflow/scripts/shared-utils.ts` — only if a shared helper is genuinely needed; the script is bash
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- New: `.claude/workflow/scripts/collect-analytics.sh`
- The transcript JSONL shape: lines with `.type=="assistant"` carry `.message.content[]` `tool_use` entries with `.name` and `.input.file_path`; `.type=="user"` carries `.message.content` (string or array of `{text}`). Reuse the existing jq/awk pairing in the source script.

## 5. Do-not

- Do not edit the history original — it is a dated artifact.
- Do not rewrite the script's architecture (jq + awk pipeline stays); only the slug/out parameterization and the two columns change.
- Do not add the script to package.json scripts — it is run on demand.
- Do not commit anything under `issues/`.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B. Restated: scope and interfaces are fixed unless B revises this brief.

## 6. Ordered steps

1. Copy the script, parameterize `PROJ_SLUG`/`OUT`.
2. Add `subroutines_read` (extend the existing per-run awk/jq pass counting Read calls with `/subroutines/` in `file_path`).
3. Add `handoff` column with transcript-wide fallback.
4. Update `summary.md` table.
5. Build a minimal fixture transcript, run, paste the resulting row.

Advisory: 1 file + fixture, under 15 turns.

## 7. Commands

`bash .claude/workflow/scripts/collect-analytics.sh` against the fixture (with `TAMDOMA_ANALYTICS_PROJECT`/`TAMDOMA_ANALYTICS_OUT` set)
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc`

## 8. Done-when, evidence and report

All criteria verified with pasted command output and the fixture row.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
