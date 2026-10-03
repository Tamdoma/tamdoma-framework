# Brief R6: domain crawl, cache, and purge proof in go-live-checks (B-F10)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur6` (all paths below are relative to it).

## 1. Goal

Complete the agent-owned domain verification: after the existing go-live reads,
rerun the deployed crawl/comparison, the public-page cache check, and an L9
content-mutation purge proof on the domain, all through pinned resolution.

## 2. Numbered acceptance criteria

1. `verifyGoLive` accepts a new `projectRoot` input and, after its current checks
   pass, (a) spawns `crawl-compare.ts --project <p> --base-url https://<domain>`
   with `--resolve <domain>:443:<ip>` using the DoH-pinned IP (same injection seam
   as the existing spawn stub; non-zero exit becomes a `GO_LIVE_CRAWL` finding);
   (b) asserts public-page cache behavior on the domain (200, `cache-control`
   includes `no-cache`, no visible `Cache-Tag`, MISS-then-HIT across two pinned
   reads; else `GO_LIVE_CACHE`); (c) runs one L9 mutation cycle
   (`applyContentFix` + `publishRevision` on a temp marker + `proveServedPage`
   through the pinned path + revert) proving purge on the domain
   (else `GO_LIVE_PURGE`).
2. All domain traffic in AC 1 uses the pinned path only (DoH for resolution,
   `curl --resolve` for reads; the crawl gets `--resolve`). The existing test
   asserting every fetch hits `cloudflare-dns.com` and every curl carries
   `--resolve` still passes and covers the new calls.
3. `go-live-checks.test.ts` gains stubbed cases: crawl non-zero → finding; cache
   second-read not HIT → finding; purge proof failure → finding; full pass with
   all three green. Existing 17 cases stay green.
4. The `go-live-checks.md` command line gains the project input; the R1-added CLI
   gains the matching flag (coordinate by reading R1's landed CLI first — this
   unit lands after R1; if R1's flag shape differs from `--project <path>`, use
   R1's shape and record it).

## 3. Read-first list

- This brief; `scripts/verify-go-live.ts` (current reads, DoH + curl seams);
  `scripts/crawl-compare.ts` usage header (`--project`, `--base-url`, `--resolve`);
  `scripts/content-update.ts` (`applyContentFix`, `publishRevision`,
  `proveServedPage` signatures + `EMDASH_TOKEN` via secret-env);
  `learnings/history/2026-10-01-hostname-preserving-resolve.md` (why `--resolve`);
  R1's landed `verify-go-live.ts` CLI (flag shape); `ponytail.md` in the
  implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-go-live.ts` (append checks + CLI flag),
`test/go-live-checks.test.ts` (new cases), `subroutines/launch/go-live-checks.md`
(command line only).
Lands first: R1 (CLI shape). No shared resources. Do not touch existing check
semantics or other tests.

Binding facts: L9 functions take `(item|collection,id,rev, siteUrl)` and read
`EMDASH_TOKEN` via `resolveSecret` (set `process.env` from the passed token for
the call duration as `verify-first-boot.ts` check 4 does, restoring after).
Pinned page reads reuse the module's existing curl helper. Temp marker format:
`GOLIVE-<millis>`; always revert even on proof failure (best-effort second revert
must not mask the original finding).

## 5. Do-not, reasons and exceptions

- Do not query the system resolver or fetch `https://<domain>` directly (poisons
  NXDOMAIN cache; see the lesson file). No exception.
- Do not change existing check semantics or finding codes. No exception.
- Do not leave the temp marker published (always revert; a published marker is a
  content defect). No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: direct resolution caches failure; semantic drift breaks live
  evidence comparability; leftover markers pollute the client site. Exceptions
  restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Read R1's landed CLI; implement the three domain proofs + flag (AC 1).
2. Add the stubbed cases red, then green (AC 3); confirm the pinned-traffic
   assertions cover the new calls (AC 2).
3. Update the doc command line (AC 4); run section 7 command; commit only owned
   paths (`emdash-launch R6: domain crawl, cache, and purge proof`); return the
   commit id.

Advisory size: about 3 files, under 24 turns. Work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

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
