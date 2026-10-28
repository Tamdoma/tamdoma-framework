# Unit 3 sub-brief: delete startup waits in five dev-build-emdash test files

## 1. Goal

Every `pollOrigin` definition, constant and call site is deleted from the
five test files, and `client-acceptance.test.ts` folds its
`startLocalhostEmDash` copy into the kit launcher via `host: "localhost"`
(plan D2, D9; brief criteria 3, 4).

## 2. Acceptance criteria

1. `route-fidelity.test.ts`: `pollOrigin` function and its call at
   ~line 316 deleted. The dev-bypass fetch follows `startLocalEmDash`
   directly.
2. `import.test.ts`: `pollOrigin` function and all three call sites
   (~lines 63, 240, 345) deleted.
3. `fill-local.test.ts`: `pollOrigin` function and both call sites
   (~lines 126, 193) deleted.
4. `crawl-compare.test.ts`: `pollOrigin` function and its call
   (~line 246) deleted.
5. `client-acceptance.test.ts`: `pollOrigin` function and both calls
   (~lines 265, 422) deleted; `pollPageContains` stays. The local
   `startLocalhostEmDash` function (~lines 64-80) is deleted and both
   call sites call `startLocalEmDash({ projectPath: projectDir, port,
   localId: "emdash-src", host: "localhost" })` — i.e. the kit launcher
   imported from `../../dev-build-astro/kit/emdash/local-dev` (import
   name `startLocalEmDash`), with the second call passing
   `localId` unchanged. The added
   `expect(server.origin).toStartWith("http://localhost:")` stays valid.
   Remove now-unused imports (`renderLocalWranglerConfig` may go unused;
   `mkdir`/`rm` usage elsewhere decides). No `EMDASH_SITE_URL`/
   `SITE` env juggling is needed in the test — the launcher handles it.
6. `grep -rn "pollOrigin\|startLocalhostEmDash" .claude/skills/
   dev-build-emdash/test/` returns no hits in these five files.
7. `tsc --noEmit` passes on the five files (section 7).

## 3. Read-first list

- The five files themselves:
  `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`,
  `import.test.ts`, `fill-local.test.ts`, `crawl-compare.test.ts`,
  `client-acceptance.test.ts`.
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — signature
  `{ projectPath, port, localId, host? }`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns (edit nowhere else): the five `.test.ts` files listed above.

Must land first: unit 1 (launcher). Shared test resource: none.
Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch `pollPageContains` in `client-acceptance.test.ts`: it
  waits for published content to render, not for server startup; the
  design lists it under Kept.
- Do not add replacement waits, sleeps or retries: the launcher resolves
  only after the server listens.
- Do not edit assertions, fixture setup, `run()`, `beforeAll`/`afterAll`
  cleanup, or `patchSeedSupports` — scope is the wait deletion and the
  localhost fold-in only.
- Do not edit any helper under `test/helpers/` (unit 2 owns them) or
  `e2e.spec.ts` (unit 6 owns it).
- Do not reorder or refactor imports beyond removing what the deletions
  orphan.
- Return a mismatch with evidence instead of changing scope or an
  interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. `route-fidelity.test.ts`, `import.test.ts`, `fill-local.test.ts`,
   `crawl-compare.test.ts`: delete each `pollOrigin` definition and its
   call sites; remove orphaned constants if the file's poll block
   defined them (the tests here inline `Date.now() + 180000`; delete
   whole function).
2. `client-acceptance.test.ts`: delete `pollOrigin` +
   `startLocalhostEmDash`; swap both call sites to
   `startLocalEmDash` with `host: "localhost"`; fix imports (remove
   `renderLocalWranglerConfig` if now unused, remove `mkdir`/`rm` only
   if the file no longer uses them — `rm` is used in `afterAll` and the
   second test, keep it; `mkdir` may become unused).
3. Run the targeted commands.
4. Commit per section 8.

Advisory size: 5 files, under 24 turns.

## 7. Commands

```
akrogon run-check --name u3-tests-tsc -- tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-emdash/test/route-fidelity.test.ts .claude/skills/dev-build-emdash/test/import.test.ts .claude/skills/dev-build-emdash/test/client-acceptance.test.ts .claude/skills/dev-build-emdash/test/fill-local.test.ts .claude/skills/dev-build-emdash/test/crawl-compare.test.ts
akrogon run-check --name u3-grep -- sh -c '! grep -rnE "pollOrigin|startLocalhostEmDash" .claude/skills/dev-build-emdash/test/route-fidelity.test.ts .claude/skills/dev-build-emdash/test/import.test.ts .claude/skills/dev-build-emdash/test/client-acceptance.test.ts .claude/skills/dev-build-emdash/test/fill-local.test.ts .claude/skills/dev-build-emdash/test/crawl-compare.test.ts'
```

## 8. Done-when, evidence and report

Commit message:

```
refactor(launcher-ready): drop startup polls, fold localhost copy into kit launcher (unit 3)
```

`Test-Change:` trailers required — one per file in the final trailer
block:

```
Test-Change: .claude/skills/dev-build-emdash/test/route-fidelity.test.ts — removes pollOrigin startup wait per launcher-ready design item 2
Test-Change: .claude/skills/dev-build-emdash/test/import.test.ts — removes pollOrigin startup wait per launcher-ready design item 2
Test-Change: .claude/skills/dev-build-emdash/test/client-acceptance.test.ts — removes pollOrigin and startLocalhostEmDash per launcher-ready design items 2-3
Test-Change: .claude/skills/dev-build-emdash/test/fill-local.test.ts — removes pollOrigin startup wait per launcher-ready design item 2
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts — removes pollOrigin startup wait per launcher-ready design item 2
```

Done when: typecheck green, grep clean, files committed.

Report back with the commit ID and pasted `check <label>: <exit> <path>`
lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
