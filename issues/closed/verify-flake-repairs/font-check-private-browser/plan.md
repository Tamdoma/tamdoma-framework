# Plan: font-check-private-browser

Slot A, plan.synthesis. Brief and design under this leaf; code read in the worktree.

## Decisions

- **D1** `assertSiteFonts` keeps its signature and takes its browser from `launchIsolatedBrowser()` (one launch per call), connects once with `chromium.connectOverCDP('http://127.0.0.1:' + browser.port)`, and per `pageUrl` opens the page with `browser.contexts()[0].newPage()` + `page.goto(pageUrl)` inside the private browser. Launch failures and navigation failures map to `CHAIN_FONT_REFUSED` with the same message shape as today (`siteId`/`pageUrl` plus cause); `CHAIN_FONT_REFUSED` thrown by `renderedFontEvidence`/`assessFontEvidence` passes through unmodified. `closeBrowser(browser)` runs in `finally`; the Playwright connection's `browser.close()` runs in an inner `finally` (CDP connect does not own the process). Design answers "page opened how": Playwright `newPage()` on the private browser, not `blepsis open_tab` — `openPage`/`open_tab` would add a daemon hop the evidence path does not need.
- **D2** `chromeVersion` is exported (needed interface for the tests; its product caller stays `main`). It launches `launchIsolatedBrowser()`, runs `<browser.binaryPath> --version` through `commandResultAsync` while the browser is alive, keeps the existing `([\d.]+)` parse, maps launch and read failures to `CHAIN_VERSION_DISCOVERY`, and calls `closeBrowser` in `finally`. The recorded version is the version of the binary the private launch used — the helper's `CDP_BROWSER_BINARY` → `CHROME_PATH` → pinned Chromium order (repairs Taken Q2 correction).
- **D3** The `blepsis` wrapper stays for `blepsisVersion` only (`blepsis --version` exits at `blepsis.mjs` before any runtime resolution — verified live). No `blepsis quit`, `launch`, or `open_tab` survives anywhere in `capture-chain-evidence.ts`, finally paths included. Open question resolved: no later step relied on the quit — `collectContrastEvidence` uses `blepsis extract_text_style_evidence`, whose render path launches its own managed Chrome per invocation (`render.mjs` `launchChromeSession`/`createRenderUserDataDir`); `collectLighthouseEvidence` spawns `lighthouse`, which launches its own Chrome; `collectExiftoolEvidence` and `blepsisVersion` spawn no browser.
- **D4** The overlap barrier is a one-shot HTTP gate server in front of a `serveStatic` origin: the first request records arrival (held check's browser provably up and its goto in flight), the response stays unwritten until `release()`. A `kill` mode destroys the socket for the navigation-failure case. B's live browser is observed through `RuntimeCapture` (the `page-measure: runtime`/`runtime removed` stderr lines, links resolved to realDirs live) plus `DevToolsActivePort`.
- **D5** The criterion-2 bystander is a real `blepsis launch` in a fresh `BLEPSIS_RUNTIME_DIR` with `CDP_BROWSER_BINARY` set to the pinned Chromium; the test sets `process.env.BLEPSIS_RUNTIME_DIR` to that runtime for the check calls so "the runtime the check's process uses" is scoped, never the machine's default.
- **D6** Binary-pick proof uses executable shims that append every invocation to a marker file, print sentinel version `WrapperChrome 999.0.0.0` on `--version`, and `exec` the pinned Chromium otherwise. The "never PATH" case puts a `google-chrome-stable` shim first on a prepended PATH dir.
- **D7** Cleanup/refusal injection: acceptance (gate hold + `DevToolsActivePort`), font refusal (manifest-declared unused font on a cloned packageDir), launch failure (nonexistent `CDP_BROWSER_BINARY`), navigation failure (kill gate), version read (CDP_BROWSER_BINARY shim; the `--version` sleep keeps the live window observable; sentinel proves the read used the launched binary).
- **D8** The rendered-site fixture moves verbatim from `chain-capture-font-gate.test.ts` to `chain-font-fixture.ts` (`fontFixtureSite`, `FONT_GATE_SITE_ID`); the gate file imports it (DRY, the new file needs the same rendered boundary).
- **D9** Criterion 1's deliberate break is the shared-owner code itself: the committed overlap test is red at base with the held check failing on the lost browser (`Target.createTarget failed: Failed to open a new tab`) — the adopted witness ("restoring shared ownership") observed on the code before the leaf. No break mode ships in product or test code.
- **D10** Criterion 6 is a code-shape statement: judged by reading plus criterion 2's red-before; no test. The diff leaves exactly one `blepsis` call site (`--version`).
- **D11** Test pass order inside the new file is serial (one describe, sequential tests) so `RuntimeCapture` attributes runtimes to one check at a time.
- **D12** The script's header comment is refreshed where it says blepsis opens the sampled pages — same file, same mechanism being changed.

## Read-first paths

- `.claude/workflow/scripts/capture-chain-evidence.ts` — owned: `assertSiteFonts`, `chromeVersion`, `blepsis` wrapper, `collectSiteEvidence`, `main`.
- `.claude/skills/_shared/libraries/page-measure.mjs` — `launchIsolatedBrowser()`/`closeBrowser()` contract; returns `{ runtimeDir, realDir, binaryPath, port, child }`; self-cleans the runtime on launch failure; prints `page-measure: runtime`/`runtime removed` on stderr.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `mintBrowserRuntime`/`removeBrowserRuntime` (link under `$XDG_RUNTIME_DIR/pm-*`, real dir under tmpdir; needs `XDG_RUNTIME_DIR`, present in `pass_env`).
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic` for served dist pages.
- `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`, `chain-capture-refresh.test.ts`, `chain-evidence.test.ts` — existing font-gate, recapture and capture-skip cases.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `audit-io.ts` — collectors after the font check; `commandResultAsync`.
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding read; no lesson matched this leaf's mechanism.
- blepsis repo (read-only reference): `scripts/blepsis.mjs:479` (`--version` exits early), `scripts/cdp-core.mjs` `launchBrowser` (daemon launch, `LAUNCH_BINARY_NAMES`), `scripts/render.mjs` (managed per-invocation Chrome).

## Interfaces

- `launchIsolatedBrowser(): Promise<{ runtimeDir, realDir, binaryPath, port, child }>`; `closeBrowser(browser): Promise<void>` — page-measure.mjs (exists).
- `assertSiteFonts({ siteId, packageDir, pageUrls }): Promise<void>` — signature kept.
- `chromeVersion(): Promise<string>` — newly exported (D2).
- `assertLighthouseChromium(recorded, browserVersion): void` — unchanged.
- `commandResultAsync(cmd, haltCode)` — audit-io.ts (exists).

## Checklist / waves

Serial-solo: one unit owns every affected path, so A implements the plan directly per implement-issue's rule.

- **U1** (A): `.claude/workflow/scripts/capture-chain-evidence.ts`; `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`; `chain-font-fixture.ts`; `chain-capture-private-browser.test.ts`. Shared test resources: private runtimes and ports only (per test); no shared live fixture, account or site. Depends on nothing outside the leaf.
- Tests committed before product code (this pass's commit): new `chain-capture-private-browser.test.ts`, new `chain-font-fixture.ts`, `chain-capture-font-gate.test.ts` refactor.
- Product (implement pass): D1–D3, D12 in `capture-chain-evidence.ts`.
- Docs: no agent or human doc is affected; the only docstring-class change is the header comment in the owned script (D12).

## Done-criteria proofs

### C1 — overlapping font checks both finish, shown twice; shared-owner break loses the held browser

- **Observation**: held check's private runtime + `DevToolsActivePort` live at the gate latch; both `assertSiteFonts` settle with their own verdict — (a) both accept, (b) the other check refuses a font while the held one then accepts. Break: shared owner → held check fails on lost browser.
- **Catches**: any reintroduced cross-owner lifecycle call reaching the held browser.
- **Proof**: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts` (test 1).
- **Red at planning**: base run `check-base-private-browser-1794414865696-1562574.log` — `(fail) ... a held font check and a finished font check both deliver their own verdict`, `CHAIN_FONT_REFUSED ... browser navigation failed ... Target.createTarget failed: Failed to open a new tab` (the deliberate-break observation, D9).
- **Size**: minutes. **Rerun trigger**: changes to `assertSiteFonts`, page-measure lifecycle, or this test.
- **Condition trace**: "browser lifetimes held overlapping" — gate guarantees containment (B's browser live before A starts); a break needs shared browser state — the calls share only `launchStats` counters and the `sessions` map keyed by distinct realDirs, no reachable path to the other browser; the one class that could (unscoped calls) is what the base red observes.

### C2 — a browser the check did not launch still answers after a font check and a version read

- **Observation**: bystander `blepsis launch` in a private runtime (D5); `/json/version` ok after `assertSiteFonts` and after `chromeVersion` with `BLEPSIS_RUNTIME_DIR` set in the check's process.
- **Catches**: unscoped `blepsis quit`/`stop`/launch in the check or its failure handling.
- **Proof**: same command (test 2).
- **Red at planning**: same log — `bystander after font check: Expected true, Received false` (the check's `blepsis quit` killed the bystander).
- **Size**: minutes. **Rerun trigger**: same.

### C3 — after any ending, the check's own browser and private runtime are gone

- **Observation**: live port + realDir while held (acceptance), then `/json/version` refused and link + realDir gone; same for font refusal, launch failure, navigation failure (live port via `watchPort`), and the version read (live port mid-read; sentinel version).
- **Catches**: leaked browsers/profiles/runtimes on any exit path.
- **Proof**: same command (test 3).
- **Red at planning**: same log — `one private runtime minted: Expected 1, Received 0`.
- **Size**: minutes. **Rerun trigger**: same.
- **Condition trace**: all four endings traced — `finally { closeBrowser }` covers every throw after launch; `launchIsolatedBrowser` removes its own runtime on launch failure; navigation failure throws inside `try`, `finally` closes. Each has a case (D7).

### C4 — the recorded chrome version is the privately launched binary's version, picked in the helper's order

- **Observation**: marker files show `CDP_BROWSER_BINARY` beats `CHROME_PATH` for both callers; `CHROME_PATH` beats PATH shims; with neither set the pinned Chromium is used, the PATH `google-chrome-stable` shim never runs, and `chromeVersion()` equals `chromium.executablePath() --version` (sentinel `999.0.0.0` proves the binding in wrapper cases).
- **Catches**: a launch or version read falling back to PATH (today's `156.0.8078.79` desktop Chrome) or inverted precedence.
- **Proof**: same command (test 4 + test 3's version-read subcase).
- **Red at planning**: same log `(fail)` plus `check-base-chromeversion-chrome-path-1794414923676-1649358.log` — `chromeVersion(): 156.0.8078.79, marker exists: false` under `CHROME_PATH=<shim>`: the old read picks PATH Chrome and ignores `CHROME_PATH`.
- **Size**: minutes. **Rerun trigger**: changes to binary resolution or the version read.
- **Condition trace**: precedence (three cases, D6), binding (sentinel), never-PATH (shim marker absent + version not sentinel). `main` sets `CHROME_PATH` to the pinned Chromium before `chromeVersion` runs, so a capture without `CDP_BROWSER_BINARY` records that Chromium — intended per design.

### C5 — kept refusals

- **Observation**: every font fault refuses `CHAIN_FONT_REFUSED`; changed package font at recapture refuses; a lighthouse user agent on another Chromium major refuses `CHAIN_CHROMIUM_MISMATCH`.
- **Proof**: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts` — the four browser-boundary gate cases and the refresh case are existing proofs (green at base, `check-base-existing-font-cases-1794415065181-1748734.log`, 10 pass); the mismatch unit test is new in the same file and green at base (kept refusal, not new behavior).
- **Size**: minutes. **Rerun trigger**: changes to font evidence, `assessFontEvidence`, or `assertLighthouseChromium`.
- **Condition trace**: "every font fault … still refused" — throw sites and message shapes preserved verbatim (D1); the refusal-at-recapture path unchanged.

### C6 — no unscoped close/start/tab call in the check, version read or their failure paths

- **Observation**: code shape — `blepsis(` appears only as `['--version']` in the diff; `quit`/`launch`/`open_tab` gone including finally paths; Playwright `newPage` opens pages inside the private browser.
- **Proof**: judged by reading at check.review, together with C2's red-before (D10). No command.
- **Condition trace**: closes→none outside `closeBrowser(own)`; starts→`launchIsolatedBrowser` only; opens→`newPage` on the own context; `blepsis --version` verified to exit before runtime resolution.

## Blockers / grants

- No env vars required (`env: []`, no `Missing:` lines in `akrogon status`). No paid or live operations; every launch is a local headless Chromium — no grant count lines apply.
- Kept logs: `check-setup-install`, `check-base-private-browser`, `check-base-chromeversion-chrome-path`, `check-base-existing-font-cases` under `implementation/`.

## Implementation notes

2026-11-11 (implement):
- `page-measure.mjs` is imported as `../skills/_shared/libraries/page-measure.mjs` with named import `{ closeBrowser, launchIsolatedBrowser, type IsolatedBrowser }` (repo convention per `prepare-rendered-review.ts`/`run-site-capture.ts`; types resolve through `page-measure.d.mts`).
- `page.goto(url)` uses the default `load` wait — same load-wait the old `blepsis open_tab` applied.
- Each page closes with `page.close()` after its evidence read (one tab per URL, as before).
- `chromeVersion` reads `<binaryPath> --version` while the private browser is still alive, inside the try that `closeBrowser` finally covers (D2 refined: keeps the live-port observation the plan's C3 proof uses).
- The header comment's "blepsis opens every sampled page" line updates to name the private launch (D12); `blepsis` wrapper keeps its `(args) => commandResultAsync([...], 'CHAIN_FONT_REFUSED')` shape for the surviving `--version` call.

## Notes

- Criterion 4's machine-visible change is intended: without `CDP_BROWSER_BINARY` the font check and version read move from PATH Chrome (`156.0.8078.79` here) to the pinned Chromium (`153.0.8010.12`-class, `chromium-1243`); the committed manifest keeps its recorded `versions.chrome` and nothing is re-recorded.
- Limitation preserved: `launchIsolatedBrowser` needs `XDG_RUNTIME_DIR` (in `pass_env`); the suite already requires the Playwright-managed Chromium (`assertLighthouseChromium`, `main`'s `CHAIN_CHROMIUM_MISSING`).
- The two `captureRepo`-based tests in `chain-evidence.test.ts` shim `lighthouse`/`blepsis` on PATH: with the private browser the font check launches the real pinned Chromium inside the capture run instead of failing on the `exit 97` blepsis shim — slower but the real boundary; the "leaves manifest bytes unchanged" case keeps its skip assertion untouched.
- `Test-Change` trailer goes on the test commit (new file plus refactor of the gate file).
