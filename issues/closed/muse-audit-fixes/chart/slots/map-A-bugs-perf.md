# Verification of muse-audit.md findings B1-B3, P1-P9, C1-C4

Repo: /home/ivan/Work/infra/tamdoma/framework. All paths below are relative to the repo root unless absolute. No repo files were edited.

## Checksum registry facts (apply to every finding)

- `.claude/hooks/checksums.json` is produced by `.claude/hooks/scripts/generate-checksums.ts:22-40`: every `.ts` under `.claude/hooks/` recursively, excluding `node_modules/` and `scripts/`. Tests under `.claude/hooks/tests/` are included (202 entries).
- Nothing verifies that file at runtime or in the verify chain. `checksum-utils.ts:13` reads `specPath('checksums.json')` (the `.spec` registry, a different file). `hook-syntax.test.ts` only asserts exports. Regeneration is a repo convention (`.claude/hooks/README.md:203`, `learnings/LESSONS.md:27`: regen must be the last write to the hook tree).
- Regen needed: every finding that touches `.claude/hooks/**` (B1, B2, P1-P9, C2, C3, C4). Not needed: B3 (`integrations/`), C1 (`package.json`).

## Bugs

### B1 Lost-update race on hook state — VALID, fix PARTIAL

Evidence
- `hook-state-core.ts:363-395` `writeHookState`: lock covers only the write; `preserveStrictOwnedState` (346-357) re-reads disk and keeps only `active_declared_output_windows`. Every other field is overwritten with the caller's stale in-memory copy.
- Unlocked read-modify-write callers: `hook-state-tracking.ts:93-108` (`setPendingLogRead`), `113-141` (`clearPendingLogRead`), `215-225`, `231-249`, `267-280`, `293-297`; `hook-state-core.ts:430-447` (`updateToolCallCount`), `420-424` (`withState`); `git-signals.ts:56-69, 76-86, 111-126, 173-176, 182-185`.
- `mutateHookStateStrict` (`hook-state-core.ts:401-418`): acquires lock, `readHookStateFromDisk`, runs `fn`, `persistHookStateUnlocked`, releases. Already used at `hook-state-tracking.ts:28,39,49,185`.

Semantics check of the proposed fix
1. Preserved: state transitions, return values (`fn` returns the result), `normalizeHookState` on read (`parseStateFile:261-267` is shared), removal of `last_routing_decision` (`persistHookStateUnlocked:330-331`), cache invalidation.
2. Changed, minor: lock failure throws plain `Error` with no `emit('ERROR')` instead of `HookStateWriteError` plus emit (`363-378` vs `406-408`). No code catches `HookStateWriteError` (grep: only the definition), so no caller branches on it.
3. Changed, minor: `mutateHookStateStrict` always persists. Current early-return paths that do not write today would write an unchanged state: `clearPendingLogRead` with no map (`115`), `recordCohortPhaseCompletion` with no tracker (`233-237`). Side effects: `.bak` refresh, mtime, cache invalidation. Not observable to enforcement logic.
4. Incomplete: the audit's writer list omits `hook-state-gates.ts:40,68,87,116`, `hook-state-checkpoint.ts:133,188,245,255,271,286`, and `.claude/workflow/scripts/git-executor.ts:326`. Any of these still clobbers a concurrently written `pending_log_reads` entry. The race is only closed if every `writeHookState` caller moves, or `preserveStrictOwnedState` is widened. As proposed, the fix narrows the race window but does not remove it.

Tests: `hook-state.test.ts` (the concurrency test at 501-544 with `_concurrent-writer-helper.ts` asserts only valid JSON, not lost updates), `pending-log-read.test.ts`, `posttool-read.test.ts`, `posttool-skill.test.ts`, `verification-gates.test.ts`, `git-signals.test.ts`, `git-executor.test.ts`, `declared-output-window.test.ts`. Checksums regen: yes.

### B2 Deliverable verification resolves `.spec` against repo root — VALID, "identical in real runs" PARTIAL

Evidence
- `deliverable-verification.ts:17,28-30`: `resolveRepoRelativePath` strips leading slashes and calls `resolveInRepo` (`repo-paths/index.ts:84-86`, plain `path.join(repoRoot(), ...)`). Used at lines 56, 79, 101.
- `resolveRepoPathField` (`repo-paths/index.ts:120-136`) routes `.spec/...` through `specBaseDir()` (`88-91`), which honors `TAMDOMA_TEST_SPEC_ROOT`. `bunfig.toml` preloads `spec-sandbox-preload.ts`, which sets that env for every test run, so under tests this module checks `<repo>/.spec/...` while every other module checks the sandbox. Bug confirmed.

Behavior difference in real runs (no test env)
1. Repo-relative and `/.spec/...` inputs: identical output.
2. Absolute non-marker paths (`/home/x/f.md`): current returns `<repo>/home/x/f.md`; `resolveRepoPathField` returns `/home/x/f.md` (`index.ts:111-113`, `path.resolve`). Different result, arguably a second fix, but not "identical".
3. Quoted or padded inputs: `normalizePath` (`73-78`) trims and strips quotes; current does not. Inputs come from handoff `outputs.*` values and `- ` list items in the log (`deliverable-verification.ts:66-84`), so this is reachable.

Tests: `deliverable-verification.test.ts` (uses `.tmp/...` cwd-relative paths, unaffected either way), `hook-runtime-overhead.test.ts`. Checksums regen: yes.

### B3 Unescaped slug in import-boundary regex — VALID, fix preserves behavior

Evidence: `integrations/verify.ts:17-18` builds `new RegExp(\`${integration}/...\`)`. Current slugs (`docs`, `hyperframes`, `lens`, `portal`, `seo-spider`) contain only literal characters; `-` is literal outside a character class. Escaping is a no-op today.

Tests: `integrations/tests/hyperframes.test.ts:69` spawns `verify.ts`. Checksums regen: no (outside `.claude/hooks`).

## Bottlenecks

### P1 O(P^2) manifest parses in bare-name resolution — VALID, fix preserves behavior

Evidence: `blueprint-resolution.ts:230` calls `listWorkspacePackages()` (246-264: readdir + `readWorkspaceManifest` per dir) inside `resolveBlueprintInPackage`; `resolveBlueprint` (279-322) calls it at 295, 301, 310 and once per cross-package candidate at 312. `buildResolvedBlueprint` (202) re-reads the manifest again. Passing a precomputed list or manifest map within one call sees the same filesystem state, so results are identical.

Tests: `blueprint-resolution.test.ts`, plus `blueprint-pack-refs`, `blueprint-call-refs`, `blueprint-checkpoint-cadence`, `validate-handoff-schema` tests. Checksums regen: yes.

### P2 Phase-skill cache checked after expensive work — VALID, proposed key PARTIAL

Evidence: `phase-actor.ts:592-609`: `readEffectivePhaseSnapshot()` (415-470: reads state.md, parses the blueprint, `readExtensionRegistry(repoRoot())` at 449/470) runs before the cache check at 605-609. The cache only skips `hasRegisteredSkill` (550-571).

Why the proposed key is insufficient: the snapshot depends on state.md, the blueprint file, and every `extension.yaml`. A key of `statePath + mtimeMs` misses blueprint or extension edits within the 2 s TTL. The current cache already includes `selectionFingerprint` (384: JSON of selected extension ids, from state.md) and `blueprint` name, so today those inputs are re-read on every call. Three test files call `invalidatePhaseSkillCache()` to cope with the existing cache (`manifest-enforcement.test.ts:101,195`, `shared-promotion.test.ts:279`, `validate-orchestrator-work.test.ts:42`); tests that rewrite blueprint or extension fixtures without touching state.md would go stale under the new key. Also note `readEffectivePhaseSnapshot` has two other callers (`handoff-resolver.ts:893`, `posttool-skill.ts:94`) that gain nothing unless the cache moves into it.

Tests: `phase-actor.test.ts` plus the 17 files listed by grep (notably `manifest-enforcement`, `shared-promotion`, `validate-orchestrator-work`, `user-phase-gate`, `hook-state`). Checksums regen: yes.

### P3 Extension schema re-read per extension — VALID, fix detail PARTIAL

Evidence: `extension-registry.ts:256-261` loads `loadExtensionSchema(root)` (248-254, `parseYamlFile` of `.claude/schemas/extension.schema.yaml`, path at 89-91) on every `validateExtensionManifest` call from the loop at 368.

Caveat: the schema is currently loaded lazily, only when a manifest exists and parses. Loading it eagerly at the top of `readExtensionRegistry` throws when the schema file is missing even with zero extensions. To preserve behavior, load on first use (or keep the default-parameter form and compute the shared value lazily). `extension-verify-gates.test.ts:72-77` copies the schema into each temp root, so tests would not catch the eager-load difference.

Tests: `extension-verify-gates.test.ts`, `phase-actor.test.ts`. Checksums regen: yes.

### P4 `verifyAll` re-reads the registry per file — VALID, fix preserves behavior

Evidence: `checksum-utils.ts:232-237` loads the registry, then `verifyChecksum` (201-202) loads it again per file. Note the registry is `specPath('checksums.json')` (line 13), not the hooks registry. No runtime caller besides the CLI branch at 255-273.

Tests: `hook-syntax.test.ts` (exports only). Checksums regen: yes.

### P5 Policy scan walks the same trees repeatedly — VALID, fix preserves behavior

Evidence: `default-browser-policy.ts:93-146`: `.claude/skills` walked by `gatherSkillMarkdown` (93), `gatherSkillInstructionMarkdown` (101), `gatherSkillScripts` (116); `.claude/workspaces` by 126 and 132; `.claude/workflow`, `.claude/browser-packs`, `.claude/docs` walked by both `collectCandidateFiles` (148-161) and `collectInstructionSurfaceFiles` (163-171). Every gather is a pure filter over `listRepoRelativeFiles` (89-91) and both collectors dedupe and sort, so filtering cached arrays yields identical sets and order.

Tests: `default-browser-policy.test.ts`. Checksums regen: yes.

### P6 Linear skill lookup — VALID, fix preserves behavior

Evidence: `skill-registry.ts:282-295` uses `skills.find` for direct and alias lookup; `aliasMap` is built at 241-249 in `buildSkillRegistry`. A `nameMap` built in the same loop gives the same object (the alias branch's `{ ...aliased, resolvedFromAlias }` copy stays). `registry-path-normalization.test.ts:203` mocks only the paths module, not the registry shape, so adding a field breaks no fixture.

Tests: `hook-syntax.test.ts:130`, `registry-path-normalization`, `write-lane-reachability`, `validate-handoff-schema`, plus the other 11 files that import the registry. Checksums regen: yes.

### P7 Rules reloaded on every hook call — VALID description, fix preserves behavior, benefit PARTIAL

Evidence: `engine.ts:51-103` `loadRules` does readdir, `require`, validation, sort; `getApplicableRules` (108-109) calls it per `runEnforcement`. `TAMDOMA_DEV_MODE` appears only at `engine.ts:64` (require-cache purge), nowhere else in hooks, workflow, or package.json.

Adversarial checks
1. Test loading: `engine.test.ts:29` calls `loadRules()` at module scope; fail-closed tests (70-116) create a fresh `mkdtemp` dir per case and pass it explicitly; the e2e case (120-127) passes `TAMDOMA_RULES_DIR` to a child process. A cache keyed by the resolved dir never collides across these. `rule-pipeline-order.test.ts:254` requires a rule module directly, unaffected.
2. Production benefit: every hook is a fresh `bun` process (`.claude/settings.json:52,64,74,84`), and each entry point calls `runEnforcement` once (`pretool-skill.ts:108`, `pretool-bash-astro-init.ts:143`, `pretool-web-surface.ts:27`). A module-scope cache is discarded with the process, so the saving is limited to `listRules` + `loadRules` double loads in one process and to tests. The rule modules are already require-cached; the repeated cost is one readdir and 12 object checks.

Tests: `engine.test.ts`, `rule-pipeline-order`, `skill-invocation-guard`, `user-phase-gate`, `integration-write-non-canonical`, `registry-path-normalization`, `validate-handoff-schema`. Checksums regen: yes.

### P8 Three git spawns for tracked changes — VALID bottleneck, "same result" PARTIAL

Evidence: `git-ops.ts:169-188`: `diff --name-only HEAD`, `diff --name-only --cached`, `ls-files --others --exclude-standard`, deduped in insertion order. Consumer: `git-executor.ts:165` filters and stages; test `git-ops.test.ts:146-149` asserts only membership.

Where `git status --porcelain` differs from the current set
1. Untracked directories: default `-unormal` collapses a new directory to `newdir/`; `ls-files --others` lists each file. Needs `--untracked-files=all`.
2. Renames: the two `diff --name-only` calls run rename detection (`diff.renames` default on) and emit only the new path; porcelain prints `R  old -> new`, so the parser must split on ` -> ` and keep the new path. `--no-renames` would instead add the old path as `D`, which the current code does not return.
3. Ignored files: both exclude them. Submodules: both list a changed submodule path. Unmerged paths: both include them. Quoting under `core.quotePath`: both quote. No-HEAD repo: `diff HEAD` fails silently today; porcelain shows `A`/`??`, same set.
4. Order: porcelain is path-sorted; current order is diff, then staged extras, then untracked. `git-executor.ts:165-185` only filters and passes to `git add`, so order is not observable in outcome.
5. Robustness: use `-z` to avoid quoting and arrow ambiguity.

The fix as written ("single status call, parse paths") drops untracked-directory contents and mishandles renames. It is correct only with `--porcelain -z --untracked-files=all` plus rename parsing.

Tests: `git-ops.test.ts`. Checksums regen: yes.

### P9 Reconciliation reads disk per entry — VALID, fix preserves behavior with one condition

Evidence: `hook-state-tracking.ts:171-180`: `reconcilePendingLogReads` already holds a full `readHookState(true)` result (172), so `active_declared_output_windows` is available without another read. `matchDeclaredOutputWindow` (63-87) re-reads with bypass (64) per entry and prunes expired windows (83-85) via `mutateHookStateStrict`.

Condition: the refactor must keep the expiry prune (collect expired keys during matching, prune once after the loop). `matchDeclaredOutputWindow` stays exported for `validate-orchestrator-work.ts:308` and `declared-output-window.test.ts:507-509`.

Tests: `hook-state.test.ts:1311-1345`, `declared-output-window.test.ts`, `pending-log-read.test.ts`. Checksums regen: yes.

## Cost and speed

### C1 Sequential verify chain — VALID observation, "same checks" PARTIAL

Evidence: `package.json` `framework:verify:core` runs `hooks:verify:core`, `skills:typecheck`, `fingerprint:typecheck`, ..., `lint` sequentially; `hooks:verify:core` starts with `hooks:typecheck` and `hooks:typecheck:state-fixtures`.

Shared-state check
1. All six tsconfigs are `noEmit: true` with no `incremental`/`composite`, so no `tsbuildinfo` or generated files. `biome lint .` is read-only. The root state guard (`run-with-root-state-guard.ts`) wraps only the outer command and snapshots `.spec/orchestrator/state.md` before and after; concurrent read-only children do not touch it. No shared state between the typecheck and lint steps.
2. Runner: no `concurrently`/`npm-run-all` in devDependencies, but Bun 1.4.0 (installed) supports `bun run --parallel a b c`, so no new dependency is required.

Where the proposal deviates
1. `ahrefs:typecheck` is not in `framework:verify:core` today. Adding it to the group adds a check.
2. `hooks:typecheck` belongs to `hooks:verify:core`, which is also run standalone via `hooks:verify`. Moving it into a group in `framework:verify:core` either runs it twice or requires restructuring `hooks:verify:core`.
3. `lint` currently runs last, so its failure is reported only after all tests pass. Grouping it first changes which failure is reported first, not the pass/fail result.

Tests: `run-with-root-state-guard.test.ts` covers the guard. Checksums regen: no.

### C2 Double newline normalization — VALID, fix preserves behavior

Evidence: `frontmatter-utils.ts:49-55` normalizes, then `splitFrontmatter` (31-33) normalizes again. `normalizeNewlines` (23-29) is idempotent (BOM strip, CRCRLF/CRLF/CR to LF), so `splitFrontmatter(content)` returns the same body and the no-match branch returning `normalizeNewlines(content)` is unchanged.

Tests: `frontmatter-fence-closure.test.ts`, `posttool-read.test.ts`, `pretool-skill.test.ts`, `blueprint-phase-split`, `extension-verify-gates`, `validate-handoff-schema`, `scan-context-loading.ts`. Checksums regen: yes.

### C3 Buffer per lock retry — VALID, fix preserves behavior

Evidence: `hook-state-core.ts:206-207` allocates `new Int32Array(new SharedArrayBuffer(4))` each retry. `Atomics.wait(buf, 0, 0, ms)` on a hoisted buffer whose value never changes times out identically.

Tests: `hook-state.test.ts:501-544` (concurrent writers exercise the lock wait). Checksums regen: yes.

### C4 Edit reconstruction stats twice — INVALID

Evidence: `.claude/hooks/index.ts:204-210`:
```ts
const statPath = fs.existsSync(filePath)
  ? filePath
  : resolveInRepo(String(filePath).replace(/^[\\\/]+/, ''));
if (fs.existsSync(statPath)) {
```
The two `existsSync` calls test two different paths: the raw path (absolute, or cwd-relative) and the repo-joined path. The first stat selects which one to read. Claude Code passes absolute `file_path`; "resolve first, stat once" would turn `/home/x/f.md` into `<repo>/home/x/f.md` and break reconstruction for every absolute path. The only way to reach one syscall is to attempt `readFileSync(filePath)` and fall back on `ENOENT`, which is a control-flow change rather than the stated fix. In the common case (raw path exists) there is already only one stat plus one read; the second stat runs only on the fallback branch.

Tests: `write-lane-reachability.test.ts` is the only test importing `index.ts`. Checksums regen: yes if edited.

## Summary table

| ID | Finding | Fix preserves behavior | Note |
|----|---------|------------------------|------|
| B1 | VALID | PARTIAL | Omits gates, checkpoint, git-executor writers; race persists |
| B2 | VALID | PARTIAL | Absolute and quoted inputs resolve differently in real runs |
| B3 | VALID | yes | |
| P1 | VALID | yes | |
| P2 | VALID | PARTIAL | mtime key misses blueprint and extension edits within TTL |
| P3 | VALID | PARTIAL | Must stay lazy, else throws with zero extensions and no schema |
| P4 | VALID | yes | Registry is `.spec/checksums.json`, CLI-only caller |
| P5 | VALID | yes | |
| P6 | VALID | yes | |
| P7 | VALID | yes | Near-zero production benefit: one-shot hook processes |
| P8 | VALID | PARTIAL | Needs `-uall`, rename parsing, `-z` |
| P9 | VALID | yes, if prune kept | |
| C1 | VALID | PARTIAL | `ahrefs:typecheck` not in chain; `hooks:typecheck` nested; Bun `--parallel` available |
| C2 | VALID | yes | |
| C3 | VALID | yes | |
| C4 | INVALID | no | The two stats test different paths; cannot merge without changing absolute-path handling |
