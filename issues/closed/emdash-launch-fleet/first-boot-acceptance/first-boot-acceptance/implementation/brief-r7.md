# Brief r7: round-6 review repair — one guarded media deletion, compare-sourced state

## Ownership
Owns `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` alone. Tests are locked. Single unit.

## The defect

The round-5 media guard reads the draft from an earlier `getEntry` and live from a later `/compare` — an editor reference landing between the reads is missed. And the ordinary happy-path media DELETE (after successful image revert) has no reference guard at all: an editor's second published reference survives the revert and the upload is deleted beneath it. EmDash's `/compare` response already carries BOTH `live` and `draft` in one response — use it as the single state source.

## The repair

1. Extend the compare helper (`getCompare`) to return both `live` and `draft` data objects.
2. Extract one shared guarded-deletion helper used by BOTH call sites (the media-upload undo AND the ordinary happy-path cleanup delete):
   - Read `/compare` once.
   - Serialize both `live` and `draft` data; if either contains the media id string, do NOT delete.
   - The failure shape differs by call site: in the undo, throw an undo failure naming `media-upload` stating the upload is still referenced; in the ordinary path, throw the primary `ACCEPTANCE_FAILED` error mentioning `media` and the still-referenced upload (the acceptance flow itself cannot complete its cleanup).
   - If unreferenced in both, perform the DELETE with the existing checked-response behavior (in the undo path, the existing discharge semantics apply — deletion failure still throws, success discharges).
3. A compare fetch failure is a failure of the guard, not a silent pass: treat as inability to prove unreferenced — refuse deletion and report.

## Red targets

- `acceptance keeps the upload when an editor draft references it during cleanup` — expects undo record contains `media-upload` and zero media DELETEs. The stub injects the reference on the rollback's corrective PUT, so the reference exists at compare time but not in any earlier read. Note: this scenario also leaves the image rollback refused (the injected draft block is foreign content) — `image-write` in the undo record is fine and expected; the test only asserts `media-upload` presence and zero deletes.
- `acceptance keeps the upload when a second published reference survives the image revert` — the editor's second reference is published, so the image revert SUCCEEDS (no foreign draft: the reference is in both draft and live). The failure surfaces at the ordinary cleanup delete: primary error message must mention `media`, zero media DELETEs issued. After that primary failure the unwind's media-upload undo will also refuse (still referenced) — that is fine and consistent.

## Green gate

`bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts -t acceptance` → 20 pass / 0 fail. Full file → report exact counts (expect 60 pass). `git diff --check`.

## Boundaries

- No test edits, no content-update.ts changes, no git stash.
- akrogon run-check needs `--holder` as an absolute path: `--holder /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch-fleet/first-boot-acceptance/first-boot-acceptance/implementation/fb-r7-r1` (create it).
- Watch: `acceptance undoes the image write before deleting the media when its publish fails` — publish never commits there, no references exist; the undo must still delete the upload and the test's PUT-ordering assertions must hold. `acceptance surfaces a failed media delete` — mediaDeleteFails with no references: exactly two DELETE attempts still required (happy-path + undo retry). The unreferenced control case `acceptance fails when the home entry has no editable image` — the upload never happens there; unaffected.
- Think briefly, act in small steps. If you catch yourself repeating analysis, act on what you have.
