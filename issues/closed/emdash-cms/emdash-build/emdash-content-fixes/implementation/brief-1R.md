# Brief 1R: genuine plan-time pending_draft (remainder of U1)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-u1 (retained, U1 commit landed as HEAD)
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (D5-D6; IN2)
Criterion: brief C1 bullet "An entry whose GET .../compare shows hasChanges: true at plan time is recorded as returned_for_review with reason pending_draft."

## 1. Goal

Replace U1's fabricated-flag pending-draft test with a genuine REST-only path, and move the pending-draft return to plan time per the criterion text. Ground truth from EmDash 1.0.1 source (`~/.cache/.bun/install/cache/emdash@1.0.1@@@1`): L7 collections declare `supports: ["seo"]` without `revisions`, so PUT writes live columns directly and never stages a draft; but `POST /_emdash/api/revisions/{revisionId}/restore` runs `restoreRevision`, which sets `draft_revision_id` unconditionally, making `GET .../compare` return `hasChanges: true`. Publish on these collections creates the revision row to restore.

## 2. Numbered acceptance criteria

1. `planContentFixes` records an entry with plan-time `compare.hasChanges === true` as a plan-time returned item: `{owner:"emdash", status:"returned_for_review", reason:"pending_draft", collection, entryId, rev, fieldPath, oldValue, newValue, dataPath, field}` (both SEO and data paths). No PUT/POST is issued by planning.
2. `applyContentFix` returns a plan-time returned item as-is with zero new requests (assert `requestLog` stays empty); for a plannable item it re-checks `GET compare` first and returns `pending_draft` with only that GET logged when true (a draft may appear between plan and apply).
3. The test creates the draft genuinely over REST only: pick a dedicated mapped entry, `GET .../revisions`, `POST /_emdash/api/revisions/{id}/restore` with the publish revision, assert `GET .../compare` shows `hasChanges: true` and entry content is unchanged on read-back, then `planContentFixes` yields AC-1, then `applyContentFix` yields AC-2 with an empty log, then `POST .../discard-draft` cleans up and `compare` shows `false` again.
4. The fabricated `hasPendingDraft: true` spread is gone; the full `content-update.test.ts` file still passes; no other test regresses.

## 3. Read-first list

- U1's `.../dev-build-emdash/scripts/content-update.ts` (plan + apply sections) and `.../test/content-update.test.ts` (the pending-draft test to replace)
- EmDash source: `src/api/handlers/revision.ts` (`handleRevisionRestore`), `src/database/repositories/content.ts` (`restoreRevision`, `repo.publish` non-promote path)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Must land first: none (U1 commit is HEAD of this worktree).
- Owns: `.claude/skills/dev-build-emdash/scripts/content-update.ts`, `.claude/skills/dev-build-emdash/test/content-update.test.ts`. Touch nothing else.
- Genuine draft sequence (all with the fixture admin token, `X-EmDash-Request: 1` where the API needs it): `GET /_emdash/api/content/{c}/{id}/revisions` → choose the publish/live revision id → `POST /_emdash/api/revisions/{rid}/restore` (empty body unless the live route demands more; verify against the route file) → `GET .../{c}/{id}/compare` must show `hasChanges: true`. Cleanup: `POST .../{c}/{id}/discard-draft` → compare `false`.
- If the revisions list is empty or restore/discard refuse on this fixture, stop and return a mismatch quoting the live status/body; do not fabricate.
- Keep `ContentFixResult` union and all frozen export signatures unchanged; the plan-time returned item is a `PlannedContentFix` union member unit 2 reads from the landed tree.

## 5. Do-not, reasons and exceptions

- Do not fabricate draft state (no hand-set flags, no SQL, no hand-edited map); the criterion demands a genuine `compare:true` observation. Exception: none.
- Do not change frozen export signatures or the result union; L8 and unit 2 consume them. Exception: none.
- Do not touch the helper, CLIs, or any other file; this remainder is the two owned paths only. Exception: none.
- Do not leave the draft behind; discard it so later tests see a clean entry. Exception: if discard genuinely fails, quarantine to an otherwise-unused entry and report it.
- On any conflict with the live fixture or plan, return a mismatch with evidence instead of changing scope; only a revised brief from A authorizes that change.
- Restated: genuine REST only, frozen signatures, two files only, clean up the draft, mismatch back on conflict.

## 6. Ordered steps

0. Read the section-3 files; dependencies are already installed in this retained worktree. Advisory size: 2 files, under 8 turns.
1. Rewrite the pending-draft test first, red (AC 3-4).
2. Implement AC 1-2 in the library to green.
3. Run the section-7 commands; paste results. Commit only the two owned paths.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/content-update.test.ts
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only these; A runs the full suite. The test takes minutes.

## 8. Done-when, evidence and report

Done when AC 1-4 hold, the section-7 commands pass, and only the two owned paths are committed. Report the commit ID, paste command results with wall time, link each AC to its test, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
