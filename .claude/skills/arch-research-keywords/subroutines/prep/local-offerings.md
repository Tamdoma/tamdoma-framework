# Local Offerings

## Purpose

Plan the keyword run for a local business: offerings from service records, one area per office, geo areas from geo-area records in file order with no Ads resolve, and homepage region candidates. Operator pins in `<deliverable_dir>/overrides.yaml` apply on every full run.

## Procedure

1. The run folder `<run>` is `outputs.deliverable_dir`. Later subroutines use it. `prep/language` already wrote `<run>/language.yaml`.
2. Run:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/plan-keywords.ts" --business <business_data_path> --route local --serp-list <serp_list> --ads-list <ads_list> --out <run> --overrides <deliverable_dir>/overrides.yaml
```

   When the handoff input `homepage_only` is `true`, add `--homepage-only` to this command: `plan.yaml` then holds `homepage_only: true` and `ideas-tasks.json` is `[]`.

   An absent `overrides.yaml` means no pins. Every override file requires `pins`, with head-term pins under `pins.<service>.<office>`. Use `pins: {}` when there are no head-term pins. This example pins the main keyword for `bees`.

   ```yaml
   pins: {}
   main_keyword:
     bees: bee removal
   office_pages: [bees, ants]
   ```

   `office_pages` is an optional list of the services that get office pages (`city/<city>/<service>`) in every office city; absent means every service, `[]` means none, and every service keeps its hub page either way.

3. Exit 0 writes `<run>/plan.yaml` and `<run>/ideas-tasks.json` (`[]` in homepage-only mode). Stdout line 1 is `area: <name> <code>`. Write that line to the execution log at `outputs.log_path` now, before any paid call, so the operator sees the chosen area first.
4. Exit 1 prints `plan-keywords: <CODE>: <detail>` and writes nothing. Return `HALT: <CODE>: <detail>` with the code and detail copied unchanged. For `MISSING_BUSINESS_DATA` and `PLACE_NOT_IN_LIST` the orchestrator's halt runbook adds the missing records through `admin-add-business-records` and reruns this phase. For `OVERRIDE_STALE` a pin names a service or office that no longer exists, or an `office_pages` entry names no plan offering, and the halt goes to the operator, who edits or deletes that entry in `<deliverable_dir>/overrides.yaml`. `OFFICE_PAGES_REFUSED` (a repeated entry, or a list on a one-office-city business) and `MAIN_KEYWORD_REFUSED` (a `main_keyword` pin holding "near me" or an office city) halt to the operator the same way. `KEYWORD_REFUSED` (a text DataForSEO would reject, every refused text listed by its record) also halts to the operator, who renames the record. `WORDS_INVALID` names every text with no `words` entry or an empty one in `language.yaml`, or two offerings sharing a key or first phrase: fill in or fix `language.yaml` and rerun this plan step at no cost. `LANGUAGE_MISMATCH` means the folder's `phrases.yaml` is in another language: use a new run folder. `pins` and `main_keyword` in `overrides.yaml` are written in the search language. Never write a business record or a plan file yourself.

## Output

`<run>/plan.yaml`, `<run>/ideas-tasks.json`, and the area line in the log.
