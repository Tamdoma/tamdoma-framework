# Brief U14: retained backups stay readable (review B finding F6, introduced by U12)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u14 (detached at leaf head `f19bbd933`). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Review B F6. U12 made `deployed_commit_source` a required manifest field (`data/backup-manifest.schema.json`, `scripts/libraries/contracts.ts`) while the manifest `_schema_version` stays `1.0.0`. The live V2 backup `sites/emdash-fleet-v0/20261002T102946Z/manifest.json` was written before the field existed. It is immutable (the bucket is locked 30 days) and an operator can select it with `restore-drill --run-id 20261002T102946Z`. `run-restore-drill.ts` parses the manifest with `parseJson(..., manifestSchema, ...)` and now rejects it with `data must have required property 'deployed_commit_source'`, before any resource is created. Required: a manifest written before the field existed stays readable. The writer keeps recording the field on every new backup.

Meaning of an absent field: every manifest written before U12 took its commit from a push Build's own `commit_hash`, so "absent" reads as `build`. Do not rewrite stored manifests and do not add a default value at parse time; the drill does not use the field.

## 2. Acceptance criteria
1. `deployed_commit_source` is optional in `data/backup-manifest.schema.json` (still `enum: ["build","inferred"]` when present) and optional in the `BackupManifest` type in `scripts/libraries/contracts.ts`. `_schema_version` stays `1.0.0`.
2. The writer (`backup-site.ts`) is NOT changed. Every new manifest still carries the field. A test already asserts this (`test/backup-site.test.ts`); keep it green.
3. Test, red first then green, in `test/restore-drill.test.ts`: a manifest with the exact key set of the stored V2 manifest (all required keys, no `deployed_commit_source`; use synthetic values) read through the existing drill read path (the same fake store and `runRestoreDrill` call the other tests use, with `--run-id` selection) is accepted and the drill proceeds past manifest parsing to the same point the existing happy-path test reaches. Also assert that a manifest carrying an invalid value (`"guess"`) is still rejected, so the enum is not loosened. Extend the existing test file only.
4. No other behavior change. The existing manifest literals in `test/fleet.test.ts` and `test/restore-drill.test.ts` keep their field.

## 3. Read-first list
- `data/backup-manifest.schema.json`, `scripts/libraries/contracts.ts` (`BackupManifest`), `scripts/run-restore-drill.ts` lines 120 to 200, `test/restore-drill.test.ts` (manifest literal near line 79 and the happy-path drill test), `scripts/backup-site.ts` lines 150 to 175 (writer, read only)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- Review B text: `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/review-B.md` section "F6 new"

## 4. Change list and interfaces
- Needs no output from another unit. Lands independently of U13.
- Own paths: `data/backup-manifest.schema.json`, `scripts/libraries/contracts.ts`, `test/restore-drill.test.ts`.
- Shared test resource: none live.
- Do not touch `subroutines/phases/backup.md`: U13 owns it and A adds the one-line note about older manifests after both land.

## 5. Do-not, reasons and exceptions
- Do not bump `_schema_version` or add a second schema: it would reject or fork the stored `1.0.0` manifests. Exception: none.
- Do not make the writer omit the field or add a parse-time default. The field must stay present on every new backup so provenance is never lost. Exception: none.
- Do not edit `scripts/backup-site.ts`, `run-backup.ts`, `backup-store.ts` or `subroutines/phases/backup.md` (U13 owns them). Exception: a revised brief from A.
- Do not edit L8 or L4 files (`.claude/extensions/**`, `.claude/skills/dev-build-emdash/**`, `.claude/skills/dev-cf-workers-deploy/**`), `design.md`, `plan.md`, or anything under `issues/`.
- No `time-travel restore` string, no `git fetch`, no delete under `sites/`. Synthetic values only. Never open or print `.env` files.
- Do not stage `.claude/settings.json`. Stage explicit paths. Add no co-author line to commit messages.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: optional field only, `1.0.0` kept, writer unchanged, no parse default, no edits to U13 paths/L8/L4/issues, synthetic data, settings.json untouched, no co-author, mismatch over scope change.

## 6. Ordered steps
Advisory size: about 3 files, 15 turns or fewer.
1. Write the test of criterion 3 first. See it fail on current code, paste the red output.
2. Make the field optional in the schema and the type.
3. Run section 7 commands. Commit only your chunk with explicit paths: `git commit -m "emdash-fleet-backup U14: manifests written before deployed_commit_source stay readable"`.

## 7. Commands
Install first: `bun install --frozen-lockfile`.
- `bun test ./.claude/skills/admin-emdash-fleet/test` (leading `./` is required).
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- Typecheck of touched files: `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun <touched .ts files>`

## 8. Done-when, evidence and report
Criteria 1 to 4 hold, red then green evidence for the test is pasted, the suite is green, the commit ID is returned. Report these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
