# Design: blueprint-identity-match

## Binding decisions, verbatim

From `issues/chart/hook-evidence-integrity/forks/split.md`, A's pick under autopilot, 2026-10-22: 1a, three standalone issues with one leaf each.

- Reason: the fixes share no file or mechanism, and separate completion owners let each GitHub report close when its own fix lands.
- Rejected: one issue with three parallel leaves, and an epic.

From the opening map (`issues/chart/hook-evidence-integrity/slots/map-merged.md` K5): compare resolved blueprint identity through the existing resolver, not raw strings. Keep package identity: two packages holding the same bare name stay distinct. (A,B)

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

- This is a bug fix. Criterion 1 is shown red on main and green after, at the posttool boundary with a temporary fixture workspace. No machinery is built.
- Criterion 2 extends the existing route and resolver tests with the equivalent-pair cases. Criterion 3 relies on existing tests that guard a different blueprint (`.claude/hooks/tests/validate-handoff-schema.test.ts`, `verification-gates.test.ts`, `handoff-resolver.test.ts`, `batch-scripts.test.ts`), plus one new case where a different name resolves to no file, if none exists. (A,B)
- No hand-copied lists. Criterion 4 is checked by reading the source, not by a test that lists call sites.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/infrastructure/blueprint-resolution.ts`: gains the exported identity rule (`sameBlueprintIdentity` and its file-key helper), moved verbatim from the validator.
- `.claude/hooks/validation/validate-handoff-schema.ts`: imports the rule instead of defining it.
- `.claude/hooks/posttool/posttool-core.ts`: `blueprintMismatch` calls the rule.
- `.claude/hooks/infrastructure/handoff-route.ts`: `resolveHandoffPhaseDetailed` calls the rule.
- `.claude/hooks/infrastructure/handoff-resolver.ts`: `resolveDraftBlueprintContext` calls the rule, and `blueprintNamesMatch` is deleted.
- Tests under `.claude/hooks/tests/` for the criteria.

Exclusions:

- `normalizeHandoffBlueprint` in `batch-size-fit.ts` keeps writing the qualified form. Owner: batch-lane. Identity, not text, is the contract.
- Workspace `state.md` keeps whatever blueprint form it holds.

States the change alters, with their consumers:

- The posttool progression verdict (consumer: `skill-completion.ts`, which maps `handoff-blueprint-mismatch` to `PROGRESSION_BLOCKED`). Equivalent names now pass, different ones still block.
- The handoff-route status `blueprint-mismatch` (consumer: `resolveHandoffPhaseDetailed` callers, including `skill-completion.ts`).
- The handoff-resolver draft check (consumer: the resolver CLI, whose mismatch stderr test stays).
- Open for the plan: the file-key helper calls `resolveRepoPathField`. Confirm it can be imported into `blueprint-resolution.ts` without an import cycle, or keep the helper's path branch where it is and export only the rule.
- Open for the plan: the rule reads the filesystem through `resolveBlueprint`. Confirm each new call site runs where the workspace and `.claude/` are readable, as the validator does today.
- Open for the plan: whether the resolved `unit-outcomes.json` disposition follows from progression passing alone, or needs the completion path to rerun. Read `skill-completion.ts` around its progression handling.
