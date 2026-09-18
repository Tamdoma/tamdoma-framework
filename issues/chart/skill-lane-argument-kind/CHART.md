# Chart: skill-lane-argument-kind

## Destination
A user-invocable skill invoked with a positional name or no argument reaches its body and receives that argument, and a handoff dispatch still loads and enforces its handoff. One declared contract per skill, inherited from the template, applied consistently by injection, PreToolUse and PostToolUse. Completion owner: #11, with #6 and #10 as manifestations.

## Forks taken
- [argument-kind-contract](forks/argument-kind-contract.md): frontmatter `argument-kind: positional | handoff`, parsed once at the registry boundary; positional skills drop both `!` blocks and read `$ARGUMENTS` in the body; handoff skills collapse to one strict inject-context call on bare `$ARGUMENTS`; hook classifies before assigning handoffPath.

- [disposition](forks/disposition.md): chart held as context, no leaf; the fixer the operator named owns implementation and verification. #6/#10/#11 close on the fixer's evidence, not on this chart.
- [form-substitution](forks/form-substitution.md): `$ARGUMENTS` substitution on both invocation lanes is the fixer's acceptance test, not a charted measurement.

## Forks open
None.

## Fog
None.

## Off route
- Any leaf from this chart: foreclosed by the operator lock recorded in disposition.md.
- File-existence guard, blanket `|| true`, third `!` echo line, `user-invocable` or `context: fork` as invocation-origin signals: foreclosed by argument-kind-contract.
- Bypassing the whole PreToolUse hook for positional skills: `pretool-skill.ts:108` holds other enforcement, resume-dispatch at `:56` reads workspace state first.
- Consumer-side local guards from #11: consumer work, not framework.
- #12 (`/.spec/schema.md` write gate): same root, own chart at ../spec-write-gate.

## Territory map
See INTAKE.md agent findings, /tmp/915ee1dd-chart/map-merged.md (Chart 1), map-rebuttal-B.md F1-F3/R2, elegant-B.md.

Held 2026-09-15: operator gave the fix to a named fixer directly; no leaf emitted, chart retained as context.
