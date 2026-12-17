# Apply Change

## Purpose

Merge one office's targeted-run entries into the existing `phrases.yaml`, leaving every other office, geo row and page as it was.

## Procedure

1. Merge in place, adding `--head-terms <run>/head-terms.yaml` when this request supplied `inputs.head_terms`:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/merge-office.ts" --phrases <deliverable_dir>/phrases.yaml --office <office> --entries <run>/phrases.yaml [--head-terms <run>/head-terms.yaml]
```

2. Exit 0 merges in one of two modes, chosen by `--head-terms`:
   - With the flag: only the services named in `head-terms.yaml` change, namely their head term, volume, unsure, pinned, city phrase and `city/<city>/<service>` page query. Everything else comes from the base file.
   - Without the flag: the office entry, its geo rows and its `city/<city>` and `city/<city>/*` pages are replaced from the run. The run already read the pins from `overrides.yaml`. Pins and `main_keyword` terms are in the search language, as `phrases.yaml` `language_code` records.
3. Office order never changes. Stdout prints `merged <office>`, one `office total: <office> <total>` line per office and `hub not recomputed: <page>` lines. Copy the `office total:` and `hub not recomputed:` lines whole into the execution log.
4. Exit 1 leaves `<deliverable_dir>/phrases.yaml` unchanged. Return `HALT: <CODE>: <detail>` with the stderr line copied unchanged.

## Output

Return `phrases_path: <deliverable_dir>/phrases.yaml` in place of the run file.
