# Parity Ledger — polish-hooks-pipeline

One row per changed file. Preservation clause: intentional fail-open exits, silent catches, and fallback parsing in these files are preserved byte-for-byte; violations are recorded in the deferred-findings ledger, not fixed here.

| File | Exports before → after | Frozen tokens present | Targeted tests run | Behavior delta |
|---|---|---|---|---|
| types/index.ts | unchanged (type-only) | n/a (no tokens in file) | hooks:typecheck, test-hook-syntax | none — removed dangling empty comment banner only |
| scripts/generate-checksums.ts | unchanged | n/a | hooks:typecheck + smoke run | none — comment-only |
| scripts/validate-wireframe-contract.ts | unchanged (none) | usage text/markers intact | hooks:typecheck, --help smoke | none — `any[]` → derived local type |
| scripts/verify-astro-checksums.ts | unchanged | all status strings/exit codes intact | hooks:typecheck, --help smoke | none — type/comment/unused-catch-binding only |
| scripts/scan-skill-shape.ts | unchanged | usage string, kind:'parse'/'size', markers intact | test-scan-skill-shape 33/33; skills:scan --json diff empty (excl. elapsed_ms) | none — readonly consts, `??` on null-typed values, non-mutating sort |
| scripts/scan-section-shape-alignment.ts | unchanged | usage string, error kinds intact | test-scan-section-shape-alignment 7/7; sections:scan --json diff empty (excl. elapsed_ms) | none — deduped repeated pure calls/object literal |
| pretool/pretool-task.ts | unchanged (none) | [BLOCK][subagent-skill-bypass], [BLOCK][resume-dispatch] intact | typecheck, test-hook-syntax, test-hook-runtime-overhead, test-checkpoint-gate-integration, test-resume-state-contract, test-mode-drift-pretool | none — `any`→NormalizedInvocation/EnforcementResult, catch hygiene, dead `enforcementStarted` removed |
| pretool/pretool-skill.ts | unchanged (none) | n/a | same suite | none — typed invocation/result, catch hygiene |
| pretool/pretool-read.ts | unchanged (none) | n/a | typecheck, test-hook-syntax | none — plan item: `(toolInput as any)` accessor typed in place via local ReadToolInput; nullable-artifact restructure (no `!`); catch hygiene |
| pretool/pretool-bash-astro-init.ts | unchanged (BLOCKED_PATTERNS, PROJECT_INDICATORS, isBlockedCommand, projectExists) | [BLOCK][scaffolding] intact | typecheck, test-hook-syntax | none — removed redundant `!` after never-returning guard, catch hygiene |
| pretool/pretool-grep.ts | unchanged (none) | non-registration untouched | typecheck, test-hook-runtime-overhead | none — catch hygiene only |
| userprompt/userprompt-controls.ts | unchanged (none) | all 9 control-token regexes byte-identical | typecheck, test-hook-syntax, test-checkpoint-gate-integration, test-resume-state-contract | none — catch typing, removed type-redundant `?.`, why-comment on existing `!` |
| posttool/posttool-core.ts | unchanged (all 6 exports intact) | HALT: MISSING_INPUT regex byte-identical (hoisted to module const) | typecheck, test-deliverable-verification-lifecycle, test-verification-gates, test-hook-runtime-overhead, hooks:parity 32/32 | none — struct-param emitBlueprintGitSignals (internal fn + single call site), regex hoisting (no /g flags, no lastIndex risk) |
| posttool/posttool-task.ts | unchanged (none) | SKILL_PREFIX_PATTERN, log-path patterns intact | typecheck, test-hook-runtime-overhead (drainAndExitAllow structure assertions green), test-workspace-state-scoping, hooks:parity | none — collapsed literally-duplicate if/else return branches in resolveTaskPhase |
| posttool/posttool-read.ts | unchanged (none) | n/a | typecheck, test-hook-syntax, hooks:parity | none — plan item: accessor typed in place via local ReadToolInput; unused import removed; catch typing |

Plan-item outcomes in posttool/:
- `drainAndExitAllow` homing in posttool-core.ts: **DEFERRED** — test-hook-runtime-overhead.ts:85-103 asserts the helper definition and try/catch body exist inside each of posttool-task.ts and posttool-skill.ts; moving it breaks a frozen test outside this leaf's edit scope.
- `frontmatter-utils` adoption in readStateContext: **REJECTED by fixture gate** — artifacts/frontmatter-gate-result.txt shows quoted and malformed frontmatter diverge (regex keeps quotes and misparses to mode:direct where js-yaml strips quotes / errors). Hand-rolled parser kept byte-identical.
- posttool-skill.ts and posttool-git-executor.ts: reviewed, no changes needed (already conformant; preservation clause applies to their fail-open paths).

| validation/validate-spec-path.ts | escapeRegex newly exported (additive); KNOWN_AGENTS const removed (verified zero importers anywhere) — replaced by module-internal memoized getKnownAgents(); reloadKnownAgents export kept, now resets memo | [BLOCK] path messages intact | typecheck, test-hook-syntax, test-workspace-state-scoping, test-path-security-golden, test-normalize-agent-canonicalization | none — plan lever: orchestrator.md read deferred from import time to first use (loadKnownAgents never throws, so no import-time failure surfacing was lost) |
| validation/validate-orchestrator-work.ts | unchanged (5 exports intact) | [BLOCK][orchestrator-write], [BLOCK][user-phase-write], [BLOCK][resume-dispatch] intact | typecheck, test-hook-syntax, test-user-phase-gate, test-resume-state-contract, test-workspace-state-scoping | none — plan item: local escapeRegex copy replaced by import from validate-spec-path (byte-identical implementation, same-process import, no new cross-folder edge) |
| validation/validate-parallel-execution.ts | unchanged (all exports intact; internal fns gained optional reader param with self-read default) | PARALLEL_EXECUTION_MANDATE_VIOLATION + all [BLOCK]/[NOTICE] parallel tokens intact | typecheck, test-parallel-execution-mandate, test-batch-prep-enforcement | none — plan lever: one lazily-memoized state.md read per validateParallelExecution call threaded through both former read sites; reads stay inside original try/catch; dead unused inferPhaseDefaultSubroutine wrapper removed |

## validation/ generic-polish pass (15 files changed, per-file commits de3eca69..af1dbb73; 2 unchanged)

| File | Exports | Frozen tokens | Targeted tests | Behavior delta / edit |
|---|---|---|---|---|
| freshness-predicates.ts | unchanged | yes | test-resume-state-contract 26/26 | none — regex hoist |
| skill-naming.ts | unchanged | [WARN][skill-naming] intact | test-hook-syntax 32/32 | none — regex hoists; removed provably unreachable prefix double-check (VALID_PREFIXES set verified identical to SKILL_NAME_PATTERN alternation; "Invalid prefix" string had zero references) |
| validate-log-size.ts | unchanged | WARN/BLOCK log-size byte-identical | test-hook-syntax | none — regex hoist, comments |
| validate-mode-source.ts | UNCHANGED (already conformant; only regex is g-flagged, excluded from hoisting) | | | |
| validate-skill-invocation.ts | unchanged | [NOTICE][skill-path-required] intact | test-skill-invocation-guard 4/4 | none |
| validate-producer-consumer-bindings.ts | UNCHANGED (already conformant) | | | |
| validate-body-blocks.ts | unchanged | yes | content-path 13/13, hook-syntax | none |
| validate-tool-budget.ts | unchanged | yes | test-hook-syntax | none — dead import, catch bindings, regex hoists |
| validate-section-contract.ts | unchanged | yes | content-path, hook-syntax | none |
| validate-paragraph-rhythm.ts | unchanged | yes | test-paragraph-rhythm 7/7, content-path | none — 10 regex hoists, StackingResult discriminated union |
| validate-placeholders.ts | unchanged | yes | test-hook-syntax | none |
| validate-batch.ts | unchanged | yes | batch-prep 23/23, manifest-enforcement 21/21, content-path, hook-syntax | none — dead const/import removed, regex hoists |
| validate-yaml-frontmatter.ts | unchanged | frozen fallback parser untouched | blueprint-extension 4/4, phase-decomposition, validate-mode-source 13/13 | none — no-op ternary removed, path regex hoists |
| validate-state-transition.ts | unchanged | frozen fallback untouched | test-hook-syntax | none — dead extractPhase removed (zero refs) |
| validate-skill-deps.ts | unchanged | frozen fallback untouched | test-hook-syntax | none — dead OPTIONAL_ENTRY_FIELDS removed (zero refs) |
| validate-phase-sequence.ts | unchanged | all [BLOCK] strings byte-identical; frozen fallback untouched | parallel-with-phase-flow, workspace-state-scoping 15/15 | none |
| validate-handoff-schema.ts | unchanged (no split) | yes | 7 handoff/contract suites, 170 cases, 0 failed | none — both `any` casts replaced, const/pure-helper hoists |

Environment note: hooks:parity is sensitive to a leftover gitignored `.spec/orchestrator/state.md` written by earlier test runs (fails 6 cases when present; also reproduces on main). Verified 32/32 green after moving the stale artifact aside.
