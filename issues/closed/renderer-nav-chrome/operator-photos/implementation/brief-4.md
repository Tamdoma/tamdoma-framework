# Brief-4: photo review finding and gate handling (U4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/operator-photos-u4`

## 1. Goal

Implement plan D8 (review half) and D12: a new `photo` finding kind in the review records, gate handling in `verify-rendered-review.ts`, and the reviewer rules for placement-mix P2 and opaque-surface contrast.

## 2. Numbered acceptance criteria

1. `parseFinding` accepts `{kind: "photo", photos_path, entry_index, failure}` with non-empty `photos_path`/`failure` and integer `entry_index`, and rejects a missing field or wrong type with `SITE_REVIEW_INVALID`. No schema file change (schema `findings` is an open array). Verified by valid plus three invalid cases in the records test.
2. `verify-rendered-review.ts` halts `PHOTO_REPAIR_REQUIRED` naming site and entry (`site=<id> photos=<path> entry=<n>`) when a failed review carries a photo finding, mirroring the `PAGE_CONTENT_REPAIR_REQUIRED` path (blocks with no repair file). Photo findings never produce repair entries. Verified by a test driving the merge path or the script's existing test harness.
3. `rendered-satellite-review.md` gains two rules: a site-level placement mix repeated across sites is a P2 fail with `photo` finding; text over photos passes P1 contrast only when the PNG shows an opaque surface covering the text and the emitted classes are the stamped `surface_foreground` pair. Verified by inspection (doc-only) plus the section 7 contracts check.
4. `rendered-review-verify.md` documents the `PHOTO_REPAIR_REQUIRED` halt. Verified by inspection plus contracts check.
5. All existing review-records and verify tests pass unmodified in behavior. Verified by running those test files.

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-review-records.ts` (`ReviewFinding` union, `parseFinding`, merge-adjacent helpers)
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts` (pattern to copy)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (merge block: module_defect and page_content handling to mirror)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (P1/P2 and findings-map sections to extend)
- This skill folder's `ponytail.md` (in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/_shared/libraries/satellite-review-records.ts` (edit): `ReviewFinding` gains `{kind: "photo"; photos_path: string; entry_index: number; failure: string}` plus `parseFinding` branch
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts` (edit): criterion 1 cases
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (edit): photo-finding halt in the merge block
- Verify test: extend the existing verify test file if one exists, else add a focused test driving the same merge logic
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (edit): criterion 3 rules
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (edit): criterion 4 halt doc

Prerequisites landed: none. Shared resource: none. The gate (U5) and audit (U6) consume the finding shape as fixed here.

## 5. Do-not, reasons and exceptions

- Do not change `site-review.schema.json`. Its `findings` array is open and the TS parser is the enforcing owner; a schema edit is redundant surface. Exception: contracts:verify proves otherwise, then report it as a mismatch first.
- Do not emit repair entries for photo findings. Placement is agent judgment re-run through the gate, not a slot swap the repair runner can apply. Exception: none.
- Do not touch `audit-core.ts`. U6 owns the audit engine; same-directory parallel edits risk a conflicting pick. Exception: none.
- Do not write files under `issues/`. Leaf artifacts live only in the registered checkout or the pick fails. Exception: none.
- Do not widen scope on a conflict; return a mismatch with evidence naming the conflicting requirement and smallest brief correction. Exception: a revised brief from B authorizing the change.
- Reasons restated: the schema is already open, repairs cannot express placement re-runs, U6 owns the audit engine, `issues/` files break the pick, and scope changes need a revised brief.

## 6. Ordered steps

1. Write failing records tests (criterion 1), then the `ReviewFinding` union member and `parseFinding` branch. Red then green.
2. Write a failing merge test (criterion 2), then the `PHOTO_REPAIR_REQUIRED` halt mirroring the page_content path. Red then green.
3. Extend `rendered-satellite-review.md` findings map plus P1/P2 rules (criterion 3) and `rendered-review-verify.md` halts (criterion 4); grep each doc for every claim describing the changed surface so no second stale claim survives.
4. Run the existing records and verify test files (criterion 5) and section 7 commands.

Advisory size: about 5 files, under 24 turns (at least four turns per file). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup once: `bun install` in the worktree. Then only:

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; bun run hooks:parity && bun run contracts:verify
```

Targeted checks for red/green turns: the records and verify test files via `bun test ./<path>`.

## 8. Done-when, evidence and report

Done when criteria 1-5 pass, the section 7 suite is green, and no file outside section 4 changed. Paste command results. Name limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
