# Position

The planning brief has the correct root-cause direction: normalize the registry producer boundary, keep registry consumers strict, and preserve fail-closed enforcement. The implementation should reuse `repoRelativePath()` for separator and case canonicalization, repair both registries in the same change, and make the resolver return only a real `SKILL.md` file. The live code confirms that `detectRepoRoot()` caches `CLAUDE_PROJECT_DIR` verbatim while `path.join()` produces native separators, and that both registry implementations currently remove that raw root string before separator normalization. (`.claude/hooks/infrastructure/paths.ts` - `detectRepoRoot`, `.claude/hooks/infrastructure/skill-registry.ts` - `normalizeRegistryPath`, `.claude/hooks/infrastructure/pack-registry.ts` - `normalizeRegistryPath`)

I would approve the brief only with three planning tightenings carried into synthesis:

1. **Containment must be proved before relativization is accepted.** `repoRelativePath()` correctly normalizes separators, compares the normalized root case-insensitively, and removes the matching root prefix, but it also strips leading slashes from every unmatched input. A post-relativization check for `/` or `//` therefore cannot detect every POSIX-absolute or UNC input after the evidence has already been erased. The registry boundary needs a strict result that first proves the normalized scanned path is the root itself or is beneath `<normalized-root>/`, then returns `repoRelativePath(input)`; an uncontained result is warned and omitted. (`.claude/hooks/infrastructure/paths.ts` - `repoRelativePath`)
2. **Resolution must prove file shape, not only existence.** Both the preferred registry branch and flat fallback in `resolveSkillPath()` currently use `fs.existsSync()`, and the fallback names the skill directory rather than `SKILL.md`. Append `SKILL.md` to the fallback and require `fs.statSync(candidate).isFile()` for both resolution branches so the promised invariant, “never a directory,” is actually enforced. (`.claude/hooks/infrastructure/enforcement/normalize.ts` - `resolveSkillPath`)
3. **Diagnostic classification must be represented in data, not reconstructed after information loss.** `readSkillFrontmatter()` currently catches every read error and returns the same `null` used for content with no frontmatter; the caller then uses only `existsSync()` to guess whether the failure was path-domain or content-domain. The enforcement rule also defaults any validator block without a `code` to `parallel-required`, while the engine itself adds the outer `[tamdoma][BLOCK][code]` wrapper. That combination causes the misleading doubled diagnostic in the issue report. (`.claude/hooks/validation/validate-parallel-execution.ts` - `readSkillFrontmatter`, `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - `runParallelCheck`, `.claude/hooks/infrastructure/enforcement/engine.ts` - `formatResult`)

These are not scope expansions. They make the already-settled decisions verifiable: separator-insensitive repo-relative registry paths, a file-terminated resolver, and honest fail-closed diagnostics. The framework documentation confirms that skills are discovered through a catalog-only registry and executed through the canonical spawn lane, so producer-boundary normalization is the smallest systemic repair. (`.claude/docs/framework-overview.md` - `## Skill Discovery`, `.claude/docs/framework-overview.md` - `### Level 4: Skills`, `.claude/docs/llm-context.md` - `## Key Rules`)

# Recommended Direction

## 1. Add one strict repo-relative conversion at the shared path boundary

Keep `repoRelativePath()` unchanged for its existing permissive consumers. Add one small, pure strict companion in `paths.ts` that returns a discriminated result: either the canonical repo-relative path or the normalized input/root values explaining that the input is outside the root. The strict helper should normalize both operands once, compare the root boundary case-insensitively, and delegate the successful conversion to `repoRelativePath()`. This reuses the established canonicalizer without changing the semantics of unrelated validators that intentionally pass already-relative paths. (`.claude/hooks/infrastructure/paths.ts` - `normalizePath`, `.claude/hooks/infrastructure/paths.ts` - `repoRelativePath`)

The boundary comparison must distinguish `C:/repo` from `C:/repository`, accept both an exact root and a descendant beginning with `C:/repo/`, and handle drive-letter case and separator differences. It must reject another drive, a sibling prefix, POSIX-absolute paths outside the root, and UNC paths outside the root before any leading slash is stripped. (`.claude/hooks/infrastructure/paths.ts` - `repoRelativePath`, `.claude/hooks/infrastructure/paths.ts` - `resolveRepoPathField`)

## 2. Consume that result once per scanned registry entry

In `skill-registry.ts`, resolve the strict registry path before constructing either the valid-frontmatter or fallback-frontmatter `SkillInfo`. On failure, emit one structured warning containing the scanned path, repo root, and computed/normalized value, then return `null` so the entry is omitted. Do not rely on the function's existing broad parse catch to make the skip silent; the path-contract branch must be explicit. (`.claude/hooks/infrastructure/skill-registry.ts` - `parseSkillFile`)

In `pack-registry.ts`, validate the candidate directory once inside `listPackDirectories()`. When it is contained, derive the manifest and documentation fields from that accepted relative directory; when it is not, emit one warning and continue to the next directory. This avoids three warnings for one defective pack and leaves `validatePack()`'s report-path normalization behavior untouched. (`.claude/hooks/infrastructure/pack-registry.ts` - `listPackDirectories`, `.claude/hooks/infrastructure/pack-registry.ts` - `validatePack`)

Use the existing hook logging primitive for the new warning rather than creating a second ad hoc format. `emit('WARN', code, message, meta)` already renders structured key/value fields and has no dependency on registry or path modules, so importing it does not introduce a cycle. The older YAML fallback warning is outside this issue and should remain unchanged. (`.claude/hooks/infrastructure/hook-logger.ts` - `emit`, `.claude/hooks/infrastructure/skill-registry.ts` - `parseSkillFile`)

## 3. Make `resolveSkillPath()` file-total

For a registered skill, join the accepted repo-relative registry path to the repo root and return it only when it is a regular file. For the degraded flat lookup, resolve `.claude/skills/<skillName>/SKILL.md` and apply the same regular-file requirement. Return `null` only when neither candidate is a file; do not return a directory and do not add another fallback. (`.claude/hooks/infrastructure/enforcement/normalize.ts` - `resolveSkillPath`)

No registry consumer needs a workaround once this producer contract holds. `skill-registry.ts` and library injection already join the repo root with `skill.path`, and the latter treats the result as the skill file when deriving its directory. (`.claude/hooks/infrastructure/skill-registry.ts` - `readSkillFrontmatter`, `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` - `loadLibraryByPath`)

## 4. Preserve the frontmatter failure domain through validation

Replace the nullable read outcome with a discriminated frontmatter-read result that distinguishes at least: readable frontmatter, path/read failure, missing frontmatter, and parsed frontmatter containing `_error`. `validateParallelExecution()` should map those states directly to explicit result codes and plain messages; it should not embed another `[tamdoma][BLOCK]` prefix because the enforcement engine owns that formatting. (`.claude/hooks/validation/validate-parallel-execution.ts` - `readSkillFrontmatter`, `.claude/hooks/infrastructure/enforcement/engine.ts` - `formatResult`)

Recommended result codes are `skill-path-unreadable` for a directory, permission, or other read failure; `skill-frontmatter-missing` for readable content without frontmatter; `frontmatter-parse-error` for `_error`; and `skill-not-found` for an absent file when the validator is called directly. Every one remains `allowed: false`. The parallel-execution rule will then preserve the returned code instead of defaulting these failures to `parallel-required`. (`.claude/hooks/validation/validate-parallel-execution.ts` - `ParallelValidationResult`, `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - `runParallelCheck`)

## 5. Test the real cache and adapter boundaries

Use a temporary repository fixture with a minimal `.claude/skills/dev-fixture/SKILL.md`, a minimal browser pack, and the live framework modules imported by absolute path. Run each project-directory spelling in a fresh Bun subprocess because `paths.ts` caches both the repo root and `.claude` directory and its exposed reset helper intentionally resets only workspace selection. (`.claude/hooks/infrastructure/paths.ts` - module caches, `.claude/hooks/infrastructure/paths.ts` - `resetWorkspaceCache`)

For forward-slash, backslash, mixed-separator, and drive-letter-case variants, assert exact registry values (`.claude/skills/dev-fixture/SKILL.md`, plus repo-relative pack paths), `resolveSkillPath()` returning a regular `SKILL.md` file, and an ordinary validator result after frontmatter is read. Add separate probes for an outside-root strict-conversion result, one structured warning plus omission behavior at each registry boundary, a directory-shaped path, readable content without frontmatter, malformed YAML, and a missing file. The repository already uses temp roots and child Bun processes for hook-boundary tests, and `hooks:selftest` is the registration chain for a new hook regression file. (`.claude/hooks/tests/test-resume-state-contract.ts` - subprocess probes, `.claude/hooks/tests/test-content-path-matching.ts` - temp-root convention, `package.json` - `hooks:selftest`)

The end-to-end assertion should inspect the enforcement result code, not only substring-match the validator's internal message. That is what proves the original misleading `[parallel-required] [frontmatter-error]` composition is gone while the spawn still fails closed for genuinely unreadable or malformed skill files. (`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - `runParallelCheck`, `.claude/hooks/infrastructure/enforcement/engine.ts` - `formatResult`)

## 6. Keep documentation changes narrow

Update the catalog-only paragraph in `architecture.md` to say registry paths are repo-relative paths terminating in `SKILL.md`, and add the accepted dedicated `skill-registry.ts` row to the reference index. The current architecture text describes discovery and frontmatter parsing but does not state the stored path contract, and the hooks index has only an umbrella infrastructure row rather than a dedicated skill-registry row. (`.claude/docs/architecture.md` - `## Skill Discovery`, `.claude/docs/reference-index.md` - `## Hooks`)

Do not broaden this issue into a complete reference-index cleanup. `pack-registry.ts` and `paths.ts` remain discoverable through the existing hook-infrastructure umbrella for this patch; the promised skill-registry row is the directly useful repair for the incident's lookup friction. (`.claude/docs/reference-index.md` - `## Hooks`)

# Risks

1. **False confidence from a post-conversion absolute check.** Because `repoRelativePath()` strips leading slashes on unmatched inputs, the checklist's current “compute, then test for `/` or `//`” wording can pass an outside-root POSIX or UNC path as relative. Verification must target the strict pre-strip containment result. (`.claude/hooks/infrastructure/paths.ts` - `repoRelativePath`)
2. **A directory can still pass an existence-only resolver test.** Appending `SKILL.md` fixes the observed fallback, but `existsSync()` alone does not prove the target is a file. Both resolver branches need the same regular-file predicate. (`.claude/hooks/infrastructure/enforcement/normalize.ts` - `resolveSkillPath`)
3. **A message-only diagnostic split can retain the wrong outer code.** Unless `validateParallelExecution()` supplies a precise `code`, the rule continues to label the block `parallel-required`, regardless of improved inner prose. (`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - `runParallelCheck`)
4. **Module caches can make a one-process separator matrix lie.** Changing `CLAUDE_PROJECT_DIR` after the first import does not change cached repo-root or `.claude` values; subprocess isolation is required. (`.claude/hooks/infrastructure/paths.ts` - module caches, `.claude/hooks/infrastructure/paths.ts` - `resetWorkspaceCache`)
5. **Pack omission can accidentally affect validation diagnostics.** Making the existing pack normalizer nullable everywhere would spread handling into `validatePack()` and unrelated document-contract checks. Keep skip behavior at the scan boundary. (`.claude/hooks/infrastructure/pack-registry.ts` - `normalizeRegistryPath`, `.claude/hooks/infrastructure/pack-registry.ts` - `validatePack`)
6. **Registry cache can hide a failed first assertion.** Each subprocess should perform one controlled build and assert the returned data immediately, rather than changing fixtures after the registry's five-second cache has been populated. (`.claude/hooks/infrastructure/skill-registry.ts` - `CACHE_TTL_MS`, `.claude/hooks/infrastructure/pack-registry.ts` - `CACHE_TTL_MS`)

# Simpler Alternative

The smallest symptom-only patch is to normalize both operands before the two existing `.replace(repoRoot(), '')` calls and append `SKILL.md` to the flat fallback. I do not recommend it. It duplicates the canonicalization already present in `repoRelativePath()`, leaves no reliable containment failure signal, leaves existence-only directory acceptance in place, and preserves the validator's loss of error-domain information. (`.claude/hooks/infrastructure/skill-registry.ts` - `normalizeRegistryPath`, `.claude/hooks/infrastructure/pack-registry.ts` - `normalizeRegistryPath`, `.claude/hooks/infrastructure/paths.ts` - `repoRelativePath`, `.claude/hooks/validation/validate-parallel-execution.ts` - `readSkillFrontmatter`)

If synthesis requires an even narrower first release, keep both registry fixes, the strict containment result, and the file-only resolver as non-negotiable; defer only the wording cleanup for readable content with missing frontmatter. Do not defer explicit path/read and YAML parse result codes, because honest fail-closed diagnosis is part of the requested outcome.

# Checklist

## Contract and helper shape

- [ ] Amend the planning checklist so containment is checked on normalized absolute operands before `repoRelativePath()` removes a prefix or leading slashes.
- [ ] Define one typed strict-conversion result in `paths.ts`; keep existing `repoRelativePath()` behavior stable for current callers.
- [ ] Specify exact accepted boundaries: exact root or descendant with a segment separator; case- and separator-insensitive on Windows.
- [ ] Specify exact rejected boundaries: sibling-prefix, other drive, outside POSIX root, and outside UNC share.

## Skill registry

- [ ] Normalize/validate the scanned `SKILL.md` path once before either `SkillInfo` construction branch.
- [ ] Emit one structured warning with code plus `path`, `repo_root`, and normalized/computed fields when containment fails.
- [ ] Return `null` for that entry after warning; never store the original absolute path.
- [ ] Preserve the catalog-only data shape and alias/agent maps for accepted entries.

## Pack registry

- [ ] Validate one candidate directory per iteration, not its three derived paths independently.
- [ ] Derive `directoryPath`, `manifestPath`, and `docPath` from the accepted relative directory.
- [ ] Warn once and continue when the candidate cannot be represented under the repo root.
- [ ] Keep `validatePack()` and browser-pack document checks behaviorally unchanged.

## Resolver and consumers

- [ ] Require a regular file in the preferred registry branch.
- [ ] Change the flat candidate to `.claude/skills/<skillName>/SKILL.md` and require a regular file.
- [ ] Return `null` when neither file candidate qualifies; add no third fallback.
- [ ] Verify `validateParallelExecution`, tool-budget validation, and library injection continue receiving file-shaped skill paths where applicable. (`.claude/hooks/validation/validate-tool-budget.ts` - `getSkillBudget`, `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` - `loadLibraryByPath`)

## Diagnostic boundary

- [ ] Replace the lossy nullable frontmatter read result with explicit read/path, missing-frontmatter, parse-error, and success states.
- [ ] Return precise `ParallelValidationResult.code` values for every fail-closed frontmatter/path state.
- [ ] Remove embedded hook-protocol prefixes from validator messages; let the engine render them once.
- [ ] Preserve `allowed: false` for unreadable, missing, missing-frontmatter, and malformed-YAML cases.
- [ ] Preserve the ordinary parallel policy flow after valid frontmatter is read.

## Regression proof

- [ ] Build temp skill and pack fixtures without touching live `.spec` state.
- [ ] Run forward, backslash, mixed, and drive-letter-case project-root variants in fresh subprocesses.
- [ ] Assert exact repo-relative skill and pack registry fields.
- [ ] Assert both resolver branches return a regular `SKILL.md` file and never a directory.
- [ ] Assert outside-root strict conversion produces one warning and no registry entry.
- [ ] Assert engine-level codes/messages for directory/read failure, missing frontmatter, malformed YAML, and missing file.
- [ ] Register the test in `hooks:selftest`.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

## Documentation

- [ ] State the repo-relative, `SKILL.md`-terminated path contract in `.claude/docs/architecture.md`.
- [ ] Add the accepted dedicated `.claude/hooks/infrastructure/skill-registry.ts` row to `.claude/docs/reference-index.md`.
- [ ] Do not add unrelated index rows or refactor surrounding path documentation.

## Rebuttal Addendum

Claude and I agree on the issue's causal chain and on almost all of the delivery shape: repair both registry producers, preserve the catalog-only model, make the flat fallback terminate in `SKILL.md`, isolate separator permutations in fresh processes, keep every frontmatter failure fail-closed, and make the two narrow documentation edits. The cache observation is useful and should be retained as a test constraint, not turned into production cache invalidation: `getSkillRegistry()` has its own TTL while `paths.ts` separately caches the repo root, so a fresh subprocess is the clean boundary for each environment spelling. (`.claude/hooks/infrastructure/skill-registry.ts` - `getSkillRegistry`, `.claude/hooks/infrastructure/paths.ts` - `detectRepoRoot`)

I also accept Claude's optional removal of the registry branch's prefix-then-slice "slash dance" if it is performed as part of the same `resolveSkillPath()` edit. Once accepted registry paths are repo-relative, `resolveInRepo(registrySkill.path)` expresses the contract directly and removes no supported behavior. This is a small cleanup of the defective lane, not a separate refactor. (`.claude/hooks/infrastructure/enforcement/normalize.ts` - `resolveSkillPath`)

Three material gaps remain in Claude's recommendation and should be resolved before synthesis:

1. **The proposed post-conversion absolute/empty guard is not a containment proof.** Claude recommends calling `repoRelativePath(filePath)` and then checking the returned string for a drive letter, leading slash, or emptiness. That catches an outside Windows drive and the exact-root case, but it cannot catch an outside POSIX-absolute or UNC input: `repoRelativePath()` removes all leading slashes from any unmatched input before returning it. For example, an uncontained `//server/share/SKILL.md` becomes `server/share/SKILL.md`, which looks valid to the proposed guard. The smallest safe correction is the strict companion from my independent position: normalize input and root, prove exact-root-or-descendant containment using a segment boundary, reject exact root for registry file/directory candidates, and only then delegate successful conversion to `repoRelativePath()`. Keep the existing permissive helper unchanged for unrelated callers. (`.claude/hooks/infrastructure/paths.ts` - `repoRelativePath`)
2. **Existence does not establish the resolver's promised file invariant.** Claude's Workstream B still says to append `SKILL.md` and use an existence check. The current observed failure is possible precisely because an existing directory passes `fs.existsSync()`. Appending the filename repairs today's flat fallback, but the preferred registry candidate could still be a directory or other non-regular filesystem object if registry data is malformed. Both candidates should pass the same `fs.statSync(candidate).isFile()` predicate before `resolveSkillPath()` returns them. This directly proves the acceptance criterion that the resolver never returns a directory. (`.claude/hooks/infrastructure/enforcement/normalize.ts` - `resolveSkillPath`)
3. **A message split alone does not repair the enforcement diagnostic.** Claude proposes using `statSync(...).isDirectory()` or a captured read throw to choose different block messages, but the live reader currently collapses read errors and readable content without frontmatter into the same `null`, the validator embeds its own `[tamdoma][BLOCK][...]` prefix, and the rule substitutes `parallel-required` whenever the validator omits `code`. The engine then adds a second protocol prefix. Unless the implementation preserves the read outcome as typed data and returns an explicit code with an unprefixed message, the original misleading outer code and doubled formatting remain possible even if the inner wording improves. Use a discriminated frontmatter-read result and map each failure state to `skill-path-unreadable`, `skill-frontmatter-missing`, `frontmatter-parse-error`, or `skill-not-found`, with `allowed: false` in every case. (`.claude/hooks/validation/validate-parallel-execution.ts` - `readSkillFrontmatter`, `.claude/hooks/validation/validate-parallel-execution.ts` - `validateParallelExecution`, `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - `runParallelCheck`, `.claude/hooks/infrastructure/enforcement/engine.ts` - `formatResult`)

Claude's empty-string observation belongs inside the strict conversion contract rather than as a second post-conversion shape heuristic: an exact repo root is contained in the general path sense but is never a valid scanned `SKILL.md` file or pack directory, so the registry-facing strict helper/result should reject it explicitly. (`.claude/hooks/infrastructure/paths.ts` - `repoRelativePath`, `.claude/hooks/infrastructure/skill-registry.ts` - `findSkillFiles`, `.claude/hooks/infrastructure/pack-registry.ts` - `listPackDirectories`)

For warnings, preserve the operator-set warn-and-skip behavior but route the structured event through the existing hook logging primitive if the settled phrase "structured warning" is interpreted at the framework diagnostic boundary. `emit('WARN', code, message, meta)` already owns the `[tamdoma][WARN][code]` format and structured metadata; a new interpolated registry warning would create a parallel diagnostic convention. (`.claude/hooks/infrastructure/hook-logger.ts` - `emit`)

Claude is right that a non-Windows runner cannot honestly exercise the complete live Windows path behavior. The test plan should therefore separate portable proof from platform proof: test strict conversion with synthetic Windows, POSIX, UNC, drive-case, and sibling-prefix strings everywhere; run the live registry/resolver separator matrix against a Windows temp root when on Windows; and make the platform limitation explicit rather than treating a skipped drive case as proof of the full acceptance criterion. The existing test suite supports temp-root fixtures and child Bun processes, and `hooks:selftest` is the registration boundary. (`.claude/hooks/tests/test-content-path-matching.ts` - temp-root setup, `.claude/hooks/tests/test-resume-state-contract.ts` - `spawnSync` probes, `package.json` - `hooks:selftest`)

With those corrections, there is no unresolved product decision. The synthesis can merge Claude's cache/test note and optional slash simplification with Codex's strict containment, regular-file resolution, structured logger reuse, and typed diagnostic propagation.

### Round 2 - Response to Claude's rebuttal of rebuttal

Claude's round-2 response closes the substantive debate. I accept both of its remaining scope constraints, with one clarification about how broad the deferred diagnostic debt actually is.

1. **Keep protocol-prefix cleanup inside the frontmatter failure lane.** Agreed. The live validator embeds `[tamdoma][BLOCK][...]` in more non-frontmatter branches than Claude's two examples: unit-execution, batch-input, mixed-mode, missing-infrastructure, and ordinary parallel-policy failures also carry their own protocol envelopes before the enforcement engine formats the final block. That broader pattern strengthens the case for deferral rather than expanding this issue. Workstream C should remove embedded prefixes only from the path/read, missing-frontmatter, parse-error, and missing-file states it already owns; the planning brief now records the remaining file-wide mismatch as a non-blocking Doc/Code tension. (`.claude/hooks/validation/validate-parallel-execution.ts` - `mandateViolation`, `internalParallelModeViolation`, `validateParallelExecution`; `.claude/hooks/infrastructure/enforcement/engine.ts` - `formatResult`)
2. **Preserve the exported nullable reader while adding typed internal state.** Agreed, and the smallest implementation is now clear: add an internal discriminated reader for validation, keep `readSkillFrontmatter(fullSkillPath): Frontmatter | null` as a compatibility adapter over it, and have `validateParallelExecution()` consume the richer result directly. That retains the exact API used by the two existing batch-prep assertions while preventing the enforcement path from losing read-failure versus missing-frontmatter information. Updating the existing test to unwrap a new public result would be valid but needlessly widens the change. (`.claude/hooks/validation/validate-parallel-execution.ts` - `readSkillFrontmatter`, `validateParallelExecution`; `.claude/hooks/tests/test-batch-prep-enforcement.ts` - `readSkillFrontmatter` calls)
3. **The logger import-cycle concern is resolved.** `hook-logger.ts` has no runtime dependency on `paths.ts`, either registry, or their transitive registry data; its only top-level dependency is an erased `import type` from the hook types. Importing `emit` into `skill-registry.ts` and `pack-registry.ts` therefore does not create the cycle Claude prudently asked synthesis to check. (`.claude/hooks/infrastructure/hook-logger.ts` - imports and `emit`; `.claude/hooks/infrastructure/skill-registry.ts` - imports; `.claude/hooks/infrastructure/pack-registry.ts` - imports)

I also adopt Claude's framing that the strict helper implements the already-settled reuse decision rather than reopening it, and I retain the now-shared portable-versus-Windows test split. No user decision or further rebuttal round is needed: synthesis can merge these two scope constraints into Workstream C and proceed. (`.claude/hooks/infrastructure/paths.ts` - `repoRelativePath`; `.claude/hooks/tests/test-content-path-matching.ts` - temp-root setup; `.claude/hooks/tests/test-resume-state-contract.ts` - subprocess probes)

## Addendum Log

- 2026-07-13: Scaffold created at issue import.
- 2026-07-13: Added Codex's independent planning position after live grounding of registry normalization, resolver file-shape, diagnostic propagation, cache isolation, and documentation contracts.
- 2026-07-13: Added planning rebuttal round 1 against Claude's independent position; accepted its cache and direct-resolution observations while retaining strict pre-strip containment, regular-file resolution, and typed diagnostic codes.
- 2026-07-13: Added planning rebuttal round 2 against Claude's deeper response; accepted the frontmatter-only prefix scope and stable exported-reader API, confirmed logger import safety, and left no unresolved fork.
