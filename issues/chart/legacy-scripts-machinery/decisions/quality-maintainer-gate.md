# Does the repo-wide quality maintainer gate get a new home, or go with the folder?

## Question
`issues/.scripts/quality/` runs eslint, prettier, dependency-cruiser, jscpd and knip over `.claude/*`, `integrations` and `shared` (scopes from `issues/config.legacy.yaml`). Root scripts only typecheck. Drop it with the folder, or rebuild it as a root-level quality package.

### Carries
- Operator lock 2026-09-12: everything moves to akrogon, nothing old stays.
- Destination: `framework:verify:core` and `quality:maintainer` green, or `quality:maintainer` removed on purpose.

## Findings
- (both) `quality:maintainer` exits 1 today: it reads `issues/config.yaml` expecting the old `issues_root` key. Nothing else runs lint, duplication or dead-code checks over framework code.
- (B) Its dependency-cruiser baseline file no longer exists at the repo root.
- (A) Root `devDependencies` contain no eslint, jscpd or knip, so re-homing means a new root toolchain.

## Resolution
Operator 2026-09-13: "1a - but also add a linter, please. Simplest, least complicated solution. If we need a new decision, so be it". The old gate and its five tools go with the folder. A new root linter is added, chosen in decisions/root-linter.md. Foreclosed: rebuilding the old gate, jscpd, knip, dependency-cruiser, complexity thresholds.
