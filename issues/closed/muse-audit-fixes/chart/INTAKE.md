# Intake: muse-audit-fixes

## Scope
Drain the 2026-09-13 muse audit of the hook and workflow code into leaves. Destination: the registered `framework` repo. Grouping: one epic, five issues by verification surface, parallel leaves inside each. Five findings dropped as not behavior-preserving (S23, C4, P7, S21, C2), six settled by operator questions.

## Provenance
- Operator: muse-audit.md at repo root, session 2026-09-14 (`/chart-issues @muse-audit.md`, slot B codex)

## Source: operator muse-audit.md
# Muse audit — 2026-09-13

Scope: `.claude/hooks`, `.claude/workflow/scripts`, `integrations`, `shared`, `package.json` scripts, `tsconfig*.json`. Excluded: tests as audit targets, `node_modules`, `issues/worktrees`, `.temp`.
Method: full read of hook core plus a deep review of all 62 files under `.claude/hooks/infrastructure` (detail in `.temp/muse-audit-infra.md`).
Rule: every finding below has a concrete fix that preserves runtime behavior. No functionality changes proposed. Items without such a fix are listed under Skipped.

Values applied: simplicity/clarity/elegance first, then function over form, cost, speed, quality.

## Bugs

### B1 Lost-update race on `pending_log_reads` and other hook state
Files: `.claude/hooks/infrastructure/hook-state-tracking.ts` (set/clear log read, cohort, verification gate), `hook-state-core.ts` (`updateToolCallCount`), `git-signals.ts` (queue writers).
All do unlocked `readHookState` then `writeHookState`. The write lock only preserves `active_declared_output_windows` from disk, so two workers in the same window clobber each other's `pending_log_reads` entries and silently disable the spawn block.
Fix: route these mutations through the existing `mutateHookStateStrict`, already used by the declared-output-window functions in the same file. Same transitions and return values.

### B2 Deliverable verification resolves `.spec` against the wrong root under a test spec root
File: `.claude/hooks/infrastructure/deliverable-verification.ts:285-287`.
Local `resolveRepoRelativePath` joins `.spec/...` onto the repo root directly. Every sibling routes through `resolveRepoPathField`, which honors `TEST_SPEC_ROOT_ENV`.
Fix: delegate to `resolveRepoPathField`. Identical in real runs, correct under test roots.

### B3 Unescaped slug in import-boundary regex
File: `integrations/verify.ts` (`assertImportBoundary`).
`new RegExp(`${integration}/...`)` treats slug characters as regex. Current slugs are safe, any future `.` or `+` in a slug silently changes the check.
Fix: escape the slug before building the pattern. Same behavior today.

## Bottlenecks

### P1 Bare-name blueprint resolution costs O(P²) manifest parses
File: `.claude/hooks/infrastructure/blueprint-resolution.ts:225-322`.
Each `resolveBlueprintInPackage` call re-runs `listWorkspacePackages` (readdir plus a YAML read per package), and one resolution calls it up to 2+P times.
Fix: compute the package list once in the caller and pass it (or a manifest map) down. Same reads, same order.

### P2 Phase-skill cache is checked after the expensive work
File: `.claude/hooks/infrastructure/phase-actor.ts:539-626`.
`getActivePhaseSkill` runs a full state read, blueprint parse, and extension registry scan before consulting its TTL cache, so the cache only skips cheap `existsSync` calls.
Fix: cache the snapshot keyed on state path plus `mtimeMs` inside the same TTL. One stat replaces the scan; a changed mtime already invalidates.

### P3 Extension schema YAML re-read per extension
File: `.claude/hooks/infrastructure/extension-registry.ts:248-272`.
`validateExtensionManifest` loads and parses `extension.schema.yaml` for every extension directory.
Fix: load once in `readExtensionRegistry`, pass down as an optional parameter defaulting to the current loader. Exported signature stays compatible.

### P4 `verifyAll` re-reads the checksum registry once per file
File: `.claude/hooks/infrastructure/checksum-utils.ts:284-335`.
`verifyAll` loads the registry, then each `verifyChecksum` call loads it again: F+1 reads for F files.
Fix: iterate the already-loaded entries, or extract a `verifyAgainstEntry` helper shared by both functions.

### P5 Policy scan walks the same trees up to 4 times
File: `.claude/hooks/infrastructure/default-browser-policy.ts:339-446`.
`.claude/skills` is walked twice by the candidate collector and again by the instruction-surface collector; other roots repeat too.
Fix: walk each root once, derive all gather lists by filtering the cached arrays.

### P6 Skill lookup is a linear scan on a hot path
File: `.claude/hooks/infrastructure/skill-registry.ts:282-295`.
`getSkillByName` runs `skills.find` per call; several rules call it multiple times per hook invocation.
Fix: build a `nameMap` once in `buildSkillRegistry` next to the existing `aliasMap`.

### P7 Enforcement rules reloaded from disk on every hook call
File: `.claude/hooks/infrastructure/enforcement/engine.ts` (`loadRules`, `getApplicableRules`).
Every `runEnforcement` does `readdirSync`, 12 `require` calls, validation, and sort. `require` caches modules but the scan and validation repeat.
Fix: cache the validated sorted array at module scope keyed by resolved dir; bypass the cache when `TAMDOMA_DEV_MODE` is true so hot reload keeps working.

### P8 Tracked-changes check spawns git 3 times
File: `.claude/hooks/infrastructure/git-ops.ts` (`gitTrackedChanges`).
Runs `diff HEAD`, `diff --cached`, and `ls-files --others`, then dedupes. One `git status --porcelain` parse yields the same file set.
Fix: single status call, parse paths. Same result, one subprocess.

### P9 Pending-log reconciliation does one disk read per entry
File: `.claude/hooks/infrastructure/hook-state-tracking.ts` (`reconcilePendingLogReads`, `matchDeclaredOutputWindow`).
Each entry calls `matchDeclaredOutputWindow`, which calls `readHookState(true)`, bypassing the cache every time.
Fix: read the windows map once in `reconcilePendingLogReads` and match entries against it.

## Simplicity

### S1 Identical path-resolution algorithm in two rules
Files: `enforcement/rules/context-embed.ts:227-237`, `enforcement/rules/manifest-enforcement.ts:387-399`.
Same normalize, `.spec` branch, leading-slash branch, absolute passthrough. The comment in one file argues against a `paths.ts` composition, but the two copies are interchangeable with each other.
Fix: extract one shared helper, call from both.

### S2 Branch/commit type classifiers duplicate the prefix table
File: `.claude/hooks/infrastructure/git-messages.ts:558-569,724-736`.
`resolveBranchType` and `resolveCommitType` repeat the same `startsWith` chain, differing only in return values.
Fix: one prefix classifier plus two lookup maps.

### S3 Same `push` error helper defined 3 times
Files: `override-validator.ts:437-439`, `run-manifest-validator.ts:536-538`, `recipe-validator.ts:276-278`.
Fix: export `pushValidationError` from `pack-manifest-shared.ts`, which all three already import.

### S4 Same checkpoint regex literal written twice
File: `.claude/hooks/infrastructure/hook-state-checkpoint.ts:62,87`.
Fix: hoist to a module constant so the two replace paths cannot drift.

### S5 Overlay path-validation block duplicated
File: `.claude/hooks/infrastructure/handoff-resolver.ts:661-684,800-826`.
Same security check, existence check, verification sequence; only the terminal step differs.
Fix: extract `checkOverlayEntryPath`, keep each caller's terminal step.

### S6 Dead `--prior-log` flag and dead import
File: `.claude/hooks/infrastructure/handoff-resolver.ts:8,930-938`.
`resolveInRepo` is imported but unused. The `prior-log` branch accumulates values no code reads.
Fix: delete both. The flag then falls into the generic parser path, which is equally unread.

### S7 Unreachable ternary branch
File: `enforcement/rules/pending-log-read.ts:87`.
`invocation.tool === 'Skill' ? 'skills' : 'Tasks'` inside a rule that only applies to `Skill`.
Fix: use the literal.

### S8 Self-test branch that can never fail
File: `.claude/hooks/infrastructure/skill-registry.ts:420-433`.
`!skillWithManifest || skillWithManifest.inputs` is always true by construction, so the FAIL branch is dead.
Fix: keep the pass path, delete the dead branch.

### S9 Lookup indirection over a single constant
File: `.claude/hooks/infrastructure/hook-state-core.ts:114-120,147`.
`ENFORCEMENT_DEFAULTS` has one key; `getEnforcement` can only return 10000, making the `|| 10000` fallback dead.
Fix: `const LOCK_STALE_THRESHOLD = 10000`, delete the map and getter.

### S10 `STATE_PATH` export points at the wrong path
File: `.claude/hooks/infrastructure/hook-state-core.ts:123`, re-exported by `hook-state.ts:39`.
A cwd-relative join that ignores workspace scoping; the real path comes from `getStatePath`. No production or test consumer.
Fix: delete the export from both files.

### S11 `withState` is dead API with the B1 race built in
File: `.claude/hooks/infrastructure/hook-state-core.ts:420-424`, re-exported by `hook-state.ts:39`.
No callers. It also performs the unlocked read-modify-write described in B1.
Fix: delete the function and its re-export.

### S12 Two subroutine loaders duplicate read plus frontmatter logic
File: `.claude/hooks/infrastructure/subroutine-registry.ts:472-539`.
Same exists, read, parse, and error handling; only the extracted field differs.
Fix: one `readSubroutineFrontmatter` returning a status-tagged result, two thin field extractors.

### S13 Identical regex under two names
File: `.claude/hooks/infrastructure/browser-policy.ts:81-82`.
Fix: one `BROWSER_TOKEN_PATTERN` used by both classifiers.

### S14 Triplicated profile-gate pattern in the Write/Edit entry point
File: `.claude/hooks/index.ts` (`validateProfiledFrontmatter`, `validateWarnings`, `validateContentStructure`).
Same enable, run, record, block-or-warn shape repeated per check.
Fix: one `runProfiledCheck` helper. Same order, same messages, same exit behavior.

### S15 Profile table triplicates 13-key maps
File: `.claude/hooks/infrastructure/validation-profile.ts`.
Six safety keys are identical `BLOCK` across strict, balanced, and fast; only quality severities vary.
Fix: a shared safety base plus per-profile quality overrides via spread. Resulting severities unchanged.

### S16 Three stdin readers over one grammar
File: `.claude/hooks/infrastructure/hook-logger.ts:182-211`.
Lenient, result-with-raw, and strict-required variants each with their own parse path, used by 9 hook entry points.
Fix: one internal parse with a strict option; keep all three exported signatures as thin wrappers.

### S17 `safe-require` has zero runtime callers
File: `.claude/hooks/infrastructure/safe-require.ts`.
Only `hook-syntax.test.ts:128` references it, asserting the exports exist. Its `validateModuleSyntax` runs `vm.Script` over TypeScript source, which cannot validate TS.
Fix: delete the module and remove its row from the export test. Runtime behavior unchanged.

### S18 Gate helpers are tested but never used in production
File: `.claude/hooks/infrastructure/gates.ts`.
Only `fromLegacyFormat`, `isGateActive`, and `TIMING_DEFAULTS` have production callers. `createGate`, `consumeGate`, `clearGate`, `updateGateStatus`, `getRemainingTTL`, `isGateExpired`, `toLegacyFormat` are exercised solely by `gates.test.ts`.
Fix: delete the unused helpers with their tests. Runtime behavior unchanged.

### S19 Two `getTiming` helpers with different fallbacks
Files: `gates.ts` (fallback 300000), `hook-state-gates.ts:16` (fallback 0).
Fix: export one `getTiming` from `gates.ts` and use it in both. Values for existing keys unchanged.

### S20 Checksum writers duplicate load and store steps
File: `.claude/hooks/infrastructure/checksum-utils.ts` (`updateChecksum`, `updateContentChecksum`).
Same registry load, path normalize, timestamp, and save.
Fix: one shared store helper. Complements P4 on the read side.

### S21 Hook entry point mixes `require` with ESM imports
File: `.claude/hooks/pretool/pretool-skill.ts`.
Requires enforcement, resume validation, and declared-output-window inside `main` while everything else uses top-level imports.
Fix: top-level imports. Same modules, loaded once.

### S22 Untyped `require` with an apologist comment
File: `enforcement/rules/parallel-execution.ts:567`.
Fix: typed import of `validateParallelExecution`. Same function, checked signature.

### S23 Two path-normalization layers do the same job
Files: `.claude/hooks/infrastructure/paths.ts` (`normalizeRepoRelative`), `.claude/skills/_shared/libraries/repo-paths` (`normalizePath`, `repoRelativePath`).
Both strip quotes and slashes and fold the spec root case-insensitively.
Fix: implement the `paths.ts` wrapper in terms of the shared library. Same outputs.

### S24 Six tsconfigs repeat the same compiler options
Files: `tsconfig.hooks.json`, `tsconfig.tests.json`, `tsconfig.skills.json`, `tsconfig.ahrefs.json`, `tsconfig.fingerprint.json`, `tsconfig.hooks-tests-fixtures.json`.
Fix: one `tsconfig.base.json` with `extends`, following the precedent `tsconfig.tests.json` already sets. Effective options unchanged.

## Cost and speed

### C1 Verify chain runs read-only checks sequentially
File: `package.json` (`framework:verify:core`, `hooks:verify:core`).
60-plus sequential steps. The typecheck and lint steps are pure reads over overlapping file sets and provably independent.
Fix: run `hooks:typecheck`, `skills:typecheck`, `fingerprint:typecheck`, `ahrefs:typecheck`, and `lint` concurrently as one group. Same checks, less wall time. Wider parallelization needs a shared-state check first, so it is not proposed here.

### C2 Frontmatter helper normalizes newlines twice
File: `.claude/hooks/infrastructure/frontmatter-utils.ts:49-55`.
`removeFrontmatter` normalizes, then `splitFrontmatter` normalizes again: two full-string passes per call on the log-read path.
Fix: call `splitFrontmatter` once, normalize only the no-frontmatter return.

### C3 Lock wait allocates a buffer per retry
File: `.claude/hooks/infrastructure/hook-state-core.ts` (`acquireLock`).
A fresh `SharedArrayBuffer` plus view per 50ms retry iteration.
Fix: hoist one buffer outside the loop. Same wait semantics.

### C4 Edit reconstruction stats the file twice
File: `.claude/hooks/index.ts` (`getContent`).
`existsSync` on the raw path, then again on the resolved path, before a single read.
Fix: resolve first, stat once. Same content, one fewer syscall.

## Suggested order

B1, P7, P2, P1, P4, B2, S10, S11, S17, S9, S15, S14, S1, P6, P3, P5, P8, P9, S19, S3, S2, S5, S12, S20, S16, S23, S21, S22, S4, S7, S8, S13, S6, S18, S24, B3, C1, C2, C3, C4.

## Skipped (evaluated, no behavior-preserving fix)

- Stale `tool_calls_since` snapshot fires the pending-log block one call late. Reordering changes trigger timing.
- `loadRegistry` catch-all returns an empty registry on corruption. Throwing or warning changes output.
- Checkpoint rule demotes errors to warnings via broad catch. This fail-open is intentional.
- Hand-rolled `parseSimpleYaml` differs from js-yaml on null edges. Swapping flips existing checks.
- Module-load Ajv compiles. Lazy compile defers throw timing from import to first use.
- Path-security blocks everything starting with `.env`, including `.env.example`. Relaxing it widens access, which is a functionality change.
- `atomic-write` duplicates the tmp-plus-rename pattern from `hook-state-core`, but one is async and the other must stay sync. Merging crosses that boundary.
- Closing-fence regex also matches `---suffix`. Anchoring it changes malformed-input handling.
- `MAX_CHARS` and `VERBOSE` are read at import time. Lazy reads change env-override semantics for tests.

## Agent findings
Independent live-code verification by A (claude) and B (codex), merged in slots/map-merged.md with rebuttal in slots/map-rebuttal-B.md. All audit line numbers are stale; live lines are in the slot files. Verdicts: 22 ready as written, 5 ready with corrected contract (P3 lazy schema, S14 fatal+warnings, S15 seven invariant keys, S22 caller narrowing, S24 five-option base), 6 held on operator questions (B1, P9, P2, B2, P8, C1), 5 dropped (S23, C4, P7, S21, C2). S16 dropped by operator choice. Checksums.json carries 45 baseline CRLF mismatches; regen from committed bytes last, and again after rebase.
