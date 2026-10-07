# Design: release-owned-scan

## Binding decisions, verbatim

### Standing lens (all forks carry it)
Standing lens (operator 2026-10-06, composition-contract chart fork shape-acceptance Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

### From consumer-repo-health chart fork legacy-relay, Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 24 Q1: 1a.

Reason (operator, recommended option): the self-test fails only on what the framework ships, and consumer leftovers become migration notes without deleting anything.

- The repo-tree selftest's blocking verdict covers only files the installed release owns, read through the updater's own owned-set reader (one exported function, reused). Today it walks the whole consumer tree (default-browser-policy.ts:382-408, browser-policy.ts:665-669, default-browser-policy.test.ts:23-27).
- Relay references in other consumer files are reported as migration findings with path and connector replacement, not failures.
- The framework source repo (no marker) and fixtures keep scanning with explicit identities. A missing release identity is a named error, never an empty pass.
- Other scanner rules and MCP checks stay. The updater's owned set and marker adoption are unchanged (file-ownership/design.md:11,90-100). Nothing is deleted.
- Done criteria: unchanged legacy doc, changed consumer doc, a current release file with a relay reference (fails), missing release metadata (named error), ordinary marker-bearing retirement.

Foreclosed: operator migration step as the gate (1b); proven retired-file set (1c); automatic purge; retiring the relay rule alone.

### Off route (consumer-repo-health chart)
- Automatic purge of markerless remnants (B X06).

### Handoff decisions (operator 2026-10-06)
Verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."
- O4a: debate 'no', phase plan.synthesis.
- "none of that for now": no consumer-side run, Stopsol cleanup or live Doctor Lanna confirmation is part of this leaf.

### Explicit exclusions
- consumer-repo-health chart fork hook-test-budget Taken: the slow hook test and #133 are delivered by bash-capabilities/bash-guard-removal, not here.
- The WebFetch unban in `default-browser-policy.ts` belongs to analytics-setup/lookup-tools-webfetch. The Bash command classifier in `browser-policy.ts` belongs to bash-guard-removal. These are file overlaps only.

## Standing design
Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- Cheapest sufficient test: a git-backed consumer fixture with a real marker and release tree, run through the real scan entry point. The updater's own fixture harness (`admin-factory-update/test/fixture-harness.ts`) proves the retirement path still works. No live consumer run: delivery on Doctor Lanna happens later through the operator's normal update and is not a criterion.
- Fail-first: the unchanged-legacy-doc case fails at HEAD (blocking violation) and passes after the change.
- Writer and checker share one rule: the updater and the selftest call the same pure owned-set function, each with its own correct inputs (B). Tests keep their own expected path lists.
- Negative cases: missing release identity (named error), release-owned relay file (fails). Each one ties to a criterion.

## Leaf architecture
- Owned surfaces:
  - `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: extract the owned-set rule at `:266-283` into an exported pure function, and export a separate release loader (B). `planUpdate` calls the pure rule with its own `PlanInput` trees and keeps reading no disk (B).
  - `.claude/hooks/infrastructure/default-browser-policy.ts` and `browser-policy.ts`: scan scope plus the migration-finding kind.
  - `.claude/hooks/tests/default-browser-policy.test.ts` and new consumer fixtures.
- Interface:
  - `ownedPaths({ installed, head, incoming, excluded }) -> Set<string>` (B). Pure. It is the D1 rule unchanged: `(installed ∪ incoming) ∩ (head ∪ incoming)` minus protected paths, with `installed` nullable as in `PlanInput` (`:31`).
  - `planUpdate` calls `ownedPaths` with `PlanInput`'s `installed`, `head`, `incoming` and `excluded` (B). Incoming adoption and retired-path behavior stay as at HEAD.
  - `loadReleaseTrees(root) -> { installed, head, excluded }` (B). The loading boundary, built from the updater's existing `readMarker` (`:190`) and `readTree` (`:210`). A missing or unreadable marker or release tree throws a named `ReleaseIdentityMissing`.
  - The scan calls `ownedPaths` with the loaded trees and an empty `incoming`, so its owned set is the installed release's paths present in the consumer tree, minus protected paths (B).
  - `scanDefaultBrowserPolicy(root, { identity: 'source' | 'consumer' })` returns `violations` (blocking) and `migrationFindings` (path, replacement).
- Not changed: the updater's owned-set rules (D1), marker adoption, other scanner rules, MCP checks, anything in the issue tracker.
- Designed from framework HEAD 09f8b8047.
