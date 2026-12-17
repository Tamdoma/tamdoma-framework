# E-commerce Offerings

## Purpose

Plan the keyword run for an e-commerce store: offerings from department records and their categories, and one area from the market records.

## Procedure

1. The run folder `<run>` is `outputs.deliverable_dir`. Later subroutines use it. `prep/language` already wrote `<run>/language.yaml`.
2. Run:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/plan-keywords.ts" --business <business_data_path> --route ecommerce --serp-list <serp_list> --ads-list <ads_list> --out <run>
```

3. Exit 0 writes `<run>/plan.yaml` and `<run>/ideas-tasks.json`. Stdout line 1 is `area: <name> <code>`. Write that line to the execution log at `outputs.log_path` now, before any paid call, so the operator sees the chosen area first.
4. Exit 1 prints `plan-keywords: <CODE>: <detail>` and writes nothing. Return `HALT: <CODE>: <detail>` with the code and detail copied unchanged. For `MISSING_BUSINESS_DATA` and `PLACE_NOT_IN_LIST` the orchestrator's halt runbook adds the missing records through `admin-add-business-records` and reruns this phase. `KEYWORD_REFUSED` (a text DataForSEO would reject, every refused text listed by its record) halts to the operator, who renames the record. `WORDS_INVALID` names every text with no `words` entry or an empty one in `language.yaml`, or two offerings sharing a key or first phrase: fill in or fix `language.yaml` and rerun this plan step at no cost. `LANGUAGE_MISMATCH` means the folder's `phrases.yaml` is in another language: use a new run folder. Never write a business record or a plan file yourself.

## Output

`<run>/plan.yaml`, `<run>/ideas-tasks.json`, and the area line in the log.
