# Brief: shared-dns-query

## What

This leaf consumes the public DoH address query that leaf pages-public-liveness adds to `.claude/skills/_shared/libraries/cf-transport/` (caller-passed resolver list, record types and per-request cap, a result kept per record type, one-resolver calls supported, DoH failure kept apart from NXDOMAIN).

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` `createPublicAddressResolver` takes its DoH answers from that query. It keeps its three resolvers (Cloudflare, Google, Quad9), types A and AAAA, its 30 s per-request cap, its own scheduling where its verdict needs every resolver's observation (one-resolver calls), its system-resolver diagnostic, `classifyReadiness` and its 2-of-3 rule, its TLS and route probes, and its recorded `CustomDomainReadiness` evidence shape. Its private `fetchDohAddresses` is deleted.
- `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts` takes its domain and workers-host addresses from that query (Cloudflare, type A). Its `dohIp` and `DOH_BASE` are deleted, and a CNAME-first answer yields the type-A address. Its `GO_LIVE_DNS_FAILED` code and its `makePinnedFetch` (curl `--resolve`, also used by `crawl-compare.ts`) stay.

After this leaf the repo has one DoH query implementation. The lesson "DNS answer data does not establish record type" (`learnings/LESSONS.md`, history `learnings/history/2026-10-02-dns-answer-record-types.md`) is retired: its line is removed and `Applied <date> by <file:line or commit>: <what stops it>` is appended to the history file in the same diff.

## Why

Report #608 is the second time one DNS mechanism was fixed in one copy and came back in another: closed #19 fixed `dev-cf-workers-deploy` readiness with public DoH, and the pages lane kept the OS resolver. Three DoH copies with three behaviors invite the next drift. The EmDash copy picks the first answer whose `data` contains a dot. On a real CNAME-first reply recorded 2026-11-12 (`www.github.com`: type 5 `github.com.` before type 1 `140.82.121.3`, `issues/chart/deploy-lane/fixtures/cloudflare-www.github.com-A.json`), that pick returns `github.com.` as the address and hands it to `curl --resolve`.

## Done-criteria

1. Workers readiness gives the same verdicts and the same per-resolver `a`, `aaaa` and `working` observations as before, with its DoH answers taken from the shared query. Error wording may change.
2. The EmDash go-live verifier pins to the type-A address of a CNAME-first answer (the recorded `www.github.com` body, committed unchanged as a fixture). It fails `GO_LIVE_DNS_FAILED` on an answer with no type-A address and on a DoH failure, as before.
3. No production file outside `_shared/libraries/cf-transport/` sends a DoH request or parses a DoH JSON answer. Test fixtures and stubs that answer DoH requests are not production files.
4. The lesson line is gone from `learnings/LESSONS.md`, and its history file ends with an `Applied` line naming the file and line that now selects addresses by record type.
