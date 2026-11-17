# Resume Reads

## Purpose

Clear a CAPTCHA stop and plan the reads still missing in the same run folder. The operator solves the CAPTCHA in Chrome by hand and then starts this rerun. This session never solves it. Saved reads are kept and not read again. If a page's head term changed since the stop, its read gets a new id and plans as `to-read`. The old saved file stays in `reads/`, and the plan and report do not use it.

## Procedure

1. The run folder `<run>` is `outputs.deliverable_dir`. Later subroutines use it.
2. Clear the stop:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/clear-stop.ts" --run <run>
```

3. Exit 0 prints `kind: <kind>` and `cleared: <path or none>`. Copy both lines to the execution log at `outputs.log_path`.
4. Plan again with the printed kind:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/plan-reads.ts" --phrases <phrases_path> --kind <kind> --run <run>
```

5. Exit 0 rewrites `<run>/reads-plan.yaml`. Copy stdout line 1 `planned <n> saved <n> to-read <n> unread <n>` and the `to-read` and `unread` lines to the log, before the first search.
6. Exit 1 from either script prints `<script>: <CODE>: <detail>`. Return `HALT: <CODE>: <detail>` with the code and detail copied unchanged.

## Output

`<run>/reads-plan.yaml`, the moved stop file, and the stop and plan lines in the log.
