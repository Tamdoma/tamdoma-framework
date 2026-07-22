# Position

The planning decision is implementable, but the implementation brief is still a scaffold rather than an execution contract. Implementation synthesis should therefore turn the approved three-part decision into three independently green slices: establish the worker-readable library carrier, migrate the internal spawn vocabulary atomically from `Task` to `Agent`, then collapse the remaining prose and run the sentinel probe. This order preserves the current injection path until the replacement carrier is proven and keeps the broad rename from obscuring carrier failures.

The existing library rule already assembles one marked `injectionBlock`, rejects library read failures, and returns the enriched prompt through `updatedInput`; it is the correct owner for publishing the same block to a sidecar rather than introducing a second library loader. [`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (`rule.run`)] The side effect is intentionally early: library injection runs at priority 22 while spawn admission runs at priority 40, so a later refusal can leave a staged sidecar that a deterministic retry overwrites. [`.claude/hooks/infrastructure/enforcement/engine.ts` (`RULE_PRIORITIES`)]

The implementation must also account for one contract omitted by the scaffold: a `SubagentStart` adapter cannot use the shared typed output helper until `HookEventName` includes that event. The generic stdin reader and `writeHookSpecificOutput` already provide the adapter pattern, so this requires a narrow type extension and one event adapter, not a new hook framework. [`.claude/hooks/types/index.ts` (`HookEventName`)] [`.claude/hooks/infrastructure/hook-logger.ts` (`readHookStdinJsonResult`, `writeHookSpecificOutput`)]

# Recommended Direction

## 1. Establish the P0 carrier before renaming the lane

Extend the existing library-injection rule so that, only when it has assembled an injection block, it derives `<handoff>.libraries.md` from the resolved `.json` handoff path and atomically publishes the exact marked block before returning `updatedInput`. Reuse the repository-aware path resolver rather than constructing an absolute path independently; handoff parsing already uses that resolver and returns the resolved handoff location. [`.claude/hooks/infrastructure/handoff.ts` (`parseHandoffFile`)] [`.claude/hooks/infrastructure/paths.ts` (`resolveRepoPathField`)]

Use a unique temporary sibling followed by rename. The hook-state writer demonstrates the repository's write-then-rename pattern, but its fixed temporary name is protected by a lock; sidecar publication has no equivalent lock and must avoid collisions between parallel writers. [`.claude/hooks/infrastructure/hook-state-core.ts` (`persistHookStateUnlocked`, `writeHookState`)] Publication failure should block with the handoff path, sidecar path, and underlying error, and `updatedInput` should only be emitted after publication succeeds. Do not add cleanup, stale-file detection, existence guards, correlation state, or a second injection implementation.

Add the narrow `.libraries.md` handoff-sibling allowance to the runtime write policy while leaving unrelated handoff markdown denied. The current runtime pattern admits handoff `.json` files only, and the write-lane test already exercises handoff mutation boundaries. [`.claude/hooks/validation/validate-spec-path.ts` (`buildRuntimePatterns`)] [`.claude/hooks/tests/test-write-lane-reachability.ts`]

Add one `SubagentStart` adapter that emits the approved constant conditional-read instruction through `additionalContext`, extend `HookEventName`, and register the event in settings. Current settings register `Task` and `Agent` only under the pre/post-tool lanes and contain no `SubagentStart` registration. [`.claude/settings.json` (`hooks.PreToolUse`, `hooks.PostToolUse`)] Keep the identical instruction in the ordinary and parallel spawn prompts and make the startup ownership rule normative in the skill-shape contract. [`.claude/workflow/orchestrator/invoke-contract.md` (`Minimum prompt contract`)] [`.claude/workflow/orchestrator/parallel.md` (`Spawn Pattern`)] [`.claude/workflow/skill-shape-contract.md` (`SKILL.md Ownership Contract`)]

## 2. Perform one atomic internal `Task` to `Agent` migration

After the carrier tests pass, change normalization to preserve `Agent` as the canonical internal tool and update every enforcement rule, diagnostic, adapter, fixture, direct test call, settings matcher, package script, checksum entry, and reference-index row in the same slice. Normalization currently rewrites `Agent` to `Task`, and the dedicated regression test explicitly locks that old behavior. [`.claude/hooks/infrastructure/enforcement/normalize.ts` (`normalizeInvocation`)] [`.claude/hooks/tests/test-normalize-agent-canonicalization.ts`]

Rename `pretool-task.ts` and `posttool-task.ts` to their `agent` equivalents rather than leaving compatibility wrappers. Both adapters currently accept either external name and carry `Task`-named diagnostics, while settings points both matcher blocks at those task-named files. [`.claude/hooks/pretool/pretool-task.ts` (`main`)] [`.claude/hooks/posttool/posttool-task.ts` (`main`)] [`.claude/settings.json` (`hooks.PreToolUse`, `hooks.PostToolUse`)] Regenerate checksums through the existing generator after the file moves instead of hand-editing hashes. [`.claude/hooks/checksums.json`] [`.claude/hooks/scripts/generate-checksums.ts`]

Treat the vocabulary sweep as a bounded migration, not a general cleanup. The reference index and framework vocabulary docs currently describe the `Agent`-to-`Task` internal normalization, matching live code today; those entries must move with the implementation so docs do not retain a false contract. [`.claude/docs/reference-index.md` (`Hooks`)] [`.claude/docs/llm-context.md` (`Key Rules`)] [`.claude/docs/framework-overview.md` (`Hook Infrastructure`)]

## 3. Collapse prose and verify the full runtime path

Once code and tests use `Agent`, keep one historical rename note in the invoke contract, remove repeated compatibility parentheticals elsewhere, document why native `Skill` `context: fork` still does not replace the Agent envelope, and record the version-stamped sentinel probe/re-probe protocol. The orchestrator currently states that the spawn envelope remains load-bearing because PreToolUse injects libraries through `updatedInput`. [`.claude/workflow/orchestrator.md` (`Runtime Model`)]

Run focused carrier, normalization, adapter, and write-lane tests after their respective slices; then run `bun run hooks:typecheck`, `bun run hooks:verify`, the bounded surviving-`Task` audit, and the end-to-end sentinel probe. The package already exposes the typecheck and full verification commands and includes the current normalization and library suites in hook self-tests. [`package.json` (`scripts.hooks:typecheck`, `scripts.hooks:verify`, `scripts.hooks:selftest`)]

# Risks

1. **Parallel temporary-file collision.** Copying the hook-state writer's fixed temporary filename without its lock could make concurrent sidecar writes interfere. Use a unique temporary sibling and verify deterministic replacement of the final sidecar. [`.claude/hooks/infrastructure/hook-state-core.ts` (`persistHookStateUnlocked`)]
2. **Direct-test fixtures bypass runtime invariants.** Existing library tests construct invocations without a handoff path, so carrier tests must supply real sandboxed handoff paths rather than weakening production behavior to preserve synthetic fixtures. [`.claude/hooks/tests/test-library-injection.ts`] [`.claude/hooks/tests/test-library-injection-regressions.ts`]
3. **Partially migrated string contracts.** Matcher names, fixture paths, package scripts, generated checksums, diagnostics, and documentation can continue to pass locally while retaining `Task`. The atomic rename slice needs both focused tests and a bounded repository audit before it is considered green. [`.claude/settings.json`] [`.claude/hooks/checksums.json`] [`package.json`]
4. **Event-type drift.** Registering `SubagentStart` without extending the shared event union would either fail typecheck or tempt an untyped output path. Keep the adapter on the existing typed helper and add a focused JSON-output test. [`.claude/hooks/types/index.ts` (`HookEventName`)] [`.claude/hooks/infrastructure/hook-logger.ts` (`writeHookSpecificOutput`)]
5. **Expected bounded staging.** Since carrier publication precedes spawn-gate refusal, an unsuccessful attempt can leave a sidecar. Acceptance must test and document overwrite-on-retry rather than claiming cleanup that the chosen design does not provide. [`.claude/hooks/infrastructure/enforcement/engine.ts` (`RULE_PRIORITIES`)]

# Simpler Alternative

Keep the implementation deliberately local: one sidecar-publication helper inside the existing library rule, one constant `SubagentStart` adapter using the shared logger/output primitives, one narrow write-policy extension, and one mechanical canonical-name migration. Do not create a sidecar service, worker-correlation store, cleanup hook, compatibility alias, or parallel normalization path. This is the lowest-net-complexity route because the current enforcement engine, handoff resolver, path resolver, output helper, and checksum generator already own the necessary extension points. [`.claude/hooks/infrastructure/enforcement/engine.ts` (`runEnforcementEngine`)] [`.claude/hooks/infrastructure/handoff.ts` (`parseHandoffFile`)] [`.claude/hooks/infrastructure/paths.ts` (`resolveRepoPathField`)] [`.claude/hooks/infrastructure/hook-logger.ts` (`writeHookSpecificOutput`)] [`.claude/hooks/scripts/generate-checksums.ts`]

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis into the three ordered, independently green slices above; preserve the approved planning decisions and explicit no-cleanup boundary.
- [ ] Add exact-block sidecar publication to `library-injection.ts` with repository-aware path resolution, a unique temporary sibling, atomic rename, structured blocking failure, and `updatedInput` emitted only after success.
- [ ] Update library tests to use sandboxed handoff paths and cover exact content, no-library/no-marker behavior, overwrite retry, publication failure, and later-gate bounded staging.
- [ ] Admit only handoff-sibling `*.libraries.md` writes and add positive plus unrelated-markdown negative write-lane tests.
- [ ] Add and register the typed `SubagentStart` adapter; assert its exact `additionalContext` payload and one-line hook JSON output.
- [ ] Put the same conditional instruction in ordinary spawn, parallel spawn, and the normative startup contract; verify exact-string parity.
- [ ] Run the sentinel end-to-end carrier probe before starting the canonical-name migration.
- [ ] Flip normalization and all enforcement ownership from `Task` to `Agent` in one slice; rename adapters, fixtures, tests, scripts, settings entries, diagnostics, and checksum paths together.
- [ ] Regenerate checksums and update the reference-index row plus vocabulary docs in the same migration.
- [ ] Audit surviving `Task` references and permit only the single historical rename statement or intentional negative-test fixtures.
- [ ] Collapse repeated prose, document the native-fork limitation, and add the version-stamped probe/re-probe protocol.
- [ ] Run focused suites after each slice, then `bun run hooks:typecheck`, `bun run hooks:verify`, the bounded vocabulary audit, and the final end-to-end probe.

## Rebuttal Addendum

Claude's three-commit sequence, event-named `subagentstart/` placement, Workstream 1 checksum update, explicit `hooks:selftest` path migration, and fresh-session rollout note all fit the repository and should be adopted. The position also correctly keeps sidecar publication local to `library-injection.ts` rather than importing hook-state locking or creating a second carrier abstraction.

Two recommendations need correction before synthesis.

First, the proposed extra "non-empty block but no `.json` handoff path" branch in `library-injection.ts` duplicates an earlier enforced boundary and is unreachable for normalized Agent/Task input. `normalizeInvocation` sets `skillName` only from a parsed handoff; text-only detection is stored separately in `skillNameFromText`, while the library rule returns when `skillName` is absent before it assembles an injection block. [`.claude/hooks/infrastructure/enforcement/normalize.ts` (`normalizeInvocation`, `isFrameworkSkill`)] [`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (`rule.run`)] More importantly, the priority-20 handoff-schema rule already blocks a text-detected framework skill with no handoff path, and the engine stops the pipeline on that block before priority-22 library injection runs. [`.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (`rule.run`)] [`.claude/hooks/infrastructure/enforcement/engine.ts` (`RULE_PRIORITIES`, `mergeRuleResult`, `runEnforcement`)] The implementation should test that existing `handoff-required` boundary and trust it inside library injection; a synthetic direct-rule fixture with `skillName` populated but no handoff path would encode a state the normalizer cannot produce. Keep publication failure fail-closed, but do not add the redundant carrier-target guard.

Second, the shared output helper is not PreToolUse-shaped. `writeHookSpecificOutput` accepts a typed event name and an `additionalContext` payload, and the generic stdin reader tolerates hook inputs without tool fields; `UserPromptSubmit` already uses both primitives for `additionalContext`. [`.claude/hooks/infrastructure/hook-logger.ts` (`readHookStdinJsonResult`, `writeHookSpecificOutput`)] [`.claude/hooks/userprompt/userprompt-controls.ts` (`rejectInvalidInput`, `handleCompactBoundary`)] The new adapter should therefore extend `HookEventName` with `SubagentStart` and reuse the shared serializer rather than hand-writing a parallel hook-protocol JSON shape. [`.claude/hooks/types/index.ts` (`HookEventName`, `HookSpecificOutput`)] Keeping the script small is correct; duplicating protocol serialization is not required to achieve that.

One omission should also become explicit: the temporary sidecar name must be unique per writer. The existing fixed temp name is safe only because `writeHookState` takes a lock around `persistHookStateUnlocked`; the sidecar helper will have no such lock, and library injection precedes duplicate-handoff refusal, so concurrent attempts can target the same sidecar. [`.claude/hooks/infrastructure/hook-state-core.ts` (`persistHookStateUnlocked`, `writeHookState`)] [`.claude/hooks/infrastructure/enforcement/engine.ts` (`RULE_PRIORITIES`)] Use a unique temp sibling, then rename over the deterministic final path, and compare the sidecar bytes to the marked `injectionBlock` extracted from `updatedInput.prompt`—not to the entire updated prompt.

Finally, retain the planning brief's full isolation matrix rather than reducing it to a resolver-only pin: sidecar presence must leave handoff extraction, duplicate-ID admission, and parked-handoff digest verification unchanged. The existing resume contract has explicit parked-handoff digest mismatch coverage, so adding a sibling-presence case there is a direct regression pin rather than speculative test expansion. [`.claude/hooks/tests/test-handoff-extraction.ts`] [`.claude/hooks/tests/test-spawn-gate-rule.ts`] [`.claude/hooks/tests/test-resume-state-contract.ts` (`blocks parked handoff digest mismatch`)]

With those corrections, Claude's commit plan and my position converge: Commit A proves one exact sidecar block plus typed hybrid discovery, Commit B performs the canonical-name migration atomically, and Commit C collapses prose and records the versioned runtime probe.

## Addendum Log

- 2026-07-22: Scaffold created at import.
- 2026-07-22: Added Codex's independent implementation position from the approved planning decision and live hook surfaces.
- 2026-07-22: Added Codex rebuttal round 1; accepted Claude's commit structure and corrected the redundant no-handoff guard, protocol-helper duplication, temp-file collision risk, and narrowed isolation coverage.
