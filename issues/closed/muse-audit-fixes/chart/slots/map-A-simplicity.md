# Verify A-2: muse-audit S1-S24 against live code (HEAD e29d584ff)

Note: nearly every line number in muse-audit.md and .temp/muse-audit-infra.md is stale (e.g. git-messages.ts is 195 lines, audit cites 558-736). Findings below use live lines. All paths relative to `.claude/hooks/` unless absolute.

Legend: BP = fix preserves runtime behavior.

## S1 VALID
- `infrastructure/enforcement/rules/context-embed.ts:52-60` and `infrastructure/enforcement/rules/manifest-enforcement.ts:34-46` are the same algorithm (backslash normalize, `.spec` -> `resolveRepoPathField`, leading `/` -> repoRoot join, non-absolute -> repoRoot join, absolute passthrough). Comment at manifest-enforcement.ts:31-33 only rejects a `resolveInRepo` composition, not sharing between the two.
- BP: yes, if the helper is the exact copy. Tests: context-embed.test.ts, manifest-enforcement.test.ts.

## S2 VALID (with a correction)
- `infrastructure/git-messages.ts:17-28` (`resolveBranchType`) and `:183-195` (`resolveCommitType`). Same prefix chain. Return values differ per prefix; note `write-` -> `feature/` in branch but `docs` in commit, and `arch-`/`design-`/`write-` are grouped in branch but split in commit. A shared classifier needs a distinct kind for `write-` (7 kinds: fix, dev, arch-design, write, test, admin-meta, cast).
- BP: yes with the 7-kind table. Test: git-messages.test.ts.

## S3 VALID
- `push` defined at `override-validator.ts:20-22`, `run-manifest-validator.ts:22-24`, `recipe-validator.ts:30-32`, byte-identical. All three import from `pack-manifest-shared.ts` (lines 7, 5, 10). `pack-manifest-shared.ts` has no `push` helper today (inline `errors.push` at 233+).
- BP: yes. Tests: override-validator.test.ts, run-manifest-validator.test.ts, recipe-validator.test.ts, pack-manifest-shared.test.ts.

## S4 VALID
- `infrastructure/hook-state-checkpoint.ts:62` and `:87`, both `/\n## Pending Checkpoint[\s\S]*?(?=\n## |$)/`. Non-global, so a shared constant is safe for `.test` + `.replace`.
- BP: yes. No dedicated test file (no hook-state-checkpoint import in tests/).

## S5 VALID
- `infrastructure/handoff-resolver.ts:661-684` and `:800-826`. Same `overlayPathError` -> `addOverlayPathSecurityAmbiguity`, `type==='path' && !fileExists` -> `addOverlayMissingAmbiguity`, then conditional `addVerification` with identical reason string. Only terminal step differs (write input + RESOLVED vs return boolean).
- BP: yes. Test: handoff-resolver.test.ts.

## S6 VALID
- `handoff-resolver.ts:8` imports `resolveInRepo`; no use in file (grep: only line 8). `prior-log` branch at `:933-935` fills `values['prior-log']`; nothing reads that key (returned object at 947+ reads mode/overlay/existing-handoff/blueprint/phase/scope/workspace/project only). No caller passes `--prior-log` anywhere in repo (skills, workflow, integrations, tests, docs): grep hits only the source and the audit.
- BP: yes. Repeated `--prior-log` would overwrite instead of accumulate after the fix, but the value is never read. Test: handoff-resolver.test.ts.

## S7 VALID
- `enforcement/rules/pending-log-read.ts:27-29` `appliesTo.tools: ['Skill']`; ternary at `:51`. `'Tasks'` branch unreachable.
- BP: yes. Test: pending-log-read.test.ts.

## S8 VALID
- `infrastructure/skill-registry.ts:422-429`. `skillWithManifest` is selected by `inputs !== null`; type is `InputManifest | null` (skill-registry.ts:24, types/contracts.ts:67) and `parseInputs` (`:150`) returns only an object or `null`. So `!x || x.inputs` is always true. FAIL branch dead; the `catch` FAIL path at 430-433 stays.
- BP: yes. `runSelfTest` only called from the module's own CLI block (`:474`); no test exercises it.

## S9 VALID
- `infrastructure/hook-state-core.ts:114-120` and `:147`. `getEnforcement('lock_stale_threshold_ms')` returns `10000`; `|| 10000` dead. No other callers repo-wide.
- BP: yes. Test: hook-state.test.ts, declared-output-window.test.ts (lock behaviour).

## S10 VALID
- `hook-state-core.ts:123` defines cwd-relative `STATE_PATH`; re-exported at `hook-state.ts:39`. Repo-wide grep: every other `STATE_PATH` hit is a local `const`/`let` in tests, the test harness (`tests/harness/run-hook.ts:66`), or an unrelated skill fixture. No import of the export. `hook-syntax.test.ts:129` EXPECTED_EXPORTS for hook-state.ts does not list it.
- BP: yes. Checksums: hook-state-core.ts and hook-state.ts are tracked in checksums.json.

## S11 VALID
- `hook-state-core.ts:420-424` `withState`; re-export `hook-state.ts:39`. No callers (only a closed issue plan.md mentions it). Not in hook-syntax EXPECTED_EXPORTS.
- BP: yes.

## S12 VALID (fix needs care)
- `infrastructure/subroutine-registry.ts:99-124` and `:141-165`. Same exists/read/extractFrontmatter/isFrontmatterError sequence. Error surfaces differ: the inputs loader emits two distinct `console.warn` messages (frontmatter error vs read throw, `:154` and `:163`). A tagged result must distinguish `frontmatter-unparseable` from `read-failed` (or carry the raw source) to keep both messages byte-identical.
- BP: yes only if the two warn strings and the `absent`/`present` semantics are kept. Tests: handoff-resolver.test.ts, validate-handoff-schema.test.ts, parallel-execution-mandate.test.ts, extension-verify-gates.test.ts.

## S13 VALID
- `infrastructure/browser-policy.ts:81-82`, identical literal, used at `:223` and `:245`. Non-global regex, sharing is safe.
- BP: yes. Tests: browser-policy.test.ts, browser-path-policy.test.ts.

## S14 PARTIAL
- `index.ts:54-73`, `:96-133`, `:135-152`. The enable/run/record/block-or-warn shape repeats, but the variants are not identical: yaml-frontmatter adds `result.fatal ||` (`:68`); log-size and log-route print `result.warnings` before the allowed check (`:100`, `:109`) and validateWarnings then runs three unprofiled checks (size, tool-budget, naming). A `runProfiledCheck` helper needs `fatal` and `warnings` handling to preserve output order and block conditions.
- BP: yes if the helper carries both extras. Reason for PARTIAL: "same shape" overstated. Tests: no direct index.ts test beyond hook-syntax.test.ts exports; validate-*.test.ts cover the validators, not the gate wiring.

## S15 PARTIAL
- `infrastructure/validation-profile.ts:27-81`. Severities confirmed:
  - strict: all 13 BLOCK.
  - balanced: spec-path, state-transition, handoff-schema, skill-invocation, phase-sequence, parallel-execution, placeholders, log-route BLOCK; body-blocks, paragraph-rhythm, section-contract, yaml-frontmatter, log-size WARN.
  - fast: same six safety + log-route BLOCK; placeholders WARN; body-blocks, paragraph-rhythm, section-contract OFF; yaml-frontmatter, log-size NOTICE.
- Correction: 7 keys are constant BLOCK across all profiles, not 6. `log-route` is categorized `safety` (`:97`) and is BLOCK everywhere. `placeholders` is `quality` and varies (BLOCK/BLOCK/WARN).
- BP: severities unchanged with a spread. Key iteration order changes (CLI dump at `:180` and `getAllProfiles`) if the safety base is spread first; no test asserts order. Test: frontmatter-fence-closure.test.ts only (no validation-profile.test.ts).

## S16 PARTIAL
- `infrastructure/hook-logger.ts:182-211`. The three readers already share `parseRawHookStdin` (`:127`) and `hookStdinData` (`:133`); they differ in lenient vs required tool extraction and in error surface (null / result+raw / result). Consolidation gain is small.
- Entry-point count is 10, not 9:
  1. `index.ts:236` (required)
  2. `pretool/pretool-skill.ts:25` (required)
  3. `pretool/pretool-bash-astro-init.ts:121` (required)
  4. `pretool/pretool-web-surface.ts:13` (result)
  5. `userprompt/userprompt-controls.ts:241` (result)
  6. `pretool/pretool-read.ts:47` (lenient)
  7. `pretool/pretool-grep.ts:13` (lenient)
  8. `posttool/posttool-read.ts:61` (lenient)
  9. `posttool/posttool-skill.ts:467` (lenient)
  10. `posttool/posttool-git-executor.ts:19` (lenient)
- BP: yes if exported signatures stay. No test imports the readers directly; entry points are exercised via tests/harness.

## S17 VALID
- `infrastructure/safe-require.ts` exports `ErrorTypes`, `classifyError`, `safeRequire`, `safeRequireAll`, `validateModuleSyntax`. Repo-wide grep: only `tests/hook-syntax.test.ts:26` (syntax file list) and `:128` (EXPECTED_EXPORTS), `README.md:28`, `checksums.json:59`. No runtime importer in hooks, skills, workflow, integrations, shared.
- BP: yes. Deleting requires removing both hook-syntax rows; README.md:28 tree line and checksums.json row become stale.

## S18 VALID
- `infrastructure/gates.ts`. Production callers only in `hook-state-gates.ts:54,55,102,103` (`fromLegacyFormat`, `isGateActive`) and `:9` (`TIMING_DEFAULTS`). `createGate`, `consumeGate`, `clearGate`, `updateGateStatus`, `getRemainingTTL`, `isGateExpired`, `toLegacyFormat` appear only in `gates.ts` and `tests/gates.test.ts` (44 references).
- Caveat: `fromLegacyFormat` (`:207`) calls the private `getTiming`; keep `getTiming` and `GATE_TYPES`. `createGate` uses `getTiming` at `:73`, so deletion removes one of its two callers.
- BP: yes. Test: gates.test.ts (must delete the matching cases).

## S19 VALID
- `gates.ts:21-23`: `TIMING_DEFAULTS[key] || 300000`. `hook-state-gates.ts:16`: `TIMING_DEFAULTS[key] || 0`. Two fallbacks confirmed.
- Live keys: gates.ts callers use `GATE_TYPES[*].ttlKey` = `pending_halt_ttl_ms`, `parallel_override_ttl_ms` (null ttlKeys are guarded before the call). hook-state-gates uses the same two keys. Both exist in `TIMING_DEFAULTS` (`:16-19`, 1800000 and 300000). Unifying on either fallback changes no live value.
- BP: yes. Tests: gates.test.ts; no hook-state-gates test.

## S20 VALID
- `infrastructure/checksum-utils.ts:111-123` and `:128-146`. Same loadRegistry / backslash normalize / timestamp / saveRegistry; content variant adds `type` and `sections`.
- BP: yes. No test imports checksum-utils.

## S21 VALID (note on load timing)
- `pretool/pretool-skill.ts:51`, `:55`, `:117` use `require` inside `main`; `:12-19` are top-level imports. Rules are not loaded at import (`engine.ts:51` `loadRules` is called from `getApplicableRules`/`listRules` only), and nothing under validation/ or infrastructure/ imports back into pretool/, so no cycle.
- Behavioral note: with top-level imports the modules load before the `exitAllow()` fast path at `:48-50` for non-framework skills. Decision output unchanged; only startup cost for that path grows. hook-runtime-overhead.test.ts:23 spawns pretool-skill.ts directly, so a timing budget there could move.
- BP: yes for decisions. Tests: pretool-skill.test.ts (via harness), hook-runtime-overhead.test.ts.

## S22 PARTIAL
- `enforcement/rules/parallel-execution.ts:19-21` untyped `require`. The comment is accurate: `ValidateParallelParams` (`validation/validate-parallel-execution.ts:65-75`, not exported) requires `skillName: string`, `fullSkillPath: string`, `handoffOptions?: HandoffOptions | null`, while the rule passes `invocation.skillName: string | null` (types/index.ts:84), `invocation.skillPath: string | null` (`:90`) and `handoff.options: unknown` (types/contracts.ts:129). A typed import fails `hooks:typecheck` without casts or a signature widening.
- BP: a cast-based fix preserves behavior; widening the signature is a change to validate-parallel-execution. Not a drop-in "same function, checked signature". Tests: parallel-execution-mandate.test.ts, registry-path-normalization.test.ts, validate-parallel-execution.test.ts.

## S23 INVALID as stated
- `infrastructure/paths.ts:84-99` `normalizeRepoRelative` vs `.claude/skills/_shared/libraries/repo-paths/index.ts` `normalizePath` (`:69-74`) and `repoRelativePath` (`:138-154`).
- Boundary: hooks already import from skills. `paths.ts:12-33` imports and re-exports `normalizePath`, `repoRelativePath`, `repoRoot`, `rootSpecDir`, etc. from that library; `scripts/scan-section-shape-alignment.ts:19` imports `skills/_shared/schemas`. tsconfig.hooks.json include lists only hooks and workflow, but tsc follows imports. No import-boundary test for hooks->skills exists (integrations/verify.ts `assertImportBoundary` covers integrations only). So the boundary claim is fine.
- Outputs are not the same:
  1. `./foo`: paths.ts strips `./` (`:85`) -> `foo`; `repoRelativePath` keeps `./foo`.
  2. `"foo"` or ` foo `: `repoRelativePath` trims and unquotes via `normalizePath`; paths.ts does not. Audit says both strip quotes; paths.ts does not.
  3. Exact repo root: paths.ts returns the absolute path minus leading slash (`home/ivan/...`); `repoRelativePath` returns `''`.
  4. Trailing-slash specRoot handling differs (`:87` strips, library does not), harmless because `path.resolve` never yields one.
- Callers that would see the difference: `hook-state-tracking.ts:179,306,308`, `posttool-skill.ts:423`, `pretool/declared-output-window.ts:4`, `validation/validate-orchestrator-work.ts:110,241,296,308`. Keys stored in `.hook-state.json` are compared with this function, so a change to `./` handling can break window/pending-log matching.
- BP: no. A wrapper over the library changes outputs for `./`, quoted, whitespace, and root-equal inputs. paths.test.ts has no normalizeRepoRelative cases.

## S24 PARTIAL
- Live diff of the six files:
  - `tsconfig.hooks.json`: target ES2022, lib [ES2023], module es2022, moduleResolution node, resolveJsonModule, no isolatedModules, no types; include hooks + workflow; exclude tests.
  - `tsconfig.tests.json`: extends hooks, strict false, noImplicitAny false, own include (trailing comma in JSON, tolerated by tsc).
  - `tsconfig.skills.json`: module ESNext, moduleResolution bundler, isolatedModules, no lib, no resolveJsonModule, no types.
  - `tsconfig.ahrefs.json`, `tsconfig.fingerprint.json`: identical to skills plus `types: ["bun"]`.
  - `tsconfig.hooks-tests-fixtures.json`: module commonjs, moduleResolution node, types bun, no forceConsistentCasingInFileNames, no isolatedModules, no lib.
- Common subset across all six: target ES2022, strict, esModuleInterop, skipLibCheck, noEmit. `forceConsistentCasingInFileNames` is absent from fixtures but defaults to true on TS 5.9.3 (installed), so adding it to a base is a no-op. `types` cannot go in the base (three configs omit it, which means "all @types"). include/exclude/paths are not merged by `extends`; each child must keep its own include. No `paths`/`rootDir` set anywhere.
- BP: identical effective options only if the base holds the 5-option common subset and every child restates module/moduleResolution/lib/isolatedModules/resolveJsonModule/types. The audit's "one base" reads as more sharing than the files allow; the real win is the skills/ahrefs/fingerprint trio.

## Test coverage summary
Dedicated test per touched module: git-messages, gates, handoff-resolver, browser-policy, paths, manifest-enforcement, context-embed, pending-log-read, override-validator, run-manifest-validator, recipe-validator, hook-state (core), pretool-skill (harness), parallel-execution-mandate.
No dedicated test: hook-state-checkpoint (S4), skill-registry selftest (S8), subroutine-registry (S12, indirect via validate-handoff-schema), validation-profile (S15), hook-logger readers (S16), safe-require (S17, hook-syntax rows only), hook-state-gates (S19), checksum-utils (S20), index.ts gate wiring (S14).

## checksums.json
`.claude/hooks/checksums.json` tracks every file named in S1-S24 (index.ts, all infrastructure/*.ts including enforcement rules, pretool-skill.ts, paths.ts, safe-require.ts). Any edit needs `bun .claude/hooks/scripts/generate-checksums.ts` (README.md:203). No script in `hooks:verify:core` and no test reads checksums.json, so drift is not enforced, only documented. S17 deletion also leaves a stale row until regen and a stale README.md:28 tree line.
