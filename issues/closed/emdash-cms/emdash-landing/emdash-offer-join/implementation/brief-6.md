# Brief 6 (U6): end-offer

## 1. Goal
Plan D13, D15, N6, I7, I8. Add `scripts/end-offer.ts`: end one offer by redirecting or returning 410, unpublishing its entries and hiding its collection, with no data deleted. Wave 3, runs beside U5 (which owns `add-offer.ts`). U1 and U4's harness are on your base.

## 2. Numbered acceptance criteria
1. `EndTarget` is a discriminated union: `{kind: "on_site", path}`, `{kind: "off_site", url}`, `{kind: "gone"}`. `planOfferEnd(offer, target): OfferEndPlan` is pure. Sources are `/<slug>` plus each `/<slug>/v/<variant>`, one source per path, variants read from the offer's variant list (use the project's `variant-manifest.json` when the project has one, per `.claude/skills/_shared/subroutines/validation/build-check.md`, otherwise the keys of `src/offers/<slug>/variants.ts`, and say which one the fixture has). The disclaimer and privacy routes are never sources. The plan names the redirect writes for the target.
2. `applyOfferEnd(plan, api, receipt, deps): Promise<EndOfferReceipt>` writes `end-offer-receipt-v1` (`{offer_slug, target, steps: [{name, status, ids, at}]}`) atomically after each step, in this order: `ads_confirmed`, `list_entries` (published entries of the offer collection), `redirects`, `unpublish`, `hide_collection`, `read_back`. `redirects`: `on_site` and `gone` go through `api.createRedirect` with `type 301` plus destination (on_site) or `type 410` and no destination (gone), `groupName: "offer-end-<slug>"`, one per source. `off_site` goes through `deps.writeWorkerTable` plus `deps.joinDeploy` (N6, `EndOfferDeps = {joinDeploy, writeWorkerTable}`), the worker table written in the shape `.claude/skills/dev-build-astro/kit/emdash/worker-redirects.ts` reads (`WorkerRedirectTable`, `matchWorkerRedirect`). `unpublish` calls `api.unpublish` for every published entry. `hide_collection` calls `api.updateCollection(slug, {hidden: true})`. `read_back` requires each entry to read back as a draft and the collection to still be listed. Every redirect write completes before the first unpublish call. The three-parameter call (`deps` omitted) stays valid for `on_site` and `gone`.
3. Without `--confirm-ads-stopped` the CLI and `applyOfferEnd` throw `ADS_NOT_CONFIRMED` before any request. The agent doc `subroutines/end-offer/end-offer.md` already says the operator confirms first.
4. A stopped run resumes from the receipt: done steps are not repeated, no second redirect is created, and every done step's ids are read back first. A missing id throws a named error and creates nothing (use the same pattern as `RECEIPT_DRIFT` in `add-offer.ts`, reuse its helpers if they fit, do not edit that file because U5 owns it).
5. `endedChecks` runs only after `unpublish` and writes `ended-checks.json`: each source path answers the chosen end (`on_site`: 301 to the path, `off_site`: the worker table matches and the real kit worker answers the redirect (see criterion 7), `gone`: 410), the disclaimer and privacy routes still return 200, the sitemap no longer lists `/<slug>` or its variants, and the hub's other served routes still match their earlier `captureSite` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`). Poll up to 60 s per route.
6. CLI: `bun end-offer.ts --project <p> --workspace <w> --offer <slug> --site-url <url> --evidence-dir <dir> --target <on_site:/path|off_site:https://url|gone> --confirm-ads-stopped`. It writes `end-offer-receipt.json` and `ended-checks.json` into the evidence dir. Token via `resolveSecret("EMDASH_TOKEN")`, `createEmDashApi`, never printed. A bad `--target` value throws a named error. Use `CodedError` from `lib/offer-content.ts`.
7. Off-site proof runs the real kit `worker.ts` under pinned workerd with the `worker-response.test.ts` pattern (lesson 2026-09-30 worker-redirect-runtime-parity, `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`). `astro dev` does not run the custom Worker, so the dev server cannot prove the `off_site` redirect.
8. Tests in `test/end-offer.test.ts` (new), real EmDash from `test/helpers/offer-hub.ts` (read-only for you, plan I7, I8). Put harness helpers in the new file `test/helpers/offer-hub-end.ts`. Fixture: the hub's `spring-sale` offer (launched, with real routes) with a second variant added by your test's own fixture overlay, so the ended offer has two real variants. Run once for each target (`on_site`, `off_site`, `gone`). Each test fails for one named reason: each variant path answers the chosen end; the redirect exists before the first unpublish call (inspect the request order through a counting proxy in front of the real server); the request log holds no DELETE; each unpublished entry reads back by id as a draft; `GET /schema/collections` still lists the hidden collection; a stopped run resumes with no second redirect; the disclaimer and privacy routes still return 200; the sitemap no longer lists `/<slug>` or its variants; the hub's other routes match their earlier `captureSite`; `ADS_NOT_CONFIRMED` sends zero requests. Timeout 900 s per test.

## 3. Read-first list
- `.claude/skills/dev-build-emdash/scripts/lib/emdash-api.ts`, `scripts/add-offer.ts` (receipt helpers, `createHubApi`, `cliMain`, read-only), `scripts/lib/offer-content.ts` (`CodedError`), `test/helpers/offer-hub.ts`, `test/add-offer.test.ts`.
- `.claude/skills/dev-build-astro/kit/emdash/worker-redirects.ts`, `pattern-emdash-worker.ts`, `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`, `schema-slug.ts`, `local-dev.ts`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`, and how `deploy-core.ts` join prep is invoked (lines 1548-1660, read-only) so `deps.joinDeploy` can be given the real function in the CLI.
- `.claude/skills/dev-build-emdash/subroutines/end-offer/end-offer.md` (the doc for your CLI).
- `plan.md` D13, D15, N6, I7-I9. `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
New `.claude/skills/dev-build-emdash/scripts/end-offer.ts` exporting `planOfferEnd`, `applyOfferEnd`, `endedChecks`, the types `EndTarget`, `OfferEndPlan`, `EndOfferReceipt`, `EndOfferDeps`, and the CLI. New `test/end-offer.test.ts` and `test/helpers/offer-hub-end.ts`.
Owned paths: those three. Shared test resource: your own local EmDash per test (own copy, own port). U5 edits `scripts/add-offer.ts` beside you: do not edit it. If you need something from it, import what is exported now.
For the CLI's real `deps.joinDeploy`, call the same join deploy script `dev-cf-workers-deploy` already provides (the one join prep and bring_up use). If the tests cannot exercise it locally, the CLI wires the real function and the test passes a recorded-call double that asserts it is invoked after the worker table is written. State this in your report.

## 5. Do-not, reasons and exceptions
- Do not send any DELETE and do not add delete-shaped methods. Reason: no data is deleted by this leaf. Exception: none. Test setup removals go through the site's own admin API, not `EmDashApi`.
- Do not edit `emdash-api.ts`, `add-offer.ts`, `offer-content.ts`, `offer-routes.ts`, `test/helpers/offer-hub.ts`, `test/add-offer.test.ts` or any `dev-cf-workers-deploy` or kit file. Reason: other units depend on their shape. Exception: a real defect proven with a failing test, reported, smallest fix, no interface change.
- Do not add retries or fallbacks. A failed call stops the run with full context. Exception: the 60 s route polling in `endedChecks`.
- Do not deploy, push or touch any remote.
- Never open, print, append to or write `.env` or `.env.*`. Fixtures use the dev-bypass token.
- Use `$TMPDIR` and delete leftovers. Stop every dev server and workerd process you start.
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.
Reasons and exceptions above stay attached to each exclusion.

## 6. Ordered steps
1. Pure `planOfferEnd` tests first (red), then the plan code.
2. `applyOfferEnd` with `on_site` and `gone` against the real hub, then resume, then `ADS_NOT_CONFIRMED`.
3. `off_site` with the worker table under workerd.
4. `endedChecks`, CLI.
5. Run changed tests. Run each real-server file once.
Advisory size: 3 files, under 100 turns.

## 7. Commands
`bun install --frozen-lockfile` first. Then:
`bun test ./.claude/skills/dev-build-emdash/test/end-offer.test.ts --timeout 900000`
`bun test ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/unit --timeout 900000`
`AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`
Strict typecheck on your new TypeScript files with the `skills:typecheck` flags in `package.json`. Record wall time of each real-server run.

## 8. Done-when, evidence and report
Every criterion proven, pasted output. Commit only your chunk with a plain message, no co-author or attribution line, and return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands, results, wall time>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
