# Save Local Facts

## Purpose

Check the draft facts file and save it to the business folder in one Write, so the earlier file stays whole until the new one is complete.

## Procedure

1. Run the check on the draft:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-local-facts.ts" <draft path>
```

2. Exit 1 prints `check-local-facts: <CODE>: <detail>` on stderr. Fix the draft at the named field and rerun until the check exits 0. Fix by correcting the entry from its source or dropping it. Never invent a fact, excerpt, URL or date to pass the check.
3. When the check cannot pass, or the run is stopped, leave `voc/research.md` and the earlier `facts/local.md` untouched and reply `AREA_FACTS_FAILED <reason>`.
4. Exit 0 prints `usable`, then `NO_AREA_FACTS <place>` lines. Copy the checked draft to `<business_data_path>/facts/local.md` with ONE Write tool call. Never use Bash or Edit for this file.
5. Record `facts_finished`.

## Output

Return the saved path and the reply lines: `NO_AREA_FACTS <place>` for each place without an entry and `OWNER_CONFLICT <place> <subject>` for each `conflicts` row.
