# implementation/report — site-design-contract

## check.fix pass (merge red handoff)

Prior reviewed base/head: `8d9d17959` / `cbf1ed039be67de8f43393e4fd24be164876566c`.
Handed-off base/head (applied rebase): `142f61e9e` / `d6b8b7d4f17474f81ead9c42d02b5d20f789e0a3`.
Current head after this pass: `8590f120b8352175b3a4e831f011c4e7c7e6803e`.

### Handed items repaired

- **M1** `chain-negative.ts` reached the review leg with no rendered dists (`SITEMAP_PAGE_MISSING`, `run b…f3e50c2` merge verify). Fix `8590f120b`: the phase now skips when `07-build/dist` is absent for the chain sites, same contract as its recordings skip and `execChainVarietyReview`'s own build-record skip. Rendering returns with `renderer-package-cutover`.
  - Rejected-head repro log: `check-merge-chain-negative-red-1793035678261-4026239.log` (B).
  - Post-fix: `check merge-chain-negative-fix: 0 implementation/check-merge-chain-negative-fix-1793036120605-4082150.log` (`CHAIN_NEGATIVE skipped: no rendered dists …`).
- **M2** `site-dist-frontmatter.test.ts` frozen 1.11.1 bundle exited 1 `PERSONA_SCHEMA_DRIFT` on the stub persona (`persona_id 'fm-body-111-persona'` fails `^[a-f0-9]{16}$`, schema fields absent). Root cause: the frozen bundle's own `generateSatelliteTokens` always emits light+dark; the live one now emits the derived set (`p…-persona` derives `dark`), so the frozen pipeline rewrote `tokens.yaml`, `bootstrapStamp` mismatched, and `runBootstrap` → `loadModel` validated the stub persona. Same test green at merge-base `142f61e9e` (verified in a detached worktree: 1 pass). Fix `8590f120b`: fixture `persona_id` → `'0123456789abcdef'` (hex16, derives `both`), so source and frozen pipelines emit identical tokens and the stamp holds; no expectation changed.
  - Rejected-head repro log: `check-merge-frontmatter-red-1793035678792-4026447.log` (B).
  - Post-fix: `check merge-frontmatter-fix: 0 implementation/check-merge-frontmatter-fix-1793036123916-4082479.log` (15 pass).

### Proof reruns on `8590f120b`

- `check site-design: 0` `implementation/check-site-design-1793036144673-4084511.log` (17 pass)
- `check token-modes: 0` `implementation/check-token-modes-1793036144981-4084667.log` (4 pass)
- `check outcomes-declared: 0` `implementation/check-outcomes-declared-1793036145201-4084745.log` (3 pass)
- `check spine: 0` `implementation/check-spine-1793036145527-4084818.log` (7 pass)
- `check site-design-chain: 0` `implementation/check-site-design-chain-1793036146079-4084898.log` (3 pass)
- `check v2-close-order: 0` `implementation/check-v2-close-order-1793036147665-4085043.log` (2 pass)
- `akrogon verify` → `verify leaf 8590f120b…: green` (`implementation/check-cheap-1793036172345-4086158.log`)

### Known limitations

- `chain-network-variety-review` and `chain-negative.ts` self-skip until `renderer-package-cutover` restores rendering (plan D16; documented).
- `sitePackageToTokensYaml` throws the first palette violation rather than collecting all.
- Frozen renderers predate the scheme-selection change: a non-`both` persona without a design package would diverge on token emission. Production sites carry design packages (palette path), so only the fixture stub needed the `both` id.

### Unverified criteria

None. All six plan commands and the configured cheap verify are green on the committed head.

## check.fix pass 2 (second merge red handoff)

Head after this pass: `9a1a71726e53a89bb27b356143702338fcde0011`.

- **M5** version assertions pinned to 1.11.2 after B froze 1.11.3. Fix `9a1a71726`: `NEW_VERSION`/`PREVIOUS_VERSION` rebound (1.11.3 over 1.11.2, which exists at the merge base so the immutability guard still covers it), `design-render.test.ts` and `phone-chrome.test.ts` assertions updated, `runtimes.json` for 1.11.3 gains bun `1.4.4` per record-expectations' verified-runtime append rule (1.4.4 proved against frozen 1.11.3 in the rejected merge run: `current source reproduces frozen 1.11.3 [PASS]`).
  - Post-fix: `check merge2-release-assertion-fix2: 0 implementation/check-merge2-release-assertion-fix2-1793037860826-498907.log` (14 pass); `check phone-chrome-version: 0 implementation/check-phone-chrome-version-1793037862110-499034.log`.
- **M6** timeouts — `inconsistent` on retry. `freeze-renderer.test.ts` passed alone in 8.6s (`check-freeze-renderer-retry-1793037953762-509519.log`); `hook-state.test.ts` (34 pass, `check-hook-state-solo-1793037978085-513045.log`) and `validate-handoff-schema.test.ts` (289 pass, `check-handoff-schema-solo-1793037985250-515038.log`) each pass solo; `satellite-live-replay-cases.test.ts` green after the M5 commit it required (8 pass, `check-live-replay-cases-retry2-1793038019805-521596.log`; earlier attempt refused on dirty worktree, not a product fault). All merge-run reds were load-induced.
- **M7** hero-first-paint gate — `inconsistent` on retry: all cases pass standalone including `hidden-scroll-io` (`check-hero-first-paint-1793037934609-499706.log`). Parallel-suite flake, no leaf cause.

Proof reruns on `9a1a71726`: all six plan commands 0 (logs `check-site-design-…335334`, `check-token-modes-…355532`, `check-outcomes-declared-…355682`, `check-spine-…355900`, `check-site-design-chain-…356315`, `check-v2-close-order-…357425`); `merge-chain-negative-fix2` exits 0 skipping; `akrogon verify` green (`check-cheap-1793038057312-525390.log`).

## check.fix pass 3 (third merge red handoff)

Head: `9a1a71726e53a89bb27b356143702338fcde0011` (unchanged; no product or test change needed).

- **M8** passed on B's unchanged-head full retry — not a finding.
- **M9** `deploy-core.test.ts` join-prep failures — `inconsistent` on the required narrow retry: `check m9-deploy-core: 0 implementation/check-m9-deploy-core-1793039403431-1086235.log` shows `join prep reads the branch head as live commit when none is recorded` (5.8s) and `join prep records an unbuilt liveness route as notBuilt` (6.4s) both pass. The merge-run `waitForLoadState` 30s timeout and its cascading `UNCHANGED_OUTPUT_FAILED` are load effects; `dev-cf-workers-deploy` has no leaf diff and the identical suite is green on merge-base `142f61e9e` (base run `39866f09`, 567 pass / 0 fail, both tests included). No known-red claim needed: retry is green, not base-red.

Nothing to commit; `akrogon verify` on `9a1a71726` remains the current green receipt.
