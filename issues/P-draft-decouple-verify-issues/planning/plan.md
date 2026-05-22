# Planning Plan — Decouple Verify From Issues

## User Intent Snapshot

- **Requested change.** Stop `framework:verify` from depending on any content under `issues/`. Relocate the Coordination Ask Registry data table that `test-satellite-network-blueprint.ts` currently consumes out of `issues/satellite-network/06-integration/<P-draft-...>-satellite-network-blueprint-orc/planning/plan.md` into a durable framework-owned path, update the script to read from the new path, harden a guard so the old home cannot silently reactivate, document the data-provenance contract, and delete the lingering `issues/satellite-network/` folder so the resurrection cycle ends.
- **Outcome sought.** Any deletion of `issues/satellite-network/` (or any other issue root) leaves `framework:verify` green. Verification fixtures source from durable, documented framework-owned paths instead of the workflow-skill lifecycle home.
- **Why this matters now.** The folder has been deleted and re-committed across at least four commits (`140524d7`, `24dc23d3`, `6785248b`, `56a16ee2`) because each verification failure forces a restore. The restored `plan.md` even self-describes as "a restored source-of-truth issue artifact" — the folder has silently become permanent test-input infrastructure with no documented home and no guard. Live filesystem check confirms `issues/satellite-network/` is currently absent again, so `framework:verify` is broken on `main` until this lands.
- **Constraints and exclusions.** Do not change the 9-row Coordination Ask Registry content. Do not modify `consult-issue`, `implement-issue`, `check-issue`, or `merge-issue` skills. Do not migrate other content out of `issues/satellite-network/` into a new home in this change — if other test-input infrastructure lives there it is a separate seed. Do not weaken or remove the existing `validateNoParallelArtifacts()` JSON-twin check; extend it. Do not introduce a new "registry loader" abstraction; a direct `readText` of a fixed path is sufficient because the script is the only consumer. Do not change `package.json` wiring beyond what the relocation strictly requires.
- **Decision trigger.** Both consultants have written substantive independent positions and one rebuttal round each; the synthesizer has chosen a new home, the guard semantics, and the architecture-doc rule wording.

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

## Decision Framing

Three real forks the consultants must resolve:

1. **Which framework-owned home for the registry markdown?**
   - Option A — `.claude/workflow/scripts/fixtures/satellite-network-blueprint/coordination-ask-registry.md` (seed option 1; introduces a new `fixtures/` subtree under workflow scripts).
   - Option B — `.claude/workspaces/seo/satellite-network/fixtures/coordination-ask-registry.md` (seed option 2; introduces a new `fixtures/` subfolder in the workspace package alongside `examples/`, `lib/`, `schemas/`, etc.).
   - Option C — `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` (use the existing tracked fixture root that the same script already imports from; zero new pattern).

2. **How aggressive should the extended guard be?**
   - Option A — "issues/satellite-network/ must not exist at all" (simplest, but pins one slug).
   - Option B — "no markdown file under issues/satellite-network/** may contain the registry header row" (content-shape guard; allows the slug to exist for unrelated future work).
   - Option C — "the new canonical path must exist AND no registry-header-bearing markdown may live anywhere under issues/" (broad, covers any future issue-folder slug that might re-host the registry).

3. **How broad should the architecture-doc rule be?**
   - Option A — Narrow: "scripts wired into `framework:verify` MUST NOT source canonical data from `issues/`."
   - Option B — Broad: "framework verification scripts source canonical data only from documented framework-owned zones (`.claude/`, `.spec/`)."
   - Option C — Both: narrow rule in `architecture.md` § Verification, broad principle in a new verification-script principles doc.

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Detailed Checklist

### Workstream 1 — Locate and relocate the registry content

- [ ] Recover the byte-identical 9-row registry markdown from the most recent canonical commit that still has it (candidates: `56a16ee2`, `6785248b`, or wherever the resurrected `planning/plan.md` last lived). Preserve the header row `| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |` exactly.
- [ ] Confirm the recovered markdown contains all nine rows referenced by `parseRegistryRows()` consumers (rows 1-9 each tested in `validateCoordinationRegistry()` switch arms).
- [ ] Write the recovered markdown to the chosen home (synthesis decision pending; recommended: `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`).
- [ ] Add a short header comment line above the table (e.g. `# Coordination Ask Registry — satellite-network blueprint`) only if the header does not already exist in the recovered content; do not change row data.

### Workstream 2 — Update the verification script

- [ ] In `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, replace the `readdirSync(...).find(...)` discovery in `parseRegistryRows()` (lines 250-254) with a direct `readText` of the chosen fixed path.
- [ ] Preserve the existing header-row detection (line 256) and the malformed-row regex assertion (lines 262-264) — including their error messages.
- [ ] Confirm the function still returns nine `RegistryRow` objects with the same field shape consumed by `validateCoordinationRegistry()`.
- [ ] Remove any now-unused imports (likely `readdirSync` will stay because other call sites use it; verify).
- [ ] Extend `validateNoParallelArtifacts()` (lines 244-248) to also assert no registry-header-bearing markdown lives under `issues/satellite-network/`. Synthesis decision pending on exact shape (path-presence vs content-shape vs broad).

### Workstream 3 — Document the contract

- [ ] Add one paragraph to `.claude/docs/architecture.md` § Verification stating the data-provenance rule. Exact wording is a synthesis decision; recommended narrow form: "Scripts wired into `bun run framework:verify` must not source canonical data from `issues/`. Verification fixtures live under `.claude/` or under tracked `.spec/` fixture paths."
- [ ] If `.claude/docs/framework-overview.md` has a Verification section, mirror the rule there (currently the doc covers verification only obliquely; the architecture doc is the canonical Verification surface).
- [ ] Update `.claude/docs/reference-index.md` to register the new fixture file under the appropriate section (Shared or a workspace-specific entry).

### Workstream 4 — Terminate the resurrection cycle

- [ ] In the same commit as the relocation, run `git rm -rf issues/satellite-network/` if any files remain tracked; if the folder is already absent (current state), this step is a no-op.
- [ ] Confirm `git status` shows no `issues/satellite-network/` directory.
- [ ] Run `bun run framework:verify` end-to-end and confirm it passes.
- [ ] Run `bun run test:satellite-network-blueprint` standalone to confirm the relocated registry is honored.

### Workstream 5 — Regression and verification

- [ ] Verify the existing JSON-twin guard still fires by temporarily writing `.claude/workspaces/seo/satellite-network/coordination-ask-registry.json` and running the script.
- [ ] Verify the new extended guard fires by temporarily creating `issues/satellite-network/06-integration/<slug>/planning/plan.md` with the registry header row.
- [ ] Confirm `parseRegistryRows()` no longer references `issues/` in any code path (grep `issues/` inside the script source after the patch).
- [ ] Confirm `bun run hooks:typecheck` passes after the script edits.
- [ ] Confirm the new fixture file's path appears in `git ls-files`.

## Acceptance Criteria

- `bun run framework:verify` passes with `issues/satellite-network/` absent from the repo.
- `git rm -rf issues/satellite-network/` followed by `bun run framework:verify` produces no error (idempotent — the deletion is already in the change).
- `parseRegistryRows()` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts` no longer references `issues/` in any code path.
- `validateNoParallelArtifacts()` (or an equivalently-named guard in the same file) fails fast if anything places a registry-shaped markdown table under `issues/satellite-network/`.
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

