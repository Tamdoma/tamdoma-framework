# MISMATCH 1: criterion-4 condition yields a slug under locked regexes

## Conflicting requirement

Brief criterion 4 and plan D5 / test-case 4: "condition `When uncertain about this page`
(no named skip applies), throws `unparseable-row`", implemented via the rule "any
non-skipped row yielding no slug via the EXISTING list-match and `pages?`/`Homepage`-suffix
extraction → `unparseable-row`" (brief section 4), with "Keep those regexes and `slugify`
unchanged" (criterion 9 / D6).

## Actual code behavior (verified by execution)

In `render-ready-core.ts` the suffix strip is:

```ts
const stripped = condition.replace(/(?:\s+Homepage|\s*pages?)$/, '');
return stripped !== condition && stripped !== '' ? [slugify(stripped)] : [];
```

Running that verbatim on the criterion-4 condition:

```json
{ "condition": "When uncertain about this page",
  "stripped": "When uncertain about this",
  "differs": true,
  "slug": "when-uncertain-about-this" }
```

`\s*pages?$` matches the trailing " page". The row yields a slug, so under the locked
byte-identical regexes it is NOT unparseable and can never throw. Only one of
criterion 4's literal condition or criterion 9's byte-identical regexes can hold.

## Smallest brief corrections (choose one)

- C1 (preferred, zero semantics change): pick a reworded condition that ends in neither
  `page(s)` nor `Homepage` and contains no slug list — e.g. `When unsure`
  (positions-A.md:32 already uses exactly this) or `When uncertain about this`. Both
  produce no slug under the current regexes → `unparseable-row` as intended.
- C2: relax criterion 9/D6 to allow a new near-miss rule (e.g. condition starting with
  `When uncertain` but not exact → `unparseable-row`). Larger: adds a rule the brief's
  "yielding no slug" wording does not sanction and changes reader behavior for any
  reworded condition ending in "page".

No commits made; worktree untouched pending revised brief.
