# Brief R10: cold-cache precondition for domain cache check (B-F11)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur10` (all paths below are relative to it).

## 1. Goal

Make the go-live cache check honest: establish a cold cache before asserting
MISS-then-HIT, since the route's own crawler warms every page first.

## 2. Numbered acceptance criteria

1. `verifyGoLive` establishes the cold precondition between the crawl step and
   the cache reads: publish the current home revision (no content change, same
   purge mechanism the first-boot cache check uses) and poll `/` until
   `cf-cache-status` is MISS (bounded ~30s), then require the next read to be
   HIT (with 200 + `no-cache` + no `Cache-Tag` on both reads as today).
2. Purge failure or permanent HIT yields `GO_LIVE_CACHE` (no new code needed
   unless the module's code list requires it; then name and document it).
   Revert discipline: the purge publish changes no content, so no revert is
   needed; state that in code comment + return.
3. `go-live-checks.test.ts`: the crawl stub warms the homepage (records reads),
   and cases prove MISS-after-purge passes, permanent-HIT fails, and purge
   failure fails. Existing 22 cases stay green (update stubs, weaken nothing).
4. Pinned-traffic assertions still cover every new call (DoH + `--resolve` only).

## 3. Read-first list

- This brief; `scripts/verify-go-live.ts` (crawl step ~474-480, cache ~489-497);
  `scripts/verify-first-boot.ts` check-3 cache (purge-then-poll precedent to
  mirror); `scripts/content-update.ts` (`publishRevision`); `test/go-live-checks.test.ts`
  (stub seams); `ponytail.md` in implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-go-live.ts` (cache step only),
`test/go-live-checks.test.ts` (stub + cases only).
Lands first: none (parallel with R9; disjoint files).
Binding facts: crawl step fetches every page-map route incl. `/` before the
cache reads run; `publishRevision(collection, id, rev, siteUrl)` on the current
rev purges without content change (proven live on r10: MISS observed 3s after
noop publish); `proveServedPage`-style polling or explicit MISS-poll loop both
acceptable — use whichever fits the module's existing seams.

## 5. Do-not, reasons and exceptions

- Do not mutate site content (purge publish only; no marker writes here). No exception.
- Do not fetch the domain outside the pinned path. No exception.
- Do not weaken existing assertions or touch other checks/the CLI. No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: content mutations need revert discipline this check lacks;
  direct resolution poisons cache; weakened tests hide regressions. Exceptions
  restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Write the warming-crawler + purge cases red (AC 3).
2. Implement the precondition (AC 1, 2); green.
3. Run section 7 command; commit only owned paths (`emdash-launch R10:
   domain cache cold precondition`); return the commit id.

Advisory size: about 2 files, under 16 turns.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-4 hold with a pasted green `go-live-checks.test.ts` run plus the
section 7 output and the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
