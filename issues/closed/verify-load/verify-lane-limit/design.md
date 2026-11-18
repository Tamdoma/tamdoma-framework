# Design: verify-lane-limit

## Binding decisions, verbatim

From issues/chart/test-proof-integrity/forks/verify-relief.md, `## Taken` (A's pick under full autopilot):

2. Leaf `verify-lane-limit`: `run-verify-stages.ts` starts each stage's direct lanes (today's 17 core lanes, 21 cheap members; a `--sequential` bundle such as `framework:verify:rest-d` stays one lane) with at most `TAMDOMA_VERIFY_JOBS` running at once; unset means every lane at once, today's behaviour. The lane lists stay in `package.json` as the one source, read from there, so `contracts-verify.ts`, `verify-aliases.test.ts` and `scratch-root-inventory.test.ts` keep their source. A direct `bun run framework:verify:core` stays uncapped. On SIGINT or SIGTERM every running lane is signalled, queued lanes never start, and the existing signal result is kept. A failing lane's exit code survives and the others still run.
3. Literal runner-string and script-name pins in `run-with-root-state-guard.test.ts` and `verify-aliases.test.ts` are replaced by behaviour checks: with a limit of 2, no more than 2 lanes run at once, all run, a failing lane's code survives (one good case, one broken case).
4. Stated limits: the setting bounds lanes, not workers inside a lane (`hooks:selftest --parallel=8` stays). No default below "all": per-lane memory is unmeasured, so a number would have no named source.

Reason: signpost 4a (pins become behaviour checks) and #633's Expected ("A consumer can lower the fan-out without a framework test failing"). Foreclosed: sequential core (about 3.8 times merge time), computed memory cap (unmeasured divisor), pins only (consumer cannot keep the edit). Standing dissent: D, B, C (see the fork).

Leaf-review corrections: the exit code is kept exactly, not replaced by 1 (B). An invalid setting is refused before any lane starts, since a pool with 0 would hang (D, E). The pin removal covers the runner flag and lane text only. The wrapper's staged order (one guard, staged runner, cheap before core, no direct `hooks:verify`) stays as a property check, because it is the only statement of that order (lock 2a, E). (A,B,D,E)

Exclusions: skill text belongs to `client-skill-verify`. Bare-path coverage repair in `verify-aliases.test.ts` belongs to `bun-test-path-args` (textual overlap only).

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: this leaf's product is the verify runner, so the runner change is the product, not proof machinery. Proof is the smallest test at the CLI boundary: fixture `package.json` scripts with sleep and fail children, as the existing runner tests do. The setting's value comes from the operator's environment; the code adds no default number. Deleting the literal pins removes false expectations (lock 4a); the membership and failure-propagation tests that still catch lane drops stay.

## Leaf architecture

- Owned: `.claude/hooks/scripts/run-verify-stages.ts`; in `.claude/hooks/tests/run-with-root-state-guard.test.ts` the pins "framework core runs the parallel lanes without chained wrappers", "framework cheap is the lone stage before core and runs its members in parallel" and the exact-string `framework:verify` check at about line 58 (rewritten as the property form); in `.claude/hooks/tests/verify-aliases.test.ts` the runner-flag and lane-structure pins; any assertion that depends on the runner flag in the other test files that read `framework:verify:core` or `:cheap` (`playback-lane.test.ts`, `scratch-root-inventory.test.ts`, `skills-typecheck-switch.test.ts`, `browser-owner.test.ts`, `promotion-map.test.ts`, `playback-launch-failure.test.ts`), named by the plan at base; the `package.json` `framework:verify` entry only if the stage invocation must change. (A,D)
- State changed: today `run-verify-stages.ts` (stages passed as argv after `--`, `package.json:186`) spawns one child per stage and tracks one current child for signals (`let currentChild`, about line 71). After: for a stage `bun run <stage>` whose script is `bun run --parallel ... <lanes>`, it reads the lane names from `package.json` and spawns `bun run <lane>` per lane under the limit, tracking every running child. `contracts-verify.ts` `reachableScriptNames`, `verify-aliases.test.ts` `directTokens` and `scratch-root-inventory.test.ts` `expandScripts` parse `package.json` strings, which stay unchanged.
- Open for the plan: whether the limited path runs only when `TAMDOMA_VERIFY_JOBS` is set (unset keeps spawning the stage script as today) or always; either keeps a lane name on each output line, and the plan checks for any reader of that output (none found at charting).
- Open for the plan: `run-with-root-state-guard.ts` stays the outer process; the plan confirms signals reach the stage runner as today.
- Pitfall: `hooks:selftest --parallel=8` and `test:render-satellite --parallel=4` keep their inner workers; the setting is not a memory bound.
