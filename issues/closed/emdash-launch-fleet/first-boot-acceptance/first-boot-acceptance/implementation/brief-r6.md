# Brief r6: round-5 review repairs — rollback read ordering and referenced media

## Ownership
Owns `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` alone. Tests are locked. Single unit.

## Criterion 1: bind the rollback decision to post-PUT inspection (F12 interleaving)

Current shape (all three entry undos — block-edit, add-block, image-write): read `/compare` live snapshot → read fresh rev → PUT corrective revision → publish conditionally on the *stale* snapshot. A 504 publish whose commit lands in the window between the snapshot and the corrective PUT leaves the acceptance marker live: the writeInLive decision was false at snapshot time and the publish is skipped.

The regression test `acceptance undo cleans live when the original publish commits between the rollback reads` models exactly this: publish answers 504 and the deferred commit lands inside the next home PUT (i.e. by the time the rollback's corrective PUT is processed, live carries the marker). The test requires the original publish error preserved AND the live page free of `ACC-BLOCK-` after the unwind.

Repair rule for all three undos: **inspect live state after the corrective PUT, not before it** — a PUT never changes live state, so a post-PUT compare read is the freshest possible decision point. Concretely per undo:

1. Fetch fresh draft + rev (existing `getEntry`), build the cleaned draft, apply existing refusal guards.
2. PUT the cleaned draft.
3. Read `/compare` now. Determine writeInLive from this snapshot.
4. If writeInLive false → skip publish, done.
5. If writeInLive true → foreign check against this fresh snapshot exactly as today; refuse or publish.
6. After a successful publish, re-read `/compare` once. If the acceptance write is STILL in live (the original publish's commit landed after the rollback publish — a race no sequencing can prevent), throw an undo failure naming the undo and stating the live write reappeared after rollback — never leave it silent. If foreign content prevented the publish, the existing refusal message stands; no re-read needed.

Do not attempt rollback retries or loops — one publish attempt, one final verification read, report truthfully.

## Criterion 2: media delete only when unreferenced (F13)

The media-upload undo currently deletes unconditionally. When the image rollback is refused (foreign draft + live write present), the live entry still references the acceptance upload; EmDash deletes media rows without checking references embedded in published block JSON, so the asset 404s while live.

The regression test `acceptance keeps the upload when the live image revert is refused` requires: undo failure mentions both `image-write` AND `media-upload`, and no media DELETE is issued.

Repair rule for the media-upload undo:

1. Before deleting, inspect the entry state via `/compare` (and/or the draft): serialize both live data and draft data; if either contains the media id string, do NOT delete. Throw an undo failure naming `media-upload` stating the upload is still referenced and could not be safely removed.
2. If unreferenced in both, delete as today (with the existing checked-response behavior).
3. The happy-path media cleanup (the checked delete after image revert) may adopt the same inspection or stay as-is — the revert it follows only completes when rollback succeeded, which implies unreferenced. Prefer the simpler correct shape; if unsure, apply the inspection to both for uniformity.

## Red targets

- `acceptance undo cleans live when the original publish commits between the rollback reads`
- `acceptance keeps the upload when the live image revert is refused`

## Green gate

`bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts -t acceptance` → 18 pass / 0 fail. Full file `bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` → report exact counts (expect 58 pass). `git diff --check`.

## Boundaries

- Do not touch `content-update.ts` or tests. Do not use git stash.
- Keep all prior behavior: redact-before-clip, refusal guards, checked deletes, discharge semantics.
- Beware: the publish-failure regression `acceptance undoes the block write when publish fails` uses `publishFailsOnContent` where publish NEVER commits — writeInLive must stay false there and the existing assertions (one PUT etc.) must hold. The `image publish fails` sibling (`acc-media-1` in content with publishFailsOnContent) exercises the non-deferred rejection path for media cleanup: unreferenced upload IS deleted there — the inspection must permit it.
- akrogon run-check needs `--holder` as an absolute path; use `--holder /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-launch-fleet/first-boot-acceptance/first-boot-acceptance/implementation/fb-r6-r1` (create it).
- If you feel done, re-read the two red-target tests and check each assertion literally before committing.
