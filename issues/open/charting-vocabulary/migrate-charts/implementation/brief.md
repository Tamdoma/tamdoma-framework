# Implementation brief: migrate-charts

## 1. Goal

Migrate every chart folder in this repo to the new vocabulary on disk, per plan decisions D1–D7. One unit of work: rename `decisions/` → `forks/`, rewrite the five headings, rewrite `](decisions/` links. Nothing else changes.

## 2. Acceptance criteria

1. `find issues/chart issues/closed -type d -name decisions` prints nothing.
2. `grep -rlE "^## (Decisions So Far|Open Decisions|Not Yet Specified|Out Of Scope|Resolution)" issues/chart issues/closed/*/chart` prints nothing.
3. `akrogon status --charts` prints the `TAKEN`/`FOG` header and lists the same 8 live charts with counts matching the plan D1 snapshot (drift rule: `handoff-contract-gaps` legitimately moved 0/0→6/6 on main; any other difference needs a `git log` explanation).
4. `git diff` changed lines are only `## ` headings or `](decisions/`→`](forks/` links; all touched paths are under `issues/chart/` or `issues/closed/*/chart/`.

## 3. Read-first

- `issues/open/charting-vocabulary/migrate-charts/plan.md` (registered checkout) — decisions and verification.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- One example pair to copy exactly: `issues/chart/client-review-integrations/CHART.md` and `issues/chart/client-review-integrations/decisions/grouping.md`.

## 4. Change list and needed interfaces

- `git mv decisions forks` in all 12 directories matching `issues/chart/*/decisions` and `issues/closed/*/chart/decisions`.
- In all 12 `CHART.md` files: `## Decisions So Far` → `## Forks taken`, `## Open Decisions` → `## Forks open`, `## Not Yet Specified` → `## Fog`, `## Out Of Scope` → `## Off route`; every `](decisions/` → `](forks/`.
- In all 66 `forks/*.md` files (post-rename paths): `## Resolution` → `## Taken`; the single `## Resolution (partial)` in `issues/closed/skill-lane-rebuild/chart/decisions/route-source.md` → `## Taken (partial)`.

## 5. Do-not, reasons and exceptions

- Do not touch INTAKE.md, `slots/`, `## Destination`, `## Territory map`, `Handed off <date>` lines, or any body text — the design requires bodies byte-identical; bare `decisions/` prose references stay verbatim.
- Do not create, delete, or reorder files; do not commit — B commits after checks.
- Do not edit anything outside `issues/chart/` and `issues/closed/*/chart/` — criterion 4.
- If a file's actual content contradicts this brief (e.g. a heading variant not listed), return a mismatch with evidence instead of improvising; the exception is a revised brief from B.

Restated: bodies stay byte-identical, scope stays under the two chart roots, no commits, contradictions come back as mismatches.

## 6. Ordered steps

1. `git mv decisions forks` in each of the 12 directories (criterion 1).
2. Rewrite the 12 CHART.md files (criteria 2, 4).
3. Rewrite the 66 fork files (criterion 2).
4. Run the criterion 1 and 2 commands; paste output.

Advisory size: ~79 files, under 40 turns. Mechanical rewrites; a single `sed` pass per pattern is acceptable and preferred over per-file edits.

## 7. Commands

`AKROGON_BASE=d873a5e8b bun run hooks:parity && bun run contracts:verify` — run once after the edits. (Configured changed-tests command; this leaf changes no code, so it is expected green.)

## 8. Done-when, evidence and report

All four criteria verified with pasted command output. `akrogon status --charts` after-capture pasted in full. Limitations explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
