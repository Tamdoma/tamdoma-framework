# Worker brief 2 — acceptance undo chain

## 1. Goal

`run-acceptance` in `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` stays fail-fast but registers an undo immediately after every successful live write (before its publish, because publish itself throws); after any failure it runs pending undos newest-first, and each undo failure is reported beside the original failure without replacing it. Locked design decisions #909/4a and #909/5a. Five planned tests are red; your job is the implementation that turns them green without touching any test.

## 2. Numbered acceptance criteria

1. When the image write's publish fails, the image write is undone (entry written back and re-published) before the uploaded media is deleted; order observable in the stub's `record.calls` as `image-undo` before `media-delete`.
2. When an undo itself fails (e.g. menu writeback refuses), the original error is thrown unchanged and additionally carries an `undo` property: a single string joining every undo failure as `undo <label>: <error>; ...`.
3. When the setting served-proof fails after menu and setting writes, undos run newest-first: `setting-writeback` is observed before `menu-writeback` in `record.calls`.
4. Fail-fast is preserved: when the block-edit publish fails, the run never reaches menu or setting writes (`record.menuPutBodies`/`settingPostBodies` stay empty) and the block edit is undone.
5. When home holds no image object field, the uploaded media is still deleted (the media-upload undo exists independent of the image branch).
6. Happy path unchanged: all pre-existing acceptance tests stay green, and happy-path reverts discharge their undo entries so nothing double-writes.

The planned tests already exist in `.claude/skills/dev-build-emdash/test/first-boot.test.ts` (the five `acceptance undoes/reports/deletes...` tests plus the stop test). You write and edit no test: a planned test that is wrong or stays red once your code is correct is a mismatch returned with evidence.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` — whole file; the write steps are block-edit, add-block, media upload, image write, menu edit, setting edit, each ending in a revert.
- `.claude/skills/dev-build-emdash/test/first-boot.test.ts` — read the `makeAcceptanceFetch` stub and the five acceptance tests to see exactly what is observed (`record.calls` ordering, `err.undo` shape, `publishFailsOnContent`/`menuFailOn` options).
- `.claude/skills/dev-build-emdash/scripts/menu-settings-write.ts` — `writeMenuItem`/`writeSiteSetting` seams the menu/setting undos must reuse (write old value back through the same seam, expected = new, desired = old).
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts`. Creation commit: `68fae64fc2` (verify with `git log --oneline -1`).

The validated implementation shape (recreate it faithfully — this shape passed all tests in a planning spike):

1. **Undo registry** after the `mark` definition: `undos: Array<{label, undo: () => Promise<void>}>`, plus `registerUndo(label, fn)`, `dischargeUndo(label)` (removes matching entry), and `runUndos()` looping `while (undos.length > 0)` popping from the END (newest-first), awaiting each undo, collecting `{label, error}` failures without stopping, and returning the failures array.
2. **Failure boundary**: wrap everything after the `getEntry`/`putEntry` helpers in `try { ...existing body... } catch (error) { const failures = await runUndos(); throw wrapUndoFailures(error, failures); }`. `wrapUndoFailures` sets `(err as any).undo = failures.map(f => "undo " + f.label + ": " + f.error).join("; ")` when failures exist and returns the ORIGINAL error — never a new error, never replacing message or code. (Use the codebase's own typing style rather than `as any`; inspect how the file already casts.)
3. **Registration points** — each immediately after the successful write and BEFORE its publish:
   - `block-edit` after the block-edit PUT: undo deep-clones the written data, restores `blockOld` into the matching block field, re-reads the entry fresh via `getEntry()` for a current `_rev`, PUTs back, publishes.
   - `add-block` after the add PUT: undo removes the `acc-<stamp>` block, fresh rev, PUT, publish.
   - `media-upload` immediately after the upload succeeds — NOT inside the `imgField` branch: undo DELETEs `/_emdash/api/media/<mediaId>` and treats non-2xx as an undo failure including a redacted body excerpt.
   - `image-write` after the image PUT: undo restores `imgOldMedia`/`imgOldAlt` into the gallery element (or the single-object field when `imgIndex === -1`), fresh rev, PUT, publish.
   - `menu-edit` after the menu write returns applied: undo writes the old label back through `writeMenuItem` (expected = new value, desired = old); non-`applied` result is an undo failure carrying `back.reason`.
   - `setting-edit` same through `writeSiteSetting`.
4. **Discharge points**: after each happy-path revert publish completes, discharge that step's label; after the happy-path media DELETE, discharge `media-upload`. Every undo re-reads the entry fresh before writing back — never reuse a stale rev.
5. Keep all existing behavior otherwise byte-for-byte: step names, evidence shape, the `.catch(() => null)` on the happy-path media delete.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a red or wrong planned test is a mismatch returned to A. Reason: tests are locked after planning. Exception: none.
- Do not weaken the strict-rev checking assumption by reading revs from cached state inside undos — the stub enforces strict revs precisely to catch that; re-fetch. Exception: none.
- Do not register undos inside the image-field branch for the media upload — criterion 5 pins media deletion when no image field exists. Exception: none.
- Do not swallow undo errors or replace the original error with an undo error — the original failure is primary; undo failures ride on `err.undo`. Exception: none.
- Do not run `git stash` in any form — shared stash across worktrees. To set work aside: WIP commit then `git reset --soft 68fae64fc2` and one returned commit. Exception: none.
- Run every command unattended; no poll/sleep loops; slow commands once in foreground with adequate timeout; re-express harness denials inside the same grant; never name env file paths on command lines. Exception: none.
- Never stop processes by command-line pattern. Exception: none.

These exclusions exist because tests are locked, undo correctness depends on fresh revs and unconditional media registration, error semantics are the criterion itself, worktrees share state, and no human answers a seat's command; the only exception ever is a revised brief from A.

## 6. Ordered steps

1. Read `run-acceptance.ts` whole; read the acceptance tests and `record` capture in the test file to pin exact expected ordering strings (`image-undo`, `media-delete`, `menu-writeback`, `setting-writeback`). (criteria 1–3)
2. Implement registry, boundary, registration and discharge points per section 4. (criteria 1–6)
3. Run the targeted command in section 7 with `-t acceptance`. Expect the five undo tests plus the pre-existing acceptance tests green (7 pass). Other tests in the file belong to sibling units and may be red — ignore them; if any `-t acceptance` test stays red and your code is correct, that is a mismatch.
4. Also run `bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts` once to confirm you broke nothing outside acceptance: the only failing tests may be the four `check 5` tests (a sibling unit owns them). Anything else red is yours to fix or report as mismatch.
5. Commit as one commit, conventional message (e.g. `feat(dev-build-emdash): undo registered live acceptance writes newest-first on failure`). No test files changed by you, so no `Test-Change:` trailer.

Advisory size: 1 file, under 20 turns. The diff is a few hundred lines inside one function — normal.

## 7. Commands

```
bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts -t acceptance
```

plus the one full-file confirmation run in step 4. Both through `akrogon run-check`. Note: the menu/setting-ordering test takes about 10 seconds even when green because the hidden-setting retry path runs — a 10s test duration is expected, not a hang.

## 8. Done-when, evidence and report

Done when `-t acceptance` is 7 pass / 0 fail and the full file shows only the four `check 5` tests failing (sibling scope). Keep output through `akrogon run-check --name u2-green -- <cmd>` and cite the printed `check u2-green: <exit> <path>` line; read back with `akrogon log <path>`; paste at most a short excerpt.

Fill in before returning:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
