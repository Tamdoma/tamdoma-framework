# Implementation report: lens-module-load

Base: `09af4f928940bd6f870c4602ec39e1786eed98ba` (`AKROGON_BASE`, also `origin/main` at both refreshes; no rebase move, already based on it).
Committed head: `622af5084235584729ca0e7544a99c65926ab42e` (`Mark integrations/lens as ESM and drop first-paint load hook`), 2 files, +1/-19. No test file changed, no `Test-Change:` trailer applies. Refreshes: fetch at pass start and before `akrogon verify`, `origin/main` unchanged at the base both times, branch already based on it, so no refresh moved the branch.

## Changed files

1. `integrations/lens/package.json` (new, exactly `{ "type": "module" }`, no name/version/dependencies): marks every `.ts` under `integrations/lens/` as ESM for Node, so Node type stripping exposes `mockup-types.ts` exports to `static-http.mjs` importers. Nothing under `integrations/lens/` uses `require`/`module.exports`/`__dirname` as a loader (checked by grep; hits are `require*` identifier names and prose). Root `"type": "commonjs"` untouched; repo declares no workspaces.
2. `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`: deleted the `registerHooks`/`stripTypeScriptTypes` comment and block (and its `node:module` require). Root cause removed by the new `package.json`, so the workaround is gone. `verify-lighthouse-floor.js` unchanged (it never had a hook; it failed at the `STATIC_HTTP` import).

## Criterion proofs (all recorded runs through `akrogon run-check`)

Throwaway scripts lived under this seat's fresh `$TMPDIR` (`/var/tmp/akr-1000/6855/48de76d9/lens-impl-FVDAW5`), never committed. C1–C4 ran on the uncommitted worktree content that became `622af50842` with no later content change; C5 ran on the committed head (its `buildReleaseCommit` reads the HEAD tree). Base-red evidence is the plan's criteria-red run (`implementation/check-criteria-red-1797546831354-760100.log`, exit 1).

1. C1 import: `akrogon run-check --name c1-import -- sh -c 'node "$1/c1-import.mjs" "$2" && bun "$1/c1-import.mjs" "$2"' -- <scratch> "$PWD"` — both legs `C1 PASS serveStatic+resolveStaticFile keys=resolveStaticFile,serveStatic`. `check c1-import: 0 .../check-c1-import-1797546886900-770151.log`.
2. C2 lighthouse serving: `akrogon run-check --name c2-lighthouse -- node <scratch>/c2-lighthouse.mjs "$PWD"` — injected `runPage` fetched the URL (`http://127.0.0.1:33293/`, status 200, marker present), `lighthouse-floor: route=/ ... score=100`, `C2 fetched=... status=200 code=0 ran=1`, `C2 PASS`. `check c2-lighthouse: 0 .../check-c2-lighthouse-1797546888889-770574.log`.
3. C3 no hook + Node run: setup written by seat shell before the run (one-route site, matching `build_id` in `.build-published.json` and `dist/.build-origin.json`), then `akrogon run-check --name c3-first-paint -- sh -c 'grep registerHooks ...; node .../verify-first-paint.js --dist-root <tmp>/proj/dist <tmp>/proj'` — `C3 PASS no hook`, `first-paint: ok (1 routes x 2 viewports; ran 1, reused 0)`, `C3 PASS first-paint ok`. `check c3-first-paint: 0 .../check-c3-first-paint-1797546894419-774547.log`. (run-check stopped one held `node-MainThread` process at scope exit; exit 0 stands.)
4. C4 unchanged results:
   - `bun integrations/lens/scripts/check-mockup-types.ts --recorded integrations/tests/fixtures/lens-mockup-types/recorded.ts` — `mockup types match: 18 pairs at 9b5f6a46fb5d`, exit 0 (`check-c4-recorded-1797546898992-813931.log`).
   - `bun test --timeout=10000 --isolate` over the five lens test files plus `static-http.test.ts` (paths written `./`-prefixed; the unprefixed form was refused by the command guard before running) — `179 pass, 0 fail, Ran 179 tests across 6 files [597.00ms]`, exit 0 (`check-c4-lens-tests-1797546903906-824643.log`). Setup ran first under the printed lock form (`flock ... bun install --frozen-lockfile --backend=copyfile`, no changes).
   - `bun run hooks:typecheck && bun run skills:typecheck && bun run fingerprint:typecheck` — all clean, exit 0 (`check-c4-typechecks-1797546922243-824972.log`).
   - The live `test:mockup-types-release` GitHub call is excluded per design. Wall time: seconds (lens tests 597 ms of test time; typechecks tens of seconds inside the cheap check below).
5. C5 release/consumer carry: `akrogon run-check --name c5-release -- bun <scratch>/c5-release.ts "$PWD" <archive-under-$TMPDIR>` calling `buildReleaseCommit({repoDir, ref: 'HEAD', previousRef: null})` then `git ls-tree -r <commit> -- integrations/lens/package.json` and `git archive <commit> <CONSUMER_ARCHIVE_PATHSPECS...> | tar -t` — release commit `6fcc3abd7a6393d2dde07b266030349a2f883f40`, `100644 blob 5ffd9800... integrations/lens/package.json`, archive hits=1, `C5 PASS`. `check c5-release: 0 .../check-c5-release-1797546937377-831219.log`. No release made, no consumer update run. (A first C5 attempt on the same head exited 1 with `ENOBUFS` from my throwaway script buffering the whole archive in memory; the ls-tree leg already passed there. The script was fixed to stream to a file and reran green — `check-c5-release-1797546931740-829956.log`. Script bug, not product.)

## Docs check

Searched tracked text and pictures people/seats follow (`.md` under `.claude/`, `docs/`, `integrations/`, excluding fixtures/recordings/history and `node_modules`) for `registerHooks`/`stripTypeScriptTypes`, `verify-first-paint`, `static-http`, `integrations/lens`, and the new file. No false statement remains or was added: no doc mentioned the hook; `.claude/docs/browser-default.md`'s hero first-paint entry still describes the unchanged surface and its stated reason; the two `Do NOT change to "type": "module"` lines concern an Astro site's root `package.json`, which this leaf does not touch (root type unchanged). No `AREA.md` exists for `dev-build-astro` or `integrations/lens`, and no page enumerates the lens folder's files, so no page lacks a now-required entry. No doc edit needed.

## Verify

`akrogon verify` on committed head `622af50842` in the leaf worktree: `verify setup: 0`, `verify cheap: 0`, `verify leaf 622af5084235584729ca0e7544a99c65926ab42e: green`. Receipt: `implementation/check-cheap-1797546965684-834443.log` (setup log `check-setup-1797546955890-834443.log`). Cheap wall time about 10 s of stage time by the receipt timestamps, stages inside it up to 9.75 s (`hooks:typecheck`). No `merge_checks` run by this seat.

## Known limitations / unverified

- Criterion 4's live `test:mockup-types-release` GitHub call not run, per design (offline recorded check only).
- Criterion 5 shown from release file selection per design; no release built/pushed and no consumer update replayed.
- Node legs used the host Node v26.13.1 and Bun 1.4.5; older Node type-stripping limits are design exclusions.
- No criterion is unverified within the plan's proof forms.
