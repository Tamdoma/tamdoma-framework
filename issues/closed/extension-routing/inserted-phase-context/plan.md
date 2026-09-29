# Plan: inserted-phase-context

Direct synthesis from brief plus locked design (`debate: no`). `inject-context.ts` stops reading raw blueprint phases and uses one shared lookup over effective phases (baseline plus selected extension phases), so ordinary dispatches of inserted phases load their declared routes.

## Acceptance criteria

- AC1 (brief C1): new test in `inject-context.test.ts` selects an extension whose inserted phase declares a non-default `route:`, runs inject-context on a blueprint-mode handoff for that phase with no `route`, asserts that route's subroutine docs appear. Red on base.
- AC2 (brief C2): spec-root `orchestrator/state.md` fixture (`mode: blueprint`, `blueprint: local-business-website`, no `selected_extension_ids`); a routed baseline phase loads its route; `handoff.route` overrides it; existing `:90` and `:118` tests use the fixture.
- AC3 (brief C3): unknown phase fails naming phase plus blueprint; same name plus skill with different scopes fails without `scope` and resolves with it; same name with different skills resolves by skill; missing state, blueprint mismatch, and blueprint-carrying non-blueprint mode each fail with their own reason.
- AC4 (brief C4): subprocess test with conflicting `CLAUDE_PROJECT_DIR` plus cwd and workspace-holding root state resolves phases, blueprints, and registry from the injector's own repo.
- AC5 (brief C5): one shared phase lookup; no second copy of name, skill, scope matching.
- AC6 (brief C6): `bun run hooks:typecheck` and `bun run hooks:verify` pass.

Brief and design agree; no conflict to record.

## Decisions

- D1 — Shared lookup API in `handoff-route.ts`. New export `resolveHandoffPhaseDetailed(handoff, skill, opts?: { repoRoot?: string })` returns `HandoffPhaseResolution`: `resolved` with `phase`, or `unavailable` / `blueprint-mismatch` / `not-found` / `ambiguous` with `reason`. Lookup is phase-only; `route` overrides stay with the callers.
- D2 — Reason tokens (wording locked by required tokens, not byte-exact). `not-found` names phase plus blueprint, plus scope when scope filtered to zero; missing phase with blueprint set names the blueprint. `ambiguous` names phase, match count, blueprint, and says the handoff needs scope. `blueprint-mismatch` names both blueprints. `unavailable` carries its own reason: missing state names the state path; non-blueprint state mode names the mode; unreadable blueprint names the blueprint; invalid selection reuses `formatInvalidSelection`; non-blueprint handoff mode names the mode. No-blueprint handoff is `unavailable` naming the miss.
- D3 — Wrapper preserves hooks behavior. `resolveHandoffPhase` calls the detailed lookup with `handoff.skill` and returns the phase on `resolved`, else `null`. `resolveHandoffRouteEntries` is untouched. Skill match stays skill-only; no `repairs_with` matching, so validator semantics are not imported.
- D4 — Explicit repo root lives in `phase-actor.ts` only. `readEffectivePhaseSnapshot` and `readEffectivePhases` accept `opts?: { repoRoot?: string }`; no signature change to `parseEffectivePhases` or `parseAllSelectablePhases`. No change to `blueprint-resolution.ts`, `paths.ts`, or `repo-paths` (outside owned surfaces).
- D5 — Override mechanism uses existing exports only. A sync-scoped helper in `phase-actor.ts` saves `CLAUDE_PROJECT_DIR`, sets it to the override, calls `resetRepoRootCache` plus `resetWorkspaceCache`, runs the read, restores in `finally`, resets caches again. Safe because the whole read path is sync file reads with no module-level root-keyed cache. Spec-root reads are unaffected: `TEST_SPEC_ROOT` wins when set, and in production the explicit root equals the true repo so `.spec` resolves correctly.
- D6 — `inject-context.ts` keeps resolution order, changes phase source. `resolveRouteName` stays argv, then `handoff.route`, then lookup, then `default`. No `handoff.blueprint` returns `default` before any lookup. Otherwise call the detailed lookup with argv skill (fallback `handoff.skill` when argv is absent) plus `{ repoRoot: scriptRoot }`; any non-resolved status fails through existing `fail()` with the reason. Delete dead `findBlueprintFile`, `blueprintDirs`, and the local `BlueprintPhase` type so the raw-blueprint path cannot come back. Batch lane untouched.
- D7 — Fixture strategy. (a) One-line fixture change: add `route: fixture-final` to the `fixture-evidence-capture` phase in `.claude/extensions/fixture-extension-proof/extension.yaml` (schema-allowed, satisfied by the existing `test-verify` `fixture-final` route). Rejected heavier options: a new dedicated extension plus blueprint (new registry surface under production gates), and temp files written into the real repo at test time (racy under parallel `--isolate`, and invisible to the script-rooted injector anyway). (b) Subprocess tests use per-test mkdtemp spec roots: no-workspace root state for C1-C3, root state with `workspace: global` plus workspace state for C4. C1/C4 use `global/fixture-extension-proof` verbatim in state and handoff; C2 uses bare `local-business-website` in both. C2 omits the `selected_extension_ids` key. (c) C4 decoy is a temp root holding a same-named blueprint without the inserted phase, used as both `CLAUDE_PROJECT_DIR` and cwd; success with real content proves script-root resolution. (d) Duplicate-name shapes have no real-repo fixture, so they are covered in-process (D8), not end to end.
- D8 — Test placement. Extend `.claude/hooks/tests/inject-context.test.ts` for C1, C2, C3-subprocess (unknown phase, missing state, mismatch, wrong mode), and C4. New `.claude/hooks/tests/handoff-route.test.ts` for C3 duplicates in-process: same name plus skill with scopes a/b (ambiguous without scope, resolves with), same name with two skills (resolves by skill), wrapper null-mapping, `resolveHandoffRouteEntries` default regression pin, explicit-root isolation (unique synthetic blueprint `handoff-route-dup-proof` resolves only with the root param). In-process tests write state into the sandbox spec root and pass a minimal temp repo root (global package manifest plus one blueprint, no extensions dir needed).
- D9 — No fallback. Unavailable, mismatch, and invalid-selection fail loudly; raw-bluprint helpers are deleted per D6.
- D10 — Checksums last. Regenerate after all hook-tree writes; if the diff shows unrelated drift, update only touched entries with exported `generateChecksum` instead of full regen.
- D11 — Docs. No agent or human doc is affected: resolution order in `handoff-schema.md:100` is unchanged, its failure sentence was already non-exhaustive, and the fixture `extension.md` prose stays true with the added route.

## Read-first paths

- `issues/open/extension-routing/inserted-phase-context/{brief,design}.md`
- `.claude/skills/_shared/scripts/inject-context.ts` (resolveRouteName, script root)
- `.claude/hooks/infrastructure/handoff-route.ts`, `.claude/hooks/infrastructure/phase-actor.ts` (`readEffectivePhaseSnapshot`, `composeEffectivePhases`, `parseEffectivePhases`)
- `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/handoff-route.test.ts` (new)
- `.claude/extensions/fixture-extension-proof/extension.yaml`, `.claude/workspaces/global/blueprints/fixture-extension-proof.md`
- `.claude/workspaces/website/blueprints/local-business-website.md` (seo-planning phase), `.claude/skills/test-audit-technical-seo/SKILL.md` (`planning-local` route), `.claude/skills/test-verify/SKILL.md` (`fixture-final` route)
- `.claude/workflow/orchestrator/handoff-schema.md:100` (order), `.claude/hooks/infrastructure/paths.ts` (specPath, activeWorkspace), `.claude/skills/_shared/libraries/repo-paths/index.ts` (root cache resets)
- `.claude/hooks/tests/handoff-resolver.test.ts` (effective-phases fixture pattern), `.claude/hooks/tests/phase-actor.test.ts` (synthetic blueprint pattern), `.claude/hooks/AREA.md`
- `learnings/LESSONS.md`: checksums-after-rebase, surgical-checksum-on-drifted-base, bun-test-path-needs-dot-slash, bun-test-shared-process-ordering

## Needed interfaces

- `resolveHandoffPhaseDetailed(handoff: HandoffRouteCarrier, skill: string | undefined, opts?: { repoRoot?: string }): HandoffPhaseResolution` (new, D1-D3)
- `readEffectivePhaseSnapshot(opts?: { repoRoot?: string })`, `readEffectivePhases(opts?: { repoRoot?: string })` (extended, D4-D5)
- Existing, unchanged: `ParsedPhase`, `EffectivePhasesResult`, `formatInvalidSelection`, `resolveHandoffRouteEntries`, `TEST_SPEC_ROOT_ENV`, sandbox spec root
- No credentials: the design names no secret variables, so no `.env` check applies.

## Ordered checklist

1. Confirm green base: `bun run hooks:typecheck` plus targeted `bun test` on `inject-context.test.ts` (record any pre-existing red before touching code).
2. `handoff-route.ts`: add `HandoffPhaseResolution` plus `resolveHandoffPhaseDetailed` (D1-D2); reduce `resolveHandoffPhase` to the wrapper (D3). Covers AC5, AC3-part.
3. `phase-actor.ts`: add the scoped-override helper plus `opts` on the two read functions (D4-D5). Covers AC4-part, AC5.
4. `inject-context.ts`: rewrite `resolveRouteName` per D6; delete dead raw-blueprint helpers. Covers AC1, AC2, AC3-part.
5. `extension.yaml` fixture: add `route: fixture-final` to `fixture-evidence-capture` (D7a). Covers AC1.
6. `inject-context.test.ts`: per-test spec-root helper; C1 test (assert `verify/render-coverage` present, `verify/image-coverage` absent); C2 fixture plus routed-phase and override tests; update `:90`/`:118` to the fixture; C3 subprocess tests; C4 decoy test (D7b-D7c). Run the C1 test against base sources first to capture the red evidence.
7. New `handoff-route.test.ts`: duplicate and skill-split unit tests per D8.
8. Regenerate `checksums.json` (D10); confirm the diff touches only the files from steps 2-7.
9. Full verification pass below.

## Verification

- `bun run hooks:typecheck` exits 0 (covers the hooks-side changes; inject-context.ts has no committed tsc gate, so also run one ad-hoc `tsc --noEmit` over it for confidence).
- `bun run hooks:verify` exits 0 (AC6).
- Targeted: `bun test` with `./`-prefixed paths for `inject-context.test.ts` and `handoff-route.test.ts`, exit 0; red-on-base evidence for the C1 test recorded before the src change.
- Greps: `findBlueprintFile`/`blueprintDirs` gone; exactly one name/skill/scope matching site (the shared lookup); no `harness/` imports added.
- Checksums diff limited to touched files; `contracts:verify` green (runs inside `hooks:verify` scope per repo checks).

## Open limitation

Duplicate-name disambiguation is proven at lookup level (`handoff-route.test.ts`), not end to end through inject-context, because no real-repo blueprint contains duplicate phase names and the injector is pinned to its script root. An end-to-end duplicate case would need a permanent duplicate-name blueprint fixture, which this leaf deliberately does not add.

## Dependencies

None. No ordering constraint beyond checksums-last (D10).

## Implementation notes

Dated 2026-09-29, B seat. Refines locked decisions without changing them:

- N1 (refines D5): `resetRepoRootCache` is not re-exported by `hooks/infrastructure/paths.ts`; import it from `../../skills/_shared/libraries/repo-paths` (same direction `paths.ts` already uses). `resetWorkspaceCache` comes from `./paths`.
- N2 (worker command): resolved `test_changed` is `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=8d50d8af8d27e16240fcf16a88d4fa98674499e4`. Workers also run targeted `bun test` on owned files only (full suite belongs to B); all `bun test` paths need a `./` prefix.
- N3 (red evidence): the C1 test shows red by reverting only `inject-context.ts` to base in the worker worktree (base code never touches the new lookup, so that single-file revert reproduces base behavior exactly).
- N4 (mismatch recorded for review, refines D7b): D7b's literal C2 combination (no-workspace root state plus bare `local-business-website`) cannot resolve: `resolveBlueprint` returns null for bare non-global names without an active workspace, proven by `unreadable-blueprint` on that exact shape. Implementation keeps D7b's locked structure (no-workspace root state, key omitted) and qualifies the name to `website/local-business-website` in state and handoff. The C4 rebind line also carries a sandbox-binding comment to satisfy the `hooks-selftest-hermeticity` gate.
