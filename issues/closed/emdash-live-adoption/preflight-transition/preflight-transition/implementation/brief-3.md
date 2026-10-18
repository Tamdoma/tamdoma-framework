# Brief 3 — U3: WORKER_UPLOADS fix text keeps the static runtime

## 1. Goal

Plan D6. The `WORKER_UPLOADS` convert-fit finding stops advising removal of the recorded upload bucket. It tells the operator to keep the static runtime until a supported path keeps old upload links working, matching the form-uploads lock that old upload links must keep working.

## 2. Acceptance criteria

1. The `WORKER_UPLOADS` finding's `fix` text says to keep the static runtime until a supported path keeps old upload links working; it does not advise removing the bucket.
2. `subroutines/convert.md`'s `WORKER_UPLOADS` row carries the same fix text.
3. The `FORMS_DECLARED` fix text is unchanged (out of the brief's scope).

Planned test already in the leaf diff (do not edit): `a recorded worker.uploads finding keeps the static runtime until old upload links keep working` in `test/convert-fit.test.ts` — it asserts `fix` contains "keep the static runtime" and "old upload links" and does not contain "remove". It was committed red on the leaf branch; your change turns it green.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `uploadFindings` at :601-632, the `fix` at :630.
- `.claude/skills/dev-build-emdash/subroutines/convert.md` — `WORKER_UPLOADS` row at :83.
- `.claude/skills/dev-build-emdash/test/convert-fit.test.ts` — the planned test.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts`
- `.claude/skills/dev-build-emdash/subroutines/convert.md`

Changes:
- `convert-fit.ts:630`: replace `"remove the recorded upload bucket or keep the static runtime until #269"` with `"keep the static runtime until a supported path keeps old upload links working"` (must contain "keep the static runtime" and "old upload links", must not contain "remove").
- `convert.md:83` WORKER_UPLOADS fix column: `keep the static runtime until a supported path keeps old upload links working`.

Prerequisites landed: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch `launch-core.ts`, `deploy-core.ts`, `contracts.ts`, any test file, or the `FORMS_DECLARED` fix — units 1/2 paths, locked tests, or explicitly out of scope.
- Do not run `akrogon verify` or full suites; only the targeted command in section 7.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: out-of-scope edits and test edits are forbidden because the wave runs three workers in parallel on disjoint paths and planned tests are committed; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree if `node_modules` is absent.
2. Edit `convert-fit.ts:630` (AC1).
3. Edit `convert.md:83` (AC2).
4. Run the section-7 command.
5. Commit only the two files, message `fix(convert-fit): WORKER_UPLOADS keeps static runtime until old upload links work`.

Advisory size: ~2 files, under 10 turns.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name 'u3-fit-fix' -- bun test ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts`

## 8. Done-when, evidence and report

The section-7 command exits 0 and the diff touches only the two owned files. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
