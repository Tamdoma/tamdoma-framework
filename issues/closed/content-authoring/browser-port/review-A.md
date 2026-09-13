# Review A: browser-port

Base: 20816b5b316de5a424eba23bb91363577a4fd98d
Reviewed head: 12541c437 (browser-port: --port flag and runtime DevToolsActivePort discovery)
Debate: off — no positions/rebuttal files, expected.

## Verification evidence

- `node --test --test-concurrency=1 tests/unit/port-override.test.mjs` → 12 pass, 0 fail.
- `node --test tests/integration/port-flag.test.mjs` → 2 pass, 0 fail (real chromium at /usr/bin/chromium; fixture A writes runtime DevToolsActivePort and plain `cdp-core list` follows it; fixture B connects via CDP_PORT_FILE).
- `npm test` → 141 tests, 139 pass, 2 skipped (parity fixtures absent), 0 fail.
- `bun run hooks:parity` → 36 pass, 0 fail. `bun run contracts:verify` → ok (pre-existing warnings only).
- Live negative check: `cdp-core.mjs --port 1 list` → exit 1, `port_unreachable` JSON on stderr, no file written. `browser-core.mjs --port 1 list_tabs` → exit 1 but prints a raw stack trace (see F1).
- `browser-core.mjs --port 9222 bogus_cmd` → usage error before any fetch (adapter validates binding first). `cdp-core.mjs --port 1 bogus_cmd` → fetches first, then unknown-command (see N1).
- `render.launch.test.mjs` key-order fix verified against `logObservable` emit order: `render.start` fields are `sourceKind, channel, ...logContext(width,height,deviceScaleFactor,format)` — test now matches reality.
- No AREA.md files in the diff; nothing to path-check.

## Findings

### F1 — Fix: adapter prints a stack trace instead of the `port_unreachable` JSON envelope

`browser-core.mjs` `main().catch` writes `e.stack` for any thrown error. When `applyPortOverride` rejects, stderr gets `BrowserCoreError: Cannot reach CDP endpoint…` plus frames — no `code`, no `retryable`, no `context`. Plan verification requires "`--port` on a closed port → non-zero exit, `port_unreachable` JSON on stderr" and D2 defines the typed error contract; `cdp-core.mjs` honors it (`Error:` line + `JSON.stringify(e.toJSON())`), the adapter does not. Reproduced above. Fix: mirror cdp-core's catch — `if (e instanceof BrowserCoreError)` write message + `e.toJSON()` — in the adapter's `main().catch`.

### F2 — Fix: parity/pipeline harness catch-all silently skips real tests on any import failure

`render.parity.test.mjs` and `render.pipeline.test.mjs` wrap `await import('../helpers/render-harness.mjs')` in a bare `try/catch` and, on failure, register one `t.skip` while `it` becomes a no-op — so the 4 pipeline tests and the parity test vanish silently. The intent (brief: "absent parity fixtures → skip") is to skip only when fixtures are missing, but the catch swallows *any* import failure: a missing `pixelmatch`/`pngjs`/`jpeg-js` install or a syntax error in the harness now reports "skipped" instead of failing. That converts a real breakage into a green suite — a test-integrity defect. Fix: catch only the fixture-resolution error (e.g., check `existsSync`/the harness's specific throw, or have the harness export a `PARITY_AVAILABLE` sentinel) and let other import failures propagate.

### N1 — Nit: cdp-core fetches `/json/version` before validating the command word

`cdp-core.mjs` runs `applyPortOverride(port)` before checking whether `argv[2]` is a known command, so `--port N bogus` performs a network fetch and writes the runtime port file before exiting 1 on "Unknown command". The adapter validates the binding first. Harmless (the written file is valid) but asymmetric; moving the fetch after the unknown-command check would match the adapter and the plan's "valid only on commands that open a CDP connection" wording.

### N2 — Nit: `cliEnv()` in port-override.test.mjs leaks a temp dir per call

Each CLI-rejection test call does `mkdtempSync` for `BROWSER_CORE_RUNTIME_DIR` with no cleanup. Three calls → three orphaned dirs in tmp. Minor housekeeping.

## Verdict

fix — F1 breaks the documented error contract on one of the two entrypoints; F2 lets a broken harness masquerade as an intentional skip.

---

## Re-check after check.fix (round 1)

Repair head: b721d4682 (repair review findings — adapter error envelope, narrow fixture skip, pre-fetch command validation). Inspected only the diff from 12541c437.

- **F1 confirmed fixed.** `browser-core.mjs` `main().catch` now mirrors cdp-core: `BrowserCoreError` → `Error:` line + `JSON.stringify(e.toJSON())`. Live repro: `--port 1 list_tabs` → exit 1 with `port_unreachable` JSON envelope on stderr. New unit test asserts the envelope.
- **F2 confirmed fixed.** Both files now rethrow any import failure whose message isn't the fixture-resolution error, and pipeline adds a guard test asserting the skip is only that error. Verified: parity/pipeline skip cleanly (fixtures absent), guard test passes.
- **N1 confirmed fixed.** `PORT_COMMANDS` allowlist (`NEEDS_TARGET` + `list`/`ls`/`open`) rejects unknown commands before the fetch; `_daemon` correctly excluded (spawned internally, inherits the env pin). Live: `--port 1 bogus_cmd` → exit 1, no fetch, no file written.
- **N2 confirmed fixed.** Single `CLI_RUNTIME_DIR` + `after()` cleanup.

Evidence: `port-override.test.mjs` 14/14 pass; `npm test` 144 tests, 142 pass, 2 skipped, 0 fail; `hooks:parity` 36/0; `contracts:verify` ok. No new defects introduced by the repair.

**Verdict: ready**

---

## Merge evidence (slot A)

Rebased `browser-port` onto `origin/main` (4f6ad8e86) cleanly — head e84cb6113. AKROGON_BASE refreshed to 4f6ad8e8611f3f114fa1ad00831f7685757ed242.

- `bun run hooks:parity` → 36 pass, 0 fail
- `bun run contracts:verify` → ok (pre-existing warnings only)
- `bun run hooks:selftest` → 1455 pass, 0 fail
- `cd .claude/browser-core && npm test` → 144 tests, 142 pass, 2 skipped (parity fixtures absent), 0 fail
