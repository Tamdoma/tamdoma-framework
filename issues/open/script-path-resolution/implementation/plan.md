# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Share the hook layer's canonical repo-path resolution with skill and library scripts and migrate direct `node:path` resolution of handoff path fields.
- Execution outcome sought: Canonical `/.spec/...` handoff paths resolve under the repo root in every consumer on every platform through one implementation.
- Why this implementation matters now: A Windows host failure degraded a deterministic verification gate into manual checking.
- Constraints and exclusions: Handoff path convention unchanged; hook-side behavior unchanged; skill-local importers are recorded, not migrated; the surfacing render-verification phase is out of scope.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation is execution-ready when the move set, the seam shape, the guard's registration lane, and the consumer resolution boundaries are settled and both consultants have converged through synthesis. **All four are settled; synthesis is complete and this brief awaits approval.**

## Implementation Scope

- Extract the repo-path resolution closure from `.claude/hooks/infrastructure/paths.ts` into `.claude/skills/_shared/libraries/repo-paths/index.ts`, leaving the hook module as a re-export facade with a name-for-name identical public surface.
- Factor the host-bound resolution behind one pure seam taking an injected path-operations record plus explicit repo and `.spec` roots.
- Add `repo-paths/scripts/verify-fixtures.ts` as the platform-semantics guard, registered in both a runtime lane and a typecheck lane.
- Migrate the two shared-library consumers: `image-slot-coverage/scripts/lib/handoff.ts` and `mockup-paragraph-coverage/scripts/lib/coverage-core.ts`.
- Record the locked `_shared/libraries/` provenance sweep and the skill-local legacy-importer inventory.
- Document the convention and the consumer obligation, reconcile the one skill doc that already encodes the old arrangement, add reference-index rows, and regenerate hook checksums.

## Non-Goals

- No change to the handoff path convention or to hook-side enforcement semantics.
- No repointing of skill-local hook-internal importers (locked planning fork 1); they are inventoried only.
- No recurring lint gate (locked planning fork 4).
- No widening of `tsconfig.hooks.json`'s `include` to reach into `.claude/skills/`.
- No new class, resolver registry, path-field schema, or generic filesystem abstraction.
- No rework of the render-verification phase that surfaced the failure.

## Deliverables

- `.claude/skills/_shared/libraries/repo-paths/index.ts` — the moved closure plus one pure seam.
- `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts` — the table-driven posix/win32 guard.
- `.claude/hooks/infrastructure/paths.ts` rewired to a facade, with `businessDir()` and `workspaceSpecDir()` moved onto `rootSpecDir()`.
- `package.json`: `validators:verify-repo-paths-fixtures` chained into `framework:verify:core`, and the fixture entrypoint appended to `skills:typecheck`.
- Migrated handoff resolution in both consumer libraries, including candidate probes and the report output boundary.
- An auditable provenance sweep record and a re-derived legacy-importer inventory.
- Documentation edits in `handoff-schema.md`, `skill-shape-contract.md`, `test-content-quality/SKILL.md`, and `.claude/docs/reference-index.md`.
- Regenerated `.claude/hooks/checksums.json`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. The extraction is a relocation with a single new seam, not a redesign: one owner per cache, one public accessor per private value, no mirrored state, and no second resolution API.

## Risks

1. **Split cache state.** The highest-probability defect. `claudeDir()` reads `cachedClaudeDir`, which only `detectRepoRoot()` writes; separating them yields two modules with independent caches that diverge the moment `CLAUDE_PROJECT_DIR` differs from the walk-up result. Mitigation: the move set below is named, not discovered, and a post-rewire grep asserts each cache name appears in exactly one file. (`.claude/hooks/infrastructure/paths.ts` — `detectRepoRoot`, `claudeDir`)
2. **Orphaned `specBaseDir` callers.** `businessDir()` and `workspaceSpecDir()` call the private helper directly and stay hook-side; the facade cannot re-export a symbol the library deliberately does not export. Mitigation: `rootSpecDir()` moves as the public accessor and both callers are rewired to it in the same commit. (`.claude/hooks/infrastructure/paths.ts` — `businessDir`, `workspaceSpecDir`, `rootSpecDir`)
3. **Module-format regression.** The binding constraint is module format, not language level: `detectRepoRoot`'s third strategy reads `__dirname`. Authoring the library as ESM or reaching for `import.meta.url` breaks the walk-up fallback silently. Mitigation: CommonJS-compatible authoring, extensionless relative specifiers, no `import.meta`. (`.claude/hooks/infrastructure/paths.ts` — `detectRepoRoot`; `tsconfig.hooks.json`; `package.json` — `"type": "commonjs"`)
4. **An untypechecked guard.** The facade import pulls `index.ts` into the hook program, but nothing pulls `verify-fixtures.ts` into any program. Registering only the runtime `validators:*` lane ships the guard itself unguarded. Mitigation: append the fixture to `skills:typecheck`'s hardcoded file list. (`tsconfig.hooks.json` — `include`; `package.json` — `skills:typecheck`)
5. **Dual-configuration exposure from that registration.** `skills:typecheck` runs `--target ES2022 --module ESNext --moduleResolution bundler --types bun`, so adding the fixture pulls `index.ts` into an ESNext/bundler program as well as the CommonJS hook program. The module must typecheck clean under both. Mitigation: expect it rather than discover it; the named contingency is recorded under Rollout Notes.
6. **A fixture that cannot fail.** Tests that branch on host platform, use OS-absolute temp paths, or assert literal win32 strings for the fallback branches will false-pass or false-fail for reasons unrelated to the defect — and the likely repair is to weaken the assertion. Mitigation: no host-platform branching; every fallback-branch expectation computed as `impl.resolve(input)`; a bare-`resolve` negative control that must fail the canonical marker cases.
7. **Half-migrated probes.** Fixing the nine field assignments but not the candidate helpers leaves the silent branch intact: a canonical candidate simply fails `existsSync` and the chain falls through with no error. (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` — `resolveProjectPath`, `resolveDistPath`, `componentMapCandidates`, `firstPresentPath`)
8. **Split interpretation ownership in the mockup consumer.** `readJson` resolves internally while its callers pass raw handoff values, and `outputs.log_path` is written unresolved — path interpretation lives at two boundaries. Mitigation: resolve once, at the call site. (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` — `readJson`, `runCoverage`)
9. **Over-resolving internal paths.** Native joins over already-canonical roots are internal path construction, not handoff-path defects. Mitigation: the sweep classifies by data provenance, and the two known internal joins are pre-classified below so the sweep does not relitigate them.
10. **Documentation surfaces the sweep would miss.** `.claude/skills/test-content-quality/SKILL.md` carries a skill-local prohibition permitting `resolveRepoPathField` from hook infrastructure, which becomes a narrower contradiction of the new universal rule; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md` documents `businessDir()` at the hook module, which stays true because `businessDir` is not in the move set. Mitigation: reconcile the first as wording, confirm the second unchanged.
11. **Checksum residue.** Editing the registered hook file invalidates its registry row. Mitigation: regenerate and diff. (`.claude/hooks/checksums.json` — `infrastructure/paths.ts`)

## Ordered Execution Structure

Six reviewable slices. The extraction is proven before any consumer is touched; the final issue change lands atomically.

**Slice 1 — extract the closure and convert the hook module to a facade.**

Move exactly this closure into `.claude/skills/_shared/libraries/repo-paths/index.ts`: `CLAUDE_REL`, `TEST_SPEC_ROOT_ENV`, `walkUpFind`, `detectRepoRoot`, `claudeDir`, `repoRoot`, `resolveInClaude`, `resolveInRepo`, `normalizePath`, `specBaseDir`, `rootSpecDir`, `resolveSpecRelative`, `REPO_ROOT_MARKERS`, `repoRelativePath`, `resolveRepoPathField`, `cachedRepoRoot`, and `cachedClaudeDir`. Everything else stays hook-side and imports the moved names. `setTestSpecRoot` in particular does not move: it composes the env write with `resetWorkspaceCache()`, which is hook-only state.

The moved code is **not** filesystem-free — `detectRepoRoot` reaches `fs.existsSync` through `walkUpFind`. Only the seam is pure, and the fixture must not be written as if the module were.

**Slice 2 — add the pure seam.**

One function, not an object: it takes a path-operations record (`resolve` and `join` only), the repo root and `.spec` root as already-normalized strings, and the input path, and returns the resolved value. Production `resolveRepoPathField` becomes a thin wrapper supplying host `node:path`, `repoRoot()`, and `specBaseDir()`. The seam follows the precedent of the module's existing narrow test-facing exports rather than becoming a second general-purpose resolution API.

All four live resolver behaviors are preserved rather than simplified to "every leading slash is repo-relative": marker gating against `.spec`/`.claude`/`.temp`, the `.spec` test-root redirect, repo-root handling for bare relative values, and native fallback for unknown leading roots.

**Slice 3 — add and register the guard, and prove it has teeth.**

Table-driven over `path.posix` and `path.win32`, no host-platform branching. Register `validators:verify-repo-paths-fixtures` beside the existing `validators:*` entries and chain it into `framework:verify:core`; append the fixture entrypoint to `skills:typecheck`. Prove the negative control fails the canonical marker cases before moving on.

**Slice 4 — migrate image-slot coverage.**

The nine handoff fields in `readCoverageContext` plus every candidate probe. `firstPresentPath` currently resolves twice — inside the `existsSync` predicate and again on the winner; after migration it resolves once and returns that value.

**Slice 5 — migrate mockup paragraph coverage.**

Resolve at the call sites of `readTestVerifyHandoff` and `readDesignMockupHandoff`, reduce `readJson` to a plain read of an already-resolved path, and resolve `outputs.log_path` before it reaches `writeCoverageReport`. Both libraries end up with the same shape: interpretation happens once, at the boundary.

**Slice 6 — sweep record, inventory, documentation, index, checksums.**

## Regression Checklist

**Extraction and facade**

- [ ] Enumerate the live export surface of `.claude/hooks/infrastructure/paths.ts` before editing; the post-rewire surface must match it name for name. This step is verification of the named move set, not discovery of it.
- [ ] Create `.claude/skills/_shared/libraries/repo-paths/index.ts` carrying the closure named in slice 1.
- [ ] Keep `specBaseDir`, `resolveSpecRelative`, `walkUpFind`, `CLAUDE_REL`, and both caches unexported; export only the previously public names plus the seam.
- [ ] Rewrite `businessDir()` and `workspaceSpecDir()` to call `rootSpecDir()` instead of `specBaseDir()`.
- [ ] Leave `activeWorkspace`, `resolveInWorkspace`, `resolveInWorkspacePackage`, `workspaceSpecDir`, `workspaceSpecRelative`, `workspaceAwareSpecDirs`, `isWorkspaceScoped`, `resetWorkspaceCache`, `setTestSpecRoot`, `resetTestSpecRoot`, `businessDir`, `businessPath`, `specPath`, `rootSpecPath`, `sharedDeliverablePath`, `resolveDeliverable`, `readPromotedTarget`, `ensureDirExists`, `strictRepoRelativePath`, `matchesContentPath`, and `CONTENT_PATHS` in the hook module.
- [ ] Author to the CommonJS floor: `strict`-clean, extensionless relative specifiers, no `import.meta`, no import of anything under `.claude/hooks/`. Preserve the `__dirname` walk-up fallback after relocation.
- [ ] Rewire the hook module to import and re-export the moved names; confirm no resolver body remains duplicated.
- [ ] Grep for `cachedRepoRoot` and `cachedClaudeDir` and confirm each appears in exactly one file.
- [ ] Run `bun run hooks:typecheck` immediately after extraction, before touching any consumer, to prove the import direction is valid.
- [ ] Run `bun run hooks:verify` and confirm zero edits to any hook test's expectations.

**Guard**

- [ ] Add `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts`, table-driven over `path.posix` and `path.win32`, with no host-platform branching.
- [ ] Cases: `/.spec/...` under the repo root; `/.spec/...` under a `TAMDOMA_TEST_SPEC_ROOT` override; `/.claude/...`; `/.temp/...`; a leading-slash non-marker first segment; a bare relative field resolving repo-root-relative rather than cwd-relative; a drive-form input; a UNC-form input.
- [ ] Compute every fallback-branch expectation as `impl.resolve(input)`, never as a literal string. This is what the locked "behavior, not string identity" rule means in code: the drive/UNC and unknown-root branches both terminate in `impl.resolve(inputPath)`, and `path.win32.resolve` on a POSIX host prefixes the host cwd.
- [ ] Add a bare-`resolve` reference implementation and assert it fails the canonical marker-rooted cases.
- [ ] Register `validators:verify-repo-paths-fixtures` in `package.json` and chain it into `framework:verify:core` beside the other `validators:*` entries.
- [ ] Append the fixture entrypoint to the hardcoded `skills:typecheck` file list.

**Consumers**

- [ ] Migrate the nine handoff fields in `readCoverageContext` to `resolveRepoPathField`.
- [ ] Migrate `resolveProjectPath`, `resolveDistPath`'s explicit-candidate loop, `componentMapCandidates`, and `firstPresentPath` so `existsSync` probes canonically resolved candidates.
- [ ] Collapse `firstPresentPath`'s double resolution to a single resolve.
- [ ] Leave `join(projectPath, 'dist')` in `resolveDistPath` and `join(absolute, '_component-map.json')` in `componentMapCandidates` native; both operate on values already canonically resolved by the time they run. Record both as internal-provenance in the sweep so the sweep does not relitigate them.
- [ ] In `coverage-core.ts`, resolve at the call sites of `readTestVerifyHandoff` and `readDesignMockupHandoff` and reduce `readJson` to a read of an already-resolved path.
- [ ] Resolve `testVerifyHandoff.outputs.log_path` before passing it to `writeCoverageReport`.
- [ ] Enumerate each migrated bare-relative call site and record that repo-root-relative resolution matches the caller's expectation (locked planning fork 3). This enumeration is the real check — both fixture corpora use absolute temp paths and do not exercise it.

**Sweep, inventory, documentation**

- [ ] Sweep every `.ts` under `.claude/skills/_shared/libraries/` importing `node:path` for resolution; classify each hit by data provenance, not call-site syntax, and record every classification.
- [ ] Re-derive the skill-local hook-path importer inventory at implementation time; do not carry planning's count forward as fact. Flag `admin-satellite-resume/scripts/force-reset.ts` (`rootSpecDir`) and `admin-apply-framework-update/test/run-fixtures.ts` (`resolveInRepo`) as out-of-move-set importers for the follow-up issue.
- [ ] Confirm every legacy importer still compiles against the facade re-export.
- [ ] State the path-value convention in `.claude/workflow/orchestrator/handoff-schema.md`: leading slash means repo-relative, marker-gated to `.spec`/`.claude`/`.temp`, `.spec` subject to the sandbox redirect, unknown roots falling back to native resolution.
- [ ] State the consumer obligation in `.claude/workflow/skill-shape-contract.md`, written prospectively with the bounded legacy-import exemption named.
- [ ] Reconcile `.claude/skills/test-content-quality/SKILL.md`'s narrower prohibition so it acknowledges the bounded legacy exemption instead of contradicting the universal rule. This is documentation-consistency work only; that skill's imports are not migrated in this issue.
- [ ] Confirm `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`'s `businessDir()` reference remains accurate; it needs confirmation, not a path rewrite.
- [ ] Add `.claude/docs/reference-index.md` rows for the new library and its fixture lane.
- [ ] Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` and diff.

**Verification**

- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass with zero edits to any hook test's expectations. An expectation edit is a failed extraction, not a passing one.
- [ ] Prove both typecheck links deliberately: introduce a temporary type error in `repo-paths/index.ts` and confirm `hooks:typecheck` fails; introduce one in the fixture and confirm `skills:typecheck` fails. Revert both.
- [ ] `validators:verify-image-slot-coverage-fixtures` and `validators:verify-mockup-coverage-fixtures` stay green.
- [ ] `bun run framework:verify` passes end to end.
- [ ] Confirm no direct handoff-derived bare `resolve()` remains under `.claude/skills/_shared/libraries/`.
- [ ] The image-slot coverage runner completes against a canonical-form handoff under win32 semantics.
- [ ] Confirm an unreferenced code-only shared library is inert to library injection by reading the injection resolver, not by inferring from folder shape.

## Rollout Notes

- **Ordering is load-bearing, not stylistic.** The library gains enforced typecheck coverage only because the facade imports it into `tsconfig.hooks.json`'s program. Authoring consumer migrations before the facade exists would author them against an untypechecked module.
- **Named contingency for risk 5.** If `index.ts` does not typecheck clean under `skills:typecheck`'s `--module ESNext --moduleResolution bundler --types bun` configuration, the resolution is a sibling bare-`tsc` lane in the shape of the existing `hooks:typecheck:state-fixtures` entry (`--module commonjs --moduleResolution node --types bun`), chained into `hooks:verify:core` — **not** a change to the module's authoring, and **not** dropping the typecheck registration. The module's CommonJS floor is fixed by `__dirname`; the lane is the adjustable side. (`package.json` — `hooks:typecheck:state-fixtures`, `hooks:verify:core`)
- **Facade identity.** At most, hook-side may gain a check that the re-exported symbol is the same function object as the library's. No semantics matrix is added to `test-spec-sandbox-paths.ts` (locked planning fork 4) — a test whose assertions are edited during the extraction cannot evidence that the extraction changed nothing.
- **Migration residue.** The follow-up issue for skill-local importers depends on the rule text from slice 6 existing first, and carries the two out-of-move-set importers as its known hard cases.

## Review Addendum

Pending.

## Grounding Anchors

- `.claude/hooks/infrastructure/paths.ts` - the move set, the cache pair, `specBaseDir` privacy and its hook-side callers, `detectRepoRoot`'s `__dirname` strategy, and `resolveRepoPathField`'s four branches.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` - the nine handoff fields, the candidate probes, and the two internal joins.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` - the second defect site and the split interpretation boundary.
- `package.json` - `hooks:typecheck` vs the hardcoded `skills:typecheck` flag set, the `hooks:typecheck:state-fixtures` bare-lane precedent, the `validators:verify-*` convention, and the `framework:verify:core` / `hooks:verify:core` chains.
- `tsconfig.hooks.json` - the `include` boundary and the CommonJS module floor.
- `.claude/hooks/checksums.json`, `.claude/hooks/README.md` - the registry row and the regeneration command.
- `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/skill-shape-contract.md` - the two documentation surfaces split by kind.
- `.claude/skills/test-content-quality/SKILL.md`, `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md` - the two docs that already encode the current arrangement.
- `.claude/docs/reference-index.md` - placement and vocabulary truth for shared libraries.
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml` - lifecycle grounding surfaces.

## Doc/Code Tensions

- Confirmed this pass: `package.json` carries a `hooks:typecheck:state-fixtures` bare-`tsc` lane using `--module commonjs --moduleResolution node --types bun`, chained into `hooks:verify:core`. Neither consultant surfaced it. It does not displace the `skills:typecheck` registration both consultants recommended, but it is the exact host-shaped precedent for the risk-5 contingency and is recorded there rather than left to be improvised.
- Confirmed this pass: `skills:typecheck` uses `--target ES2022 --module ESNext --moduleResolution bundler`, so the extracted module will be typechecked under two different module configurations once the fixture is registered. Both `@types/node` and `@types/bun` are declared devDependencies, but the lane pins `--types bun`, so the `__dirname` declaration must come from `@types/bun` in that program.
- Carried forward from planning and unchanged: `tsconfig.skills.json` exists but is referenced by no npm lane; this issue relies on `hooks:typecheck` plus the hardcoded `skills:typecheck` list rather than resolving that standing tension.
- Carried forward from planning and unchanged: `handoff-schema.md` uses the `/.spec/...` form throughout without defining it; the convention exists only as executable behavior in `resolveRepoPathField`.
- `.claude/skills/test-content-quality/SKILL.md` permits importing `resolveRepoPathField` from hook infrastructure. That permission becomes a narrower duplicate of the new universal rule rather than a contradiction of its intent, and is reconciled as wording; the locked no-migration scope for skill-local importers holds.
- No index drift was found in the `.claude/docs/reference-index.md` rows consulted; the new library has no row by construction, and slice 6 adds it.

## Addendum Log

- 2026-07-24: Scaffold created at issue import.
- 2026-07-24: Implementation synthesis. Both consultants converged on extract-facade-first ordering, the narrow module boundary, the pure seam, and the two consumer migrations. Five execution-shaping questions resolved: the move closure is named in the brief rather than discovered at execution time (Claude); `rootSpecDir()` becomes the public accessor for the private `.spec` base with both hook-side callers rewired (Claude, accepted by Codex); the authoring constraint is stated as a CommonJS module-format floor rather than a language-target level (Claude); the guard is registered in both a runtime lane and a typecheck lane with the dual-configuration consequence recorded and a named contingency (merged, extended by synthesis with the `hooks:typecheck:state-fixtures` precedent); and fallback-branch fixture expectations are computed as `impl.resolve(input)` rather than written as literals (Claude, contract already correct in Codex's risk 6). Codex's six-slice ordering and its refusal to absorb all of `paths.ts` were adopted over Claude's five-landing framing. No fork remains open.
