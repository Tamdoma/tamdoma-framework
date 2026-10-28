# Unit 2 sub-brief: hub helpers wrap the launch; end hub writes before launch

## 1. Goal

`launchHub` and `setupContentFixture` remove their scratch root when the
(now awaited) `startLocalEmDash` rejects; `startEndHub` writes its
variant + legal pages into the prepared project before launch and
asserts each route once; all `pollOrigin`/`waitFor200` startup waits
delete (plan D5, D6, D9; brief criteria 3, 5).

## 2. Acceptance criteria

1. `helpers/offer-hub.ts`: `prepareHub` and `launchHub` are exported
   (unchanged signatures); `pollOrigin`, `POLL_TIMEOUT_MS`,
   `POLL_INTERVAL_MS` and the `pollOrigin` call are deleted. `launchHub`
   wraps `await startLocalEmDash(...)`: on rejection it
   `rm(prepared.root, { recursive: true, force: true })` and rethrows
   the original error — the root removal is unconditional on the launch
   throw, and no `server.stop()` is issued on that path (there is no
   server).
2. `helpers/content-fixture.ts`: `pollOrigin`, its two constants and its
   call are deleted. The `startLocalEmDash` call at ~line 99 is wrapped
   in try/catch: on rejection `rm(scratchRoot, { recursive: true,
   force: true })` then `throw error` (original error, not wrapped).
   The following try/finally dev-bypass block stays.
3. `helpers/offer-hub-end.ts`: `waitFor200`, `POLL_TIMEOUT_MS`,
   `POLL_INTERVAL_MS` and the for-loop call are deleted. `startEndHub`
   calls `prepareHub()`, writes `variants.ts`, `disclaimer.astro` and
   `privacy.astro` into `prepared.projectDir`, then calls
   `launchHub(prepared, "emdash-src")`, destructures `server`, builds
   its `OfferHub` return, fetches each added route once and throws on
   non-200 with response diagnostics (status + short body), keeps the
   sitemap + `captureSite` first-visit pass, and removes its scratch
   root on any error after `prepareHub` (through `hub.stop()` once the
   hub exists, or `rm(prepared.root)` before launch — the launch wrap in
   offer-hub already covers a launch rejection).
4. `stop` behavior for the returned hub is unchanged (`server.stop()` +
   root rm).
5. `tsc --noEmit` passes on the three files (command in section 7).

## 3. Read-first list

- `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts` — the
  prepare/launch seam already exists (`prepareHub`, `launchHub`).
- `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts`.
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts`.
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — the
  awaited signature `{ projectPath, port, localId, host? }`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns (edit nowhere else):

- `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts`
- `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts`
- `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts`

Interfaces:

```ts
export interface PreparedHub {
  projectDir: string; root: string; evidenceDir: string;
  deployEvidenceDir: string; compositionMaps: string;
}
export function prepareHub(): Promise<PreparedHub>
export function launchHub(prepared: PreparedHub, localId: string):
  Promise<{ server: LocalEmDash; stop: () => Promise<void> }>
```

`startEndHub` returns `OfferHub` built from the launch result plus the
prepared dirs — mirror what `startOfferHub` does today: after launch it
does the dev-bypass fetch for `token` (note: `startOfferHub`'s post-launch
bypass logic lives inside it; for the end hub the simplest correct shape
is `const hub = { origin, token: await bypass(...), projectDir,
evidenceDir, deployEvidenceDir, workspace: WORKSPACE,
compositionMaps, stop }` — reuse the same bypass call
`/_emdash/api/setup/dev-bypass?token=1`).

Must land first: unit 1 (launcher). Shared test resource: none.
Consumers: `end-offer.test.ts`, `add-offer*.test.ts` — keep every
exported name used today (`startOfferHub`, `startUnclaimedHub`,
`OfferHub`, `UnclaimedHub`, `FIRST_OFFER`, `SECOND_OFFER`, `WORKSPACE`,
`ContentFixture`, `setupContentFixture`, `startEndHub`,
`listHubRedirects`, `startCountingProxy`, `startKitWorker`, `ENDED_OFFER`,
`ADDED_VARIANT`, `DISCLAIMER_ROUTE`, `PRIVACY_ROUTE`, `HubRedirect`,
`CountingProxy`, `KitWorker`).

## 5. Do-not, reasons and exceptions

- Do not edit any `*.test.ts` file or write tests: tests are A's.
  A red planned test after correct code is a mismatch returned to A.
- Do not add polls or sleeps anywhere: the launcher resolves post-listen;
  the immediate one-shot route fetch is the readiness proof (a 404 or
  connection error fails, not retries).
- Do not change `captureSite` usage: the first-visit browser pass stays —
  it warms the cold Vite server, unrelated to startup waiting.
- Do not rename or restructure `OfferHub`, `prepareHub`'s internal flow,
  `writeJoinEvidence`, `convertFirstOffer`.
- Do not edit `offer-hub-publish.ts`, `add-offer.ts`, `end-offer.ts` or
  any other file.
- Return a mismatch with evidence instead of changing scope or an
  interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. `offer-hub.ts`: delete `pollOrigin` + constants; add `export` to
   `prepareHub` and `launchHub`; wrap the launch in `launchHub`.
   (criterion 1)
2. `content-fixture.ts`: delete `pollOrigin` + constants + call; wrap
   the launch for root removal. (criterion 2)
3. `offer-hub-end.ts`: rewrite `startEndHub` per criterion 3; delete
   `waitFor200` + constants; keep `captureSite`.
4. Run the targeted commands in section 7.
5. Commit per section 8.

Advisory size: 3 files, under 20 turns.

## 7. Commands

```
akrogon run-check --name u2-helpers-tsc -- tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-build-emdash/test/helpers/offer-hub.ts .claude/skills/dev-build-emdash/test/helpers/content-fixture.ts .claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts
```

No `bun test` command is yours: `end-offer.test.ts` is A's criterion
proof run after landing.

## 8. Done-when, evidence and report

Commit message:

```
refactor(launcher-ready): helpers wrap awaited launch, end hub writes before start (unit 2)
```

`Test-Change:` trailers required — all three files are existing test
helpers under `test/`; add one trailer per file in the final trailer
block:

```
Test-Change: .claude/skills/dev-build-emdash/test/helpers/offer-hub.ts — removes pollOrigin startup wait per launcher-ready design item 2
Test-Change: .claude/skills/dev-build-emdash/test/helpers/content-fixture.ts — removes pollOrigin startup wait per launcher-ready design item 2
Test-Change: .claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts — removes waitFor200 startup wait per launcher-ready design item 2, writes pages before launch per item 4
```

Done when: typecheck green, deletions confirmed by grep, files committed.

Report back with the commit ID and pasted `check <label>: <exit> <path>`
lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
