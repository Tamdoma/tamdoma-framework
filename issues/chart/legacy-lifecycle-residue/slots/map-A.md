# Map A: legacy-lifecycle-residue

## 1. Seed verification against live tree

| report | claim | live tree 2026-09-12 |
|---|---|---|
| self-test-flake-issue-master-watchdog.md | `issues/.scripts/issue-master-watchdog.ts` flakes under gate load | file does not exist; deleted in 9cc65bf3a. Nothing to fix. |
| reference-index-rows-lost-in-branch-rebuild.md | three test rows missing from `.claude/docs/reference-index.md` lines 91-92 | `.claude/docs/reference-index.md` does not exist. Index moved to `docs/reference-index.md` (one line per area, no per-file rows). `audit-reference-index-drift.ts` still exists, now reads `grounding.index`, self-test green. The row shape the report asks for no longer exists. |
| stylesheet-invariant-plan-self-description-drift.md | three stale lines in a merged plan under `issues/open/anonymizer-pipeline-integrity/...` | folder does not exist. The old lifecycle's plan artifacts were removed in the akrogon migration. |

## 2. Material forks

- **F1 Disposition per report.** Drop all three vs keep any. Recommend: drop all three. Every named surface is gone or reshaped so the expected behavior cannot be stated against the current tree.
- **F2 Wider `issues/.scripts` residue.** 42 files remain (lifecycle.ts, merge-branch.ts, quality.ts, audit-reference-index-drift.ts, own package.json and node_modules). `package.json` still wires `docs:audit-drift`, `quality:maintainer`, and `framework:verify:core` runs `bun issues/.scripts/lifecycle.ts --self-test`. `docs/reference-index.md` still names `issues/.scripts/lifecycle.ts` as the issues-lifecycle entry point. This is not in the three reports. Recommend: record as new operator intake for its own chart, not this one, so this chart closes clean and the removal gets its own grill (which scripts still serve, whether akrogon replaced quality:maintainer, whether hooks tests import them: `.claude/hooks/tests/test-merge-docs-scripts.ts` does).

## 3. Practitioner questions and pitfalls

- Does dropping need a written record? Yes: CHART.md Out Of Scope with reasons, so a later import does not re-drain these legacy paths (provenance dedupe keys on the path).
- Pitfall: treating the drift-audit report as evidence the audit script is dead. It is not; self-test passes and it targets the new index.
- Pitfall: deleting the legacy `issues/open/*.md` source files. Shapes say keep source files unchanged.

## 4. Proposed disposition

Drop. No handoff. Record F2 as a separate chart seed (`legacy-scripts-removal`) with the inspected wiring above, drained on its own turn.
