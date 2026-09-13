# Implementation brief: script-execution-gate

## 1. Goal

Add the `script-execution` runtime gate to `dev-build-astro`: prove declared third-party scripts actually execute in the built site by driving it through browser-core, per plan D1–D10. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/script-execution-gate`.

## 2. Acceptance criteria

1. `verification-gates.json` contains `script-execution` (`phases: ["development"]`, `blocking: true`, `script: "scripts/verify-script-execution.js"`, args `["${project_path}", "--analytics-config-path", "${analytics_config_path}"]`, `timeout_ms: 60000`) and the script file exists.
2. `node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` exits 0: `gtm-pass` → exit 0 + artifact `verdict: "pass"` with both checks true; `gtm-missing-fail` → exit 1 + `verdict: "fail"`; `no-config-noop` and missing-config-path → exit 0 + `verdict: "noop"` with a recorded reason; `ga4-pass` → exit 0.
3. Every run leaves `.script-execution-report.json` in the fixture project root.
4. The adapter invocation is `node <…/browser-core/scripts/browser-core.mjs> <op> …` — the approved `browser-core-adapter` shape; no hook change.
5. `gtm.md` contains no DevTools instruction and references the `script-execution` gate.
6. `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` exit 0.

## 3. Read-first

- `issues/open/website-verify-gates/script-execution-gate/plan.md` (registered checkout — decisions D1–D10)
- `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js` — copy this file's shape: `parseArgs`, `readConfig` (js-yaml), `readDistHtml`, `selfTest` fixture loop, exit codes
- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` ~740-790 — `runPrefixedServeCheck` ephemeral static-server pattern
- `.claude/browser-core/scripts/cdp-core.mjs` ~2288-2301 (`open` prints `Opened new tab: <prefix8>`), ~1130 (`netStr` resource line format), `stop` semantics
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — entrypoint resolution, error codes
- `.claude/hooks/infrastructure/browser-policy.ts` APPROVED_COMMANDS + `default-browser-policy.ts` line scanner
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` ~30-50 (`public_id_sink` path/key), `gtm.md` :235
- `package.json` test block ~45-56 and `framework:verify:core` ~81
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- **New** `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (CJS):
  - `parseArgs`: positional `projectPath`, `--analytics-config-path <p>`, `--browser-core-path <p>`, `--self-test`.
  - Adapter resolution ladder: flag → `<repoRoot>/.claude/browser-core/scripts/browser-core.mjs` → `~/.claude/skills/browser-core/scripts/browser-core.mjs` → `~/.codex/skills/browser-core/scripts/browser-core.mjs`; none → exit 1 `SCRIPT_EXECUTION_BROWSER_CORE_MISSING`. repoRoot = `path.resolve(__dirname, '..', '..', '..', '..')`.
  - Adapter calls via async `child_process` (`execFile`/`spawn` promisified — never `spawnSync`; the gate's HTTP server must answer while the adapter runs). Spawn file `node`, env `BROWSER_CORE_QUIET=1`.
  - Serve `dist/` on `http://127.0.0.1:<ephemeral>` (`http.createServer`, `listen(0)`, pathname→file, `server.close()` in `finally`). Navigate to `/`; if no root `index.html`, first sorted `.html`.
  - Flow: `open_tab` (parse `/Opened new tab:\s+(\S+)/`) → `navigate <target> <url>` → poll ~10s: `eval` every ~500ms until container global holds, then poll `network` for the loader entry → `stop <target>` in `finally`.
  - Provider dispatch on `container.type`: `gtm` → eval `window.google_tag_manager` own-key `<id>` + network URL containing `gtm.js` and `id=<id>`; `ga4-direct` → eval `typeof window.gtag === 'function'` + network containing `gtag/js` and `id=<id>`. Id from `<project_path>/<container.public_id_sink.path>` JSON at `sink.key`.
  - No/empty config path, missing config file, or config without `container` → exit 0 noop + reason. Declared container + unresolvable id → exit 1 `SCRIPT_EXECUTION_ID_UNRESOLVED`. Unknown `container.type` → exit 1 `SCRIPT_EXECUTION_PROVIDER_UNSUPPORTED`. Declared + missing `dist/` → `SCRIPT_EXECUTION_DIST_MISSING`; no `.html` → `SCRIPT_EXECUTION_NO_HTML`.
  - Artifact `<projectPath>/.script-execution-report.json` every run: `{ "gate": "script-execution", "ts", "provider", "id", "url", "checks": { "containerGlobal": bool|null, "loaderRequest": bool|null }, "verdict": "pass"|"fail"|"noop", "reason"? }`.
  - `--self-test`: run the four fixtures + missing-config-path case through the real gate path with `--browser-core-path` pointed at the stub; assert exit codes, artifact verdicts, and that resolved adapter path matches `browser-core[\/]scripts[\/]browser-core\.mjs$` with spawn file `node`.
- **New** `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/browser-core/scripts/browser-core.mjs` — stub adapter (ESM fine): `open_tab` prints `Opened new tab: <id>`; `navigate` fetches the page over HTTP, discovers loader script src, fetches it, records `{ gtmReady, gtmId, gtagReady, resources: [{name}] }` to state file (`SCRIPT_EXECUTION_STUB_STATE` env, tmpdir default); `eval` answers the two known expressions from state; `network` prints recorded entries in `netStr` format; `stop` clears state.
- **New** fixtures `gtm-pass`, `gtm-missing-fail`, `no-config-noop`, `ga4-pass` under `fixtures/script-execution-gate/` — each `analytics-config.yaml` (except noop's container-less config) + `src/data/analytics.public.json` + `dist/` (`index.html`; pass fixtures also `dist/gtm.js` or `dist/gtag/js` stub container that the stub adapter treats as executing).
- **Edit** `.claude/skills/dev-build-astro/verification-gates.json` — append gate entry per criterion 1.
- **Edit** `package.json` — add `"test:script-execution-gate": "node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test"`; append `&& bun run test:script-execution-gate` to `framework:verify:core`.
- **Edit** `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — replace the `:235` DevTools bullet with a pointer to the `script-execution` gate.

## 5. Do-not, reasons and exceptions

- Do NOT touch `.claude/browser-core/` — engine changes are the browser-port leaf's scope (design exclusion). Exception: none; a missing op returns a mismatch.
- Do NOT touch `.claude/hooks/` — criterion 4 is satisfied by the approved adapter shape; hook edits belong to the hook-test-consolidation leaf family. Exception: none.
- Do NOT use `spawnSync` for adapter calls — it blocks the event loop and deadlocks the gate's own HTTP server. Exception: none.
- Do NOT put `node` and a `browser-core*.mjs` path on one source line — `default-browser-policy`'s line scanner flags it repo-wide. Keep them as separate array elements/lines like `audit-core.ts:809-815`. Exception: none.
- Do NOT edit `verification-gates.md` — it already omits auto-run gates; JSON is the authority. Exception: none.
- Do NOT weaken criteria or add unrequested providers/options. Exception: a revised brief from B.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Write `verify-script-execution.js` (criteria 1,3,4) → `node … --self-test` fails only on missing fixtures.
2. Write stub adapter + four fixtures (criterion 2) → self-test exits 0.
3. Register gate in `verification-gates.json` (criterion 1).
4. `package.json` edits → `bun run test:script-execution-gate` exits 0.
5. `gtm.md` edit (criterion 5) → `grep -n DevTools .claude/skills/dev-build-astro/subroutines/analytics/gtm.md` empty.
6. Run commands in section 7.

Advisory size: ~8 files, under 40 turns.

## 7. Commands

```bash
AKROGON_BASE=a89499d1c88e16cb1f2b2e4627dea393249963e5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test
bun run hooks:selftest
```

## 8. Done-when, evidence and report

All six acceptance criteria verified with pasted command output. The self-test is the end-to-end artifact: it drives the real gate path (HTTP server + adapter protocol) against fixtures whose served content decides pass/fail. Live-Chrome behavior is covered by the open limitation in plan.md, not re-verified here.

Repair (check.fix round 1): merge-conflict resolution only — rebased `66af66e82` onto `origin/main` `e378be1c9` (render-census-and-meta); `package.json` `framework:verify:core` conflict resolved keeping both additions (`validators:verify-render-coverage-fixtures` upstream + `test:script-execution-gate` after `test:mockup-prefix`). Before `66af66e82`, after `33223fd34`. Post-rebase checks: `bun run test:script-execution-gate` exit 0, `bun run validators:verify-render-coverage-fixtures` PASS, `bun run hooks:parity` 36/0, `bun run contracts:verify` ok, `bun run hooks:selftest` 1507/0.

Changed files and reasons: `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (new gate: serves dist/ on 127.0.0.1:<ephemeral>, drives it via `node <adapter> open_tab|navigate|eval|network|stop` with async spawn + BROWSER_CORE_QUIET=1, polls ~10s for container global + loader request, writes `.script-execution-report.json` every run, noop/fail-closed semantics per D4); `scripts/fixtures/script-execution-gate/` (stub adapter simulating execution via real HTTP fetches against the gate's server — container globals set only when the served script body installs them — plus fixtures gtm-pass, gtm-missing-fail, no-config-noop, ga4-pass, missing-config-path); `verification-gates.json` (script-execution gate: development, blocking, 60s); `package.json` (test:script-execution-gate + framework:verify:core entry); `gtm.md` (DevTools bullet → gate pointer); `.gitignore` (`.script-execution-report.json` generated artifact). Commit `66af66e82`.
Tests run: `node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` → exit 0, all 5 cases PASS (gtm-pass both checks true; gtm-missing-fail exit 1 verdict fail; no-config-noop + missing-config-path exit 0 verdict noop with reasons; ga4-pass exit 0); `bun run test:script-execution-gate` → exit 0; `bun run hooks:parity` → 36 pass 0 fail; `bun run contracts:verify` → ok (pre-existing warnings); `bun run hooks:selftest` → 1507 pass 0 fail incl. repo-wide default-browser-policy scan 0 violations; full `framework:verify` → all steps pass except three failures reproduced identically on clean base a89499d1c (Nits): `lifecycle.ts --self-test` (recursive-yaml-alias expected malformed, got unsupported-future), `docs:check-merge-recipe-coverage` (unmatched operator actions), `test:integrations` (Lens resolve closure boundary).
Known limitations: live-Chrome path untested here (plan's open limitation): requires operator Chrome with remote debugging; absent → chrome_not_found gate failure; opened tabs persist (no close-tab op). ga4-direct coverage added beyond the brief's GTM-only wording — flagged in plan D4 for review.
Unverified criteria: none.
