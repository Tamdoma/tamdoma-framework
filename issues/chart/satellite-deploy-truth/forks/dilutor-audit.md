# Dilutor audit

## Question
How does the audit read the producer's dilutor shape, and what verdict does a 403 bot wall get?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a; shared reads-declaration fork

## Findings
- audit-core.ts:144,925 reads `urls`, producer writes pages[].dilutors[] (A,B,C) [map-merged](../slots/map-merged.md)
- reads-declaration Taken 2026-10-10 applies: audit declares `reads:` for dilutors.json and loads write-network-link-plan/dilutors.schema.json. dilutors.json has two writers, write-network-link-plan and write-satellite-content/scripts/finalize-network.ts:5-9,366-376 (C reads-declaration rebuttal R2); both must name the same schema.
- Autopilot map and rebuttal 2026-10-18 at 162fa4a30: [forks-merged](../slots/forks-merged.md), [rebuttal B](../slots/forks-rebuttal-B.md). B reproduced the pass with zero fetches on real allocator output (B P2). new-rules-pilot is closed and `loadDilutors` is landed at `arch-plan-satellite-network/scripts/link-plan-contract.ts:20` (B, A checked). The script-side browser library returns no main-document status (`_shared/libraries/page-measure.mjs:644,652`, `page-measure.d.mts:19`) (B R2).

## Taken
2026-10-18, A's pick in autopilot (not an operator answer).

The audit reads `04-content/dilutors.json` through the landed `loadDilutors`, covering what network-plan writes and what the finalize-network swap rewrites. It probes every distinct `pages[].dilutors[].url` with one direct GET, redirects followed within a limit, an explicit timeout, bounded concurrency and one retry before a halt. Each URL keeps its original URL, final URL, status and the pages that cite it. Coverage must equal the expected distinct URLs. A missing or invalid file halts. Verdicts: 2xx pass, a redirect ending in 2xx passes with both URLs kept, 403, 429 or a challenge halts as "liveness unverified" with response evidence, 404, 410, persistent 5xx, timeout or transport failure halts as dead. The skill's "browser-backed" claim is reworded to direct HTTP. (A,B)

Reason: the gate's target becomes "every expected URL observed", not "no recorded failures". Direct GET is the one existing path that reports status and final URL.

Rejected: warn-and-pass on 403 (A's first view; it waives a gate whose SKILL forbids soft failures, and a 403 does not show the page is live, B R1), browser navigation (no status today, new code, still challenged, B R2), HEAD or a fallback sequence, a second schema or a legacy `urls` reader.

Proof: Bun 1.4.3 `fetch` with `redirect: "follow"`, a browser user agent and a 20 s timeout, 2026-10-17T22:42Z, no identity: `https://www.njcu.edu/` answered 200 at `https://www.kean.edu/jersey-city` with `redirected: true`, and a missing developers.cloudflare.com page answered 404. Read-only, nothing to clean up. Limits: it does not show a challenge response, and third-party answers change over time.
