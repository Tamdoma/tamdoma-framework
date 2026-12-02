# 2026-09-13 token-gates: done-criterion names a check that is red at baseline

## Case

Brief acceptance criterion 4 required `tsc --noEmit -p tsconfig.skills.json` to exit 0. The config covers every `.claude/skills/**/*.ts` file and fails at the leaf's base commit with 158 errors in unrelated files (`write-satellite-content`, `write-satellite-publish-cadence`, `integrations/_internal`). No change inside the leaf's scope could make the criterion pass.

## Evidence

`bun x tsc --noEmit -p tsconfig.skills.json` at base `20816b5b` produced 158 errors; identical count at the reviewed head, zero in the new `verify-token-contrast.ts`. Review A recorded it as N3 so the done-when report reads correctly; the criterion was satisfied only in the weaker form "no new errors in touched files."

## Learning

Before writing "command X exits 0" as a done-criterion, run X at the base commit. If it is already red, either scope the criterion to the touched files ("no new errors in <paths>") or pick a check that is green at baseline — otherwise every review has to re-derive the baseline to interpret the report, and a real regression hides inside the noise.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/plan-issue/SKILL.md § plan.synthesis "A done-criterion locks only its observable result" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
