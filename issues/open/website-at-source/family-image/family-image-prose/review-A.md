# Review A: family-image-prose

Base: `71f1780d17a22b044d465f29335e90ed345ec21a` (origin/main). Reviewed head: `8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a` (single commit, `git diff origin/main...HEAD` = 4 files, +3/−22).

## Criterion 1 (door criterion, model-choice form): no framework text bans one reviewed image across family members or across pages

Choice-part read of the four edited files on the reviewed head:

- `media-asset-integration.md` Step 3B: the filename-conflict item and its `FILENAME_CONFLICT` row are gone; what remains is `needs_photography` and `confidence` checks plus the `generic|stock|placeholder` WARN row — none of which restricts assigning one reviewed image to several services/pages. The Validation list no longer asks for uniqueness across page scopes. Nothing surviving bans cross-scope reuse.
- `whole-skill-default.md` 2B: only the conflict bullet removed; the remaining semantic-safety bullets are consistency warnings, not bans.
- `media-manifest.md`: Cross-Reference rules now read Coverage, Identity Resolution, `needs_photography` — all compatible with reusing one identity across keys; Identity Resolution in fact requires every `src`/`hero` to resolve through the map, which is exactly what a shared identity does.
- `content-extraction.md` 3b: the new tail states the C3 rule — `by_page` may name one path for every member, scalar `media_path` inert. Matches `extract-template-family.ts` (scalar deleted at L559, member binding via `assignment-manifest.json`) and `image-slot-assignment.ts` (`by_page` members become reviewed assignments verbatim).

Wider sweep on the head: `grep -rniE 'fan.?out|filename.?conflict|unique photo|same image|same identity|reuse.*(photo|image).*(ban|must not|never|prohibit)' .claude/skills/` finds only unrelated text (`variant-fan-out` mockup mode names, social-tag mismatch check, permitted `shared/` and `by_page` language, the missing-slots scalar warning, `template-composition.md`'s "You may use one photo for every member"). `.claude/skills/dev-render-satellite/test/*` `PHOTO_HASH_SHARED` is a satellite-network uniqueness check — a different domain that bans photo reuse across *sites*, not family members or pages of one site; out of this criterion's scope.

Sibling surfaces consistent: `design-create-compositions/kit/contracts.md` L86/L348 and `composition-validator.md` L181–182 declare `by_page` per member with no uniqueness constraint; `missing-slots.md` L46 bans only the shared scalar. `template-composition.md` already carries the permission line from composer-picks-photos (3f3dd8779c), as the plan records.

## Plan conformance

- D1–D4 executed as planned: item 3 + table row + checkbox deleted; Step 2B bullet deleted; schema section 3 deleted with 4→3 renumber; tail reworded to the scalar rule. Retitle of item 3 to "Filename-based provenance detection" is the minimal shape for the surviving table row — acceptable.
- No test additions: correct — `image-slot-assignment.test.ts` ("reviewed template members may reuse an image in both domains") and `extract-template-family-spine.test.ts` already cover the mechanism; the criterion's mechanical part is the two greps.
- No `Test-Change` trailers needed: no `src/test-files.ts`-matched path in the diff.

## Verification evidence

- `akrogon verify` receipt on reviewed head: `verify leaf 8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a: green`.
- `check family-image-literal: 0` — `implementation/check-family-image-literal-1795494972766-2227212.log` (was red pre-change with 3 hits).
- `check family-image-fanout: 0` — `implementation/check-family-image-fanout-1795494974698-2229644.log` (was red pre-change).
- `git status` clean; diff is exactly the four owned files.
- Report (`implementation/report.md`) matches observed commands and results.

## Doc/index pointers

No `AREA.md` in the diff. The changed files' forward references (`_shared/schemas/media-manifest.md` links, `kit/contracts.md`, `phases/site-media-publish`) resolve; no documented behavior changed beyond the deleted ban, which is the intended change. Nothing in the diff makes a neighboring doc stale — no file references `FILENAME_CONFLICT` outside the deleted text.

## Findings

- N1 (Nit): the leaf's model-choice reading lives in plan.md's criterion table but was not restated under `## Implementation notes` as implement's record-keeping line prefers. Deferred: the reading is present and the choice part is judged here; no consequence to the product. Would promote to a Fix only if a later seat can't locate the recorded reading.
- N2 (Nit): `media-asset-integration.md` Step 3B item 3 now numbers a single-row table under a new heading; a stricter reading might fold the row into the `confidence` bullets. Deferred: cosmetic; meaning is unambiguous.

No Fixes. Recorded-model-choice judgment: criterion's reading is sound — the surviving text permits reviewed reuse and the reword matches code truth.

## Verdict

`ready` — diff matches plan and brief, criterion satisfied on the reviewed head, checks green, no Fixes.
