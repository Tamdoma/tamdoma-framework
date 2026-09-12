# Implementation brief: handoff-contract-slim

## 1. Goal

Slim the handoff envelope to work-only fields and make the blueprint phase record plus the skill's `routes:` map the single source of subroutine selection. Plan decisions D1–D12 in `../plan.md`.

## 2. Acceptance criteria

1. `validate-handoff-schema.ts` and `orchestrator/handoff-schema.md` reject a handoff carrying `subroutines`, `libraries`, or `outputs.deliverable_path` with named errors (`handoff-subroutines-removed`, `handoff-libraries-removed`, `handoff-deliverable-path-removed`) and accept one without them.
2. The phase-subroutine mirror rules (`phase-subroutines-not-carried`, `handoff-subroutines-without-phase-controller`, length/order checks) are gone. A phase naming a route absent from the skill's `routes:` map blocks with `phase-route-unknown` listing declared route names.
3. Phase binding is name-first: `phase-not-in-blueprint`, `phase-scope-mismatch` (carried scope differs, or omitted scope is ambiguous across same-name phases), `skill-not-allowed-in-phase`. Omitted scope on a unique name match derives — mirroring `inject-context.ts`.
4. `deliverable_dir` is accepted when every `outputs_written` candidate of the route's subroutines equals or resolves inside it. `handoff_output_mode`, `hasCatalogFreeLogSkillPosture`, `validateSubroutineOutputModes`, `loadSubroutineHandoffOutputMode` are deleted; `output-type: log` skills need only `log_path`.
5. `pretool-skill` creates `outputs.deliverable_dir` and `dirname(log_path)` before `runEnforcement`; a required `type: path` input equal to or under `deliverable_dir` is not treated as missing.
6. Block messages reach the tool result in full: `exitBlock(formatResult(result))` at every `runEnforcement` call site (`pretool-skill.ts`, `pretool-agent.ts`, `pretool-bash-astro-init.ts`). `emit` truncation stays for the log stream.
7. `.claude/hooks/scripts/validate-handoff.ts <skill> <handoff>` prints every error and exits non-zero on any.
8. Every `handoff.subroutines`/`phase.subroutines`/`handoff.libraries`/`deliverable_path` reader is rewired to `resolveRouteEntries` or deleted: `parallel-execution`, `manifest-enforcement`, `context-embed`, `phase-sequence` (drop `warnUnknownSubroutine`), `shared-promotion`, `integration-write-non-canonical`, `library-injection`, `handoff-resolver`, `posttool-skill`, `deliverable-verification`, `declared-output-window` (drop `run_path` rule), `validate-phase-sequence`.
9. `ParsedPhase.route` parsed; `ParsedPhase.subroutines` deleted; `blueprint.schema.yaml` phase `subroutines` → `route`.
10. `handoff_output_mode` frontmatter deleted from the 6 subroutine files; `validate-subroutine-output-posture.ts` and its callers deleted.
11. All fixtures and tests updated to the new shape; new coverage for each error name, removed rules, log-only skills, F18 two-file parity, dir creation.
12. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` all exit 0.

## 3. Read-first list

`../plan.md` (decisions, read-first, interfaces). `ponytail.md` in the implement-issue skill folder. `.claude/skills/_shared/scripts/inject-context.ts` for merged route semantics.

## 4. Units

- `brief-1.md` — contract core: types, `phase-actor`, `blueprint.schema.yaml`, `subroutine-registry` resolver, `validate-handoff-schema` rewrite, parity fixtures.
- `brief-2.md` — consumers and hooks: enforcement rules, `shared-promotion`, `validate-parallel-execution`, `pretool-skill`/`pretool-agent`/`pretool-bash-astro-init` exitBlock + dir creation, `handoff-resolver`, `posttool-skill`, `deliverable-verification`, `declared-output-window`, `validate-phase-sequence`, preflight script.
- `brief-3.md` — fixtures, tests, docs, posture cleanup: 7 JSON fixtures, lens schema, ~32 test files, `handoff_output_mode` deletion, `validate-subroutine-output-posture.ts` removal, `orchestrator/handoff-schema.md` rewrite.

## 5. Do-not

- Do not delete `pretool-agent.ts`/`posttool-agent.ts` (agent-lane-removal owns that).
- Do not convert blueprint `subroutines:` lists to `route:` (blueprint-phase-split owns that; the schema swap is ours).
- Do not add `route` to the handoff envelope (locked interface).
- Do not weaken criteria or delete tests whose behavior survives; rework them onto route resolution.
- Mismatch → return evidence to B, don't change scope.

## 6. Commands

`test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de`.

## 7. Done-when

All 12 criteria verified; full suite green on the leaf branch; code committed; report filled.
