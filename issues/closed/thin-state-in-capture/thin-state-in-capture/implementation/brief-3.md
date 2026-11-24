# Unit 3: review-doc wording for (section, state) coverage (leaf thin-state-in-capture, plan D5)

## 1. Goal

The finished-site-review subroutine doc describes the looked-at selection as covering every (section name, declared state) pair instead of every section name. Plan decision D5.

## 2. Numbered acceptance criteria

1. `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` line ~67: the `routes[]` description's "the smallest member set showing every section name in `structure_signature`" reads as covering every (section name, declared state) pair in `structure_signature` — e.g. "the smallest member set showing every (section name, declared state) pair in `structure_signature`". No other line changes.
2. No test output is produced: this is a doc-only unit (plan names no proof command for doc lines).

## 3. Read-first list

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — the manifest-shape paragraph around line 67.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Edit only `finished-site-review.md`. Owned path: that file.
- Wave: 1, no prerequisites. Worktree created at commit `3b12262d9db3defcfce6881bc9a2783a85169469`.
- Keep the edit minimal — one phrase. The rest of the description (rules list, evidence fields) is unchanged; the `structure_signature` evidence read by Step 2 gains an optional `state` per section automatically.

## 5. Do-not, reasons and exceptions

- Do not touch code or tests; do not rewrite other sentences of the doc — outside scope; a doc line contradicting the change returns as mismatch instead.
- Do not run `git stash` (shared stash). One final commit: if interim commits exist, `git reset --soft 3b12262d9db3defcfce6881bc9a2783a85169469` then a single `git commit`.
- The file is a test-verify subroutine doc read by the reviewing model; wording must stay literal and technical, no marketing rewording.

Restated: one phrase in one doc; mismatch over scope; one commit, no stash.

## 6. Ordered steps

1. Edit the phrase per criterion 1.
2. Commit per section 5.

Advisory size: 1 file, ~4 turns.

## 7. Commands

None — doc-only unit; no targeted tests named.

## 8. Done-when, evidence and report

Phrase updated, one commit, report filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
