---
name: fixture-extension-proof
version: "1.0.0"
type: blueprint
workspace_package: global
workspace_scope: global
artifact_root: fixture-extension-proof/
planning_root: .spec/workspaces/global/
phases:
  - name: fixture-setup
    skill: manual
    checkpoint: false
  - name: fixture-final-check
    skill: test-verify
    checkpoint: false
    subroutines:
      - verify/render-coverage
extension_points:
  - after_phase: fixture-setup
    extension_ids:
      - fixture-extension-proof
---

# Fixture Extension Proof

A minimal global fixture blueprint that exists only to exercise the extension
mechanism. It offers one attach point after `fixture-setup` and one downstream
`test-verify` phase, `fixture-final-check`, that the `fixture-extension-proof`
extension contributes into. It ships no production content and is never selected
for real project work; its sole job is to make the extension registry verifiable
end to end under `bun run framework:verify`.

## Phase Contracts

The only producer-to-consumer boundary that matters for this fixture is internal
to the attached extension and is classified in
`.claude/extensions/fixture-extension-proof/extension.md`. This blueprint
declares no blocking cross-phase contract of its own.

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|
| fixture-setup | Baseline attach-point phase; produces no framework-owned artifact a later phase blocks on. |
| fixture-final-check | Verification phase whose producer/consumer boundary is owned by the attached extension coverage table, not a blueprint blocking contract. |
