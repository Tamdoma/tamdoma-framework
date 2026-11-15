# Design: skill-deps-remnant

## Binding decisions, verbatim

From issues/chart/framework-check-review/CHART.md `## Destination`, Split (A's pick under autopilot 2026-11-11, signposts: every win found is charted, this repo only, the operator decides every change to what blocks; this leaf changes nothing that blocks, so it needs no operator decision): "`skill-deps-remnant` (delete `.claude/hooks/validation/validate-skill-deps.ts`, which no file imports, and correct `.claude/skills/AREA.md` line 32, which says hooks enforce `skill-dependencies.yaml`)". The line is 33 at HEAD 7f6b9be9a4. Rejected: one leaf with review-promise-alignment (only that one is model-facing). Standing dissent, B: promise no win from removing unreached code.

Signposts carried (issues/chart/framework-systemic-wins/forks/signposts.md Taken, via forks/named-removals.md Carries): a guard goes with the part it guarded, and the leaf names what still catches the failure.

Exclusion: the skill-size mismatch (`workflow/skill-shape-contract.md:43` "a pressure signal ..., not a functional limit" vs `scan-skill-shape.ts` `checkSize` refusing above 500) is Off route: neither text nor scanner changes without the operator (CHART.md Off route, B rebuttal R3). An earlier merge note that put that line in this leaf is superseded by that record.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: deletion of unreached code and a text correction. No new test (no vanity tests): criterion 1 is proven by a repo search, with the existing `hooks:typecheck` script run as validation (B), criterion 2 by the diff and the `package.json` scripts it names. What still catches the failure the deleted validator was written for (a hand edit to `skill-dependencies.yaml`): `contracts:verify` inside `framework:verify:cheap` regenerates the expected yaml and fails when it is stale; `.claude/workflow/AREA.md` says the file is generated, never hand-edited, and AREA.md now names the check too (C). _Amended 2026-11-13 by operator decision on review-B F1: the original "nothing checks it" premise was false._ No model-facing recording consumes AREA.md (charting search found none naming it as input), so no fresh call.

## Leaf architecture

Owned surfaces: `.claude/hooks/validation/validate-skill-deps.ts` (delete), `.claude/skills/AREA.md` (one line).

Facts checked at charting (HEAD 7f6b9be9a4, 2026-11-13):
- `validate-skill-deps.ts` (`validateSkillDeps`) is named by no file outside `issues/`: not in `.claude/settings.json`, no hook index, no test, no `package.json` script. It validates writes to `skill-dependencies.yaml` only.
- `skill-dependencies.yaml` stays in use: `generate-skill-deps.ts` writes it (`generate:deps`), `handoff-resolver.ts` reads it, and `contracts-verify.ts` checks it is current — `contracts:verify` runs inside `framework:verify:cheap` and `hooks:verify:core` and exits 1 when the committed yaml differs from the regenerated expected yaml (amended 2026-11-13, review-B F1). `.claude/workflow/AREA.md` says it is generated, never hand-edited.
- `skills:scan` (`scan-skill-shape.ts`) and `sections:scan` run inside `framework:verify:cheap`.
- Recorded only, not in scope: `.claude/hooks/infrastructure/check-skill-deps-sync.ts` is named by no `package.json` script or other file either; AREA.md must not name it as a running check.
- No folder-based loading: `.claude/hooks/index.ts` imports each validation module by name (`validateYamlFrontmatter` through `validateSkillNaming`) and `validateSkillDeps` is not among them; `.claude/settings.json` registers only `index.ts` and named pretool, posttool and userprompt files.
