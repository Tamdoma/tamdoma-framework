# Step 0 — File Classification (37 files)

Class legend: **hot** = registered entry or loaded per matching tool event via a registered entry's import chain; **cold** = CLI/manual/CI invocation only; **compile-time** = types only; **unregistered-internal** = no live invoker outside tests.

## Registered entry points (from .claude/settings.json)

| Entry | Matcher(s) | Ceiling |
|---|---|---|
| userprompt/userprompt-controls.ts | UserPromptSubmit | 5s |
| index.ts (out of scope, caller only) | Write, Edit | 5s |
| pretool/pretool-task.ts | Task, Agent | 8s |
| pretool/pretool-skill.ts | Skill | 8s |
| pretool/pretool-read.ts | Read | 3s |
| pretool/pretool-bash-astro-init.ts | Bash | 3s |
| posttool/posttool-task.ts | Task, Agent (PostToolUse) | 8s |
| posttool/posttool-skill.ts | Skill (PostToolUse) | 8s |
| posttool/posttool-read.ts | Read (PostToolUse) | 3s |

## Per-file classification

| File | Class | Invoker / importer evidence |
|---|---|---|
| userprompt/userprompt-controls.ts | hot (registered 5s) | settings.json |
| pretool/pretool-task.ts | hot (registered 8s) | settings.json |
| pretool/pretool-skill.ts | hot (registered 8s) | settings.json |
| pretool/pretool-read.ts | hot (registered 3s) | settings.json |
| pretool/pretool-bash-astro-init.ts | hot (registered 3s) | settings.json |
| pretool/pretool-grep.ts | unregistered-internal | no invoker anywhere; non-registration test-frozen (test-hook-runtime-overhead.ts:183) |
| posttool/posttool-task.ts | hot (registered 8s) | settings.json |
| posttool/posttool-skill.ts | hot (registered 8s) | settings.json |
| posttool/posttool-read.ts | hot (registered 3s) | settings.json |
| posttool/posttool-core.ts | hot | imported by posttool-task.ts, posttool-skill.ts |
| posttool/posttool-git-executor.ts | cold | invoked by .claude/workflow/scripts/git-executor.ts (out-of-scope caller); exports rename-frozen |
| validation/validate-placeholders.ts | hot | index.ts (Write/Edit) |
| validation/validate-yaml-frontmatter.ts | hot | index.ts + freshness-predicates + validate-mode-source + validate-parallel-execution |
| validation/validate-state-transition.ts | hot | index.ts |
| validation/validate-spec-path.ts | hot | index.ts |
| validation/validate-batch.ts | hot | index.ts |
| validation/validate-tool-budget.ts | hot | index.ts |
| validation/validate-orchestrator-work.ts | hot | index.ts + require() from pretool-task.ts |
| validation/validate-log-size.ts | hot | index.ts |
| validation/validate-body-blocks.ts | hot | index.ts |
| validation/validate-paragraph-rhythm.ts | hot | index.ts |
| validation/validate-section-contract.ts | hot | index.ts + scripts/validate-wireframe-contract.ts |
| validation/skill-naming.ts | hot | index.ts |
| validation/validate-mode-source.ts | hot | infrastructure/enforcement/rules/mode-drift.ts |
| validation/validate-phase-sequence.ts | hot | require() from infrastructure/enforcement/rules/phase-sequence.ts |
| validation/validate-parallel-execution.ts | hot | require() from infrastructure/enforcement/rules/parallel-execution.ts |
| validation/validate-handoff-schema.ts | hot | require() from infrastructure/enforcement/rules/handoff-schema.ts |
| validation/freshness-predicates.ts | hot | userprompt-controls.ts + validate-orchestrator-work.ts |
| validation/validate-skill-deps.ts | unregistered-internal | no reference outside the file |
| validation/validate-skill-invocation.ts | unregistered-internal | no reference outside the file |
| validation/validate-producer-consumer-bindings.ts | unregistered-internal (test-covered) | only test-producer-consumer-bindings.ts + reference-index |
| scripts/generate-checksums.ts | cold | documented CLI (README.md:204) |
| scripts/scan-skill-shape.ts | cold | skills:scan gate CLI |
| scripts/scan-section-shape-alignment.ts | cold | sections:scan gate CLI |
| scripts/validate-wireframe-contract.ts | cold | manual CLI |
| scripts/verify-astro-checksums.ts | cold | manual CLI |
| types/index.ts | compile-time | wide fan-in incl. external skills; rename-frozen |
| types/contracts.ts | compile-time | wide fan-in incl. external skills + workflow scripts; rename-frozen |

## Baseline deviations (pre-existing, identical on main)

- `test-library-injection.ts` fails one case at baseline: `dev-build-astro legacy injection remains byte-equivalent` — reproduced on main checkout before any edit. This makes `hooks:selftest`, `hooks:verify`, and `framework:verify` red at baseline through the && chain. Baseline captured per-test instead: 70/71 individual test commands PASS (artifacts/baseline-tests.txt). Acceptance for this leaf = no *new* failures vs that per-test baseline.

## Benchmark baseline

See artifacts/bench-baseline.tsv (N=15 medians, TAMDOMA_TEST_MODE=true, worktree cwd). All entries carry >2.9s headroom against their ceilings.
