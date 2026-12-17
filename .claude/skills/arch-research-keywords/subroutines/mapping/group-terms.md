# Group Terms

## Purpose

Assign each candidate term to the one offering a searcher typing it wants, or mark it unfit, so the head term of each offering comes from its own group. On the local route, also mark the terms a searcher types to hire a provider.

## Procedure

When `<run>/plan.yaml` holds `homepage_only: true`, this step is skipped: no grouping runs, no `groups.yaml` is written and no check runs. Continue to `output/write-phrases`.

1. Read `<run>/plan.yaml` (offerings with `service`, `name` and `record_phrase`) and `<run>/candidates.yaml` (`terms`).
2. When `<run>/groups.yaml` already exists, run the step-5 check command on it. When it prints `ok`, keep the file unchanged and skip the grouping. Otherwise group and write as follows.
3. Write `<run>/groups.yaml`:

```yaml
assignments:
  <service>: [<term>, ...]
unfit:
  - term: <term>
    reason: <short reason>
provider:
  <service>: [<term>, ...]
```

4. Grouping rules:
   - Every term in `candidates.yaml` appears exactly once, in one group or in `unfit`.
   - Keys are `plan.yaml` `offerings[].service` values. Add no term and no key.
   - Each offering's `record_phrase` sits in its own offering's group.
   - Put a term in the group of the one offering a searcher typing it wants. Never merge offerings.
   - Put informational terms, terms for another kind of business, brand terms and off-topic terms in `unfit` with a short reason.
   - Local route: `provider` is required, and `{}` is allowed. Under each service, list the grouped terms a searcher types to hire a provider for that offering, best first. Take the trade's provider words (such as "exterminator" or "plumber") from the business records. Mark a term only when it passes all four tests:
     - T1: it names a provider of this trade, or says one of the search language's own words for "company", "service" or "near me" (the `words` entries in `language.yaml`). A trade's own job name counts only with a service or near-me word.
     - T2: it names the whole service, with no subtype and no wider trade.
     - T3: it has no extra word, such as "best", "cheap", "24 hour" or a place in the home or yard.
     - T4: it uses normal words in normal order, with no word repeated.
     A term that fails a test stays in its group with its volume and is not marked. Every marked term sits in that service's own group. A service may have none. The script adds the office city phrase and any pinned term itself, so never add them here.
   - National and e-commerce routes: write no `provider` key.

Local example (the example stays English), for a plumbing business with a `drain-cleaning` offering:

```yaml
assignments:
  drain-cleaning: [drain cleaning service, drain cleaning company, drain cleaning, plumber near me, 24 hour drain cleaning service, drain cleaning drain service]
unfit:
  - term: how to unclog a drain
    reason: informational
provider:
  drain-cleaning: [drain cleaning service, drain cleaning company]
```

The grouped terms left unmarked each fail one test:

- "drain cleaning" fails T1: a job name without "service" or "near me".
- "plumber near me" fails T2: it names the wider trade, not drain cleaning.
- "24 hour drain cleaning service" fails T3: "24 hour" is an extra word.
- "drain cleaning drain service" fails T4: "drain" is repeated.

5. Check the grouping:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/check-groups.ts" --plan <run>/plan.yaml --candidates <run>/candidates.yaml --groups <run>/groups.yaml
```

6. Exit 0 prints `ok`. Exit 1 prints `GROUPS_INVALID: <term or key> ...`. Fix the named terms in `groups.yaml` and rerun the check, within the repair rule at `/.claude/skills/_shared/common-boilerplate.md#halt-protocol`. Record each round in the log.

## Output

`<run>/groups.yaml` with the check printing `ok`. In homepage-only mode: no `groups.yaml`.
