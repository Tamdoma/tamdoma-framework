# Brief: inserted-phase-context

## What
`inject-context.ts` resolves a blueprint-mode handoff's phase from the effective phase list (baseline plus selected extension phases), the same resolution `hooks/infrastructure/handoff-route.ts` already uses. An ordinary dispatch of an inserted extension phase, with no `route` in the handoff, then loads that phase's declared `route:` subroutines instead of failing.

## Why
`.claude/skills/_shared/scripts/inject-context.ts:129-140` looks the phase up only in the raw blueprint file. Inserted extension phases are not there, so the lookup fails at `:137` with "phase ... not found in blueprint". `handoff-schema.md:72,684` says ordinary dispatches omit `route`, so no handoff for an inserted phase can load its context. The EmDash extension (`issues/chart/emdash-cms/`) depends on inserted phases loading their EmDash routes.

## Done-criteria
1. A test in `.claude/hooks/tests/inject-context.test.ts` writes workspace state that selects an extension whose inserted phase declares `route: <non-default key>` and `skill` equal to the argv skill, runs inject-context on a blueprint-mode handoff for that phase with no `route` field, and asserts the output contains that route's subroutine documents. The test fails on the current code. (A)
2. Baseline behavior is unchanged once the spec root holds an `orchestrator/state.md` fixture (`mode: blueprint`, `blueprint: local-business-website`, no `selected_extension_ids`): a baseline phase with `route:` still loads that route, and `handoff.route` still overrides it. The existing tests at `inject-context.test.ts:90` and `:118` are updated to use that fixture. (C)
3. With valid effective state and a matching skill, an unknown phase fails naming phase and blueprint. Two phases sharing name and skill but with different scopes fail without `scope` and resolve correctly with `scope`. Same-name phases with different skills resolve by skill. Missing state, a blueprint mismatch, and a handoff with `blueprint` but `mode` other than `blueprint` each fail with their own reason. (B,C)
4. A subprocess test runs inject-context with a conflicting `CLAUDE_PROJECT_DIR` and cwd, and root state selecting a workspace whose state holds the selected extension. Phases, blueprints and the extension registry resolve from the injector's own repository and that workspace. (B)
5. inject-context and `handoff-route.ts` share one phase lookup, with no second copy of name, skill and scope matching. (A,C)
6. `bun run hooks:typecheck` and `bun run hooks:verify` pass.
