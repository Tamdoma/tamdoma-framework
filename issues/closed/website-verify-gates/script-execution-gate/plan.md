# Plan: script-execution-gate

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: `verification-gates.json` has 14 script gates, all static; `gtm.md:235` still delegates the `gtm.js` check to DevTools. The gate runner (`posttool-skill.ts:344-390`) spawns each gate script with `process.execPath` and resolves `${project_path}`/`${analytics_config_path}` from handoff inputs — same arg shape as `consent-lifecycle`/`analytics-id`. Browser driving must use the CDP control path (`open_tab`/`navigate`/`eval`/`network`/`stop`): the render path exposes no eval or network surface, and browser-core engine changes are excluded by the design. The control path needs the operator's Chrome with remote debugging — that is the sanctioned browser surface and the honest failure mode (`chrome_not_found`) when absent.

## Decisions

- D1: Register gate `script-execution` in `dev-build-astro/verification-gates.json`: `phases: ["development"]`, `blocking: true`, `script: "scripts/verify-script-execution.js"`, `args: ["${project_path}", "--analytics-config-path", "${analytics_config_path}"]`, `timeout_ms: 60000` (browser attach + page load + poll exceeds the 15–30s static-gate norm).
- D2: `scripts/verify-script-execution.js` (CJS, matching sibling gate scripts) drives the site through the unified adapter only: `open_tab` → `navigate` → poll `eval` + `network` → `stop <target>` in `finally`. Spawn shape is `node <adapter> <op> <args>` — verbatim the hook's approved `browser-core-adapter` pattern (`browser-policy.ts` APPROVED_COMMANDS), satisfying done-criterion 2 with zero hook changes. Adapter resolution ladder: `--browser-core-path` flag → `<repoRoot>/.claude/browser-core/scripts/browser-core.mjs` → `~/.claude/skills/browser-core/scripts/browser-core.mjs` → `~/.codex/skills/browser-core/scripts/browser-core.mjs`; none found → exit 1 `SCRIPT_EXECUTION_BROWSER_CORE_MISSING`. Spawns are async (`child_process.spawn`/`execFile` promisified), never `spawnSync`: the gate's own HTTP server must answer requests while the adapter process runs. `BROWSER_CORE_QUIET=1` on adapter spawns.
- D3: Serve `dist/` over `http://127.0.0.1:<ephemeral>` inside the script — same pattern as `runPrefixedServeCheck` (`lib/mockup-prefix/index.js:740-790`): `http.createServer`, `listen(0)`, pathname→file mapping, `server.close()` in `finally`. Navigate to `/` (first sorted `.html` if no root `index.html`). `file://` rejected — the page's real script tags must execute over HTTP. Declared config + missing `dist/` → fail `SCRIPT_EXECUTION_DIST_MISSING`; no `.html` → fail `SCRIPT_EXECUTION_NO_HTML`.
- D4: Provider dispatch on `container.type`. `gtm`: eval asserts `window.google_tag_manager` has own key `<id>`; network asserts a resource entry whose URL contains `gtm.js` and `id=<id>` (host-agnostic — covers first-party GTM proxies and the hermetic fixture). `ga4-direct`: eval asserts `typeof window.gtag === 'function'`; network asserts `gtag/js` with `id=<id>`. The id resolves from `container.public_id_sink`: `<project_path>/<sink.path>` JSON → `sink.key`. No/empty config path, missing config file, or config without `container` → exit 0 no-op with recorded reason. Declared container with unresolvable id → fail `SCRIPT_EXECUTION_ID_UNRESOLVED`. Unknown `container.type` → fail `SCRIPT_EXECUTION_PROVIDER_UNSUPPORTED` (fail-closed; a silent skip would recreate the unverified-script hole). Note for review: the brief names only GTM assertions; `ga4-direct` coverage is added because a declared ga4-direct config would otherwise false-fail the GTM-shaped check — same mechanism, ~30 lines.
- D5: Post-navigate poll on a shared ~10s deadline: `eval` every ~500ms until the container global holds, then confirm the loader request in `network` resource entries (also polled — resource timing appears on completion). Both must hold for pass.
- D6: Artifact `<project_path>/.script-execution-report.json` written every run (mirrors `.render-coverage-report.json` convention): `{ "gate": "script-execution", "ts", "provider", "id", "url", "checks": { "containerGlobal": bool|null, "loaderRequest": bool|null }, "verdict": "pass"|"fail"|"noop", "reason"? }`.
- D7: `--self-test` hermetic mode, fixtures under `scripts/fixtures/script-execution-gate/`. Stub adapter at `fixtures/script-execution-gate/browser-core/scripts/browser-core.mjs` so `--browser-core-path` exercises the real resolution shape. The stub simulates, not stubs-out: `open_tab` prints `Opened new tab: <id>`; `navigate` fetches the page over HTTP from the gate's own server, discovers the loader script src, fetches it, and records state (container-global flag + resource list) in a state file (`SCRIPT_EXECUTION_STUB_STATE` env, tmpdir default); `eval` answers the two known expressions from state; `network` prints recorded entries in `netStr` format; `stop` clears state. Pass/fail is decided by served fixture content. Cases: `gtm-pass` (config + sink + `dist/index.html` referencing same-origin `/gtm.js?id=GTM-STUB123` + `dist/gtm.js` stub container) → 0/pass; `gtm-missing-fail` (config + sink, no loader in HTML) → 1/fail; `no-config-noop` (config file without `container`) → 0/noop; `ga4-pass` (`ga4-direct` config, `/gtag/js?id=G-STUB456` + `dist/gtag/js` stub) → 0/pass; plus a missing-config-path invocation → 0/noop. Self-test asserts exit codes and artifact verdicts, and asserts the resolved adapter path matches `browser-core[\/]scripts[\/]browser-core\.mjs$` with spawn file `node`.
- D8: `package.json`: add `"test:script-execution-gate": "node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test"` and append `&& bun run test:script-execution-gate` to `framework:verify:core` — every sibling gate self-test lives there.
- D9: `gtm.md`: drop the `:235` DevTools bullet; point at the `script-execution` gate as the `gtm.js`-per-load check. No `verification-gates.md` runbook change — it already omits auto-run gates (`analytics-id`, `motion-coverage`, `mockup-prefix` are absent); the JSON is the gate authority.
- D10: Line-scanner safety: `default-browser-policy` scans skill scripts line-by-line for `node\s+.*browser-core...mjs`; keep `node` and the adapter path on separate lines (spawn args array style, as `audit-core.ts:809-815` does). The stub's filename is fine — only line content is scanned.

## Read-first

- `.claude/skills/dev-build-astro/verification-gates.json` (gate entry shape; `consent-lifecycle`/`analytics-id` entries are the arg template)
- `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js` and `verify-consent-lifecycle.js` (parseArgs, `readConfig` via `js-yaml`, `readDistHtml`, `selfTest` fixture loop)
- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` (`runPrefixedServeCheck` ~740-790 — ephemeral static-server pattern)
- `.claude/browser-core/scripts/browser-core.mjs` (COMMAND_MAP op names) and `cdp-core.mjs` (`open` output at ~2288-2301, `netStr` resource format ~1130, `stop` semantics)
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` (entrypoint resolution, error codes, "Allow debugging?" posture)
- `.claude/hooks/infrastructure/browser-policy.ts` (APPROVED_COMMANDS `browser-core-adapter` regex) and `default-browser-policy.ts` (line scanner + allowlist)
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` (~30-50: `public_id_sink` path/key table) and `gtm.md` (:235 line to replace)
- `.claude/hooks/posttool/posttool-skill.ts` (~344-390: gate spawn, arg templating, timeout)
- `package.json` (test-script block ~45-56, `framework:verify:core` ~81)

## Interfaces

- `analytics-config.yaml`: `$schema: analytics-config-v1`; `container.type` ∈ `gtm | ga4-direct`; `container.public_id_sink.{path,key}`.
- Sink JSON at `<project_path>/<sink.path>`: `{ "<key>": "<public-id>" }`.
- Adapter ops used: `open_tab [url]` → stdout `Opened new tab: <prefix8>` (parse `/Opened new tab:\s+(\S+)/`); `navigate <target> <url>`; `eval <target> <expr>` → prints expression value (`true`/`false`); `network <target>` → lines `<ms>ms <bytes>B <type> <url>`; `stop <target>`.
- Artifact: `<project_path>/.script-execution-report.json` per D6.
- Stub contract: env `SCRIPT_EXECUTION_STUB_STATE` (state file path); ops `open_tab|navigate|eval|network|stop`; state = `{ gtmReady, gtmId, gtagReady, resources: [{name}] }`.

## Ordered checklist

1. Write `scripts/verify-script-execution.js` per D2-D6 → `node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` fails only on missing fixtures.
2. Write stub adapter + four fixtures per D7 → self-test exits 0.
3. Register the gate in `verification-gates.json` per D1.
4. `package.json` edits per D8 → `bun run test:script-execution-gate` exits 0.
5. `gtm.md` edit per D9 → `grep -n DevTools .claude/skills/dev-build-astro/subroutines/analytics/gtm.md` is empty.
6. Run the full verification block below.

## Acceptance criteria

1. `verification-gates.json` contains `script-execution` (development, blocking, `scripts/verify-script-execution.js`, `${project_path}` + `--analytics-config-path ${analytics_config_path}` args) and the script exists.
2. `--self-test` exits 0: `gtm-pass` → exit 0, artifact `verdict: "pass"` with both checks true; `gtm-missing-fail` → exit 1, artifact `verdict: "fail"`; `no-config-noop` and missing-config-path → exit 0, artifact `verdict: "noop"` with a recorded reason; `ga4-pass` → exit 0.
3. Every run leaves `.script-execution-report.json` in the fixture project root.
4. The adapter invocation is `node <…/browser-core/scripts/browser-core.mjs> <op> …` — the approved `browser-core-adapter` shape; no hook change.
5. `gtm.md` contains no DevTools instruction and references the `script-execution` gate.
6. `bun run hooks:parity`, `bun run contracts:verify`, and `bun run hooks:selftest` exit 0 (selftest includes the repo-wide default-browser-policy scan → proves no static violations in the new files).

## Verification

```text
node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test
bun run test:script-execution-gate
bun run hooks:parity
bun run contracts:verify
bun run hooks:selftest
```

Expected: self-test prints per-fixture PASS lines and exits 0; blocking checks and the hook suite stay green.

## Open limitation

The control path requires the operator's Chrome running with remote debugging; when absent the gate fails `chrome_not_found` rather than skipping — intended for a blocking runtime gate, but it couples the development phase to a live browser. Each run opens a background tab that needs Chrome's one-time "Allow debugging?" approval and stays open (browser-core has no close-tab op; `stop` only ends the daemon). The gate proves the container bootstrap executed and its loader request completed; container-side tag/consent misfires remain outside what page code can prove — matching the seed report, where those causes were external.

## Dependencies

None — `blocked-by` is empty. Collision note: sibling leaves may touch `package.json` and `verification-gates.json`; both edits here are single-token/appended-entry changes to minimize merge surface.
