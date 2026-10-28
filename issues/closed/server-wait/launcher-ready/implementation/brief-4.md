# Unit 4 sub-brief: delete startup waits in five dev-build-emdash scripts

## 1. Goal

Every startup wait following a launcher call is deleted from the five
scripts, and `spine.ts` folds its `startLocalhostEmDash` copy into the
kit launcher via `host: "localhost"` (plan D2, D9; brief criteria 3, 4).

## 2. Acceptance criteria

1. `scripts/fill-local.ts`: `pollOrigin` function, `POLL_TIMEOUT_MS`,
   `POLL_INTERVAL_MS` and the call at ~line 348 deleted.
2. `scripts/export.ts`: `pollOrigin` function, `POLL_TIMEOUT_MS`,
   `POLL_INTERVAL_MS` and the call at ~line 235 deleted.
3. `scripts/crawl-compare.ts`: `pollOrigin` function, `POLL_TIMEOUT_MS`,
   `POLL_INTERVAL_MS` and the call at ~line 255 deleted.
4. `scripts/spine.ts`: `pollOrigin` function, `POLL_TIMEOUT_MS`,
   `POLL_INTERVAL_MS` and the call at ~line 523 deleted;
   `startLocalhostEmDash` (~lines 395-419) deleted; its call site
   (~line 515) calls the imported `startLocalEmDash` with
   `host: "localhost"` added. Check which imports (`mkdir`, `unlink`,
   `renderLocalWranglerConfig`, `writeFile` where used only by the copy)
   become unused and remove them. The comment on `startLocalhostEmDash`
   about WebAuthn RP ID moves as a one-liner onto the launcher call if
   context still needs it.
5. `scripts/gate-script-execution.ts`: `waitForOrigin` function,
   `STARTUP_DEADLINE_MS`, `POLL_INTERVAL_MS` deleted; the
   `waitForOrigin`-and-branch block (~lines 137-150) collapses to calling
   `startLocalEmDash` directly — a rejected start propagates as the
   launch failure (main's catch prints it and exits 1). Keep
   `console.log` of the live origin and the verify call; keep
   `server.stop()` in the existing `finally` and the `stopOk` flag.
6. `grep -rn "pollOrigin\|waitForOrigin\|startLocalhostEmDash\
   |POLL_TIMEOUT_MS\|POLL_INTERVAL_MS\|STARTUP_DEADLINE_MS" scripts/`
   returns no hits in these five files (other files' polls stay).
7. `tsc --noEmit` passes on the five files (section 7).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/fill-local.ts` (~lines 40-50,
  140-155, 340-355).
- `export.ts` (~lines 30-50, 95-115, 225-245).
- `crawl-compare.ts` (~lines 40-50, 110-130, 245-260).
- `spine.ts` (~lines 79-80, 255-272, 395-419, 510-530).
- `gate-script-execution.ts` (whole file).
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — signature
  `{ projectPath, port, localId, host? }`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns (edit nowhere else): the five `.ts` script files listed above.

Must land first: unit 1 (launcher). Shared test resource: none.
Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch `POLL_INTERVAL_MS`-named constants in `add-offer.ts`,
  `end-offer.ts`, `launch-core.ts`, `run-upgrade.ts` or live files:
  those polls wait on build/deploy/publish state, not server startup —
  out of scope.
- Do not alter the `CodedError` codes or the non-startup error paths.
- Do not edit `verify-script-execution.js`, `run-site-import`,
  `setup-claim.playwright`, or any test/helper file.
- In `gate-script-execution.ts` do not keep a `GATE_STARTUP_TIMEOUT`
  path: a rejected `startLocalEmDash` already carries the full error;
  rewrapping duplicates it.
- Do not refactor `main()` or `parseArgs`.
- Return a mismatch with evidence instead of changing scope or an
  interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Delete `pollOrigin` + constants in fill-local.ts, export.ts,
   crawl-compare.ts, spine.ts; remove the call lines so the next
   statement follows `startLocalEmDash` directly.
2. spine.ts: delete `startLocalhostEmDash`; call site becomes
   `startLocalEmDash({ projectPath: ctx.projectDir, port, localId,
   host: "localhost" })`.
3. gate-script-execution.ts: delete `waitForOrigin` + constants;
   replace the `started`/`waitForOrigin` branch with the direct flow
   (await launch, log origin, run verifier, stop in finally).
4. Fix now-unused imports across the five files.
5. Run targeted commands.
6. Commit per section 8.

Advisory size: 5 files, under 24 turns.

## 7. Commands

```
akrogon run-check --name u4-scripts-tsc -- tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-emdash/scripts/fill-local.ts .claude/skills/dev-build-emdash/scripts/export.ts .claude/skills/dev-build-emdash/scripts/crawl-compare.ts .claude/skills/dev-build-emdash/scripts/spine.ts .claude/skills/dev-build-emdash/scripts/gate-script-execution.ts
akrogon run-check --name u4-grep -- sh -c '! grep -rnE "pollOrigin|waitForOrigin|startLocalhostEmDash|POLL_TIMEOUT_MS|STARTUP_DEADLINE_MS" .claude/skills/dev-build-emdash/scripts/fill-local.ts .claude/skills/dev-build-emdash/scripts/export.ts .claude/skills/dev-build-emdash/scripts/crawl-compare.ts .claude/skills/dev-build-emdash/scripts/spine.ts .claude/skills/dev-build-emdash/scripts/gate-script-execution.ts && ! grep -n "POLL_INTERVAL_MS" .claude/skills/dev-build-emdash/scripts/fill-local.ts .claude/skills/dev-build-emdash/scripts/export.ts .claude/skills/dev-build-emdash/scripts/crawl-compare.ts .claude/skills/dev-build-emdash/scripts/spine.ts .claude/skills/dev-build-emdash/scripts/gate-script-execution.ts'
```

## 8. Done-when, evidence and report

Commit message:

```
refactor(launcher-ready): drop startup polls in emdash scripts, fold spine localhost copy (unit 4)
```

No `Test-Change` trailer: script files are not test files.

Done when: typecheck green, grep clean, files committed.

Report back with the commit ID and pasted `check <label>: <exit> <path>`
lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
