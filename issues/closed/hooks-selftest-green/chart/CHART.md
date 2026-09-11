# Chart: hooks-selftest-green

## Destination
`bun run hooks:selftest` exits 0 on main, so it can move from `advisory` to `checks` in `issues/config.yaml` and `hooks:verify:core` is green again.

## Decisions So Far
- [vocabulary snapshot refresh](decisions/vocabulary-snapshot-refresh.md): refresh the reviewed sweep list in test-input-manifest-vocabulary.ts to include the font-setup `project_path` binding.
- [info-gathering actor source of truth](decisions/info-gathering-actor.md): restore `actor: user`; the phase is user-owned, the system only sometimes acts in it.
- [batch-writer dispatch contract](decisions/batch-writer-dispatch-contract.md): keep the blueprint declaration, exempt batch-route phases from the authored-dispatch test.
- [selftest promotion mechanics](decisions/selftest-promotion.md): the fix leaf moves hooks:selftest into `checks` as a named entry.

## Open Decisions
None.

## Not Yet Specified
- The delegation mechanism for the "sometimes the system" case in info-gathering (the transcription report's write-block complaint). Not needed to make the suite green; the report's other two complaints sit in hooks-reports-import.

## Out Of Scope
- The Bash-classifier and browser-policy complaints in user-phase-agent-transcription.md. Separate hooks defects, carried by hooks-reports-import.
- Changing gate semantics (delegable flag) unless the actor decision selects the revert path.

## Territory map
See slots/map-merged.md and slots/map-rebuttal-B.md.

Handed off 2026-09-12
