# Worker brief R1 — acceptance undo correctness repairs

## 1. Goal

Repair four proven review defects in `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` (review-B F1–F4, review-A F1). Regression tests exist, are committed, and are red on head; your job is the implementation that turns them green without touching any test.

## 2. Numbered acceptance criteria

1. A concurrent editor save to another field survives the block-edit undo: the undo writes back only the block field it changed, never the stale whole-entry snapshot.
2. A concurrent editor save of the SAME field makes the undo refuse: no PUT is written by the undo, and the failure surfaces in `err.undo` naming `block-edit`.
3. When the draft publish fails after the draft create, the draft entry is deleted (a `content-delete` call for the temp id) before the run exits; the undo failure path reports a failed delete.
4. The acceptance CLI prints redacted undo detail beside the original error on stderr: exit 1, stderr contains the original publish failure AND `undo`/`block-edit`, and never the token.
5. A failed happy-path media DELETE (500) surfaces as a run failure mentioning media instead of being swallowed with `.catch(() => null)` while the undo is discharged.
6. Every pre-existing test in the file stays green unchanged (the sibling-owned `check 5` cases included — they are green on head).

The planned tests live in `.claude/skills/dev-build-emdash/test/first-boot.test.ts`: `acceptance undo preserves a concurrent editor save to another field`, `acceptance undo refuses to overwrite a concurrent editor save of the same field`, `acceptance deletes the draft entry when its publish fails`, `acceptance surfaces a failed media delete instead of treating it as completed cleanup`, `acceptance CLI reports the undo failure beside the original error with redaction`. You write and edit no test: a wrong or persistently red planned test is a mismatch returned with evidence.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts` — whole file; undo registry at ~line 88, block-edit undo at ~178, draft flow at ~200, media delete/discharge at ~372, CLI catch at the bottom.
- `.claude/skills/dev-build-emdash/test/first-boot.test.ts` — the five regression tests and the stub's `concurrentEdit`/`concurrentEditSameField`/`draftPublishFails`/`contentDeletes` behavior; note how `writeMenuItem`/`writeSiteSetting`-style undo failures surface in `err.undo` in the existing passing tests.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts`. Creation commit: `780107438d` (verify with `git log --oneline -1`).

1. **Block-edit undo surgical + refusing** (criteria 1–2): rebase the undo onto the FRESH entry data (`getEntry()` → clone `fresh.data`) instead of the stale `draftData` clone. Before writing, inspect the target block's current field value: if it still holds the acceptance marker (`markerBlock`) restore `blockOld`; if it already holds `blockOld` the write is a harmless no-op restore; if it holds ANYTHING ELSE (a concurrent edit), throw an undo failure naming `block-edit` and the refusal — never overwrite. Keep the fresh-rev PUT + publish.
2. **Draft undo + checked delete** (criterion 3): register `draft-create` immediately after the draft create succeeds — its undo DELETEs `/_emdash/api/content/pages/<tmpId>` treating non-2xx as an undo failure with redacted body excerpt. Replace the happy-path `.catch(() => null)` delete with a checked delete: read the response, non-2xx throws `ACCEPTANCE_FAILED` mentioning the draft delete. Discharge `draft-create` only after a successful checked delete. (The `draft-delete` served-absence mark stays as is.)
3. **CLI undo output** (criterion 4): in the bottom `catch` of the CLI entry, when the error carries a truthy `undo` property, print it to stderr beside the original message, passed through `redact` (already imported/used in this file). Exact shape is your choice within: stderr must contain the original failure, the word `undo` and the label (`block-edit`); the token must never appear. Both the `CodedError` branch and the generic branch need it — or better, hoist so both paths share one print.
4. **Checked media delete** (criterion 5): the happy-path media DELETE loses `.catch(() => null)`; capture the response, treat non-2xx as `ACCEPTANCE_FAILED` mentioning the media delete (the still-registered `media-upload` undo then retries the deletion in the unwind — correct as-is). Discharge `media-upload` only after a successful delete. Note ordering: currently `dischargeUndo("media-upload")` sits right after the delete line — it must move behind the success check.

Do not restructure anything else. The registry, boundary, and other undos are correct as committed.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — a red or wrong planned test is a mismatch returned to A. Reason: tests are locked. Exception: none.
- Do not weaken the same-field refusal into overwrite-with-warning — data loss is the defect being repaired. Exception: none.
- Do not register the draft undo inside a later step or skip the checked-delete conversion of the happy path — both halves are the criterion. Exception: none.
- Do not print raw undo strings in the CLI without `redact` — the token probe must never reach stderr. Exception: none.
- Do not run `git stash` in any form — shared stash across worktrees. To set work aside: WIP commit then `git reset --soft 780107438d` and one returned commit. Exception: none.
- Run every command unattended; no poll/sleep loops; slow commands once in foreground with adequate timeout; re-express harness denials inside the same grant; never name env file paths on command lines. Exception: none.
- Never stop processes by command-line pattern. Exception: none.

These exclusions exist because tests are locked, data loss is the defect class under repair, redaction is a security invariant, and no human answers a seat's command; the only exception ever is a revised brief from A.

## 6. Ordered steps

1. Read the file and the five regression tests. (all criteria)
2. Rework the block-edit undo per section 4.1; run the two concurrent-editor tests. (criteria 1–2)
3. Add the draft undo and checked delete per 4.2; run the draft test. (criterion 3)
4. Add the CLI undo output per 4.3; run the CLI test. (criterion 4)
5. Convert the media delete per 4.4; run the media-delete test. (criterion 5)
6. Run the full targeted command from section 7. Expect every `acceptance`-prefixed test green (12 pass). Then run the whole file once: the ONLY red tests may be `check 5 carries a schema-declared eventDate` and `prove matches uppercase hexadecimal...` is in another file — in this file only the eventDate case may fail (sibling units own those repairs). Anything else red is yours or a mismatch.
7. One commit, conventional message, e.g. `fix(dev-build-emdash): surgical concurrent-safe undos, checked draft and media cleanup, CLI undo detail`. No test files changed by you → no `Test-Change:` trailer.

Advisory size: 1 file, under 25 turns.

## 7. Commands

```
bun test --isolate --timeout 30000 ./.claude/skills/dev-build-emdash/test/first-boot.test.ts -t acceptance
```

plus the full-file confirmation run in step 6 (note: the CLI test spawns a subprocess and takes up to ~30s; the setting-ordering test takes ~10s — both expected). Both through `akrogon run-check`.

## 8. Done-when, evidence and report

Done when `-t acceptance` is fully green and the full file shows only the sibling-owned eventDate case failing. Keep output through `akrogon run-check --name r1-green -- <cmd>` and cite the printed `check r1-green: <exit> <path>` line; read back with `akrogon log <path>`; paste at most a short excerpt.

Fill in before returning:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
