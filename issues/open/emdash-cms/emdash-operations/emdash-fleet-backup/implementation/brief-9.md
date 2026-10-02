# Brief U9: skill entry, scripts registration, docs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u9 (detached at leaf head after waves 1 to 3 landed). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Make the skill discoverable and registered: `SKILL.md`, root `package.json` entries, the skill count in `docs/reference-index.md`, and an `EMDASH_FLEET_FILE` line in the env template. Plan decisions D1, D13 and the Doc checklist. Prerequisite landed: U1 to U8. Owns exactly: `.claude/skills/admin-emdash-fleet/SKILL.md`, root `package.json`, `docs/reference-index.md`, `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template`, plus a regenerated skill-dependencies file only if `bun run generate:deps` changes tracked output. Shared test resource: none.

## 2. Acceptance criteria
1. `SKILL.md` follows the shape of `.claude/skills/dev-cf-workers-deploy/SKILL.md` and the `_template` skill: frontmatter valid for `bun run skills:scan`, the `!` inject-context header line for `admin-emdash-fleet`, `routes:` with `setup`, `backup`, `restore-drill`, `register`, `schedule-install` each pointing at `phases/<name>`, plus `default: [phases/backup]`, and a `## Subroutines` catalog naming each route's Bash command (read the five `subroutines/phases/*.md` for the exact commands).
2. Root `package.json` gains `"test:emdash-fleet": "bun test ./.claude/skills/admin-emdash-fleet/test"` next to `test:cf-workers-deploy`, and the `skills:typecheck` file list gains `.claude/skills/admin-emdash-fleet/scripts/*.ts`, `.claude/skills/admin-emdash-fleet/scripts/libraries/*.ts` and `.claude/skills/admin-emdash-fleet/test/*.test.ts` (use the same glob or explicit-file style the list already uses; add `--resolveJsonModule` only if the list lacks it and the new files need it).
3. `docs/reference-index.md` line 5: `87 skills` becomes `88 skills`.
4. `emdash-env.template` gains one `EMDASH_FLEET_FILE=` line with the file's existing comment style, saying it is the absolute path of the agency fleet file read by `register`.
5. Passing: `bun run skills:scan`, `bun run skills:typecheck`, `bun run test:emdash-fleet`, `bun run hooks:parity`, `bun run contracts:verify`.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/plan.md` (D1, Doc checklist, U9)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` and `.claude/skills/_template/`
- `.claude/skills/admin-emdash-fleet/subroutines/phases/*.md`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
Only the five paths in section 1. No script or test edits. If `skills:scan` or `skills:typecheck` fails because of a file outside your owned paths, return a mismatch, do not edit it.

## 5. Do-not, reasons, exceptions
- Do not edit files under `scripts/`, `test/`, `subroutines/` or `data/` (units U1 to U8 own them). Exception: none.
- Do not stage `.claude/settings.json`, stage explicit paths. Never add a co-author line to the commit.
- Do not open or print any `.env` file. Exception: none.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: owned paths only, settings.json untouched, no `.env`, no co-author, mismatch over scope change.

## 6. Ordered steps (about 4 files, under 20 turns)
1. `bun install --frozen-lockfile`.
2. Write `SKILL.md`, run `bun run skills:scan`.
3. Edit `package.json`, `docs/reference-index.md`, `emdash-env.template`.
4. Run the section 7 commands. Run `bun run generate:deps` and include its output only if tracked files change.
5. Commit: `emdash-fleet-backup U9: skill entry and registration`.

## 7. Commands
- `bun run skills:scan`
- `bun run skills:typecheck`
- `bun run test:emdash-fleet`
- AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'

## 8. Done-when, evidence and report
Every criterion passes with pasted output.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.
