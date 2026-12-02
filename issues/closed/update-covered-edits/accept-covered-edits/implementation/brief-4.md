# Repair unit round 2: markerless-empty precedence and post-abort marker truth

## 1. Goal

Repair two review round-2 findings in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` so the already-committed reproduction cases go green:

- R1 (review F3 remainder): in a markerless consumer, a set variable — including a set-but-empty one — must exit 1 with the missing-marker diagnosis, not the empty-input diagnostic. C4 pins this ordering.
- R2 (review F5): the round-1 reorder moved the merge abort after the marker read. When a consumer paused a matching release merge with `git merge --autostash` while a dirty tracked marker sat unstaged, the abort restores the dirty marker after validation already read the clean one — the update proceeds and overwrites it. The legacy behavior read the post-abort bytes and refused the malformed marker.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts` exits 0 — red now at `empty-variable-markerless` (wrong diagnostic) and would be red at `accept-autostash-marker` (update exits 0 and clobbers the restored marker).
2. `bun .claude/skills/admin-factory-update/test/accept-stop-text.fixtures.ts` exits 0 (currently green — must stay green).
3. `bun .claude/skills/admin-factory-update/test/accept-covered-edits.fixtures.ts` exits 0 (currently green — must stay green).
4. `bun .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts` exits 0 (legacy pause/abort transition preserved).
5. `bun run hooks:typecheck` exits 0.

Tests are written and committed on the lane. You write and edit no test: a test that is wrong or red in a way your correct implementation cannot turn green returns a mismatch with evidence, never a test fix.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `runUpdateWithGenesis` whole, `readMarker`, `readAcceptedEdits`, `handleUnfinishedOp`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-covered-edits/accept-covered-edits/plan.md` — the corrected D1 and D4 entries (search "Corrected in repair round 2").
- The reproduction blocks in `.claude/skills/admin-factory-update/test/accept-validation.fixtures.ts` (tail of file and the `empty-variable` blocks) — read, never edit.

## 4. Change list and needed interfaces

One file: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`. Exactly two changes:

1. **R1 gate order**: move the empty-value gate (`acceptFile === ""` → `FRAMEWORK_UPDATE_ACCEPT is set but empty` exit 1) from its current parse-time position down to immediately after the existing no-marker gate (`acceptFile !== null && !marker.hasMarker` → `FRAMEWORK_UPDATE_ACCEPT is set but no installed release is recorded`). Net effect: markerless consumers report the missing marker for any set variable; consumers with a marker get the empty diagnostic before any file read. The `--check` exclusivity check stays exactly where it is (parse time).

2. **R2 post-abort marker re-check**: immediately after `handleUnfinishedOp(cwd, incoming, args.check)` and the index-empty check (both already positioned after validation from round 1 — do not move them), re-read the marker file `.claude/installed-release` from disk. Three outcomes:
   - File absent, or its trimmed content matches the `installed` value read before the abort: proceed exactly as today.
   - Trimmed content present but failing the 40-hex test: exit 1 with exactly `Installed marker is not a 40-hex SHA` — the same refusal text `readMarker` uses.
   - Trimmed content a valid 40-hex SHA that differs from the pre-abort `installed`: exit 1 with exactly `Marker changed during the merge abort: rerun /admin-factory-update` — a plan computed against the wrong installed release must never apply.
   
   Implement it as a small re-read inline (the file is tiny); do not refactor `readMarker` or extract new shared helpers beyond what these three outcomes need. Note the subtlety: when the file is absent but the pre-abort read had a marker (or vice versa), that is also a "changed" state — treat absence after a present pre-abort read as changed with the same rerun message; absence with a pre-abort markerless state is the normal adoption case and proceeds. For runs without the variable this re-check is unconditional — it guards ordinary updates too (the F5 reproduction uses no variable).

Owned paths: only the runner file. No prerequisites. Worktree creation commit: filled by A below.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red test your correct implementation cannot green is a mismatch with evidence. Reason: the lane owns test changes; the exception is a revised brief from A.
- Do not change any other exit text or reorder anything beyond the two pinned changes. Reason: byte-exact fixtures pin behaviors this brief does not enumerate; the exception is evidence of a contradiction, returned as a mismatch.
- Do not weaken the round-1 ordering: `handleUnfinishedOp` and the index check stay after validation. Reason: F2's protection depends on it; the exception is none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling's edit; to inspect the base use a second worktree instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: nothing that waits on a human, no poll or sleep loops, slow commands once in the foreground with generous timeouts. Re-express a harness denial inside the same grant and identity, never around a secret or grant rule; when nothing permitted answers, return a mismatch with the denial verbatim. Name no env file path on a command line. Reason: no human answers a seat's command, and the rule reaches you only here; there is no exception.

## 6. Ordered steps

1. Apply change 1 (gate order), then change 2 (post-abort re-check), exactly as section 4 pins.
2. Run `bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts` (criterion 1) — all `-ok` lines including `accept-empty-variable-markerless-ok` and `accept-autostash-marker-ok` must print.
3. Run the two other accept fixture files and the legacy transition (criteria 2-4), then typecheck (criterion 5).
4. One commit carrying both changes, message naming the two repairs.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/accept-stop-text.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/accept-covered-edits.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts`
- `bun run hooks:typecheck`

Run them directly in the worktree (A captures proof runs separately). Fixture runs take seconds each; wait in the foreground.

## 8. Done-when, evidence and report

All five commands exit 0 with output pasted. Report in this shape:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
