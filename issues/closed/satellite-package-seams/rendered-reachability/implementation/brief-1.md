# Brief: U1 — reachability evaluator + audit wiring + audit fixture conformance

## 1. Goal

Implement plan decisions D1, D2 and D5 for leaf `rendered-reachability`: one pure `evaluateSiteReachability` beside `evaluateClientLinkPlan`, a new named audit check `check-reachability`, and site-nav coverage in every generated fixture dist so existing audit fixtures keep passing the new check.

## 2. Acceptance criteria

1. `evaluateSiteReachability` exists in `link-payload-core.ts` with this signature:

   ```ts
   evaluateSiteReachability(input: {
     baseUrl: string;
     sitemap: { pages?: Array<{ slug: string; url_path?: string; page_kind?: string; kind?: string; pageKind?: string; noindex?: boolean }> };
     htmlByRoute: ReadonlyMap<string, string>;
   }): { unreached: string[] }
   ```

   Semantics (locked, design Q4-correction): for each route with HTML, every `<a href>` resolves with `new URL(href, baseUrl + sourceRoute)`; only http(s) URLs whose origin equals `new URL(baseUrl).origin` become edges. Pathnames normalize identically for sitemap routes, `htmlByRoute` keys and link targets: `/` kept, a terminal `/index.html` removed, a non-root trailing `/` removed, query and fragment ignored. BFS starts at `/` and walks every route in `htmlByRoute` (noindex and `/404` pages included as intermediates). `unreached` = sitemap `url_path`s (sitemap order) that are indexable (`noindex !== true`), not `/`, not the generated 404 (`page_kind`/`kind`/`pageKind === 'not_found'` or normalized `url_path === '/404'`), and not in the reached set. A sitemap page counts reached when its route is in the reached set; a link to a non-sitemap route is a valid edge that satisfies nothing.
2. `runNamedCheck('check-reachability', handoff)` returns a passing `CheckResult` (`id: 'check-reachability'`, `details` stableJson `{ site_id, routes_checked, unreached: [] }`) when everything reachable, and throws `CheckResultHalt('UNREACHED_PAGE', checkResult)` otherwise, `details` carrying `unreached` in sitemap order. Base URL = `normalizeOrigin(parseBuildRecord(siteRoot).site_url)`; `htmlByRoute` and `sitemap` read exactly as `checkLinkPayload` does (`htmlFiles`/`distRoute` over `07-build/dist`, `03-ia/sitemap.json`).
3. `check-reachability` is a named check in `runNamedCheck` (checked before `return genericCheckResult(checkId)`) and in `perSiteCheckIds()` immediately after `'check-link-payload'`.
4. `scripts/check-reachability.ts` exists as the thin wrapper `import { runCli } from './audit-core'; await runCli('check-reachability');` matching `scripts/check-link-payload.ts`.
5. `test-audit-satellite-network/SKILL.md` checks table gains one row for `check-reachability` matching the existing row style.
6. Every `*.html` any fixture writes under an audited `07-build/dist` carries links covering every sitemap route (D5): add `siteNav(routes: string[]): string` to `run-fixtures.ts` emitting `<nav aria-label="Site"><ul><li><a href="...">` items and embed it in `siteFixtureHtml` output paths (via `writeSiteDist`), `writeLocalQaPages`, `writeFabricatedHeldSite`, `writeFabricatedHeldSiteAt`, and each bespoke dist write in `run-fixtures.ts` and `dilutor-liveness.test.ts`. The nav lives inside `<main>` or right after `<body>`, never inside `<footer>` (client-link placement rules) and never an anchor to `client.example` hosts.
7. `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only reachability` passes.
8. `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` passes.
9. The full `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` run has no NEW failures compared to the same command on your base commit (run the base first, save the failure list; only diffs matter).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — copy this module's style (node-html-parser `parse`, pure, no I/O).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkLinkPayload` ~1030 (adapter to mirror), `runNamedCheck` ~392, `perSiteCheckIds` ~1885, `CheckResultHalt` ~289, `SitemapDocument` ~183. `normalizeOrigin` comes from `../../../workspaces/seo/satellite-network/lib/origin`; `parseBuildRecord`/`buildRecordPath` from `_shared/libraries/build-record` (check the import block already in `audit-core.ts` — reuse what's there).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `makeSite`, `writeSiteDist`, `siteFixtureHtml`, `writeLocalQaPages`, `writeFabricatedHeldSite`, the committed `rewriteDistPages`/`reachabilityPage` helpers (do not touch these or the committed reachability cases).
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`
- `.claude/skills/test-audit-satellite-network/SKILL.md` — checks table.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (create/edit only these):

- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — add `evaluateSiteReachability` (may add private helpers).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — add `checkReachability`, `runNamedCheck` branch, `perSiteCheckIds` entry.
- `.claude/skills/test-audit-satellite-network/scripts/check-reachability.ts` — new wrapper.
- `.claude/skills/test-audit-satellite-network/SKILL.md` — table row.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — add `siteNav` + conformance edits only; do NOT modify `reachabilityPage`, `rewriteDistPages`, or any committed test case.
- `.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — nav conformance on its dist writes.

Shared test resource: this unit owns `run-fixtures.ts` outright this wave. No prerequisite chunks.

## 5. Do-not, reasons and exceptions

- Do not modify the committed criterion tests (`reachabilityPage`, `rewriteDistPages`, the `results.push` reachability cases in `run-fixtures.ts`, `check-site-design-reachability.test.ts`): they are the proof written at planning; if one is wrong or stays red with correct code, return a mismatch with the failing output, never fix it. Exception: A revises the brief.
- Do not touch `evaluateClientLinkPlan` behavior: other leaves consume it; add beside it.
- Do not make a sitemap page reachable only when it has HTML: decided D1 — a route in the reached set counts reached.
- Do not add `network_id`-style fields or extra checks: YAGNI; the locked details shape is `{ site_id, routes_checked, unreached }`.
- Do not run `akrogon verify` or any `checks` command: A owns those.
- Restating: a red planned test is a mismatch return; new code stays pure and minimal; no interface or scope widening without a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Baseline: run `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` on the base worktree BEFORE your edits, keep the failure list (the file will fail to load: committed tests import `evaluateSiteReachability` — that is expected; note it and use `--only` subsets or the post-impl full run for the before/after comparison).
3. Write `evaluateSiteReachability` (AC 1).
4. Wire `checkReachability` + `runNamedCheck` + `perSiteCheckIds` + wrapper + SKILL.md row (AC 2–5).
5. Add `siteNav` and conform dist writes (AC 6). Sweep: every `writeText`/`writeFileSync`/`appendFileSync` landing `*.html` under a dist that `runPerSite`/`runNamedCheck` audits must carry links to every sitemap route; mutation cases that must stay broken (icon links, favicon) keep their breakage.
6. Run the targeted commands (section 7); for full-run diffs compare against a pre-edit baseline if obtainable, else against the current red list and verify every remaining red names a case that was already red or is unrelated (report both lists).
7. Commit only your files with message `feat(rendered-reachability): reachability evaluator and audit check-reachability`. Any commit touching existing test files (`run-fixtures.ts`, `dilutor-liveness.test.ts`) must end with `Test-Change:` trailers in the final trailer block, one per file, naming what was added and that no existing expectation changed.

Advisory size: ~6 files, ~25 turns.

## 7. Commands

- `akrogon run-check --name u1-reachability-cases -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only reachability`
- `akrogon run-check --name u1-dilutor -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`
- `akrogon run-check --name u1-audit-fixtures -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
- `akrogon run-check --name u1-typecheck -- bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts .claude/skills/test-audit-satellite-network/scripts/audit-core.ts`

## 8. Done-when, evidence and report

All acceptance criteria met, the three targeted runs green (full-run diff clean vs baseline), one commit on the branch. Report fills the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
