# Undersized client photo (#385)

## Question

### Q1 Where and how is a too-small photo caught?

Options on the table from the opening map: a hold at the existing photo-intake approval gate, answered fix or proceed; a printed warning only; a judgment at placement where slot size is known; guidance asking for originals only.

### Q2 What is the floor?

The value below which a photo counts as too small, and whether it is measured on width or longest side.

### Q3 What happens to the optimizer's 1920 px resize width?

Raise it, keep it, or make larger derivatives only for large slots.

### Carries

- Intake: ../INTAKE.md, Source #385.
- Shared opening map: ../../satellite-binding-seed/slots/map-merged.md section "#385 photo size"; rebuttals ../../satellite-binding-seed/slots/map-rebuttal-B.md and map-rebuttal-C.md.
- Locks: route lifecycle (autopilot). No operator corrections.
- Related fork: cover-sizes-rule.md (#386), which settles how wide a painted object-cover image is.

## Findings

- `photo-intake-optimizer.ts` `runPhotoIntake` resizes each photo with `.resize({ width: 1920, withoutEnlargement: true })`, so a derivative's recorded `width` in photo-map.json equals the source width whenever the source is narrower than 1920 (better-than-training, inspected main 89cec7291).
- `validate-photo-intake.ts` `evaluatePhotoIntakeGate` turns each `excluded` entry into a triage leftover (`leftoversFor`) that holds the info-gathering approval until the operator answers fix or proceed; it reads no dimensions (`MapEntry` drops width) (better-than-training).
- Excluded photos get no derivative (rebuttal B), so routing an undersized photo through `excluded` would remove a usable image.
- `image-slot-assignment.ts` `SlotAssignment` carries page, section, slot and image only, no rendered size (rebuttal C), so placement has no slot width to judge against.
- The reported project never ran intake (map, B and C), so this check guards future projects only.
- #386's incident: a 1920 w file painted at about 1100 CSS px on DPR 2 gave 0.86 to 1.18 image px per screen px, which the reporter accepted as fixed. That is the 1920 width serving a large slot (report #386, unverified intake).
- Satellites render photos through `dev-render-satellite/scripts/photo-image.ts` with their own 1600 px longest-side cap and never run this intake (better-than-training).

## Taken

Picked by A under autopilot, 2026-10-24 (not operator words). Merged notes: ../slots/undersized-photo-merged.md; rebuttals ../slots/undersized-photo-rebuttal-B.md, ../slots/undersized-photo-rebuttal-C.md (none).

- Q1, 1a: the info-gathering photo-intake gate (`validate-photo-intake.ts` `evaluatePhotoIntakeGate`) adds one triage leftover per undersized photo entry, answered fix (supply the original, rerun intake) or proceed (use the photo as is). The photo stays in `entries` with its derivative. The gate judges from the `width`, `height` and `kind` already in photo-map.json; no optimizer, recipe or map-schema change. Binding avoidance: logos (`kind: 'logo'`) are exempt; the gate's map parser requires `width`, `height` and `kind` on entries and treats a map without them as a failed result with a rerun message; dispositions key on the existing source-hash evidence revision, so a replaced photo is asked again; the leftover's wording asks for the full-size original. Reason: earliest cheap point to ask the client, reuses the existing fix/proceed triage. Rejected: `excluded` route (no derivative, proceed would approve omission), printed warning only (nobody answers it), placement judgment (`SlotAssignment` has no size), guidance only (no mechanism).
- Q2, 2a: a photo is undersized when its longest side, on the entry's post-rotate dimensions, is strictly below 1920 px; exactly equivalent to the source's longest side because sources under the 1920 resize width pass through unresized. Reason: catches both reported derivative sets, spares 2048 px exports, adds no new number; a false hold costs one proceed answer while a miss costs a blurred client site. Rejected: 1600 px (misses the 1800 px pool), width-only (portrait false flags), 2880/3840 hero floor (flags most real pools), byte or quality heuristics (new machinery). Standing dissent: B keeps 1600 px, because the 1800 px pool's per-slot blur is not shown and 1920 adds holds for 1600 to 1919 px photos without measured benefit.
- Q3, 3a: keep the 1920 px resize width and `RECIPE_VERSION` unchanged. Reason: a raise cannot fix a sub-cap source and re-encodes every consumer pool on confounded evidence; the #386 measurement shows a 1920 w file serving an ~1100 CSS px painted width at DPR 2. Rejected: global raise, larger derivatives only for large slots (no slot geometry). Reopen condition: one hero rendered from the same original at 1920 versus a wider cap, judged at DPR 2.
- Limit stated (B correction): whether the reported consumer ran intake is unverified; the check guards projects that run the info-gathering gate and retro-fixes no shipped site.
