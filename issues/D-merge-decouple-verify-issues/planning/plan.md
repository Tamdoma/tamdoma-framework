# Planning Plan — Decouple Verify From Issues

## User Intent Snapshot

- **Requested change.** Stop `framework:verify` from depending on any content under `issues/`. Relocate the Coordination Ask Registry data table that `test-satellite-network-blueprint.ts` currently consumes out of `issues/satellite-network/06-integration/<P-draft-...>-satellite-network-blueprint-orc/planning/plan.md` into a durable framework-owned path, update the script to read from the new path, harden a guard so the old home cannot silently reactivate, document the data-provenance contract, and delete the lingering `issues/satellite-network/` folder so the resurrection cycle ends.
- **Outcome sought.** Any deletion of `issues/satellite-network/` (or any other issue root) leaves `framework:verify` green. Verification fixtures source from durable, documented framework-owned paths instead of the workflow-skill lifecycle home.
- **Why this matters now.** The folder has been deleted and re-committed across at least four commits (`140524d7`, `24dc23d3`, `6785248b`, `56a16ee2`) because each verification failure forces a restore. The restored `plan.md` even self-describes as "a restored source-of-truth issue artifact" — the folder has silently become permanent test-input infrastructure with no documented home and no guard. Live filesystem check confirms `issues/satellite-network/` is currently absent again, so `framework:verify` is broken on `main` until this lands.
- **Constraints and exclusions.** Do not change the 9-row Coordination Ask Registry content. Do not modify `consult-issue`, `implement-issue`, `check-issue`, or `merge-issue` skills. Do not migrate other content out of `issues/satellite-network/` into a new home in this change — if other test-input infrastructure lives there it is a separate seed. Do not weaken or remove the existing `validateNoParallelArtifacts()` JSON-twin check; extend it. Do not introduce a new "registry loader" abstraction; a direct `readText` of a fixed path is sufficient because the script is the only consumer. Do not change `package.json` wiring beyond what the relocation strictly requires.
- **Decision trigger.** Planning synthesis is complete. Both consultants converged through two rebuttal rounds on the new home, the guard semantics, and the architecture-doc rule wording. The phase is execution-ready pending user approval to advance to implementation drafting.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. This issue clears the framework's pre-existing `test:satellite-network-blueprint` ENOENT and binds `.claude/workspaces/seo/blueprints/satellite-network.md` to `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, and evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts` for `framework:verify` satellite-network blueprint fixture lane. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

- Pick a stable framework-owned home for the Coordination Ask Registry table.
- Move the markdown registry verbatim to that home.
- Replace the `readdirSync(...).find(...)` discovery in `parseRegistryRows()` with a direct `readText` of the fixed path, preserving header-row assertion and malformed-row error semantics.
- Extend `validateNoParallelArtifacts()` to also forbid any canonical registry artifact under `issues/satellite-network/`.
- Add one durable rule to `.claude/docs/architecture.md` § Verification (and to `.claude/docs/framework-overview.md` § Verification when that surface exists) stating that scripts wired into `framework:verify` MUST NOT source canonical data from `issues/`.
- Delete `issues/satellite-network/` in the same change so the resurrection chain ends with a green `framework:verify`.
- Update `.claude/docs/reference-index.md` if a new tracked fixture path is introduced.

- Phase Contracts refresh: `.claude/workspaces/seo/blueprints/satellite-network.md` is the affected blueprint surface; the row is blocking once this issue relocates the fixture source and clears the framework-wide `test:satellite-network-blueprint` ENOENT.

## Non-Goals

- No edits to the four workflow skills (`consult-issue`, `implement-issue`, `check-issue`, `merge-issue`).
- No change to the registry table content; only its file home moves.
- No change to other satellite-network fixtures already correctly placed under `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` or to `.spec/orchestrator/handoffs/satellite-network-blueprint-handoff.json`.
- No new "registry loader" abstraction or shared helper.
- No reshuffling of `framework:verify` ordering beyond what the relocation requires.

## Deliverables

- New markdown file at the chosen framework-owned home, byte-identical to the previously canonical 9-row registry.
- Patched `.claude/workflow/scripts/test-satellite-network-blueprint.ts` with `parseRegistryRows()` reading from the new fixed path and `validateNoParallelArtifacts()` extended to cover the `issues/` reactivation path.
- `.claude/docs/architecture.md` § Verification updated with the data-provenance rule.
- `.claude/docs/framework-overview.md` updated to mirror the rule if its Verification surface exists.
- `.claude/docs/reference-index.md` updated to register the new fixture path under the appropriate section.
- `issues/satellite-network/` deleted from the repo in the same commit.
- Green `bun run framework:verify` with `issues/satellite-network/` absent.

## Inputs Reviewed

- `issues/P-draft-test-script-issue-coupling.md` — portable seed report (imported as the source of this plan).
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — live `parseRegistryRows()` (lines 250-276) and `validateNoParallelArtifacts()` (lines 244-248).
- `package.json` — `framework:verify` wiring (line 28) and `test:satellite-network-blueprint` registration (line 47).
- `.claude/docs/architecture.md` — Core Layout (lines 7-24), Ownership Model (lines 26-34), Verification (lines 132-138).
- `.claude/docs/framework-overview.md` — three-zone model (`.claude/`, `.spec/`, root output) and execution hierarchy.
- `.claude/docs/reference-index.md` — confirmed `issues/` is not enumerated as a framework runtime data zone.
- `.gitignore` — `.spec/` is gitignored at root but specific `.spec/` paths are tracked via un-ignore patterns.
- `git ls-files .spec/` — confirmed `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` IS tracked and IS the existing home for fixtures consumed by `test-satellite-network-blueprint.ts` (lines 16-20 of the script import five stubs and two network-config JSON files from that directory).
- Live filesystem — `issues/satellite-network/` is currently absent; `framework:verify` is broken on `main` right now.
- Git history — commits `140524d7`, `24dc23d3`, `6785248b`, `56a16ee2`, `76db95e4` show the resurrection-deletion pattern.

## Findings

- **The defect is fully framework-owned.** The two files that need to change (`test-satellite-network-blueprint.ts` and `architecture.md`) sit under `.claude/`. No consumer-project surface is involved.
- **The architecture doc treats `issues/` as outside the framework's runtime data zones.** The three zones documented in `framework-overview.md` and `architecture.md` are `.claude/` (framework software), `.spec/` (root-owned mutable runtime state), and root output folders. `issues/` is the working surface of the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` skill family — explicitly licensed to mutate and delete its own folders via the `P-draft → P-synth → I-draft → I-synth → I-ready → C-ready → C-fix → D-merge` lifecycle and the `merge-issue` cleanup pass.
- **An existing fixture home is already tracked for this exact script.** The script at lines 16-20 imports five stubs and two network-config JSON files from `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`. Despite `.gitignore` listing `.spec/`, `git ls-files .spec/` confirms that directory is tracked. This is the natural canonical home for the registry markdown: same script, same fixture root, same naming convention (`blueprint-integration-fixture`), zero new pattern introduced.
- **The seed's two recommended candidates each introduce a parallel pattern.** Option A in the seed (`.claude/workflow/scripts/fixtures/...`) would create a new `fixtures/` subtree under `workflow/scripts/` where none exists today. Option B (`.claude/workspaces/seo/satellite-network/fixtures/...`) would create a new `fixtures/` sibling alongside the existing `examples/`, `lib/`, `schemas/`, `scripts/`, and `per-site-template/` subfolders of the workspace package — a parallel pattern alongside the already-tracked `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`. Both options also separate the registry markdown from the JSON/TS fixtures it sits next to in test purpose.
- **The parallel guard is already aimed at the right canonical home.** `validateNoParallelArtifacts()` forbids the JSON twin at `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` — signalling the framework intends ONE canonical home and that the markdown-vs-JSON ambiguity was already on the radar. The guard simply does not yet cover the markdown-in-`issues/` form, which is the form that turned out to be canonical in practice.
- **Sequencing matters.** If the relocation lands without deleting `issues/satellite-network/`, the next `merge-issue` cleanup or human deletion will leave the verification path silently still resolving past the old home (since the new code reads only the new path). But if the deletion lands without the relocation, the build stays broken. They must land together.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. This issue clears the framework's pre-existing `test:satellite-network-blueprint` ENOENT and binds `.claude/workspaces/seo/blueprints/satellite-network.md` to `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, and evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts` for `framework:verify` satellite-network blueprint fixture lane. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Judge Synthesis

Both consultants converged across two rebuttal rounds. No real forks remain.

**Fork 1 — registry home (resolved: Option C).** Both consultants independently picked `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` from the same evidence: the script at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:16-20` already imports five TypeScript stubs and two JSON fixtures from that exact directory, `git ls-files` confirms the path is tracked despite the repo-level `.spec/` ignore, and the architecture doc designates `.spec/` as a documented runtime zone while leaving `issues/` out. Options A (`.claude/workflow/scripts/fixtures/...`) and B (`.claude/workspaces/seo/satellite-network/fixtures/...`) both invent a new `fixtures/` convention next to existing tracked fixture paths and separate the registry markdown from the JSON/TS fixtures it sits next to in test purpose. Settled.

**Fork 2 — guard shape (resolved: header-plus-separator scan under `issues/`).** Codex's first-round position called for an exact registry-table-header scan under `issues/`. Claude's first-round rebuttal observed that a bare header-line equality scan would false-positive on legitimate provenance documentation that quotes the header (most immediately, the imported seed report at `issues/P-draft-test-script-issue-coupling.md`) and proposed two refinements: skip fenced/indented code blocks, or require header-plus-separator. Codex's second-round rebuttal explicitly adopted the header-plus-separator refinement as smaller and more deterministic than tracking fenced-code state. The guard is therefore: walk all `*.md` files under `issues/` when the directory exists; fail when any file contains the exact registry header row followed immediately by the matching pipe-aligned separator row. The helper stays local to `.claude/workflow/scripts/test-satellite-network-blueprint.ts`; no shared loader. Settled.

**Fork 3 — architecture-doc rule (resolved: Option A plus framework-overview mirror).** Both consultants converged on the narrow rule in `.claude/docs/architecture.md` § Verification mirrored to `.claude/docs/framework-overview.md` § Verification (which already has a `## Verification` heading describing `framework:verify` as the Phase Contracts verification surface), rejecting Option B's broader-zone wording as overreach and Option C's third surface (a new principles doc) as unnecessary process surface for a single concrete invariant. Settled.

**Implementation details pinned by the rebuttal rounds.**

- `readdirSync` import stays. `validateFixture()` also calls `readdirSync` against the `stubs` directory, so the import survives the relocation. The implementation grep is a verification step, not a guaranteed removal.
- Reference-index placement: refine the existing `.claude/workflow/scripts/` row (or the row for `test-satellite-network-blueprint.ts`) to name the new fixture in its purpose or related-doc context. No new primary-row convention for `.spec/` fixtures.

## Decision

- **Registry home.** `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`. Byte-identical to the previously canonical 9-row registry.
- **Script change.** `parseRegistryRows()` reads the fixed path via `readText`. Header-row detection and malformed-row regex assertion are preserved exactly, including their error messages. `readdirSync` import stays because `validateFixture()` uses it for the `stubs` directory.
- **Guard.** `validateNoParallelArtifacts()` keeps the existing `.claude/commands` and JSON-twin checks and adds a header-plus-separator scan under `issues/**/*.md` that reports the offending markdown path on failure.
- **Docs.** One narrow data-provenance paragraph added to `.claude/docs/architecture.md` § Verification: "Scripts wired into `bun run framework:verify` must not source canonical data from `issues/`. Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths." Mirror the same sentence under `.claude/docs/framework-overview.md` § Verification. `.claude/docs/reference-index.md` refines the existing `.claude/workflow/scripts/` row (or the row for `test-satellite-network-blueprint.ts`) to name the new fixture in its purpose or related-doc context. No new principles doc.
- **Resurrection cycle.** `issues/satellite-network/` deleted in the same commit; verification stays green because the canonical source-of-truth lives outside `issues/` and the guard blocks any silent re-canonicalization under `issues/`.
- **Phase Contracts row.** Binds `.claude/workspaces/seo/blueprints/satellite-network.md` to `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, framework-wide lane `framework:verify satellite-network blueprint fixture lane`, meta-skill upkeep gate `meta-update-skill-subroutines`. The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`.

The phase is execution-ready. Pending user approval to advance the issue root from `P-synth` to `I-draft`.

## Detailed Checklist

### Workstream 1 — Locate and relocate the registry content

- [ ] Recover the byte-identical 9-row registry markdown from the most recent canonical commit that still has it (candidates: `56a16ee2`, `6785248b`, or wherever the resurrected `planning/plan.md` last lived). Preserve the header row `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |` exactly.
- [ ] Confirm the recovered markdown contains all nine rows referenced by `parseRegistryRows()` consumers (rows 1-9 each tested in `validateCoordinationRegistry()` switch arms).
- [ ] Write the recovered markdown to `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`.
- [ ] Add a short header comment line above the table (e.g. `# Coordination Ask Registry — satellite-network blueprint`) only if the header does not already exist in the recovered content; do not change row data.

### Workstream 2 — Update the verification script

- [ ] In `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, replace the `readdirSync(...).find(...)` discovery in `parseRegistryRows()` (lines 250-254) with a direct `readText` of the chosen fixed path.
- [ ] Preserve the existing header-row detection (line 256) and the malformed-row regex assertion (lines 262-264) — including their error messages.
- [ ] Confirm the function still returns nine `RegistryRow` objects with the same field shape consumed by `validateCoordinationRegistry()`.
- [ ] Grep `readdirSync` usages inside the file before deciding on import removal. `validateFixture()` also calls `readdirSync` against the `stubs` directory, so the import is expected to stay; only remove it if no other call site survives the patch.
- [ ] Extend `validateNoParallelArtifacts()` (lines 244-248) with a header-plus-separator scan under `issues/`: walk all `*.md` files when the `issues/` directory exists, and fail if any file contains the exact registry header row `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |` immediately followed by the matching pipe-aligned separator row (`| --- | --- | --- | --- | --- | --- |` with whitespace tolerance). Report the offending markdown path in the failure detail. Keep the helper local to this script; do not introduce a shared registry loader or reusable scanner abstraction.

### Workstream 3 — Document the contract

- [ ] Add one paragraph to `.claude/docs/architecture.md` § Verification with the data-provenance rule: "Scripts wired into `bun run framework:verify` must not source canonical data from `issues/`. Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths."
- [ ] Mirror the same sentence under `.claude/docs/framework-overview.md` § Verification (the surface already exists and already describes `framework:verify` as the Phase Contracts verification entry point).
- [ ] Update `.claude/docs/reference-index.md`: refine the existing `.claude/workflow/scripts/` row (or the row for `test-satellite-network-blueprint.ts`) to name the new fixture `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` in its purpose or related-doc context. Do not invent a primary-row convention for `.spec/` fixtures.

### Workstream 4 — Terminate the resurrection cycle

- [ ] In the same commit as the relocation, run `git rm -rf issues/satellite-network/` if any files remain tracked; if the folder is already absent (current state), this step is a no-op.
- [ ] Confirm `git status` shows no `issues/satellite-network/` directory.
- [ ] Run `bun run framework:verify` end-to-end and confirm it passes.
- [ ] Run `bun run test:satellite-network-blueprint` standalone to confirm the relocated registry is honored.

### Workstream 5 — Regression and verification

- [ ] Verify the existing JSON-twin guard still fires by temporarily writing `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` and running the script.
- [ ] Verify the new extended guard fires by temporarily creating `issues/<slug>/foo.md` containing the registry header row immediately followed by the matching pipe-aligned separator row; confirm the failure detail names that path.
- [ ] Verify the new guard does NOT fire when a markdown file under `issues/` contains the header row alone without an adjacent separator (legitimate provenance documentation, e.g. the imported seed report).
- [ ] Confirm `parseRegistryRows()` no longer references `issues/` in any code path (grep `issues/` inside the script source after the patch).
- [ ] Confirm `bun run hooks:typecheck` passes after the script edits.
- [ ] Confirm the new fixture file's path appears in `git ls-files`.

## Acceptance Criteria

- `bun run framework:verify` passes with `issues/satellite-network/` absent from the repo.
- `git rm -rf issues/satellite-network/` followed by `bun run framework:verify` produces no error (idempotent — the deletion is already in the change).
- `parseRegistryRows()` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` no longer references `issues/` in any code path.
- `validateNoParallelArtifacts()` (or an equivalently-named guard in the same file) fails fast when any markdown file under `issues/` contains the exact registry header row immediately followed by the matching pipe-aligned separator row; it does NOT fail on header-only provenance citations without an adjacent separator.
- `.claude/docs/architecture.md` documents the rule that verification scripts must not source canonical data from `issues/`, and the framework-overview or verification reference surface reflects the same rule.
- The 9-row Coordination Ask Registry content (header `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |` and all row data) is byte-identical at the new path.
- `.claude/docs/reference-index.md` lists the new fixture path.

- Phase Contracts refresh acceptance: `bun run framework:verify` no longer fails on the pre-existing `test:satellite-network-blueprint` ENOENT, and the blocking row names `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

## Done Means

- The framework verification lane sources every fixture from a documented framework-owned zone.
- The resurrection loop is mechanically impossible because the only canonical source-of-truth path lives outside `issues/` and the guard blocks any silent re-canonicalization under `issues/`.
- A future operator who deletes any folder under `issues/` cannot break `framework:verify` by doing so.
- The architecture doc records the contract that prevents a recurrence.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/seo/blueprints/satellite-network.md`, `framework:verify` satellite-network blueprint fixture lane, `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

_None directly consulted; this is a verification-script / data-home defect, not a skill-contract defect._

### Documentation

- `.claude/docs/reference-index.md` — confirmed `issues/` is not registered as a framework runtime data zone in any section.
- `.claude/docs/framework-overview.md` — confirmed the three documented zones (`.claude/`, `.spec/`, root output) and that `issues/` is not one of them.
- `.claude/docs/architecture.md` — Core Layout (lines 7-24), Ownership Model (lines 26-34), Verification (lines 132-138). Verification section names `bun run framework:verify` as the deterministic entry point but does not state any data-provenance constraint for chained scripts.

### Workflow

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — live evidence at lines 244-276 (`validateNoParallelArtifacts()`, `parseRegistryRows()`, and `validateCoordinationRegistry()`).

### Principles

_None directly consulted._

### Root Artifacts

- `package.json` — script wiring at line 28 (`framework:verify`) and line 47 (`test:satellite-network-blueprint`).
- `.gitignore` — `.spec/` is listed but specific `.spec/` paths are tracked via un-ignore patterns; `git ls-files .spec/` was used to confirm tracking.

## Doc/Code Tensions

- `.claude/docs/architecture.md` Core Layout (lines 7-24) and Ownership Model (lines 26-34) enumerate three framework runtime zones (`.claude/`, `.spec/`, root output folders) and explicitly omit `issues/`. Live code at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:250-254` nevertheless reads `issues/satellite-network/06-integration/.../planning/plan.md` as the canonical Coordination Ask Registry source. The architecture doc treats `issues/` as outside framework ownership; the verification lane treats it as permanent framework-owned data. Resolution direction recorded in `## Decision Framing` Fork 1 and the `## Detailed Checklist` Workstream 1 above.
- `.claude/docs/architecture.md` § Verification names `bun run framework:verify` as the deterministic entry point but states no data-provenance constraint for the scripts it chains. The implicit contract is honored by every other verification script in `package.json:8-28` (which read from `.claude/skills/*/test/`, `.claude/hooks/tests/`, and `.claude/skills/_shared/libraries/*/scripts/`) except `test:satellite-network-blueprint`. Resolution direction recorded in `## Decision Framing` Fork 3 and `## Detailed Checklist` Workstream 3 above.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:244-248` (`validateNoParallelArtifacts()`) explicitly guards against the JSON twin at `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` — signalling the framework intends a single canonical home — yet leaves the markdown-in-`issues/` form (the one that actually became canonical) unguarded. Resolution direction recorded in `## Decision Framing` Fork 2 and `## Detailed Checklist` Workstream 2 above.

## Addendum Log

- 2026-05-20 — Imported from portable seed `issues/P-draft-test-script-issue-coupling.md` via `tamdoma-consult-issue`. Carried forward the seed's user-intent snapshot, observed symptom, expected behavior, violated framework intent, broken systemic contract, recommended direction, acceptance criteria, and constraints. Added the third home candidate (Option C under `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/`) discovered by inspecting live import paths in the test script and confirming with `git ls-files`.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

- 2026-05-22 — Planning synthesis pass. Combined both consultant first-round rebuttal addendums and second-round rebuttal addendums under `## Judge Synthesis` and finalized `## Decision`. All three forks resolved without operator escalation: Fork 1 = Option C (`.spec/` fixture root), Fork 2 = header-plus-separator scan under `issues/**/*.md`, Fork 3 = narrow `architecture.md` § Verification rule mirrored to `framework-overview.md` § Verification. Two implementation details pinned from the rebuttal rounds: `readdirSync` import stays because `validateFixture()` uses it; reference-index update refines the existing `.claude/workflow/scripts/` row rather than inventing a `.spec/` primary-row convention. Phase remains `P-synth` until the user approves the synthesized plan; next durable step is `P-synth -> I-draft`.

