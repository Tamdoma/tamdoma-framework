# Unit 2 brief: EmDash go-live onto the shared DoH query + lesson retirement

Worktree: `/home/ivan/.akrogon/worktrees/framework/shared-dns-query-u2` (detached at leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

`dev-build-emdash` `verify-go-live.ts` resolves its domain and workers-host addresses through `cloudflareTransport().queryDns`, fixing the CNAME-first wrong pick; the DNS-record-type lesson is retired in the same diff. Plan decisions: D3, D5, D6.

## 2. Acceptance criteria

1. `verify-go-live.ts` calls `cloudflareTransport().queryDns({ hostname: host, resolvers: ["https://cloudflare-dns.com/dns-query"], types: [1], perRequestCapMs: 30000, fetcher: fetchImpl })` for both `input.domain` and `workersHost`, taking the pinned address from `positive.get(1)?.[0]`.
2. `GO_LIVE_DNS_FAILED` is thrown for: any `failure` outcome (detail names the host and the failure error), and absent positive (detail says the DoH answer holds no type-A record — covers `nxdomain`/`no-answer`/empty). Wording is your choice.
3. `dohIp`, `DOH_BASE`, and the `DohAnswer` interface are deleted; `makePinnedFetch`, curl `--resolve`, `GO_LIVE_DNS_FAILED` and all other codes unchanged; no other behavior changes.
4. `learnings/LESSONS.md`: the line `- DNS answer data does not establish record type. 2026-10-02. History: \`learnings/history/2026-10-02-dns-answer-record-types.md\`. Deferred review concern pending a real CNAME-first failure.` is removed.
5. `learnings/history/2026-10-02-dns-answer-record-types.md`: append this line at the end (keep existing content verbatim):
   `Applied 2026-11-12 by .claude/skills/_shared/libraries/cf-transport/transport.ts:78: address selection filters Answer entries by type === the queried record type, so a CNAME-first answer can never hand a name to curl --resolve.`
6. Planned tests T1–T3 green and `route-cli.test.ts` green under the section-7 commands. A red or wrong planned test is a mismatch — do not edit tests.

## 3. Read-first list

- `.claude/skills/_shared/libraries/cf-transport/transport.ts` — `DohQueryInput`/`DohQueryResult`/`DohOutcome`/`cloudflareTransport`; line 78 is the `type === type` filter the Applied line cites.
- `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts` — `dohIp` (~line 177), `DOH_BASE` (~line 67), `DohAnswer` (~line 174), the two `await dohIp(...)` sites (~line 358).
- `.claude/skills/dev-build-emdash/scripts/add-offer.ts` lines 39–47 — the `../../_shared/libraries/...` import convention at this depth.
- `.claude/skills/dev-build-emdash/test/go-live-checks.test.ts` — the three new tests your code must turn green (they are red on the old pick).
- `learnings/LESSONS.md` line ~165; `learnings/history/2026-10-02-dns-answer-record-types.md`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts`, `learnings/LESSONS.md`, `learnings/history/2026-10-02-dns-answer-record-types.md`.

- Add `import { cloudflareTransport } from "../../_shared/libraries/cf-transport";` near the other imports (top of file, matching emdash import style).
- Replace `dohIp` with a private `resolveGoLiveAddress(host: string, fetchImpl: typeof fetch): Promise<string>` per criteria 1–2: single-resolver query, first positive type-1 address, `CodedError("GO_LIVE_DNS_FAILED", ...)` otherwise.
- `const domainIp = await dohIp(...)` / `const workersIp = await dohIp(...)` become `resolveGoLiveAddress` calls. Delete `dohIp`, `DOH_BASE`, `DohAnswer`.
- LESSONS.md/history edits per criteria 4–5 in the same commit.

Interface consumed (already exists):

```ts
cloudflareTransport().queryDns(input: DohQueryInput): Promise<DohQueryResult>
// → { positive: Map<number, string[]>, outcomes: { resolver, type, outcome }[] }
// outcome.kind: "addresses" | "nxdomain" | "no-answer" | "failure"
```

## 5. Do-not, reasons and exceptions

- Do not edit test files: planned tests are A's; red/wrong ones are mismatches. No exceptions.
- Do not change `GO_LIVE_DNS_FAILED` semantics beyond D3: same code, same failure surface, detail wording free. Exception: none.
- Do not add a resolver, a retry, an AbortSignal, or a fallback: one-resolver call, locked contract. Exception: none.
- Do not touch `makePinnedFetch`, `curlPinned`, `isRecord`, sitemap/robots/users/oauth checks, or the CLI block. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: no test edits, pinned surface unchanged, only the resolve path and the lesson line move.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `verify-go-live.ts` per section 4 (criteria 1–3).
3. Edit `learnings/LESSONS.md` and the history file (criteria 4–5).
4. Run section-7 commands; green ends work. Reds you did not cause or red planned tests are mismatch returns.

Advisory size: 3 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name u2-golive-tests -- bun test ./.claude/skills/dev-build-emdash/test/go-live-checks.test.ts`
- `akrogon run-check --name u2-route-cli-tests -- bun test ./.claude/skills/dev-build-emdash/test/route-cli.test.ts`

## 8. Done-when, evidence and report

Both section-7 runs green (cite the `check <label>:` lines), `dohIp`/`DOH_BASE`/`DohAnswer` gone, lesson line removed and `Applied` line appended. Commit all three files in one `fix(...)` commit; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
