# Brief U3: Unchanged-output gate library plus fixtures

## 1. Goal

Build the gate that proves running offers are untouched: build two commits, capture each route in Chromium at network level, compare with sha256 normalization. Covers plan D11 and AC7.

## 2. Numbered acceptance criteria

1. New `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` exports `buildAtCommit(repoRoot: string, sha: string): Promise<string>` (separate git worktree, same `bun install --frozen-lockfile` and `bun run build`, returns dist dir), `captureSite(source: { distDir: string } | { baseUrl: string; routes: string[] }): Promise<SiteCapture>`, `compareSites(live: SiteCapture, candidate: SiteCapture, declared: DeclaredAdditions): GateResult`.
2. `captureSite` serves dist on a local port (or takes baseUrl), visits every route in headless Chromium at 390px and 1440px, records URL plus sha256 of every response loaded at network level (covers srcset, fonts, JS-loaded files). HTML normalization replaces each loaded-URL reference with `sha256:<digest>` and nothing else.
3. `compareSites` passes only when every non-declared route and asset matches; only reserved routes, files under reserved folders, declared `sitemap_urls`, and declared `form_entries` may differ. Request-time routes (no HTML in build) are listed as `not_built`, not failed.
4. Dynamic import `await import('@playwright/test')` (never a static import under scripts/), matching `dev-build-astro/scripts/verify-variant-parity.ts:30`. Real `Bun.spawn` captured at module top before any test stub.
5. Fixtures under `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/` cover: clean added offer (pass), changed shared CSS (fail), changed shared layout (fail), renamed asset same bytes (pass), undeclared new route (fail), changed srcset image bytes (fail), changed JS-loaded file bytes (fail), undeclared sitemap URL (fail), undeclared form entry (fail), request-time routes listed not failed, plus URL-capture equals dist-capture.
6. Gate result writes `unchanged-output.json` matching `GateResult = { pass, routesCompared, notBuilt: string[], diffs: Array<{ route, kind: html|asset|missing|undeclared, detail }> }`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (first 60 lines: dynamic import, server, widths, sha handling)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (type style)
- `learnings/history/2026-09-18-real-subprocess-spawn-capture.md` (realSpawn pattern)
- Design Interfaces section: DeclaredAdditions, GateResult, Capture (copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none. Lands in wave 1 alongside U1 and U5.
Owns: `scripts/libraries/unchanged-output.ts` and `test/fixtures/unchanged-output/`. No other file, including not `deploy-core.test.ts` (U9 owns it).
Consumes: `offers.yaml` entry shape from design (routes, folders, sitemap_urls, form_entries). Produces: gate library U4 calls from join prep.

Interfaces:
- `DeclaredAdditions = { routes: string[]; folders: string[]; sitemapUrls: string[]; formEntries: string[] }`
- `SiteCapture = { routes: Record<string, { htmlNormalized: string; responses: Array<{ url: string; sha256: string }> }> }` (store bytes only where needed for compare; keep memory bounded)
- `GateResult` as in criterion 6.
- `buildAtCommit` uses `git worktree add --detach` under `os.tmpdir()` plus mkdtemp, runs installs/builds with real spawn, caller removes worktree.

Shared test resource: headless Chromium via `@playwright/test` 1.63.0 (already in package.json). No new dependency.

## 5. Do-not, reasons and exceptions

- Do not static-import `@playwright/test`; the browser policy scan rejects it under scripts/. Reason: hooks gate. Exception: none.
- Do not normalize anything beyond loaded-URL references. Reason: design forbids wider normalization that could hide diffs. Exception: none.
- Do not fail on `not_built`; list them. Reason: EmDash hubs render at request time, covered by emdash-offer-join. Exception: none.
- Do not edit `deploy-core.ts` or `deploy-core.test.ts`; U4/U9 own them. Reason: independent picks. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in the 2 owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Library skeleton for criterion 1: types plus function signatures, no logic. Verify typecheck.
2. `compareSites` plus normalization for criteria 2-3: pure logic first, drive with two tiny inline captures before wiring Chromium. Show fail on changed CSS bytes, pass on renamed asset same bytes.
3. `captureSite` for criterion 2: local server plus Chromium at both widths, network-level recording, dynamic import. Prove srcset and JS-loaded file capture with fixtures.
4. `buildAtCommit` for criterion 1: worktree plus real spawn, frozen install plus build. Prove with a tiny repo fixture.
5. Fixtures for criterion 5: one dir per case with live/candidate pair and declared additions; each asserts its verdict.
6. Run section 7 command; report Chromium fixture results separately.

Advisory size: about 3 files plus fixtures and under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, section 7 passes, fixtures prove each verdict, and one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
