# Brief U6: go-live verifier and test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u6` (all paths below are relative to it).

## 1. Goal

Implement the post-go-live domain verifier and its test. Plan D8; criterion C6.

## 2. Numbered acceptance criteria

1. `verify-go-live.ts` exports `verifyGoLive(input)` returning `{ok, findings}`. It resolves the domain only through `https://cloudflare-dns.com/dns-query` (DoH JSON) and pins the IP via `curl --resolve`; every fetch URL it issues has hostname `cloudflare-dns.com` and every curl argv includes `--resolve` (asserted by the test from recorded calls).
2. It halts `GO_LIVE_NO_DEPLOY_EVIDENCE` before any poll unless the go-live evidence file exists and its `custom_domain_results` carries the domain with a success status.
3. Named findings: `GO_LIVE_WORKERS_DEV` (workers.dev must 404 unless deploy config `workers_dev_post_go_live` is `keep_enabled`, then 200), `GO_LIVE_SITEMAP_HOST` / `GO_LIVE_ROBOTS_HOST` (sitemap/robots naming another host), `GO_LIVE_SITE_URL` (evidence lacks the deployed `EMDASH_SITE_URL`), `GO_LIVE_MEDIA_HEADERS` (media file lacking `public, max-age=3600` or carrying `stale-while-revalidate`), `GITHUB_SECOND_USER` (users list holds a second user after the operator GitHub sign-in), `GO_LIVE_OAUTH_UNLINKED` (setup admin has no `github` OAuth account).
4. `go-live-checks.test.ts` is green with one case per bullet above using injected `fetch`/`spawn` stubs and recorded DoH payloads; sitemap host reuse goes through L4 `verifyDeployedSitemap` where its signature fits, else a local host check is used and the report says so.

## 3. Read-first list

- This brief (contract; D8 copied into sections 2 and 4).
- `learnings/history/2026-10-01-hostname-preserving-resolve.md` (why `curl --resolve`, not a Host header; read first).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`GoLiveEvidence`: `custom_domain_results`, `emdash_site_url`), `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`verifyDeployedSitemap(baseUrl, canonicalHost, phase)`), `.claude/skills/dev-build-emdash/scripts/import.ts` (local `CodedError` pattern).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-go-live.ts` (new), `test/go-live-checks.test.ts` (new).
Lands first: none. Consumed outputs: none. Shared test resources: none.

Binding interface:
- `verifyGoLive(input: {domain: string; goLiveEvidencePath: string; deployConfigPath: string; adminUserId: string; token: string; fetchImpl?: typeof fetch; spawnImpl?: (argv: string[]) => Promise<{stdout: string; stderr: string; exitCode: number}>}): Promise<{ok: boolean; findings: Array<{check: string; code: string; detail: string}>}>`.
- DoH: `GET https://cloudflare-dns.com/dns-query?name=<domain>&type=A` with `Accept: application/dns-json`; use the first `Answer[].data` IPv4/IPv6.
- curl shape: `["curl", "--resolve", "<domain>:443:<ip>", "-sS", "-D", "-", "-o", "/dev/null", "https://<domain><path>"]`; parse status + headers from stdout. All domain reads (workers.dev state via config + fetch, sitemap, robots, manifest bearer 200, admin redirect, media file) go through this pinned path. Bearer calls add `-H "Authorization: Bearer <token>"` with the token passed in, never printed.
- Users list: `GET /_emdash/api/manifest`? No: users come from `GET /_emdash/api/admin/users` (verify against the installed EmDash source; if the path differs, use the real one and record it in the report), admin detail from `GET /_emdash/api/admin/users/{id}`.
- Finding codes are the AC 3 names verbatim; local `CodedError` for halts.

## 5. Do-not, reasons and exceptions

- Do not query the system resolver or fetch `https://<domain>` directly (NXDOMAIN caching poisons the check for 1800 s; the lesson file explains why). No exception.
- Do not poll before evidence: the evidence gate runs before any network call. No exception.
- Do not print the token or any header value. No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing the change.
- Reasons restated: direct resolution caches failure; early polling invents liveness; prints leak credentials. Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Read the resolve lesson file, then implement `verify-go-live.ts` with the test cases derived first, red then green (AC 1-4).
2. Run section 7 command; commit only owned paths with message `emdash-launch U6: go-live verifier`; return the commit id.

Advisory size: about 2 files, under 16 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-4 hold with a pasted green `go-live-checks.test.ts` run plus the section 7 output and the commit id. The report links C6 to the test file and records the real users-list path found in the EmDash source.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
