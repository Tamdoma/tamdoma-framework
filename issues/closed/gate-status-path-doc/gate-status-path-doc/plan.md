# Plan: gate-status-path-doc

Base: `2bc76891e7d9e7f35cdfd7e91bc83cf9bf104fa3`. Source: Tamdoma/tamdoma-framework#727.

## Read first

- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (frontmatter `outputs` lines 20-22, `## Process` step 6 line 43)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:1307-1327` (status handoff: no `output_path`, `log_path` = `<network_root>/08-review/logs/status-report.log.json`)
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts:149` (default `outputPath` = `seo/satellite-network/<network_id>/STATUS.html` = `<network_root>/STATUS.html`)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:5283` (fixture already asserts `<network_root>/STATUS.html`)
- `docs/reference-index.md` (grounding index; no area doc names this path), `learnings/LESSONS.md` (no lesson on this surface)

## Decisions

- D1. The doc is the stale side (design #727 pick 1a). Code, status skill and fixtures stay unchanged.
- D2. The `status_report` output description becomes: `"<network_root>/STATUS.html (status skill default output) plus the status log <network_root>/08-review/logs/status-report.log.json."` Wording is free; the two paths are literal.
- D3. `## Process` step 6 names no path today ("renders the pre-gate STATUS through the status skill's per-network runner"). It stays unchanged. The criterion only constrains paths it states, and the frontmatter carries them.
- D4. No new test (design #727 pick 2). A test that a doc contains a path is a prose pin. Standing dissent C (extend run-fixtures.ts:5283 with the log path) is recorded, not adopted.
- D5. No frontmatter `version` bump. Recent text-only edits of this file kept the version, and no check requires a bump for subroutine prose.
- D6. Recorded only, not changed (design exclusions, map-B F5): the status skill's `log_path` required-vs-optional wording and the fixture chain's `09-network/STATUS.html.log.json` in `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:1396,1416`.

No `Open for the plan:` questions exist in the design. No credentials named; `akrogon status` shows no `Missing:` lines.

## Waves

Serial-solo: one unit, A implements it directly.

- Wave 1, U1. Owns `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` line 22 only. No shared test resource. No prerequisite.

Docs affected: only `rendered-review-verify.md` (agent doc, U1). No human doc names this path (grep of `.claude` and `docs` for `09-network/STATUS` and `status-report.json` matches only line 22 here, plus the unrelated `09-network/account-status-report.json` in dev-cf-domain-purchase).

## Done-criterion 1 proof

- Boundary: the agent-facing doc an operator or agent reads before approving the gate.
- Before: line 22 says `<network_root>/09-network/STATUS.html plus .status-report.json`. After: names `<network_root>/STATUS.html` and `<network_root>/08-review/logs/status-report.log.json`, and the file contains neither `09-network/STATUS.html` nor `.status-report.json`.
- Failure caught: a reader looks in `09-network/` for a STATUS that the gate writes at the network root.
- Observation (the brief's own proof): the reviewing seat reads line 22 against `verify-rendered-review.ts:1309-1327` and `state-types.ts:149`. Supporting command, seconds:
  `grep -nE '09-network/STATUS\.html|\.status-report\.json' .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` exits 1 (no match), and `grep -n 'status-report.log.json' <same file>` matches the `status_report` line.
- Checks: the destination's `cheap` check (`bun run framework:verify:cheap`) passes, minutes. Rerun trigger: any edit to the file.
- No condition (freshness, retry, refusal) applies: the criterion is static text. No model or outside stage, so no recording.
- No test is written, so no red is shown at planning (D4). No test commit precedes the product edit.
