# Unit 5 sub-brief: delete inline startup loops in live files + live-probe waitReady

## 1. Goal

The three identical inline deadline loops inside each live file's
`fillLocal` helper are deleted, and `admin-emdash-fleet/test/
live-probe.ts` loses `waitReady` plus its three call sites
(plan D9; brief criterion 3).

## 2. Acceptance criteria

1. In each of `test/live/fresh-bringup-live.ts`,
   `test/live/launch-recovery-live.ts`, `test/live/cache-proof-live.ts`
   (all under `.claude/skills/dev-build-emdash/`): inside `fillLocal`,
   the block

   ```ts
   const deadline: number = Date.now() + LOCAL_POLL_MS;
   let up: boolean = false;
   while (Date.now() < deadline) {
     try {
       const res = await fetch(server.origin + "/");
       await res.text();
       up = true;
       break;
     } catch {
       await Bun.sleep(2000);
     }
   }
   if (!up) throw new Error("local EmDash server never answered at " + server.origin);
   ```

   is deleted entirely, so `const bypass = await fetch(...)` follows
   `try {` directly. `const LOCAL_POLL_MS` (or `LOCAL_POLL_MS: number`)
   declaration is deleted if nothing else uses it — grep each file.
2. `admin-emdash-fleet/test/live-probe.ts`: the `waitReady` function
   (~lines 74-85) and its three calls after `startLocalEmDash` (~lines
   135, 221, 230) are deleted. `fetchSearch` calls follow the launches
   directly.
3. No other `await Bun.sleep(2000)` startup usage remains in these
   files (other `Bun.sleep`/`BUILD_POLL_INTERVAL_MS` uses stay — they
   wait on remote builds, not startup).
4. `tsc --noEmit` passes on the four files (section 7).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts`
  (~lines 444-475).
- `.claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts`
  (~lines 477-505).
- `.claude/skills/dev-build-emdash/test/live/cache-proof-live.ts`
  (~lines 493-520).
- `.claude/skills/admin-emdash-fleet/test/live-probe.ts` (~lines 74-85,
  134-135, 220-230).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns (edit nowhere else): the four files listed above.

Must land first: unit 1 (launcher). Shared test resource: none.
Consumed output: none. These files deploy remotely — their proof is
typecheck only (design: change is deletion, proven by typecheck).

## 5. Do-not, reasons and exceptions

- Do not touch `pollUntil` in `cache-proof-live.ts`: it polls edited
  page content, not startup — listed under Kept in the design.
- Do not touch `BUILD_POLL_INTERVAL_MS`/`build polling` blocks: remote
  build waits, out of scope.
- Do not edit any other helper, context type, `log` calls or the
  `fillLocal` signature.
- Do not edit `export-tool.py`, `fleet-runner`, or anything under
  `scripts/libraries/`.
- Do not add replacement waits, sleeps or retries.
- Return a mismatch with evidence instead of changing scope or an
  interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Delete the loop block in each of the three live files; check
   `LOCAL_POLL_MS` usage and delete its declaration if orphaned.
2. live-probe.ts: delete `waitReady` and its three call lines.
3. Run targeted commands.
4. Commit per section 8.

Advisory size: 4 files, under 18 turns.

## 7. Commands

```
akrogon run-check --name u5-live-tsc -- tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts .claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts .claude/skills/admin-emdash-fleet/test/live-probe.ts
akrogon run-check --name u5-grep -- sh -c '! grep -n "waitReady" .claude/skills/admin-emdash-fleet/test/live-probe.ts && ! grep -n "LOCAL_POLL_MS" .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts .claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts && ! grep -n "never answered at" .claude/skills/dev-build-emdash/test/live/'
```

## 8. Done-when, evidence and report

Commit message:

```
refactor(launcher-ready): drop inline startup loops in live files (unit 5)
```

`Test-Change:` trailers required — one per file in the final trailer
block:

```
Test-Change: .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts — removes inline startup loop per launcher-ready design item 2
Test-Change: .claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts — removes inline startup loop per launcher-ready design item 2
Test-Change: .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts — removes inline startup loop per launcher-ready design item 2
Test-Change: .claude/skills/admin-emdash-fleet/test/live-probe.ts — removes waitReady startup wait per launcher-ready design item 2
```

Done when: typecheck green, grep clean, files committed.

Report back with the commit ID and pasted `check <label>: <exit> <path>`
lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
