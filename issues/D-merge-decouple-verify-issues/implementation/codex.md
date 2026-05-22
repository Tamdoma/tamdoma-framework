# Position

The implementation should be a narrow relocation-and-guard patch, not a redesign of the satellite-network verifier. The planning decision is specific, evidence-backed, and aligned with the live code: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` already consumes the adjacent fixture root at `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`, while only `parseRegistryRows()` still treats `issues/satellite-network/06-integration/.../planning/plan.md` as canonical test input. The fix should therefore move only the Coordination Ask Registry markdown into that existing tracked fixture root, point `parseRegistryRows()` directly at it, and delete any dependency on `issues/` from the verifier path.

This is a framework verification data-provenance defect. The framework vocabulary surfaces define `.claude/` as the engine, `.spec/` as project truth/runtime memory, and root folders as output; they do not define `issues/` as a durable runtime data zone (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`). The architecture doc similarly names `.claude/` as framework software and `.spec/` as root-owned runtime state, while its Verification section exposes `bun run framework:verify` as a deterministic entry point without currently stating where chained scripts may source canonical fixtures (`.claude/docs/architecture.md`). The implementation should add that missing rule in the docs at the same time the code starts honoring it.

The implementation brief is usable for independent positioning, but it is still partly scaffolded: several sections say "Inherits from `planning/plan.md`" or "Anticipated". Before execution, implementation synthesis should collapse those placeholders into concrete scope, deliverables, done-means, and verification steps. That is an issue-artifact cleanup step, not a reason to reopen the planning decision.

# Recommended Direction

Use the planning synthesis exactly as the execution path, with four small refinements that matter at implementation time:

1. Recover the registry from `56a16ee2:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md`, because that commit still contains the canonical `planning/plan.md` table while the current filesystem does not contain `issues/satellite-network/`.
2. Write the recovered table to `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`, next to the existing tracked fixture files that the same verifier already imports and reads.
3. Replace `parseRegistryRows()` discovery with one direct `readText(join('.spec', 'workspaces', 'seo', 'fixtures', 'satellite-network', 'blueprint-integration-fixture', 'coordination-ask-registry.md'))`. Preserve the existing header lookup, row regex, row shape, and thrown error style; this is a source-path change, not parser work.
4. Extend `validateNoParallelArtifacts()` locally in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` with a markdown scan under `issues/` that fails only when the exact registry header is followed by the matching separator row. Keep the existing `.claude/commands` and JSON-twin checks.

Docs should be updated in the same patch. Add the narrow provenance rule to `.claude/docs/architecture.md` Verification and mirror it in `.claude/docs/framework-overview.md` Verification: scripts wired into `bun run framework:verify` must not source canonical data from `issues/`; verification fixtures live under `.claude/` or tracked `.spec/` fixture paths. Update `.claude/docs/reference-index.md` by refining the existing `.claude/workflow/scripts/` row or adding the script-specific entry if the implementation creates one; do not invent a new `.spec` primary-row convention just for this fixture.

Keep the Phase Contracts refresh scoped to the already named surfaces: `.claude/workspaces/seo/blueprints/satellite-network.md` and `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. The implementation should verify the existing `## Phase Contracts` row still names `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, and the satellite-network blueprint fixture lane after the ENOENT is fixed, because `framework:verify` includes `contracts:verify` before the satellite-network verifier (`.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`).

# Risks

- The registry recovery step can accidentally capture prose around the table instead of the table itself. The implementation should recover the exact table rows and verify `parseRegistryRows()` still returns the nine rows exercised by `validateCoordinationRegistry()`.
- The guard can overreach if it bans any historical mention of the header under `issues/`. Header-plus-separator matching is the right minimum: it catches a reintroduced canonical markdown table but allows seed reports or provenance notes that quote only the header.
- A recursive `issues/**/*.md` scan can be written too broadly or too cleverly. Keep it synchronous and local to this one test script, with a tiny walker only because no existing helper covers this verifier-local need.
- The implementation brief currently says `grep -r 'issues/' .claude/workflow/scripts/test-satellite-network-blueprint.ts` should return no matches, but the guard itself may need the literal `issues` path to scan the forbidden home. The synthesis should phrase this as "no production registry read path references `issues/`"; the guard path is expected.
- `readdirSync` should not be removed just because registry discovery goes away. `validateFixture()` still uses it for the `stubs` directory.
- Running the new negative guard tests can leave temporary files behind if done carelessly. Create them deliberately, remove them deliberately, and re-run the normal verifier after cleanup.

# Simpler Alternative

The only simpler acceptable implementation is to do the same relocation without introducing any reusable helper around registry parsing or issue markdown scanning. A direct constant path plus local scan helper is enough.

Restoring `issues/satellite-network/` is not a simpler alternative; it recreates the defect. Moving the registry under `.claude/workflow/scripts/fixtures/` is also not preferable because the repo already has the exact tracked fixture home this script uses. Moving it under `.claude/workspaces/seo/satellite-network/fixtures/` would create another fixture convention next to the existing one without reducing complexity.

# Checklist

- [ ] In implementation synthesis, replace scaffold wording in `implementation/plan.md` with concrete inherited scope, deliverables, done-means, and verification steps from `planning/plan.md`.
- [ ] Recover the Coordination Ask Registry table from `56a16ee2:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md`.
- [ ] Add `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` with the recovered nine-row table.
- [ ] Patch `.claude/workflow/scripts/test-satellite-network-blueprint.ts` so `parseRegistryRows()` reads the fixed `.spec` fixture path.
- [ ] Preserve existing registry row parsing behavior and error style.
- [ ] Extend `validateNoParallelArtifacts()` with the header-plus-separator markdown guard under `issues/`.
- [ ] Keep the guard local to `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.
- [ ] Update `.claude/docs/architecture.md` Verification with the no-canonical-data-from-issues rule.
- [ ] Mirror the same rule in `.claude/docs/framework-overview.md` Verification.
- [ ] Update `.claude/docs/reference-index.md` to point the workflow script verification row at the new fixture path.
- [ ] Confirm `issues/satellite-network/` remains absent or is deleted in the same implementation commit.
- [ ] Run `bun run test:satellite-network-blueprint`.
- [ ] Run `bun run framework:verify`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Temporarily create `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` and confirm the existing JSON guard still fails, then remove it.
- [ ] Temporarily create an `issues/**/*.md` file with the registry header plus separator and confirm the new guard fails with the offending path, then remove it.
- [ ] Temporarily create an `issues/**/*.md` file with the header alone and confirm the new guard does not fail, then remove it.
- [ ] Confirm `git ls-files` includes the new `.spec` fixture path.
- [ ] Confirm no runtime registry read path depends on `issues/`.

## Rebuttal Addendum

Claude's position is directionally right and mostly stronger than the current scaffolded implementation brief. I agree with the major execution shape: recover the registry table from history, place it under `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`, repoint `parseRegistryRows()`, add the header-plus-separator guard, update the two Verification docs and `reference-index.md`, and keep the `issues/satellite-network/` deletion in the same change. That matches the planning decision and the live three-zone framework model (`.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`).

I would adjust four details before synthesis turns this into the execution contract.

First, Claude's recovery source is acceptable, but it should not become the only acceptable source by fiat. I checked `76db95e4^:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md` against `56a16ee2:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md`; both expose the same header, separator, and nine numbered rows. Implementation synthesis can name `76db95e4^` as the preferred latest parent-tree source, but the contract should keep the existing verification rule: recover the table from the most recent canonical source and confirm the nine-row content before writing the fixture. The invariant is the table content, not a single commit hash.

Second, I would not implement the issue scan with `readdirSync('issues', { recursive: true, withFileTypes: true })` plus `entry.parentPath ?? entry.path`. The Bun probe in this worktree shows both `path` and `parentPath`, so Claude's suggested code probably works here, but the plan should avoid a runtime-shim portability bet when the local alternative is just as small. Use a local explicit walker instead: call `readdirSync(directory, { withFileTypes: true })`, recurse on directories with `join(directory, entry.name)`, and inspect `.md` files at the fully known path. That keeps the helper deterministic, easy to typecheck, and independent of `Dirent` path metadata while still staying local to `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

Third, the new fixture title should stay ASCII unless the recovered source already forces otherwise. Claude proposes `# Coordination Ask Registry -- satellite-network blueprint` with an em dash; the repo already shows mojibake in several markdown surfaces, and the user instructions prefer ASCII for new edits. Use `# Coordination Ask Registry - satellite-network blueprint` or omit the heading entirely if implementation synthesis decides byte-identical table-only content is cleaner. Either choice preserves the script's header scan.

Fourth, Claude's "stage the commit" step should be softened in the implementation plan. The issue does require one atomic change set: relocation, guard, docs, reference-index update, and deletion cannot be split in a way that leaves `framework:verify` red. But `tamdoma-implement-issue` execution should not be forced to run `git add` or commit unless the operator/workflow explicitly asks for a commit. Synthesis should phrase this as an atomic implementation change and verification requirement, not as a mandatory local commit procedure.

One small agreement with a caveat: Claude is right to reject a docs-only fix and right to make the guard slug-free. The guard should still be described as "no runtime registry read path depends on `issues/`", because the guard itself must scan the `issues` working surface to enforce the contract. That wording avoids the confusing checklist contradiction where a literal grep for `issues/` could be read as banning the guard's own forbidden-home scan.

## Addendum Log

- 2026-05-20 - Placeholder file created during issue scaffolding from portable seed import.
- 2026-05-22 - Independent Codex implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework grounding docs, and live verifier/script surfaces without reading Claude's implementation position.
- 2026-05-22 - Rebuttal addendum written against Claude's independent implementation position, accepting the overall path while refining recovery-source wording, issue-scan implementation, ASCII fixture title, and commit/staging language.
