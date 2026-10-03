# Brief U10: serialize fleet-file registration (review B finding F1)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u10 (detached at leaf head `8095ca722`). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Two client launches reach `emdash-fleet-register` at the same time and share one `EMDASH_FLEET_FILE`. Today `runRegister` (`scripts/run-register.ts`) reads the fleet, `addSite`s, then rewrites the whole file with no serialization, so the second write drops the first site. Both runs report success and the lost site is never backed up again. Make the read, add and write one critical section so two concurrent registrations both survive. Plan decisions D4, D12 refined.

## 2. Acceptance criteria
1. Two `runRegister` calls on the same fleet path, started together with the read of each allowed to happen before either write (use an injected `writeFile`/`spawn` that yields), both succeed and the file holds both sites plus any pre-existing ones. A test fails on the current code (red) and passes after (green).
2. Re-registering an existing site still leaves the file byte-identical and takes no write (existing idempotency test stays green).
3. The lock is released on success and on a thrown error (the lock file is absent after a `runRegister` that halts mid-way).
4. A lock that cannot be acquired within a bounded wait halts with a new `FleetHalt` code `FLEET_FILE_LOCKED` whose context names the lock path and the lock age in seconds. No silent break of a stale lock.
5. The critical section covers only read, `addSite` and write. The backup run (spawn) and the R2 reads stay outside it, so one slow backup does not hold other registrations.

## 3. Read-first list
- `.claude/skills/admin-emdash-fleet/scripts/run-register.ts` (lines around `readFleet`, `addSite`, `deps.writeFile`), `scripts/libraries/fleet.ts` (`readFleet`, `addSite`), `scripts/libraries/halt.ts`, `test/register.test.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/review-B.md` section F1 and `review-B-evidence.json` key `register_concurrency`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
- New `scripts/libraries/fleet-lock.ts`: `withFleetLock<T>(fleetPath: string, run: () => Promise<T>, options?): Promise<T>`. Acquire `<fleetPath>.lock` with `fs.openSync(path, "wx")` (exclusive create), retry with a short fixed delay up to a bounded total wait (about 10 s), release in `finally` by closing and unlinking. Use the standard library only, no new dependency.
- `scripts/run-register.ts`: wrap the read, `addSite`, write block in `withFleetLock(fleetPath, ...)`. Keep `deps.writeFile` as the write seam. The timing seam for tests (delay and wait bound) is an optional parameter with production defaults, not a global.
- `scripts/libraries/halt.ts`: add `FLEET_FILE_LOCKED` to the union. You own this one edit in `halt.ts`.
- `test/register.test.ts`: add the concurrency test and the lock-release test. Extend, do not add a new file unless needed. A small `test/fleet-lock.test.ts` is allowed for criterion 4.
- `subroutines/phases/register.md`: one sentence that registration is serialized by `<fleet file>.lock` and what to do on `FLEET_FILE_LOCKED` (remove the lock only after confirming no register is running).

## 5. Do-not, reasons and exceptions
- Do not touch `scripts/backup-site.ts`, `scripts/run-backup.ts`, `scripts/libraries/{fleet,cf-builds,deployed-commit,contracts}.ts`, or `test/backup-site.test.ts`, `test/run-backup.test.ts`: unit U11 owns them and runs in parallel, so any edit there conflicts at landing. Exception: none.
- Do not auto-delete a stale lock. A crashed register leaves the lock and a silent break could let two writers in. The halt names the path and age so the operator decides. Exception: none.
- Do not add a dependency or an interpreted-string log. Context goes in structured halt fields.
- Do not stage `.claude/settings.json`. Stage explicit paths. Add no co-author line to the commit message.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: only the register path and its lock, no edits in U11's files, no stale-lock auto-break, no dependency, settings.json untouched, no co-author, mismatch over scope change.

## 6. Ordered steps
Advisory size: about 4 files, 20 turns or fewer.
1. `test/register.test.ts`: write the concurrency test (criterion 1) and see it fail on the current code. Paste the red output.
2. `halt.ts` then `fleet-lock.ts` (criteria 3, 4, 5), a small test for the bounded wait and the lock-held halt.
3. Wire `run-register.ts` (criteria 1, 2, 5). Green the tests.
4. `register.md` sentence.
5. Run the commands in section 7. Commit only your chunk with explicit paths: `git add <paths>` then `git commit -m "emdash-fleet-backup U10: serialize fleet file registration"`.

## 7. Commands
Install first: `bun install --frozen-lockfile`.
- `bun test ./.claude/skills/admin-emdash-fleet/test` (leading `./` is required).
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- Typecheck of touched files: `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun <touched .ts files>`

## 8. Done-when, evidence and report
Criteria 1 to 5 hold, the red then green evidence for the concurrency test is pasted, the suite is green, the commit ID is returned. Report these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
