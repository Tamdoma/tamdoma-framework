# Implementation report: launcher-ready

Base: `0b22b21f8829ccfc1b04db943e69617c7927cc20` (origin/main at the
check.fix refresh). Head: `7b6e2103f` (10 commits; diff 22 files,
+251/−404 — net deletion, criterion 3's delete-more-than-add holds in
the diff stat).

Plan tests committed red first at `4c5bb58a0` (was `eda849dc9`
pre-rebase), then six unit commits, one trailer-only citation commit,
and B's two check.repair commits.

## Refresh

Two refreshes. Implement start: `b64d897ba` → `022d40cf1`, no
conflicts. Check.fix start: `022d40cf1` → `0b22b21f8`, no conflicts;
upstream commits (`committed-production-site` + `.env.production`
work) touch zero files in this leaf's diff, so every proof green on
the pre-rebase tree stands — the tree of each rebased commit is
unchanged.

## check.repair (B's product repair)

F1: Astro exits 0 when the project already has a dev session,
regardless of the requested port — the returned origin then listens on
nothing new (`export.ts`/`fill-local.ts` call shape). B repaired:

- `c532b4bd9` reproduction test (same project, two fresh ports).
- `d9eafed8d` adds `--force` to `astro dev --background` argv; the
  installed Astro 7.3.3 `--force` path stops the existing project
  server, starts the replacement and gates exit 0 on its ready lock.
  No poll restored; D1's "exited is the readiness event" stands.
  Test-site copy byte-synced (cmp green: `check-local-dev-copy`).

B's evidence (its review-B.md): red before (`repair-b-existing-red-
current`), green after (`repair-b-existing-green`), full file 9 pass
(`repair-b-kit-local-dev`), e2e-kit 16 pass (`repair-b-e2e-kit`),
copy/tsc greens; `repair-b-fill-local` first run timed out in an
unchanged afterEach hook — retried green (`repair-b-fill-local-
retry`), recorded inconsistent, not filed base-red.

## check.fix — F2 proof-command correction

F2: plan commands `bun test --isolate .claude/...` (no `./`) select
zero test files on Bun 1.4.4 — exit 1, "To treat the ... filter as a
path, run 'bun test ./.claude/...'". Reproduced:
`check-f2-bare-path-1793120612474` exit 1, 418 files searched, zero
matched.

Correction (plan.synthesis proof-command rule):

- Old: `bun test --isolate .claude/skills/.../<file>.test.ts`
- New: `bun test --isolate ./.claude/skills/.../<file>.test.ts`
- Reason: Bun treats a filter arg not starting with `./` or `/` as a
  test-name filter, not a path; the bare `.claude/...` form silently
  selects nothing.
- Equivalence: identical runner, flags, cwd and file list — only the
  path form gains `./`; Bun's own error text names the `./` form as
  the path treatment. All saved implementation logs already invoked
  `./`-prefixed paths, so every recorded green/red run stands
  unchanged. `check-f2-corrected-path-1793120674821` exit 0 runs a
  real case through the corrected form (same file, `-t` filter); the
  full-file greens are the named logs below.

Files corrected in plan.md: C1/C2 `kit-local-dev`, C4
`client-acceptance`, C5 `end-offer`, per-file sweep form. Corrected
rule recorded under plan.md Implementation notes with the executable
check.

## Operator action — resolved

The base-red intake filing (`import.test.ts` `--composition-maps`
beforeAll failure, identical on base) was recorded as an operator
action after `gh` returned HTTP 401. Operator resolution: no GitHub
intake is needed — the defect was charted as leaf
`emdash-base-red/emdash-test-contracts`
(`issues/open/emdash-base-red/`), whose brief criterion 1 fixes the
content and import fixture `write-profile` calls to pass
`--composition-maps`; that leaf is merging. Recorded resolved here;
gates nothing.

## Refresh detail (first, implement start)

One refresh at implement start: fetched `origin`, rebased `eda849dc9`-era
branch onto `origin/main` (`022d40cf1`), no conflicts. Prior base
`b64d897ba` → new base `022d40cf1`; `AKROGON_BASE` refreshed from
`akrogon config`. All worker waves started after the refresh, so no
mid-work refresh was needed.

## Units

- U1 `119c94450` — kit `local-dev.ts`: `host` param (default
  `127.0.0.1`) on `renderLocalWranglerConfig` and `startLocalEmDash`,
  `await proc.exited`, non-zero path removes `.emdash/wrangler.local.jsonc`
  then throws naming command/project/origin/exit code/`.astro/dev.log`,
  `EMDASH_SITE_URL` added to spawn env, doc comments updated; test-site
  copy rewritten byte-identical. Worktree `launcher-ready-u1`, commit
  `cbd6a347` → cherry-picked.
- U2 `cc16b4124` — `offer-hub.ts` exports `PreparedHub`/`prepareHub`/
  `launchHub`, `launchHub` wraps the launch and removes `prepared.root`
  on rejection; `content-fixture.ts` wraps the launch removing
  `scratchRoot`; `offer-hub-end.ts` `startEndHub` writes pages into
  `prepared.projectDir` before `launchHub`, fetches each added route
  once asserting 200, keeps `captureSite`; `pollOrigin`/`waitFor200` and
  constants deleted.
- U3 `42088b8ce` — `route-fidelity`/`import`/`fill-local`/
  `crawl-compare`/`client-acceptance` test files: `pollOrigin` gone;
  `client-acceptance` `startLocalhostEmDash` gone, both calls now
  `startLocalEmDash(..., host: "localhost")`. One type-only
  `as never` on `WebAuthn.addCredential` for a base-identical tsc
  error surfaced by this leaf's sweep (file is in no configured
  typecheck list).
- U4 `580fc7374` — `fill-local.ts`, `export.ts`, `crawl-compare.ts`,
  `spine.ts`, `gate-script-execution.ts`: `pollOrigin`/`waitForOrigin`
  and constants gone; `spine.ts` `startLocalhostEmDash` gone, call site
  `startLocalEmDash({ ..., host: "localhost" })`; gate script collapses
  to direct verify flow (launch rejection propagates to main's catch).
- U5 `c64771547` — three live files' inline `fillLocal` deadline loops
  + `LOCAL_POLL_MS` gone; `live-probe.ts` `waitReady` + 3 calls gone.
- U6 `b542dd961` — both e2e `Bun.spawn` shims return the ChildProcess
  with `exited` (resolves on `exit`, `code ?? 1`); kit spec's two
  `pollUntil(origin, () => true)` startup calls deleted; the
  `dev-build-emdash` beforeAll content-checking `pollUntil` kept.

`Test-Change:` trailers carried on every commit touching
`src/test-files.ts`-matched files.

## Proof-command corrections (plan.synthesis rule)

- `u4-scripts-tsc`: `spine.ts` imports untyped CJS `dist-dir.js`;
  identical TS7016 red on the unmodified file at base. Corrected
  command: same five files with `--allowJs` added (same cases, still
  strict; equivalent because the error is in an untyped boundary the
  flags don't cover). Worker log `check-u4-scripts-tsc-1793117792818`.
- `u5-live-tsc`: `live-probe.ts` imports untyped `.mjs`
  `fixture-install`; identical TS7016 + false `possibly null` reds at
  base. Same correction: `--allowJs` added. Log
  `check-u5-live-tsc-1793118009849`.
- Leaf sweep `emdash-tsc`: split in two — default `skills:typecheck`
  flags for the files that typecheck there (16 files, exit 0) and
  `emdash-tsc-allowjs` for `spine.ts` + `live-probe.ts` (exit 0).
  `emdash-tsc-specs` covers the three spec/test files in the default
  flags (exit 0). `test:migrate-deploy-workers:typecheck` covers
  `cache-proof-live.ts` (exit 0). Reason recorded: `--allowJs` on the
  spec/test files would flag their `@ts-expect-error` `.mjs` imports
  TS2578, so the flag applies only where the CJS/`.mjs` boundary
  requires it.

## Checks run

| Label | Result | Log |
|---|---|---|
| kit-local-dev-red (pre-code) | 1 (expected red) | check-kit-local-dev-red-1793116720576 |
| u1-local-dev / u1-copy | 0 / 0 | check-u1-local-dev-1793117015622, check-u1-copy-1793117021057 |
| u2-helpers-tsc | 0 | check-u2-helpers-tsc-1793117713098 |
| u3-tests-tsc / u3-grep | 0 / 0 | check-u3-tests-tsc-1793117792598, check-u3-grep-1793117795031 |
| u4-scripts-tsc / u4-grep | 0 / 0 | check-u4-scripts-tsc-1793117792818, check-u4-grep-1793117796014 |
| u5-live-tsc / u5-grep | 0 / 0 | check-u5-live-tsc-1793118009849, check-u5-grep-1793118012384 |
| u6-specs-tsc / u6-grep | 0 / 0 | check-u6-specs-tsc-1793117972624, check-u6-grep-1793117974907 |
| emdash-tsc (16 files, skills:typecheck flags) | 0 | check-emdash-tsc-1793118118649 |
| emdash-tsc-allowjs (spine, live-probe) | 0 | check-emdash-tsc-allowjs-1793118122728 |
| emdash-tsc-specs (3 spec/test files) | 0 | check-emdash-tsc-specs-1793118134491 |
| migrate-workers-tsc (cache-proof-live) | 0 | check-migrate-workers-tsc-1793118124307 |
| no-startup-waits (criterion 3 grep) | 0 | check-no-startup-waits-1793118144674 |
| local-dev-copy (cmp byte-identity, re-run on repair head) | 0 | check-local-dev-copy-1793120677927 |
| f2-bare-path (F2 premise replay) | 1 (expected: zero files selected) | check-f2-bare-path-1793120612474 |
| f2-corrected-path (corrected form runs a real case) | 0 | check-f2-corrected-path-1793120674821 |
| akrogon verify on head 7b6e2103f | green | run kept by akrogon verify |
| kit-local-dev (criterion 1, 2, 6 tests) | 0 — 8 pass, 38.9s | check-kit-local-dev-1793118191573 |
| fill-local | 0 — 3 pass, 78.3s | check-fill-local-1793118272066 |
| crawl-compare | 0 — 4 pass, 106.1s | check-crawl-compare-1793118389473 |
| route-fidelity | 0 — 3 pass, 67.9s | check-route-fidelity-1793118460702 |
| import | 1 — beforeAll write-profile exits 2 (`--composition-maps` missing) | check-import-1793118467963 |
| end-offer (criterion 5) | 0 — 64 pass, 262.0s | check-end-offer-1793118781174 |
| client-acceptance (criterion 4 live) | 0 — 3 pass, 71.6s | check-client-acceptance-1793118856210 |
| e2e-kit (criterion 7) | 0 — 16 pass, 1.9m | check-e2e-kit-1793118972878 |
| e2e-conv (criterion 7) | 0 — 3 pass, 1.3m | check-e2e-conv-1793119053883 |
| add-offer (consumer sanity) | 0 — 27 pass, 201.1s | check-add-offer-1793119271124 |
| add-offer-publish (consumer sanity) | 0 — 23 pass, 63.0s | check-add-offer-publish-1793119337125 |
| akrogon verify on head b542dd961 | green | run kept by akrogon verify |

## Known-red / base-red

`import.test.ts` fails `beforeAll`'s `write-profile` run on head —
exit 2, missing `--composition-maps`. Identical failure verified
directly on base `022d40cf1` (`bun test --isolate
.claude/skills/dev-build-emdash/test/import.test.ts` → same error at
line 114). This is the door-noted base-red; the leaf adds no new
failure beyond it. The door's other listed base-reds (build-seed
happy path, content-fix-flow, content-update-lock, content-update,
route-cli) are in files this leaf does not touch and were not run.

## Done-criteria mapping

1. `local-dev.test.ts` 'resolves after listen on 127.0.0.1 and
   localhost' — fetch immediately after resolve, both hosts, 36s live
   run. Green on `b542dd961`.
2. 'rejects a start that dies before listen' — broken-config fixture,
   message names command/project/origin/exit/dev.log, config absent.
   Green.
3. `no-startup-waits` grep clean; diff `+229/−404` records net
   deletion.
4. `client-acceptance` green on `host: "localhost"` (origin asserted,
   WebAuthn RP works); `spine.ts` passes `host: "localhost"` and
   typechecks; `vars`/`SITE`/process `EMDASH_SITE_URL` all derive from
   the one `origin` string (unit test 'host drives
   vars.EMDASH_SITE_URL' + source single-expression); `{ localId,
   port }` callers untouched, default preserved (existing test green).
5. `end-offer.test.ts` 64 pass on head, including the startEndHub
   route assertions — first-request 200 on variant + both legal pages.
6. `local-dev-copy` cmp exit 0; 'kit copy is byte-identical' test
   green.
7. `e2e-kit` 16 pass and `e2e-conv` 3 pass under Node through the
   shimmed `Bun.spawn.exited`.

## Limitations and unverified criteria

- The Astro 30 s timeout path is a stated limit per the locked design
  (B dissent recorded in design); not tested.
- `test/live/*` and `live-probe.ts` changes are deletion-only and
  proven by typecheck — they deploy remotely and are not run (design
  exclusion).
- `import.test.ts` remains base-red (above); its green run is blocked
  by the missing fixture arg, not by this leaf.
- No unverified done-criteria.
