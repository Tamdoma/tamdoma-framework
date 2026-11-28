# Implementation report: renewal-at-approval

## Commits (leaf branch, oldest first)

- `da4c9b60e0` — criterion tests committed red-first (planning pass; replayed onto the rebased base).
- `b3b77b95c2` — test correction: `registration.total_cost` expectation 40.6 → 30.6 (10.10+10.20+10.30); two `(thrown as Error)` casts re-shaped after TS2352. `Test-Change:` trailers.
- `3faafdbbae` — U-LIB: `domain-purchase-core.ts`, `early-check.ts`, `check-domains.ts`, `purchase-domains.ts`, `purchase-log.schema.json`.
- `5f21f401d9` — 5th pending-new call site gains the `earlyCheck` seam stub (D13). `Test-Change:` trailer.
- `206c3876a2` — U-GATE: `resolve-gate.ts` (deps seam, quote print, totals enforcement, intent halt), `SKILL.md`, `runbook.md`.

## Branch refresh

- Fetched `origin`; rebased `renewal-at-approval` onto `origin/main` before the first unit. Prior base `a46284de06a5fe6a292c4d45e79edcc26396746e`, new base `19961bcb83732e78d46cda2a2cb77357af6db288`; prior head `f39db8c4229098f5ed3480153fc689e02bae0018`, replayed test commit `da4c9b60e0`. Clean rebase, no conflicts. A second fetch after the last commit showed no movement; `AKROGON_BASE` = `19961bcb83`.

## Changed files and reasons

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `RegistrableQuote` gains `renewal_cost`/`renewal_cost_cents`; `assertPlannedDomainRegistrable` rejects `renewal_unpriced` before the currency check; new `PurchaseTotalSelection`, `purchaseTotalMatrices`, `assertPurchaseTotalsWithinCaps` beside `enforceSpendCaps` (integer cents, single /100; renewal halts rebuilt to name "yearly renewal"); `approval.renewal_cost?` on `LivePurchaseLog` and `TerminalPurchaseLog` (D6, D7, D10).
- `.claude/skills/dev-cf-domain-purchase/libraries/early-check.ts` — `VerifiedName` numeric pair replaces `price`; `checkEarlyDomains` pushes the registrable value; exported `liveLogSiteIds(networkRoot, ledger, config)` (D8, D9).
- `.claude/skills/dev-cf-domain-purchase/scripts/check-domains.ts` — uses `liveLogSiteIds`; prints `registration`/`renewal` numbers (D8, D9).
- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` — `REGISTRATION_AUTO_RENEW` + `registrationResponse()` builder over all four `registration_response` literals; POST body sends the constant; approval block writes `renewal_cost` (D10).
- `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json` — `approval.renewal_cost` optional (D10).
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `ApproveGateDeps`, `pendingNewSiteIds`, gate order (invalid caps → quote read/print → missing-caps halt → totals refusal → approval → resolve), intent deps + `PURCHASE_CAPS_MISSING` naming the normal run (D1–D5, D11).
- `.claude/skills/admin-satellite-approve/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md` — env-file launch line, run-without-caps loop, intent-path line (D12).
- `.claude/hooks/tests/resolve-gate.test.ts`, `manual-gate-entry.test.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts`, and the three dev-cf-domain-purchase test files — criterion tests + seam stubs, all committed under `Test-Change:` trailers.

## Proof results (command → commit → result)

All commands ran via `akrogon run-check`; logs under `implementation/check-*.log`.

- `akrogon run-check --name c1-gate-quotes -- bun test ./.claude/hooks/tests/resolve-gate.test.ts` → `206c3876a` → exit 0, 36 pass (check-c1-gate-quotes-1795508767343-2337837.log). Covers criterion 1: quote lines, prior spend, totals, auto-renew/registry-quote lines precede `PURCHASE_CAPS_MISSING`; live-logged site excluded; `EARLY_CHECK_FAILED` without totals; invalid caps before the read.
- `akrogon run-check --name c2-total-caps -- bun test ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts` → `206c3876a` → exit 0, 46 pass (check-c2-total-caps-1795508771394-2338797.log). Covers criterion 2: renewal breach names "yearly renewal" with `context.total_cost`; registration breach names 67.34 (45 prior + 22.34); equal caps approve; cents-exact matrices.
- `akrogon run-check --name c3-intent-halt -- bun test ./.claude/hooks/tests/resolve-gate.test.ts` → `206c3876a` → exit 0, 36 pass (check-c3-intent-halt-1795508773918-2339547.log). Covers criterion 3: `PURCHASE_CAPS_MISSING` naming the normal run; `earlyCheck` spy never called; gate stays armed.
- `akrogon run-check --name c4-renewal-unpriced -- bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-approval.test.ts ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` → `206c3876a` → exit 0, 57 pass (check-c4-renewal-unpriced-1795508776843-2340479.log). Covers criterion 4: missing/0/-/'not-a-price' renewals reject `PLANNED_DOMAIN_UNAVAILABLE` + `reason: renewal_unpriced`; positive returns `renewal_cost`.
- `akrogon run-check --name c5-log-fields -- bun test ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts` → `206c3876a` → exit 0, 47 pass (check-c5-log-fields-1795508777768-2340734.log). Covers criterion 5: `auto_renew_requested` equals the sent body across succeeded/failed/action_required/timeout and the reconciled log; `approval.renewal_cost` rides the quote; `auto_renew_returned`/`expires_at` never written.
- `akrogon run-check --name c6-launch-line -- bun test ./.claude/skills/dev-cf-domain-purchase/test/check-domains.test.ts` → `206c3876a` → exit 0, 13 pass (check-c6-launch-line-1795508778809-2341049.log). Covers criterion 6: `admin-satellite-approve/scripts/resolve-gate.ts` covered; no offender lines.
- Criterion 7 (one `liveLogSiteIds` definition): the diff — `liveLogSiteIds` exported from `libraries/early-check.ts`; `check-domains.ts` and `resolve-gate.ts` are its only callers; init keeps its empty set. Verified by C1's live-logged-site test reading `input.liveLogSiteIds`.

## Commands run, wall times

- `bun test` lanes above: each < 3 s.
- `bun run test:cf-domain-purchase`: ~2.2 s, 82 pass (includes fixtures lane).
- `bun run test:satellite-network`: ~286 s, 210 pass / 1 skip (pre-existing skip, unchanged).
- `timeout 90s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: ~20 s, all fixture-network suites PASS (seam stub exercised).
- `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`: ~10 s, all PASS.
- `bun run hooks:typecheck`: ~10 s, clean.
- `akrogon verify` on `206c3876a` → "verify leaf 206c3876a23de10acdcc922f4bb7ea31fdad658c: green" (receipt: verify pass logged by the command).

## Budgets

No paid launches, no Cloudflare calls, no `.env` reads; `AKROGON_SESSIONS`/`AKROGON_SESSION_MINUTES` unset. All proofs use injected seams and recorded fixtures.

## Known limitations / unverified criteria

- The gate's totals bind only pending `new` names it re-quotes; a `new` site with a live purchase log contributes to prior spend but not the renewal matrix (its renewal is already in its log's `approval.renewal_cost`). Stated as the leaf's open limitation in plan.md.
- `auto_renew_returned`, `expires_at`, the registration GET and the decommission warning stay Off route; #852 stays open.
- No unverified done-criteria.

## Test exceptions exercised

- One wrong-expectation correction in a planned test: `purchase-approval.test.ts` `registration.total_cost` 40.6 → 30.6 (the literal arithmetic; the same test's own per-account sums equal 30.6). Committed `b3b77b95c2` with `Test-Change:` trailer.
- Two TS2352 cast fixes in `resolve-gate.test.ts` (narrowed `null` → sibling-style `halt` cast). Same commit, trailer notes no expectation changed.
- One missed D13 call site (`resolve-gate.test.ts` no-caps renderer test) given `alwaysOkEarlyCheck`. Committed `5f21f401d9` with `Test-Change:` trailer.

No reproduction tests, no removed checks, no known-red entries.

## check.fix repair (review-B.md verdict fix, fixes F1–F3 handed to A; F4–F5 repaired by B)

Base `19961bcb83` unchanged (0 behind after refresh fetch). Prior reviewed head `206c3876a2`; repair head `4e4a549f30`.

### Reproduction commit

- `e1a1b33990` test: reproduction cases (mixed-network real-reader test, two lone trailing-flag CLI cases, runnable-command assertions), `Test-Change:` trailer. Shown red on `2e6726f8a8` + uncommitted-old code: the mixed test fails pre-F1 on `EARLY_CHECK_FAILED ... CF_PAGES_B_API_TOKEN` (stash run: 1 fail); the lone-flag cases exit non-zero without `PURCHASE_CAPS_MISSING` pre-F2 (stash run: 2 fail); the runnable-command test fails pre-F3 on the `--env-file` assertions (stash run: 1 fail; the printed command carried none). A mid-flight literal `<framework>` variant also proved the placeholder cannot run in a shell (`No such file or directory`), which is why the formatter resolves the real framework root instead.

### Fix commits

- `09df000ed0` fix F1: `early-check.ts` byAccount pass skips `mode !== 'new'`; accounts serving only existing-mode sites never read a token.
- `90ef2bb392` fix F2: `resolve-gate.ts` caps presence via `args.includes` on both the normal parse and the intent `FROM_RECORDED_INTENT_TAKES_NO_CAPS` check; `flagValue` read inside the parse branch only.
- `4e4a549f30` fix F3: `hook-state-checkpoint.ts` `formatCheckpointApprovalCommand` prints `bun --env-file=<resolved framework root>/.env --env-file=.env --env-file=.env.local .claude/skills/<approval_skill>/scripts/resolve-gate.ts <args>` and prose ordering the no-caps quote read before the caps flags.

### Proof reruns on repair head `4e4a549f30`

- `c1-gate-quotes` → exit 0, 39 pass (check-c1-gate-quotes-1795510629264-2958524.log). Includes the new mixed-network test (real `checkEarlyDomains` through the gate: only `CF_PAGES_A_API_TOKEN` read, only `site-1.renderer.example` posted).
- `c2-total-caps` → exit 0, 49 pass (check-c2-total-caps-1795510633961-2959885.log).
- `c3-intent-halt` → exit 0, 39 pass (check-c3-intent-halt-1795510639463-2961473.log).
- `c4-renewal-unpriced` → exit 0, 57 pass (check-c4-renewal-unpriced-1795510640589-2962435.log).
- `c5-log-fields` and `c6-launch-line` unchanged inputs — earlier green on `206c3876a` stands; writer/schema/SKILL launch-line untouched by the repair.
- Surrounding lanes: `checkpoint-approval-*.test.ts` + `manual-gate-entry.test.ts` 31 pass (check-c-checkfix-hook-tests-1795509837591-2837003.log); `test:cf-domain-purchase` 82 pass (check-c-checkfix-cf-domain-1795509852300-2837986.log); `test:satellite-network` 210 pass / 1 pre-existing skip (check-c-checkfix-satellite-1795510249143-2860828.log); `bun run hooks:typecheck` clean.
- `akrogon verify` on `4e4a549f30` → "verify leaf 4e4a549f306827deff7ccd389b56b14b75660dca: green".

### Test exceptions exercised

- One reproduction test for F1's proven bug (`a mixed network reads only the pending-new account token; a pending adoption costs no token`) plus the F2/F3 case extensions on the runner and helpers the review named (`resolve-gate.test.ts`), all committed in `e1a1b33990` before the fix commits under the `Test-Change:` trailer rule.

## check.fix round 2 (re-check after B's round-1 re-review; F2 handed to A closed by B's own `1eaacbdb7b` intent-CLI cases — F6 handed to A)

Refresh: prior base `19961bcb83` → new base `f92ad6b21e` (14 commits behind, clean rebase, no conflicts). Prior reviewed head `4e4a549f30`; repair head `915c373d08`.

### Reproduction commit

- `6ce42e0ac1` test: the printed approve command survives a spaced framework path, `Test-Change:` trailer. Shown red on `25bf8f33ce` + uncommitted-old formatter: the new case loads the real `formatCheckpointApprovalCommand` through a symlinked root containing a space under `--preserve-symlinks`, fails on the unquoted `--env-file` assertion, and the emitted line fails in the shell (`Script not found "Project/.env"`-class split); the existing runnable-command test's flag assertion now expects the quoted form and fails identically.

### Fix commits

- `915c373d08` fix F6: `hook-state-checkpoint.ts` emits `--env-file="<resolved framework root>/.env"` as one quoted shell argument.

### Proof reruns on repair head `915c373d08`

- `c1-gate-quotes` → exit 0, 40 pass (check-c1-gate-quotes-1795511403622-3398598.log, pre-rebase tree identical post-rebase).
- `c2-total-caps` → exit 0, 50 pass (check-c2-total-caps-1795511420256-3400427.log).
- `c3-intent-halt` → exit 0, 40 pass (check-c3-intent-halt-1795511423263-3401230.log).
- `c4-renewal-unpriced` → exit 0, 57 pass (check-c4-renewal-unpriced-1795511427165-3403201.log).
- `c5-log-fields` → exit 0, 47 pass (check-c5-log-fields-1795511428071-3403602.log).
- `c6-launch-line` → exit 0, 13 pass (check-c6-launch-line-1795511429475-3403920.log).
- Surrounding lanes: `checkpoint-approval-*.test.ts` + `manual-gate-entry.test.ts` 31 pass (check-c-checkfix-hook-tests-1795511445119-3409110.log); `bun run hooks:typecheck` clean.
- `akrogon verify` on `915c373d08` → "verify leaf 915c373d08a9b8490d25e9915a10d6540741c0bb: green".

### Test exceptions exercised

- One reproduction for F6 (`the printed approve command runs when the framework checkout path contains a space`) plus the tightened flag assertion on the existing runnable-command case, committed in `6ce42e0ac1` before the fix under the `Test-Change:` trailer rule.
