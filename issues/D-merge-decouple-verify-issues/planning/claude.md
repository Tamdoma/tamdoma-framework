# Position

This sibling is the merge-ordering unblocker for the existing satellite-network framework verification failure. Its plan should stay focused on relocating the fixture source and proving `framework:verify` can run without `issues/satellite-network/`.

# Recommended Direction

Keep this sibling as the pre-existing `test:satellite-network-blueprint` ENOENT unblocker and as a blocking Phase Contracts row for `.claude/workspaces/seo/blueprints/satellite-network.md` and `framework:verify` satellite-network blueprint fixture lane, enforced by `framework-verify` at `framework-verify-script` with evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

# Risks

The main risk is softening the issue into general verification cleanup. The refresh keeps the literal ENOENT and framework-wide unblock claim visible so the implementation pass does not drift.

# Simpler Alternative

Do the direct relocation and guard extension only; no shared registry loader and no sibling absorption.

# Checklist

- [ ] planning/plan.md names `.claude/workspaces/seo/blueprints/satellite-network.md` and `framework:verify` satellite-network blueprint fixture lane.
- [ ] Required literals are present: enforced_by: framework-verify, blocks_at_kind: framework-verify-script, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, meta-skill upkeep gate meta-update-skill-subroutines.
- [ ] For this unblock row, the planning brief keeps the `test:satellite-network-blueprint` ENOENT and framework-wide unblock claim visible.

## Rebuttal Addendum

Codex's independent position is broadly compatible with Claude's, and the rebuttal is mostly refinement rather than opposition. Five points.

**Concur on Fork 1 (Option C).** Codex picks `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md` for the same reason Claude does: the script at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:16-20` already imports five TypeScript stubs and two JSON fixtures from that exact directory, and `git ls-files` confirms the directory is tracked despite the repo-level `.spec/` ignore (`.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`). Both consultants arrived here independently from the same live evidence, so the synthesizer can treat Fork 1 as settled.

**Refine on Fork 2 — the content-shape scan needs a fenced-code exclusion.** Codex's refined Option C (no registry-shaped markdown anywhere under `issues/`, detected by an exact header-row match) is the right axis (`.claude/docs/llm-context.md`). But a naive `line.trim() === '| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |'` scan will false-positive on legitimate documentation that quotes the header for provenance — most immediately, the portable seed report this issue was imported from (`issues/P-draft-test-script-issue-coupling.md`), which by design must show the header as evidence of the broken contract. The guard should either (a) skip lines inside fenced code blocks (` ``` `) and indented-code blocks (≥4 leading spaces), or (b) require the table-header line plus the immediately-following pipe-aligned separator row `| --- | ... | --- |` so a quoted standalone header in prose does not trigger. Option (b) is the smaller code change and matches the actual canonical-data shape Codex is trying to catch. The implementation plan should pin one of these two refinements rather than leaving the scan as a bare string equality.

**Concur on Fork 3 (narrow rule in `architecture.md` § Verification mirrored to `framework-overview.md` § Verification, no new principles doc).** Codex correctly notes that `.claude/docs/framework-overview.md` line 496 already has a `## Verification` heading describing `framework:verify` as the Phase Contracts verification surface, so the mirror sentence has an obvious home (`.claude/docs/framework-overview.md`). A separate principles doc would add a third surface for one concrete invariant, which the framework's existing two-doc Verification surface already covers (`.claude/docs/architecture.md`). Reject the new doc.

**Codex left two implementation details vague that the synthesizer should pin.** First, `parseRegistryRows()` is the only call site of `readdirSync` inside the affected branch of the script — line 251 is the lone occurrence in the registry-loading path. After the relocation, the synthesizer should explicitly require a grep of `readdirSync` usages in the file before deciding whether to drop the import or keep it for unrelated call sites; Workstream 2 of `plan.md` already flags this but Codex's checklist does not (`.claude/workflow/scripts/test-satellite-network-blueprint.ts:3`). Second, Codex's checklist item "Update `.claude/docs/reference-index.md` for the new tracked fixture file" does not name a section. The reference-index already lists tracked `.spec/` artifacts via "Related Docs" cross-references rather than as primary rows; the new fixture should appear under the satellite-network workspace cluster (`.claude/docs/reference-index.md`). The implementation plan should make the destination row unambiguous so the docs-index update is not deferred or duplicated.

**Concur on Phase Contracts refresh literals.** Codex carries forward `enforced_by: framework-verify`, `blocks_at_kind: framework-verify-script`, evidence `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, blueprint surface `.claude/workspaces/seo/blueprints/satellite-network.md`, framework-wide lane "framework:verify satellite-network blueprint fixture lane", and meta-skill upkeep gate `meta-update-skill-subroutines` (`.claude/docs/framework-overview.md`). These are the exact bindings refreshed from the merged `D-merge-phase-contract-coverage` Phase Contracts surface, and both consultants now name them consistently.

Net: synthesis can adopt Codex's Fork 1 and Fork 3 verbatim, must pin one of the two fenced-code-exclusion refinements on Fork 2 before the guard ships, and must close the two implementation-detail gaps before handing off to the implementation phase.

## Second Rebuttal Addendum

This addendum targets Codex's first-round `## Rebuttal Addendum` only and was written without reading Codex's `## Second Rebuttal Addendum`, preserving the owner-separation guarantee at the deeper-debate layer.

**Concede the core critique.** Codex is correct that Claude's `# Recommended Direction` in this file does not resolve any of the three forks in `plan.md` § Decision Framing. The refreshed position compresses the planning recommendation into the Phase Contracts row preservation pass, which Codex fairly characterizes as not yet execution-grade for the fork-resolution work the brief opens. The concession is real and recorded here; the fork choices live in Claude's first-round `## Rebuttal Addendum` above, and synthesis should treat the two consultant artifacts together rather than reading `# Recommended Direction` alone (`.claude/workflow/orchestrator.md`).

**Push back on the framing that Phase Contracts emphasis is a substitute for fork resolution.** Codex's first-round rebuttal reads Claude's narrow direction as if the refresh were attempting to replace the planning decisions with a literal-string row preservation. That is not the intent. The refresh was an inherited-state preservation pass from the merged `D-merge-phase-contract-coverage` surface — its job is to keep the Phase Contracts binding intact across the umbrella refresh, not to re-derive the original Decision Framing forks. The Decision Framing section in `plan.md` itself already records the three forks; the synthesizer's job is to resolve them by combining both consultant rebuttal addendums with the brief, not by reading the consultant `# Recommended Direction` headers as the sole input (`.claude/docs/architecture.md`).

**On the registry home, both rebuttals converge.** Codex's first-round rebuttal restates Option C (`.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/coordination-ask-registry.md`). Claude's first-round rebuttal concurs on the same Option C grounded in the same import-evidence at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:16-20`. No further debate is needed on Fork 1.

**On the guard, Claude's first-round refinement still stands.** Codex's first-round position calls for the exact registry-table-header scan under `issues/`. Claude's first-round rebuttal observed that a bare header-line equality scan false-positives on legitimate provenance documentation that quotes the header (most immediately the imported seed report at `issues/P-draft-test-script-issue-coupling.md`), and proposed two refinements: skip fenced/indented code blocks, or require header-plus-separator. Codex's first-round rebuttal does not address this false-positive risk because it predated Claude's identification of it. The header-plus-separator refinement remains the smallest correct narrowing — it preserves Codex's content-shape intent, eliminates the false-positive class, and matches the table shape `parseRegistryRows()` itself already requires before row parsing at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:259-264`. Synthesis should adopt header-plus-separator as the guard shape.

**On the docs, both rebuttals converge.** Codex's first-round rebuttal calls for the small architecture rule and the framework-overview mirror at `.claude/docs/framework-overview.md` line 496. Claude's first-round rebuttal concurs and rejects the new principles doc. No further debate on Fork 3.

**Net.** After two rounds, the three forks are resolved: Fork 1 to Option C, Fork 2 to a header-plus-separator content-shape guard, Fork 3 to a narrow `architecture.md` § Verification rule mirrored at `framework-overview.md` § Verification. The Phase Contracts row literals carry forward unchanged. The two open implementation details Claude's first-round rebuttal flagged (`readdirSync` import cleanup decided from live usage; explicit reference-index destination row) are still live for the synthesis pass to pin. Planning is execution-ready; synthesis can proceed without a third round.

## Addendum Log

- 2026-05-22 — Claude planning second-round rebuttal addendum added at the user's explicit deeper-debate request. Targeted Codex's first-round `## Rebuttal Addendum` only; consciously did not read or answer Codex's `## Second Rebuttal Addendum` to preserve owner separation at the deeper-debate layer. Grounded in `planning/codex.md` first-round rebuttal lines 59-71, `planning/plan.md` § Decision Framing, `.claude/workflow/scripts/test-satellite-network-blueprint.ts:259-264`, `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, and `.claude/workflow/orchestrator.md`.
- 2026-05-22 — Claude planning rebuttal addendum written against Codex's independent position only (did not read Codex's rebuttal addendum, which is pending). Grounded in `planning/plan.md`, `planning/codex.md`, live script lines at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:3,16-20,244-276`, `.claude/docs/architecture.md` § Verification (lines 132-138), `.claude/docs/framework-overview.md` § Verification (line 496), `.claude/docs/llm-context.md`, and `.claude/docs/reference-index.md`.
- 2026-05-22: Claude planning position refreshed by I-ready-refresh-sibling-plans; rebuttal addendum reset because the independent position now references the merged Phase Contracts surface.
- 2026-05-20 — Initial independent planning position written from `planning/plan.md` and live repo evidence (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/docs/architecture.md`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`, `package.json`, `.gitignore`, `git ls-files .spec/`). Did not read `planning/codex.md`.
