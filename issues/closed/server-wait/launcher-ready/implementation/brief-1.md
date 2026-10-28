# Unit 1 sub-brief: awaited kit launcher + host option + byte-synced copy

## 1. Goal

`startLocalEmDash` awaits `bunx astro dev --background`, returning only
once the server listens and rejecting loudly when it cannot (plan D1-D4,
D8; brief done-criteria 1, 2, 6).

## 2. Acceptance criteria

1. `startLocalEmDash` resolves only after the spawned `bunx astro dev
   --background` process exits 0.
2. On non-zero exit it removes `.emdash/wrangler.local.jsonc`
   (`rm(configPath, { force: true })`), then throws an `Error` whose
   message contains the joined command line (`bunx astro dev
   --background --host 127.0.0.1 --port <port>`), the project path, the
   origin, the exit code, and `<project>/.astro/dev.log`. No server stop
   is issued on failure.
3. `renderLocalWranglerConfig({ localId, port, host? })` and
   `startLocalEmDash({ projectPath, port, localId, host? })` take an
   optional `host` defaulting to `"127.0.0.1"`; `origin` is
   `http://<host>:<port>` and feeds `vars.EMDASH_SITE_URL`, the `SITE`
   process env and the `EMDASH_SITE_URL` process env. The spawn always
   binds `--host 127.0.0.1`.
4. `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/
   local-dev.ts` is byte-identical to the kit file after the change.
5. Every existing `{ localId, port }` caller still compiles and produces
   the `127.0.0.1` config it produces today.
6. `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/
   local-dev.test.ts` is green (8 tests), including the live-start and
   dead-start cases.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — the file.
- `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/
  local-dev.ts` — the copy (currently lacks `--background`).
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` —
  the committed planned tests (do not edit).
- `~/.bun/install/cache/astro@7.3.3@@@1/dist/cli/server.js` `background`
  (lines ~111-168) + `dist/core/dev/lockfile.js` — exit 0 only after the
  `.astro/dev.json` lock is written; exit 1 on child death/timeout; log
  at `.astro/dev.log`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns (edit nowhere else):

- `kit/emdash/local-dev.ts` — implementation below.
- `test/emdash-kit/site/src/emdash/local-dev.ts` — overwrite with the
  edited kit file byte-for-byte.

Interfaces other units depend on (locked):

```ts
renderLocalWranglerConfig(input: {
  localId: string; port: number; host?: string;
}): LocalWranglerConfig
startLocalEmDash(input: {
  projectPath: string; port: number; localId: string; host?: string;
}): Promise<LocalEmDash> // { origin: `http://${host}:${port}`, stop }
```

Implementation: keep the config `vars` shape; `host` defaults
`"127.0.0.1"`; spawn `Bun.spawn` once into `const proc` and
`await proc.exited`; on non-zero rm the config then throw; on zero
return the same `{ origin, stop }` handle (stop unchanged).
Spawn env gains `EMDASH_SITE_URL: origin` beside `SITE: origin` and
`EMDASH_LOCAL_WRANGLER_CONFIG`. Error message: one interpolated string
naming the command, project path, origin, exit code and the dev.log
path. Update the file's doc comments only where they describe awaiting
and failure behavior.

Must land first: nothing (wave 1). Shared test resource: none.
Consumed by every later unit — keep the signatures exact.

## 5. Do-not, reasons and exceptions

- Do not edit `local-dev.test.ts` or any other test: tests are A's,
  written and committed already. A red planned test after correct code
  is a mismatch returned to A, not a test fix.
- Do not poll, add sleeps, or wrap `exited` in a retry: the background
  process IS the readiness event; adding a second clock recreates the
  bug this leaf removes.
- Do not issue `astro dev stop` on the failure path: on child death the
  child is gone; on Astro's 30 s timeout it SIGTERMs and exits 1 without
  awaiting — a stop call could hit a stale lock.
- Do not pass `--host localhost` to the spawn: bind stays 127.0.0.1;
  `localhost` is the published origin only (verified: Bun fetch
  `http://localhost:<port>` answers a 127.0.0.1-bound server).
- Do not change `stop()`, `LocalEmDash`, `LocalWranglerConfig` shapes.
- Do not refactor `freePort`, fixtures, or touch other files.
- Return a mismatch with evidence instead of changing scope or an
  interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Edit `kit/emdash/local-dev.ts`: host param (D3), await `exited` (D1),
   failure path (D1), env (D4), doc comments. (criteria 1-3)
2. Copy the kit file over `test/emdash-kit/site/src/emdash/local-dev.ts`
   byte-for-byte. (criterion 4)
3. `bun install --frozen-lockfile --backend=copyfile` under
   `flock "$(git rev-parse --git-path akrogon-install.lock)"` if
   node_modules absent.
4. Run the targeted command (section 7). Green expected in ~1-4 min
   (fixture install + astro boot). A red after correct code is a
   mismatch return, not an edit.
5. Commit only your two files with the message in section 8.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Targeted (through run-check, from the worktree root):

```
akrogon run-check --name u1-local-dev -- bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts
```

Plus a byte-identity spot check:

```
akrogon run-check --name u1-copy -- cmp -s .claude/skills/dev-build-astro/kit/emdash/local-dev.ts .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts
```

## 8. Done-when, evidence and report

Commit message:

```
feat(launcher-ready): awaited startLocalEmDash with host option (unit 1)
```

No `Test-Change` trailer needed: no existing test file is edited by you.

Done when: all 8 tests in `local-dev.test.ts` pass under the command
above, the cmp exits 0, both files committed in your detached worktree.

Report back with the commit ID and pasted `check <label>: <exit> <path>`
lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
