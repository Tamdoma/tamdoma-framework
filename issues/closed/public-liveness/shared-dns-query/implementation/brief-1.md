# Unit 1 brief: Workers readiness onto the shared DoH query

Worktree: `/home/ivan/.akrogon/worktrees/framework/shared-dns-query-u1` (detached at leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

`dev-cf-workers-deploy` `domain-readiness.ts` takes its DoH answers from the shared query `cloudflareTransport().queryDns`, keeping every resolver observation identical. Plan decisions: D1, D2.

## 2. Acceptance criteria

1. `createPublicAddressResolver` returns the same `ResolverAddressObservation[]` shape: for each of `resolverIds` (cloudflare, google, quad9) one entry with `a`, `aaaa`, `working: false`, and `error` only when a DoH outcome failed; the system entry is unchanged.
2. Per resolver, one `queryDns` call with `types: [1, 28]`, `perRequestCapMs: 30000`, `fetcher` = the resolver's injected fetcher, no signal. Outcome → observation mapping: `addresses` → that type's list; `nxdomain` or `no-answer` → `[]` with no error contribution; `failure` → `[]` and its `error` string. Type-1 outcome fills `a`, type-28 fills `aaaa`; both types' errors joined `"; "` exactly as today.
3. `fetchDohAddresses`, `DohAnswer`, `DohResponse`, and the `ReadinessFetch` alias are deleted (keep the fetcher parameter's type working — reuse `Parameters<typeof fetch>` shape or the deleted alias inline, your choice, minimal diff).
4. All three per-resolver `queryDns` calls are awaited before the function returns (a verdict needs every resolver's observation), same parallelism as today (`Promise.all` over `resolverIds`).
5. Planned tests T4 and the existing resolver-observation test stay green under the command in section 7. A red or wrong planned test is a mismatch — do not edit tests.

## 3. Read-first list

- `.claude/skills/_shared/libraries/cf-transport/transport.ts` — `DohQueryInput`, `DohQueryResult`, `DohOutcome` (kinds `addresses`/`nxdomain`/`no-answer`/`failure`), `DohResolverOutcome`.
- `.claude/skills/_shared/libraries/cf-transport/index.ts` — `cloudflareTransport` export.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` lines 75–100 — the reference caller pattern (`transport.queryDns({ hostname, resolvers, types, perRequestCapMs, fetcher })`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` lines 40–100 (types + `fetchDohAddresses`), 144–176 (`createPublicAddressResolver`), 401–410 (`createDefaultReadinessDependencies`).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` ~line 4433 — the injected-fetcher test that must stay green.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` only.

- Import `cloudflareTransport` (and `DohResolverOutcome`/`DohOutcome` types if needed) from `../../_shared/libraries/cf-transport` — same depth as `deploy-core.ts` imports `../../_shared/libraries/atomic-write`.
- In `createPublicAddressResolver`, replace the `Promise.all` inner body: per resolver call `cloudflareTransport().queryDns({ hostname: input.hostname, resolvers: [resolver.url], types: [1, 28], perRequestCapMs: 30000, fetcher })`. Map each `outcomes` entry (match on `outcome.type` 1 → `a`, 28 → `aaaa`; kind `addresses` → its `addresses`, else `[]`; kind `failure` → collect `outcome.error`).
- Delete `fetchDohAddresses` and its `DohAnswer`/`DohResponse` types.
- `createDefaultReadinessDependencies`: unchanged call shape (it already passes a fetcher).

Interface consumed (already exists):

```ts
cloudflareTransport().queryDns(input: DohQueryInput): Promise<DohQueryResult>
// { hostname, resolvers: string[], types: number[], perRequestCapMs, fetcher: typeof fetch, signal? }
// → { positive: Map<number, string[]>, outcomes: { resolver, type, outcome: DohOutcome }[] }
```

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests are A's; a red/wrong one is a mismatch return. No exceptions.
- Do not touch `classifyReadiness`, TLS/route probes, the system-resolver path, or the `resolverIds` list: the criterion keeps verdicts and observations identical. Exception: none.
- Do not add a signal or change the 30 s cap: locked design keeps 30 s. Exception: none.
- Do not add fallbacks or catch-alls: `queryDns` never rejects (every failure lands in the outcome); a throw is a defect to surface, not swallow. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: no test edits, no scope creep, no swallowed errors, mismatches come back as returns.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `domain-readiness.ts` per section 4 (criteria 1–4).
3. Run the section-7 command; green ends work. A red test you did not cause or a red planned test is a mismatch return.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-readiness-tests -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

## 8. Done-when, evidence and report

Green section-7 run (cite the `check <label>:` line), `fetchDohAddresses`/`DohResponse`/`DohAnswer`/`ReadinessFetch` gone, observations identical. Commit only `domain-readiness.ts` with a `fix(...)` or `refactor(...)` message; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
