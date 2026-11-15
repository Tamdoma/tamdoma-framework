# Select Office

## Purpose

Plan a local keyword run limited to one office, in its own run folder, so the existing `phrases.yaml` stays untouched until the merge.

## Procedure

1. A missing `inputs.office` is `HALT: MISSING_INPUT: office`.
2. The run folder `<run>` is `<deliverable_dir>/targeted/<office>/`, where `<deliverable_dir>` is `outputs.deliverable_dir` and `<office>` is `inputs.office`. Later subroutines use it.
3. Run:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/plan-keywords.ts" --business <business_data_path> --route local --serp-list <serp_list> --ads-list <ads_list> --out <run> --office <office>
```

4. Exit 0 writes `<run>/plan.yaml` and `<run>/ideas-tasks.json` for that office only. Stdout line 1 is `area: <name> <code>`. Write that line to the execution log at `outputs.log_path` now, before any paid call, so the operator sees the chosen area first.
5. Exit 1 prints `plan-keywords: <CODE>: <detail>` and writes nothing. Return `HALT: <CODE>: <detail>` with the code and detail copied unchanged. For `MISSING_BUSINESS_DATA` and `PLACE_NOT_IN_LIST` the orchestrator's halt runbook adds the missing records through `admin-add-business-records` and reruns this phase. Never write a business record or a plan file yourself.

## Output

`<run>/plan.yaml`, `<run>/ideas-tasks.json`, and the area line in the log.
