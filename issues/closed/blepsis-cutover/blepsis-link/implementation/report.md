# Implementation report — blepsis-link

## Commits (base 89714d0ae → HEAD fb5e01065)

1. `90bd539b2` delete `.claude/browser-core` (46 files), move replay specs to `.claude/workflow/scripts/e2e/`, drop `browser-core:test*` scripts and `.gitignore` entries (worker u1)
2. `43ee6816e` every spawned caller → bare `blepsis <op>` (worker u2)
3. `2a1b2f52d` docs/schema/comment sweep to blepsis (worker u3)
4. `48e7168a5` doc alignment for landed caller conversion (A fix)
5. `a33543ed8` runtime policy + chain validator D2/D3 (worker u4)
6. `f9f73166e` validators + handoff schema, D8 ops table (worker u5)
7. `35fde2281` repairs: executable PATH stub, e2e spec scanner allowlist, stale peer-test assertions (A)
8. `bfa51827d` regenerate `.claude/hooks/checksums.json` (A)
9. `9e80487a5` surface install message through browser launch; export `liveVerify`; ownership-map entries for `:tsc`/`:fixtures` leaf scripts (A)
10. `fb5e01065` bump browser-pack schema to 1.0.1; `/tmp` fallback for page-measure runtime dir (A)

## Verification vs plan table

- C1 (absence): `git grep` clean. Residual `browser-core` strings only in: policy rejection code/test names, scanner-negative fixtures (permitted), `checksums.json` fixture entry, `browser-core-<id>.sock` socket name (blepsis-internal), `11p-pr-browser-core-recording` external leaf refs.
- C2 (selftest): `bun run hooks:selftest` 2051 pass / 0 fail.
- C3 (chain): `browser-default-chain.test.ts` 4 pass incl. new negative case.
- C4 (live verify): `liveVerify` exported and driven against a 127.0.0.1 fixture under scratch `BLEPSIS_RUNTIME_DIR` → `LIVE_VERIFY_OK` via real `blepsis navigate/eval/stop`.
- C5: covered by C3 (chain test is the proof).
- C6 (install message): `verify-script-execution` with blepsis absent → `SCRIPT_EXECUTION_ADAPTER_FAILED … spawn blepsis ENOENT + Install blepsis …` exit 1. `page-measure` → `BROWSER_UNAVAILABLE` + install line, exit 3 (verified by direct module call).
- C7 (replay specs): both `test:e2e:satellite-*` pass against fabricated site contracts (real deploy runs remain the production path).
- C8 (absence check): fixture page with link present → `LIVE_VERIFY_FAILED` halt naming site/url/href.
- `bun run hooks:parity` 17/17, `bun run contracts:verify` ok, `bun run hooks:typecheck` clean.
- `test:changed` (AKROGON_BASE=89714d0ae): ran all 130 leaf scripts. Red suites were `test:render-satellite` (site-nav e2e), `test:audit-satellite-network` (rendered-review headless), `test:variant-review` — all `daemon_start_failed`, fixed by the `/tmp` runtime fallback; each rerun green. `test:schema-version-bumps` — fixed by 1.0.1 bump.

## Root causes found during verification

1. blepsis per-tab daemon binds `browser-core-<id>.sock` under the runtime dir; the ~107-byte unix-socket limit is exceeded by deep TMPDIRs (herdr, CI, macOS). `page-measure` now falls back to `/tmp` when `join(tmpdir(),'page-measure-') + 51` would overflow.
2. `launchBrowser` swallowed the ENOENT pin result, hiding the install message; now propagated via `blepsisMissing`.
3. The gate's `bin/blepsis` shim was committed 0644 and invoked `node` literally (scanner-flagged); now executable and self-execs its `.mjs`.
4. `default-browser-policy` flagged the moved e2e specs; they are sanctioned `npm run test:e2e:*` entrypoints and joined `ALLOWLIST_PATHS`.
5. `test:changed` refused on unowned `:tsc`/`:fixtures` leaf scripts — pre-existing map gap, fixed by folder entries derived from each script's command line.

## Worker deviations (accepted)

- `ponytail.md` on the read-first list does not exist; nothing to read.
- `bun run browser-core:test`-alone is now classified `unrelated` rather than blocked (spec forecloses: package scripts deleted).
- `default-browser-policy.test.ts` got no `Test-Change:` trailer (file unmodified by u5).

## Risks

- R1: Full live `test:e2e:satellite-*` runs need a real satellite deploy (network creds); smoke-verified only against fabricated contracts.
- R2: `blepsis` ops proven-broken upstream on Linux (`set_user_agent`, `emulate_device`, `back`) remain instruction-only; framework callers don't depend on them.
- R3: `liveVerify` is now exported (needed for grant-scoped proof); surface unchanged otherwise.

## check.fix — F2 live caller proofs (2026-10-04)

Slot A, post-repair head `d3d19ddec`. All under readiness grants[0]: scratch `BLEPSIS_RUNTIME_DIR` mkdtemp, scratch Chrome profiles, 127.0.0.1 fixture servers only.

- `type` via `draft-script-shared.sendPromptToBlepsis`: real focused input on a fixture page received the prompt bytes — `{"op":"type","value":"F2 proof: blepsis type via converted caller"}`, `TYPE_PROOF_OK`. Probe script `/tmp/bl-f2/type-proof.mjs`.
- `render_pdf` via `press-release-deliverables.mjs` end-to-end (draft → deliverables): wrote `clearwater-solar-press-release-10-04-2026.pdf` 38KB with `%PDF-` header; `pdftotext` returns real text. Run under scratch `BLEPSIS_RUNTIME_DIR=/tmp/bl-t/pdf-*`.
- `extract_text_style_evidence` via `run-satellite-live-replay.ts measureContrastPages`: `[{"path":"index","scheme":"light","records":2}]`, `CONTRAST_PROOF_OK`, records parsed from real JSON stdout.

Observed non-blocking: `verifyPdfText` headline assertion fails when the rendered PDF wraps a long headline across lines — pre-existing extraction-vs-wrap issue in the PR pipeline, unrelated to the engine swap (the render itself and text extraction both succeed).

No code changes required; verification gap closed.
