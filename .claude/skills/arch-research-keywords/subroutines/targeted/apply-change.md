# Apply Change

## Purpose

Merge one office's targeted-run entries into the existing `phrases.yaml`, leaving every other office, geo row and page as it was.

## Procedure

1. Merge in place:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/merge-office.ts" --phrases <deliverable_dir>/phrases.yaml --office <office> --entries <run>/phrases.yaml
```

2. Exit 0 merges in one of two modes, chosen by the script:
   - Pinned mode, when `<run>/phrases.yaml` has services marked `pinned`: only those services' head term, volume, unsure, pinned, city phrase and `city/<city>/<slug>` page query change. Everything else comes from the base file.
   - Replace mode, otherwise: the office entry, its geo rows and its `city/<city>` and `city/<city>/*` pages are replaced. Base services marked `pinned` keep their pin.
3. Office order never changes. Stdout prints `merged <office>`, one `office total: <office> <total>` line per office and `hub not recomputed: <page>` lines. Copy the `office total:` and `hub not recomputed:` lines whole into the execution log.
4. Exit 1 leaves `<deliverable_dir>/phrases.yaml` unchanged. Return `HALT: <CODE>: <detail>` with the stderr line copied unchanged.

## Output

Return `phrases_path: <deliverable_dir>/phrases.yaml` in place of the run file.
