# Plan: satellite-body-routes

Source: `brief.md` + `design.md` in this folder. The design's taken fork decisions are binding; brief wording loses where they differ.

## Read first

- `write-satellite-content/scripts/content-weaver-contract.ts` — `bodyLinks`, `scanPageLinks`, `assertPageLinks` (outbound rules), `targetPath`-style host parsing.
- `write-satellite-content/scripts/assemble-page.ts` — `assemble()` findings loop; `siteRoot`/`contentDir` derivation; `EMPTY_GEOGRAPHY`; `urlParagraph`.
- `write-satellite-content/scripts/verify-network.ts` — `loadSite` (sitemap load), `checkPage` (hub-child check outside the stale-generation gate, `add(buckets, site, slug, code, detail)`), `pageBriefInputsFor`, `briefFieldsFor`, `repairBrief`.
- `write-satellite-content/scripts/finding-records.ts` — `FINDING_RECORDS`, `RepairableCode`, `EmittedCode`, `ITEM_KIND`.
- `write-satellite-content/scripts/page-brief.ts` — `pageBrief()`; the one construction for prep and repair briefs.
- `write-satellite-content/data/page-brief.schema.json` — `additionalProperties: false`; new field must be optional.
- `test-audit-satellite-network/scripts/link-payload-core.ts` — `evaluateSiteReachability`, `normalizedRoutePath`.
- `arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` — `loadSitemap` (schema + invariant stop, `ArtifactLoadStop`).
- `arch-differentiate-satellite-anatomy/data/sitemap.schema.json` — `url_path` pattern forbids trailing slashes and `.html`; sitemap routes are always the canonical no-fold form.
- Tests: `test/assemble-page.test.ts` (`makeSite`, `baseBrief`, `seedClean`, `writeDraft`, `judgmentsFor`, `assemble` in-process runner), `test/verify-network.test.ts` (`makeRepo`, `writeSitemap`, `writePage`, `writeEvidence`, `writeWeaveManifest`, `writeChrome`, `writeLedger`, `writeGateHandoff`, `runVerify`, `readRepairs`), `test/prepare-briefs.test.ts` (`makeRepo`, `writeBaselineNetwork` prep path, `runPrep`), `test/writer-contract-context.test.ts` (`buildContext` byte-stability describe), `test-audit-satellite-network/test/link-payload-core.test.ts`, `test-audit-satellite-network/test/run-fixtures.ts` (reachability `captureCase`s).
- `learnings/LESSONS.md` — 2026-09-29 last-leaf-integration (run the real boundary), 2026-09-13 bun-test `./` prefix (all runners already use `./`), 2026-10-05 leaf-worktree-needs-bun-install (`bun install --frozen-lockfile --backend=copyfile` before any test run).

## Decisions

D1 — Membership function in `content-weaver-contract.ts`: `export function linkRouteFindings(ownRoute: string, routes: string[], body: string): { target: string; suggested_route: string | null }[]`. It scans `bodyLinks(body)`; for each non-image link whose `target_url` has no URL scheme (`!/^[a-zA-Z][a-zA-Z0-9+.-]*:/`), it resolves the target against `https://x.invalid` + `ownRoute` and checks `target.pathname` for exact membership in `routes`. `ownRoute` is the page's normalized `url_path` (non-root trailing slash stripped) resolved to `''` as `/`; a missing route resolves `ownRoute` to `/`, so fragment-only links on an unrecorded page pass. Protocol-relative `//h/p` resolves to a foreign host and is refused; `mailto:`/`tel:`/`javascript:` carry a scheme and are out of scope; absolute `http(s)` keep `OUTBOUND_LINK_UNPLANNED`. Query and fragment survive resolution and are never compared. A target `URL.canParse` rejects still enters as `target` with no suggestion (refused).
  - Suggestion: exactly one `routes` entry after folding both sides identically — lowercase, strip one non-root trailing `/`, strip `/index.html` then `.html`. The fold names the suggestion only; membership stays byte-exact. Two folding matches or zero give `suggested_route: null`.

D2 — New emitted code: `link_target_not_route`, kind `links`. `FINDING_RECORDS` remedy: rewrite the link to copy the repair brief's `routes` `url_path` exactly — no added trailing slash — or remove the link when no route belongs in the page. Assembly emits `addFinding('link_target_not_route', urlParagraph(finalParas, target), target + (suggestion ? ' -> ' + suggestion : ''))`; verify emits `add(buckets, site, slug, 'link_target_not_route', same detail)`.

D3 — `assemble-page.ts`: after `siteRoot` is derived, `existsSync(join(siteRoot,'03-ia','sitemap.json')) ? loadSitemap(...) : null`. The route set is `sitemap.pages.map(p => p.url_path)`. `ownRoute` = `brief.url_path` normalized (non-root trailing `/` stripped; `/` kept). The call sits inside the findings loop after the swap/ranked-list block and before the `emitFindings()` barrier that precedes the anchor-judgment pass — the batch writer repairs in-session before judgments are final. A missing sitemap contributes no route set and skips the check (fixtures without `03-ia` are unaffected); a present sitemap halts through `loadSitemap`'s own stop.

D4 — `verify-network.ts`: inside `checkPage`, beside the hub-child check and outside the `staleGen` gate, run the same function over `doc.body`. Routes = `site.sitemap.pages.map(p => p.url_path)`; `ownRoute` = `sitemapPage?.url_path ?? doc.frontmatter.url_path` normalized. This is the path that carries the fix to a built network after `framework:update` (criterion 4) — `site.sitemap` is already loaded by `loadSite`.

D5 — `page-brief.schema.json`: optional `routes` field, `type: 'array'`, items `{slug, title, url_path}` all minLength 1 strings, `additionalProperties: false` per item, not required — old briefs validate (criterion 3). `pageBrief()` emits `routes: inputs.sitemap.pages.map(p => ({slug: p.slug, title: p.display_title, url_path: p.url_path}))` for every brief it builds (prep, repair, and dilutor_choice briefs — the field is writer guidance, uniformly present).

D6 — Audit reachability (`link-payload-core.ts`): `normalizedRoutePath` keeps folding `htmlByRoute` keys, the BFS walk and sitemap exemptions unchanged. The recorded `reached` set already stores raw `target.pathname`; stop folding it — `unreached` compares `normalizedRoutePath(page.url_path)` directly against raw `reached` (drop `.map(normalizedRoutePath)` from `reachedRoutes`; the `reachedRoutes` variable disappears). `/contact/` now counts as reached only `/contact/` — never `/contact` — while `/contact/index.html` stays folded inside `reached` membership the same way `/contact/` does (design says only the trailing-slash fold on link targets is removed; `/index.html` fold removal is a separate concern — no: the design says "Only link targets stop being folded". A link to `/contact/index.html` must also not reach `/contact` — the exact-membership rule. `reached` raw means `/contact/index.html` records `/contact/index.html` ≠ `/contact`, unreached. Correct under the design: only the htmlByRoute projection keeps folding.)

D7 — Instruction text (one line, identical in every file): `Link to a site page only by copying a url_path from the brief's routes list exactly — no added trailing slash, no different spelling.` Files: all 15 `subroutines/targeted/page-kind-*.md` (each appended to the link duty block), `subroutines/targeted/repair-links.md`, `subroutines/shared/repair-page-procedure.md`. Not `kit/quickref.md` — quickref is kit, and editing it would falsify the byte-for-byte base-context pin in `writer-contract-context.test.ts` for every routed context. The `article batch` case in that describe is itself a writer context and changes — it moves out of the byte-compare case list.

D8 — `run-fixtures.ts` defect: the `keeps path spellings equivalent` captureCase encodes `href="/contact/"` reaching `/contact`, which is exactly the bug being removed. The fixture link becomes `/contact`; expectations stay. Fixture-network page bodies and rendered dist hrefs under `test/fixture-network/` use canonical routes only — `test:satellite-fixture-network` passes unchanged.

D9 — Baseline snapshots regenerated by implementation: `test/fixtures/page-brief-baseline/<site>/` and `test/fixtures/content-run-baseline/` (both pin prep brief bytes; `routes` is a new field). The baseline tests stay green at test-commit time (code unchanged); implementation regenerates them and the suite re-verifies.

D10 — Serial-solo check: units U1–U4. U2 reads the contract function and the repair-brief field U1 lands, so it follows U1. U3 and U4 own disjoint paths. Waves: [U1, U3, U4] then [U2]. Implementer: subagents per `implement:` config.

## Open for the plan — resolved

- The code's name and verify bucket → `link_target_not_route`, `links` (D2).
- Whether the existing audit and fixture-network fixtures still pass unchanged → the run-fixtures `/contact/` case is a fixture defect (D8); everything else passes (D6, D8).

## Needed interfaces

- `linkRouteFindings(ownRoute, routes, body)` → finding rows (D1), exported from `content-weaver-contract.ts`; called by `assemble()` and `checkPage`.
- `Sitemap.pages[].url_path` / `loadSitemap` — the route record (D3, D4).
- `pageBrief` routes emission — `sitemap.pages[].display_title` for `title` (D5).

## Waves and owned paths

### Wave 1

- U1 — assembly membership + brief routes:
  - `write-satellite-content/scripts/content-weaver-contract.ts` (`linkRouteFindings` + the outdated "relative targets are internal links" comment in `assertPageLinks`).
  - `write-satellite-content/scripts/assemble-page.ts` (sitemap load + call).
  - `write-satellite-content/scripts/finding-records.ts` (`link_target_not_route` record).
  - `write-satellite-content/scripts/page-brief.ts` (`routes` emission).
  - `write-satellite-content/data/page-brief.schema.json` (optional `routes`).
  - `write-satellite-content/scripts/prepare-briefs.ts` (no change needed — routes flow through `pageBrief`; touches nothing).
  - Test updates: `test/assemble-page.test.ts` (new link-route describe + `writeSitemap` helper), `test/prepare-briefs.test.ts` (criterion-5 routes assertions).
  - Regenerates `test/fixtures/page-brief-baseline/` + `test/fixtures/content-run-baseline/` after product code.
- U3 — audit fold removal:
  - `test-audit-satellite-network/scripts/link-payload-core.ts`.
  - `test-audit-satellite-network/test/link-payload-core.test.ts` (criterion-6 cases), `test-audit-satellite-network/test/run-fixtures.ts` (D8 fixture fix).
- U4 — instruction surfaces:
  - `write-satellite-content/subroutines/targeted/page-kind-{home,service,service_city,about,contact,blog_post,topn_list,provider_review,comparison,article,topic_hub,question_detail,topic_cluster,geo_cluster,thank_you}.md`.
  - `write-satellite-content/subroutines/targeted/repair-links.md`, `subroutines/shared/repair-page-procedure.md`.
  - `test/writer-contract-context.test.ts` (article-batch case moved out of byte-compare).

### Wave 2

- U2 — verify pass call site + criterion-4/5-repair test:
  - `write-satellite-content/scripts/verify-network.ts` (checkPage call).
  - `test/verify-network.test.ts` (criterion-4 describe + routes assertion in a repair brief).

Needs first: U1's `linkRouteFindings` export and the `routes` schema field.

## Criterion ↔ proof mapping

| # | Done-criterion | Observation proof | Command | Size | Rerun trigger | Condition checks (decision, case, demo) |
|---|---|---|---|---|---|---|
| 1 | `/contact/` → finding naming `/contact/` and `/contact`; `/contact` → no finding | `ASSEMBLY_FINDING links <slug> paragraph-N link_target_not_route: /contact/ -> /contact`; clean body → `ASSEMBLY_OK`, zero `link_target_not_route` | `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` (planned: `akrogon run-check --name criterion-1-2-3`) | seconds | any change to `linkRouteFindings`, `assemble-page.ts`, finding-records | Fold-decides-validity: case `/contact/` naturally red (no check exists). Refuse-all-schemeless violation: `/contact` case red under T1 temp impl |
| 2 | refuse `/pricing`, `/404`, `//other.example/contact`; pass `/contact?x=1#form`, `#section`, `mailto:`, `tel:`, own route, `#section` with trailing-slash `url_path` | per-case assembly exit + finding lines | same test file + run-check | seconds | same | Refuse cases naturally red (no code). Pass cases: T1 (refuse every schemeless) turns them red — demonstrates the case catches refusal; query/frag `#section`/`mailto:`/`tel:`/own-route/slashed-`url_path` each asserted. E4 (routes required in schema) for the validate leg of criterion 3 |
| 3 | brief without `routes` validates + assembles; membership still refuses `/contact/` | ajv `validateBriefSchema` true on a `routes`-less brief + assembly output | same file + run-check | seconds | schema or brief construction change | natural red = no sitemap fixture needed for validate leg? Refusal leg naturally red (no check). Violation demo: schema requiring `routes` (E4) turns validate red |
| 4 | verify emits `link_target_not_route` naming `/contact` for a built page holding `/contact/` | repairs entry `site-1/<slug>` items contain `link_target_not_route: /contact/ -> /contact` | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` (`akrogon run-check --name criterion-4-5-repair`) | seconds–minutes | `checkPage`, `linkRouteFindings`, emitted-code plumbing | naturally red (no check in checkPage); T1 contract impl also shows it emitting for every internal link — the same demo proves refuse-sensitivity |
| 5 | `page-brief.ts` briefs (first write + repair) list every sitemap route `{slug,title,url_path}` | `JSON.parse` brief `routes` deep-equals sitemap pages in a prep run and a repair run | `prepare-briefs.test.ts` + `verify-network.test.ts` via the two run-checks above | seconds | `pageBrief`, sitemap shape | natural red (field absent). Violation demo: `pageBrief` emitting `routes: []`/omitting the last entry turns the equality red (E4 variant on the constructor) |
| 6 | reachability reports `/contact` unreached when only link is `/contact/`; reports nothing when link is `/contact` | `evaluateSiteReachability` `unreached` | `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts` (`akrogon run-check --name criterion-6`); suite `bun run test:audit-satellite-network` | seconds | `normalizedRoutePath`, reached-set comparison, `reached` insertion | `/contact/`→unreached naturally red (today's fold). `/contact`→reached: temporary edit dropping `reached.add(targetRoute)`/queue push turns it red — the recorded-reachability leg, then discard |
| 7 | writer and repair subroutines state the copy-exact rule | implementation report quotes each changed line; `writer-contract-context.test.ts` extended asserts the rule lands in writer/repair contexts | `bun test --isolate ./.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` + report quoting in review | seconds | subroutine text or context-build selection | no own test needed; the context test asserts the line reaches a page-kind + repair context once |

No `merge_checks` or whole-suite requirements beyond the brief's own `bun run test:satellite-content` / `bun run test:audit-satellite-network` proofs and the configured `checks.cheap` gate.

## Test edits at plan.synthesis

- `test/assemble-page.test.ts` — `writeSitemap(fx)` writes a minimal `03-ia/sitemap.json` under `siteRoot` with routes `/`, `/frozen-pipes`… plus `/contact`; new describe covering criteria 1–3 refusal/pass matrix (natural red for refuses, T1 for passes).
- `test/verify-network.test.ts` — criterion-4 fixture (page body with `[x](/contact/)`, sitemap carrying `/contact`, `runVerify` asserts `link_target_not_route` in repairs items) + repair-brief `routes` assertion (criterion 5 repair leg). Test-Change trailer.
- `test/prepare-briefs.test.ts` — criterion-5 first-write assertion: `brief.routes` deep-equals `sitemap.pages` projection inside an existing prep run. Test-Change trailer.
- `test-audit-satellite-network/test/link-payload-core.test.ts` — criterion-6 describe (reachability `/contact/` vs `/contact`).
- `test-audit-satellite-network/test/run-fixtures.ts` — D8 fixture correction (`/contact/` → `/contact` in the spellings case). Test-Change trailer.
- `test/writer-contract-context.test.ts` — criterion-7 surface: assert the rule line in the 15 page-kind + 2 repair files, and move the `article batch` case out of the byte-compare list (that context changes by design). Test-Change trailer.

## Temporary-edit demos (each discarded before the test commit; red output recorded)

- T1 — membership implemented as "refuse every schemeless target": red across every pass case (criteria 1-pass, 2-pass legs, 3-refusal-independence leg stays red).
- T2 — no longer needed: `/contact/`→unreached is red on today's base (the fold is the shipped defect); `/contact`→reached red under "never record `targetRoute`".
- E4 — `pageBrief` emitting no `routes` (natural, no edit needed) + a routes-dropping variant (e.g. omit last entry) shows the deep-equal catches a wrong list.
- Schema `required: routes` shows criterion-3's validate leg failing.

## Implementation notes

- 2026-11-12: The membership set is `routes ∪ {ownRoute}` — a fragment-only link on a page whose route is absent from the sitemap must still resolve to itself (design Q1: a fragment-only target resolves to the page itself). This keeps `/404`, `/sitemap.xml` and asset paths refused with no special case.
- 2026-11-12: `linkRouteFindings` returns `{target, suggested_route}`; the `target -> route` detail string is composed at the two call sites. Call sites normalize `ownRoute` (strip one non-root trailing `/`; absent → `/`).
- 2026-11-12: The byte-baseline fixtures `test/fixtures/page-brief-baseline/` and `test/fixtures/content-run-baseline/` hold pre-`routes` bytes and red once `pageBrief` emits `routes`. A re-records them after the leaf code lands — the brief `routes` field is the plan's own outcome, cited in each `Test-Change:` trailer — using a throwaway copy of `prepare-briefs.test.ts` with the recording branch restored (the committed test must not re-record; the copy leaves the tree).

## Notes for review

- `siteRoots` route set includes `noindex` and every `page_kind` — a sitemap route is a valid target regardless of index or kind.
- `//other.example/contact` refuses with a `-> /contact` suggestion (pathname folds to the route); suggestion remains advisory, never validity.
- `/sitemap.xml`, asset paths and `?`-only targets on a page whose route is `/` resolve `/` — membership holds; `/sitemap.xml` refuses (no route).
- `ownRoute` normalization mirrors `assemble-page.ts`'s frontmatter `url_path` rule (non-root trailing `/` stripped); verify uses the sitemap row first so a stale brief spelling never masks the check.
- The `relative targets are internal links` comment in `assertPageLinks` is updated: internal links are now route-checked.
