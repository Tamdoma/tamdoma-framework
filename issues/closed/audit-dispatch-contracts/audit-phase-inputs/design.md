# Design: audit-phase-inputs

## Binding decisions, verbatim

### audit-dispatch-contracts scope (operator 2026-10-12, grouping "1a")
Settled without a fork (A,B): stop declaring the invocation envelope as a required `inputs.handoff` key in the 9 phase subroutines, and use the resolver's existing `[key]` placeholder syntax instead of `<angle>` placeholders. Never regain admission by widening a declared output to `/seo/`.

### run-identity-binding Taken 4 (operator 2026-10-12, "4a")
4a: this chart only removes the nested `inputs.handoff` declaration from technical SEO's four phases (and meta-create-skill's default phase); binding technical SEO's crawl-run folder moves to seo-crawl-evidence. Reason: fastest unblock of both audits. Foreclosed: 4b binding the crawl folder here.

### systemic-structure Taken 2 (operator 2026-10-10, "2a")
2a: skills declare the files they read; contracts-verify pairs every writer output with its readers on one shared schema and fails before merge on a mismatch. Binding: no new registry file; the check reads declarations skills must already make. Foreclosed: 2b central registry, 2c round-trip tests only.

Excluded here: run-identity-binding Taken 1-3 (backlink identity, retry, vocabulary) belong to backlink-run-identity. systemic-structure 3a (recorded fakes) has no outside tool in this leaf.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: criterion 1 is a bug fix, so its admission test is shown failing on the base commit and passing on head. Criterion 2 is new behavior, shown by one deliberate break (a subroutine fixture declaring `handoff`) turning it red. Admission tests call the real handoff validation at its boundary, in `.claude/hooks/tests/`, so the blocking `selftest` check runs them; the contracts rule is proven through the real checker with one deliberate invalid declaration; `contracts` stays the blocking command, not a product criterion (A,B). No new machinery: the existing hook test helpers and temp-directory setup suffice. One rule definition: the contracts rule message names the reason (the envelope is not an input) so a future author sees why.

## Leaf architecture
Owned surfaces: the nine phase subroutine files listed in the brief (frontmatter and any body text naming the envelope as an input) (A,B); the contracts-verify rule under `.claude/workflow/scripts/contracts-verify.ts` or its rule modules; admission tests under `.claude/hooks/tests/`.
Interfaces: each phase keeps reading envelope fields from the handoff it is dispatched with; only the `inputs.required` declaration of `handoff` goes. Any body text that says "Validated handoff-v1 object" as an input is reworded to name the envelope, not an input.
Exclusions: no change to `<angle>` output paths, run identity, or backlink setup behavior (backlink-run-identity); no technical SEO crawl-folder binding (seo-crawl-evidence); no change to the generic validator's substitution or parity logic.
Dependencies: none.
