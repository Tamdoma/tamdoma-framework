# Plan: playback-one-browser

Debate is off (`debate: no`); synthesized directly from brief + design.

## Decisions

- **D1** — One shared browser per file, one static server per file. `beforeAll` launches `launchIsolatedBrowser()` once and serves one temp root containing `assets/` plus every case's artifact HTML; `afterAll` closes browser, server, and root. The four `test` blocks keep their order and assertions verbatim where possible.
- **D2** — Freshness is a CDP browser context, not a process. Every probe item and the manual persist flow run through a `withProbe(run)` helper: `openCaseBrowser(shared.browser)` → `run(caseBrowser)` → `closeCaseBrowser` in `finally`. Context isolation (cookies/storage/service workers) is already proven by `dev-render-satellite/test/page-measure-case-browser.test.ts`; this leaf only wires it.
- **D3** — The persist case (`pause persistence observes the page re-entry callback`) keeps its injected-IO-wrapper flow unchanged, but writes `page.html` into the shared root and opens one case context for all its tabs instead of launching a browser.
- **D4** — Launch-failure test 1 spawns **one CLI probe launch** (same argv shape as tests 2/3: `playback-probe.mjs --serve <playback-content> --map ... --url-path variant-01-content.html --out ...`) under `CDP_BROWSER_BINARY=/nonexistent/browser/playback-to-core-missing`, `CHROME_PATH=''`, private `TMPDIR`. Asserts: status ≠0, ≠3, output contains `BROWSER_UNAVAILABLE`, the missing path, and `ENOENT|not found|launch`; zero `playback-control-|playback-persist-|page-measure-` dirs in the private TMPDIR. Tests 2 and 3 are untouched. The whole-file spawn of `playback-probe.test.ts` is deleted.
- **D5** — The real-Chrome guard (`preferRealChrome() === null && !CHROME_PATH` → pin `CDP_BROWSER_BINARY=google-chrome-stable`) stays at module top; the binary-name + binary-path assertions move into `beforeAll` after the shared launch.
- **D6** — No new proof machinery: all proofs use `bun test` on the two owned files, `bun run test:playback-probe`, `bun run framework:verify:cheap`, and `time`. No new test file is needed — the product is the test code, so criterion proofs are the rewritten cases themselves plus existing suite assertions.
- **D7** — Design wins over brief where they differ: the launch-failure proof is the single CLI launch (design leaf architecture), not a literal `runPlaybackProbe` call; both are "one probe launch" and the CLI form preserves the exit-code and cleanup assertions.

## Open limitation

A shared browser means a daemon/browser respawn mid-file now fails all remaining cases instead of only the current one. `runPlaybackProbe`'s `TRANSPORT_LOST` item-retry already covers dropped tabs; a full browser death surfaces as the first failing case's error. Accepted — same report shape as today, rarer than the per-launch failures it removes.

## Read-first paths

- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` — file being rewritten
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` — file being rewritten
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs` — `runPlaybackProbe(browser, url, map, requests)`, `measurePausePersist`, `PAUSE_AWAY_EXPR`, `TOGGLE_POINT_EXPR`
- `.claude/skills/_shared/libraries/page-measure.mjs` — `openCaseBrowser`, `closeCaseBrowser`, `openBlankTab` (context-aware), `launchIsolatedBrowser`, `BrowserUnavailableError`
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root)` reads files live, so `page.html` can be written into the running server's root during the persist test
- `.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` — reference usage of `openCaseBrowser`/`closeCaseBrowser` and the isolation proof D2 relies on
- `.claude/hooks/tests/fixtures/mockup-video/` — `delivery/assets`, `delivery/pages`, `regressions` fixture tree

## Needed interfaces

- `openCaseBrowser(browser)` / `closeCaseBrowser(caseBrowser)` — already exist in page-measure.mjs (merged a4007927f).
- `runPlaybackProbe(caseBrowser, url, map, requests)` — signature unchanged; the case-browser handle is an `IsolatedBrowser` + `browserContextId` superset, and every tab op already accepts it.
- `bun:test` `beforeAll`/`afterAll` — existing.

## Wave 1 (both units, disjoint owned paths, no shared test resource)

### U1 — `playback-probe.test.ts` rewrite
Owns: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`

- Replace `withProbeSite`'s per-call `launchIsolatedBrowser` with module state `{ root, server, browser }` populated in `beforeAll`: `mkdtempSync('playback-shared-')`, `cpSync` `delivery/assets`, write all four artifact HTML files (`variant-01-hidden`, `variant-01-visible`, `variant-01-rejected`, `variant-01-novideo`), `serveStatic`, `launchIsolatedBrowser`, then the two real-Chrome assertions.
- `afterAll`: `closeBrowser` → `server.close()` → `rmSync(root)`.
- Add `withProbe(run)` (D2). Tests 1/3/4 loop artifacts calling `withProbe(b => runPlaybackProbe(b, url(entry), mapFor(entry), server.requests))`; each `probe(entry)` call is its own context.
- Persist test (D3): build the injected HTML, `writeFileSync(root/page.html)`, `withProbe` for its manual `openBlankTab`/`evalOnPage`/`bcOk`/`measurePausePersist` flow, close its page and context.
- Keep `expectUnknownsReasoned`, the 600000 timeouts, the module-level real-Chrome pin, and every existing expectation.
- Commit this file's rewrite together with U2's as the planned test-change commit (Test-Change trailer not required — each rewrite is a new file's behavior, not a case added to an existing file; the whole files are the test change).

### U2 — `playback-launch-failure.test.ts` rewrite
Owns: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts`

- Replace test 1's `spawnSync(bun test … playback-probe.test.ts)` body with the single CLI spawn (D4), keeping the private-TMPDIR mechanism, the `plf-` prefix, SCRATCH_DIRS leak scan, and all assertion intents.
- Drop `PROOF_PATH`; keep `MISSING_BINARY`, `CLI_PATH`, `FIXTURE_SERVE`; copy `playback-content` into `childTmp/serve` exactly like tests 2/3.
- Leave tests 2 and 3 byte-identical.

## Criterion → proof

| # | Criterion | Proof command (via `akrogon run-check` unless noted) | Failure it catches | Size | Rerun trigger |
|---|-----------|----------------------------------------------------|--------------------|------|---------------|
| 1 | Fresh context per case, no state crossing | `akrogon run-check --name 'probe-green' -- bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` | Missing/miswired `openCaseBrowser` (tab ops throw), leaked state (unknowns/reason assertions red) | minutes | Any edit to the file or page-measure |
| 2 | Re-entry case still red on original bug | Manual proof: `git stash` the equivalent of restoring `measurePausePersist`'s geometry-only early return — replace the activated poll loop body so it returns `{ ran: reentered, paused: resumed === null }` without re-activating per round / or return after `PAUSE_AWAY_EXPR` geometry — run `bun test ./.../playback-probe.test.ts`, observe the persist case fail on the `calls.some(on===true)` expectation, capture output to `implementation/reentry-red.log`, `git checkout` revert | The case green against its own original bug | minutes | Re-do if the persist case or measurePausePersist changed since the proof |
| 3 | Missing binary fails one launch, no rerun | `akrogon run-check --name 'launch-failure' -- bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` | Whole-file spawn regression (cost: child runs every case), lost BROWSER_UNAVAILABLE naming, leaked scratch/runtime dirs, exit-3 regression | seconds (one failed launch + 2 existing CLI spawns) | Any edit to launch path or the file |
| 4 | One browser launch per run | Count browser launches (runtime dirs) during the criterion 1 run, recorded in the implementation report | Shared-launch refactor not applied | seconds | Any edit to either file |
| 5 | Leaf cheap lane | `akrogon run-check --name 'cheap' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''` | Repo-wide cheap regressions | minutes | Before `implement` completes |

## Notes

- **Deletions judged as one batch (per standing design):** only behavior deleted is the per-case `launchIsolatedBrowser` in `withProbeSite` and the persist test, plus the whole-file child spawn in launch-failure test 1. Coverage preserved: every case assertion is verbatim; the launch-failure assertions all survive onto the CLI spawn; context isolation keeps an existing dedicated proof (`page-measure-case-browser.test.ts`) — deleting these launches deletes zero bug-catching surface.
- **No docs affected** — the files are tests; SKILL.md describes the CLI, not test internals.
- **Leaf artifacts** (this plan, `implementation/*` logs) are written under the registered checkout's `issues/` tree per the authoritative-checkout lesson; code changes only in the worktree.
- **Env:** design names no credentials; `akrogon status` shows no `Missing:` lines. `run-check` refuses ambient `CHROME_PATH`/`CDP_BROWSER_BINARY`, which the seat environment does not set — consistent with the in-test pinning.
