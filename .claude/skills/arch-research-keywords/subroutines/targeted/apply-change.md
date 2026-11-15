# Apply Change

## Purpose

Replace one office's entries in the existing `phrases.yaml` with the targeted run's entries, leaving every other office, town and page as it was.

## Procedure

1. Merge in place:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/merge-office.ts" --phrases <deliverable_dir>/phrases.yaml --office <office> --entries <run>/phrases.yaml
```

2. Exit 0 replaces the office's entry, its towns and its city and town pages. Stdout prints `hub not recomputed: <page>` lines. Copy them whole into the execution log.
3. Exit 1 leaves `<deliverable_dir>/phrases.yaml` unchanged. Return `HALT: <CODE>: <detail>` with the stderr line copied unchanged.

## Output

Return `phrases_path: <deliverable_dir>/phrases.yaml` in place of the run file.
