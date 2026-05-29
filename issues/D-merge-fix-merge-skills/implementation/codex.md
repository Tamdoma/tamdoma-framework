# Position

Codex position: implement this as a script-first, fixture-backed merge hardening pass, then shrink the global skill prose around those scripts. The approved planning decision is execution-ready, but the implementation brief should make one ordering constraint stricter: the framework-native script and test surfaces must land before the four global `SKILL.md` edits, because `package.json` already wires `test-merge-docs-scripts.ts` and recipe coverage into `hooks:selftest`, `docs:check-merge-recipe-coverage`, and `framework:verify` (`.claude/docs/reference-index.md`; `.claude/docs/validation.md`).

The host-codebase fit is strong. The existing `.claude/workflow/scripts/*.ts` files expose pure exported functions plus thin CLI shells, and `test-merge-docs-scripts.ts` already imports those functions directly. The merged/pending residue classifier should follow that exact shape: exported decision core, exported report builder, CLI wrapper, and `--self-test`. This keeps canonical test data under `.claude/` rather than `issues/`, which matches the framework rule that verification fixtures must not source canonical data from mutable issue lifecycle state (`.claude/docs/framework-overview.md`).

The global skill edits should be mostly replacement, not accumulation. `merge-issue/SKILL.md` is the base local entrypoint, so the cleanup ordering invariant and conflict-class policy must be self-contained there; the Tamdoma overlay can delegate Tamdoma-only mechanics to `.claude/workflow/scripts/` after activation markers are present (`.claude/workflow/skill-shape-contract.md`). The current D5 reference to `merge-audit-remediation` should disappear rather than be patched with another external reference.

# Recommended Direction

1. Start with framework-native Workstream A.
   - Extend `audit-reference-index-drift.ts` by adding a worktree-name mode without disturbing `auditReferenceIndexDriftFromInputs`.
   - Add a small git helper layer in that file only if needed for `merge-base`, branch verification, and worktree path resolution.
   - Keep legacy positional `<base-ref> <head-ref> --repo <path>` behavior intact for current tests and self-test.

2. Add the residue classifier as a sibling workflow script.
   - Use a pure verdict function over explicit inputs: branch state, ancestor result, ahead count, deliverables-present state, worktree presence, and series-parent state.
   - Let the CLI gather git/fs facts at runtime from live `issues/**`, but keep tests synthetic and housed under `.claude/workflow/fixtures/tamdoma-merge-issue/`.
   - Emit stable JSON with `path`, `slug`, `verdict`, and `signals`; no text-only result for machine paths.

3. Update tests and fixtures before touching global skills.
   - Extend `test-merge-docs-scripts.ts` for audit worktree mode, classifier verdicts, and recipe-token behavior.
   - Extend `check-merge-recipe-coverage.ts` through named tokens in `KNOWN_COVERAGE`; only lift the `D1`-`D8` regex if implementation deliberately creates `D9+`.
   - Add transcript fixtures that describe NORMALIZE, classified conflict policy, deterministic finalize, residue sweep, and bounded `SERIES.md` reconcile.

4. Then rewrite the four global `SKILL.md` files in paired passes.
   - Base `merge-issue`: replace current workflow steps 1-6 with NORMALIZE, CLASSIFIED MERGE, FINALIZE, and SWEEP language that is shorter and self-contained.
   - Tamdoma overlay: replace the current free-form audit command with the new derived worktree invocation and add the Tamdoma shared-registry details.
   - Mirror `~/.claude` to `~/.codex`, verify exact hash equality for each pair, then compare line endings separately if needed.

5. Gate completion on both correctness and subtraction.
   - Run `bun run hooks:typecheck`, targeted script self-tests, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run docs:check-merge-recipe-coverage`, and `bun run hooks:verify`.
   - Measure all four `SKILL.md` byte lengths before and after; failure to shrink all four is an implementation failure, not a cleanup task.

# Risks

- **External skill edits are not protected by the repo merge.** The implementation must collect before/after hashes and byte counts for the four user-skill files, because those files live outside the version-controlled worktree.
- **The classifier can become too clever.** The safe version makes `unknown` cheap and explicit; it should not infer deliverable completion from path names alone. The framework validation model favors declared gates and deterministic verification over working-tree inference (`.claude/docs/validation.md`).
- **Recipe coverage can silently miss new behavior if tokens are only prose.** The implementation should prefer stable `KNOWN_COVERAGE` tokens for NORMALIZE/finalize/sweep rather than relying on incidental D-number prose.
- **Audit worktree mode can regress existing callers.** Keep the current base/head mode as a public compatibility path and test both modes.
- **Skill prose can grow while scripts improve.** The net-subtractive gate needs a measured byte-count assertion, because the failure mode here is layering a new routine on top of D1-D8 instead of replacing absorbed rules.

# Simpler Alternative

If implementation pressure forces a smaller first slice, do only Workstream A plus the minimum overlay command change: derived audit mode, classifier script, tests, reference-index row, and Tamdoma overlay invocation. That would reduce the highest data-loss risk first, but it would not satisfy the approved issue because D5 cleanup, base-skill conflict policy, residue sweep, and the four-file net-subtractive gate would remain incomplete.

# Checklist

- [ ] Record initial byte counts and SHA-256 hashes for all four global `SKILL.md` files.
- [ ] Update `audit-reference-index-drift.ts` with derived worktree-name mode while preserving the exported pure function and legacy CLI.
- [ ] Add the merged/pending classifier under `.claude/workflow/scripts/` with pure decision functions, CLI JSON output, and `--self-test`.
- [ ] Add `.claude/workflow/fixtures/tamdoma-merge-issue/` transcript coverage for NORMALIZE, classified merge, finalize cleanup, residue sweep, and series reconcile.
- [ ] Extend `check-merge-recipe-coverage.ts` with explicit recipe tokens for the new behaviors.
- [ ] Extend `.claude/hooks/tests/test-merge-docs-scripts.ts` for audit derived mode, classifier cases, and recipe token matching.
- [ ] Add or update `.claude/docs/reference-index.md` rows in the same edit as any new framework script or fixture contract.
- [ ] Rewrite base `merge-issue/SKILL.md` to inline cleanup ordering, ban `-X theirs`, encode the foreign-dirty stop rule, and remove the dangling D5 reference.
- [ ] Rewrite `tamdoma-merge-issue/SKILL.md` to call the new framework helpers only after activation and to handle `reference-index.md`/`SERIES.md` as shared registries.
- [ ] Mirror the two edited skills across `~/.claude` and `~/.codex`; verify pairwise hash equality.
- [ ] Verify all four final `SKILL.md` files are shorter than their initial byte counts.
- [ ] Run `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run docs:check-merge-recipe-coverage`, and `bun run hooks:verify`.
- [ ] Dry-run the final routine against the 02p incident and pending 03p merge path; confirm F1-F5 are deterministic and `PENDING`/`UNKNOWN` roots are kept.

## Rebuttal Addendum

Claude's implementation position improves the execution contract in two places and should be incorporated during synthesis.

First, Claude is right that "four `SKILL.md` files byte-identical" is imprecise. The live files are pair-identical by home (`~/.claude` equals `~/.codex`) but not identical between the base `merge-issue` skill and the Tamdoma overlay. My independent position already called for paired passes and pairwise hash equality; the synthesis should make that explicit and replace any wording that implies all four final files share identical content. The base-content edits belong in all four copies because the Tamdoma overlay carries the base merge routine, while overlay-only audit and `SERIES.md` rules belong only in the two `tamdoma-merge-issue` copies. That preserves `SKILL.md` as the local skill entrypoint while keeping Tamdoma-specific mechanics in the overlay (`.claude/workflow/skill-shape-contract.md`).

Second, Claude is right to split the verification gates. `test-merge-docs-scripts.ts` can exercise Workstream A with inline synthetic inputs before any global skill file is edited, while `docs:check-merge-recipe-coverage` intentionally reads the live `~/.claude` and `~/.codex` skill files and therefore becomes a Workstream B completion gate. That split matches the framework's layered validation model and the current `package.json` wiring surfaced through the reference index (`.claude/docs/reference-index.md`; `.claude/docs/validation.md`).

The main correction I would make to Claude's position is about the audit hardening test. Testing only a pure `buildWorktreeAuditPlan(slug)` is too thin for F2, because the 02p bug was not the pure drift classifier; it was the CLI/gathering path accepting an unsafe base ref and repo path. The implementation does not need a live-git integration test, but it should expose and test pure parsing/planning seams for `git worktree list --porcelain`, merge-base argument construction, and repo-root selection so the new mode proves that `base`, `head`, and `repo` all derive from one slug. A script wired into deterministic framework verification should not leave the exact failure boundary "shell-only and untested by design" (`.claude/docs/validation.md`).

I also agree with Claude's HEAD-tree deliverable check, but I would tighten the parser contract. The classifier should only treat explicitly declared repo paths as deliverables; if the issue plan contains prose deliverables with no parseable paths, the verdict should become `unknown` rather than inferring from names or treating every prose item as absent. That keeps the sweep conservative: `MERGED` is delete, `PENDING` is live work, and `UNKNOWN` is keep + explain. Verification fixtures may live under `.claude/`, but the runtime classifier is allowed to inspect live `issues/**`; it just must not source canonical test data from mutable issue folders (`.claude/docs/framework-overview.md`).

I reject Claude's simpler alternative for this issue. Deferring the foreign-dirty `main` stop and bounded `SERIES.md` reconcile would leave F1 and F5 only partly encoded, while the approved planning decision explicitly locked deterministic handling for F1-F5. The synthesis can keep Claude's smaller slice as a contingency note for a genuine blocker, but it should not become the recommended implementation path.

## Addendum Log

- 2026-05-29: Placeholder scaffold created during issue creation.
- 2026-05-29: Codex independent implementation position written from `implementation/plan.md`, the approved sibling `planning/plan.md`, framework docs, live workflow scripts/tests, and the current global merge skill files; peer implementation file intentionally not read.
- 2026-05-29: Codex rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum was intentionally not read.
