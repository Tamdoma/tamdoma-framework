# Browser Pack Review

This document defines how a real browser pack earns trust after it
exists. The machine-checkable layer ends at "candidate"; promotion to
`verified` and later deprecation are reviewer disciplines.

## Purpose

Use this guide when reviewing a pack under `.claude/browser-packs/`.
The goal is to separate "schema-valid and runnable" from "trusted
enough to recommend broadly".

## Evidence Categories

- Repeat runs: the author or a reviewer reruns the pack on fresh pages or
  dates and records whether selectors, inputs, and outputs still behave.
- Non-author signoff: someone other than the pack author reads the pack,
  the captured run, and the docs, then records a go/no-go judgment.
- Live smoke proof: at least one reviewer reruns the pack close to the
  review date and confirms the expected outputs still appear.
- Operator-observed soak: the pack is used in normal work long enough to
  see whether DOM rot, rate limits, or approval-boundary confusion show up.

## Signoffs Convention

Each pack keeps an append-only `## Signoffs` section in its `pack.md`.
Each entry should record:

- reviewer name
- date
- decision (`promote`, `hold`, or `deprecate`)
- evidence seen
- short notes about selectors, safety, and output quality

Worked example:

```markdown
## Signoffs

- 2026-04-24 - reviewer: codex - decision: hold - evidence: 2 reruns + 1 smoke
  - Notes: selectors still passed, but one rerun hit a captcha interstitial.
```

## Reviewer Checklist Lenses

- Safety: does the pack stay on the documented side of its approval
  boundary, and is that boundary obvious in `pack.md`?
- Selector stability: do the selectors still match the target pages, or
  is the pack already showing DOM-rot brittleness?
- Input typing: are declared inputs genuinely threaded into `with:` via
  literal values or `{ input: "<name>" }` references, with no cosmetic
  inputs or hidden required state?
- Consequential-action boundary: if the pack does something with real
  user impact, is there a downstream `checkpoint: true` phase and clear
  prose explaining what requires operator approval?
- Duplication check: has an overlapping skill-local subroutine or older
  pack become redundant enough that the framework should consolidate?

## Credential Boundary

Issue 09 reserves `{ secret_env }` as the only credential-binding shape
that may eventually appear inside `with:`. Reviewers should enforce four
things:

- No literal credentials in `pack.yaml`, `pack.md`, blueprints, recipes,
  overrides, or run manifests.
- Ordinary pack `inputs[]` stay business-data only; credentials do not
  come through a special input type.
- Any future credential-bearing field must be explicitly allowlisted by
  op and field name before a pack may use `{ secret_env }`.
- Approval review stays tied to consequential action, not to
  authentication alone. A future auth-bearing pack still needs the same
  checkpoint analysis as any other consequential workflow.

Until the first allowlist entry ships, every `{ secret_env }` usage is a
review failure because the validator rejects it everywhere.

## Request-Interception Boundary

Issue 10 reserves a contract-only request-mutation surface. Use
[Browser Pack Interception](browser-pack-interception.md) as the
detailed review reference. In this reviewer guide, the important rule is
simple: if a pack declares interception intent, verify that it stays on
the documented contract-only side of that guide rather than assuming a
live runtime exists yet.

## Deprecation Protocol

Flip `status:` to `deprecated` when the pack is still useful as history
or a migration aid, but reviewers no longer want fresh callers to depend
on it. Record:

- why it was deprecated
- what replaced it, if anything
- whether the breakage is selector drift, policy drift, or architectural drift
- the review date and reviewer

Deprecated packs stay callable, but invocation should emit the
`pack.deprecated` warning so operators see the risk immediately.

## Starting Default Counts

These are operator-policy defaults, not immutable rules:

- two successful reruns
- one non-author signoff
- one live smoke-green rerun
- one soak window long enough to surface ordinary drift

Teams may tune these counts later, but every promotion discussion should
state the bar explicitly instead of treating `verified` as a vibe.
