# Position

The approved planning decision is implementable with one important execution discipline: extract the resolver dependency closure first, preserve the hook module as the compatibility facade, and only then migrate the two shared-library consumers. That ordering keeps the new module inside the enforced hook TypeScript graph while consumers are changed; `hooks:typecheck` includes hook and workflow TypeScript, whereas the current `skills:typecheck` command covers only two `admin-pre-update-check` files. (`tsconfig.hooks.json`; `package.json`)

The extraction should be structural rather than a rewrite. Move the canonical path-only state and functions from `.claude/hooks/infrastructure/paths.ts` into `.claude/skills/_shared/libraries/repo-paths/index.ts`, but leave workspace selection, frontmatter parsing, warning emission, and deliverable lookup in the hook facade. The live resolver's actual contract includes marker gating, the `.spec` test-root redirect, repo-root handling for bare relative values, and native fallback for unknown leading roots, so the implementation must preserve all four rather than simplifying the rule to “every leading slash is repo-relative.” (`.claude/hooks/infrastructure/paths.ts` — `resolveRepoPathField`, `repoRelativePath`, `REPO_ROOT_MARKERS`)

The pure platform seam should be smaller than the production API. It should receive a typed subset of path operations plus explicit repo and `.spec` roots, and return the resolved field. Production `resolveRepoPathField` supplies host `node:path`, detected repo root, and `specBaseDir()`. The fixture supplies `path.posix` or `path.win32`. This makes the win32 behavior testable on any host without exporting `specBaseDir`, cache state, or a general resolver object.

The consumer migration must resolve values at the boundary where they become filesystem paths. In image-slot coverage, that includes the initial handoff paths, returned context fields, and every candidate before `existsSync`; otherwise the candidate chains retain the silent win32 fall-through bug. (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` — `readCoverageContext`, `resolveProjectPath`, `resolveDistPath`, `componentMapCandidates`, `firstPresentPath`) In mockup paragraph coverage, both JSON handoff reads and the report output path need canonical resolution; the current `readJson(resolve(path))` and direct `outputs.log_path` write split path interpretation across two boundaries. (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` — `runCoverage`, `readJson`)

# Recommended Direction

Implement in six commits or reviewable slices, while keeping the final issue change atomic:

1. Add the shared resolver module and platform seam.
2. Convert `.claude/hooks/infrastructure/paths.ts` into the compatibility facade without changing existing export identities required by callers.
3. Add and wire the dedicated `validators:verify-repo-paths-fixtures` lane, then prove it fails against bare `path.resolve` for canonical marker-rooted paths.
4. Migrate image-slot and mockup-paragraph handoff-derived values, including candidate probes and report output.
5. Perform and record the locked `_shared/libraries/` provenance sweep; do not migrate skill-local legacy importers.
6. Update the two contract documents, reference index, package verification chain, and hook checksum registry.

Do not expand the shared module to all of `paths.ts`. The hook file currently combines path primitives with workspace state, promoted-deliverable reads, frontmatter parsing, and hook logging; pulling that whole module into shared script code would reverse the intended dependency boundary. (`.claude/hooks/infrastructure/paths.ts`)

# Risks

1. **Facade incompleteness.** Existing callers import more than `resolveRepoPathField`; moving symbols without re-exporting the current public surface can create broad compile failures. Keep all existing exports addressable from the hook facade, even when only the resolver closure moves.
2. **Duplicated mutable state.** If repo-root or `.spec` cache ownership is copied rather than moved, hook and script calls can disagree after test environment changes. One module must own each cache.
3. **Over-resolving internal paths.** The sweep must classify data provenance. Native joins for project-internal traversal are not handoff-path defects and should remain native.
4. **Incomplete image migration.** Fixing top-level assignments but not `existsSync(resolve(candidate))` leaves silent fallback behavior intact. (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`)
5. **False platform confidence.** Tests that branch on the host platform or use only OS-absolute temp paths cannot reproduce the defect. The new fixture must invoke both `path.posix` and `path.win32` explicitly.
6. **Contract overstatement.** Drive and UNC inputs currently pass through host `path.resolve`; fixtures must preserve observable behavior, not invent lexical-identity guarantees. (`.claude/hooks/infrastructure/paths.ts` — `resolveRepoPathField`)
7. **Verification residue.** Editing the registered hook facade requires regenerating its checksum row. (`.claude/hooks/checksums.json` — `infrastructure/paths.ts`; `.claude/hooks/README.md` — checksum generation command)

# Simpler Alternative

A smaller patch could import `.claude/hooks/infrastructure/paths.ts` directly from the two broken shared libraries and replace their bare `resolve()` calls. Reject that alternative: skill scripts already reaching into hook infrastructure are the architectural problem this issue is meant to stop, and it would retain hook-only frontmatter/logger dependencies behind a script import. The smallest acceptable implementation is the narrow shared extraction plus facade, not another direct hook import.

# Checklist

- [ ] Inventory the current exports and dependency closure of `.claude/hooks/infrastructure/paths.ts` before moving code.
- [ ] Create `.claude/skills/_shared/libraries/repo-paths/index.ts` with strict ES2020-compatible types and no hook imports.
- [ ] Keep `specBaseDir`, environment reads, and caches private; expose only preserved public helpers plus one narrow pure platform seam.
- [ ] Re-export moved public symbols through `.claude/hooks/infrastructure/paths.ts`; leave hook-only workspace and logging code there.
- [ ] Run `bun run hooks:typecheck` immediately after extraction to prove the import direction is valid.
- [ ] Add table-driven posix/win32 fixtures for `.spec`, `.claude`, `.temp`, unknown-root fallback, bare relative, override-root, drive, and UNC behavior.
- [ ] Add a bare-`resolve()` negative control for the canonical marker-rooted cases.
- [ ] Register `validators:verify-repo-paths-fixtures` beside the existing shared-library fixture lanes and include it in `framework:verify:core`. (`package.json`)
- [ ] Replace handoff-derived `resolve()` calls and candidate probes in image-slot coverage with the canonical resolver.
- [ ] Canonically resolve both handoff reads and the report output boundary in mockup paragraph coverage.
- [ ] Audit all `_shared/libraries/` `node:path` resolution by provenance and record every retained internal use.
- [ ] Re-derive and record the skill-local legacy-import inventory without migrating it.
- [ ] Document path-value meaning in `handoff-schema.md` and script-consumer obligation in `skill-shape-contract.md`; retain the explicit bounded legacy exemption. (`.claude/workflow/skill-shape-contract.md` — `## What This Contract Does Not Govern`; `.claude/workflow/orchestrator/handoff-schema.md`)
- [ ] Add reference-index rows for the shared module and its fixture lane; the current index has rows for the affected libraries and hook resolver but none for `repo-paths`. (`.claude/docs/reference-index.md` — shared-library and hook path rows)
- [ ] Regenerate `.claude/hooks/checksums.json`.
- [ ] Run the focused fixture lane, both affected consumer fixture lanes, `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`.
- [ ] Confirm no hook-test expectation changed and no direct handoff-derived bare `resolve()` remains under `_shared/libraries/`.

## Rebuttal Addendum

Claude's closure correction is valid and should be absorbed. My independent position described moving the path-only dependency closure but did not enumerate it tightly enough: `detectRepoRoot`, `claudeDir`, and their two caches are one ownership cluster, while private `specBaseDir()` is also used by hook-side `businessDir()` and `workspaceSpecDir()`. Leaving either reader behind with a copied helper or cache would violate the single-owner requirement. The implementation plan should therefore name the full closure Claude listed, move the already-public `rootSpecDir()` as the public accessor for the private `.spec` base, and rewire the two remaining hook-side callers through that accessor. The live call graph confirms this is a correction to execution detail, not an expansion of the approved resolver contract. (`.claude/hooks/infrastructure/paths.ts` — `detectRepoRoot`, `claudeDir`, `specBaseDir`, `rootSpecDir`, `businessDir`, `workspaceSpecDir`)

Claude is also right that the shared module itself is not pure. Repository discovery uses `fs.existsSync` and `__dirname`; only the injected platform-semantics seam is pure. The implementation must remain CommonJS-compatible because both `package.json` and `tsconfig.hooks.json` establish that module floor, and it must preserve the `__dirname` walk-up fallback after relocation. (`.claude/hooks/infrastructure/paths.ts` — `walkUpFind`, `detectRepoRoot`; `package.json`; `tsconfig.hooks.json`)

The strongest new point is the fixture's typecheck gap. The facade import brings `repo-paths/index.ts` into `hooks:typecheck`, but it does not bring `repo-paths/scripts/verify-fixtures.ts` into that program because `tsconfig.hooks.json` includes only hook and workflow sources. Adding the fixture entrypoint to the existing hardcoded `skills:typecheck` command is the smallest repository-shaped fix; widening the hook tsconfig to all skills would be unnecessary scope. The implementation verification should deliberately prove both links: a temporary error in `index.ts` must fail `hooks:typecheck`, and a temporary error in the fixture must fail `skills:typecheck`. (`tsconfig.hooks.json`; `package.json` — `hooks:typecheck`, `skills:typecheck`)

I also accept Claude's consumer-boundary refinements: resolve mockup handoff values at call sites and make `readJson` consume an already-resolved path; resolve image candidates once before probing rather than resolving again after selection. These choices make path interpretation ownership explicit and remove duplicate work without changing behavior. Native `join` calls on already-canonical absolute roots remain internal path construction and should not be migrated. (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` — `readJson`, `runCoverage`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` — `resolveDistPath`, `componentMapCandidates`, `firstPresentPath`)

One boundary should remain explicit during synthesis: reconciling `.claude/skills/test-content-quality/SKILL.md` is documentation consistency work, not a reason to migrate that skill's imports in this issue. Its current local prohibition permits `resolveRepoPathField` from hook infrastructure, while the approved universal rule will direct new consumers to the shared library; update the wording to acknowledge the bounded legacy exemption and preserve the operator-locked no-migration scope. The R0 index still correctly locates `businessDir()` at the hook facade, so it needs confirmation rather than a path rewrite. (`.claude/skills/test-content-quality/SKILL.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`)

With those additions, Claude's direction is compatible with mine and materially improves the execution contract. The synthesis should adopt the complete move-set inventory, CommonJS constraint, fixture typecheck registration, single-resolution consumer shape, and documentation reconciliation while retaining the approved narrow shared API and locked migration boundary.

## Addendum Log

- 2026-07-24: Scaffold created at issue import.
- 2026-07-24: Added Codex's independent implementation position from the approved planning synthesis and live resolver, consumer, verification, and documentation surfaces.
- 2026-07-24: Added Codex implementation rebuttal round 1; accepted Claude's closure, module-format, fixture-typecheck, and boundary-resolution corrections while preserving the locked skill-local migration exclusion.
