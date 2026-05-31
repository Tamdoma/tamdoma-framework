# Position

The approved planning decision is implementable, but the current implementation brief is still a scaffold. Implementation synthesis should therefore turn the planning decision into the execution contract before `implement-issue` runs. The safest implementation shape is module-first, then consumers, then prose, with verification proving the bridge after every layer.

The live code supports that shape. `issues/.scripts/lifecycle.ts` already owns `IssuePhase`, `allowedTransitions`, `parseIssueRootName`, `branchForSlug`, `parseIssueState`, `parseSeriesState`, `parseIssuesConfig`, and the bridge invariant body. It does not yet own a writer, and `assertSeriesMatchesPhysical` is currently private. `.claude/workflow/scripts/classify-merged-issue-roots.ts` still duplicates the phase table, prefix parser, and `worktree-${slug}` branch derivation, and it still uses `named.state === 'D-merge'` as an operational state read. The three `merge-issue/scripts/*.ts` files in both global trees still derive branch/worktree paths locally. The skill prose in both trees still names state prefixes as workflow state. Those are the real cutover surfaces.

One implementation hazard deserves special handling: `lifecycle.ts` currently self-tests legacy parser parity by requiring `.claude/workflow/scripts/classify-merged-issue-roots.ts`. Once the classifier imports `lifecycle.ts`, leaving that parity test in place risks a circular import and also tests a duplicate parser that should no longer exist. The implementation should replace that parity check with direct module-owned parser fixtures before rewiring the classifier.

# Recommended Direction

Implement in five ordered passes.

1. **Lifecycle module first.** Add the module writer and make the invariant callable before touching any consumer. Export the reusable bridge invariant through a small public surface, add a live `--audit-bridge` flag on the existing CLI, and replace the legacy classifier-parity self-test with module-owned parser fixtures. Add writers for standalone issue state and series leaf transitions. Series transitions must update the series master `state.yaml` record and the matching `SERIES.md` State cell in one module-owned operation, while preserving `created` values and never storing `branch`.

2. **Expose only the helpers consumers actually need.** The module should remain the one lifecycle law, but not become a grab bag. The likely public additions are the transition writers, the bridge audit, a project config reader or resolver, and the narrow discovery helper needed by `classify-merged-issue-roots.ts` to find series leaves in a target phase from `state.yaml` while still returning the physical artifact path. That helper keeps the `SERIES.md` table parsing and physical artifact matching in one place instead of reimplementing them in the classifier.

3. **Framework scripts second.** Amend the `framework:verify` boundary in `.claude/docs/framework-overview.md` exactly as the planning decision settled: `issues/.scripts/lifecycle.ts` and `issues/config.yaml` are durable law/config imports, while live issue data remains forbidden as canonical verification fixture source. Then update `.claude/workflow/scripts/classify-merged-issue-roots.ts` to import the module, remove its duplicated phase table/parser/branch derivation, and make `D-merge` candidate discovery state-backed. Update `.claude/workflow/scripts/audit-reference-index-drift.ts` where it derives `worktree-` branch names from slugs. Treat the remaining verify-wired scripts as audit targets: change them only if they actually derive lifecycle state or branch names, not merely because the planning checklist named the five-script set.

4. **Skill-local scripts and skill prose third.** In both `~/.claude/skills` and `~/.codex/skills`, rewire `merge-issue/scripts/{resolve-worktree,merge-branch,auto-commit-if-dirty}.ts` to locate the project module from `git rev-parse --show-toplevel` plus `issues/config.yaml` and to fail loudly when config/module resolution fails. Use one tiny local resolver per tree if needed to avoid repeating the dynamic import logic across three scripts. Then update the six issue skills plus the six `tamdoma-*` variants in both trees so reads resolve phase from `state.yaml` through the module and transition writes dual-maintain the rename plus state edit. Do not merge variants or remove defenses.

5. **Verification last, but wire it while editing.** Extend `--self-test` before relying on it, then run it after each module-facing change. Add a value-read scan that distinguishes forbidden state-value derivation from temporary bridge prefix parsing. Run the live `--audit-bridge` lane on this checkout, `bun run framework:verify`, and the skill-local script self-tests. Record the commands in the implementation plan during synthesis.

# Risks

- The implementation brief still says "Pending" in most execution sections. If synthesis does not rewrite it, `implement-issue` will have an under-specified contract even though the planning decision is complete.
- The current `lifecycle.ts` self-test imports the classifier for parser parity. Rewiring the classifier to import the module before removing that parity dependency can create a circular import or a misleading self-test.
- The phrase "all five framework scripts" can cause no-op imports or unrelated rewrites. The code scan shows `classify-merged-issue-roots.ts` has the real lifecycle-state read, `audit-reference-index-drift.ts` has branch derivation, and the others mostly hold prose/test literals. Implementation should audit all five but edit only real read/branch derivation sites.
- Series leaves do not have per-leaf `state.yaml`; their phase lives in `issues/<series>/state.yaml`, while the visible artifact path and `SERIES.md` row live under the phase folder. The writer and discovery helper must join those surfaces by clean leaf slug.
- The no-name-read scan can false-positive on bridge identity parsing, duplicate-state guards, and recipe text. The check must target state-value reads, not every mention of a phase prefix.
- Global skill trees must stay behavior-equivalent. Updating one tree first and forgetting the other would create a mixed install.
- Dynamic importing TypeScript from the global skill scripts may expose Bun/CommonJS edge cases. The resolver should be tested from the script entrypoints, not only through direct module tests.
- Transition assertions must run after the legacy rename, `state.yaml`, and `SERIES.md` writes are complete. Running the invariant mid-transition reports expected temporary drift as a failure.

# Simpler Alternative

The simplest acceptable shape is not a `.claude/` shim and not a new workflow audit script. It is a strengthened `issues/.scripts/lifecycle.ts` with writers, exported invariant, and one extra CLI flag; a rewired classifier and branch-derivation sites; lockstep global skill script/prose updates; and verification scans.

If implementation synthesis wants the lowest-risk commit structure, split the work into two internal commits: first the module writer/invariant/self-test/boundary-doc update, then the consumer rewires and prose updates. Do not split the issue into separate user-visible leaves; the series dependency requires the read cutover to merge as one leaf.

# Checklist

- [ ] Rewrite `implementation/plan.md` from scaffold to execution-grade plan during implementation synthesis before running `implement-issue`.
- [ ] In `issues/.scripts/lifecycle.ts`, add standalone issue and series leaf transition writers that enforce `isAllowedTransition` and preserve `created`.
- [ ] Export the bridge invariant through one reusable function and expose `--audit-bridge` through the existing `runCli()` entrypoint.
- [ ] Remove the self-test dependency on `.claude/workflow/scripts/classify-merged-issue-roots.ts` before that script imports the module.
- [ ] Add module self-tests for parser fixtures, writer read-back, illegal transition rejection, series `SERIES.md` State-cell update, and bridge audit.
- [ ] Amend `.claude/docs/framework-overview.md` with the durable `issues/.scripts/lifecycle.ts` / `issues/config.yaml` carve-out and keep live issue data forbidden as verify fixture source.
- [ ] Rewire `.claude/workflow/scripts/classify-merged-issue-roots.ts` to import module law, use `state.yaml` for `D-merge` candidate discovery, and keep prefix parsing only for bridge identity/shape matching.
- [ ] Rewire `.claude/workflow/scripts/audit-reference-index-drift.ts` branch derivation through module/config where it builds or parses managed `worktree-` branch names.
- [ ] Audit `.claude/workflow/scripts/classify-merge-for-docs-review.ts`, `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, and `.claude/workflow/scripts/contracts-verify.ts`; edit only actual lifecycle state/branch derivations.
- [ ] In both global trees, update `merge-issue/scripts/resolve-worktree.ts`, `merge-issue/scripts/merge-branch.ts`, and `merge-issue/scripts/auto-commit-if-dirty.ts` to resolve the project-local module/config fail-loud with no fallback.
- [ ] In both global trees, update `seed-issue`, `consult-issue`, `implement-issue`, `check-issue`, `explain-issue`, `merge-issue`, and their `tamdoma-*` variants so reads use `state.yaml` through the module and transition writes dual-maintain rename plus state.
- [ ] Preserve later-leaf boundaries: no write-freeze, no variant merge, no defense removal, no prefix-strip migration, no worktree relocation, no init precondition.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Run `bun issues/.scripts/lifecycle.ts --audit-bridge`.
- [ ] Run the skill-local script self-tests or direct entrypoint probes from both global trees.
- [ ] Run the no-name-state-read scan and confirm remaining prefix parsing is only bridge identity/shape or prose fixture coverage.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is strong on sequencing, and I agree with its two biggest cautions: the legacy classifier-parity self-test must be removed in the same pass that the classifier imports the module, and writer coverage must prove `created` remains a string after any YAML round-trip. Those are real implementation hazards in the live code.

I would tighten four parts before synthesis.

First, do not keep standalone `D-merge` discovery on the bridge prefix parser as a fallback. The approved planning decision explicitly moved phase-dependent candidate discovery, including the `named.state === 'D-merge'` scan, off name-derived state in this leaf. The current checkout has only series issue roots plus pre-import root seed `.md` files; there is no live standalone `D-merge` issue root that forces a compatibility exception. If a standalone issue root without `state.yaml` appears after this leaf, that is a broken bridge-era artifact and should fail loudly or be named as a migration input, not be silently classified from its prefix. Keeping a prefix-derived standalone `D-merge` path would preserve the exact state-value read the acceptance criterion is trying to remove.

Second, the skill-local resolver cannot use `parseIssuesConfig` to find the module before it has imported the module. The bootstrap order has to be: `git rev-parse --show-toplevel`, read the known bootstrap config path `issues/config.yaml`, parse the minimal config needed to locate `scripts_dir`, then dynamically import `<repoRoot>/<scripts_dir>/lifecycle.ts`. After import, the module's parser can validate the config shape if desired. Claude's intent is right, but the proposed call order creates a circular bootstrap dependency.

Third, updating the `SERIES.md` File column is a good addition, but the module should not discover or compute a post-rename artifact name on its own. The approved boundary keeps the physical rename in the existing workflow step. The safest writer signature receives the concrete repo-relative artifact path after the rename, validates that it belongs to the requested series leaf, then updates the State cell and File cell from that known path. That keeps the writer authoritative for text-state synchronization without making it a second rename/discovery engine.

Fourth, keep the YAML guarantee correctness-shaped, not formatting-shaped. Claude's `created` string-round-trip risk is worth testing, but a quick live check of the current dependency shows `js-yaml` already dumps these timestamp strings quoted. The execution contract should require `created` to parse back as the same string value, LF endings, and a trailing newline. Flow-style leaf maps are review-friendly, but they are cosmetic; forcing them into the plan adds serializer surface that is not necessary to satisfy the leaf.

One smaller adjustment: use dynamic live series discovery for `--audit-bridge`, but keep `--self-test` primarily fixture-owned. The current self-test already mixes live checkout assertions into a fixture-style test; this leaf is the right moment to separate those lanes. `--self-test` should prove parser, writer, and invariant behavior on fixtures/temp data. `--audit-bridge` should prove the live checkout agrees.

Net: Claude's position improves the plan on sequencing and `created` verification, but synthesis should reject the standalone prefix fallback, fix the resolver bootstrap order, keep the module out of physical rename ownership, and avoid making YAML formatting a hard contract.

## Addendum Log

- 2026-05-31: Implementation consultant file scaffold materialized for `02-read-cutover`.
- 2026-05-31: Codex independent implementation position written from `implementation/plan.md`, the approved sibling `planning/plan.md`, and live repo/global-skill grounding. Did not read `implementation/claude.md`.
- 2026-05-31: Codex rebuttal addendum written against Claude's independent implementation position only; did not read or answer Claude's rebuttal addendum.
