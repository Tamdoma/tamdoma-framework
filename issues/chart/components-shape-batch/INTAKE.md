# Intake: components-shape-batch

## Scope
Component shape discovery runs either inline or as a batch with the same sample set and one merge owner.

Depends on workflow-point-repairs #135 and log-contract. Territory code M12 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#138
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#138
# local-business-website runs design-components sequentially on a page sample; split it into prep, shape-extraction batches and finalize

Source: Tamdoma/tamdoma-framework#138
URL: https://github.com/Tamdoma/tamdoma-framework/issues/138

Unverified intake.

## Observation
In blueprint `local-business-website`, design-components ran as one sequential design-create-components phase. Content-shape extraction ran inline over a stem sample of pages, so most written pages were never read and the run took a long time. design-create-components already declares `parallel_reason: "Content shape extraction (prep round) is parallelizable"` and ships `prep/compute-batch-assignments`, and design-shape-extraction-batch exists. But the blueprint had no prep/execution/finalize phases to use them, and the batch worker had no input page to read.

Related: #128 (single chosen variant).

## Location
- `.claude/workspaces/website/blueprints/local-business-website.md` (phase list, phase table, Phase 4c, contract rows)
- `design-create-components` (SKILL.md routes, `phases/whole-skill-default` Step 4b, `prep/compute-batch-assignments`)
- `design-shape-extraction-batch/SKILL.md`

## Reproduction
Run the blueprint through mockups-refine and then design-components. It runs as one sequential skill with stem-sampled extraction, and no batch lane is used. Seen in Stopsol on 2026-10-05 (32 pages).

## Expected behavior
Locally applied and run end to end in Stopsol:
- **Blueprint.** design-components is split into `design-components-prep` (design-create-components, route `prep`) → `design-components` (design-shape-extraction-batch, parallelizable) → `design-components-finalize` (design-create-components, route `finalize`, scope `finalize`). The phase table, Phase 4c and the contract rows (PCC-LBW-015/029/910, PXM-LBW-001) are re-pointed.
- **design-create-components.** A new `finalize` route runs `phases/whole-skill-default`. Step 4b uses every `[output_path]/shape-manifests/*.yaml` when `[output_path]/manifest.yaml` exists, after `batch-lane.ts sync`, and halts on any pending unit. The prep manifest units carry `spec_path` (the written page).
- **design-shape-extraction-batch.** `reads: create: [spec_path]` lets the worker read its page. The log template now satisfies the log-route hook (#136).

Result: 5 batches, 32 of 32 shape manifests, finalize built 45 components, and the audit passed. Related bugs found on the way: #134, #135, #136, #137.

## Urgency
Not blocking. Without it, design-components is slow and component coverage comes from a sample, not from every page.

## Agent findings
- L04 sampling semantics delivered; this is execution ownership only (B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
