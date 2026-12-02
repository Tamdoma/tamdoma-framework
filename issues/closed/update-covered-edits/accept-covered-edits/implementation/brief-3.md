# Repair unit: updater accept-input ordering and stop-text keying

## 1. Goal

Repair three review findings (round 1) in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` so the already-committed reproduction cases go green:

- R1 (review F1): the exit-2 guidance keys on the wrong list. After every local edit is accepted, a run that still stops on shared-root stops alone must print only the bare seed line — no `FRAMEWORK_UPDATE_ACCEPT`, no commits. The guidance condition becomes `remainingEdits.length > 0` instead of `plan.localEdits.length > 0`. (`remainingEdits` is already computed above the gate.)
- R2 (review F2): invalid accept input must exit 1 before the first mutation. Today `handleUnfinishedOp` runs before validation, so a blank-reason refusal against a paused matching release merge first `git merge --abort`s — destroying the merge and clearing the staged release paths. Move validation ahead of it.
- R3 (review F3): a set-but-empty variable is set, never absent. `process.env["FRAMEWORK_UPDATE_ACCEPT"]` `undefined` means unset; any other value (including `""`) is the accept file path. An explicitly empty value exits 1 with exactly `FRAMEWORK_UPDATE_ACCEPT is set but empty`.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts` exits 0 (it is red on the lane head now: `empty-variable-check` exits 0 instead of 1, the empty cases after it never ran, and `paused-merge-blank-reason` would lose `MERGE_HEAD`).
2. `bun .claude/skills/admin-factory-update/test/accept-stop-text.fixtures.ts` exits 0 (red now: `mixed-after-acceptance` stderr still carries the guidance).
3. `bun .claude/skills/admin-factory-update/test/accept-covered-edits.fixtures.ts` exits 0 (currently green — must stay green).
4. `bun run hooks:typecheck` exits 0.
5. `bun .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts` exits 0 — this is the legacy pause/abort transition the reorder must preserve.

Tests are already written and committed on the lane at `eb1b98c66d` (reproductions) plus the earlier test commit. You write and edit no test: a test that is wrong or red in a way your correct implementation cannot turn green returns a mismatch with evidence, never a test fix.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — the whole `runUpdateWithGenesis` function plus `readAcceptedEdits`, `handleUnfinishedOp`, `readMarker`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-covered-edits/accept-covered-edits/plan.md` — the corrected D1, D4 and D6 entries (search "Corrected in repair round 1").
- The reproduction blocks at the tail of `.claude/skills/admin-factory-update/test/accept-validation.fixtures.ts` and the `mixed-after-acceptance` block inside `.claude/skills/admin-factory-update/test/accept-stop-text.fixtures.ts` — read, never edit.

## 4. Change list and needed interfaces

One file: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`. Concrete changes:

1. Parse-time (R3): today `acceptFile` becomes null when the env value is empty. Change so only `undefined` collapses to null. Directly after the existing exclusivity check (`acceptFile !== null && args.check` → `FRAMEWORK_UPDATE_ACCEPT and --check are exclusive`), add the empty gate: when `acceptFile === ""` fail with exactly `FRAMEWORK_UPDATE_ACCEPT is set but empty` exit 1, in the same `failBoth` style. This ordering is pinned: with `--check` the exclusivity message fires; without it the empty message fires; both fire ahead of the later no-marker gate.

2. Keying (R1): in the exit-2 stop block, the guidance condition `plan.localEdits.length > 0` becomes `remainingEdits.length > 0`. Nothing else in that block changes — text, ordering and `SEED_LINE` stay byte-identical.

3. Ordering (R2): move `handleUnfinishedOp(cwd, incoming, args.check)` and the index-empty check (`git diff --cached --quiet` → `Index is not empty`) so they run after `readAcceptedEdits` validation and before `printRefusalsAndExit(plan.refusals)`. Net order: incoming reserved print → `readMarker` → no-marker gate → installed reserved print → HEAD reads and trees → provenance → `planUpdate` → validation → `handleUnfinishedOp` → index-empty check → refusal print. Do not move the reserved prints or the marker/no-marker gate. Verified safe: `.claude/installed-release` is consumer-side only (never in a release tree), so a paused merge never touches the marker file and reading it before the abort sees the same bytes as after; trees, HEAD and provenance are commit/object reads unaffected by the abort; `readWorktree()` already runs later. For runs without the variable, validation is inert and the relative order of `handleUnfinishedOp` against the refusal print is unchanged, so existing fixtures keep their exact outputs.

Owned paths: only the runner file. No prerequisites, no shared resources. Worktree creation commit: filled by A below.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red test your correct implementation cannot green is a mismatch with evidence. Reason: the lane owns test changes; the exception is a revised brief from A.
- Do not change any exit text other than adding the empty-variable message exactly as pinned. Reason: several fixtures pin stderr byte-exactly; the exception is a revised brief.
- Do not restructure beyond the three changes (no helper extraction, no reordering of unrelated blocks). Reason: byte-exact fixtures pin behaviors this brief does not enumerate; the exception is evidence an existing behavior contradicts the criteria, returned as a mismatch.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling's edit; to inspect the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: nothing that waits on a human, no poll or sleep loops, a slow command once in the foreground with the timeout above its expected time. Re-express a harness denial inside the same grant and identity, never around a secret or grant rule; when nothing permitted answers, return a mismatch with the denial verbatim. Name no env file path on a command line. Reason: no human answers a seat's command, and the rule reaches you only here; there is no exception.

## 6. Ordered steps

1. Apply change 1 (empty gate), change 2 (keying), change 3 (ordering), each exactly as section 4 pins.
2. Run `bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts` (criterion 1), then `accept-stop-text.fixtures.ts` (criterion 2), then `accept-covered-edits.fixtures.ts` (criterion 3). Each must print its `-ok` lines and exit 0.
3. Run `bun run hooks:typecheck` (criterion 4) and `bun .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts` (criterion 5).
4. One commit carrying all three changes, message naming the three repairs.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun .claude/skills/admin-factory-update/test/accept-validation.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/accept-stop-text.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/accept-covered-edits.fixtures.ts`
- `bun .claude/skills/admin-factory-update/test/framework-history/transition-single.fixtures.ts`
- `bun run hooks:typecheck`

Run them directly in the worktree; you do not need `akrogon run-check` (A captures the proof runs). The fixture commands take seconds each (they spawn synthetic repos); set the timeout generously and wait in the foreground.

## 8. Done-when, evidence and report

All five commands exit 0 with output pasted. Report in this shape:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
