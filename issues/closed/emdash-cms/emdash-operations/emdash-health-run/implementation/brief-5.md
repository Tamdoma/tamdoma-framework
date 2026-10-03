# Brief 5: typecheck file list + fixture README finalization

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run-u5
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Plan U5 (done-criterion 9): add every new `.ts` file this leaf created to the `skills:typecheck` file list in `package.json`, verify `bun run skills:typecheck` passes, and finalize `test/fixtures/health/README.md` if live captures landed.

## 2. Acceptance criteria

1. `package.json` `skills:typecheck` lists, alphabetically/positionally consistent with existing `admin-emdash-fleet` entries: every new file under `.claude/skills/admin-emdash-fleet/scripts/` (`health-site.ts`, `run-health.ts`, `run-watch-install.ts`, `run-alert-test.ts`, `libraries/health-checks.ts`, `libraries/health-graphql.ts`), `kit/fleet-watch/*.ts`, `test/health-*.test.ts`, `test/plan-watch.test.ts`, `test/watch-install.test.ts`, `test/alert-test.test.ts`, and any other `.ts` added under the skill this leaf created (verify with `git diff --name-only <base>...HEAD | grep '\.ts$'`).
2. `bun run skills:typecheck` exits 0.
3. If `test/fixtures/health/live/` exists, its README section documents capture date + command per file.
4. `bun run test:emdash-fleet` passes at head.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `package.json` `skills:typecheck` entry (one long line, ~L103)
- `git diff --name-only f8668fbccf057d8eedbd9147899ced04150b92ab...HEAD` for the file list
- `.claude/skills/admin-emdash-fleet/test/fixtures/health/README.md`

## 4. Change list and interfaces

Owned: `package.json`; `test/fixtures/health/README.md` (only if live captures landed). Nothing else.

## 5. Do-not, reasons, exceptions

- One-line list edit in `package.json`; no reformat. Exception: none.
- Do not add files that don't exist; the list must match the diff exactly. Exception: none.
- Mismatch over scope change. Exception: revised brief from A.

## 6. Ordered steps (~2 files, under 15 turns)

1. `git diff --name-only` for new `.ts`; append to the skills:typecheck list.
2. `bun run skills:typecheck` → fix list until rc 0.
3. `bun run test:emdash-fleet` sanity.
4. README note if live fixtures exist. Commit.

## 7. Commands

- `bun run skills:typecheck`
- `bun run test:emdash-fleet`
- `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

Commit on detached HEAD; return commit ID +

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
