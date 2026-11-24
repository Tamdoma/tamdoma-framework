# Write Phrases

## Purpose

Build `phrases.yaml` from the plan, candidates, groups and saved answers, and write the execution log.

## Procedure

1. Build the file:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/build-phrases.ts" --plan <run>/plan.yaml --candidates <run>/candidates.yaml --groups <run>/groups.yaml --answers <run>/answers --out <run>
```

2. Exit 0 writes `<run>/phrases.yaml`. Stdout shows `homepage:` and `pages:`, one `region pick:` line when market regions exist, and lines that start with `unfit:`.
   Exit 1 `MAIN_KEYWORD_MISSING` writes nothing. Return `HALT: MAIN_KEYWORD_MISSING: <detail>` to the operator. The operator sets `main_keyword.<service>` in `<deliverable_dir>/overrides.yaml` using the [overrides example](../prep/local-offerings.md#procedure), including `pins: {}` if there are no head-term pins. Then rerun keyword research from the plan step.
3. Write the execution log at `outputs.log_path`:
   - Frontmatter: `skill: arch-research-keywords`, `result: DONE`, `coverage: complete`.
   - Body: the area line, the DataForSEO cost lines, and the `build-phrases.ts` stdout copied whole (the region pick line and unfit terms with reasons).

## Output

Return `phrases_path: <run>/phrases.yaml`.
