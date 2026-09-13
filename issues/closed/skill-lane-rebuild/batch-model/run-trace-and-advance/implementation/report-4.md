# Report 4: Analytics collector successor

All criteria verified.

## Changed files and reasons

- `.claude/workflow/scripts/collect-analytics.sh` (new, executable) — copy of `issues/history/learnings-2026-09-08/analytics/collect-analytics.sh` with:
  - `PROJ_SLUG` from `TAMDOMA_ANALYTICS_PROJECT` else cwd slugified (`pwd | sed 's/[^a-zA-Z0-9]/-/g'`); hardcoded D&R slug removed.
  - `OUT` defaults to script dir, overridable via `TAMDOMA_ANALYTICS_OUT`.
  - `agent-runs.tsv` gains trailing `subroutines_read` (jq count of Read tool_use with `/subroutines/` in `input.file_path`) and `handoff` (label value, else transcript-wide `grep -o 'handoffs/[^ "\\]*\.json'` fallback, else `(no handoff)`).
  - `summary.md` per-run table gains `subroutines_read` column; orchestrator row padded with two empty trailing fields.

## Tests run

- `bash -n .claude/workflow/scripts/collect-analytics.sh` → SYNTAX_OK.
- Fixture: `/tmp/claude-1000/fixture-slug/sess/tasks/{x,y}.output` (x = user msg with `handoffs/foo.json` + one Read into `/subroutines/`; y = no handoff in user msg, `handoffs/bar.json` only in assistant text). Ran with `TAMDOMA_ANALYTICS_PROJECT=fixture-slug TAMDOMA_ANALYTICS_OUT=/tmp/analytics-out`. Resulting rows:

```
x	foo	2026-09-12T10:00:00Z	2026-09-12T10:00:06Z	0.1	1	1	10	0	0	5	10	0	2	1	foo
y	(no handoff)	2026-09-12T10:01:00Z	2026-09-12T10:01:05Z	0.1	1	0	20	0	0	7	20	0	0	0	bar
```

Row x: `subroutines_read=1`, `handoff=foo`. Row y: fallback recovered `handoff=bar` despite `label=(no handoff)` — no row emits `(no handoff)` when a handoff path appears anywhere in the transcript. summary.md table shows the new column. Fixture deleted after the run.

- `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify` → 34 passed, 0 failed; contracts: ok (pre-existing warnings in test-audit-backlink-portfolio subroutines, unrelated).

## Known limitations

- `PAGES_DIR` still derives from `$OUT/../../..`; with a tmp `TAMDOMA_ANALYTICS_OUT` the pages line reports 0. Harmless for fixture runs.
- `subroutines_read` counts only `Read` tool calls, not other tools that might touch `/subroutines/` paths (per spec).

## Unverified criteria

None.
