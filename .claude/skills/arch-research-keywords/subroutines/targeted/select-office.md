# Select Office

## Purpose

Plan a local keyword run limited to one office, in its own run folder, so the existing `phrases.yaml` stays untouched until the merge. Accepted head terms in `inputs.head_terms` are pinned for that office in `<deliverable_dir>/overrides.yaml`.

## Procedure

1. A missing `inputs.office` is `HALT: MISSING_INPUT: office`.
2. The run folder `<run>` is `<deliverable_dir>/targeted/<office>/`, where `<deliverable_dir>` is `outputs.deliverable_dir` and `<office>` is `inputs.office`. Later subroutines use it.
3. When `inputs.head_terms` is given, write it verbatim to `<run>/head-terms.yaml`.
4. Copy every file of `<deliverable_dir>/answers/` into `<run>/answers/` without overwriting a file already there. Do this on every targeted run, so each saved task is reused at $0. Run it from the project root, with each folder's leading `/` removed (`<rel deliverable_dir>`, `<rel run>`):

```bash
cd "$(git rev-parse --show-toplevel)" && mkdir -p <rel run>/answers && cp -n <rel deliverable_dir>/answers/* <rel run>/answers/
```

5. An office run uses the full run's language: `plan-keywords.ts` reads `<deliverable_dir>/language.yaml` beside `phrases.yaml` and `overrides.yaml`, and this route writes no `language.yaml` of its own. Run, always passing `--overrides <deliverable_dir>/overrides.yaml` (the base deliverable path, never the run folder), and adding `--head-terms <run>/head-terms.yaml` only when this request supplies `inputs.head_terms`:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/plan-keywords.ts" --business <business_data_path> --route local --serp-list <serp_list> --ads-list <ads_list> --out <run> --office <office> --overrides <deliverable_dir>/overrides.yaml [--head-terms <run>/head-terms.yaml]
```

6. Exit 0 writes `<run>/plan.yaml` and `<run>/ideas-tasks.json` for that office only. With `--head-terms`, it first writes the pins into `<deliverable_dir>/overrides.yaml`. Stdout line 1 is `area: <name> <code>`. Write that line to the execution log at `outputs.log_path` now, before any paid call, so the operator sees the chosen area first. A pinned term joins no volume task, so it makes no paid call.
7. Exit 1 prints `plan-keywords: <CODE>: <detail>` and writes nothing, so `overrides.yaml` and `plan.yaml` stay unchanged. Return `HALT: <CODE>: <detail>` with the code and detail copied unchanged. For `MISSING_BUSINESS_DATA` and `PLACE_NOT_IN_LIST` the orchestrator's halt runbook adds the missing records through `admin-add-business-records` and reruns this phase. `OVERRIDE_STALE` (a pin names a service or office that no longer exists) and `ENTRIES_INVALID` halt the same way. `KEYWORD_REFUSED` (a text DataForSEO would reject, every refused text listed by its record) also halts to the operator, who renames the record. Never write a business record or a plan file yourself.

   If `FIELD_INVALID` names missing `main_keywords` in the existing `phrases.yaml`, run the full local keyword research route to rebuild it before retrying this targeted run. A `phrases.yaml` without a language stops the same way, saying to rerun full keyword research.

## Output

`<run>/plan.yaml`, `<run>/ideas-tasks.json`, `<deliverable_dir>/overrides.yaml` when `inputs.head_terms` is given, and the area line in the log.
