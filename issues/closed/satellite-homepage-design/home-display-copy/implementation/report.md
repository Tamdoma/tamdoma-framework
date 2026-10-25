# Implementation report: home-display-copy

## Base and head

- Base: `73976c0bc` (AKROGON_BASE, refreshed at implement start; rebased once onto `origin/main` before wave 1 — branch was already current at end-refresh)
- Committed head: `c32645c4d`
- No refreshes moved the branch during implement (fetch showed `origin/main` unchanged after the initial rebase).

## Changed files and reasons

Product (leaf branch `home-display-copy`):

- `.claude/skills/write-satellite-content/scripts/home-display.ts` (new, U1) — `HomeDisplay` type, `parseHomeDisplay` (schema-1 boundary parse, `HomeDisplayHalt`), `DISPLAY_COPY_RULE`, `loadDisplayCheckCtx` (site allowlist identical to `loadSite` + sitemap home-page entities), `homeDisplayFieldErrors`, `assertHomeDisplayField`. Plans D1/D2/D4/D9.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (U1) — D3 split: exported `assertFieldClaimCoverage` + `scanPageLinks`, private `assertPageLinks`, shared `assertNumberCoverage`/`dossierNumberSet`/`claimSentences`; `assertClaimBindings` signature, codes and order unchanged (contract+assemble suites green unchanged).
- `.claude/skills/write-satellite-content/scripts/check-home-display.ts` (new, U1) — `home-display-complete` gate script mirroring `check-chrome-set.ts` (D8).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (U2) — `checkHomeDisplay` + `displayBucket`, `ITEM_KIND` +2 display codes, `kind:'display'` force for display buckets, `repairBrief` display branch (D5, D6 emit half).
- `.claude/skills/_shared/scripts/gate-repairs.ts` (U2, moved from U3) — `ROUTE_KINDS['content-verify']` gains `'display'`; emit fails closed without it.
- `.claude/skills/write-satellite-content/SKILL.md` (U1 catalog rows + U3 route surface) — `mode` enum + `routes.display-copy`, Outputs + `04-content/home-display.json` (D7).
- `.claude/skills/write-satellite-content/verification-gates.json` (U3) — blocking `home-display-complete` gate, args `${network_config_path} ${network_root} ${site_id} ${providers_path}`.
- `.claude/skills/write-satellite-content/kit/quickref.md` (U3) — `display-copy` mode line.
- `.claude/skills/write-satellite-content/subroutines/targeted/display-copy.md`, `repair-display.md` (new, U1) — writer/repair instructions embedding `DISPLAY_COPY_RULE` verbatim (D9/D10).
- `.claude/skills/write-satellite-batch/SKILL.md` (U3) — `repairs.display: targeted/repair-display` + unit-handling line (D6 dispatch half).

Tests:

- `.claude/skills/write-satellite-content/test/home-display.test.ts` (new, committed red at `4ccc2d0f9`; fixture corrections at `8e5fd3d17`) — dossier normalized to post-D9 GBP shape via `withGbp` (fixture predates the key) and a schema-valid persona (real output: `PROVIDERS_GBP_INVALID`, persona schema fails).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (display block committed red at `4ccc2d0f9`; AC7.6 literal extended at `c32645c4d`) — the five-kind `ROUTE_KINDS` literal replaces the four-kind pin the design's emit contract contradicts.

## Commands run and proof results

Planned criterion proofs (all run on committed head `c32645c4d`):

- C1 sidecar contract + read-only checks: `akrogon run-check --name 'home-display-unit' -- bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts` → `check home-display-unit: 0 implementation/check-home-display-unit-1792752927302-3810222.log` (13 pass: parse accept/reject, all field-check codes, rule text, 4 gate cases incl. file-bytes/dir-listing unchanged).
- C2a noun reject / C2b missing+invalid binding / C2c sourced accept / C4 unchanged path: `akrogon run-check --name 'verify-display' -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'home-display'` → `check verify-display: 0 implementation/check-verify-display-1792752929189-3810348.log` (6 pass: noun finding names `headline` + `Acme Consolidated`, `claim_binding_missing` on `lines[0]`, `claim_binding_unknown_fact`, `home_display_invalid`, no-sidecar + unrelated-JSON guard, emit `kind:'display'` + repair brief).
- C2d dossier-numbers-only bound: same `home-display-unit` log (non-dossier number `12` passes with empty claims).
- C3 same-rule text: same `home-display-unit` log (`DISPLAY_COPY_RULE` present verbatim in both subroutine docs).
- Regression: `bun test .../content-weaver-contract.test.ts .../assemble-page.test.ts .../verify-network.test.ts` run at repo root — 187 pass, 0 fail (page path byte-identical after the split).
- `akrogon verify` → `verify cheap: 0 implementation/check-cheap-1792752960903-3810467.log`, `verify leaf c32645c4d...: green`.

Worker evidence: U1 commit `7fbaaade9` (picked `c37959c2e`), U2 `caf36d067` (picked `550a8b012`), U3 `3f2cce5d2` (picked `182db9072`); cited worker logs under `implementation/check-*` (u1: `check-contract-assemble-1792752408198`, `check-verify-display-1792752515209`; u2: `check-verify-network-1792752830618`; u3: `check-catalog-1792752769415`).

## Mismatches and A resolutions

- M1 (U1): dossier fixture predates `google_business_profile`; persona fixture invalid — corrected the test file myself (`8e5fd3d17`, `Test-Change` trailer).
- M2 (U1): scaffold-catalog test requires SKILL.md rows for new subroutines — A added the two rows (`69c9d4a44`); plan ownership note updated.
- U2 unverified-criterion return: AC7.6 source literal pinned 4 kinds — corrected expectation to 5 with `Test-Change` trailer citing plan D6 (`c32645c4d`).
- Plan ownership shifts recorded in `plan.md ## Implementation notes` (subroutine docs → U1; `gate-repairs.ts` → U2).

## Known limitations

- The real route write (a session composing `home-display.json`) is proven only by the S1 recording owned by `homepage-chain-recording` (standing design); this leaf proves the file contract, shared check, gate and emit path.
- `check-home-display.ts` loads check context (sitemap/persona) before the sidecar existence test, so a broken artifact reports the load error rather than file-missing; ordering only, no rule impact.
- No `merge_checks` run (plan names none; merge owns it).

## Unverified criteria

None outstanding — all four done-criteria have green proof on the committed head, plus `akrogon verify` green.

## check.fix recovery record (merge attempt `59def39d`)

A's check.fix pass ended at head `dc0390e26` on base `73976c0bc`; B's re-check asked for this recovery record because the original report still named `c32645c4d`.

### Rejected run

- Rejected verify run: `29db89eb` under merge attempt `59def39d`, on base `73976c0bc`, tested head `8d7cbf4c9`.
- Exact command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`
- Failing output: `implementation/check-verify-1792753626033-3839302.log` — `framework:verify` exit 1; failures: `chrome-gate.test.ts:227` (Expected 1 gate, Received 2), `validate-handoff-schema.test.ts:1948` (expected binding set missing the display-copy `network_root` entry), and `variant-parity-shared-browser.test.ts:59` `runParity` (subprocess status 11, empty stderr).

### Corrections

- F2 (`075f1d489`, `test/chrome-gate.test.ts`): stale whole-file gate count and index lookup; the gate file legitimately holds two gates since plan D7's `home-display-complete` entry. Corrected to select the chrome gate by `entry.script`, count expects 2; prep-route assertions retained. Proof `check fix-chrome-gate: 0 check-fix-chrome-gate-1792753900202-4078241.log` (7/7).
- F3 (`dc0390e26`, `hooks/tests/validate-handoff-schema.test.ts`): `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` extended with `'write-satellite-content/targeted/display-copy.inputs.required.network_root'`; source citation `subroutines/targeted/display-copy.md` frontmatter (`network_root`, `path_class: workspace-artifact-root`) required by plan D7. Proof `check fix-bindings: 0 check-fix-bindings-1792753903669-4078522.log` (289/289).
- B's check.review image finding (F1) was repaired by B in check.repair: `d4082684b` reproduction test (red before fix), `8d7cbf4c9` removes the image exclusion in `homeDisplayFieldErrors`.

### Rerun

- Command: `akrogon run-check --name 'merge-verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && sh -c "bun run framework:verify"'` — the same merge check body as the rejected run, relabeled so the receipt names this recovery pass. Equivalent under the proof-command rule: identical inner command, arguments, order.
- Tested base `73976c0bc`, head `dc0390e26`, worktree clean.
- Result: `check merge-verify: 0 implementation/check-merge-verify-1792754295970-4079537.log` — `framework:verify:core` exit 0 (343s), all stages green, `runParity` passed (7.2s): the status-11 failure was a browser-launch flake, consistent under unrelated-red retry; no expectation touched.
- Configured cheap check on the same head: `verify cheap: 0 check-cheap-1792754352177-114598.log` (`verify leaf dc0390e26...: green`).

## check.fix recovery record (merge attempt `94c4f0b1`)

A's second check.fix pass ended at head `dc0390e26` (unchanged; no code commits this pass) on base `73976c0bc`.

### Rejected run

- Rejected verify run: `111c3a39` under merge attempt `94c4f0b1`, on base `73976c0bc`, tested head `dc0390e26`.
- Exact command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`
- Run outcomes (all on the same base/head, all recorded in `review-B.md`):
  1. `check verify: 1 implementation/check-verify-1792754894594-129654.log` — EmDash fixture `routing and SEO head` (`e2e.spec.ts:260`) fails before its test body with `SyntaxError: Unexpected token 'N', "Not found:"...`.
  2. Retry `8de55f10`: `check verify: 1 implementation/check-verify-1792755301870-354422.log` — EmDash passes; `join prep reads the branch head as live commit when none is recorded` (`deploy-core.test.ts:8087`) fails on `waitForLoadState` `networkidle` timeout.
  3. Known-red `6b0ddfa8` exits 1: fresh base run `check verify: 1 implementation/check-verify-1792755712597-582585.log` fails `runParity` (`variant-parity-shared-browser.test.ts:59`, subprocess status 11) while passing both prior failures — head and base do not share a failing test, so known-red cannot authorize.

### Cause judgement

`git diff 73976c0bc...HEAD` touches none of `dev-build-astro/test/emdash-kit/`, `dev-cf-workers-deploy/`, or `test-audit-design-impeccable/` — no touched file or plausible causal path. Three different tests failed across three completed runs, each previously or subsequently green on this head: unrelated-red inconsistent behavior, not a leaf defect.

### Recovery (reproducing commands rerun on the rejected head)

Under the red-merge check.fix rule, the reproducing command is the narrowest recorded-runner command red on the rejected head. All three observed failures were rerun in the leaf worktree on committed head `dc0390e26`, base `73976c0bc`:

- `check fix-repro-emdash-e2e: 0 implementation/check-fix-repro-emdash-e2e-1792755910338-811512.log` — `bun run test:e2e:emdash-kit`, all 16 chromium tests pass including `routing and SEO head`.
- `check fix-repro-deploy-core3: 0 implementation/check-fix-repro-deploy-core3-1792756003436-822786.log` — `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, 410/410 pass including `join prep reads the branch head as live commit when none is recorded`.
- `check fix-repro-parity: 0 implementation/check-fix-repro-parity-1792756013364-831150.log` — `bun test ./.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts`, `runParity` passes (4.7s).

Two earlier invocations of the deploy-core reproducer errored before tests ran (wrong working directory → fixture `scandir` ENOENT, `check fix-repro-deploy-core: 1 ...-822280.log`; missing `./` path prefix → bun filter note, `check fix-repro-deploy-core2: 1 ...-822605.log`). Neither is a test failure; the corrected invocation is the receipt cited above.

Every recorded failing test is green on the rejected head through the same runners. No repair commits were needed; the green leaf verify receipt `verify leaf dc0390e26...: green` (`check-cheap-1792754352177-114598.log`) stands unchanged. The observed flakiness (JSON `Not found:` SyntaxError, `networkidle` timeout, browser status 11) is inconsistent across runs and heads and remains unproven at mechanism level; it is not caused by this leaf and no expectation was changed.

## check.fix recovery record (F5: whole-command rerun under the pinned runtime)

B's F5: the prior pass's targeted runs used a different Bun build (`c6da4a4d3` vs the configured pinned `620b50f6a`) and were never red, so they could not clear the rejected configured command. Required recovery: the whole recorded command under the recorded runner.

### Reruns (rejected head `dc0390e26`, base `73976c0bc`, unchanged)

Recorded command verbatim: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && sh -c "bun run framework:verify"`.

- `check fix-verify-full: 1 implementation/check-fix-verify-full-1792756537611-839964.log` — first rerun exits 1 on a fourth distinct unrelated failure: `distinct-ga4 project › french generated pages render localized copy through StatusPanel` (`e2e/distinct-ga4.spec.ts:5`) dies on `browserType.launch: Target page, context or browser has been closed` / `GPU process launch failed: error_code=1002`. No touched file or plausible cause in the leaf diff; unrelated red.
- `check fix-verify-full2: 0 implementation/check-fix-verify-full2-1792756937950-1105139.log` — the permitted single retry of the same command exits 0, `framework:verify:core` wall_time=346.6s, all stages green. `distinct-ga4` and all previously failing tests pass; marked `inconsistent` per the retry rule with both logs kept.

The configured merge command is now green on the rejected head under the same pinned runtime, install lock and module guard — recovery established. Across this leaf's merge attempts the red runs have each named a different browser/environment failure (emdash JSON SyntaxError, deploy networkidle timeout, parity status 11, ga4 GPU launch), all passing on at least one completed run on identical base/head. No expectation, runner, product file or commit changed in this pass. The receipt label `fix-verify-full2` renames the run-check label only; the recorded command body, runtime and scope are verbatim.
