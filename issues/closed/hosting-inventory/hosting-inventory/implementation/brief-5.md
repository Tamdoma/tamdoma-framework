# Worker brief — hosting-inventory callsite repair (existing tests must inject the ledger)

## Task
`runInit` in `.claude/skills/arch-plan-satellite-network/scripts/init.ts` now takes a second optional argument `deps?: { hosting?: HostingLedger; networkKey?: string }`. Without `deps` it calls `createHostingLedger()`, which halts `INIT_HOSTING_LEDGER_ENV` when `TAMDOMA_LEDGER_CF_ACCOUNT_ID`/`TAMDOMA_LEDGER_D1_TOKEN` are unset. Many existing test files call `runInit` with no deps on the fresh path and now fail. Pass each a `memoryHostingLedger` seeded with enough enabled accounts and a stable `networkKey`.

`memoryHostingLedger` now accepts an optional seed: `memoryHostingLedger([{ account_id, label?, enabled?, other_sites? }, ...])` returns a `HostingLedger` whose `accounts` table is pre-seeded on first use. Import it from `.claude/skills/_shared/libraries/hosting-ledger/index.ts` (adjust relative path per file).

## Owned files
- `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts`
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts`
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts`
- `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`
- `.claude/skills/arch-discover-providers/test/pool-parity.test.ts`
- any other `*.test.ts` under `.claude/` or `.claude/workspaces/` that calls `runInit` without deps (find them: `grep -rln "runInit(" .claude --include="*.ts" | grep -v node_modules`)

You may NOT edit: `init.ts`, `hosting-ledger/index.ts`, `init.test.ts`, `delete-worker-*`, `run-fixture-network.ts` (already done), production code.

## Read first
- `.claude/skills/arch-plan-satellite-network/test/init.test.ts` — the `freshDeps`/`seededLedger` pattern (lines ~620-665) and how deps are passed (line 175).
- `.claude/skills/_shared/libraries/hosting-ledger/index.ts` — `memoryHostingLedger` signature and `MemorySeed`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` `execNetworkInit` — the established pattern: seed accounts from the config's `cf_hosting_pool` labels, pass `{ hosting, networkKey: 'fixture/repo/<networkId>' }`.

## Requirements
1. Each fresh-path `runInit` call gets `{ hosting: <seeded memory ledger>, networkKey: <any stable string like 'test/repo/<networkId>'> }`.
2. Seed enough enabled accounts to cover the site's site count. Easiest correct approach (copy run-fixture-network.ts): read the config's `infrastructure.cf_hosting_pool` entries and seed one account per entry with `account_id`/`label` from the entry — this also makes per-site `cf_hosting_label` pins resolve. If the test config has no pool, seed `max(sites)+2` accounts with ids like `'00000000000000000000000000000' + (i+1).toString().padStart(2,'0')` and labels `acct-a`.. .
3. Prefer a small local helper per file (e.g. `const hostingDeps = async (labels?) => {...}`) rather than duplicating seeding at every call.
4. If a test re-runs `runInit` against an existing ledger (same config bytes), the same deps still work: the existing-ledger path never touches the ledger. Do not special-case it.
5. `one-client-link-e2e-runner.ts` is a spawned runner: import `memoryHostingLedger` via the same `join(WORKTREE, ...)` dynamic-import pattern it already uses, seed from the config's `cf_hosting_pool`, pass a stable `networkKey`.
6. TypeScript strict: type the seeded accounts `as const` or `MemorySeed[]` where needed.
7. Do NOT change expectations, config fixtures, or production behavior. These are mechanical call-site additions only.

## Verify
- `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` — all pass.
- `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` — pass (or fails only on reasons unrelated to `INIT_HOSTING_LEDGER_ENV`; report if other failures appear, e.g. chromium).
- `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` — pass or report unrelated failure.
- `bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts ./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — pass or report unrelated failure.
- `bun run hooks:typecheck` — clean.
- `grep -rn "INIT_HOSTING_LEDGER_ENV" <run output>` must be absent from failures.
- Commit: `test(network): seed the hosting ledger for runInit call sites` with `Test-Change:` trailer listing every edited file and that each only adds the injected ledger dep; no expectation changed.
- Return four lines: commit hash | pass/fail counts per suite | halts reached | files changed.
