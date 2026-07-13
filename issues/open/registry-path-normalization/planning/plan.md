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

Diagnostic chain (all confirmed against live code during the import grounding pass):

1. `normalizeRegistryPath()` (`.claude/hooks/infrastructure/skill-registry.ts:163-166`) relativizes via `filePath.replace(repoRoot(), '')` **before** normalizing separators. Scanned `filePath` comes from `path.join` (backslashes on Windows); `repoRoot()` returns `CLAUDE_PROJECT_DIR` verbatim (forward slashes from the current host). Prefix never matches, `replace` no-ops, registry stores an absolute path.
2. `resolveSkillPath()` (`.claude/hooks/infrastructure/enforcement/normalize.ts:33-53`) prefixes the absolute path with `/`, re-joins it under the repo root into a nonexistent doubled path, fails `fs.existsSync`, and falls back to `resolveInRepo('.claude', 'skills', skillName)` — the skill **directory**.
3. The directory passes `fs.existsSync`; `readFileSync` on it throws; `validateParallelExecution`'s fail-closed branch (`.claude/hooks/validation/validate-parallel-execution.ts:421-435`) reports the throw as "YAML syntax errors or encoding issues".

The symptom is environment-conditional: interactive shells exporting backslash-style `CLAUDE_PROJECT_DIR` mask the bug.

## Expected Behavior

- Registry entries expose repo-relative `SKILL.md` paths regardless of the separator style of the host-provided project-directory variable.
- `resolveSkillPath` resolves a registered skill to its `SKILL.md` file (never a directory).
- Canonical spawns proceed to the real gate sequence (handoff validation, parallel policy, spawn confirmation).
- Path comparison in hook infrastructure is separator-insensitive: two spellings of the same on-disk location compare equal.

## Scope

- `.claude/hooks/infrastructure/skill-registry.ts` — `normalizeRegistryPath` relativization fix + loud-failure guard.
- `.claude/hooks/infrastructure/pack-registry.ts:133` — identical raw `fullPath.replace(repoRoot(), '')` pattern; same fix, same loud-failure guard (confirmed in scope by operator grill answer: full sweep).
- Full hook-infrastructure sweep for other raw `repoRoot()` / env-path string comparisons; route confirmed instances through the shared canonicalization in `paths.ts`. Grounding sweep found `skill-registry.ts:164` and `pack-registry.ts:133` as the raw-replace instances; join-with-relative-segments call sites (`resolveInRepo`, `handoff.ts`, `context-embed.ts`, `manifest-enforcement.ts`) are not defective and are out of scope unless the sweep proves otherwise.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — `resolveSkillPath` flat-fallback disposition.
- `.claude/hooks/validation/validate-parallel-execution.ts` — split the fail-closed diagnostic into path-resolution failure vs. YAML parse failure.
- Regression test in `.claude/hooks/tests/` covering the separator-mismatch matrix, wired into the `hooks:selftest` chain in `package.json`.
- Doc touch: make the registry's repo-relative path contract explicit where the catalog-only registry contract is documented (`.claude/docs/architecture.md` registry paragraph), per the seed's Doc/Code Tensions.

## Non-Goals

- No change to the catalog-only discovery model, registry data shape, or consumer API.
- No weakening of fail-closed enforcement: a genuinely unreadable or unparseable skill must still block.
- No consumer-side workarounds or shell/environment shims.
- The `.spec`-mutating test-suite hazard (delete-on-missing-backup restore path) stays a separate issue.
- No opportunistic refactor of `paths.ts` beyond what the fix needs.

## Deliverables

1. Fixed `normalizeRegistryPath` (and the `pack-registry.ts` twin) relativizing through the shared canonicalization boundary.
2. Loud relativization-failure behavior in both registries (posture settled in Decision Framing).
3. `resolveSkillPath` flat-fallback resolution to `SKILL.md` or removal (disposition settled in Decision Framing).
4. Split fail-closed diagnostics in `validate-parallel-execution.ts` distinguishing unreadable-path from unparseable-content.
5. Regression test for the separator matrix, registered in `hooks:selftest`.
6. Explicit repo-relative registry path contract statement in `.claude/docs/architecture.md` (and a `reference-index.md` row for `skill-registry.ts` if the index-drift tension is accepted into scope).

## Inputs Reviewed

- Seed report: `issues/open/registry-path-normalization.md` (lifecycle `seed_path`).
- `issues/config.yaml` grounding config; `.claude/docs/reference-index.md` hooks-infrastructure rows (partial read: targeted rows only).
- Live surfaces: `skill-registry.ts`, `enforcement/normalize.ts`, `paths.ts`, `validate-parallel-execution.ts`, `package.json` verify chains, hook test folder conventions.
- Repo-wide grep for `repoRoot()` / `CLAUDE_PROJECT_DIR` raw-usage sites.

## Findings

- The seed's diagnostic chain is accurate line-for-line against live code (see Observed Symptom citations).
- **Existing primitive:** `repoRelativePath()` in `.claude/hooks/infrastructure/paths.ts:362-377` already normalizes both operands, strips the root prefix case-insensitively, and trims leading slashes. `normalizeRegistryPath` duplicates this job with the broken raw-replace. The DRY fix is `repoRelativePath(filePath)`, not a second inline both-operands normalize.
- **Second instance:** `pack-registry.ts:133` uses the identical broken pattern `normalizePath(fullPath.replace(repoRoot(), ''))`.
- Registry consumers `skill-registry.ts:255` (`readSkillFrontmatter`) and `library-injection.ts:182` join `repoRoot()` with `skill.path` assuming repo-relative; they are correct once the registry contract holds and need no defensive guards.
- `validate-orchestrator-work.ts:73` and `validate-spec-path.ts:315` already normalize `repoRoot()` before comparing; not defective.
- New hook tests are registered by appending to the `hooks:selftest` command chain in `package.json`; existing tests set `CLAUDE_PROJECT_DIR` to temp roots as the established pattern for exercising `paths.ts` caching (`test-content-path-matching.ts`, `test-git-ops.ts`). `paths.ts` caches `cachedRepoRoot` module-level, so the separator-matrix test must run permutations in subprocesses or reset module state.

## Decision Framing

1. **Relativization fix shape** — reuse `repoRelativePath()` from `paths.ts` vs. the seed's inline both-operands normalize. Settled by operator: reuse `repoRelativePath()`. Rationale: existing primitive, case-insensitive on the root prefix, single canonicalization boundary — exactly the systemic contract the seed names.
2. **Sweep scope** — Settled by operator: fix `pack-registry.ts:133` in this issue alongside `skill-registry.ts`; both are the same defect class behind the same contract.
3. **Loud-failure posture** — Settled by operator: structured warning (`console.warn` with structured fields) when a computed registry path remains absolute after relativization, plus skipping the defective entry rather than storing an out-of-contract path. Halting the whole scan was rejected: one bad entry must not take down the whole catalog, and fail-closed enforcement already blocks spawns whose paths cannot resolve.
4. **Flat-fallback disposition** — Settled by operator: point the fallback at `<dir>/SKILL.md` (append `SKILL.md` and existence-check the file). Dropping it was rejected to preserve resolution for skills reachable by name while the registry is cold or degraded; a directory return can never satisfy a frontmatter read, so the file-terminated form is strictly better.
5. **Index-drift repair** — add a dedicated `reference-index.md` row for `skill-registry.ts`. Settled by operator: include in scope (small doc row, direct consequence of this issue's lookup friction).

## Detailed Checklist

### Workstream A — Registry relativization fix (skill-registry.ts, pack-registry.ts)

- [ ] Replace `normalizePath(filePath.replace(repoRoot(), ''))` in `normalizeRegistryPath` (`skill-registry.ts:163-166`) with `repoRelativePath(filePath)` from `paths.ts`; drop the now-redundant leading-slash trim if `repoRelativePath` already guarantees it.
- [ ] Apply the same replacement at `pack-registry.ts:133`.
- [ ] After relativization, guard: if the computed path is still absolute (`/^[A-Za-z]:\//` or leading `/` or `//`), emit a structured `console.warn` (`[skill-registry]` / `[pack-registry]` prefix, fields: scanned path, repo root, computed value) and skip the entry (return `null` from `parseSkillFile` / omit the pack entry) instead of storing it.
- [ ] Verify no other consumer depends on the old absolute-path shape (grep `skill.path` / pack `path` consumers).

### Workstream B — resolveSkillPath fallback (enforcement/normalize.ts)

- [ ] Point the flat fallback at `resolveInRepo('.claude', 'skills', skillName, 'SKILL.md')` and existence-check that file.
- [ ] Confirm every `resolveSkillPath` consumer treats the value as a `SKILL.md` file path (grep `skillPath` uses across enforcement rules and validators).

### Workstream C — Fail-closed diagnostic split (validate-parallel-execution.ts)

- [ ] In the `fm === null` branch (`validate-parallel-execution.ts:421-435`), distinguish: path exists but is a directory (or read threw) → path-resolution-domain message naming the resolved path; file exists and read succeeded but frontmatter extraction returned null → content-domain message. Keep both branches blocking.
- [ ] Keep the existing `skill-not-found` and `frontmatter-parse-error` branches intact.
- [ ] Do not let any new branch convert an unreadable/unparseable skill into an allowed spawn.

### Workstream D — Regression test

- [ ] New test `.claude/hooks/tests/test-registry-path-normalization.ts`: build a temp repo fixture, run registry scan + `resolveSkillPath` under `CLAUDE_PROJECT_DIR` set with forward slashes, backslashes, and mixed separators (Windows-style drive paths), asserting repo-relative registry paths and a `SKILL.md`-terminated resolution in each permutation.
- [ ] Handle the module-level `cachedRepoRoot` cache: run permutations in subprocesses (established pattern: `test-git-executor.ts`) or otherwise isolate module state per permutation.
- [ ] Cover the loud-failure guard: a path that cannot be relativized produces the structured warning and is not stored.
- [ ] Cover the diagnostic split: directory-shaped `skillPath` yields the resolution-domain message, not the YAML message.
- [ ] Register the test in the `hooks:selftest` chain in `package.json`.
- [ ] The test must not mutate real `.spec` state (per the excluded sibling hazard, use temp roots only).

### Workstream E — Docs

- [ ] State the repo-relative `SKILL.md` path contract explicitly in the catalog-only registry paragraph of `.claude/docs/architecture.md`.
- [ ] Add a dedicated `reference-index.md` row for `.claude/hooks/infrastructure/skill-registry.ts`.

### Verification and regression

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes (includes the new test once registered).
- [ ] Manual spot-check: `bun .claude/hooks/infrastructure/skill-registry.ts manifest <skill>` shows a repo-relative `path` under a forward-slash `CLAUDE_PROJECT_DIR`.
- [ ] Preservation: a genuinely malformed `SKILL.md` still blocks with the parse-domain message; a missing `SKILL.md` still blocks with `skill-not-found`.

## Acceptance Criteria

- [ ] Registry entries expose repo-relative `SKILL.md` paths when `CLAUDE_PROJECT_DIR` uses forward slashes, backslashes, or mixed separators on Windows.
- [ ] `resolveSkillPath` returns the `SKILL.md` file path (never a directory) for every registered skill in all separator permutations.
- [ ] A canonical spawn of a registered skill under a forward-slash project-directory variable passes the enforcement engine's frontmatter read and reaches the ordinary gate sequence.
- [ ] Relativization failure inside either registry is loud (structured warning, entry skipped), never a silently stored absolute path.
- [ ] The fail-closed frontmatter block distinguishes path-resolution failure from YAML parse failure in its diagnostic.
- [ ] A regression test covers the separator-mismatch matrix and runs in the framework verification suite (`hooks:selftest`).
- [ ] `pack-registry.ts` relativization behaves identically under the same matrix.

## Done Means

On a Windows checkout with a forward-slash `CLAUDE_PROJECT_DIR`, a canonical spawn of any registered skill passes frontmatter validation and reaches the normal gate sequence; the registry never stores an absolute path silently; and the verification suite proves it stays that way.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map; hooks-infrastructure rows consulted for `normalize.ts`, `parallel-execution.ts`, `validate-parallel-execution.ts` (partial: targeted rows only, rest of index not relevant to this issue).
- `.claude/docs/llm-context.md` - vocabulary source for framework zones and skill execution hierarchy (partial: overview sections).
- `.claude/hooks/infrastructure/skill-registry.ts` - live surface carrying `normalizeRegistryPath` and the registry `path` contract.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - live surface carrying `resolveSkillPath` and the flat fallback.
- `.claude/hooks/infrastructure/paths.ts` - canonicalization boundary; carries `normalizePath` and the existing `repoRelativePath` primitive.
- `.claude/hooks/validation/validate-parallel-execution.ts` - live surface carrying the fail-closed frontmatter branch.
- `.claude/hooks/infrastructure/pack-registry.ts` - second instance of the raw-replace relativization pattern (line 133).
- `package.json` - `hooks:selftest` / `hooks:verify` chains where the regression test registers.
- `.claude/hooks/tests/test-git-executor.ts` - established subprocess pattern for `CLAUDE_PROJECT_DIR` permutation tests.

## Doc/Code Tensions

- `.claude/docs/architecture.md` implies but never states the repo-relative registry path contract; live code cannot detect violating it. Repair is in scope (Workstream E). (Inherited from seed; confirmed still unstated.)
- The fail-closed block text claims a parse-domain fault ("YAML syntax errors or encoding issues") for what can be a resolution-domain fault — confirmed at `validate-parallel-execution.ts:427`. Repair is in scope (Workstream C).
- `.claude/docs/reference-index.md` has no dedicated row for `skill-registry.ts` (confirmed by grep: only `normalize.ts`, `parallel-execution.ts`, and validator rows exist); reachable only through the umbrella infrastructure row. Repair accepted into scope (Workstream E).

## Addendum Log

- 2026-07-13: Issue imported from portable seed `issues/open/registry-path-normalization.md`; planning brief translated and expanded during the import grounding pass.
- 2026-07-13: Planning grill round 1 settled fix shape (reuse `repoRelativePath`), sweep scope (include `pack-registry.ts`), loud-failure posture (warn + skip entry), flat-fallback disposition (point at `SKILL.md`), and index-row repair (in scope).
