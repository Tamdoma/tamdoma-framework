# Plan: shared-dns-query

## Decisions

- **D1 — Readiness calls the shared query once per resolver.** `createPublicAddressResolver` maps `resolverIds` (cloudflare, google, quad9) to one `cloudflareTransport().queryDns` call each with `types: [1, 28]`, `perRequestCapMs: 30000`, `fetcher` = the caller-injected fetcher, no signal. A verdict still needs every resolver's observation: the one-resolver `queryDns` returns only when each of its type requests has resolved or failed, so awaiting all three query calls preserves "every resolver's observation". Outcome mapping into the existing `a`/`aaaa`/`error`/`working` shape: `addresses` → address list; `nxdomain` or `no-answer` → `[]` with no error contribution (identical to `fetchDohAddresses` for Status 3 and empty Answer); `failure` → `[]` plus the error string. Errors from the type-1 and type-28 outcomes are joined `"; "` as today. `fetchDohAddresses`, `DohAnswer`, `DohResponse` and `ReadinessFetch` are deleted; `ReadinessFetch` type kept if still referenced, otherwise inlined as `Parameters<typeof fetch>`-compatible (current signature shape). `createDefaultReadinessDependencies` still passes a fetcher, now through `queryDns.fetcher`. System-resolver diagnostic, `classifyReadiness`, 2-of-3 rule, TLS/route probes, `CustomDomainReadiness` evidence shape unchanged.
- **D2 — Test injection stays at the fetcher argument.** Design open questions (Workers readiness fetch injection, EmDash `fetchImpl`) resolve identically: `queryDns` takes `fetcher`, so existing test stubs and the offline seam keep working with no signature change to `createPublicAddressResolver` or `verifyGoLive` inputs. Under the registered offline transport, `cloudflareTransport().queryDns` is the offline twin that wraps the real `queryDns` with `offlineFetch`; a caller-passed `fetcher` overrides it, matching the injected-fetch contract readiness and go-live tests already rely on.
- **D3 — `verify-go-live` resolves through the shared query with one resolver.** A private `resolveGoLiveAddress(host, fetchImpl): Promise<string>` calls `cloudflareTransport().queryDns({ hostname: host, resolvers: ["https://cloudflare-dns.com/dns-query"], types: [1], perRequestCapMs: 30000, fetcher: fetchImpl })` (no caller signal exists; `AbortSignal.timeout(cap)` bounds the request where the old code had none — recorded as a deliberate bound, error wording may change). Result → `GO_LIVE_DNS_FAILED`: `positive.get(1)?.[0]` is the pinned address; absent positive → `GO_LIVE_DNS_FAILED` "DoH answer for <host> has no type-A record" (detail wording A's choice); any `failure` outcome → `GO_LIVE_DNS_FAILED` naming the error; `nxdomain`/`no-answer` → the same no-type-A path. This fixes the CNAME-first wrong pick (recorded www.github.com body returns type 5 `github.com.` first) because selection is now `type === 1` inside `queryDns`. `dohIp`, `DOH_BASE`, `DohAnswer`, `isRecord`-only-for-DoH branches deleted (`isRecord` stays — used elsewhere). `GO_LIVE_DNS_FAILED` code, `makePinnedFetch`, curl `--resolve` stay. `domainIp`/`workersIp` call sites swap `dohIp` → `resolveGoLiveAddress` (first address only, as before).
- **D4 — `route-cli.test.ts` DoH stub is corrected to type its answers.** Its stub returns `{ Answer: [{ data: ip }] }` with no `type` and no `Status`; under type-1 selection that is `no-answer`. The stub becomes `{ Status: 0, Answer: [{ type: 1, data: ip }] }` — a test-only fix in the same test commit, `Test-Change` trailer naming it.
- **D5 — Lesson retirement in the same diff.** Remove the line `- DNS answer data does not establish record type. 2026-10-02. History: ...` from `learnings/LESSONS.md` and append `Applied 2026-11-12 by .claude/skills/_shared/libraries/cf-transport/transport.ts:<line of the type === type filter>: address selection reads Answer[].type, punctuation never picks a record` to `learnings/history/2026-10-02-dns-answer-record-types.md`. The line number is filled at implementation against the committed file.
- **D6 — Reuse the committed CNAME-first fixture.** The recorded `www.github.com` body already exists unchanged at `.claude/skills/_shared/libraries/cf-transport/test-fixtures/doh/cloudflare-www.github.com-A.json` (chart fixture path `issues/chart/deploy-lane/fixtures/` does not exist in the worktree — the pages leaf committed it under the library instead). The new go-live test reads it via `import`/`readFile` of that path; no second copy.
- **D7 — Proof-command grep scope.** Criterion 3's "sends a DoH request or parses a DoH JSON answer" is proven by absence of `application/dns-json` accept-header sends and of DoH body field reads (`.Answer`, `payload.Status`/`body.Status`, `type === <num>` filter on DNS answers) outside `_shared/libraries/cf-transport/`, tests and `test-fixtures`. Resolver URL constants alone do not send a request.

## Read-first paths

- `.claude/skills/_shared/libraries/cf-transport/transport.ts` — `queryDns`/`DohQueryInput`/`DohQueryResult`/`DohOutcome` contract (consumed interface, owner leaf pages-public-liveness).
- `.claude/skills/_shared/libraries/cf-transport/index.ts` — export surface (`cloudflareTransport`, `queryDns`, `Doh*` types).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — `createPublicAddressResolver`, `fetchDohAddresses`, `resolverIds`, `createDefaultReadinessDependencies`.
- `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts` — `dohIp`, `DOH_BASE`, `verifyGoLive`, `CodedError`.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — the reference caller: `deps.doh ?? transport.queryDns`, `fetcher` injection.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — readiness DoH test at ~line 4433 and fixture stubs that bypass it (`readinessDependencies({resolver_entries})`).
- `.claude/skills/dev-build-emdash/test/go-live-checks.test.ts`, `route-cli.test.ts` — DoH fetch stubs (route-cli stub needs D4).
- `.claude/skills/_shared/libraries/cf-transport/test-fixtures/doh/cloudflare-www.github.com-A.json` — committed CNAME-first body.
- `learnings/LESSONS.md` line 165, `learnings/history/2026-10-02-dns-answer-record-types.md`.
- `docs/reference-index.md`, `.claude/skills/AREA.md` — grounding index consumed; no closer doc names this mechanism.
- `learnings/LESSONS.md` — the lesson being retired is the only DNS lesson; no other lesson blocks this leaf.

## Needed interfaces

```ts
cloudflareTransport().queryDns(input: DohQueryInput): Promise<DohQueryResult>
// input: { hostname, resolvers: string[], types: number[], perRequestCapMs, fetcher: typeof fetch, signal? }
// result: { positive: Map<number, string[]>, outcomes: DohResolverOutcome[] }
// DohOutcome kinds: "addresses" | "nxdomain" | "no-answer" | "failure"
```

## Condition trace per criterion (checked against decisions)

- C1 "same verdicts and per-resolver `a`/`aaaa`/`working` observations": D1's `failure`→error and `nxdomain`/`no-answer`→empty-no-error mappings reproduce `fetchDohAddresses` exactly (Status 3 → empty, no error; Status ≠0/3 → error; non-JSON → error; fetch throw → error). A `failure` outcome carries one error string where the old code produced one per type — identical `"; "` join. Case: existing test "custom domain public address resolver collects A and AAAA answers with error evidence" (~deploy-core.test.ts:4433) exercises addresses/empty/throw per resolver plus the system entry — proves C1 unchanged.
- C1 "verdict needs every resolver's observation": D1 awaits all three `queryDns` calls; `queryDns` for one resolver cannot return before both type outcomes settle (a positive for type 1 only cancels pending type-1 requests). No case needed — the wait structure is the mapping itself; a regression would drop an outcome entirely and break the resolver-count assertions.
- C2 "pins to the type-A address of a CNAME-first answer": D3 selects via `queryDns` type-1 filter, not `data.includes(".")`. New test T1 (recorded www.github.com fixture) is red on the old `dohIp` pick: with a CNAME-first body, `--resolve` receives `github.com.` not `140.82.121.3`. Shown red at planning by running T1 against the unedited production file (the missing/broken behavior is the wrong pick itself — no temporary edit needed since old code picks the CNAME).
- C2 "fails GO_LIVE_DNS_FAILED on no type-A address": old code returns `github.com.` on a CNAME-only answer. New test T2 serves `{Status:0, Answer:[{type:5,data:"github.com."}]}` and asserts `CodedError` code `GO_LIVE_DNS_FAILED` — red now because old code returns "github.com." and proceeds (spawn stub throws plain Error, not CodedError).
- C2 "fails GO_LIVE_DNS_FAILED on DoH failure": old code maps HTTP ≥400 → `GO_LIVE_DNS_FAILED`; `queryDns` maps non-ok → `failure` → same code. New test T3 asserts the code on a 500 DoH reply — preserved behavior, green even unimplemented (regression guard for the swap).
- C1 NXDOMAIN parity: new test T4 serves `Status:3` for all three DoH resolvers and asserts `a`/`aaaa` empty and `error` absent — green even unimplemented (old code already treats Status 3 as no-error); guards the mapping in D1.
- C3: grep proof in verification below. D1/D3 delete both remaining send/parse sites outside cf-transport.
- C4: D5. The untyped `data.includes` pick in `dohIp` is the only reachable punctuation-selection path (readiness already filters `answer.type === queryType`; `queryDns` filters `answer.type === type`); deleting it stops the mechanism.

## Waves

Serial-solo does not apply: two units share wave 1 (disjoint owned paths, no shared test resource, no dependency).

**Wave 1 — U1: Workers readiness onto `queryDns`**
- Owns: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (adds T4).
- Lands first: nothing.
- Done when: `fetchDohAddresses`/`DohResponse`/`DohAnswer` gone; per-resolver query calls map outcomes per D1; readiness suite green; T4 added.

**Wave 1 — U2: EmDash go-live onto `queryDns` + lesson retirement**
- Owns: `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts`, `.claude/skills/dev-build-emdash/test/go-live-checks.test.ts` (T1–T3, planned below), `.claude/skills/dev-build-emdash/test/route-cli.test.ts` (D4 stub fix), `learnings/LESSONS.md`, `learnings/history/2026-10-02-dns-answer-record-types.md`.
- Lands first: nothing.
- Done when: `dohIp`/`DOH_BASE` gone; `resolveGoLiveAddress` per D3; go-live + route-cli green; lesson line removed and `Applied` line appended.

No doc is affected: SKILL.md/AREA.md name no DoH mechanism; `liveness.md` describes the pages lane unchanged by this leaf.

## Planned criterion tests (written this pass, committed before product code)

- **T1** `go-live-checks.test.ts` — "go-live pins the type-A address when a CNAME precedes it in the DoH answer": fetcher serves the committed `cloudflare-www.github.com-A.json` body for the domain and `DOH_WORKERS_PAYLOAD` for `WORKERS_HOST`; spawn records argv. Assert every `--resolve example.test:443:*` arg is `140.82.121.3`. **Red shown** (check golive-t1-cname-pin: 1): `Expected "example.test:443:140.82.121.3" / Received "example.test:443:github.com."` — old `dohIp` returns the CNAME.
- **T2** same file — "go-live fails GO_LIVE_DNS_FAILED when the answer holds no type-A record": DoH answer `{Status:0, Answer:[{type:5,data:"github.com."}]}`; assert `CodedError.code === "GO_LIVE_DNS_FAILED"`. **Red shown** (check golive-t2-no-type-a: 1): `expected CodedError, call succeeded` — old code returns the CNAME and the run completes.
- **T3** same file — "go-live fails GO_LIVE_DNS_FAILED on a DoH HTTP failure": fetcher answers 500; assert code. Green unimplemented (check golive-t3-doh-failure: 0, preserved behavior).
- **T4** `deploy-core.test.ts` — "public address resolver reports no error for NXDOMAIN": fetcher returns `{Status:3}` for all three DoH resolvers, system returns `{a:[],aaaa:[]}`; assert each DoH entry has `a:[]`, `aaaa:[]`, `error` undefined, `local` absent. Green unimplemented (check readiness-t4-nxdomain: 0, preserved mapping), guards D1.
- **D4 fix** `route-cli.test.ts`: stub answer gains `Status: 0` and `type: 1`. Required for it to stay green after D3.

## Verification

| Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test` exit 0 on the readiness file; per-resolver `a`/`aaaa`/`error`/`working` assertions hold | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | minutes | any change to `domain-readiness.ts` or DoH outcome mapping |
| 2 | exit 0; T1's `--resolve` argv carries the fixture's type-1 address | `bun test ./.claude/skills/dev-build-emdash/test/go-live-checks.test.ts ./.claude/skills/dev-build-emdash/test/route-cli.test.ts` | minutes | any change to `verify-go-live.ts` or the fixture |
| 3 | grep exits 1 (no match) outside cf-transport/tests | `grep -rn "application/dns-json" .claude/skills --include="*.ts" \| grep -v "/test/\|test-fixtures\|_shared/libraries/cf-transport"` and `grep -rln "\.Answer\b\|payload\.Status\|body\.Status" .claude/skills --include="*.ts" \| grep -v "/test/\|test-fixtures\|_shared/libraries/cf-transport"` | seconds | any production DoH touch |
| 4 | first grep exits 1; second prints the `Applied` tail line | `grep -n "DNS answer data does not establish record type" learnings/LESSONS.md` (absent) and `tail -1 learnings/history/2026-10-02-dns-answer-record-types.md \| grep -n "Applied .* by .*transport.ts"` | seconds | same-diff only |

No `merge_checks` or whole-suite requirement added beyond the brief; `checks.cheap` (`bun run framework:verify:cheap`) runs at merge per lifecycle, not claimed here.
