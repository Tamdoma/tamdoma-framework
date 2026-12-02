# walk-gates rebuttal, slot C

Citations read 2026-12-02. Paths relative to `.claude/skills/`.

## Q1

C1. Spent-site `design` finding: I keep "reach the gate", against B's `DESIGN_REPAIR_REQUIRED` halt in verify.

- A collected halt leaves the envelope unwritten and throws before STATUS is rendered (`test-audit-satellite-network/scripts/verify-rendered-review.ts:1281-1297`, STATUS at :1402-1420). So the operator would get the halt text only. The leftover pair list from option 1a would not be shown in the same round. One spent site with a finding hides the whole network's pair list.
- The finding comes from a model-judged site review. A verify halt on it rebuilds the hold that 1a deletes, under a new code. Signpost 2a ends model-judged loops at the human gate.
- The approval refusal already exists and names the site (`admin-satellite-approve/scripts/resolve-gate.ts:120-122`). No new halt class is needed.

Change to my own note: the STATUS section must print the finding text and the `operator_named_sites` route for such a site. B is right that the operator needs the route named. Without this line my option leaves the operator at a refused approval with no route.

C2. Redesign reasons (pitfall line 2): I withdraw my offer to read reasons from variety-findings. B's point holds: `operator_reasons` is required per named site (`design-satellite-homepage/scripts/design-prep.ts:550-554`). Nothing replaces the blocked-row source.

## Q2

C3. Placement under 2a: I withdraw my build placement in `site-dist.ts` `loadPhotos`. B is right on both points.

- The frozen bundle has its own compiled lenient read (`dev-render-satellite/renderers/1.19.0/render.js:22754`), so a check in source `loadPhotos` misses pooled builds. The check belongs in the before-write region of `render-sites.ts` (:606-647 holds the other before-write floors).
- design-prep exits through `emitPlanOnly` at `design-prep.ts:506` and :525, before the per-site loop. The check must sit above :506.

C4. 2b: I still reject the added verification gate.

- It checks the same fact as 2a a second time. Under signpost 2a that is a duplicate veto.
- It proves "this visit" by file mtime against `phase_entered_at`. Mtime is not the gate's record. A checkout, copy or restore changes it without any reply. No existing gate file uses mtime or `phase_entered_at` (grep of `design-satellite-homepage/verification-gates.json` and `write-satellite-content/verification-gates.json` returned nothing).
- `dev-render-satellite/verification-gates.json` does not exist today, so 2b adds a new file plus a script to save one operator re-entry.

If the operator wants a later dispatch to carry the reply, 2b without the mtime clause (presence only) is the version I would accept. It then agrees with 2a on every input.

C5. Attribution, "Differences" line: the cost of 2a is stated correctly. Add that 2a's re-entry happens only when a dispatch ends early against the step-3 instruction. The normal in-dispatch path pays nothing.
