# Worker report W1-U1: shared rerun-identity pair

## Done-when

All three acceptance criteria hold; one commit on detached HEAD carries only the two owned paths.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-tracking.ts` (+28): static import `getSkillByName` from `./skill-registry`; new exported `effortFailureRerunMatch` and `clearMatchingEffortFailures` placed directly after `listEffortFailures`, with the required shared-rerun-identity comment naming admission and verified-evidence clears as consumers.
- `.claude/hooks/infrastructure/hook-state.ts` (+2): both names added to the `./hook-state-tracking` re-export list between `clearEffortFailure` and `listEffortFailures`.

Commit: `8c987fdc6d584c078127c59e23c27b42634398f1` (detached HEAD), only the two owned paths.

## Predicate semantics as implemented

Exact signature from plan.md. Guards in order:

1. `failure.skill.toLowerCase() !== skill.toLowerCase()` -> false.
2. `failure.phase !== phase` -> false.
3. `getSkillByName(failure.skill.toLowerCase())?.argumentKind !== 'handoff'` -> true (covers positional, null argumentKind, registry-absent; no path comparison).
4. `failure.handoff_path === null` -> true (matches any rerun path).
5. Otherwise `handoffPath !== null && normalizeRepoRelative(handoffPath) === normalizeRepoRelative(failure.handoff_path)`.

Both sides normalized, matching the existing precedent at `verification-gate-failure.ts:138` rather than comparing raw stored text.

`clearMatchingEffortFailures` calls `clearEffortFailure(dispatchId)` first, then iterates `listEffortFailures()` and clears each predicate match through `clearEffortFailure(id)`. The named dispatch is already deleted when the list is read, so no self-guard is needed and every clear still runs the triage-problem/residue cleanup inside `clearEffortFailure`.

## Tests run

- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`
  -> `check u1-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/effort-failure-reruns/effort-rerun-identity/implementation/check-u1-typecheck-1792574375711-3501534.log`
  (`tsc --noEmit -p tsconfig.hooks.json`, exit 0)

No test files touched; no call sites touched.

## Known limitations

- None known. `getSkillByName` reads the cached skill registry; for failures recorded under a skill name absent from the current registry the path arm is skipped per spec.
- A first `run-check` execution ran before the edits landed (tool call not awaited); the cited check ran after the final code was in place and is the authoritative result.

## Unverified criteria

- None. Criterion 1: both symbols exported from tracking and re-exported by the facade (verified by grep and typecheck). Criterion 2: clear path routes every match through `clearEffortFailure`. Criterion 3: typecheck exit 0, check line pasted above.
