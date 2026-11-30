# Brief r5: round-4 review repairs — publication state by inspection

## Ownership
Owns `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` alone. Tests are locked. Single unit.

## The defect

Round 3 gated undo publishes on whether acceptance's publish *acknowledgment* was seen. Review proved two residual holes:

1. **F9 post-publish interleaving**: acceptance's first publish succeeds; an editor saves afterwards; the revert PUT hits a revision conflict; the unwind's block-edit undo copies the editor's draft (guard passes — editor's title is outside the target block) and publishes it because the success flag is already true. The editor's unpublished save goes live with no undo error.
2. **F12 lost acknowledgment**: the publish commits remotely but the response fails (502/reset). The flag stays false, so the undo skips its publish — leaving the acceptance marker live with no undo error.

## The repair shape (verified against installed EmDash 1.0.1)

The decision of whether rollback requires a publish must come from **inspecting stored state**, not acknowledgments. EmDash 1.0.1 exposes `GET /_emdash/api/content/{collection}/{id}/compare` returning `{success: true, data: {hasChanges, live, draft}}` where `live` is the live revision's data object (or null) — see `node_modules/emdash/src/astro/routes/api/content/[collection]/[id]/compare.ts` and `handleContentCompare` in `node_modules/emdash/dist/api-BBZlif0y.mjs` (~line 1971). The test stub now implements this endpoint; use it.

For each of the three content undos (block-edit, add-block, image-write):

1. Fetch compare state for the entry (auth headers, same endpoint family). Treat a failed compare fetch as an undo failure naming the undo — never guess.
2. Determine whether the live data still carries the acceptance write this undo reverts:
   - block-edit: the target block's target field strictly equals the acceptance marker in live data.
   - add-block: a block with the acceptance `_key` exists in live data.
   - image-write: the target image element's media id strictly equals the uploaded media id in live data.
3. Fetch the fresh draft (existing `getEntry`), build the cleaned draft exactly as today, keeping the existing refusal guards.
4. PUT the cleaned draft (preserving any foreign draft content in the draft — draft content is the editor's private state and stays theirs).
5. Publish **only if** the live-data check found the acceptance write AND publishing the cleaned draft would not promote foreign content. Foreign content detection: after cleaning, compare the cleaned draft against live data, ignoring the specific acceptance write being reverted. The practical rule per undo: if the cleaned draft, with the reverted field/block/media excluded from comparison, differs from live data anywhere else, foreign content exists. If foreign content exists AND a publish is required, do not publish; throw an undo failure naming the undo and stating that the live write could not be safely reverted because concurrent unpublished changes exist. If the acceptance write is not in live data, skip the publish regardless (draft-only rollback — this is the F12 repair: live WITH the write means publish happens even though the original publish's response was lost).
6. The `block/add/imgPublishSucceeded` flags are no longer the decision input — remove them or stop consulting them; the compare inspection replaces them.

## Red target

- `acceptance undo preserves an editor draft saved after a successful publish` — expects an undo failure naming `block-edit` AND the editor title never on the live page.
- `acceptance undo restores the live entry when the publish response is lost after commit` — expects the live page free of `ACC-BLOCK-` after the unwind (the rollback publishes the clean state even though the original publish response failed).

## Green gate

`bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts -t acceptance` → 16 pass / 0 fail. Then the full file `bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` → report exact counts. `git diff --check`.

## Boundaries

- Do not weaken existing refusal guards; they stay in addition to the new inspection logic.
- Menu/setting reverts and draft/media deletes are unaffected — no publish involvement.
- Keep redact-before-clip behavior from round 3 untouched.
- If `runAcceptance`'s compare fetch needs a helper, add it inside run-acceptance.ts near `getEntry`; do not modify content-update.ts unless strictly required (it is not owned this round — return a mismatch instead if you believe it is).
- Watch for: `proveServedPage` of `base + "/"` reads live state — the F12 test's GET assertions reflect live, not draft.
- If the undo-refusal path needs the undo error to mention "concurrent" or "unpublished", choose clear wording; the test only requires the undo label `block-edit` present in `err.undo`.
