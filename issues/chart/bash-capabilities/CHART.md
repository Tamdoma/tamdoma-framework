# Chart: bash-capabilities

## Destination
Framework-prescribed operations (blepsis evidence output, Lens upload/resolve, read-only text tools) run with no framework Bash PreToolUse enforcement. Write/Edit/Skill hooks and Bash permission settings are unchanged, and the session lease refresh stays as a non-blocking observer.

## Handoff tree

Destination repo: framework. Leaves are written prerequisites first, state.yaml last.

- Issue `bash-capabilities` (sources #137, #146, #147, #133):
  - `bash-guard-removal`, blocked-by none

## Sources

- #137, #146, #147: this chart's intake.
- #133 (hook-test budget): moved here from consumer-repo-health. Its slow test spawns the Bash adapter this leaf deletes, so `bash-guard-removal` is its completion owner ([hook-test budget](../consumer-repo-health/forks/hook-test-budget.md)). The original report text stays in [consumer-repo-health intake](../consumer-repo-health/INTAKE.md).
- #131's Bash half (`spec-bash-write-unresolved`) is delivered by this leaf, but #131 completes with placeholder-scope.

## Forks taken
- [How sanctioned operations pass the guard](forks/operation-capability.md): framework Bash PreToolUse enforcement removed entirely, Write/Edit/Skill hooks and Bash permission settings unchanged, lease refresh kept as a non-blocking observer (21, 21b 1c).
- [Lens staging location](forks/lens-staging.md): staging stays in the deliverable folder, fork closed (21b 2a).

## Open forks
None.

## Fog
None.

## Off route
- General python / node -e / heredoc trust (B X09).
- Old browser-core entry point restoration (B X08).
Handed off 2026-10-07
