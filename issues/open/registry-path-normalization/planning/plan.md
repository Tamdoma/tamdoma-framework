# Planning Brief

Imported seed: `issues/open/registry-path-normalization.md`

## User Intent Snapshot

Requested change: Fix the separator-mismatch path bug in framework hook infrastructure that makes the skill registry store absolute paths on Windows, which cascades into a false-positive `frontmatter-error` PreToolUse block on every canonical skill spawn.
Outcome sought: Canonical spawns of registered skills pass the enforcement engine's frontmatter read and reach the real gate sequence in every `CLAUDE_PROJECT_DIR` separator permutation (forward, back, mixed), with loud registry-contract failures and honest fail-closed diagnostics.
Why this matters now: On the current Claude Code host (forward-slash `CLAUDE_PROJECT_DIR` on Windows), every registered skill is unspawnable through the only permitted execution lane — a total outage of framework skill execution — and the masking behavior (backslash interactive shells pass) defeats normal diagnosis.
Constraints and exclusions: Keep the enforcement engine fail-closed; do not change the catalog-only registry model or its repo-relative path contract shape; no consumer-side workarounds; the `.spec`-mutating test-suite hazard is a separate issue.
Decision trigger: Planning is approved when the fix approach for relativization, the sweep scope, the loud-failure posture, and the flat-fallback disposition are each settled and reflected in the checklist.

## Observed Symptom

Every canonical spawn-lane invocation of a registered framework skill is blocked at PreToolUse with:

```
[tamdoma][BLOCK][parallel-required] [tamdoma][BLOCK][frontmatter-error] Could not read frontmatter from <skill-name>. Check for YAML syntax errors or encoding issues.
```

while the named `SKILL.md` is well-formed (registry CLI parses it; re-running the same hook payload from an interactive shell passes). Debug capture in the live hook process shows the registry entry's `path` holding an absolute path and the enforcement engine's resolved `skillPath` pointing at the skill directory instead of its `SKILL.md`.

Diagnostic chain (all confirmed against live code during the import grounding pass and re-confirmed by both consultants):

1. `normalizeRegistryPath()` (`.claude/hooks/infrastructure/skill-registry.ts:163-166`) relativizes via `filePath.replace(repoRoot(), '')` **before** normalizing separators. Scanned `filePath` comes from `path.join` (backslashes on Windows); `repoRoot()` returns `CLAUDE_PROJECT_DIR` verbatim (forward slashes from the current host). Prefix never matches, `replace` no-ops, registry stores an absolute path.
2. `resolveSkillPath()` (`.claude/hooks/infrastructure/enforcement/normalize.ts:33-53`) prefixes the absolute path with `/`, re-joins it under the repo root into a nonexistent doubled path, fails `fs.existsSync`, and falls back to `resolveInRepo('.claude', 'skills', skillName)` — the skill **directory**.
3. The directory passes `fs.existsSync`; `readFileSync` on it throws; `validateParallelExecution`'s fail-closed branch (`.claude/hooks/validation/validate-parallel-execution.ts:421-435`) reports the throw as "YAML syntax errors or encoding issues".
4. The doubled prefix in the block line has a precise mechanism: the validator embeds its own `[tamdoma][BLOCK][frontmatter-error]` prefix inside `message`, the rule defaults any block without a `code` to `parallel-required` (`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - `runParallelCheck`), and the engine's `formatResult` then renders the single canonical `[tamdoma][BLOCK][code]` envelope (`.claude/hooks/infrastructure/enforcement/engine.ts` - `formatResult`).

The symptom is environment-conditional: interactive shells exporting backslash-style `CLAUDE_PROJECT_DIR` mask the bug.

## Expected Behavior

- Registry entries expose repo-relative `SKILL.md` paths regardless of the separator style of the host-provided project-directory variable.
- `resolveSkillPath` resolves a registered skill to its `SKILL.md` file — a regular file, never a directory — on both the registry branch and the flat fallback.
- Canonical spawns proceed to the real gate sequence (handoff validation, parallel policy, spawn confirmation).
- Path comparison in hook infrastructure is separator-insensitive: two spellings of the same on-disk location compare equal.
- Fail-closed frontmatter diagnostics carry their failure domain in the enforcement `code` channel, rendered exactly once by the engine.

## Scope

- `.claude/hooks/infrastructure/paths.ts` — one new strict repo-relative conversion helper (pure function, discriminated result) that proves containment before delegating success to the existing `repoRelativePath()`; no existing caller changes.
- `.claude/hooks/infrastructure/skill-registry.ts` — `normalizeRegistryPath` routed through the strict helper + warn-and-skip guard.
- `.claude/hooks/infrastructure/pack-registry.ts` — identical raw-replace pattern (line 133); same fix, validated once per candidate directory (confirmed in scope by operator grill answer: full sweep).
- Full hook-infrastructure sweep for other raw `repoRoot()` / env-path string comparisons; grounding sweep found `skill-registry.ts:164` and `pack-registry.ts:133` as the raw-replace instances; join-with-relative-segments call sites (`resolveInRepo`, `handoff.ts`, `context-embed.ts`, `manifest-enforcement.ts`) are not defective and are out of scope unless the sweep proves otherwise.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `resolveSkillPath` file-shape enforcement on both branches, flat fallback pointed at `SKILL.md`, slash-dance removal.
- `.claude/hooks/validation/validate-parallel-execution.ts` — typed frontmatter-read result internally, precise fail-closed `code` values, embedded protocol prefixes removed from the touched frontmatter failure branches only.
- Regression test in `.claude/hooks/tests/` covering the separator-mismatch matrix (portable + platform layers), wired into the `hooks:selftest` chain in `package.json`.
- Doc touch: explicit repo-relative `SKILL.md` registry path contract in `.claude/docs/architecture.md`, plus a dedicated `reference-index.md` row for `skill-registry.ts`.

## Non-Goals

- No change to the catalog-only discovery model, registry data shape, or consumer API. The exported `readSkillFrontmatter(fullSkillPath): Frontmatter | null` signature stays stable (existing consumer: `.claude/hooks/tests/test-batch-prep-enforcement.ts`).
- No weakening of fail-closed enforcement: a genuinely unreadable or unparseable skill must still block.
- No consumer-side workarounds or shell/environment shims.
- No change to `repoRelativePath()` semantics for its existing permissive callers; the strict helper is a companion, not a replacement.
- No file-wide message reformat in `validate-parallel-execution.ts`: embedded protocol prefixes outside the touched frontmatter failure lane stay as recorded Doc/Code tension, not absorbed scope.
- No production cache invalidation work: registry TTL and `paths.ts` module caches are handled as test-isolation constraints only.
- The `.spec`-mutating test-suite hazard (delete-on-missing-backup restore path) stays a separate issue.
- No opportunistic refactor of `paths.ts` beyond the one strict helper.

## Deliverables

1. Strict repo-relative conversion helper in `paths.ts` proving pre-strip containment (exact-root-or-descendant with segment boundary; exact root rejected for registry candidates) and delegating success to `repoRelativePath()`.
2. Fixed `normalizeRegistryPath` in both registries consuming that helper, with loud warn-and-skip behavior routed through `emit('WARN', code, message, meta)` from `hook-logger.ts`.
3. `resolveSkillPath` returning only regular `SKILL.md` files: registry branch simplified to `resolveInRepo(registrySkill.path)`, flat fallback pointed at `.claude/skills/<skillName>/SKILL.md`, both gated on `fs.statSync(candidate).isFile()`, `null` when neither qualifies, no third fallback.
4. Typed fail-closed diagnostics in `validate-parallel-execution.ts`: an internal discriminated frontmatter-read result, the exported nullable reader kept as a compatibility adapter over it, and precise `ParallelValidationResult.code` values (`skill-path-unreadable`, `skill-frontmatter-missing`, `frontmatter-parse-error`, `skill-not-found`) with plain unprefixed messages.
5. Regression test for the separator matrix split into portable proof and platform proof, registered in `hooks:selftest`.
6. Explicit repo-relative registry path contract statement in `.claude/docs/architecture.md` and a dedicated `reference-index.md` row for `skill-registry.ts`.

## Inputs Reviewed

- Seed report: `issues/open/registry-path-normalization.md` (lifecycle `seed_path`).
- `issues/config.yaml` grounding config; `.claude/docs/reference-index.md` hooks-infrastructure rows (partial read: targeted rows only).
- Live surfaces: `skill-registry.ts`, `enforcement/normalize.ts`, `paths.ts`, `validate-parallel-execution.ts`, `enforcement/rules/parallel-execution.ts`, `enforcement/engine.ts`, `pack-registry.ts`, `hook-logger.ts`, `package.json` verify chains, hook test folder conventions.
- Both consultant positions plus two rebuttal rounds each (`planning/claude.md`, `planning/codex.md`).
- Repo-wide grep for `repoRoot()` / `CLAUDE_PROJECT_DIR` raw-usage sites.

## Findings

- The seed's diagnostic chain is accurate line-for-line against live code (see Observed Symptom citations).
- **Existing primitive:** `repoRelativePath()` in `.claude/hooks/infrastructure/paths.ts:362-377` normalizes both operands, strips the root prefix case-insensitively, and trims leading slashes. It is the right canonicalization boundary, but it is permissive: it strips leading slashes from *unmatched* inputs too, so a post-conversion shape check cannot detect an outside-root POSIX or UNC input (`//server/share/SKILL.md` becomes `server/share/SKILL.md`). Containment must be proved on normalized absolute operands before prefix removal.
- **Second instance:** `pack-registry.ts:133` uses the identical broken pattern `normalizePath(fullPath.replace(repoRoot(), ''))`, and `listPackDirectories` currently normalizes three derived paths (`directoryPath`, `manifestPath`, `docPath`) independently per candidate.
- **File-shape gap:** both branches of `resolveSkillPath` use `fs.existsSync` only; an existing directory passes. The registry branch also carries a vestigial prefix-`/`-then-`slice(1)` no-op ("slash dance") that a repo-relative contract makes removable.
- **Diagnostic loss:** `readSkillFrontmatter` in `validate-parallel-execution.ts:81-88` collapses read errors and readable-content-without-frontmatter into the same `null`; the validator embeds its own protocol prefix; the rule defaults missing `code` to `parallel-required`; the engine renders the envelope once in `formatResult`. The domain must travel as typed data and a precise `code`, not message prose.
- Registry consumers `skill-registry.ts:255` (`readSkillFrontmatter`) and `library-injection.ts:182` join `repoRoot()` with `skill.path` assuming repo-relative; they are correct once the registry contract holds and need no defensive guards.
- `validate-orchestrator-work.ts:73` and `validate-spec-path.ts:315` already normalize `repoRoot()` before comparing; not defective.
- **Logger reuse is cycle-safe:** `hook-logger.ts` has no runtime imports (only an erased `import type` from `../types`), so importing `emit` into either registry creates no cycle.
- New hook tests register by appending to the `hooks:selftest` chain in `package.json`; existing tests set `CLAUDE_PROJECT_DIR` to temp roots (`test-content-path-matching.ts`) and use child Bun processes (`test-resume-state-contract.ts`, `test-git-executor.ts`). `paths.ts` caches `cachedRepoRoot` module-level (`resetWorkspaceCache` resets only workspace selection) and both registries carry a TTL cache, so each separator permutation must run in a fresh subprocess with one controlled build asserted immediately.

## Judge Synthesis

Both consultants endorsed the grilled brief's five operator-settled decisions and converged through one standard rebuttal round plus one operator-requested deeper round. No fork survived. The merged plan adopts:

- **From Codex:** the strict pre-strip containment helper (with exact-root rejection folded in), `statSync().isFile()` on both resolver branches, typed frontmatter-read states carried through `ParallelValidationResult.code`, `emit('WARN', ...)` for registry warnings, pack-directory validation once per iteration, the portable-vs-platform test split, and engine-level code assertions in the end-to-end test.
- **From Claude:** the cache-staleness test constraint (subprocess-per-permutation, one build per process), the slash-dance removal, the scope containment on prefix cleanup (frontmatter failure lane only; Codex's round 2 confirmed embedded prefixes exist on many more branches, strengthening deferral), and the exported-reader compatibility constraint (internal discriminated reader + stable nullable adapter, keeping `test-batch-prep-enforcement.ts` untouched).
- **Shared calibration:** the strict helper *implements* settled fork 1 (reuse `repoRelativePath`), not a revision of it; an uncontained scanner input requires a corrupted environment, so containment is contract totality and defect loudness, not a live outage lane, and stays one small pure function.

## Decision

Execute Workstreams A–E below as the approved planning outcome. All five operator-settled forks stand; the consultant refinements are implementations within them. No user choice remains open.

## Detailed Checklist

### Workstream A — Strict conversion + registry relativization (paths.ts, skill-registry.ts, pack-registry.ts)

- [ ] Add one pure strict repo-relative conversion helper in `paths.ts` returning a discriminated result: success carries `repoRelativePath(input)`; failure carries the normalized input and root for diagnostics.
  - [ ] Normalize both operands once; compare the root boundary case- and separator-insensitively.
  - [ ] Accept only a descendant beginning with `<normalized-root>/` (segment boundary: `C:/repo` must not match `C:/repository`).
  - [ ] Reject exact-root input explicitly (contained in the general sense, never a valid scanned `SKILL.md` or pack directory — supersedes any post-conversion empty-string check).
  - [ ] Reject other drives, sibling prefixes, POSIX-absolute paths outside the root, and UNC paths outside the root — all decided before any leading slash is stripped.
  - [ ] Leave `repoRelativePath()` and every existing caller unchanged.
- [ ] `skill-registry.ts`: route `normalizeRegistryPath` (lines 163-166) through the strict helper; on failure emit one structured warning via `emit('WARN', <code>, <message>, { path, repo_root, computed })` and return `null` from `parseSkillFile` so the entry is omitted (explicit branch, not the broad parse catch). Never store the original absolute path.
- [ ] `pack-registry.ts`: validate the candidate directory once inside `listPackDirectories`; derive `directoryPath`, `manifestPath`, and `docPath` from the accepted relative directory; warn once and continue on failure. Leave `validatePack()` behavior unchanged.
- [ ] Import `emit` from `hook-logger.ts` in both registries (verified cycle-safe: hook-logger has no runtime imports).
- [ ] Verify no other consumer depends on the old absolute-path shape (grep `skill.path` / pack `path` consumers).

### Workstream B — resolveSkillPath file-shape enforcement (enforcement/normalize.ts)

- [ ] Registry branch: resolve via `resolveInRepo(registrySkill.path)` directly, removing the vestigial prefix-`/`-then-`slice(1)` slash dance.
- [ ] Flat fallback: resolve `.claude/skills/<skillName>/SKILL.md` (append `SKILL.md`).
- [ ] Gate **both** branches on `fs.statSync(candidate).isFile()` (regular file, never a directory or other filesystem object).
- [ ] Return `null` when neither candidate is a regular file; add no third fallback.
- [ ] Confirm every `resolveSkillPath` consumer treats the value as a `SKILL.md` file path (`validateParallelExecution`, `validate-tool-budget.ts` `getSkillBudget`, `library-injection.ts` `loadLibraryByPath`).

### Workstream C — Typed fail-closed diagnostics (validate-parallel-execution.ts)

- [ ] Add an internal discriminated frontmatter-read result distinguishing: read/path failure, readable content without frontmatter, parsed frontmatter with `_error`, and success.
- [ ] Keep the exported `readSkillFrontmatter(fullSkillPath): Frontmatter | null` signature as a compatibility adapter over the internal reader (preserves `test-batch-prep-enforcement.ts` untouched).
- [ ] `validateParallelExecution` consumes the internal result directly and maps each failure state to a precise `ParallelValidationResult.code`: `skill-path-unreadable` (directory/permission/read failure), `skill-frontmatter-missing` (readable, no frontmatter), `frontmatter-parse-error` (kept), `skill-not-found` (kept).
- [ ] Remove embedded `[tamdoma][BLOCK][...]` prefixes from these touched frontmatter/path failure branches only; messages become plain prose; the engine's `formatResult` renders the single envelope. Other embedded-prefix branches in the file stay untouched (recorded Doc/Code tension).
- [ ] Every failure state stays `allowed: false`; the ordinary parallel policy flow after valid frontmatter is unchanged.
- [ ] The parallel-execution rule then preserves the returned `code` instead of defaulting these failures to `parallel-required` (no rule change needed: `parallelCheck.code ?? 'parallel-required'` already prefers the supplied code).

### Workstream D — Regression test

- [ ] New test `.claude/hooks/tests/test-registry-path-normalization.ts`, temp roots only (never real `.spec` state), registered in the `hooks:selftest` chain in `package.json`.
- [ ] **Portable proof (all platforms):** exercise the strict conversion helper with synthetic Windows, POSIX, UNC, drive-letter-case, and sibling-prefix strings; assert containment accepts/rejects per the Workstream A contract.
- [ ] **Platform proof (Windows temp root):** run the live registry scan + `resolveSkillPath` matrix — forward-slash, backslash, mixed-separator, drive-letter-case `CLAUDE_PROJECT_DIR` spellings — each in a fresh Bun subprocess (module-level `cachedRepoRoot` and registry TTL caches make in-process permutation lie); one controlled build per subprocess, asserted immediately.
- [ ] Make the platform limitation explicit in the test output: a skipped drive-letter case on non-Windows is reported as skipped, not counted as proof of the full acceptance criterion.
- [ ] Assert exact registry values (`.claude/skills/<fixture>/SKILL.md`, repo-relative pack paths) and that `resolveSkillPath` returns a regular `SKILL.md` file on both branches.
- [ ] Assert outside-root strict conversion produces one structured warning and no registry entry (loud-failure case; also pins that valid relative paths are never flagged).
- [ ] Assert engine-level codes for the diagnostic split — directory-shaped path → `skill-path-unreadable`; readable content without frontmatter → `skill-frontmatter-missing`; malformed YAML → `frontmatter-parse-error`; missing file → `skill-not-found` — inspecting the enforcement result code, not substring-matching internal messages, proving the doubled `[parallel-required] [frontmatter-error]` composition is gone while spawns still fail closed.

### Workstream E — Docs

- [ ] State the repo-relative `SKILL.md` path contract explicitly in the catalog-only registry paragraph of `.claude/docs/architecture.md`.
- [ ] Add a dedicated `reference-index.md` row for `.claude/hooks/infrastructure/skill-registry.ts`; no unrelated index rows or surrounding doc refactor.

### Verification and regression

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes (includes the new test once registered).
- [ ] Manual spot-check: `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` shows a repo-relative `path` under a forward-slash `CLAUDE_PROJECT_DIR`.
- [ ] Preservation: a genuinely malformed `SKILL.md` still blocks with `frontmatter-parse-error`; a missing `SKILL.md` still blocks with `skill-not-found`; a directory or unreadable path still blocks with `skill-path-unreadable`.
- [ ] Preservation: `test-batch-prep-enforcement.ts` passes unmodified (exported reader signature stable).

## Acceptance Criteria

- [ ] Registry entries expose repo-relative `SKILL.md` paths when `CLAUDE_PROJECT_DIR` uses forward slashes, backslashes, or mixed separators on Windows.
- [ ] `resolveSkillPath` returns a regular `SKILL.md` file (never a directory or other filesystem object) on both the registry branch and the flat fallback, in all separator permutations.
- [ ] A canonical spawn of a registered skill under a forward-slash project-directory variable passes the enforcement engine's frontmatter read and reaches the ordinary gate sequence.
- [ ] Relativization failure inside either registry is loud (one `emit('WARN', ...)` structured warning, entry skipped), never a silently stored absolute path; containment is decided pre-strip, so outside-root POSIX/UNC inputs are also caught.
- [ ] Fail-closed frontmatter blocks carry their failure domain in the enforcement `code` (`skill-path-unreadable` / `skill-frontmatter-missing` / `frontmatter-parse-error` / `skill-not-found`), rendered exactly once by the engine — the doubled-prefix composition cannot recur.
- [ ] A regression test covers the separator-mismatch matrix (portable strict-conversion proof everywhere; live platform matrix where producible) and runs in `hooks:selftest`.
- [ ] `pack-registry.ts` relativization behaves identically under the same matrix, with one validation per candidate directory.

## Done Means

On a Windows checkout with a forward-slash `CLAUDE_PROJECT_DIR`, a canonical spawn of any registered skill passes frontmatter validation and reaches the normal gate sequence; the registry never stores an absolute path silently; enforcement diagnostics name the true failure domain; and the verification suite proves it stays that way.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map; hooks-infrastructure rows consulted for `normalize.ts`, `parallel-execution.ts`, `validate-parallel-execution.ts` (partial: targeted rows only, rest of index not relevant to this issue).
- `.claude/docs/llm-context.md` - vocabulary source for framework zones and skill execution hierarchy (partial: overview sections).
- `.claude/hooks/infrastructure/skill-registry.ts` - live surface carrying `normalizeRegistryPath`, the registry `path` contract, `parseSkillFile` null lane, and the TTL cache.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - live surface carrying `resolveSkillPath`, both resolution branches, and the flat fallback.
- `.claude/hooks/infrastructure/paths.ts` - canonicalization boundary; carries `normalizePath`, `repoRelativePath` (including its unmatched-input leading-slash strip), and the module-level root caches.
- `.claude/hooks/validation/validate-parallel-execution.ts` - live surface carrying `readSkillFrontmatter` and the fail-closed frontmatter branches.
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` - live surface carrying the `parallelCheck.code ?? 'parallel-required'` defaulting in `runParallelCheck`.
- `.claude/hooks/infrastructure/enforcement/engine.ts` - live surface carrying `formatResult`, the single `[tamdoma][BLOCK][code]` envelope owner.
- `.claude/hooks/infrastructure/pack-registry.ts` - second raw-replace instance and `listPackDirectories` triple normalization.
- `.claude/hooks/infrastructure/hook-logger.ts` - `emit` signature and runtime-import-free module (cycle-safety for registry imports).
- `package.json` - `hooks:selftest` / `hooks:verify` chains where the regression test registers.
- `.claude/hooks/tests/test-git-executor.ts`, `.claude/hooks/tests/test-resume-state-contract.ts`, `.claude/hooks/tests/test-content-path-matching.ts` - established subprocess and temp-root patterns for `CLAUDE_PROJECT_DIR` permutation tests.
- `.claude/hooks/tests/test-batch-prep-enforcement.ts` - existing consumer of the exported `readSkillFrontmatter`, pinning the compatibility-adapter constraint.

## Doc/Code Tensions

- `.claude/docs/architecture.md` implies but never states the repo-relative registry path contract; live code cannot detect violating it. Repair is in scope (Workstream E). (Inherited from seed; confirmed still unstated.)
- The fail-closed block text claims a parse-domain fault ("YAML syntax errors or encoding issues") for what can be a resolution-domain fault — confirmed at `validate-parallel-execution.ts:427`. Repair is in scope (Workstream C).
- `validate-parallel-execution.ts` embeds hook-protocol prefixes in many non-frontmatter block messages (unit-execution, batch-input, mixed-mode, missing-infrastructure, and ordinary parallel-policy branches) even though `enforcement/engine.ts` `formatResult` owns the final `[tamdoma][BLOCK][code]` envelope. Workstream C repairs only the frontmatter/path failure lane implicated by this issue; the file-wide mismatch stays recorded here as deferred, non-blocking debt.
- `.claude/docs/reference-index.md` has no dedicated row for `skill-registry.ts` (confirmed by grep: only `normalize.ts`, `parallel-execution.ts`, and validator rows exist); reachable only through the umbrella infrastructure row. Repair accepted into scope (Workstream E).

## Addendum Log

- 2026-07-13: Issue imported from portable seed `issues/open/registry-path-normalization.md`; planning brief translated and expanded during the import grounding pass.
- 2026-07-13: Planning grill round 1 settled fix shape (reuse `repoRelativePath`), sweep scope (include `pack-registry.ts`), loud-failure posture (warn + skip entry), flat-fallback disposition (point at `SKILL.md`), and index-row repair (in scope).
- 2026-07-13: Planning synthesis merged both consultant positions and two rebuttal rounds each; adopted strict pre-strip containment with exact-root rejection, `isFile()` on both resolver branches, typed diagnostic codes via the existing `code` channel, `emit('WARN', ...)` reuse, pack validate-once, slash-dance removal, portable/platform test split, and the exported-reader compatibility constraint. No fork left open.
