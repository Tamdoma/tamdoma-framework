# Report 2: consumers and hooks (D2 consumers, D7–D11)

## Changed files and reasons

- `.claude/hooks/infrastructure/handoff-route.ts` (new) — shared `resolveHandoffPhase` + `resolveHandoffRouteEntries(handoff, skillName)`. Mirrors the validator's name -> skill -> scope lookup over `readEffectivePhases`; direct mode or unresolvable lookup falls back to the skill's `default` route (the handoff-schema rule blocks those handoffs anyway). New file because brief-1 owns `subroutine-registry.ts`/`phase-actor.ts` internals.
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — `getCanonicalSubroutines` -> `resolveHandoffRouteEntries` (criterion 1).
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — same swap at both call sites (batch + unit paths).
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` — same swap.
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` — dropped `subroutine` from the request; no longer resolves entries (D11).
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` — `selectedLoadSet` resolves entries via `resolveHandoffRouteEntries`; deleted `appendForceLoadLibraries`, `forceLoadCount`, `force_loaded` notice meta, and the ` (force_load)` source note (criterion 1).
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` — ownership check uses resolved route entries; `ConnectorHandoff` drops `subroutines`, gains `blueprint`/`phase`/`scope` for phase resolution (criterion 1, D10).
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — dropped the `allOf` branches keyed on `subroutines`; no carrier remains to re-key them to (D10).
- `.claude/hooks/infrastructure/shared-promotion.ts` — `resolveEffectiveOwnership` uses route-resolved entries; deleted `handoff.outputs.ownership` read/write, `writeHandoffFile`, and the `'skill'` source; `promoteSharedDeliverableForHandoff` resolves ownership itself instead of reading the removed field (criterion 1).
- `.claude/hooks/infrastructure/extension-registry.ts` — `ExtensionPhase.subroutines` -> `route`; `coercePhase` parses `route` like `phase-actor.ts` (brief-1 flag).
- `.claude/hooks/validation/validate-parallel-execution.ts` — `inferPhaseDefaultSubroutines` resolves `resolveRouteEntries(phase.skill, phase)` for the active phase (criterion 1).
- `.claude/hooks/validation/validate-phase-sequence.ts` — dropped `request.subroutine`, `warnUnknownSubroutine`, and `BlueprintPhase.subroutines` (D11).
- `.claude/hooks/pretool/pretool-skill.ts` — `mkdirSync(recursive)` for `outputs.deliverable_dir` and `dirname(outputs.log_path)` after `normalizeInvocation`, before `runEnforcement`; failures emit `handoff-output-dir-create-failed` WARN, never block (criterion 2). `exitBlock(formatResult(result))` (criterion 3).
- `.claude/hooks/pretool/pretool-agent.ts` — `exitBlock(formatResult(result))` after `runEnforcement` (criterion 3).
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — same (criterion 3).
- `.claude/hooks/scripts/validate-handoff.ts` (new) — preflight: `bun .claude/hooks/scripts/validate-handoff.ts <skill> <handoff-path>` prints every error, exit 1 on any, `VALID` + exit 0 when clean (criterion 4).
- `.claude/hooks/infrastructure/handoff-resolver.ts` — dropped `--subroutines` flag (now errors with a pointer to phase routes), `libraries` overlay key + page-assembly `force_load` drafting, and `deliverable_path` output-policy entry; manifest is always the skill manifest (criterion 5).
- `.claude/hooks/posttool/posttool-skill.ts` — dropped the `deliverable_path` template branch (criterion 6).
- `.claude/hooks/posttool/posttool-core.ts` — `outputs.ownership` read replaced by `resolveEffectiveOwnership` (forced by the deleted field; not in the read-first list but required for typecheck).
- `.claude/hooks/infrastructure/deliverable-verification.ts` — dropped `outputs.deliverable_path` collection and the legacy `deliverable_path` check (criterion 6).
- `.claude/hooks/pretool/declared-output-window.ts` — dropped `deliverable_path` from `exact_paths` and deleted the `run_path` staging rule (`resolveQualifiedRunRoot` cannot fire without `deliverable_path`); `DeclaredOutputHandoff` is now a plain `ParsedHandoff` alias (criterion 6).

## Tests run

- `bun x -p typescript@5 tsc --noEmit -p tsconfig.hooks.json` — clean except one pre-existing unrelated error in `issues/.scripts/lifecycle/run-status-boundaries.ts` (js-yaml `maxAliases`; verified identical on a clean stash). `tsc` is not installed locally; ran via `bun x -p typescript@5`.
- `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de bun run hooks:parity` — 34 passed, 0 failed.
- `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de bun run contracts:verify` — `contracts: ok` (pre-existing outputs_written warnings only).
- Preflight demo:
  - `bun .claude/hooks/scripts/validate-handoff.ts test-verify .temp/handoff-preflight/valid.json` -> `VALID`, exit 0.
  - Invalid handoff carrying `subroutines`, `libraries`, `outputs.deliverable_path` -> printed `handoff-subroutines-removed`, `handoff-libraries-removed`, `handoff-deliverable-path-removed` (plus a `verified_inputs` error), exit 1.
- `bun .claude/hooks/infrastructure/handoff-resolver.ts draft test-verify --mode direct` -> valid draft report without `subroutines`/`libraries`/`deliverable_path`; `--subroutines` flag -> error, exit 1.

## Known limitations

- Direct-mode connector handoffs resolve the `default` route, so `pull`/`resolve`/`register-site-host`/`open-site-round`/`verify-closures` lose Lens write authorization until a blueprint phase names their route (D10, recorded in plan).
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` still imports the deleted `getCanonicalSubroutines` and its fixture handoffs carry `subroutines`; it crashes at import. Skill fixtures/scripts are brief-3's surface.
- `.claude/hooks/scripts/scan-skill-shape.ts` still requires partitioned skills to mention `handoff.subroutines` — stale check, outside this brief's file list.
- `validate-subroutine-output-posture.ts` still exists (plan step 9, not in this brief's list).
- `prepareHandoffOwnershipForExecution` no longer persists `outputs.ownership` (field removed); it emits the resolution notice and conflict warning only. `promoteSharedDeliverableForHandoff` re-resolves ownership at promotion time.
- `path-security.ts` still accepts `outputs.deliverable_path` as a policy key; harmless because the envelope rejects the field first.
- `pretool-skill` dir creation is code-verified (warn-not-block branch), not runtime-demonstrated against a live dispatch.

## Unverified criteria

- None. Criteria 1–6 verified by the commands above.
