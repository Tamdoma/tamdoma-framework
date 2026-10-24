# Unit 2: keep-rule docs in photo-gate.md and runbook.md

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-photo-keep-guard-u2 (detached at leaf HEAD; no install needed — docs only).

## 1. Goal

The two doc surfaces restate the new keep rule: `--reply keep` refuses when an inline-placed page's body changed since its recorded `_content_hashes` entry (or has none), halting `PHOTO_BODY_CHANGED` and naming site, page and the `--reply done --placements` route; it still re-validates entries and re-records `_content_hashes` for pages whose placements are non-inline. Plan decision D6.

## 2. Acceptance criteria

- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` step 6 describes the new rule.
- `.claude/workspaces/seo/satellite-network/runbook.md` `keep` sentences at ~:66 and ~:110 describe the new rule.
- Each rewritten sentence keeps the retained facts (empty-set rule, `--placements` refusal, `PHOTO_ENTRY_INVALID`/`PHOTO_TARGET_UNRESOLVED` halts) where the original text had them.

## 3. Read-first

- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` step 6 (~:44).
- `.claude/workspaces/seo/satellite-network/runbook.md` ~:66 and ~:110.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the two files above. No prerequisites; no shared test resource.

- `photo-gate.md` step 6: keep still re-reads each site's `photos.json` entries, re-validates them through the same checks a done reply applies, and rewrites `_content_hashes` from current page bodies — but only for pages whose placements are non-inline. A page holding an inline `<block-index>:before|after` target whose body hash differs from its recorded entry, or that has no recorded entry, halts `PHOTO_BODY_CHANGED` naming site, page and the `--reply done --placements` route before any `photos.json` write; `--placements` stays refused with keep; a missing or unparseable `photos.json` still counts as the empty set; a deleted photo file still halts `PHOTO_ENTRY_INVALID` and an unresolvable target `PHOTO_TARGET_UNRESOLVED`.
- `runbook.md` :66 sentence ("`--reply keep` re-validates existing placements and re-records `_content_hashes`"): extend with the refusal rule — keep halts `PHOTO_BODY_CHANGED` when an inline-placed page's body changed or is unrecorded, and the operator re-places through `--reply done --placements`.
- `runbook.md` :110 clause ("or `keep` to re-validate existing placements and re-record `_content_hashes` from current page bodies"): same update — keep re-records for non-inline placements and refuses a changed or unrecorded inline-placed body with `PHOTO_BODY_CHANGED`, routing the operator to `--reply done --placements`.

Match each file's own sentence style; do not reformat surrounding text.

## 5. Do-not, reasons and exceptions

- Do not edit `photo-gate.ts` or any script/test — U1 owns them; touching them collides on cherry-pick. Exception: none.
- Do not restate the rule as "keep re-records every hash" — that is the defect being removed (the hash becomes false evidence over a moved photo). Exception: none.
- Do not change `renderer_upgrade_path`, favicon, folders or unrelated runbook text. Exception: none.

Restated: code and tests belong to U1 and the lock; stale-rule wording is the bug; the only exception is a revised brief from A.

## 6. Ordered steps

1. Rewrite `photo-gate.md` step 6.
2. Rewrite the two `runbook.md` sentences.
3. Grep both files for `keep` and confirm no other sentence still claims hash re-recording over changed bodies.
4. Commit.

Advisory size: 2 files, under 10 turns.

## 7. Commands

No test command is named for this unit; run none. Commit your edits with a `docs(photo-gate):` subject.

## 8. Done-when, evidence and report

All criteria in section 2 hold and the worktree has one commit with your changes. Report the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
