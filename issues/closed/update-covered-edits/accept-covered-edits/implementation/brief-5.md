# Repair unit round 3: empty-input refusal ahead of release delegation

## 1. Goal

Repair one review round-3 finding in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` so the already-committed reproduction case goes green:

- R1 (review F6): an explicitly empty accept variable bypasses validation when the installed updater delegates to an explicitly selected older release. The delegating parent exits on the child before ever reaching the empty gate, and the older updater has no accept validation — so `--overwrite` proceeds and rewrites local edits. The gates must run in the process that first reads the environment, ahead of the delegation handoff.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/admin-factory-update/test/framework-history/accept-release-runner.fixtures.ts` exits 0 — red now at `empty-variable-delegation` (exit 0 with the delegation banner instead of the refusal); its two earlier cases must stay green.
2. `bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts` exits 0 — all 13 cases, including the empty-variable trio and the markerless diagnosis (currently green — must stay green).
3. `bun .claude/skills/admin-factory-update/test/accept-stop-text.fixtures.ts` exits 0 (currently green).
4. `bun .claude/skills/admin-factory-update/test/accept-covered-edits.fixtures.ts` exits 0 (currently green).
5. `bun .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts` exits 0 (legacy transition preserved).
6. `bun run hooks:typecheck` exits 0.

Tests are written and committed on the lane. You write and edit no test: a test that is wrong or red in a way your correct implementation cannot turn green returns a mismatch with evidence, never a test fix.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `runUpdateWithGenesis` whole, `runReleaseRunner`, `readMarker`, the gate cluster around the empty check.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-covered-edits/accept-covered-edits/plan.md` — the round-3 corrected D1 entry (search "Corrected in repair round 3").
- The reproduction block at the tail of `.claude/skills/admin-factory-update/test/framework-history/accept-release-runner.fixtures.ts` — read, never edit.

## 4. Change list and needed interfaces

One file: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`. One change:

**Move the gates ahead of delegation.** Today the order in `runUpdateWithGenesis` is: `runReleaseRunner` (which may delegate and `process.exit`), then the incoming-reserved print, then `readMarker`, then the no-marker gate, then the empty gate. Move the `runReleaseRunner(cwd, incoming, incomingTree)` call down so the order becomes: incoming-reserved print, `readMarker`, no-marker gate, empty gate, `runReleaseRunner`, then everything else unchanged. Do not move anything else: `--check` exclusivity keeps its parse-time position, the reserved print stays exactly where it is relative to `readMarker`, and the post-abort marker re-check stays untouched.

Why this is safe and correct (do not deviate): the incoming tree and reserved list are commit reads unaffected by the marker read; the marker read is pure; both gates are generation-invariant (`undefined` means unset, empty means invalid input, no-marker-plus-variable means the missing-marker diagnosis), so the parent validating them before handing control loses nothing — a child that survives delegation re-runs the same gates on unchanged inputs. A markerless consumer whose incoming runner is the same generation never delegates, so its own no-marker gate still fires ahead of the empty gate and criterion 4's diagnosis survives.

Owned paths: only the runner file. No prerequisites. Worktree creation commit: filled by A below.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red test your correct implementation cannot green is a mismatch with evidence. Reason: the lane owns test changes; the exception is a revised brief from A.
- Do not reorder anything beyond the one pinned move — no refactors, no comment rewrites beyond what the moved lines need. Reason: byte-exact fixtures pin behaviors this brief does not enumerate; the exception is evidence of a contradiction, returned as a mismatch.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling's edit; to inspect the base use a second worktree instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: nothing that waits on a human, no poll or sleep loops, slow commands once in the foreground with generous timeouts. Re-express a harness denial inside the same grant and identity, never around a secret or grant rule; when nothing permitted answers, return a mismatch with the denial verbatim. Name no env file path on a command line. Reason: no human answers a seat's command, and the rule reaches you only here; there is no exception.

## 6. Ordered steps

1. Apply the move exactly as section 4 pins.
2. Run the six commands in section 7; each must print its `-ok` lines and exit 0.
3. One commit carrying the change, message naming the repair.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun .claude/skills/admin-factory-update/test/framework-history/accept-release-runner.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/accept-stop-text.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/accept-covered-edits.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts`
- `bun run hooks:typecheck`

Run them directly in the worktree (A captures proof runs separately). Fixture runs take seconds each; wait in the foreground.

## 8. Done-when, evidence and report

All six commands exit 0 with output pasted. Report in this shape:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
