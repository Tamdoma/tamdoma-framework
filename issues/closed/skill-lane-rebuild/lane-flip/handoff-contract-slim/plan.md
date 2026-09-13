# Plan: handoff-contract-slim

Synthesis of positions A and B plus both rebuttals. The handoff carries work only; the blueprint phase record plus the skill's `routes:` map is the single source of subroutine selection.

## Decisions

- **D1 — Envelope.** Handoff keys: `id`, `mode`, `blueprint`, `phase`, `skill`, `objective`, `inputs`, `verified_inputs`, `outputs.deliverable_dir`, `outputs.log_path` (plus existing `work`, `delta`, `options`, `user_confirmation`, `operator_invariant_refs`, `fidelity_sources`). `subroutines`, `libraries`, and `outputs.deliverable_path` are rejected with named errors `handoff-subroutines-removed`, `handoff-libraries-removed`, `handoff-deliverable-path-removed`, and dropped from `HandoffObject`/`ParsedHandoff`/`HandoffOutputs` in `types/contracts.ts` and `types/index.ts`.
- **D2 — Route resolution.** One resolver `resolveRouteEntries(skillName, phase | null)` in `subroutine-registry.ts`: route name = `phase.route ?? 'default'`; entries = `skill.routes[route]`; direct mode and absent phase → `default`. `ParsedPhase` gains `route?: string` and loses `subroutines`; `phase-actor.ts` `normalizePhase` parses it. `blueprint.schema.yaml` swaps the phase `subroutines` field for `route` (string). `getCanonicalSubroutines` is deleted; every consumer switches to the resolver.
- **D3 — Phase binding.** Name-first lookup: no name match → `phase-not-in-blueprint`; `phase.skill !== handoff.skill` → `skill-not-allowed-in-phase`; carried `scope` differing from the phase record → `phase-scope-mismatch`; omitted `scope` derives to the unique name match, ambiguous omission → `phase-scope-mismatch` listing candidate scopes. This mirrors `inject-context.ts` `resolveRouteName` exactly — the validator must not be stricter than the runtime it guards (F16's original complaint). A's strict-equality reading is rejected: the design says scope is *derived*, and a field that must be supplied verbatim cannot be derived.
- **D4 — Route check.** Resolved phase's `route` name absent from the skill's `routes:` map → `phase-route-unknown` listing declared route names. Skill with `subroutines/` but no `routes:` map: skip the check — `inject-context.ts` already fails at dispatch and the defect belongs to the skill, not the handoff (A conceded C3).
- **D5 — Output parity.** `deliverable_dir` accepted when every `outputs_written` candidate of the route's subroutines equals or resolves inside it (normalized). No file-vs-dir shape in the parity path — equality covers the directory declaration, containment covers multi-file (F18). `deliverable_path` branches, `validateSubroutineOutputModes`, `hasCatalogFreeLogSkillPosture`, `loadSubroutineHandoffOutputMode` deleted. `declaredOutputShape` survives only for `shared-promotion` ownership matching and the in-phase provenance excuse.
- **D6 — Posture.** `skill.outputType === 'log'` → `log_path` only; otherwise `deliverable_dir` required. `work.items` still requires `deliverable_dir`. `handoff_output_mode` frontmatter deleted from the 6 subroutine files; `validate-subroutine-output-posture.ts` and its scan deleted.
- **D7 — Dir creation + missing inputs.** `pretool-skill.ts` `mkdirSync(recursive)` `outputs.deliverable_dir` and `dirname(log_path)` after `normalizeInvocation`, before `runEnforcement`. Inside the validator: a required `type: path` input equal to or under `outputs.deliverable_dir` takes the forward-path branch (security only). Outside `deliverable_dir`, strictly-earlier route entries' `outputs_written` still excuse a missing path (route-resolved provenance).
- **D8 — Full block messages.** `exitBlock(formatResult(result))` at every `runEnforcement` call site that currently calls bare `exitBlock()`: `pretool-skill.ts`, `pretool-agent.ts`, `pretool-bash-astro-init.ts`. `emit` truncation stays for the log stream (A conceded C2).
- **D9 — Preflight.** New `.claude/hooks/scripts/validate-handoff.ts <skill> <handoff>`: parse JSON, `validateHandoffSchema`, print every error, exit non-zero on any. Port of the client-repo script.
- **D10 — Connector lane.** `integration-write-non-canonical.ts` resolves route entries for ownership checks. Direct-mode connector handoffs still resolve `default`, but every `COMMAND_OWNERS` subroutine is reachable through a named route on `dev-lens-connector` (`pull`, `resolve`, `verify-closures`, `site-review`), so a blueprint phase can name any command's route — recorded limitation narrowed to direct mode only (the locked envelope forbids a route carrier on the handoff). `lens-connector-handoff.schema.json` `allOf` branches on `subroutines` are re-keyed or dropped.
- **D11 — Dead-code cleanup.** `phase-sequence.ts` drops `request.subroutine` and `warnUnknownSubroutine` (the divergence class cannot exist). `declared-output-window.ts` drops the `run_path`/`deliverable_path` staging rule (cannot fire without `deliverable_path`). `posttool-skill.ts` and `deliverable-verification.ts` drop `deliverable_path` reads. `handoff-resolver.ts` drops `--subroutines`, `libraries` handling, `deliverable_path` drafting — forced deviation from the owned-surfaces list, recorded for review.
- **D12 — Docs.** Rewrite `.claude/workflow/orchestrator/handoff-schema.md` to the slim envelope (the brief's `.claude/workflow/handoff-schema.md` path is stale; only the orchestrator path exists). Drop `subroutines`/`libraries`/`deliverable_path`/`handoff_output_mode` sections; document route resolution, new error names, dir creation.

## Read-first

- `.claude/hooks/validation/validate-handoff-schema.ts` — main rewrite
- `.claude/hooks/infrastructure/subroutine-registry.ts` — resolver home; keep `loadSubroutineOutputsWrittenResult`, `loadSubroutineInputs`, `substituteTemplateSegments`, `normalizeDeclaredOutputPath`, `outputPathSatisfiesDeclaredPath`, `subroutineFileExists`, `canonicalSubroutineMarkdownFiles`, `declaredOutputShape`
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase`, `normalizePhase`
- `.claude/hooks/infrastructure/skill-registry.ts` — `getSkillByName`, `outputType`, frontmatter `routes:` access
- `.claude/skills/_shared/scripts/inject-context.ts` — merged route semantics to mirror
- `.claude/hooks/validation/validate-parallel-execution.ts` — `inferPhaseDefaultSubroutines` → resolver
- `.claude/hooks/pretool/pretool-skill.ts`, `declared-output-window.ts` — dir creation, window authority
- `.claude/hooks/infrastructure/enforcement/engine.ts` (`formatResult`), `hook-logger.ts` (`exitBlock`)
- `.claude/hooks/infrastructure/enforcement/rules/{handoff-schema,manifest-enforcement,context-embed,phase-sequence,library-injection,integration-write-non-canonical,parallel-execution}.ts`
- `.claude/hooks/infrastructure/{handoff-resolver,shared-promotion,deliverable-verification}.ts`, `.claude/hooks/posttool/posttool-skill.ts`
- `.claude/schemas/blueprint.schema.yaml`, `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/skills/dev-lens-connector/{data/lens-connector-handoff.schema.json,fixtures/handoffs/}`
- `.claude/hooks/tests/test-handoff-schema-*.ts`, `test-handoff-resolver.ts`, `test-parallel-execution-mandate.ts`, `test-integration-write-non-canonical.ts`, `test-blueprint-output-declarations.ts`, `test-blueprint-call-refs.ts`, `test-handoff-fixtures.ts`
- `learnings/LESSONS.md` — criterion-verbatim lesson: each named item lands verbatim in the leaf log

## Interfaces

- `resolveRouteEntries(skillName: string, phase: ParsedPhase | null): { route: string; entries: string[] }` — `subroutine-registry.ts`
- `ParsedPhase.route?: string` — `phase-actor.ts`; blueprint phase key `route` (string, optional, absent = `default`)
- Error names: `phase-not-in-blueprint`, `phase-scope-mismatch`, `skill-not-allowed-in-phase`, `phase-route-unknown`, `output-parity-mismatch`, `handoff-subroutines-removed`, `handoff-libraries-removed`, `handoff-deliverable-path-removed`
- `validate-handoff.ts <skill> <handoff-path>` → stdout error list, exit 1 on any error

## Ordered checklist

1. `types/contracts.ts`, `types/index.ts`: drop `subroutines`, `libraries`, `deliverable_path` from handoff types. — typecheck
2. `phase-actor.ts`: `ParsedPhase.route`, drop `subroutines`; `blueprint.schema.yaml`: `subroutines` → `route`. — `test-phase-actor.ts`, `test-effective-phases.ts`
3. `subroutine-registry.ts`: add `resolveRouteEntries`; delete `getCanonicalSubroutines`, `loadSubroutineHandoffOutputMode`. — typecheck
4. `validate-handoff-schema.ts`: envelope rejection, name-first phase binding (D3), route check (D4), parity rewrite (D5), posture (D6), provenance (D7). — `test-handoff-schema-*`
5. Enforcement rules + `shared-promotion.ts` + `validate-parallel-execution.ts`: switch to `resolveRouteEntries`; delete `warnUnknownSubroutine`. — `test-parallel-execution-mandate.ts`, `test-integration-write-non-canonical.ts`, `test-context-embed-top-level-subroutine.ts`
6. `pretool-skill.ts`: dir creation before `runEnforcement`; `exitBlock(formatResult(result))` in all three enforcement hooks. — `test-declared-output-window.ts`, `test-engine-v2-smoke.ts`
7. `handoff-resolver.ts`, `posttool-skill.ts`, `deliverable-verification.ts`, `declared-output-window.ts`: drop dead field reads/writes. — `test-handoff-resolver.ts`, `test-deliverable-verification-lifecycle.ts`
8. `validate-handoff.ts` preflight script. — direct invocation test
9. Subroutine frontmatter: delete `handoff_output_mode` from 6 files; delete `validate-subroutine-output-posture.ts` + scan callers. — `contracts:verify`
10. Fixtures: 7 JSON handoffs drop `subroutines`; lens schema `allOf` re-key/drop; ~32 test files reworked (distinguish deleted machinery from surviving behavior). — `test-handoff-fixtures.ts`
11. `orchestrator/handoff-schema.md` rewrite. — doc review
12. Full gate: `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify`.

## Verification

- `bun .claude/hooks/scripts/validate-handoff.ts test-verify <fixture-with-subroutines>` → prints `handoff-subroutines-removed` in full, exit 1; clean handoff → `VALID`, exit 0.
- Phase naming route `bogus` on `test-verify` → `phase-route-unknown` listing declared route names.
- `scope: wrong` vs scoped phase → `phase-scope-mismatch`; omitted scope on unique-name phase → valid (injector parity); omitted scope on same-name phases → `phase-scope-mismatch` listing scopes; skill mismatch → `skill-not-allowed-in-phase`; unknown phase → `phase-not-in-blueprint`.
- `admin-activate-workspace` (`output-type: log`) with only `log_path` → valid; `write-content` without `deliverable_dir` → blocked.
- F18: two `outputs_written` files, `deliverable_dir` covering both → valid; covering one → `output-parity-mismatch` naming the uncovered file.
- `pretool-skill` leaves `deliverable_dir` and `log_path` parent on disk before validation; required `output_path` input equal to `deliverable_dir` not reported missing.
- `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify` → 0.

## Open limitations (recorded, not fixed here)

- Blueprint `subroutines:` lists (132 declarations) are dead syntax after this leaf; phases already inject `default` since injector-and-routes. Conversion is blueprint-phase-split's job. Schema swap means editing a `subroutines:`-carrying blueprint fails validation until converted — intended pressure.
- Connector non-default routes unreachable in direct mode (D10); every command now has a nameable route for blueprint-mode phases.
- `deliverable_dir`-only widens write authority to recursive-dir; declared-output window re-audited in step 6/7.
- `pretool-agent.ts`/`posttool-agent.ts` deletion belongs to agent-lane-removal, not this leaf.
