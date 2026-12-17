# City Reads

## Purpose

Plan one Google read per page head term of a local business, each at its office place, in the `phrases.yaml` search language (`hl` from its `language_code`). Each planned read carries the office's `city_names` for the footer location check. The plan takes the main office's home read first. Then, office by office, it takes each office's city page and the first `read_services_per_office` services with a `city/<city>/<service>` page in `phrases.yaml`. Only office service pages past that cap are listed as `service_limit`. A service hub page with no matching planned read is listed as `hub_term`.

## Procedure

1. The run folder `<run>` is `outputs.deliverable_dir`. Later subroutines use it.
2. Run:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/plan-reads.ts" --phrases <phrases_path> --kind city --run <run>
```

3. Exit 0 writes `<run>/reads-plan.yaml`. Stdout line 1 is `planned <n> saved <n> to-read <n> unread <n>`. Write that line to the execution log at `outputs.log_path` now, before the first search. The `to-read` and `unread` lines that follow go in the log with it.
4. Exit 1 prints `plan-reads: <CODE>: <detail>` and writes nothing. Return `HALT: <CODE>: <detail>` with the code and detail copied unchanged. `ROUTE_MISMATCH` means the phrases file does not fit a city plan. A `phrases.yaml` without a language stops with `FIELD_INVALID` saying to rerun full keyword research. `LANGUAGE_MISMATCH` means `<run>` already holds a reads plan in another Google language: use another competition folder. Never write a plan file yourself.

## Output

`<run>/reads-plan.yaml` and the plan lines in the log.
