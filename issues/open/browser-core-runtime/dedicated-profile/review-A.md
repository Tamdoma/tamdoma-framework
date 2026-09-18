# Review A: dedicated-profile

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
Reviewed head: `acf6fb15b` on `dedicated-profile`
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Verdict: nits

All six done-criteria verified against the diff and live surface. No Fix findings.

## Criteria check

1. **Owned-surface attach** — `devToolsCandidatePaths` now returns only `CDP_PORT_FILE` + `RUNTIME_DIR/DevToolsActivePort`; all personal-profile paths deleted. `getWsUrl` verifies pin `profile_dir === resolveProfileDir()`, `adapter_path === fileURLToPath(import.meta.url)`, profile `DevToolsActivePort` line 1 === pin.port, then probes `/json/version`; any failure launches. Foreign `CDP_PORT_FILE`/`CDP_HOST` throw `incompatible_override`. Negative tests cover foreign `profile_dir`, foreign `adapter_path`, stale pin, profile-port mismatch, foreign port file, non-loopback host, and a live foreign-browser `--port` rejection. ✓
2. **Flag set** — spawn args asserted by exact `deepEqual` including `--user-data-dir=<profile>` and absence of `--enable-automation`. ✓
3. **Profile gate** — `mkdirSync` + `accessSync(R_OK|W_OK|X_OK)` wrapped in `ProfileUnusableError` naming `context.dir`; tests cover regular-file and `0o000` dir; no throwaway profile. ✓
4. **Doc corrections** — grep confirms zero `Allow debugging`/`click Allow` literals outside node_modules; `browser-automation.md:30` states measured behavior; SKILL.md env docs state the owned-browser restriction. `browser-default.md` and `dev-cf-workers-setup` correctly untouched (no Allow claim present — plan N1/N2 confirmed). ✓
5. **Auto-launch** — `list`/`open`/daemon all route through `getWsUrl`; integration test `list with no prior launch auto-starts the dedicated browser` passes live; report records manual run on Chrome 153.0.8010.47 with pin contents and second-op reuse. ✓
6. **`bun run browser-core:test`** — rerun: 169 pass, 0 fail, 2 skipped (parity fixtures absent). ✓

## Verification evidence (rerun by A)

- `bun run browser-core:test` → 169 pass, 0 fail, 2 skipped
- `npm run test:integration` → 13 pass, 0 fail, 2 skipped; all five new/changed cases pass live (auto-launch, foreign `--port` reject, dedicated `--port` pin, foreign `CDP_PORT_FILE` reject)
- `AKROGON_BASE=3f7b9b6e… bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → ok (pre-existing test-audit warnings only)
- AREA.md check: no AREA files in diff — nothing to enumerate
- Report claims verified: `selftest` 1441 pass cited, not rerun (no hook files touched); live run evidence consistent with integration results

## Nits

- **N1 — stale `--port` usage text.** `browser-core.mjs:289` and the `cdp-core.mjs` USAGE block still say "pin discovery to CDP port N … writes runtime DevToolsActivePort" with no mention of dedicated-profile verification or `incompatible_override`. Doc gap only; SKILL.md is correct.
- **N2 — pin-less runtime upgrade edge.** A runtime holding `DevToolsActivePort` but no `browser-pin.json` (written by pre-change code) makes `getWsUrl` launch; if the recorded browser is still alive holding the profile singleton, the second launch exits before announcing DevTools → `browser_launch_failed` instead of attach. By-design pin authority (D3); narrow one-time migration edge, recoverable by stopping the old browser.
- **N3 — report inaccuracy.** "Chrome only writes `DevToolsActivePort` in the profile dir for `--remote-debugging-port=0`, not explicit ports" is wrong — Chromium writes it whenever the devtools server starts. Immaterial: the positive `--port` test uses a port-0 launch and the mechanism holds either way.

## Notes

- `ChromeNotFoundError` retained exported per plan N4; `devToolsCandidatePaths` similarly retained as a tested export though no production caller remains — consistent with the plan's compatibility posture.
- `applyPortOverride` order (probe → profile check → write port file → write pin) verified: rejection leaves neither file; pin written after port file so a crash cannot leave a pin without a port file.
- `getWsUrl` post-launch reads `launchedLines[1]` unchecked; `launchBrowser` always writes two lines via `applyPortOverride`, so this is an internal contract, not a defect.

## Merge evidence (slot A)

- Rebase target: `origin/main` = `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65` (unchanged from reviewed base; rebase no-op, head stays `acf6fb15b`)
- `bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → ok (pre-existing test-audit warnings only)
- `checks.test` (parity + contracts) → green
- `checks.test_changed` with `AKROGON_BASE=3f7b9b6e…` → green
- `bun run hooks:selftest` → 1441 pass, 0 fail
- Lesson recorded: `learnings/history/2026-09-18-cli-usage-strings-semantics-change.md` + LESSONS.md line (N1, CLI usage strings drift on semantics change)
