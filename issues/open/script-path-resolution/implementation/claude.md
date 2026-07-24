# Position

The approved planning decision is executable as written, but its workstream-1 move list is under-specified in a way that would produce exactly the failure the brief's own risk register names — split mutable state across two modules. The live module keeps `cachedRepoRoot` and `cachedClaudeDir` as file-scoped `let` bindings written by `detectRepoRoot()` and read by `claudeDir()` (`.claude/hooks/infrastructure/paths.ts`). Moving "the repo-root detector and the module-level repo-root cache" while leaving `claudeDir` and `resolveInClaude` behind would leave a hook-side reader of a cache that now lives in another module. The extraction must move the whole root-detection cluster, not the resolver alone.

The same under-specification applies to `specBaseDir`. Fork 5 decided it stays unexported, and that is right, but it has three callers beyond the resolver that the plan does not mention: `businessDir()`, `rootSpecDir()`, and `workspaceSpecDir()` (`.claude/hooks/infrastructure/paths.ts`). Two of those stay hook-side. The clean resolution is that `rootSpecDir()` — which is already nothing but `return specBaseDir()` — moves with the private helper and becomes the library's public accessor, and the two remaining hook-side callers switch from `specBaseDir()` to `rootSpecDir()`. That is a behavior-identical edit, it keeps `specBaseDir` private exactly as fork 5 requires, and it avoids exporting a second name for the same value.

So the true minimal closure is: `CLAUDE_REL`, `TEST_SPEC_ROOT_ENV`, `walkUpFind`, `detectRepoRoot`, `claudeDir`, `repoRoot`, `resolveInClaude`, `resolveInRepo`, `normalizePath`, `specBaseDir`, `rootSpecDir`, `resolveSpecRelative`, `REPO_ROOT_MARKERS`, `repoRelativePath`, `resolveRepoPathField`, and both caches. Everything else — workspace selection, frontmatter reads, promoted-deliverable lookup, `strictRepoRelativePath`, `matchesContentPath`, `CONTENT_PATHS`, `setTestSpecRoot`/`resetTestSpecRoot` — stays in the hook module and imports the moved names (`.claude/hooks/infrastructure/paths.ts`). `setTestSpecRoot` in particular must not move: it composes the env write with `resetWorkspaceCache()`, which is hook-only state.

Two authoring constraints follow from the live surfaces and are not negotiable. First, the moved code is **not** filesystem-free: `detectRepoRoot` reaches `fs.existsSync` through `walkUpFind` (`.claude/hooks/infrastructure/paths.ts`). Only the seam is pure; the module is not, and the fixture must not be written as if it were. Second, `detectRepoRoot`'s third strategy reads `__dirname`. The module changes address when it moves, but it still walks up to the same repo root, so behavior holds — provided the file stays CommonJS-compatible. `tsconfig.hooks.json` compiles with `"module": "commonjs"` and the repo's `package.json` is `"type": "commonjs"`, so authoring the library as ESM or reaching for `import.meta.url` would break the fallback silently.

On the typecheck-coverage argument the plan leans on: it is confirmed, but only for `index.ts`. `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`, so the library is in the program solely because the facade imports it. `repo-paths/scripts/verify-fixtures.ts` is imported by nothing in that program and would therefore ship with **zero** typecheck coverage — the guard itself unguarded. The cheap fix that matches host precedent is appending it to the hardcoded file list in `skills:typecheck`, which already works exactly that way for two `admin-pre-update-check` files (`package.json` — `skills:typecheck`). Widening `tsconfig.hooks.json`'s `include` to reach into `.claude/skills/` would be a larger and more surprising change.

# Recommended Direction

Execute in five landings, each independently verifiable, with the extraction proven before any consumer is touched.

**Landing 1 — extraction and facade, one commit.** Create `.claude/skills/_shared/libraries/repo-paths/index.ts` carrying the closure above plus one pure seam. Rewrite the two hook-side `specBaseDir()` callers to `rootSpecDir()`. Rewire `.claude/hooks/infrastructure/paths.ts` to import and re-export the moved names so its public surface is byte-identical from every caller's perspective. Gate: `bun run hooks:typecheck` and `bun run hooks:verify` pass with zero test-expectation edits.

The seam should be one function, not an object: it takes a path-operations record, the two roots as already-normalized strings, and the input, and returns the resolved value. The production `resolveRepoPathField` becomes a thin wrapper supplying host `node:path`, `repoRoot()`, and `specBaseDir()`. The seam needs only `resolve` and `join` — nothing wider — which keeps it a test seam in the spirit of the module's existing `setTestSpecRoot`/`resetTestSpecRoot` rather than a second public resolution API.

**Landing 2 — the guard.** Add `repo-paths/scripts/verify-fixtures.ts` as a table-driven runner over `path.posix` and `path.win32`, register `validators:verify-repo-paths-fixtures`, chain it into `framework:verify:core`, and add it to `skills:typecheck`. One operational detail decides whether the fixture is honest: the drive/UNC and unknown-marker branches both end in `path.resolve(inputPath)`, which under an injected implementation becomes `impl.resolve(inputPath)`. `path.win32.resolve('/x')` executed on a POSIX host prefixes the host cwd's drive-less root, so the expected value must be computed as `impl.resolve(input)` inside the fixture, never written as a literal. That is what fork 6's "behavior, not string identity" rule means in code.

**Landing 3 — image-slot coverage.** Migrate the nine handoff fields in `readCoverageContext` and every candidate probe (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`).

**Landing 4 — mockup paragraph coverage.** Resolve at the call sites and reduce `readJson` to a plain read of an already-resolved path, so both libraries end up with the same shape (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` — `readJson`, `runCoverage`).

**Landing 5 — sweep record, documentation, checksums, reference index.**

Two concrete provenance calls that the sweep should not have to relitigate, both in `handoff.ts`: `join(projectPath, 'dist')` in `resolveDistPath` and `join(absolute, '_component-map.json')` in `componentMapCandidates` operate on values that are already canonically resolved by the time they run, so they stay native `join`. Only the string that *entered* from a handoff field goes through the resolver. `firstPresentPath` should also stop resolving twice — it currently calls `resolve` inside the `existsSync` predicate and again on the winner; after migration it should resolve once and return that value.

# Risks

1. **Split cache state.** The highest-probability defect in this issue. If `claudeDir` stays hook-side while `detectRepoRoot` moves, the two modules hold independent caches and diverge the moment `CLAUDE_PROJECT_DIR` differs from the walk-up result. Mitigation: move the whole cluster; assert after the rewire that `cachedRepoRoot` and `cachedClaudeDir` appear in exactly one file. (`.claude/hooks/infrastructure/paths.ts`)
2. **`specBaseDir` orphaned callers.** `businessDir` and `workspaceSpecDir` call it directly and stay hook-side; missing them yields a compile error at best and a re-declared duplicate helper at worst. Mitigation: rewire both to `rootSpecDir()` in the same commit. (`.claude/hooks/infrastructure/paths.ts`)
3. **Module-format regression.** Authoring the library as ESM breaks `__dirname` in `detectRepoRoot`, and the failure is silent until someone runs a script from outside the repo. Mitigation: CommonJS-compatible authoring, extensionless relative specifiers, no `import.meta`.
4. **An untypechecked guard.** The fixture script sits outside every configured lane. Mitigation: register it in `skills:typecheck`. (`package.json`)
5. **Fixture that cannot fail.** A matrix asserting hardcoded win32 strings will drift from `impl.resolve` semantics and either false-pass or false-fail on cwd shape. Mitigation: compute fallback expectations through the injected implementation; include a bare-`resolve` reference implementation and assert it fails the canonical marker cases.
6. **Half-migrated probes.** Fixing the nine assignments but not `resolveProjectPath`, `resolveDistPath`, `componentMapCandidates`, and `firstPresentPath` leaves the silent branch intact — a canonical candidate simply fails `existsSync` and the chain falls through with no error. (`.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`)
7. **Double resolution in the mockup migration.** `readJson` there resolves internally while its callers pass raw handoff values; if both the call site and `readJson` resolve, a canonical value is resolved twice. The second pass is idempotent for absolute results, but the pattern hides which boundary owns interpretation. Mitigation: resolve once, at the call site. (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` — `readJson`)
8. **Documentation surfaces the sweep would miss.** Two markdown files already encode the current arrangement: `.claude/skills/test-content-quality/SKILL.md` carries a skill-local prohibition on importing hook path helpers other than `resolveRepoPathField`, and `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md` documents `businessDir()` as living in the hook module. The second stays true because `businessDir` is not in the move set; the first becomes a narrower duplicate of the new universal rule and should be reconciled rather than left to contradict it.
9. **Checksum residue.** Editing the registered hook file invalidates its registry row. Mitigation: regenerate and diff. (`.claude/hooks/checksums.json` — `infrastructure/paths.ts`)

# Simpler Alternative

Move only `resolveRepoPathField` and its immediate string helpers into the library, and have the library receive the repo root through an injected getter that the hook module sets at load. This looks smaller and avoids touching `detectRepoRoot`.

Reject it. Scripts never load the hook module — that is the entire point of the extraction — so under script entry the getter would be unset and the library would have no root at all, or would need a fallback path, which the issue's constraints forbid. It also reintroduces exactly the two-owner cache that risk 1 exists to prevent. The genuinely smaller change is the fuller move set with a single owner, not a partial move with an initialization contract bolted on.

# Checklist

**Extraction**

- [ ] Enumerate the live export surface of `.claude/hooks/infrastructure/paths.ts` before editing; the post-rewire surface must match it name for name.
- [ ] Create `.claude/skills/_shared/libraries/repo-paths/index.ts` with the closure: `CLAUDE_REL`, `TEST_SPEC_ROOT_ENV`, `walkUpFind`, `detectRepoRoot`, `claudeDir`, `repoRoot`, `resolveInClaude`, `resolveInRepo`, `normalizePath`, `specBaseDir`, `rootSpecDir`, `resolveSpecRelative`, `REPO_ROOT_MARKERS`, `repoRelativePath`, `resolveRepoPathField`, `cachedRepoRoot`, `cachedClaudeDir`.
- [ ] Keep `specBaseDir`, `resolveSpecRelative`, `walkUpFind`, `CLAUDE_REL`, and both caches unexported; export only the previously public names plus the seam.
- [ ] Rewrite `businessDir()` and `workspaceSpecDir()` to call `rootSpecDir()` instead of `specBaseDir()`.
- [ ] Leave `activeWorkspace`, `resolveInWorkspace`, `resolveInWorkspacePackage`, `workspaceSpecDir`, `workspaceSpecRelative`, `workspaceAwareSpecDirs`, `isWorkspaceScoped`, `resetWorkspaceCache`, `setTestSpecRoot`, `resetTestSpecRoot`, `businessDir`, `businessPath`, `specPath`, `rootSpecPath`, `sharedDeliverablePath`, `resolveDeliverable`, `readPromotedTarget`, `ensureDirExists`, `strictRepoRelativePath`, `matchesContentPath`, and `CONTENT_PATHS` in the hook module.
- [ ] Add the pure seam: one function taking `{ resolve, join }`, a normalized repo root, a normalized `.spec` root, and the input path.
- [ ] Author to the `tsconfig.hooks.json` floor: ES2020, CommonJS-compatible, `strict`-clean, extensionless relative specifiers, no import of anything under `.claude/hooks/`.
- [ ] Rewire the hook module to `import` and re-export the moved names from `../../skills/_shared/libraries/repo-paths`; confirm no resolver body remains duplicated.
- [ ] Grep the repo for `cachedRepoRoot` and `cachedClaudeDir` and confirm each appears in exactly one file.
- [ ] Run `bun run hooks:typecheck`, then `bun run hooks:verify`, before touching any consumer.

**Guard**

- [ ] Add `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts`, table-driven over `path.posix` and `path.win32`, with no host-platform branching.
- [ ] Cases: `/.spec/...` under the repo root; `/.spec/...` under a `TAMDOMA_TEST_SPEC_ROOT` override; `/.claude/...`; `/.temp/...`; a leading-slash non-marker first segment; a bare relative field resolving repo-root-relative rather than cwd-relative; a drive-form input; a UNC-form input.
- [ ] Compute every fallback-branch expectation as `impl.resolve(input)`, never as a literal string.
- [ ] Add a bare-`resolve` reference implementation and assert it fails the canonical marker cases.
- [ ] Register `validators:verify-repo-paths-fixtures` in `package.json` and chain it into `framework:verify:core` beside the other `validators:*` entries.
- [ ] Append the fixture script to the hardcoded `skills:typecheck` file list so the guard is itself typechecked.

**Consumers**

- [ ] Migrate the nine handoff fields in `readCoverageContext` to `resolveRepoPathField`.
- [ ] Migrate `resolveProjectPath`, `resolveDistPath`'s explicit-candidate loop, `componentMapCandidates`, and `firstPresentPath` so `existsSync` probes canonically resolved candidates.
- [ ] Collapse `firstPresentPath`'s double resolution to a single resolve.
- [ ] Leave `join(projectPath, 'dist')` and `join(absolute, '_component-map.json')` native; record both as internal-provenance in the sweep.
- [ ] In `coverage-core.ts`, resolve at the call sites of `readTestVerifyHandoff` and `readDesignMockupHandoff` and reduce `readJson` to a read of an already-resolved path.
- [ ] Resolve `testVerifyHandoff.outputs.log_path` before passing it to `writeCoverageReport`.
- [ ] Enumerate each migrated bare-relative call site and record that repo-root-relative resolution matches the caller's expectation (locked fork 3).

**Sweep, inventory, documentation**

- [ ] Sweep every `.ts` under `.claude/skills/_shared/libraries/` importing `node:path` for resolution; classify each hit by data provenance and record the classification.
- [ ] Re-derive the skill-local hook-path importer inventory at implementation time; do not carry planning's count forward as fact. Flag `admin-satellite-resume/scripts/force-reset.ts` (`rootSpecDir`) and `admin-apply-framework-update/test/run-fixtures.ts` (`resolveInRepo`) as out-of-move-set importers for the follow-up issue.
- [ ] Confirm every legacy importer still compiles against the facade re-export.
- [ ] State the path-value convention in `.claude/workflow/orchestrator/handoff-schema.md`: leading slash means repo-relative, marker-gated to `.spec`/`.claude`/`.temp`, `.spec` subject to the sandbox redirect, unknown roots falling back to native resolution.
- [ ] State the consumer obligation in `.claude/workflow/skill-shape-contract.md`, written prospectively with the bounded legacy-import exemption named.
- [ ] Reconcile `.claude/skills/test-content-quality/SKILL.md`'s existing narrower prohibition against the new universal rule so the two do not contradict.
- [ ] Confirm `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`'s `businessDir()` reference remains accurate after the move.
- [ ] Add `.claude/docs/reference-index.md` rows for the library and its fixture lane.
- [ ] Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` and diff.

**Verification**

- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass with zero edits to any hook test's expectations.
- [ ] Introduce a deliberate type error in `repo-paths/index.ts` and confirm `hooks:typecheck` fails; revert.
- [ ] Repeat that check for the fixture script against `skills:typecheck`.
- [ ] `validators:verify-image-slot-coverage-fixtures` and `validators:verify-mockup-coverage-fixtures` stay green.
- [ ] `bun run framework:verify` passes end to end.
- [ ] The image-slot coverage runner completes against a canonical-form handoff under win32 semantics.

## Rebuttal Addendum

Codex's independent position and mine converge on the shape of the work — extract, facade, gate on `hooks:typecheck`, then migrate consumers — and on nearly every risk. I have four substantive objections, all of them gaps rather than wrong turns, plus one correction to a claim Codex makes about the seam's testability.

**1. "Inventory the closure before moving" is not a substitute for naming it.** Codex's checklist opens with `Inventory the current exports and dependency closure of .claude/hooks/infrastructure/paths.ts before moving code`, and its risk 2 correctly names duplicated mutable state as a hazard. But an instruction to discover the closure at execution time leaves the highest-probability defect in this issue to be caught by whoever runs the step. The closure is knowable now and should be written into the execution brief: `claudeDir()` reads `cachedClaudeDir`, which only `detectRepoRoot()` writes, so the two cannot be separated (`.claude/hooks/infrastructure/paths.ts` — `detectRepoRoot`, `claudeDir`). An implementation plan whose defense against a named risk is "inventory carefully" has not actually mitigated it. Name the move set; then the inventory step becomes verification rather than discovery.

**2. The facade cannot re-export what stays private, and Codex's two rules collide there.** Codex's checklist says `Keep specBaseDir, environment reads, and caches private` and, separately, `Re-export moved public symbols through .claude/hooks/infrastructure/paths.ts; leave hook-only workspace and logging code there`. Both are right in isolation. Together they strand `businessDir()` and `workspaceSpecDir()`, which stay hook-side and call `specBaseDir()` directly (`.claude/hooks/infrastructure/paths.ts` — `businessDir`, `workspaceSpecDir`). There is no re-export path to a symbol the library deliberately does not export. The resolution has to be chosen in the brief, not improvised: move the already-public `rootSpecDir()` — literally `return specBaseDir();` — and rewire both hook-side callers through it. Any other resolution either exports `specBaseDir` (violating fork 5), invents a second public name for the same value, or duplicates the helper and its `TAMDOMA_TEST_SPEC_ROOT` read on both sides of the boundary.

**3. `ES2020-compatible types` names the wrong constraint.** Codex's checklist authors the library `with strict ES2020-compatible types and no hook imports`. Target level is not what bites here. `detectRepoRoot`'s third strategy reads `__dirname`, so the binding constraint is the *module format*, not the language level (`.claude/hooks/infrastructure/paths.ts` — `detectRepoRoot`). `tsconfig.hooks.json` compiles `"module": "commonjs"`, and the repo's `package.json` is `"type": "commonjs"`. A file that satisfies "ES2020-compatible types" while reaching for `import.meta.url` would pass review and break the walk-up fallback silently. The brief should state the CommonJS floor explicitly.

**4. Codex's own typecheck argument does not reach its own guard.** Codex opens by contrasting the two lanes — `hooks:typecheck` covers hook and workflow TypeScript, `skills:typecheck` covers only two `admin-pre-update-check` files — and uses that contrast to justify the extract-facade-first ordering. The observation is exactly right and I confirmed both halves (`tsconfig.hooks.json` — `include`; `package.json` — `skills:typecheck`). But it terminates one step early. The facade import pulls `repo-paths/index.ts` into the hook program; nothing pulls `repo-paths/scripts/verify-fixtures.ts` into any program. Codex's checklist registers `validators:verify-repo-paths-fixtures` and chains it into `framework:verify:core` — runtime coverage — while the guard itself ships untypechecked. Appending the fixture entrypoint to the hardcoded `skills:typecheck` file list is the host-shaped fix.

That fix carries a consequence worth writing down, because it is not free: `skills:typecheck` runs `--target ES2022 --module ESNext --moduleResolution bundler --types bun` (`package.json` — `skills:typecheck`). Adding the fixture transitively pulls `index.ts` into an ESNext/bundler program *as well as* the CommonJS hook program, so the extracted module must typecheck clean under both configurations. That is an argument for the CommonJS floor in objection 3, not against the registration — but the implementation should expect it rather than discover it.

**5. One correction on the seam.** Codex writes that the injected seam `makes the win32 behavior testable on any host without exporting specBaseDir, cache state, or a general resolver object.` The injection is necessary but not sufficient. Two of the resolver's branches — drive/UNC and the unknown-leading-root fallback — terminate in `path.resolve(inputPath)`, which under injection becomes `impl.resolve(inputPath)` (`.claude/hooks/infrastructure/paths.ts` — `resolveRepoPathField`). `path.win32.resolve` executed on a POSIX host prefixes the host cwd, so a fixture that asserts literal win32 strings for those branches will fail for reasons unrelated to the defect, and the likely repair is to weaken the assertion. Codex's risk 6 gets the *contract* right — behavior, not lexical identity — but its checklist line for drive and UNC cases does not say how the expectation is computed. It must be computed as `impl.resolve(input)` inside the fixture.

**What I accept without reservation.** Codex's ordering discipline is better stated than mine: proving the import direction with `hooks:typecheck` immediately after extraction, before any consumer changes, is the right gate and I would adopt its wording. Its insistence that the shared module not absorb all of `paths.ts` is correct and better justified than I made it — the hook file genuinely imports `frontmatter-utils` and `hook-logger`, so pulling the whole module into shared script code would invert the dependency boundary this issue exists to establish (`.claude/hooks/infrastructure/paths.ts` — import block). Its rejection of the direct-hook-import alternative reaches the same verdict as mine by a stronger route. Its risk 3 (provenance classification) and risk 5 (fixtures that branch on host platform or use OS-absolute temp paths cannot reproduce the defect) are both correct, and its mockup-consumer reading — that `readJson(resolve(path))` plus the unresolved `outputs.log_path` write splits interpretation across two boundaries — matches mine precisely.

**Net.** The two positions are compatible. Codex's is the better-sequenced brief; mine carries the specific inventory Codex's sequencing needs to execute safely. Synthesis should take Codex's ordering and slice structure, my named closure and `rootSpecDir` resolution, the CommonJS constraint stated as a module-format floor, the `skills:typecheck` registration with its dual-configuration consequence, and the `impl.resolve` fixture rule.

## Addendum Log

- 2026-07-24: Scaffold created at issue import.
- 2026-07-24: Claude's independent implementation position written from the approved planning synthesis and the live resolver, consumer, tsconfig, and package-script surfaces.
- 2026-07-24: Added Claude implementation rebuttal round 1 against Codex's independent position; raised the unnamed move closure, the private-`specBaseDir` re-export collision, the module-format constraint, the untypechecked guard and its dual-configuration consequence, and the `impl.resolve` fixture rule.
</content>
</invoke>
