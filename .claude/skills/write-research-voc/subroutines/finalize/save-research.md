# Save Research

## Purpose

Check the draft research file and save it to the business folder in one Write, so the old file stays whole until the new one is complete.

## Procedure

1. Run the check on the draft:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <draft path>
```

2. Exit 1 prints `check-voc-research: <CODE>: <detail>` on stderr. Fix the draft at the named field and rerun until the check exits 0. Fix by correcting the record from its source or dropping the entry. Never invent a quote, URL or reason to pass the check.
3. Exit 0 prints `usable` or `empty`. Record it as the check result.
4. Copy the checked draft to `<business_data_path>/voc/research.md` with ONE Write tool call. Never use Bash or Edit for this file.
5. When the result is `empty`, note for the execution log that writing will stop for the operator because no customer words were found.

## Output

Return the saved path and the check result (`usable` or `empty`).
