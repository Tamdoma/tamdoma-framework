# Implementation report: earned-rank

## Summary

Delegated run, 3 waves, 6 units. Leaf branch `earned-rank`, base `09e80803763418b4852c06ad7fbd353df3fb4a66` (main), head `f362052f7a35614abc8323845d8768d564013512`. All done-criteria green; `akrogon verify` green on head.

## Changed files and reasons

| File | Reason |
|---|---|
| `.claude/skills/arch-discover-providers/scripts/build-providers.ts` | D1: deleted `order[0]`-client + strictly-best checks in `validateProviders`, strictly-first halts in `rankGeography`/`rankWithOverride`; kept `CLIENT_NOT_RANKABLE` for missing/null client value and missing override evidence |
| `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` | D2: `loadProviderOrder` drops `order[0]` + strictly-best checks; all others verbatim |
| `.claude/skills/_shared/libraries/ranked-list.ts` | D4: `firstRankedListItem` → `rankedListItems` returning all `<li>`s (`[]` absent) |
| `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` | D8: rank placement keyed to `k = providers.indexOf(anchor_text)+1` on the `rank_topn_slug` sitemap row; `ClientLinkSitemapPage.providers` |
| `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` | D8: `SitemapDocument` pages gain `providers?: string[]` |
| `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` | D2/D5: dossier `order[0]`/strictly-best dropped; `assertPageLinks` item-k rule via `opts.clientName`; `ReviewPageContext.client_name` |
| `.claude/skills/write-satellite-content/scripts/assemble-page.ts` | D6: `rankedListItems` prefix/numbering/item checks on every `topn_list` page with `provider_context`; item-k + `stops_before_client` on the planned page; `Brief.client_name` |
| `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` | D7: `SiteInputs.clientName`; `client_name` emitted iff `provider_context` non-null |
| `.claude/skills/write-satellite-content/data/page-brief.schema.json` | D7: optional `client_name` (minLength 1) |
| `.claude/skills/write-satellite-content/scripts/verify-network.ts` | D7/D6: six `ranked_list_*` codes → `links` repair kind; dossier `client.name` into review ctx + `assertClaimBindings` |
| 7 prose files (U5) | D10: rank-item rule, ranked-list part, repair finding texts, audit check wording |
| 5 skill-doc files (U6) | D10: client-first claims removed from discover-providers + anatomy docs |

## Worker waves

- Wave 1: U1 `f840aa8da6` (build-providers), U2 `0c5ce5464d` (generate-sitemap), U4 `093430d7d9` (ranked-list + link-payload + audit-core) — concurrent, clean cherry-picks.
- Wave 2: U3 `ed081e3a54` (content-weaver, assemble, prepare-briefs, schema, verify-network).
- Wave 3: U5 `1228c28e3b` (writer/repair/audit prose), U6 `f362052f7a` (skill docs).

## Test corrections by A (exceptions)

- `23f2d68873`: worker M1/M2 mismatch upheld — my two expectations were inconsistent with committed fixtures (Austin has 12 providers, so 4.4 lands rank ~6; `operator-ranking-losing` Denver legitimately ranks Acme first). Corrected with `Test-Change:` trailers citing fixture contents.
- `c02ad44009`: 4.75 lands rank 2, not 3 (4.8 > 4.75 > 4.7); corrected to 4.65.

## Proof (all on head `f362052f7a` unless noted)

| Criterion | Command | Result |
|---|---|---|
| 1 build/validate | `bun test --isolate ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` | 37 pass 0 fail; `check build-providers: 0` |
| 2a sitemap | `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` | pass line; `check sitemap-provider-pipeline: 0` |
| 2b dossier | `bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` | 63 pass 0 fail; `check weaver-contract: 0` |
| 3 assemble | `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | 88 pass 0 fail; `check assemble-page: 0` |
| 3 verify | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | 112 pass 0 fail; `check verify-network: 0` |
| 3 briefs | `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` | 41 pass 0 fail; `check prepare-briefs: 0` |
| 4 audit | `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` | all client-link cases pass; `check audit-client-link: 0` |
| 4 save | `bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts` | 17 pass 0 fail; `check check-site-design: 0` |
| 5 prose | `prose-grep` + `skill-doc-grep` run-checks | both 0 |
| checks | `akrogon verify` | `verify leaf f362052f7a...: green` |

## Deviations and limitations (from worker reports, accepted)

- L1: `runReviewPageChecks` and assemble's ranked-list block default an absent `client_name` to `order[0]` for back-compat with synthetic contexts and stale briefs; `assertClaimBindings` keeps k=0 for absent `clientName`. Production paths always supply the name (verify: dossier; assemble: prep-written brief). Verify is the downstream guard for a stale brief.
- L2: `ITEM_KIND` had no existing `ranked_list_*` entries; all six were added fresh as `links`.
- L3 (planned): verify does not rerun the D6 prefix check — assembly remains its only owner.
- `stops_before_client` fires only when a client link is planned (planned-page item-k leg).
- Audit rank keyed on `anchor_text` == client name; a non-branded planned anchor on a rank site fails closed `position_mismatch` (planned limitation).
- `fixture-ctx.ts` `plannedLinkBlock` unchanged — frozen dossiers are client-first today; a non-first frozen fixture would need the sentinel moved to its earned item.
- `criterion 4a` (display-title test) failed during planning on missing `yaml` dep — environment, fixed by `bun install`; green on head.

## Base / head

- Base: `09e80803763418b4852c06ad7fbd353df3fb4a66`
- Head: `f362052f7a35614abc8323845d8768d564013512`
- No refresh moved the branch during implement (origin/main unchanged).

## 2026-11-03 check.fix (slot A)

Both reviews fixed the same defect (A-F1/B-F1): `ranked_list_section_missing` and `ranked_list_stops_before_client` were gated on `effectiveLink`, so an unlinked top-N page shipped with no ranked list and a link-refused planned page shipped a run stopping before the client. B handed the full combined Fix to A because correcting the existing non-planned-page expectation is A-reserved.

Repairs:
- `adde0fa160` test commit (red on the review head — `check fix-f1-red: 1`, 87 pass / 2 fail, exactly the two changed expectations): rewrote "a non-planned top-N page gets no ranked-list finding" into `ranked_list_section_missing` exit-1 case; added the refused-client-link short-run case asserting `ranked_list_stops_before_client`; gave the six pre-change listless topn bodies the `## ... ranked list` heading criterion 3 now requires (each names its brief's provider order); extended `seed` with `draftOpts` for the draft refusal.
- `f2f8c2b146` product fix: dropped the `effectiveLink !== undefined` conditions on `ranked_list_section_missing` and `ranked_list_stops_before_client`; the anchor check keeps `injectionRefusal === null`.

Evidence: `check fix-f1-red: 1` → `check fix-f1-green: 0` (89/89 assemble-page); `check fix-f1-adjacent: 0` (175/175 verify-network + content-weaver-contract, adjacent surfaces unchanged).

Head after repair: `f2f8c2b146` (product) on `adde0fa160` (test) on `f362052f7a` (reviewed head).

## 2026-11-03 check.fix round 2 (slot A)

B's merge attempt `a8efe117-4941-4f90-b4e0-4f868a600cae` ran `akrogon verify --attempt` on rebased head `8e97280b1c` (rebase target `ee062efeeb`, origin/main) and came back red: `test:satellite-content` failed 10 tests in two files.

Repairs:
- `70815ee7bc` (F2): removed the obsolete `item 1 links only to the planned client URL` / `never contain a link` prose assertions in `cross-site-copy-rule.test.ts` — they expect text the earned-rank rewrite deliberately changed (brief criteria 3 and 5). No replacement wording gate; unrelated citation checks preserved. Green: `check merge-f2-red: 0` (8/8).
- `d9519ff4b7` (F3): reconciled the checked-in readable-outbound top-N fixture — it had no ranked-list heading and printed Desert Peak Mechanical third while its own dossier orders Saguaro Climate Care third. Added the `## Tucson providers ranked list` section, corrected item 3 to Saguaro with its dossier values plus a profile `Source:` line, added the two Saguaro bindings and anchor judgment, and rebound `anchor_judgments_body_sha256` to the recomputed final body. The `rank-item-link` mutation targets the new item 3. All citation/link/stale-hash regression assertions preserved. Green: `check merge-f3-red: 0` (10/10).

Adjacent proof: `check merge-fix-adjacent: 0` (87/87 assemble-page on the rebased head).

Head after repairs: `d9519ff4b7` on `70815ee7bc` on rejected head `8e97280b1c`.
