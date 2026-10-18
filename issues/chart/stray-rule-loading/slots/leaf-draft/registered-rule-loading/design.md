# Design: registered-rule-loading

## Binding decisions, verbatim

### Stray rule files
From `issues/chart/stray-rule-loading/forks/stray-rule-files.md` Taken, operator answer 2026-10-18: "q2 - yes, whatever you recommend. I'm always in for refactoring and cutting extra pointless bloat code, instead of adding something new  for the sake of it", confirmed "Q2 yes".

- Load only registered rules: the engine picks each rule path from the registry (`rules/<id>.ts`) before any require, so a file outside the registry is never loaded or run. A registered rule that is missing or fails to load still blocks every Skill call.
- The framework's own tests compare the shipped `rules/` folder with the registry both ways.
- The tests that pin the old refusal change with this decision.
- The scan-and-throw code for unexpected files is removed, not kept beside the new path.

Carried lock, narrowed by the operator's answer: `issues/closed/hook-rule-load-integrity/mandatory-rule-loading/design.md:5-6` (fail closed on a load failure or a missing registered rule; "an unexpected file" no longer throws).

## Standing design
Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Current interpretation for this leaf:
- The real boundary is `loadRules` on a temp rules folder plus one `pretool-skill` run through the existing `runCliHook` harness. No new machinery.
- The shipped-folder test reads the real folder and the registry, never a hand-copied list.
- Deleted expectations (`engine.test.ts:91-97`, `:107-113`) are deleted with this decision as their reason. The missing-folder, load-failure, no-run and missing-registered cases keep guarding.

## Leaf architecture
Owned surfaces: `.claude/hooks/infrastructure/enforcement/engine.ts` (`loadRules`, `getRulePriority`, `listRules`), `.claude/hooks/tests/engine.test.ts`.

Literal interfaces: `RULE_PRIORITIES` keys equal rule file names (`rules/<id>.ts`), `TAMDOMA_RULES_DIR`, `pretool-skill` exit code 2 on a load failure.

States and their consumers: `loadRules` returns registered rules in priority order or throws. Consumers: `getApplicableRules`, `listRules`, `index.ts`, `rule-pipeline-order.test.ts`, `failure-path-close.test.ts`.

Exclusions: retired-file removal in consumers, rule behavior, `TAMDOMA_DEV_MODE` cache clearing beyond keeping it for the required paths.

Dependencies: none.

Open for the plan: none. `getRulePriority` stays exported (`.claude/hooks/tests/user-phase-gate.test.ts:170-171`).
