# Leaf final check, slot C: photo-gate-holds-reply

Citations read 2026-12-02. Paths relative to `.claude/`.

F1 (contract gap). The target record has no freshness rule. A dispatch that ends before the CLI runs, or where the CLI halts before the record write (for example `PHOTO_RENDERER_UNSUPPORTED`, `skills/dev-render-satellite/scripts/photo-gate.ts:447-452`), leaves the previous visit's record in place. The gate would then check an old target set. If that set is a subset whose files were rewritten in this visit, the gate passes while other targets were never answered.
Change: the gate refuses a missing target record and one written before `phase_entered_at`, by the same clock rule as `photos.json`. State it in criterion 3 or the design.

F2 (not verified, placement). The record's path is open for the plan. If it lands in a folder the build hashes as an input, every gate run would mark builds stale at approval (`skills/admin-satellite-approve/scripts/resolve-gate.ts:103-116` refuses changed inputs). I did not read which folders the build record hashes.
Change: the design says the record lives outside hashed build inputs.

F3 (wording). brief.md `## What` still says design-prep refuses "an affected site with no `photos.json`" with no version condition. Criterion 4 and the design carry it.
Change: add the condition to that sentence.

Checked and fine: design-prep already imports `resolveRendererVersion` and `versionLt` (`skills/design-satellite-homepage/scripts/design-prep.ts:54,56`).
