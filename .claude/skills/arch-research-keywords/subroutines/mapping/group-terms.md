# Group Terms

## Purpose

Assign each candidate term to the one offering a searcher typing it wants, or mark it unfit, so the head term of each offering comes from its own group. On the local route, also mark the terms a searcher types to hire a provider.

## Procedure

1. Read `<run>/plan.yaml` (offerings with `service`, `name` and `record_phrase`) and `<run>/candidates.yaml` (`terms`).
2. Write `<run>/groups.yaml`:

```yaml
assignments:
  <service>: [<term>, ...]
unfit:
  - term: <term>
    reason: <short reason>
provider:
  <service>: [<term>, ...]
```

3. Grouping rules:
   - Every term in `candidates.yaml` appears exactly once, in one group or in `unfit`.
   - Keys are `plan.yaml` `offerings[].service` values. Add no term and no key.
   - Each offering's `record_phrase` sits in its own offering's group.
   - Put a term in the group of the one offering a searcher typing it wants. Never merge offerings.
   - Put informational terms, terms for another kind of business, brand terms and off-topic terms in `unfit` with a short reason.
   - Local route: `provider` is required, and `{}` is allowed. Under each service, list the grouped terms a searcher types to hire a provider for that offering, such as "ant exterminator", not "how to get rid of ants". Every marked term sits in that service's own group. A service may have none. The script adds the office city phrase and any pinned term itself, so never add them here.
   - National and e-commerce routes: write no `provider` key.

Local example:

```yaml
assignments:
  ants: [ant exterminator, ant control, carpenter ants]
unfit:
  - term: how to get rid of ants
    reason: informational
provider:
  ants: [ant exterminator, ant control]
```

4. Check the grouping:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/check-groups.ts" --plan <run>/plan.yaml --candidates <run>/candidates.yaml --groups <run>/groups.yaml
```

5. Exit 0 prints `ok`. Exit 1 prints `GROUPS_INVALID: <term or key> ...`. Fix the named terms in `groups.yaml` and rerun the check, within the repair rule at `/.claude/skills/_shared/common-boilerplate.md#halt-protocol`. Record each round in the log.

## Output

`<run>/groups.yaml` with the check printing `ok`.
