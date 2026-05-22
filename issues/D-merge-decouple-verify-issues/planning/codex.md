# Position

Codex recommends treating this as a verification data-provenance defect, not as a satellite-network issue-retention defect. `framework:verify` is a deterministic framework verification entry point, and its chained scripts must read canonical test data from durable framework-owned or tracked fixture surfaces, not from lifecycle issue folders that the consult/merge workflow is allowed to delete (`.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`).

The best home for the Coordination Ask Registry is `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`. The same script already imports TypeScript stubs and JSON fixture data from `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`, and `git ls-files` confirms that exact fixture root is tracked despite the repo-level `.spec/` ignore. This keeps all fixture inputs for the satellite-network blueprint integration test beside each other and avoids creating a parallel fixture convention under `.claude/workflow/scripts/` or `.claude/workspaces/seo/satellite-network/` (`.claude/docs/reference-index.md`, `.claude/docs/architecture.md`).

The guard should be broad enough to prevent re-canonicalization anywhere under `issues/`, but narrow enough not to reject historical provenance comments in already-tracked fixtures. I recommend requiring the new canonical file to exist and scanning markdown under `issues/` for a line whose trimmed text exactly equals the registry table header. If such a line exists, `validateNoParallelArtifacts()` should fail with the offending path in the result detail. That catches the old `issues/satellite-network/.../planning/plan.md` pattern and any future issue slug that tries to become the registry source, while leaving unrelated issue folders and non-runtime provenance comments alone (`.claude/docs/architecture.md`).

The documentation update should stay small: add the rule to `.claude/docs/architecture.md` under `## Verification`, and mirror it in `.claude/docs/framework-overview.md` under `## Verification` because that page already describes `framework:verify` as the Phase Contracts verification surface. A new principles doc would add process surface area for a single concrete invariant; the existing architecture and overview docs are enough (`.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`).

The Phase Contracts refresh belongs in the issue because the same `framework:verify` lane is now expected to clear the pre-existing `test:satellite-network-blueprint` ENOENT and keep the satellite-network blueprint row bound to `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, and evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator.md`).

# Recommended Direction

Choose planning Fork 1 Option C, Fork 2 a refined Option C, and Fork 3 Option A plus a mirrored overview sentence.

For Fork 1, put the registry markdown at `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`. This is the only candidate that reuses an existing tracked fixture root already consumed by `test-satellite-network-blueprint.ts`.

For Fork 2, make `validateNoParallelArtifacts()` check three things in one place: no `.claude/commands`, no `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json`, and no registry-shaped markdown table under `issues/`. The registry-shaped scan should use the exact header row rather than banning the `issues/satellite-network` slug, because future issue work under that slug should remain possible if it is not acting as framework verification input.

For Fork 3, document the invariant as: scripts wired into `bun run framework:verify` must not source canonical data from `issues/`; durable verification fixtures live under documented framework-owned paths or tracked `.spec/` fixture paths. This wording matches the framework's three-zone model without pretending every historical provenance reference to an issue path is runtime data (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`).

The implementation plan should also require a one-off retrieval of the old 9-row table from git history and a verification that the new file preserves row data exactly. The current live failure is reproducible: `bun run test:satellite-network-blueprint` fails with `ENOENT: no such file or directory, scandir 'issues\\satellite-network\\06-integration'`.

# Risks

The main risk is writing the guard too broadly. A blanket `issues/satellite-network` existence ban would block legitimate future planning work with that slug, and a blanket string scan would collide with provenance comments in `.spec/workspaces/seo/fixtures/satellite-network/teardown-fixture/`. The exact markdown-table-header guard is the smallest reliable signal of the old canonical-data shape.

The second risk is treating `.spec/` as untracked just because `.gitignore` lists it. This repo already tracks the satellite-network blueprint integration fixture files through git state, so the relocation must confirm the new markdown file is staged and visible in `git ls-files` after implementation.

The third risk is documentation drift. If only the script changes, the same pattern can return through another verification script. The architecture and framework-overview edits are part of the fix, not optional documentation polish.

The fourth risk is over-migrating old satellite-network issue content. This issue should relocate only the Coordination Ask Registry table consumed by `test-satellite-network-blueprint.ts`; other old issue-derived fixture comments or content are separate seeds unless they are actively read by `framework:verify`.

# Simpler Alternative

The simplest acceptable alternative is to place the registry under `.claude/workflow/scripts/fixtures/satellite-network-blueprint/coordination-ask-registry.md` and read it directly from there. That would keep all `framework:verify` inputs under `.claude/`, but it would introduce a new `workflow/scripts/fixtures` convention where the current script already has a tracked `.spec` fixture root. I do not recommend it unless synthesis rejects `.spec` as a canonical home for framework test fixtures.

A simpler but unacceptable alternative is restoring `issues/satellite-network/` again. That would make the test pass temporarily while preserving the deletion/resurrection cycle that this issue exists to end.

# Checklist

- [ ] Choose `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` as the registry home.
- [ ] Recover the nine registry rows from git history and write them to the new fixture file without changing row data.
- [ ] Update `parseRegistryRows()` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` to read the fixed fixture path directly.
- [ ] Preserve the current header-missing and malformed-row assertions, including path-rich error messages.
- [ ] Extend `validateNoParallelArtifacts()` to keep the existing `.claude/commands` and JSON-twin checks and add a registry-shaped markdown scan under `issues/`.
- [ ] Make the new guard report the offending issue markdown path when it finds the exact registry table header.
- [ ] Keep `issues/satellite-network/` absent in the final tree.
- [ ] Update `.claude/docs/architecture.md` `## Verification` with the `framework:verify` data-provenance rule.
- [ ] Mirror the same rule in `.claude/docs/framework-overview.md` `## Verification`.
- [ ] Update `.claude/docs/reference-index.md` for the new tracked fixture file.
- [ ] Verify `bun run test:satellite-network-blueprint` passes with `issues/satellite-network/` absent.
- [ ] Verify `bun run framework:verify` passes with `issues/satellite-network/` absent.
- [ ] Verify the JSON-twin guard still fails when `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` exists.
- [ ] Verify the issue-markdown guard fails when a markdown file under `issues/` contains the exact registry table header.
- [ ] Verify the satellite-network blueprint Phase Contracts row still names `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, and evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

## Rebuttal Addendum

Claude is right to keep this issue framed as the pre-existing `test:satellite-network-blueprint` ENOENT unblocker and to preserve the Phase Contracts row shape for `.claude/workspaces/seo/blueprints/satellite-network.md`. That framing prevents the planning phase from drifting into generic verification cleanup, and it matches the framework overview's contract that `framework:verify` scans Phase Contracts so downstream promises name an enforcement layer before they are relied on (`.claude/docs/framework-overview.md`).

The gap is that Claude's refreshed position is not yet execution-grade for the three planning forks the brief explicitly asks the consultants to resolve. It names the unblock, the evidence file, and the `enforced_by` / `blocks_at_kind` literals, but it does not choose the new registry home, the guard shape, or the documentation wording. Synthesis should keep Claude's merge-ordering focus while still making those concrete decisions, because the issue's user intent is not only "make the ENOENT go away"; it is "stop `framework:verify` from depending on any content under `issues/`" and prevent the resurrection loop from returning.

On the registry home, Claude's "direct relocation" wording is compatible with Codex's recommendation, but it is too broad to distinguish the three candidate homes. The live script already consumes stubs and JSON fixtures from `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`, and the architecture/overview docs define `.spec/` as the project-memory/runtime-state zone while `issues/` is absent from the framework runtime zones (`.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`). The synthesized plan should therefore choose the existing tracked `.spec` fixture root unless the peer can point to a stronger existing convention elsewhere.

On the guard, Claude's "guard extension" wording should not collapse into either a slug-existence ban or a weak satellite-network-only check. A hard ban on `issues/satellite-network/` would block legitimate future issue work under that slug, while a check limited to that slug would miss the same registry table being reintroduced under a different issue folder. The best fit is the exact registry-header scan under `issues/`, plus the existing JSON-twin guard and a canonical-path existence check.

On docs, Claude's position is too narrow if it only preserves the Phase Contracts literals. The architecture doc currently names `bun run framework:verify` as a verification entry point but does not state a data-provenance rule, which is one of the recorded doc/code tensions in the planning brief. Synthesis should require the small architecture rule and the framework-overview mirror so the next verification script does not rediscover `issues/` as an attractive but unstable data home (`.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`).

So my rebuttal is: accept Claude's scope control and Phase Contracts emphasis, but do not let that replace the planning decisions. The merged plan should be narrow, direct, and concrete: existing `.spec` fixture root, exact registry-header issue guard, small architecture/overview documentation rule, and no shared loader or sibling absorption.

## Second Rebuttal Addendum

Claude's rebuttal usefully tightens the implementation details, and I agree synthesis should absorb most of it. The key correction is that the issue guard should detect a real registry table, not merely a quoted header line. The cleanest rule is header-plus-separator under `issues/**/*.md`: find the exact registry header row and require the following non-empty line to be the markdown separator row for the same six columns. That is smaller and more deterministic than tracking fenced-code and indented-code state, and it matches the canonical table shape that `parseRegistryRows()` already expects before row parsing. It also avoids blocking issue prose that cites the header as evidence (`.claude/docs/architecture.md`).

I would not broaden this into a general markdown parser or a multi-mode guard. The implementation should stay a simple helper local to `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: collect markdown paths under `issues/` when the directory exists, read each file, and fail if any adjacent header/separator pair matches the registry table shape. That keeps the guard specific to the root cause and avoids a new registry loader or reusable scanning abstraction, which the planning brief explicitly excludes.

Claude is also right that the import cleanup should be decided from live usage, not guessed. `readdirSync` appears in the current script both in the registry loader and in `validateFixture()` for the `stubs` directory, so the relocation alone will not remove the import. Synthesis should phrase this as "remove unused imports only after checking current usages," not as an expected import removal.

On the reference index, I agree the destination should be explicit, but I would avoid inventing a `.spec` primary-row convention unless synthesis sees an existing one. The index already has workflow-script rows and related-doc columns for file clusters (`.claude/docs/reference-index.md`). The least surprising update is to register `test-satellite-network-blueprint.ts` as a workflow script row or refine the existing `.claude/workflow/scripts/` row, and name the new `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` fixture in that row's purpose or related-doc context. That satisfies traceability without pretending `.spec` fixtures are framework docs.

Net after Claude's rebuttal: Codex's original recommendation still stands, with two synthesis refinements. First, use a header-plus-separator guard under `issues/`, not a bare header-line guard. Second, make import cleanup and reference-index placement explicit implementation steps. These are refinements to the same narrow plan, not a reason to change the selected fixture home, docs rule, or Phase Contracts bindings.

## Addendum Log

- 2026-05-20 - Placeholder file created during issue scaffolding from portable seed import.
- 2026-05-22 - Replaced placeholder with Codex's independent planning position after reading the planning brief, framework docs, and the relevant verification script surfaces.
- 2026-05-22 - Added Codex rebuttal to Claude's refreshed independent planning position.
- 2026-05-22 - Added second-round Codex response to Claude's planning rebuttal at the user's explicit request.
