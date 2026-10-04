# Plan: blepsis-link

Every framework browser call becomes the bare command `blepsis <op>` on PATH. `.claude/browser-core/` is deleted; the hook allows only the exact `blepsis` token; converted callers spawn `blepsis` with no runner and no path flags.

Credentials: none. `akrogon status blepsis-link` shows no `Missing:` vars and the design names none.

## Decisions

- D1: Canonical interface is the bare executable token `blepsis` — `blepsis <op> [args...]`, `blepsis --port <N> <op>` (CDP ops only), `blepsis --self-check`. No fixed path, no `node`/`bun` runner, no `--browser-core`/`--browser-core-path` flags anywhere.
- D2: `CANONICAL_BROWSER_REPLACEMENT` = `` `blepsis <op>` ``. Block/warn text names `blepsis <op>` plus the G2 install message, verbatim: `Install blepsis: \`git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install\` (Node 22+, Chrome-family browser).`
- D3: Policy (`browser-policy.ts`):
  - New allowance `blepsis-command`, matched on the raw shell token equal to `blepsis` (quotes stripped, env prefixes stripped). Do not reuse `extractCommandWord` (it strips directories and lowercases).
  - An executable token that is `blepsis` only by basename (`./blepsis`, `~/bin/blepsis`, `/x/blepsis`) is blocked `raw-browser-core` (direct-tool spelling).
  - Script-run block covers `node` and `bun` executables: when the executable token is `node` or `bun`, `extractNodeScriptCandidate`'s first non-flag arg matching `browser-core` (existing `BROWSER_CORE_TOKEN_PATTERN`) or `blepsis\.mjs` is blocked `raw-browser-core`. The canonical-path `allowed('browser-core-adapter')` branch and `APPROVED_COMMANDS`' `bun run browser-core:*` allowance are deleted.
  - `BROWSER_CORE_SKILLS` = `{'blepsis'}` (allowance name `blepsis-skill`). `USER_BROWSER_SKILLS`, `classifyBrowserToolName`, playwright/puppeteer allowances untouched (peer leaf's turf).
  - Unresolved calls (`node "$B"`, `$runner …`) stay unclassified; the limit is documented in `browser-default.md`. Echo/heredoc text naming blepsis is not execution (existing segmenter behavior).
  - Per-segment precedence stays: `blepsis list_tabs && npx playwright codegen` blocks.
- D4: Spawn contract for every executable caller: `spawn('blepsis', [op, ...args])` — no `process.execPath`/`node` runner. A spawn whose executable cannot resolve (ENOENT) or that exits non-zero because `blepsis` is absent surfaces the D2 install message on stderr and never falls back to another engine.
- D5: Env renames: `BROWSER_CORE_RUNTIME_DIR` → `BLEPSIS_RUNTIME_DIR`, `BROWSER_CORE_QUIET` → `BLEPSIS_QUIET`. `CDP_PROFILE_DIR`, `CDP_BROWSER_BINARY`, `CHROME_PATH`, `CDP_PORT_FILE`, `CDP_HOST` stay (blepsis still honors them). `TAMDOMA_TEARDOWN_BROWSER_CORE_ENTRYPOINT` is removed with its branch (D7).
- D6: `teardown-core.ts liveVerify` uses page-measure's isolated helpers (design (A) decision): `launchIsolatedBrowser` once, `openPage` per route, `evalOnPage` per link (`=== true` means anchor still present → `LIVE_VERIFY_FAILED`), `closePage`, `closeBrowser` in `finally`. `runEntryPoint` stays for the deployer/domain/workers connectors; only its browser use goes. Fixture seam: `TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE` env override points at a stub module exporting the same helper names (replaces `browser-core-mock.ts`; `TAMDOMA_TEARDOWN_BROWSER_EXPECT_PRESENT` keeps driving the stub's `evalOnPage`).
- D7: `audit-core.ts` preflight drops the `.claude/browser-core` existence check and the `AUDIT_SATELLITE_BROWSER_CORE_CONNECTION` env hook; `BROWSER_CORE_CONNECTION_LOST` is removed from halt codes, fixtures and docs. No presence/version check anywhere (foreclosed).
- D8: `CANONICAL_BROWSER_OPS` gains `extract_text_style_evidence` (33 ops, blepsis COMMAND_MAP parity); the connector ops table must equal it (pack-registry enforces parity). `invoke/browser-pack.md` requires `BLEPSIS_QUIET=1` parity.
- D9: Rejection fixtures keep old spellings: `scanner-negative/.claude/docs/browser-policy.md`, `bypass-case.md`, `scanner-negative/.claude/browser-core/internal.ts`, `checksums.json` fixture entry, plus classifier `blockedCommands` cases for `node …/browser-core.mjs` and `…/blepsis.mjs` spellings.
- D10: Stub/fake adapters move off file-path injection to PATH injection: `verify-script-execution --self-test` resolves `blepsis` via a PATH-prepended `fixtures/script-execution-gate/bin/blepsis` stub; journalist-pitch prompt-mode test uses a `bin/blepsis` PATH fake. `spawnSync`-recorded argv asserts ops, not paths.
- D11: Blueprint `skill: browser-core` → `skill: blepsis` (phases in `data-led-pr-campaign.md`; `validate-handoff-schema.ts` pr-research-build check follows). Phase name `pr-browser-core-recording` → `pr-blepsis-recording` consistently across blueprint (phase list, arrow, Phase Contracts rows, manifest example, prose) and `journalist-pitch-deliverables.mjs` consumer string.
- D12: `route-fidelity.test.ts` env and assertions rename to `BLEPSIS_RUNTIME_DIR`; the 107-char socket assertion stays because blepsis still writes `browser-core-<target>.sock` names (`cdp-core.mjs:sockPath`). `mpa-navigation/run.js` env renames; its user-data-dir `pkill` stays.
- D13: `dev-cf-domain-purchase` renames: `browser_core_available` → `blepsis_available`, `needs_browser_core_install` → `needs_blepsis_install`, schema file `browser-core-automation.schema.json` → `blepsis-automation.schema.json` ($id + refs), fixtures updated.
- D14: `fixture-browser-core.ts` → `fixture-blepsis.ts` (`fixtureBrowserSnapshot` → `fixtureBlepsisSnapshot`), importer and expected-stub list in `test-satellite-network-blueprint.ts` updated. `tool_checks.browser_core` → `tool_checks.blepsis` in `run-fixture-network.ts`.
- D15: Live proofs run under readiness grants: `BLEPSIS_RUNTIME_DIR=$(mktemp -d /tmp/bl.<6>)`, `BLEPSIS_QUIET=1`, `blepsis launch` or page-measure's own Chrome on `<runtime>/browser-profile`, fixture HTTP servers on 127.0.0.1 only. Cleanup: `blepsis stop <t>` per tab, `blepsis stop`, kill scratch Chrome, rm runtime, no process matching the scratch user-data-dir. Never `~/.blepsis/runtime`, never the operator browser, never non-fixture URLs.
- D16: Deleted upstream surface: `.claude/browser-core/` (46 tracked files), `browser-core:test`/`browser-core:test-render` scripts, `.gitignore:40-42`. Replay specs `git mv` to `.claude/workflow/scripts/e2e/`; the live spec's `../../../skills/_shared/libraries/static-http.mjs` import needs no edit — `.claude/workflow/scripts/e2e/` sits at the same `.claude/` depth, so the relative path resolves identically (verified with `path.relative`). `test:e2e:satellite-*` script paths repointed.
- D17: Docs rewrite: connector `browser-automation.md` becomes the `blepsis <op>` contract (Entrypoint line = `` `blepsis` ``, transport = `blepsis <op>`, prerequisites = installed blepsis + Node 22+ + Chrome-family, ops table unchanged plus `extract_text_style_evidence`, error envelope codes keep `code`/`retryable`, Environment table = `BLEPSIS_QUIET`, `BLEPSIS_RUNTIME_DIR`, `CDP_*`, `CHROME_PATH`, install message D2). `browser-default.md`: tier-1 call is `blepsis <op>`, install message, unresolved-indirection limit (`node "$B"` unclassified), verifier skip-list drops `.claude/browser-core/**`; its claude-in-chrome/chrome-cdp lines stay (peer leaf). `getting-started.md:81` self-check line names `blepsis --self-check`.

## Read-first list

1. `design.md` blepsis surface inventory + hazards (authoritative contract).
2. `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — the doc every validator pins.
3. `.claude/hooks/infrastructure/browser-policy.ts` — classifier.
4. `.claude/skills/_shared/libraries/page-measure.mjs` — `bc()` :253-266, env :253-256, `closeBrowser` :323-327.
5. `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` :256,:303-306,:704-727.
6. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` :340-341,:1085-1105.
7. `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` :42-43,:56-63,:99-111,:455-509.
8. `.claude/hooks/infrastructure/{browser-default-chain.ts,default-browser-policy.ts,pack-registry.ts,pack-manifest-shared.ts}` and `.claude/hooks/validation/validate-handoff-schema.ts` :1148.
9. `/home/ivan/Work/infra/blepsis/scripts/{blepsis.mjs,cdp-core.mjs}` — COMMAND_MAP, error envelope, `Opened new tab:` output, `sockPath` (`browser-core-<id>.sock` stays).
10. `issues/chart/browser-core-path/slots/proof-blepsis-ops-2026-10-04.md` — proven ops + known limits (read via main repo path, not worktree).
11. `.claude/hooks/tests/fixtures/browser-policy/{classifier-cases.json,hook-cases.json,scan-snapshot.json}` — fixture-driven policy tests.

## Interfaces

- Spawned: `spawn('blepsis', args)` / `Bun.spawn(['blepsis', …])` / `spawnSync('blepsis', …)`.
- `open_tab` stdout: `Opened new tab: <targetId8>  <url>` (parsed by `/Opened new tab: (\S+)/`, unchanged).
- `eval` stdout: JSON.stringify'd value (JSON.parse unchanged).
- Error envelope: JSON line on stderr with `code`, `retryable`, `message`, `context`.
- `--port <N>`: CDP ops only; writes runtime `DevToolsActivePort`.
- `blepsis` absent on PATH → spawn ENOENT → stderr D2 install message, non-zero exit.
- Connector doc markers (validator-pinned): `**Entrypoint (both runtimes):**` `` `blepsis` ``; `## Canonical Operations` section table = `CANONICAL_BROWSER_OPS`.
- Page-measure public helpers (unchanged signatures): `launchIsolatedBrowser`, `openPage`, `evalOnPage`, `closePage`, `closeBrowser`, `setViewport`, `measurePage`, `capturePage`, `captureMenuOpen`, `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `probeTransform`, `openBlankTab`, `navigateTab`.

## Work units

### Wave 1 — W1 (three units, no shared paths/resources)

- **W1U1 — Delete, move, scripts/gitignore.** Owns: `.claude/browser-core/` (delete all 46 files), `.claude/workflow/scripts/e2e/satellite-{live,update}-replay.spec.mjs` (git mv + static-http import fix per D16), `package.json:20-23` (drop `browser-core:test*`; repoint `test:e2e:satellite-*`), `.gitignore:40-42`. Proof: `git status` shows deletion+renames, `git grep -l` `.claude/browser-core` empty, moved specs' imports resolve (`node --check` / bun build dry), `package.json` parses. No shared test resource.
- **W1U2 — Spawned-caller conversion.** Owns: `.claude/skills/_shared/libraries/page-measure.mjs` (`bc()` spawn→`blepsis`, env D5, error text→install message); `teardown-core.ts` + `run-fixtures.ts` + new `page-measure-mock.ts` + delete `browser-core-mock.ts` (D6); `audit-core.ts` (`['blepsis','extract_text_style_evidence',…]`, preflight D7) + its `run-fixtures.ts` (drop BROWSER_CORE_CONNECTION_LOST case); `run-satellite-{live,update}-replay.ts` (`Bun.spawn(['blepsis',…])`); `draft-script-shared.mjs` + four PR scripts (drop `--browser-core` flag, spawn `blepsis`) + `journalist-pitch-scripts.test.mjs` (PATH fake); `verify-script-execution.js` (drop flag/resolveAdapter/NODE_BIN, spawn `blepsis`, stub→`fixtures/script-execution-gate/bin/blepsis` PATH shim, `BLEPSIS_QUIET`, `--self-test` asserts `file==='blepsis'` + op argv, missing-adapter report reason names install message); `gate-script-execution.ts` (drop `--browser-core-path`, usage); `route-fidelity/simple-banner/spine.test.ts` (D12); `mpa-navigation/run.js` (D12 env); `write-network-link-plan/test/live.ts` (`blepsis --self-check`); `dev-cf-domain-purchase` renames (D13). Proof: each converted file's own test run (`run-fixtures`, `--self-test`, `bun test` files), plus live runs per criteria 4/6/8. Shared test resource: scratch Chrome + fixture servers (D15) — serial inside the unit.
- **W1U3 — Docs & instruction sweep.** Owns: connector `browser-automation.md` (D17), `browser-default.md` (D17), `getting-started.md`, `invoke/browser-pack.md` (`BLEPSIS_QUIET`), `browser-pack.schema.yaml`, `browser-packs/{README.md,local-business-competitor-search/pack.yaml}`, `.claude/README.md`, `architecture.md`, `browser-packs.md`, `browser-pack-authoring.md`, `browser-pack-candidates.md`, all skill/kit/quickref/subroutine `.md` files in the grep list, blueprint `data-led-pr-campaign.md` (D11), workspaces README, comment-only `browser-core` strings in `.ts`/`.mjs` files outside W1U2's owned files (`preflight.ts`, `landing-measures.mjs`, `review-variants.mjs`, `site-nav-e2e-run.ts`, `check-*.md`, `run-fixture-network.ts` tool_checks D14 field). Proof: `git grep -n 'browser-core\|browser_core\|BROWSER_CORE'` outside issues/learnings/.claude/browser-core/D9-fixtures/W1U2-files returns only policy/validator files owned by wave 2.

### Wave 2 — W2 (two units; both require W1U3 connector doc, W2U2 also W1U1)

- **W2U1 — Runtime policy + chain validator.** Owns: `browser-policy.ts` (D3), `browser-default-chain.ts` (`CANONICAL_BROWSER_CORE_ENTRYPOINT` → `` `blepsis` ``; extractEntrypoint regex + doc validator logic; rejects browser-core path), `fixtures/browser-policy/{classifier-cases,hook-cases,scan-snapshot}.json` (allow `blepsis <op>`/`blepsis --port …`/`blepsis` skill; block node+bun script runs, basename-path negative case, chained engine after allowed blepsis; unchanged engine/MCP cases; updated `expectedReplacement` strings), `browser-policy.test.ts`, `browser-path-policy.test.ts`, `browser-default-chain.test.ts` (accepts `blepsis <op>` chain, rejects browser-core path chain). Proof: `bun test .claude/hooks/tests/{browser-policy,browser-path-policy,browser-default-chain}.test.ts`.
- **W2U2 — Static validators + schema.** Owns: `pack-manifest-shared.ts` (add op D8), `pack-registry.ts` (`BROWSER_CORE_QUIET=1`→`BLEPSIS_QUIET=1` literal), `pack-registry.test.ts` (drop the two `cdp-core.mjs` source tests), `default-browser-policy.ts` (drop `.claude/browser-core/` allowlist prefix), `default-browser-policy.test.ts` + `scan-snapshot.json` (if snapshot shape changes), `validate-handoff-schema.ts` (`skill === 'blepsis'`) + its test, `validate-spec-path.test.ts` browser-core refs, `test-satellite-network-blueprint.ts` (fixture rename D14, expected-stub list). Proof: `bun test` on the four changed test files.

### Cross-wave

- **Checksums:** `.claude/hooks/checksums.json` regenerated once after wave 2 merges (`bun .claude/hooks/scripts/generate-checksums.ts`), before leaf verification; covers W2 hook edits and any `.claude/hooks/**` text edits from W1U3.
- No doc checklist beyond the files listed: connector doc, `browser-default.md`, `getting-started.md`, `invoke/browser-pack.md`, blueprint + skill md files — all owned by W1U3. No `.claude/agents/` or `.claude/docs/` file beyond those listed references browser-core (verified by grep).

## Verification (done-criteria → proof)

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `git grep -n 'browser-core\|browser_core\|BROWSER_CORE' -- . ':!issues' ':!learnings' ':!.claude/hooks/tests/fixtures/browser-policy/scanner-negative' ':!.claude/hooks/tests/fixtures/bypass-case.md' ':!.claude/hooks/checksums.json'` → only `browser-policy.ts` recognizer + classifier fixture JSONs; `test -d .claude/browser-core` fails | leftover routing/instruction | seconds | any file edit |
| 2 | `bun run hooks:selftest` | classifier regressions; fixture cases cover: allow `blepsis <op>` + `blepsis` skill; block `node`/`bun` + `browser-core.mjs`/`blepsis.mjs`/`browser-core/` paths; block `blepsis <op> && npx playwright …`; block message = D2 | minutes | policy/fixture edit |
| 3 | classifier fixtures + `browser-default.md` limit paragraph | `$B`-form misclassification; echo-text misclassification | seconds (in selftest) | policy edit |
| 4 | Live battery under D15: `blepsis launch`; `open_tab`/`navigate`/`eval`/`screenshot`/`press_key`/`emulate_media`/`set_script_enabled`/`reload`/`scroll`/`click`/`set_viewport`/`stop` via page-measure helpers against a 127.0.0.1 fixture site; `extract_text_style_evidence` via audit-core + one replay driver path; `render_pdf` via press-release-deliverables; `type` via draft-script-shared PATH-real run; teardown `liveVerify` on a real tab | renamed op, output-shape drift, engine switch | minutes | caller edit |
| 5 | `bun test .claude/hooks/tests/browser-default-chain.test.ts` — positive `blepsis` chain + negative browser-core-path chain | stale chain doc pins | seconds | connector/chain edit |
| 6 | `env PATH=<dir-without-blepsis> <converted caller>` (verify-script-execution and one more) → non-zero exit + D2 install message on stderr, no second engine | silent fallback, missing install message | seconds | spawn-site edit |
| 7 | `SATELLITE_REPLAY_EVIDENCE_DIR=$(mktemp -d) bun run test:e2e:satellite-live-replay` and `…-update-replay` | broken moved specs/imports | minutes | spec/script edit |
| 8 | After each criterion-4 live run: `pgrep -f 'user-data-dir=<scratch>'` empty and `test ! -e <runtime-dir>`; once for success path and once for induced-failure path | leaked Chrome/runtime | seconds | lifecycle edit |

Checks named by config: `bun run hooks:selftest` (criterion 2), `bun run hooks:parity && bun run contracts:verify` (`test`). No whole-suite requirement beyond these. Slow runs: criterion-4/7 live batteries — restart boundary is a single op/caller invocation; each run is idempotent (fresh mkdtemp runtime + fixture server), a killed run restarts from the failing caller; leaked state is detected by the criterion-8 absence checks and cleaned before retry.

## Open limitation

- `stop` with no target exits 1 (ENOENT) once no daemon is left — page-measure `closeBrowser` already tolerates via resolve-not-throw; keep that order.
- `set_user_agent`, `emulate_device`, `back` are proven-broken blepsis ops on Linux (proof record); framework callers do not spawn them — instruction-only.
- blepsis daemon socket names remain `browser-core-<id>.sock` — the 107-char path budget (route-fidelity) still applies.

## Implementation notes (2026-10-04)

- I1: Blueprint `skill:` values do not need to resolve in `skill-registry` (registry scans `.claude/skills/`; `browser-core` never resolved either). `skill: blepsis` is a name token only — validate-handoff-schema's phase assignment and pr-research-build check are the only validators that read it.
- I2: Moved e2e specs keep `../../../skills/_shared/libraries/static-http.mjs` unchanged (same `.claude/` depth after the move; verified with `path.relative`).
- I3: `test_changed` workers run is `bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=89714d0ae240fee67b54db5d9d0f5585e83a4a0a`. Unit-specific proofs are additional targeted commands recorded per brief.
- I4: `bun test` file filters need a `./` path prefix (`bun test ./.claude/hooks/tests/x.test.ts`); `bun run hooks:selftest` globs the folder itself.
- I5: Root `node_modules` must exist in each worker worktree: `bun install --frozen-lockfile` after `git worktree add`.
- I6: `pr-browser-core-recording` → `pr-blepsis-recording` rename (D11) must also update `journalist-pitch-deliverables.mjs:265` and blueprint Phase Contracts rows; `contracts:verify` parses that table.
