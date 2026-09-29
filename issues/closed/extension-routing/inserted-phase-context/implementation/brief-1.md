# Brief 1: shared phase lookup plus explicit repo root

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/inserted-phase-context-u1` (created by B at leaf HEAD). Owns exactly: `.claude/hooks/infrastructure/handoff-route.ts`, `.claude/hooks/infrastructure/phase-actor.ts`. Prerequisites: none (wave 1).

## 1. Goal

Implement plan D1-D5: one shared blueprint-phase lookup over effective phases with a discriminated result, `resolveHandoffPhase` reduced to a null-mapping wrapper, and an explicit repo-root option on the effective-phase reads. Covers AC5 plus the AC3/AC4 source halves; tests land in later units.

## 2. Numbered acceptance criteria

1. `handoff-route.ts` exports `resolveHandoffPhaseDetailed(handoff: HandoffRouteCarrier, skill: string | undefined, opts?: { repoRoot?: string }): HandoffPhaseResolution` where the result is `resolved` with `phase: ParsedPhase`, or `unavailable` / `blueprint-mismatch` / `not-found` / `ambiguous`, each with `reason: string`. Lookup is phase-only: it never reads `handoff.route`.
2. Status mapping: handoff mode not `blueprint` yields `unavailable` naming the mode; handoff without blueprint yields `unavailable` naming the miss; effective read `unavailable` or `invalid-selection` yields `unavailable` carrying the underlying reason (`formatInvalidSelection` for the latter); state blueprint verbatim-unequal to handoff blueprint yields `blueprint-mismatch` naming both; zero name-plus-skill matches yields `not-found` naming phase plus blueprint (plus scope when a scope filter emptied the set; blueprint-only when phase is missing); more than one match without scope yields `ambiguous` naming phase, count, blueprint, saying the handoff needs scope; more than one with scope stays `ambiguous`.
3. Skill match is skill-only (`candidate.skill === effectiveSkill`, where `effectiveSkill` is the `skill` argument falling back to `handoff.skill`); no `repairs_with` matching.
4. `resolveHandoffPhase(handoff)` calls the detailed lookup with `handoff.skill` and no opts, returning the phase on `resolved`, else `null`. `resolveHandoffRouteEntries` is byte-unchanged.
5. `phase-actor.ts`: `readEffectivePhaseSnapshot(opts?: { repoRoot?: string })` and `readEffectivePhases(opts?: { repoRoot?: string })`. No-opts calls behave exactly as today. With `repoRoot`, repo-root-derived reads (blueprints, extension registry) resolve under the override while spec-root reads are unaffected.
6. `bun run hooks:typecheck` exits 0; existing suites exercising these paths (`phase-actor.test.ts`, `handoff-resolver.test.ts`, `direct-variant-route.test.ts`) still pass; section 7 command exits 0.

## 3. Read-first list

- This brief plus plan D1-D5 (copied above, authoritative for this scope).
- `.claude/hooks/infrastructure/handoff-route.ts` (current matching to preserve).
- `.claude/hooks/infrastructure/phase-actor.ts` (`readEffectivePhaseSnapshot`, `parseEffectivePhases`, `formatInvalidSelection`, current imports).
- `.claude/hooks/infrastructure/paths.ts` (`resetWorkspaceCache`), `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resetRepoRootCache`; note it is NOT re-exported by `paths.ts`, so import from the `../../skills/_shared/libraries/repo-paths` path `paths.ts` itself uses).
- Pattern to copy: save/set/restore in `.claude/hooks/tests/harness/temp-project-root.ts` (`saveVariable`/`restoreVariable`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- `handoff-route.ts`: add `HandoffPhaseResolution` type and `resolveHandoffPhaseDetailed`; shrink `resolveHandoffPhase` to the wrapper. Import `readEffectivePhases` opts type and `formatInvalidSelection` plus `ParsedPhase` from `./phase-actor` as needed. Pass `opts` straight into `readEffectivePhases(opts)`.
- `phase-actor.ts`: add a sync-scoped helper saving `CLAUDE_PROJECT_DIR`, setting the override, resetting both caches, running the read callback, restoring in `finally`, resetting caches again. Apply it inside `readEffectivePhaseSnapshot` when `opts?.repoRoot` is set; `readEffectivePhases` forwards `opts`. No signature change to `parseEffectivePhases` or `parseAllSelectablePhases`.
- Needed shapes: `HandoffRouteCarrier` (existing), `ParsedPhase`, `EffectivePhasesResult` (existing).
- Chunks that must land first: none. Shared test resources: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch `blueprint-resolution.ts`, `paths.ts`, `repo-paths`, `validate-handoff-schema.ts`, `inject-context.ts`, any test, or `checksums.json`: all are outside this unit's owned paths, and the plan deliberately keeps the override inside `phase-actor.ts` using existing exports. Exception: none; if the override is impossible without them, return a mismatch with evidence instead of widening scope.
- Do not change `resolveHandoffRouteEntries` or add `repairs_with` matching: hooks behavior must stay identical. Exception: none.
- Do not change scope or an interface versus this brief: return a mismatch naming the conflict, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.
- Restated: owned paths only because the plan splits verification across units; hooks behavior frozen because later units pin it; mismatches come back to B because only B may revise the brief, except when B issues a revised brief.

## 6. Ordered steps

1. Read `handoff-route.ts` and the `phase-actor.ts` read path (AC1-AC5).
2. Implement the `phase-actor.ts` override helper plus `opts` forwarding (AC5).
3. Implement `resolveHandoffPhaseDetailed` plus the wrapper in `handoff-route.ts` (AC1-AC4).
4. Run `bun run hooks:typecheck` and the three targeted suites from AC6; repair within this brief (AC6).
5. Run the section 7 command (AC6).

Advisory size: 2 files, under 10 turns; work clearly beyond it returns a mismatch with evidence, not a silent overrun.

## 7. Commands

Required, with base supplied by B:

```text
AKROGON_BASE=8d50d8af8d27e16240fcf16a88d4fa98674499e4
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus targeted runs on owned scope only: `bun test ./.claude/hooks/tests/phase-actor.test.ts`, `bun test ./.claude/hooks/tests/handoff-resolver.test.ts`, `bun test ./.claude/hooks/tests/direct-variant-route.test.ts`, and `bun run hooks:typecheck`. Never the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold: new export resolves per the mapping table, wrapper preserves null behavior, entries function untouched, opts override only repo reads, typecheck plus targeted suites plus section 7 command green. Paste command results in the return. No end-to-end artifact is owed by this unit. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
