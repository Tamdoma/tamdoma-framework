# Worker report — U3+U4 attempt-bound termination readers

Commit: 45e61a79cefea34359d2dd31378fc93200a49653 (detached HEAD)
Message: feat(hooks): bind advance-phase termination reads to the confirmed attempt

## Changed files and reasons

- .claude/workflow/scripts/advance-phase.ts — both reads of `state.termination_records?.[entry.key]` routed through `terminationForAttempt(state, entry.key, entry.record)` (recordExcusedByProof return; checkManifestRule zero-unit unfinished branch); added `terminationForAttempt` to the hook-state import block.
- .claude/hooks/AREA.md — one bullet under `## Key files` after the `agent_lifecycle` bullet: termination records bind to `{session_id, opened_at, tool_use_id}`, all readers go through `terminationForAttempt`, a pre-binding record matches only an attempt opened before it was written. File is 38 lines (≤40).

## Tests run

- `akrogon run-check --name u3-bound-reads -- bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts`
  → `check u3-bound-reads: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-u3-bound-reads-1793713958451-3638604.log` — 119 pass, 0 fail. Both new tests green.
- `akrogon run-check --name u3-typecheck -- bun run hooks:typecheck`
  → `check u3-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/stale-dispatch-close/dead-session-close/implementation/check-u3-typecheck-1793713963290-3638797.log` — clean.

## Known limitations

None known.

## Unverified criteria

None. All four acceptance criteria verified: both reads attempt-bound, import resolves, AREA.md line placed, new tests plus full file green.
