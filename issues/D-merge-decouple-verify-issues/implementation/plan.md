# Implementation Plan — Decouple Verify From Issues

## Inherited Intent Snapshot

- **Requested change.** Stop `bun run framework:verify` from depending on any content under `issues/`. Recover the canonical 9-row Coordination Ask Registry markdown that `test-satellite-network-blueprint.ts` consumes, place it at `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`, repoint `parseRegistryRows()` at the new path, extend `validateNoParallelArtifacts()` with a header-plus-separator content-shape scan under `issues/`, mirror one data-provenance sentence into `architecture.md` § Verification and `framework-overview.md` § Verification, refine `reference-index.md` so the new fixture is discoverable, and delete the lingering `issues/satellite-network/` folder in the same change.
- **Execution outcome sought.** Verification scripts source canonical data only from documented framework-owned zones (`.claude/` or tracked `.spec/` paths). Deleting any `issues/` folder leaves `framework:verify` green. The resurrection cycle visible across commits `140524d7`, `24dc23d3`, `6785248b`, `56a16ee2`, `76db95e4` terminates.
- **Why this implementation matters now.** `issues/satellite-network/` is currently absent on disk, so `framework:verify` is broken on `main`. The relocation must land with the `issues/satellite-network/` deletion as one atomic change-set to terminate the resurrection cycle and restore the verification lane.
- **Constraints and exclusions.** No changes to the 9-row registry table content; only its file home moves. No edits to `consult-issue`, `implement-issue`, `check-issue`, or `merge-issue` skills. No new registry-loader abstraction or shared scanner across scripts. No reordering of `framework:verify` steps. No new `fixtures/` convention alongside the existing tracked `.spec/.../blueprint-integration-fixture/` home. The atomic change-set rule is a verification requirement (no intermediate red `framework:verify` state on the merged tree), not a mandatory `git add`/commit procedure for the implementer to invoke unless the operator/workflow explicitly asks.
- **Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger.** Planning synthesis is complete and approved. Both implementation consultants have written substantive independent positions plus rebuttal addendums; implementation synthesis (this brief) has resolved every remaining fork; the operator triggers execution by advancing the issue root from `I-synth` to `I-ready` and invoking `tamdoma-implement-issue`.

## Implementation Scope

- Recover the byte-identical 9-row Coordination Ask Registry markdown from `git show 76db95e4^:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md` — the parent tree of the most recent deletion commit, holding the latest canonical content. Diff the table region against `56a16ee2:.../plan.md` as a content-equivalence check; if they diverge in row text, keep `76db95e4^` as the canonical source.
- Write the recovered table block to `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`. Use an ASCII heading `# Coordination Ask Registry - satellite-network blueprint` (hyphen, not em dash) followed by one blank line, or omit the heading entirely if implementation prefers byte-identical table-only content. Either choice preserves the script's exact-equality header-row scan.
- In `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, rewrite `parseRegistryRows()` (lines 250-275) to call `readText(join('.spec', 'workspaces', 'seo', 'fixtures', 'satellite-network', 'blueprint-integration-fixture', 'coordination-ask-registry.md'))` directly. Preserve the existing header-row equality check (line 256), the malformed-row regex `/^\| \d+ \| .+ \| .+ \| .+ \| .+ \| .+ \|$/`, and the `split('|').slice(1, -1)` cell extraction. The `readdirSync` import at line 3 stays — `validateFixture()` at line 356 still uses it for the `stubs` directory.
- Extend `validateNoParallelArtifacts()` (lines 244-248) with a header-plus-separator scan under `issues/`. Use a small local manual recursive walker — `readdirSync(directory, { withFileTypes: true })`, recurse on `isDirectory()`, accumulate `.md` paths via `join(directory, entry.name)` — rather than `readdirSync(..., { recursive: true })` with a `Dirent.parentPath ?? Dirent.path` compatibility shim. The walker stays local to this script. The guard fails when any markdown file under `issues/` contains the exact registry header row immediately followed by the matching pipe-aligned separator row (`/^\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|$/`). The detail string reports the offending path. Early-return when `existsSync('issues')` is false.
- Add one paragraph to `.claude/docs/architecture.md` § Verification (after line 138, before `## Next Steps` at line 140): "Scripts wired into `bun run framework:verify` must not source canonical data from `issues/`. Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths; `issues/` is the working surface of the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skill lifecycle and is licensed to mutate or delete its own folders."
- Mirror the same paragraph verbatim into `.claude/docs/framework-overview.md` § Verification (after line 498, before `## One-Liner Summary` at line 502).
- Refine the `.claude/docs/reference-index.md` § Workflow table: insert one new row for `test-satellite-network-blueprint.ts` immediately after the `contracts-verify.ts` row at line 168, following the same three-column shape, naming the new fixture path under its `Related Docs` column. Do not invent a separate top-level `.spec/` fixtures table. Preserve alphabetical ordering within the workflow-scripts subgroup.
- Delete `issues/satellite-network/` (no-op on the current working tree; `git rm -rf` covers any tracked residue).
- Phase Contracts refresh: `.claude/workspaces/seo/blueprints/satellite-network.md` is the affected blueprint surface; the row is blocking once this issue relocates the fixture source and clears the framework-wide `test:satellite-network-blueprint` ENOENT.

## Non-Goals

- No edits to the four workflow skills (`consult-issue`, `implement-issue`, `check-issue`, `merge-issue`).
- No change to the 9-row registry content; only its file home moves.
- No new registry-loader abstraction or shared scanner across scripts.
- No reshuffling of `framework:verify` ordering or `package.json` script wiring beyond what the relocation strictly requires.
- No restoration of `issues/satellite-network/` in any form.
- No new `fixtures/` convention under `.claude/workflow/scripts/` or `.claude/workspaces/seo/satellite-network/`.
- No new principles doc for the data-provenance rule; the two existing Verification surfaces are sufficient.
- No mandatory `git add` / `git commit` procedure inside `tamdoma-implement-issue` unless the operator or workflow explicitly asks. The atomic change-set is a verification invariant on the merged result, not a forced commit script.

## Deliverables

- New tracked file: `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`, containing the byte-identical 9-row registry table.
- Patched `.claude/workflow/scripts/test-satellite-network-blueprint.ts` with the new `parseRegistryRows()` read path, the three-check `validateNoParallelArtifacts()`, and the local manual recursive walker.
- Updated `.claude/docs/architecture.md` § Verification with the data-provenance paragraph.
- Updated `.claude/docs/framework-overview.md` § Verification with the mirrored paragraph.
- Updated `.claude/docs/reference-index.md` § Workflow with the new `test-satellite-network-blueprint.ts` row.
- `issues/satellite-network/` absent from the resulting tree (working-tree no-op if already absent; `git rm -rf` covers any tracked residue).
- Green `bun run contracts:verify`, `bun run framework:verify`, `bun run test:satellite-network-blueprint`, and `bun run hooks:typecheck` after the change.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Recovery-source drift.** The most recent canonical 9-row registry markdown lives in git history. `76db95e4` is a deletion commit (`git show 76db95e4 --name-status` confirms `D issues/satellite-network/06-integration/.../planning/plan.md`), so `76db95e4^` is the latest tree state holding the canonical content. Earlier resurrection points (`56a16ee2`, `6785248b`, `e29819af`, `febfa694`, `520713ff`) may differ in row text if any rebuttal-driven edit landed between revivals. Mitigation: primary recovery from `76db95e4^`; diff the table region against `56a16ee2:.../plan.md` as a content-equivalence check; if they diverge, prefer `76db95e4^` (the later canonical tree). Both consultants independently confirmed the nine-row count and the header line at `76db95e4^`, so this risk is residual rather than active.
- **Sequencing risk.** Landing the relocation without the deletion leaves the resurrection vulnerability open; landing the deletion without the relocation breaks `framework:verify`. Mitigation: both changes ship as one atomic change-set on the merged tree.
- **Guard scope risk.** A too-narrow guard (slug-pinned to `satellite-network`) misses future recurrences under a different slug; a too-broad guard (bare header-equality) false-positives on legitimate provenance documentation that quotes the header (most immediately the imported seed report at `issues/P-draft-test-script-issue-coupling.md`). Mitigation: header-plus-separator content-shape match is slug-free and catches the canonical registry shape without flagging header-only citations. The third regression probe in `## Ordered Execution Structure` step 10 pins this false-positive guard.
- **`contracts:verify` ordering.** `bun run framework:verify` chains `bun run contracts:verify` before `bun run test:satellite-network-blueprint`. The Phase Contracts row at `.claude/workspaces/seo/blueprints/satellite-network.md` must already name `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (literals constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`). Mitigation: verify `bun run contracts:verify` is green before treating `framework:verify` as the final probe.
- **Doc-paragraph mirror drift.** The same data-provenance sentence lands in two doc surfaces. Future edits to one may not propagate to the other. Mitigation: keep the sentence short and identical; a future maintainer can grep `must not source canonical data from` across `.claude/docs/` to find both sites.
- **`readdirSync` runtime-shim portability.** Node added the `parentPath` property to `Dirent` in version 20.12 and earlier versions exposed it as `path`. Rather than write a `parentPath ?? path` bridge against an unknown-shape `Dirent` API, the guard helper uses a small explicit recursive walker that only inspects `entry.name` and joins it onto a known-good directory string. This keeps the helper deterministic and easy to typecheck independent of `Dirent` path metadata.
- **Atomic change-set vs. mandatory commit procedure.** The single-change-set invariant exists so `framework:verify` is never observed red between intermediate states on the merged tree. It is a verification requirement on the merged result, not a mandatory `git add` + commit script for `tamdoma-implement-issue` to invoke unless the operator/workflow explicitly asks. Mitigation: the regression checklist and rollout notes name the atomic invariant rather than a forced commit procedure.

## Ordered Execution Structure

1. **Recover the canonical registry markdown.** Run `git show "76db95e4^:issues/satellite-network/06-integration/P-draft-satellite-network-blueprint-orc/planning/plan.md"`. Extract the exact header line `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |`, the matching `| --- | --- | --- | --- | --- | --- |` separator row, and the nine numbered data rows. Drop the surrounding planning prose. Confirm `grep -cE '^\| [0-9] \|'` against the recovered block returns `9`. Diff the table region against `56a16ee2:.../plan.md` as a byte-equivalence check; if they diverge in row text, keep `76db95e4^` as the canonical source.
2. **Place the recovered fixture.** Write the extracted block to `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`. Optionally prefix with an ASCII heading `# Coordination Ask Registry - satellite-network blueprint` and one blank line; otherwise write the table-only content. Use LF line endings to match the rest of the `.spec/` fixture directory. The script tolerates both LF and CRLF via `/\r?\n/`, so this choice is a `git diff` reviewability preference rather than a correctness requirement.
3. **Patch `parseRegistryRows()`.** In `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, replace lines 250-254 (the `readdirSync(...).find(...)` discovery and the `if (!issueRoot) throw` branch) with a direct `readText(join('.spec', 'workspaces', 'seo', 'fixtures', 'satellite-network', 'blueprint-integration-fixture', 'coordination-ask-registry.md'))`. Preserve lines 256-275 byte-identical — the header-equality check, the malformed-row regex, the `split('|').slice(1, -1)` cell extraction, and the five `RegistryRow` field assignments stay exactly as-is. The thrown-error message at line 257 already names `registryPath`, which now points at the new home — no message-format change needed.
4. **Extend `validateNoParallelArtifacts()`.** Replace lines 244-248 with a three-check version that keeps the `.claude/commands` and JSON-twin checks and adds a header-plus-separator scan under `issues/`. Add module-scope constants `REGISTRY_HEADER_LINE = '| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |'` and `REGISTRY_SEPARATOR_PATTERN = /^\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|$/`. Add a small local recursive walker that reads directory entries via `readdirSync(directory, { withFileTypes: true })`, recurses on `entry.isDirectory()` with `join(directory, entry.name)`, and accumulates `.md` file paths the same way. The walker is local to this file — no export, no shared utility. The guard returns the offending markdown path in the `assertResult` detail string for operator diagnostics, and early-returns when `existsSync('issues')` is false (keeps the guard a no-op for repos that have already deleted the issues working surface).
5. **Update `.claude/docs/architecture.md` § Verification.** Add one paragraph after line 138 (the line beginning `The browser lane is separate because...`), before `## Next Steps` at line 140: "Scripts wired into `bun run framework:verify` must not source canonical data from `issues/`. Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths; `issues/` is the working surface of the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skill lifecycle and is licensed to mutate or delete its own folders."
6. **Mirror into `.claude/docs/framework-overview.md` § Verification.** Add the same paragraph verbatim after line 498, before `## One-Liner Summary` at line 502.
7. **Refine `.claude/docs/reference-index.md`.** Insert one new row in the § Workflow table immediately after the `contracts-verify.ts` row at line 168, following the same three-column shape. The row names `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, describes its purpose (verifying satellite-network blueprint phase manifest, handoff lock, PBN skills and aliases, parallel-artifact absence, Coordination Ask Registry probes, fixture shape, behavior walk, debounce, and canonical-hash semantics for `framework:verify`), and lists `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`, `.claude/docs/architecture.md`, and `.claude/workflow/orchestrator/verification.md` under `Related Docs`.
8. **Terminate the resurrection cycle.** Run `git rm -rf issues/satellite-network/` if any files remain tracked (no-op on the current working tree; the folder is already absent on this branch).
9. **Verify atomically.** Run `bun run contracts:verify` first and confirm clean — this is the chained pre-flight step inside `framework:verify` and a Phase Contracts row drift would surface here rather than inside the satellite-network verifier. Then run `bun run framework:verify` end-to-end and confirm every result line is `PASS`. Expected detail strings: `no-parallel-command-or-registry: commands=false registry_json=false registry_md_in_issues=none`; `coordination-registry-probes: 9 rows; unhonored=`. Run `bun run test:satellite-network-blueprint` standalone to confirm the script passes outside the `framework:verify` chain. Run `bun run hooks:typecheck` to confirm the script edits compile under the TypeScript strict bar.
10. **Run regression probes.** Run three guard-firing probes in sequence:
    - Touch `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` with `{}`. Run the script. Expect `FAIL no-parallel-command-or-registry` with `registry_json=true`. Delete the file.
    - Write `issues/probe/with-table.md` containing the header line followed immediately by the matching separator row. Run the script. Expect `FAIL no-parallel-command-or-registry` with `registry_md_in_issues=issues/probe/with-table.md` (or platform path equivalent). Delete the file.
    - Write `issues/probe/header-only.md` containing only the header line followed by prose (no separator row). Run the script. Expect `PASS no-parallel-command-or-registry`. Delete the file.
11. **Atomic change-set assertion.** Confirm the resulting change-set, applied together, contains: one added `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`, four modified files (the script and the three docs), and one removed `issues/satellite-network/` tree (working-tree no-op on this branch). The implementer is not required to invoke `git add` or `git commit` here; the assertion is that the merged result, when committed by the workflow, fits in one atomic change-set so `framework:verify` is never observed red between intermediate states.

## Review Addendum

- Last review date: 2026-05-22
- Checked by agent: Claude (independent re-check, confirms prior Codex pass)
- Checker LLM: Claude Opus 4.7
- Issue state: D-merge-decouple-verify-issues
- Summary: Independent unbiased re-check against the canonical worktree state confirms the implementation satisfies the synthesized contract. `bun run framework:verify` is green end-to-end, including `no-parallel-command-or-registry: commands=false registry_json=false registry_md_in_issues=none` and `coordination-registry-probes: 9 rows; unhonored=`. `bun run hooks:typecheck` is clean. `parseRegistryRows()` reads from `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`; the production read path no longer references `issues/` (the only remaining `issues` literal is the guard's intentional scan target). `validateNoParallelArtifacts()` carries the header-plus-separator scan via `findRegistryHeaderInIssues()` with a small local recursive walker — matches the brief's Fork B resolution. Data-provenance paragraph is mirrored verbatim in `architecture.md:140` and `framework-overview.md:500`; `reference-index.md` § Workflow lists the new fixture row after `contracts-verify.ts`. The fixture file is tracked at the planned path. No new contract findings. State drift reconciled: main checkout advanced from `C-ready-` to `D-merge-` to match this canonical worktree.

### Fix Checklist
- [x] No contract fixes required; issue is merge-ready.

## Regression Checklist

- [ ] `bun run contracts:verify` — green (pre-flight inside `framework:verify`; Phase Contracts row literals confirmed).
- [ ] `bun run framework:verify` — green with `issues/satellite-network/` absent.
- [ ] `bun run test:satellite-network-blueprint` — green standalone.
- [ ] `bun run hooks:typecheck` — green.
- [ ] JSON-twin guard still fires when `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` is temporarily written.
- [ ] Extended guard fires when a registry-header-bearing markdown file with the separator row is temporarily written under `issues/`.
- [ ] Extended guard does NOT fire on header-only markdown under `issues/` (preserves provenance citations such as the imported seed report at `issues/P-draft-test-script-issue-coupling.md`).
- [ ] The production registry read path in `parseRegistryRows()` no longer references `issues/`. The new guard helper's literal `'issues'` directory argument is expected and correct; the contract is "no production registry read path references `issues/`", not a file-wide grep.
- [ ] `git ls-files` shows `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` tracked.
- [ ] `.claude/docs/reference-index.md` § Workflow lists the new fixture path under the `test-satellite-network-blueprint.ts` row.
- [ ] Phase Contracts row literals remain present in this implementation brief: `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, framework-wide lane `framework:verify satellite-network blueprint fixture lane`, meta-skill upkeep gate `meta-update-skill-subroutines`.

## Rollout Notes

- The relocation, guard extension, doc updates, reference-index update, and `issues/satellite-network/` deletion form one atomic change-set on the merged tree. The workflow commits them together so `framework:verify` is never observed broken between intermediate states. The implementer is not required to run `git add` or `git commit` themselves unless the operator/workflow explicitly asks.
- If the worktree workflow is used, sync the merged state back to `main` per the issue-state sync rule before declaring done.

## Done Means

- `bun run framework:verify` passes with `issues/satellite-network/` absent from the repo.
- `parseRegistryRows()` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` no longer references `issues/` in any code path. The new `findRegistryHeaderInIssues()` walker's literal `'issues'` argument is expected and correct.
- `validateNoParallelArtifacts()` fails fast when any markdown file under `issues/` contains the exact registry header row immediately followed by the matching pipe-aligned separator row; it does NOT fail on header-only citations.
- `.claude/docs/architecture.md` and `.claude/docs/framework-overview.md` both document the data-provenance rule.
- The 9-row Coordination Ask Registry content is byte-identical at `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`.
- `.claude/docs/reference-index.md` lists the new fixture path under the `test-satellite-network-blueprint.ts` row.
- The resurrection loop is mechanically impossible: the canonical source-of-truth lives outside `issues/` and the guard blocks any silent re-canonicalization under `issues/`.
- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/seo/blueprints/satellite-network.md`, `framework:verify` satellite-network blueprint fixture lane, `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Addendum Log

- 2026-05-20 — Implementation brief scaffolded during issue creation from portable seed import. Carried "Inherits from `planning/plan.md`" placeholders pending planning synthesis.
- 2026-05-22 — Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-22 — Implementation synthesis pass. Collapsed scaffold placeholders into concrete inherited content from `planning/plan.md` § User Intent Snapshot, § Scope, § Deliverables, § Non-Goals, and § Done Means. Resolved four implementation-level forks between the two consultant positions: Fork A (recovery commit) → `76db95e4^` primary with a `56a16ee2` content-equivalence check (Claude's evidence prevailed: `git show 76db95e4 --name-status` confirms it is a deletion, so `76db95e4^` holds the latest canonical tree); Fork B (issue-scan walker) → small manual recursive walker (Codex's local-explicit form, not Claude's `readdirSync(..., { recursive: true })` + `parentPath ?? path` shim); Fork C (fixture heading) → ASCII hyphen, not em dash, or omit heading entirely (Codex's ASCII preference); Fork D (commit/staging language) → atomic change-set as a verification invariant on the merged tree, not a mandatory `git add`/commit procedure (Codex's softening). Pinned three Codex refinements that both consultants converged on after rebuttal: scaffold-placeholder collapse before execution, "no production registry read path references `issues/`" phrasing on the regression check, and explicit `bun run contracts:verify` pre-flight as the first verification step.
- 2026-05-22 — Review cycle by Codex / Codex (GPT-5). Checked the implemented change against this implementation plan, the framework docs index, validation/framework vocabulary anchors, and the live verification surfaces. No contract fixes required; issue advanced to `D-merge-decouple-verify-issues`.

- 2026-05-22 — Independent re-check by Claude Opus 4.7. Reran `bun run framework:verify`, `bun run hooks:typecheck`, and the post-patch grep audit against `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. All green; no new findings. Confirmed prior Codex merge-ready verdict. Reconciled state drift by advancing the main checkout from `C-ready-decouple-verify-issues/` to `D-merge-decouple-verify-issues/`; both checkouts now agree at `D-merge-`. Main checkout's `implementation/plan.md` content remains the pre-synthesis scaffold and will be brought into line by `tamdoma-merge-issue` when it folds the worktree's canonical brief back into the merged result.

## Framework Anchors

### Skills

_None directly consulted; defect is verification-script-localized._

### Documentation

- `.claude/docs/architecture.md` — Verification section (target of the new data-provenance paragraph; insertion point after line 138, before `## Next Steps` at line 140).
- `.claude/docs/framework-overview.md` — Verification section (target of the mirror paragraph; insertion point after line 498, before `## One-Liner Summary` at line 502).
- `.claude/docs/reference-index.md` — § Workflow (target of the new `test-satellite-network-blueprint.ts` row; insertion point after the `contracts-verify.ts` row at line 168).

### Workflow

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — primary edit target. Live `parseRegistryRows()` at lines 250-275; `validateNoParallelArtifacts()` at lines 244-248; `readdirSync` import at line 3 stays because `validateFixture()` at line 356 uses it for the `stubs` directory.
- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX` constrains the Phase Contracts row literals; `bun run contracts:verify` is the chained pre-flight inside `framework:verify`.

### Principles

_None directly consulted._

### Root Artifacts

- `package.json` — confirmed no script-wiring change required; `framework:verify` (line 28) and `test:satellite-network-blueprint` (line 47) stay as-is.

## Doc/Code Tensions

_Inherited from `planning/plan.md` and resolved by this implementation brief. Three tensions are recorded there: (1) the three-zone model omits `issues/` but the live script treats it as canonical input — resolved by the relocation; (2) `architecture.md` § Verification names `framework:verify` but states no data-provenance constraint for chained scripts — resolved by the new paragraph; (3) `validateNoParallelArtifacts()` already guards a JSON twin but not the markdown-in-`issues/` form — resolved by the extended guard. No new tensions surfaced during the implementation grounding pass._
