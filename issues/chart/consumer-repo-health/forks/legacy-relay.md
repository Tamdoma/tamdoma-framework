# Old relay files

## Question
Q1: Limit the relay rule to files in the shipped release tree, add an explicit operator migration step, or adopt a proven retired-file set?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L09: issues/closed/update-ownership/file-ownership/design.md:11,98.

## Findings
- A recommends limiting the rule to the release tree; B C25-Q1 recommends an explicit operator step.
- Round 24 exchange (2026-10-06, batched with sibling forks): A view consumer-repo-health/slots/round24-A.md, B blind round consumer-repo-health/slots/round24-B.md, merged consumer-repo-health/slots/round24-merged.md (rebuttal applied), rebuttal consumer-repo-health/slots/round24-rebuttal-B.md. Recommend 1a release-owned scope with migration findings, 2a offer-data-extraction-prep route, 3a explicit apply-change routes with the targeted bundles retired; hook-test-budget moot (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 24 Q1: 1a.

Reason (operator, recommended option): the self-test fails only on what the framework ships, and consumer leftovers become migration notes without deleting anything.

- The repo-tree selftest's blocking verdict covers only files the installed release owns, read through the updater's own owned-set reader (one exported function, reused). Today it walks the whole consumer tree (default-browser-policy.ts:382-408, browser-policy.ts:665-669, default-browser-policy.test.ts:23-27).
- Relay references in other consumer files are reported as migration findings with path and connector replacement, not failures.
- The framework source repo (no marker) and fixtures keep scanning with explicit identities. A missing release identity is a named error, never an empty pass.
- Other scanner rules and MCP checks stay. The updater's owned set and marker adoption are unchanged (file-ownership/design.md:11,90-100). Nothing is deleted.
- Done criteria: unchanged legacy doc, changed consumer doc, a current release file with a relay reference (fails), missing release metadata (named error), ordinary marker-bearing retirement.

Foreclosed: operator migration step as the gate (1b); proven retired-file set (1c); automatic purge; retiring the relay rule alone.
