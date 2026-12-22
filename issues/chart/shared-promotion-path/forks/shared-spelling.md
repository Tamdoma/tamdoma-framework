# Shared-root spelling at promotion

## Question

Q1. When a shared-scope handoff's `outputs.deliverable_dir` names the shared root (`.spec/shared/deliverables/<category>/<name>/...`) of a deliverable this workspace already promoted, where is that spelling recognised?
Research: better-than-training, `hooks/infrastructure/shared-promotion.ts:176-187,380-404,466-535`, `hooks/posttool/posttool-core.ts:217-297`, `workflow/orchestrator/handoff-schema.md:233-237`, `skills/_shared/subroutines/targeted/apply-change.md`, read 2026-12-18. The schema and the write window accept the shared path, the targeted edit writes in place, verification passes, and only promotion refuses, before it reads the record. Changed the question from "accept the path" to "which callers learn the spelling".
- a. Promotion alone, as an edit to an existing promotion. It maps the shared path to its local counterpart (category, name, nested suffix) and returns already promoted when the shared record names this workspace's local root, the local root holds no payload and no strays, and every obligation is present at shared. It never moves, replaces, rewrites the record or advises archiving from a shared declaration. Reason: fixes the cause where it is, and the other callers already work. Cost: one branch in promotion.
- b. `deriveSharedDeliverableRoots` accepts both spellings for every caller. Reason: one rule. Cost: the replace branch can move stale local output over the in-place edit, and the archive advice can move an edited unrecorded root; both need new guards.
- c. Refuse the shared spelling at handoff validation. Reason: one spelling everywhere. Cost: the write window follows `deliverable_dir`, so an in-place edit of a promoted deliverable would have no legal handoff.

### Carries

- Signposts (forks/signposts.md): 3a remove the cause with what exists, 4a current contracts decide, 5a small free local proofs.

## Findings

- Merged map: slots/merged/map.md M1-M9 and its rebuttal section. A and B raised a and rejected b; A raised c.
- M5: a local payload beside a shared edit is refused with no change, naming both roots, using `localSubtreeHoldsOutput` and `localEntriesOutsideRel`.
- M6: the already-promoted obligation check (`shared-promotion.ts:509-514`) ignores `inputs.output_path`/`output_dir`, unlike verification (`hooks/infrastructure/deliverable-verification.ts:276-289,381-389` `outputRootsOf`). Checked by A.
- M7: verification, checkpoint verification and the archive script already behave on the shared spelling and stay unchanged; the archive script refuses it at `hooks/scripts/archive-unrecorded-shared-root.ts:64-67`.
- Rebuttal on M8: the archive proof seeds an existing unrecorded shared target with edited bytes and asserts refusal with bytes intact.
- Dissent: none.

## Charting proofs

- 2026-12-18, free local run, no credential. Command: `bun issues/chart/shared-promotion-path/direct/shared-spelling-probe.ts /home/ivan/Work/infra/tamdoma/framework` at main e7a086156c. Inputs: a temp project (workspace `website`, the real `design-create-design-system` skill copied), shared root `.spec/shared/deliverables/design/design-system/` holding one edited file and a `promotion.yaml` whose `original_path` names the local root, the local root holding only `promoted-to.txt`, and a direct `targeted` handoff with `deliverable_dir` and `inputs.output_path` at the shared root.
  - Observed: ownership `shared` from `skill-manifest`; `validatedPromotionRoots` null; `promoteSharedDeliverableForHandoff` returns `Non-canonical shared deliverable path: .spec/shared/deliverables/design/design-system/`; shared bytes unchanged.
  - Cleanup: temp root removed, absence checked.
  - Limits: calls the promotion function directly, not the posttool hook or `recheck-completion.ts`; the consumer's real handoff and files were not available.

## Taken

A's pick under Full autopilot, 2026-12-18, not operator words: a. Decided by signpost 3a and the evidence (M1, M7).

Binding parts:
- Only `promoteSharedDeliverableForHandoff` learns the shared spelling. `deriveSharedDeliverableRoots`, verification, checkpoint verification and the archive script keep their behaviour.
- A shared declaration returns already promoted only when the shared root exists, its record's `original_path` names this workspace's local root, the local root holds no payload or strays, and every obligation is present at shared, resolved with the handoff's output roots as verification resolves them (M6). It repairs a missing marker.
- Every other state refuses with the reason and moves nothing: missing shared root, absent, unreadable or foreign record, local payload beside the shared edit (naming both roots), missing obligation, no active workspace. No first move, replace, record rewrite or archive advice from a shared declaration.

Rejected: b (new guards around two destructive branches), c (no legal in-place edit).

Correction 2026-12-18, A at leaf review 1 (slots/leaf-review-1-B.md F1, F5; skipped batch, seat B): the obligation part reads "every obligation is present under the shared root: a relative declared output is resolved against the handoff's `inputs.output_path` or `output_dir` as verification resolves it, and counts only when the resolved path lies under the shared root". Verification's own candidate list also tries the bare repo path, so a same-named repo file could satisfy it. This applies to shared declarations only; the workspace-spelling already-promoted check stays as it is.
