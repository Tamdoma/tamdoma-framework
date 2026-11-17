# Write Report

## Purpose

Build `report.yaml` from the saved reads and write the execution log.

## Procedure

1. Build the report:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/report-reads.ts" --run <run>
```

2. Exit 0 writes `<run>/report.yaml`. Stdout prints the counts, one `skipped <page>: <n>` line per page with skipped reads, and the `stop: ...` line.
3. Write the execution log at `outputs.log_path`:
   - Frontmatter: `skill: arch-extract-competition-data`. With no stop and no `skipped` line, `result: DONE` and `coverage: complete`. Otherwise `result: PARTIAL` and `coverage: { residue: [<one "skipped <page>: <n>" entry per skipped line>] }`.
   - Body: the plan lines, the DONE or STOP line, and the `report-reads.ts` stdout copied whole.
   - At a stop, add one line naming the `targeted` route as the operator's rerun once the CAPTCHA is cleared in Chrome. It resumes in the same run folder and keeps every saved read.
4. Exit 1 prints `report-reads: <CODE>: <detail>`. Return `HALT: <CODE>: <detail>` with the code and detail copied unchanged.

## Output

Return `competition_report_path: <run>/report.yaml`.
