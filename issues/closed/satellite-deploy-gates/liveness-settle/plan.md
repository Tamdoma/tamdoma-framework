# Plan: liveness-settle

Debate off (`debate: "no"`); synthesized directly from brief + locked design (M4, flag 3a). No brief/design conflict found.

## Decisions

- **D1 — Settle lives inside `checkLiveness`.** Order: `skipLiveness` short-circuit → `dryRun` short-circuit → DNS settle → HTTP probe loop. Both lanes call `checkLiveness` right after `deployWorker` (the custom-domain binding via `customDomains: [run.domain]`), so "settle after binding, probe after settle" holds with zero new call sites. Skip and dry-run never wait on DNS. Note for review: leaf architecture lists "deploy-core settle call" as owned surface; this implements it as the settle phase inside the shared `checkLiveness` that deploy-core invokes, not a separate exported step — same ordering guarantee, one fewer flag-guarded call to wire per lane.
- **D2 — `checkLiveness(input, deps?)` takes a narrow input, not the run union.** `LivenessInput = { domain: string; url: string; config: NetworkConfig; skipLiveness?: boolean; dryRun?: boolean }`. Satellite call site passes `url: https://${run.domain}/` plus `run.skipLiveness`/`run.dryRun`; pitch passes `url: pitchLiveUrl(run.domain, run.targetPath)` and no flags. `checkPitchLiveness` and the duplicate `titleFromHtml` in deploy-core.ts are deleted.
- **D3 — Settle uses `lookup(host, { all: true })` from `node:dns/promises`.** Same system resolver `fetch` uses, so a resolved lookup means the probe can connect. Poll every `SETTLE_POLL_SECONDS = 5` (module const, not a config key), deadline `config.infrastructure.liveness_settle_timeout_sec ?? 1800`. Any lookup error or empty result keeps waiting; sleep is capped at remaining deadline; on expiry `halt("LIVENESS_SETTLE_TIMEOUT", msg, "validation/liveness", { domain, timeout_seconds })`.
- **D4 — Injectable deps, module mock for e2e.** `LivenessDeps = { lookup?: (hostname: string) => Promise<unknown[]>; sleep?: (ms: number) => Promise<void> }`, defaulting to `node:dns/promises` `lookup` + `Bun.sleep`. Unit tests inject fakes. `deploy-core.test.ts` adds a hoisted `mock.module("node:dns/promises")` whose `lookup` delegates to a mutable `lookupImpl` (default: resolves one address) so one test can force failure. `runPerSiteDeploy`/`runPerPitchDeploy` signatures unchanged.
- **D5 — Config keys.** Add `liveness_check_attempts` (integer, minimum 1, default 60) and `liveness_settle_timeout_sec` (integer, minimum 0, default 1800) to `NetworkConfig.infrastructure` and the JSON schema. Remove `liveness_check_required` from contracts.ts, schema, both example JSONs, and site-fixture.ts. Default probe window: 60 attempts × (30s timeout + 30s backoff) − 30s trailing = 3570s ≥ 1800s; even the thinnest reading (attempts × timeout) gives exactly 1800s.
- **D6 — New halt code `LIVENESS_SETTLE_TIMEOUT`.** Appended to `HALT_CODES` beside the other liveness codes, then `bun run skills:generate-schemas` regenerates `data/deploy-error.schema.json` (enum is generated from `HALT_CODES`). Added to the `kit/quickref.md` code list. Phase-log distinction (criterion 5) falls out of `recordDeployFailure` writing `error.code`: `WRANGLER_DEPLOY_FAILED` = publish, `LIVENESS_SETTLE_TIMEOUT` = settle, `LIVENESS_HTTP_ERROR`/`LIVENESS_CHECK_FAILED` = probe.
- **D7 — Doc touch-ups, minimal.** `subroutines/validation/liveness.md` describes settle-then-probe and the new code; `kit/quickref.md` config line names the two new keys; SKILL.md subroutine table row updated to mention DNS settle. Examples only lose `liveness_check_required` (no new keys added — defaults carry).
- **D8 — Fixture.** Remove `liveness_check_required: true`; add `liveness_check_attempts: 2` and `liveness_settle_timeout_sec: 5` so failure-path e2e tests stay fast and a broken DNS mock fails in seconds, not 1800.

## Read-first

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — the shared loop being rewritten.
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — call sites :341, :376, :410; `checkPitchLiveness` :247-268; `pitchLiveUrl` :66.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts` — `NetworkConfig.infrastructure` :20-22, `LivenessCheck`, run types.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — `HALT_CODES` list.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — infrastructure block :571-585.
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json` :120-122 and `satellite-network-config.local-qa.example.json` :123-125.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` :73-75.
- `.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts` and `test/deploy-core.test.ts` (fetch-stub pattern :37-50).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — precedent for `node:dns/promises` use and injected collectors.
- `package.json` — `skills:generate-schemas` :17, `test:migrate-deploy-workers:typecheck` :100.

## Interfaces

```ts
// liveness/index.ts
export type LivenessInput = {
  domain: string;
  url: string;
  config: NetworkConfig;
  skipLiveness?: boolean;
  dryRun?: boolean;
};
export type LivenessDeps = {
  lookup?: (hostname: string) => Promise<unknown[]>;
  sleep?: (ms: number) => Promise<void>;
};
export const checkLiveness = (input: LivenessInput, deps?: LivenessDeps): Promise<DeployLog["liveness_check"]>
```

`NetworkConfig.infrastructure` gains `liveness_check_attempts?: number; liveness_settle_timeout_sec?: number;` and loses `liveness_check_required?: boolean`. `HaltCode` gains `"LIVENESS_SETTLE_TIMEOUT"`.

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `scripts/libraries/halt-codes.ts` | Add `LIVENESS_SETTLE_TIMEOUT` | 5 |
| 2 | `scripts/libraries/contracts.ts` | +2 keys, −`liveness_check_required` | 2, 3 |
| 3 | `schemas/satellite-network-config.schema.json` | +2 keys w/ defaults, −required flag | 2, 3 |
| 4 | both `examples/*.example.json` | Remove `liveness_check_required` | 3 |
| 5 | `test/_helpers/site-fixture.ts` | Remove flag; add attempts 2, settle 5 | 3, 6 |
| 6 | `subroutines/validation/liveness/index.ts` | New input/deps signature, settle phase, `attempts` from config | 1, 2, 4 |
| 7 | `scripts/deploy-core.ts` | Update satellite call, replace pitch call, delete `checkPitchLiveness` + dup `titleFromHtml` | 1, 4 |
| 8 | `test/subroutines/validation/liveness.test.ts` | Settle success, settle timeout (fetch never called), configured attempts; port existing 2 tests | 6 |
| 9 | `test/deploy-core.test.ts` | `mock.module("node:dns/promises")` w/ mutable impl; settle-timeout e2e asserting `deploy-error.json` `error_code` + phase log; pitch-lane shared-loop assertion | 5, 6 |
| 10 | `data/deploy-error.schema.json` | Regenerate via `bun run skills:generate-schemas` | 5 |
| 11 | `subroutines/validation/liveness.md`, `kit/quickref.md`, `SKILL.md` | Doc updates per D7 | 1, 5 |

## Acceptance criteria

1. After `deployWorker` binds the custom domain, `checkLiveness` polls `lookup(domain)` until success or `liveness_settle_timeout_sec`; the first `fetch` happens only after a successful lookup.
2. `liveness_check_attempts` is in contracts + schema; default window ≥ 1800s (60 × 30s timeout floor).
3. `liveness_check_required` appears nowhere in the repo.
4. One `checkLiveness` serves both lanes; `checkPitchLiveness` is gone.
5. `deploy-error.json` `error_code` distinguishes `LIVENESS_SETTLE_TIMEOUT` / `LIVENESS_HTTP_ERROR` / `LIVENESS_CHECK_FAILED` / `WRANGLER_DEPLOY_FAILED`.
6. Tests: settle success, settle timeout, configured attempts honored, both lanes through the shared loop.

## Verification

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — all green.
- `bun run skills:generate-schemas` — regenerates enum; diff adds only `LIVENESS_SETTLE_TIMEOUT`.
- `bun run test:migrate-deploy-workers:typecheck` — covers deploy-core.ts.
- `bun run hooks:parity && bun run contracts:verify` — configured blocking checks.
- `grep -rn liveness_check_required .` — zero hits.

## Open limitation

Settle polls the system resolver; a resolver negative-caching longer than `liveness_settle_timeout_sec` still ends in `LIVENESS_SETTLE_TIMEOUT`. The timeout bounds the wait, it cannot force upstream cache expiry.
