# Group Terms

## Purpose

Assign each candidate term to the one offering a searcher typing it wants, or mark it unfit, so the head term of each offering comes from its own group.

## Procedure

1. Read `<run>/plan.yaml` (offerings with `slug`, `name` and `record_phrase`) and `<run>/candidates.yaml` (`terms`).
2. Write `<run>/groups.yaml`:

```yaml
assignments:
  <offering slug>: [<term>, ...]
unfit:
  - term: <term>
    reason: <short reason>
```

3. Grouping rules:
   - Every term in `candidates.yaml` appears exactly once, in one group or in `unfit`.
   - Keys are `plan.yaml` offering slugs. Add no term and no key.
   - Each offering's `record_phrase` sits in its own offering's group.
   - Put a term in the group of the one offering a searcher typing it wants. Never merge offerings.
   - Put informational terms, terms for another kind of business, brand terms and off-topic terms in `unfit` with a short reason.
4. Check the grouping:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/check-groups.ts" --plan <run>/plan.yaml --candidates <run>/candidates.yaml --groups <run>/groups.yaml
```

5. Exit 0 prints `ok`. Exit 1 prints `GROUPS_INVALID: <term> ...`. Fix the named terms in `groups.yaml` and rerun the check, within the repair rule at `/.claude/skills/_shared/common-boilerplate.md#halt-protocol`. Record each round in the log.

## Output

`<run>/groups.yaml` with the check printing `ok`.
