# Area Reads

## Purpose

Plan one Google read per page head term of a national brand or store, with no place, in the `phrases.yaml` search language (`hl` from its `language_code`).

## Procedure

1. The run folder `<run>` is `outputs.deliverable_dir`. Later subroutines use it.
2. Run:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/plan-reads.ts" --phrases <phrases_path> --kind area --run <run>
```

3. Exit 0 writes `<run>/reads-plan.yaml`. Stdout line 1 is `planned <n> saved <n> to-read <n> unread <n>`. Write that line to the execution log at `outputs.log_path` now, before the first search. The `to-read` and `unread` lines that follow go in the log with it.
4. Exit 1 prints `plan-reads: <CODE>: <detail>` and writes nothing. Return `HALT: <CODE>: <detail>` with the code and detail copied unchanged. `ROUTE_MISMATCH` means the phrases file does not fit an area plan. A `phrases.yaml` without a language stops with `FIELD_INVALID` saying to rerun full keyword research. `LANGUAGE_MISMATCH` means `<run>` already holds a reads plan in another Google language: use another competition folder. Never write a plan file yourself.

## Output

`<run>/reads-plan.yaml` and the plan lines in the log.
