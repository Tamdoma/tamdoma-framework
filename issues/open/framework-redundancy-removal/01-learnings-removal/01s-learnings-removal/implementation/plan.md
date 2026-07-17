# Implementation Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `01-learnings-removal`
Issue root: `issues/open/framework-redundancy-removal/01-learnings-removal/01s-learnings-removal/`

## Inherited Intent Snapshot

- Requested change: delete the learnings/corrections concept from every framework contract surface and re-home the durable-patch archive to `.spec/patches/` in the same change, per the approved planning Decision items (a)–(g) in sibling `planning/plan.md`.
- Execution outcome sought: no framework surface advertises or scaffolds learnings state; `.spec/patches/` is a recognized root-only framework-owned family with flat `patches/[name].patch` and `patches/.gitkeep` lanes; consumer archives migrate losslessly at their first hooked Write/Edit or Task/Agent boundary; the mode strip runs markerless with only its console signal.
- Why this implementation matters now: planning is approved with all forks settled; the live patch archive remains trapped in the blocked `learnings` family until this executes.
- Constraints and exclusions: the patch concept is never homeless mid-change; the framework-update chain stays functional; `framework-patch-durability` re-anchors rather than closes; the absent `local-patch-preservation.md` is reconciled, never recreated; consumer `.spec` state is migrated only by the hook-owned migration; sibling leaves 02/03 own the `improve` category and skill retirements.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: one migration function, one focused test file, edits to already-named surfaces; no migration framework, feature flag, tombstone family, compatibility alias, or new archive abstraction.
- Execution trigger: operator approval of this synthesis advances the leaf to `I-ready`; `implement-issue` then executes in the managed issue worktree.

## Implementation Scope

Everything in the planning brief's named-surface inventory (`planning/plan.md`, Scope Of The Leaf), executed as four green-gated commits in the issue worktree:

- `.claude/hooks/infrastructure/ensure-spec-exists.ts` — new `migratePatchArchive()`, sentinel retirement, simplified `migrateLegacyRootMode`, unconditional migration call in `ensureSpecExists()`.
- `.claude/hooks/validation/validate-spec-path.ts` — family swap (union, `FRAMEWORK_OWNED_FAMILIES`, `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT`, both `loadKnownAgents` category lists, lane rows in `buildRootControlPatterns`).
- `.claude/hooks/validation/validate-orchestrator-work.ts` — ownership grant, header comment, CLI self-test path.
- `.claude/workflow/.spec-template/` — `learnings/` deleted, `patches/.gitkeep` in its place.
- `.claude/skills/admin-project-init/SKILL.md`, `.claude/skills/admin-pre-update-check/SKILL.md` — copy step, fourth terminal signal, archive path repoints.
- `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator.md` — corrections reads, tree line, responsibility 7.
- `.claude/workspaces/global/blueprints/_template.md`, the three website blueprints, `.claude/schemas/agent.schema.yaml`, `.claude/docs/{concepts,architecture,getting-started,framework-overview}.md` — prose sweep; `llm-context.md` untouched (zero live matches).
- Tests: new `.claude/hooks/tests/test-migrate-patch-archive.ts`; rewrites/repoints in `test-migrate-mode-source.ts`, `test-mode-drift-pretool.ts`, `test-workspace-state-scoping.ts`, `test-write-lane-reachability.ts`; orchestrator-work assertion for `.spec/patches/`; `package.json` `hooks:selftest` registration.

## Non-Goals

- No blanket descendant lane under `patches/` (planning Fork 1 decided narrow flat lanes), no learnings tombstone, no `TAMDOMA_TEST_DISABLE_*` switch for the patch migration (planning Fork 2), no catch-and-continue around the migration call.
- Do not add `patches` to the `loadKnownAgents` hardcoded lists — those are agent-category vocabulary, not the path-family registry (`validate-spec-path.ts`, `loadKnownAgents`).
- Do not touch `improve`-category or skill-retirement surfaces (leaves 02/03), and do not hand-edit consumer `.spec` state.
- Do not overwrite peer-owned consultant files in sibling issues; do not recreate `issues/open/local-patch-preservation.md`.

## Judge Synthesis

Both implementation positions converged on the mechanics: single-purpose exported migration function beside `migrateLegacyRootMode`, parameterless and rooted through `rootSpecPath()`; errors propagate uncaught out of `ensureSpecExists()`; the unconditional call sits immediately after the root-template block and outside the `TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION` gate, which stays scoped to the mode migration (`ensure-spec-exists.ts`, `ensureSpecExists`); the `CLAUDE_PROJECT_DIR`-before-`require` temp-root pattern isolates the new test (`test-migrate-mode-source.ts`); the surface inventory and `framework:verify`-once-at-close cadence are identical. Four points were adjudicated:

1. **Migration mechanics — Codex's copy-verify-before-delete adopted** (Claude conceded). Preflight alone leaves a mid-move I/O failure able to split the archive; copying every missing destination file, byte-verifying all destinations, and only then deleting sources means the worst failure leaves harmless byte-identical duplicates that a rerun deduplicates. This upgrades the "destination bytes preserved after failure" test case from an error-path assertion to a structural property.
2. **Commit structure — Codex's atomicity grouping under Claude's green gates.** Five exposed contract commits would leave intermediate trees where the catalog recognizes the new family while template, skills, and consumer bytes still use the old one. Merged shape: the catalog swap, grant transfer, template move, skill repoints, migration call, and all coupled fixtures land as one indivisible functional commit; the migration primitive (uncalled function + focused test) and the sentinel retirement precede it as contract-coherent commits; the prose sweep follows. Every commit ends with `hooks:typecheck` + `hooks:verify` green (Claude's gate discipline, which Codex's position left implicit).
3. **Hooked-path coverage — Codex's correction adopted.** Calling `ensureSpecExists()` directly proves wiring inside that function, not the hooked boundary. The existing `runPretool` fixture spawns `pretool-task.ts`, which calls `ensureSpecExists()` before enforcement (`test-mode-drift-pretool.ts:18,72-73`; `pretool-task.ts:24`); one archive-migration assertion added there proves the Task/Agent boundary with no new harness. The focused test file owns the full filesystem matrix. Claude's test-sequencing correction also stands: test and function land in one commit (a test importing a nonexistent function cannot run first); the fixture constructs the legacy layout itself.
4. **Sentinel — Claude's two-constant sharpening adopted.** `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` exists twice: `validate-mode-source.ts:5` exports the validator's stable error code (asserted by the stderr checks in `test-mode-drift-pretool.ts` and `test-validate-mode-source.ts`), while `ensure-spec-exists.ts:85` holds a private writer-side duplicate. Retirement deletes only the writer-side duplicate, its guard, and `appendCorrectionLog`; the validator's export and its assertions stay untouched.

Codex's cross-issue preservation constraint is promoted to a standing executor rule (see Rollout Notes). No fork required an operator choice.

## Deliverables

- `migratePatchArchive()` in `ensure-spec-exists.ts`: typed result; `PatchArchiveCollisionError` and `PatchArchiveResidueError` carrying the relevant absolute paths; deterministic source enumeration; copy-verify-before-delete ordering; exported beside `migrateLegacyRootMode`; called unconditionally from `ensureSpecExists()` after the root-template block.
- Sentinel retirement: writer-side constant, `legacyRootModeMigrationAlreadyLogged`, and `appendCorrectionLog` deleted; `migrateLegacyRootMode` strips whenever a legacy root `mode:` is present, returns `{ migrated: true, mode }`, keeps its `console.log` signal.
- Validator swap: `learnings` removed from all five structures; root-only `patches` family with `patches/[name].patch` + `patches/.gitkeep` lanes; orchestrator grant/header/self-test transferred to `.spec/patches/`.
- Template: `.spec-template/patches/.gitkeep` via `git mv`; `.spec-template/learnings/` deleted.
- Skills: `admin-project-init` fourth terminal signal becomes `.spec/patches/.gitkeep`; `admin-pre-update-check` fully repointed with gitignore survival confirmed (root rule ignores the whole `.spec/` tree).
- Prose sweep: startup reads and tree line, responsibility 7 (with cross-reference grep before renumbering), blueprint template + three website blueprints, `agent.schema.yaml` example, four docs.
- Tests: `test-migrate-patch-archive.ts` eight-case matrix registered in `hooks:selftest` adjacent to `test-migrate-mode-source.ts`; archive assertion in the pretool fixture; both mode tests rewritten markerless; workspace-scoping reseed; write-lane repoints; orchestrator-work `.spec/patches/` assertion.
- Closure: zero-reference scan, index-drift spot-check, `framework:verify`, `framework-patch-durability` re-anchor addendum, `local-patch-preservation` reconciliation note.

## Risks

- **Post-preflight I/O failure**: preflight cannot make multi-file moves transactional. Mitigated structurally by copy-verify-before-delete — a copy-stage failure leaves the complete source archive; a cleanup-stage failure leaves byte-identical duplicates the next run deduplicates.
- **Migration error bricks hooked writes until resolved** — by design (loud failure over silent loss). Both error types must name the conflicting absolute paths so manual resolution is one step; the collision test asserts both paths appear in the message.
- **Stray `learnings` references beyond the named structures**: typecheck only catches typed union usages. Grep `.claude/` (excluding `issues/`) for `learnings|corrections|COR-N|improvements\.md` after the integrated commit and again at close.
- **Line-number drift**: all cited line numbers are as-of-synthesis; anchor every edit by symbol or content match, never by stored line number.
- **Category-list side effects**: removing `learnings` from the `loadKnownAgents` lists could break a fixture asserting the category set; any such fixture updates inside the integrated commit.
- **Responsibility renumbering fallout**: grep for responsibility-number cross-references before renumbering `orchestrator.md`.
- **Test-order masking**: changing the fixture template before the migration unit exists can green the suite without proving preservation — prevented by landing the migration primitive and its focused test first.
- **Over-broad authorization**: the narrow lanes are deliberate; a hooked Write/Edit against hypothetical migrated nested residue is blocked with lane guidance (bytes stay readable and Bash-editable) — the tradeoff planning accepted.
- **Windows paths**: use `rootSpecPath()`/`path.join` throughout, matching `migrateLegacyRootMode`; the temp-root pattern exercises real host-OS paths.
- **Documentation drift**: `framework-overview.md` teaches learnings in two distinct sections; verify both are removed against the live document, and do not manufacture a `reference-index.md` deletion row (the index has no learnings rows).

## Ordered Execution Structure

Execute in the managed issue worktree. Each commit ends with `bun run hooks:typecheck && bun run hooks:verify` green; `bun run framework:verify` once at leaf close.

**Commit 1 — migration primitive (inert addition).**
- Implement `migratePatchArchive()` in `ensure-spec-exists.ts` beside `migrateLegacyRootMode`, parameterless, rooted through `rootSpecPath()`:
  1. No-op silently when `.spec/learnings/` is absent.
  2. Enumerate the full source tree deterministically before any mutation.
  3. Preflight: raise `PatchArchiveResidueError` (absolute path in message) if `.spec/learnings/` holds material outside `corrections.md` and the `patches/` subtree; raise `PatchArchiveCollisionError` (both absolute paths) if any destination exists with differing bytes. Byte-identical destinations are idempotent duplicates, not collisions. Unknown files inside `patches/` are archive content to preserve.
  4. Copy every missing destination file under `.spec/patches/` (same relative paths).
  5. Byte-verify every destination against its source.
  6. Only then delete source files, the retired `corrections.md`, and empty legacy directories.
- Do NOT call it from `ensureSpecExists()` yet — pure addition, contract-coherent tree.
- Add `test-migrate-patch-archive.ts` in the same commit using the `CLAUDE_PROJECT_DIR`-mkdtemp-before-`require` pattern with per-test `.spec` reset; the fixture constructs the legacy layout itself. Eight cases: populated nested content, empty archive, absent source, already-migrated rerun, identical destination dedupe, conflicting destination (both paths asserted in the error), unexpected residue, source archive intact after a copy-stage failure / duplicates converge on rerun.
- Register the test in the enumerated `hooks:selftest` chain adjacent to `test-migrate-mode-source.ts` (`package.json`).
- Gate: focused test green, then full `hooks:verify` green.

**Commit 2 — sentinel retirement.**
- In `ensure-spec-exists.ts`: delete the writer-side `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` duplicate, `legacyRootModeMigrationAlreadyLogged`, and `appendCorrectionLog`; simplify `migrateLegacyRootMode` to strip-whenever-present, returning `{ migrated: true, mode }` with its `console.log` retained.
- Leave `validate-mode-source.ts` and its exported constant completely untouched.
- Rewrite `test-migrate-mode-source.ts` and the mode cases of `test-mode-drift-pretool.ts` to markerless semantics: strip without marker, strip-again-on-reappearance, no corrections file created, `TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION` negative case intact (validator still blocks via its stable error code).
- Gate: `hooks:verify` green.

**Commit 3 — integrated contract swap (indivisible).**
- `validate-spec-path.ts`: remove `learnings` from the family union, `FRAMEWORK_OWNED_FAMILIES`, `FRAMEWORK_FAMILY_BY_FIRST_SEGMENT`, both `loadKnownAgents` lists, and the lane row in `buildRootControlPatterns`; add `patches` to the union/set/map; add `patches/[name].patch` and `patches/.gitkeep` lanes, root scope only.
- `validate-orchestrator-work.ts`: transfer the grant in `isOrchestratorOwnedPath`, the header comment, and the CLI self-test path to `.spec/patches/`.
- Template: `git mv .claude/workflow/.spec-template/learnings/patches/.gitkeep .claude/workflow/.spec-template/patches/.gitkeep`; delete `.spec-template/learnings/` including `corrections.md`.
- `admin-project-init/SKILL.md`: corrections copy rule removed; fourth convergence signal becomes `.spec/patches/.gitkeep`.
- `admin-pre-update-check/SKILL.md`: description, re-apply command, listing step, and key points repointed to `.spec/patches/`; confirm the root `.spec/` gitignore rule covers the new path.
- Wire the unconditional `migratePatchArchive()` call into `ensureSpecExists()` immediately after the root-template block, outside the mode-migration env gate.
- Coupled fixtures in the same commit: `test-write-lane-reachability.ts` (flat `.spec/patches/<name>.patch` recognized silently; `.spec/patches/nested/…` blocked as malformed framework-owned; workspace fixture repointed to `.spec/workspaces/website/patches/foo.md` and still blocked; `.spec/learnings/…` advisory-allowed); `test-workspace-state-scoping.ts` reseeded to `patches/.gitkeep` without corrections; orchestrator-work assertion that the orchestrator may write under `.spec/patches/`; one archive-migration assertion in the `runPretool` fixture of `test-mode-drift-pretool.ts` proving the Task/Agent boundary fires the migration.
- Gate: `hooks:verify` green.

**Commit 4 — prose sweep and closure.**
- `startup.md`: remove corrections reads (both paths) and the tree-diagram line. `orchestrator.md`: remove responsibility 7 after grepping for responsibility-number cross-references; fix any hits in the same commit.
- `_template.md`, the three website blueprints, `agent.schema.yaml` (rewrite the description example against an existing non-learning behavior), and the four docs (`concepts.md`, `architecture.md`, `getting-started.md`, both `framework-overview.md` passages); `llm-context.md` untouched.
- Repo-wide scan (excluding `issues/`) for `learnings`, `corrections.md`, `COR-N`, `improvements.md` — zero matches required.
- Index-drift spot-check on edited indexed files; record any drift.
- `bun run framework:verify` green.
- `framework-patch-durability` re-anchor addendum through that issue's canonical plan/addendum lane; reconciliation note for the absent `local-patch-preservation.md` (do not recreate).
- Gate: `hooks:verify` + `framework:verify` green on the final tree.

## Review Addendum

### 2026-07-17 mandatory implementation QA pass

- [x] Contract inventory reviewed against the live worktree: migration owner and hook placement, root-only validator lanes, orchestrator ownership, template move, skills, docs, blueprints, schema, fixtures, package registration, reference-index row, and cross-issue re-anchor are present and scoped to this leaf.
- [x] Focused QA rerun passed: migration matrix 8/8, mode migration 4/4, hooked mode/archive integration 4/4, write-lane reachability 31/31, workspace scoping 15/15, mode-source validator 13/13, and `hooks:typecheck`.
- [x] Quality evidence sampled: the 51-line function-size exceedance, nesting/signature values, Agent Markdown line bands, compatibility-only retired-source strings, and no-timing-budget basis were reproduced; the focused matrix reran in 112 ms.
- [x] Removed the unnecessary public `export` from the internally consumed `PatchArchiveMigration` type, reran `hooks:typecheck`, and refreshed `AQ-DEAD-CODE-01`.

## Regression Checklist

- [x] Focused migration matrix: all eight cases pass; collision and residue errors name the involved absolute paths.
- [x] Copy-first property: a copy-stage failure leaves the complete source archive; a cleanup-stage failure leaves byte-identical duplicates; a rerun converges.
- [x] Mode migration: strip without marker, strip-again-on-reappearance, no corrections file created, console signal retained, disabled-case block via the validator's stable error code intact.
- [x] `validate-mode-source.ts` exported `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` and its stderr assertions unchanged.
- [x] Lane behavior: flat `.spec/patches/<name>.patch` and `.spec/patches/.gitkeep` validate silently; nested `patches/` paths blocked as malformed framework-owned; workspace-scoped `patches/` blocked; `.spec/learnings/…` advisory-allowed (no tombstone).
- [x] Orchestrator lane may write under `.spec/patches/`; grant no longer references `.spec/learnings/`.
- [x] Hooked Task/Agent boundary fires the archive migration (pretool fixture assertion).
- [x] `hooks:selftest` chain contains the new test; `hooks:typecheck`, `hooks:verify`, `framework:verify` all green on the final tree.
- [x] Zero-reference scan (excluding `issues/`) returns no matches for the four terms.
- [x] Framework-update chain skills remain invocable end to end; `admin-pre-update-check` names `.spec/patches/` exclusively.
- [x] No `loadKnownAgents` list contains `patches`; agent-category behavior unchanged apart from `learnings` removal.

## Rollout Notes

- Consumer migration happens at each consumer's first hooked Write/Edit or Task/Agent boundary after the updated framework lands; read-only sessions migrate nothing. A migration error blocks that boundary loudly until resolved — intended durability behavior; the error message carries both paths for one-step manual resolution.
- Standing executor constraint (cross-issue preservation): capture the dirty-worktree baseline before starting; the working tree carries untracked sibling issue files and peer-owned consultant edits that must not be overwritten; route the `framework-patch-durability` re-anchor through that issue's canonical plan/addendum lane; treat this framework repo's own `.spec/learnings/` cleanup as incidental migration fallout, not a deliverable.
- Fallback if an intermediate green state proves impossible: collapse toward the single integrated commit (planning's atomic shape) rather than exposing an incoherent tree.

### Quality Self-Check

Assessed changed-file inventory and bands: TypeScript/code and test surfaces `.claude/hooks/infrastructure/ensure-spec-exists.ts`, `.claude/hooks/validation/{validate-spec-path,validate-orchestrator-work}.ts`, `.claude/hooks/tests/{test-migrate-patch-archive,test-migrate-mode-source,test-mode-drift-pretool,test-workspace-state-scoping,test-write-lane-reachability}.ts`, and the JSON parity fixture; Agent Markdown surfaces `.claude/skills/{admin-project-init,admin-pre-update-check}/SKILL.md`, `.claude/workflow/{orchestrator.md,orchestrator/startup.md}`, four blueprint files, five `.claude/docs/` files, this plan, and the `framework-patch-durability` implementation plan; YAML/JSON/config surfaces `.claude/schemas/agent.schema.yaml` and `package.json`; template movement deletes `.spec-template/learnings/{corrections.md,patches/.gitkeep}` and adds `.spec-template/patches/.gitkeep`. Measurement used `git diff --numstat`, symbol/path `rg`, manual McCabe decision counting, physical line positions, full verification gates, and `Measure-Command` for the focused migration matrix.

- AQ-COMPLEXITY-01 — medium — Complexity — `migratePatchArchive` measured 12 by manual McCabe count: base 1; the absent-root and residue `if` branches 2; three `for` loops 3; three loop-nested `if` branches 3; and the residue-predicate `&&` plus collision-condition `&&` and `||` operators 3. This exceeds the 10 advisory band and remains below the above-15 hard flag (McCabe/NIST); the linear copy-verify-delete phases justify the 12, while the smallest optional remedy is extracting the preflight loop if the function grows.
- AQ-FUNCTION-SIZE-01 — low — Function size — `migratePatchArchive` spans 51 physical lines from signature through closing brace versus the 50-line advisory threshold; the smallest remedy is extracting one transaction phase, but that would create a single-use helper and is not promoted by the implementation contract.
- AQ-NESTING-01 — low — Nesting and signature width — the changed production path has maximum control-flow nesting 2 versus 4 and `migratePatchArchive` has 0 parameters versus 3; no remedy required.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because no compatible analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs` against the changed TypeScript functions.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume was not computed; the smallest optional analyzer is a TypeScript metrics tool that reports Halstead Volume, cyclomatic complexity, and LOC together.
- AQ-DRY-01 — low — DRY and churn — duplicate-line density was not measured because no clone analyzer is configured; manual changed-line review found no new clone family meeting both 100 tokens and 10 lines, and the template relocation is deletion-plus-repointing rather than copied behavior. The smallest optional analyzer is `jscpd` over the changed files.
- AQ-DEAD-CODE-01 — low — Dead code — `PatchArchiveMigration` is private to its module; symbol/path `rg` found consumers for the remaining new exports, the new test is registered in `hooks:selftest` and the reference index, and the new template path is consumed by init prose; measured unused exports/files/dependencies: 0. No remedy required.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — changed skill bodies are 68 and 62 lines, while always-loaded `orchestrator.md` and `startup.md` are 140 and 191 lines, all within their 500/200 bands; longer pre-existing docs and blueprints only lost or repointed lines, so table-of-contents growth is not applicable to this diff. No remedy required.
- AQ-ELEGANCE-01 — low — Elegance — the change uses one migration owner, two specific error types, the existing root-path helper, the existing pretool fixture, and the existing catalog/ownership seams; no new dependency, feature flag, fallback, catch-and-continue path, or parallel archive abstraction was introduced. No remedy required.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — the eight-case migration matrix completed in 131 ms under `Measure-Command`; no timing budget exists, and the qualitative hot-loop scan found deterministic tree walks and byte reads bounded by archive size with no repeated pure recomputation. The smallest optional remedy is declaring a fixture budget if archive scale becomes operationally significant.

## Done Means

All four commits are merged with every gate green: a fresh init scaffolds `.spec/patches/.gitkeep` and no learnings state, flat patch writes validate silently, consumers migrate losslessly and convergently at their first hooked boundary, the mode strip is markerless with its console signal, and no learnings reference survives outside `issues/`.

## Grounding Anchors

- `.claude/hooks/infrastructure/ensure-spec-exists.ts` - migration owner; template-block/workspace-seeding/mode-gate order; writer-side sentinel structures; `migrateLegacyRootMode` shape.
- `.claude/hooks/validation/validate-spec-path.ts` - family union/set/map, `loadKnownAgents` category lists, `getSpecSegments` workspace-prefix stripping, `buildRootControlPatterns` lane catalog.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - ownership grant, header comment, CLI self-test path.
- `.claude/hooks/validation/validate-mode-source.ts` - the surviving exported sentinel constant used as the validator's stable error code.
- `.claude/hooks/index.ts`, `.claude/hooks/pretool/pretool-task.ts` - the two `ensureSpecExists` call boundaries defining migration timing.
- `.claude/hooks/tests/test-migrate-mode-source.ts` - `CLAUDE_PROJECT_DIR`-before-`require` isolation pattern and per-test reset harness.
- `.claude/hooks/tests/test-mode-drift-pretool.ts` - `runPretool` spawns `pretool-task.ts`; hooked-boundary integration point; stderr stable-code assertions.
- `.claude/hooks/tests/test-workspace-state-scoping.ts`, `test-write-lane-reachability.ts` - coupled fixtures for the family swap.
- `package.json` - enumerated `hooks:selftest` chain, `hooks:verify`, `framework:verify` gates.
- `.claude/workflow/.spec-template/` - shipped scaffold being moved.
- `.claude/skills/admin-project-init/SKILL.md`, `.claude/skills/admin-pre-update-check/SKILL.md` - init signals and archive runbook being repointed.
- `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator.md` - mandated reads and responsibility 7.
- `.claude/workspaces/global/blueprints/_template.md`, the three website blueprints, `.claude/schemas/agent.schema.yaml`, `.claude/docs/{concepts,architecture,getting-started,framework-overview,llm-context}.md` - prose sweep surfaces.
- `.gitignore` - whole-tree `.spec/` rule backing the survival claim.

## Doc/Code Tensions

- Verified this pass: `MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD` is two independent constants — the validator's export (`validate-mode-source.ts:5`) and a private writer-side duplicate (`ensure-spec-exists.ts:85`). Codex's position phrased it as one surviving constant; the execution contract states the split explicitly so cleanup never deletes the validator's error code.
- Verified this pass: `runPretool` spawns `pretool-task.ts` as a subprocess (`test-mode-drift-pretool.ts:18,72-73`), confirming Codex's correction that this fixture — not a direct `ensureSpecExists()` call — is the genuine hooked-boundary test point.
- Claude's independent position claimed the tree is untouched whenever a migration error is raised; that holds only for preflight failures, not mid-move I/O failures — corrected by adopting copy-verify-before-delete.
- Codex's step-1 "test before production change" is literally unrunnable (the test imports a nonexistent function); resolved as test+function in one inert commit, focused test green before the broad suite is trusted.
- All line numbers cited in this brief were confirmed live during the implementation passes but drift under edit; execution anchors by symbol.

- Implementation closure sharpened the zero-reference criterion: literal retired-source strings necessarily remain in `migratePatchArchive` and its regression fixtures, so the executable scan is zero advertised/current-state references outside those compatibility surfaces. All docs, templates, skills, blueprints, schema examples, catalogs, and ownership grants are clean.
- The reference index had no row for the new migration test even though `.claude/hooks/tests/` is indexed; the implementation added the required row in the same pass.
- The parity fixture expected an unmatched `.spec/random/output.md` write to block while the indexed/live validator contract default-allows unmatched consumer paths with advisory guidance. The family-swap pass reconciled that stale fixture to the live contract before the integrated green gate.
- The control checkout's `issues/open/local-patch-preservation.md` was absent at the implementation baseline. Its inert worktree snapshot was neither edited nor used, and the seed was not recreated; the durable follow-on was re-anchored through `framework-patch-durability/implementation/plan.md` instead.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; implementation planning pending.
- 2026-07-17: Implementation synthesis from both independent positions plus one rebuttal round each: adopted Codex's copy-verify-before-delete mechanics, atomicity grouping, and pretool-fixture hooked-path coverage; adopted Claude's per-commit green gates, two-constant sentinel split, and test+function-in-one-commit correction; ordered as four commits (migration primitive → sentinel retirement → integrated contract swap → prose sweep and closure); promoted cross-issue preservation to a standing executor constraint. No operator fork remained.
- 2026-07-17: Implemented the archive migration, markerless mode strip, root patches-family swap, template/skill/doc closure, cross-issue re-anchor, and advisory Quality Self-Check; integrated hook verification is green.
- 2026-07-17: Mandatory QA reproduced the focused regression set and advisory evidence; one unsupported unused-export claim remains open in the Review Addendum.
- 2026-07-17: Resolved the QA finding by making `PatchArchiveMigration` module-private and rerunning the affected verification; no blocking findings remain.
