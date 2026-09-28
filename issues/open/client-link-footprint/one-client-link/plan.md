# Plan: one-client-link

Direct synthesis (debate: no). Source: `brief.md` + `design.md` + live tree at
`issues/worktrees/one-client-link`. Design wins on conflict; conflicts noted inline.

## Read-first

- `docs/reference-index.md` → `.claude/skills/AREA.md`
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`
  (`assertValidSatelliteConfig`, `SATELLITE_CONFIG_SCHEMA_MISMATCH`)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts`
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`RENDERER_VERSION`)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  (`checkLinkPayload`, `checkQaLinkPlan`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-rules.ts`
- `learnings/LESSONS.md` (2026-09-27 grep self-match, 2026-09-26 doc-gate second
  claim, 2026-09-13 `bun test ./` prefix, 2026-09-13 leaf artifacts in
  authoritative checkout)

## Interface contracts

- I1 0.2.0 link plan (new file `arch-plan-satellite-network/schemas/link-plan.schema.json`):
  `schema_version: "0.2.0"`, `site_id`, `mode`, `generated_at`, `client_url`,
  `site_placement: "footer" | "rank" | "home"`,
  `rank_topn_slug` (required iff `rank`, via if/then),
  `total_pages`, `anchor_summary` (sums to drawn site-link count, always 1),
  `pages[]` with `slug`, `page_kind`, optional `client_link`
  (`url`, `anchor_type`, `anchor_text`, `position`, `body_link_planning?`),
  `cross_links: []`. No `qa_client_cta`.
- I2 Placement rules: review sites → `rank`; `ceil(sites/5)` non-review sites →
  `footer` via `hashOrder` over site ids; rest → `home`. Footer pages all carry
  the identical `position: footer` link; rank carries one `position: body` branded
  link on `rank_topn_slug`; home carries one `position: body` link on the homepage
  slug. Appended pages carry no `client_link`.
- I3 Brief `client_link` optional; present only for body links (home homepage,
  rank top-N page). Footer-site briefs carry none; the renderer reads the plan.
- I4 Evidence draft gains optional `client_anchor_text` (writer-phrased partial
  text, home pages only). Assembly emits it, manifest/evidence record the emitted
  text, parity compares against it, the plan file is never rewritten.
- I5 Client-domain match everywhere: link host equals the client host or a
  subdomain of it, repeats included, citations counted.

## Decisions

- D1 Config 0.6.0: `_schema_version` const `0.5.0` → `0.6.0`; delete the whole
  `link_payload_config` property (properties + required) since all three keys go
  and an empty required object carries nothing; delete the one `allOf` if/then
  that requires `qa_client_cta_density`, keep the `local_qa` distribution guards;
  `anchor_distribution` keeps 4 keys with defaults branded `0.6316`,
  partial_match `0.2632`, naked `0.1052`, exact_match `0` (relative 0.6/0.25/0.1
  shares normalized to sum 1.0); `exact_match_anchor_pool` stays required and
  untouched (brief scopes 0.6.0 to the three removals). A 0.5.0 config halts via
  the existing `SATELLITE_CONFIG_SCHEMA_MISMATCH`. Update `PlanConfig` /
  `PlanConfigFull` types, `AuditConfig`, both example configs, workspace README.
- D2 New 0.2.0 schema lives at
  `.claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json`
  (new `schemas/` dir) per I1. The v2 allocator compiles it; the legacy
  `write-network-link-plan/link-plan.schema.json` stays byte-identical (design
  exclusion).
- D3 Placement runs in `network-plan.ts` as a tested pure function:
  `site_type review_or_comparison` → rank; footer set = first `ceil(sites/5)` of
  `hashOrder(nonReviewIds, "|footer-site", seed)` with
  `seed = config.picker_seed ?? config.network_id`; rest home. Fewer non-review
  sites than needed halts `INSUFFICIENT_FOOTER_CANDIDATES`. Rank page =
  first of `hashOrder(topnSlugs, "|rank-topn", siteSeed)`; no `topn_list` page
  halts `RANK_TOPN_PAGE_MISSING`; home site without a `home` page halts
  `HOME_PAGE_MISSING`. Reuses the existing `hashOrder` so reruns are stable.
- D4 Anchor math: `planned_network_client_link_total` = site count (affected +
  peers, 1 each); peers read `anchor_summary` from their 0.2.0 files. Desired
  counts via the existing `largestRemainder`; assignment honors rank→branded,
  footer→branded|naked, partial only on home; order rank, then partial→home,
  then footer, then remainder to home; deterministic ties via `hashOrder`.
  Anything unplaceable (any `exact_match > 0`, partial with no home site)
  halts `ANCHOR_MIX_UNPLACEABLE` with needed and available counts.
- D5 Allocator rewrite: `link-allocator.ts` validates against the 0.2.0 schema,
  `LinkPlanPage.client_link` optional, delete `placementsFor`, `LinkPayloadConfig`
  and all QA logic; per-site emission takes `(placement, anchorType, rankSlug?,
  homeSlug?)`. Dilutor logic untouched; extract `allocateDilutors(...)` so
  appended pages still get dilutors with no client link (the second full
  `allocateSiteLinks` call for appended pages is deleted).
- D6 Briefs: `page-brief.schema.json` drops `client_link` from required;
  `prepare-briefs.ts` maps plan→brief `client_link` only for body links and
  deletes the invented-footer fallback; `verify-network.ts` deletes the three
  invented footer literals (`:443`, `:576`, `:593`) — review checks take written
  body + geography, dilutor-choice builders omit `client_link`.
- D7 Writer optionality: contract `LinkPlanPage.client_link` optional;
  `injectClientLink` no-ops (`{body, refusal: null}`) when absent;
  `clientLinkSource` requires a present link; both parity assertions skip
  link-less pages; delete the `QA_BODY_LINK_PLAN_VIOLATION` throws. New shared
  helper `effectiveClientAnchor(link, draftText?)`: partial_match + draft
  `client_anchor_text` present → draft text, else planned text. Assembly resolves
  it, records emitted text in the manifest entry, omits the client entry when
  absent/refused, never appends `<footer>`. Finalize records emitted text from
  assembly output, never the planning suggestion. Batch SKILL literal command
  updated for optional link + draft override.
- D8 Rank marker: `page-kind-topn_list.md` moves `body_link_host` to the
  `ranked-list` section; the writer emits `[[BODY_LINK_HOST]]` as the first
  numbered entry in place of the client name; existing sentinel replacement
  produces the branded link. Assembly `no_natural_host` finding stays; verify
  maps a rank page with no client-domain link (or a recorded `no_natural_host`
  on it) to a hard `links` finding, never an explained refusal.
- D9 Renderer: `RENDERER_VERSION` `1.0.0` → `1.1.0`; current `site-dist.ts`
  emits a footer client link only when `site_placement` is `footer`, using the
  planned URL + planned anchor text (hostname derivation deleted);
  `render-page.ts` deletes `extractAuthoredFooter` + `AUTHORED_*` regexes (any
  authored `<footer>` now fails `RAW_HTML_IN_PAGE`); freeze with
  `freeze-renderer.ts`; `renderers/1.0.0` stays byte-identical (checked via git).
- D10 Verify + audit: pre-build authored checks per I5 — home: exactly one
  client-domain link in homepage body, none elsewhere; rank: exactly one on the
  planned top-N page, none elsewhere; footer: none anywhere authored.
  Post-build audit over every sitemap route: footer = every route exactly one
  `<a>` inside `<footer>` with planned text; home = homepage route exactly one,
  others none; rank = planned top-N route exactly one inside the first item of
  the numbered `ranked-list` with the client name, others none; failures name
  site + routes. `checkLinkPayload` compares the planned set (per placement)
  against the rendered set (extra links fail, not just missing ones); delete
  `checkQaLinkPlan`, the QA density config, and client-position uses of
  `auditRuleFor` (the `AUDIT_RULES` table stays — `checkLocalQaSchema` still
  uses it for entity placement).
- D11 Anchor allocation doc: brief says the doc "moves", design forbids touching
  legacy `write-network-link-plan`, so design wins — legacy
  `anchor-distribution.md` untouched; new
  `arch-plan-satellite-network/anchor-allocation.md` states the one-link-per-site
  math and v2 references point at it. Recorded as a note for review.
- D12 Shutdown (criterion 7) runs after the `repair-shutdown-deploy` merge:
  extend its delivered reader (`link-resolution.ts`, `shutdown-core.ts` as
  landed) to accept 0.2.0 — resolve every route of footer sites, only the
  planned page of home/rank; a no-link route stays rejected; prove removal on a
  footer, home, and rank fixture plan.
- D13 Tests: new `arch-plan-satellite-network/test/one-client-link-e2e.test.ts`
  runs real plan → briefs → assembly (checked-in fixture bodies stand in for the
  writer) → verify → render → audit on a 6-site network (2 footer, 1 rank,
  3 home). Placement unit tests call the D3 function directly for 1/5/6/10/11
  all-non-review sites (1/1/2/2/3 footer), a partial anchor differing from the
  title, and the too-few halt (direct calls because `package.size` only allows
  5/10/15). Negatives, each a named error: extra body link, client-domain
  citation, home without link, second rank-item link, 0.5.0 config.

## Acceptance criteria

- AC1 (brief 1): 0.6.0 config without the removed keys validates; 0.5.0 halts
  `SATELLITE_CONFIG_SCHEMA_MISMATCH`; 0.2.0 schema exists under
  `arch-plan-satellite-network`; allocator compiles it, not the legacy schema;
  page `client_link` optional.
- AC2 (brief 2): 6-site e2e yields 2 footer / 1 rank / 3 home; footer pages share
  one footer link; rank link is the branded #1 item on the picked top-N page;
  home link is one body link on `/`; appended pages get none; too-few non-review
  halts named; rank `no_natural_host` is a verify failure.
- AC3 (brief 3): quotas count one per site incl. peers; exact_match 0 default
  with normalized branded/partial/naked shares; rank branded, footer
  branded|naked, partial only home with writer text surviving assembly →
  finalize → verify; unplaceable mix halts with needed/available; network total
  equals site count; allocation doc states this.
- AC4 (brief 4): no script invents/requires a client link; link-less pages
  assemble, finalize, and pass parity emitting none; no `<footer>` appended;
  reader prose never places the client link in the footer.
- AC5 (brief 5): frozen 1.1.0 renders footer links only on footer sites from
  planned URL + text; other footers clean; authored-footer extraction gone;
  `renderers/1.0.0` byte-identical.
- AC6 (brief 6): pre-build authored checks and post-build per-route counts per
  D10; failures name site + routes; `checkLinkPayload` planned-only; QA density
  check gone.
- AC7 (brief 7): shutdown reader accepts 0.2.0 per D12; no-link route rejected;
  removal proved on footer/home/rank fixtures.
- AC8 (brief 8): e2e + unit + negative tests per D13 pass; run output under OS
  temp dir, command + exit + path in the implementation report.
- AC9 (brief 9): every v2 per-page client-link claim updated (doc list below +
  closing grep); nothing edited under `issues/`.
- AC10 (brief 10): configured `checks` pass.

## Ordered file checklist

1. `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — D1 (AC1)
2. `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`
   (`PlanConfig`) — D1 (AC1)
3. `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json`
   + `.local-qa.example.json` — D1 (AC1)
4. `.claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json`
   (new) — D2 (AC1)
5. `.claude/skills/arch-plan-satellite-network/anchor-allocation.md` (new) — D11 (AC3)
6. `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — D2/D4/D5 (AC1/AC3)
7. `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — D3/D4/D5 (AC1/AC2/AC3)
8. `.claude/skills/write-satellite-content/data/page-brief.schema.json` — D6 (AC4)
9. `.claude/skills/write-satellite-content/data/page-evidence.schema.json`
   (`client_anchor_text`) — D7 (AC3)
10. `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — D6 (AC4)
11. `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — D7/D8 (AC3/AC4)
12. `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — D7 (AC3/AC4)
13. `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — D7 (AC3/AC4)
14. `.claude/skills/write-satellite-content/scripts/verify-network.ts` — D6/D8/D10 (AC4/AC6)
15. `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — D9 (AC5)
16. `.claude/skills/dev-render-satellite/scripts/render-page.ts` — D9 (AC5)
17. `.claude/skills/dev-render-satellite/scripts/render-sites.ts`
   (`RENDERER_VERSION`) + freeze 1.1.0 — D9 (AC5)
18. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — D1/D10 (AC6)
19. Shutdown reader files as delivered by `repair-shutdown-deploy` — D12 (AC7)
20. `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`
    (new) + placement unit tests + negatives — D13 (AC8)
21. Existing tests touching allocator/plan/briefs/assemble/verify/render/audit
    fixtures — update to 0.2.0/0.6.0 (AC8)
22. Doc sweep per list below + closing grep — AC9
23. Configured `checks` green — AC10

## Docs affected

Agent docs (`.claude/skills/…`, one line each):

- `arch-plan-satellite-network/SKILL.md` — verify placement/0.2.0/allocation claims via grep, update to D2–D5/D11.
- `write-satellite-content/SKILL.md` — client link optional, footer never authored.
- `write-satellite-content/kit/quickref.md` — same claim updates as its SKILL.md.
- `write-satellite-content/subroutines/finalize/link-plan-injection.md` — injection only for body links, no footer append.
- `write-satellite-content/subroutines/phases/per-site.md` — per-site link flow claims.
- `write-satellite-content/subroutines/targeted/page-kind-home.md` — home body-link host rule.
- `write-satellite-content/subroutines/targeted/page-kind-contact.md` — its client-link mention.
- `write-satellite-content/subroutines/targeted/page-kind-topn_list.md` — D8 ranked-list host + first-entry marker.
- `write-satellite-content/subroutines/targeted/page-kind-about.md` — footer/body-link mention sweep.
- `write-satellite-content/subroutines/targeted/page-kind-article.md` — same sweep.
- `write-satellite-content/subroutines/targeted/page-kind-blog_post.md` — same sweep.
- `write-satellite-content/subroutines/targeted/page-kind-comparison.md` — same sweep.
- `write-satellite-content/subroutines/targeted/page-kind-geo_cluster.md` — same sweep.
- `write-satellite-content/subroutines/targeted/page-kind-provider_review.md` — same sweep.
- `write-satellite-content/subroutines/targeted/page-kind-question_detail.md` — same sweep (QA CTA gone).
- `write-satellite-content/subroutines/targeted/page-kind-service.md` — same sweep.
- `write-satellite-content/subroutines/targeted/page-kind-service_city.md` — same sweep.
- `write-satellite-content/subroutines/targeted/page-kind-topic_cluster.md` — same sweep.
- `write-satellite-content/subroutines/targeted/page-kind-topic_hub.md` — same sweep.
- `write-satellite-content/subroutines/targeted/repair-links.md` — repair with optional links.
- `write-satellite-content/subroutines/targeted/repair-paragraphs.md` — its client-link mention.
- `write-satellite-content/subroutines/targeted/repair-review.md` — its client-link mention.
- `write-satellite-content/subroutines/validation/post-weave.md` — steps 3–4 for optional links.
- `write-satellite-content/subroutines/validation/anchor-text-probe.md` — judgments cover optional/phrased links.
- `write-satellite-batch/SKILL.md` — literal assembly command for optional link + draft override.
- `test-audit-satellite-network/SKILL.md` — link-payload + per-route count checks.
- `test-audit-satellite-network/subroutines/validation/check-link-payload.md` — planned-only comparison, no QA density.
- `write-network-link-plan/*` — NOT touched (legacy exclusion; per-page claims there describe frozen 0.1.0).

Human docs (`.claude/workspaces/…`, one line each):

- `seo/satellite-network/README.md` — config line `_schema_version: "0.6.0"`.
- `seo/satellite-network/examples/satellite-network-config.example.json` — 0.6.0 shape (file list item 3).
- `seo/satellite-network/examples/satellite-network-config.local-qa.example.json` — 0.6.0 shape (file list item 3).

Closing sweep (catches second claims in touched pages): grep the v2 skills for
`body_link_rate|qa_client_cta|BODY_LINK_SENTINEL` (expect only live refs),
`exactly one .*client` + `every page.*client` (expect zero outside legacy skill
and the negative tests, which must build literals without the literal per the
2026-09-27 lesson).

## Verification

- `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`
  (real pipeline on the 6-site fixture; output under `os.tmpdir()`, path in report).
- `bun test` for placement units + allocator/briefs/assemble/verify/render/audit
  suites (use `./` prefixes; `--isolate` is authoritative on order disputes).
- Configured checks: `bun run hooks:parity && bun run contracts:verify`.
- `git status --porcelain` shows `renderers/1.0.0/` untouched; freeze only adds
  `renderers/1.1.0/` + fixture expectations.
- Concrete scenario: 6-site e2e (5 non-review + 1 review) → footer set is the
  first 2 of `hashOrder(nonReviewIds)`; rank page is the first of
  `hashOrder(topnSlugs)`; per-route audit counts match AC6; a rerun picks the
  same sites and page.

## Open limitation

`exact_match_anchor_pool` stays a required config key though nothing consumes it
while `exact_match` is 0 (brief scopes 0.6.0 to the three removals; any custom
mix with `exact_match > 0` halts `ANCHOR_MIX_UNPLACEABLE` since no placement
accepts it).

## Dependency

Ordered after `repair-shutdown-deploy` (file list item 19 only): criterion 7
needs its landed plan-reader files. All other items run in parallel.

## Credentials

None named by brief or design; no env check applies. All proof runs offline on
fixtures.

## Implementation notes (2026-09-28)

- `repair-shutdown-deploy` is merged at lane base `c52e78ff5`; its reader files
  exist in the lane, so D12 edits them in place with no ordering hold. Refines
  the Dependency section; merge order needs no enforcement.
- Worker changed-test command (resolved):
  `AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity &&
  AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify`
  plus each brief's targeted `bun test ./…` paths. Workers never run the full suite.
- `freeze-renderer.ts` runs after the final renderer edit; regeneration is the
  last write to the render skill tree. Refines D9.
- Worker worktrees live at `issues/worktrees/one-client-link-u<N>`, detached at
  the lane head; each worker runs `bun install` there before any test.
- 2026-09-28 (wave 2 findings, recorded for review): the 0.6.0 config rewrite
  re-rolls every `siteSeed(configHash, …)`, exposing a latent
  `generate-sitemap.ts` defect (questions and clusters drawn independently →
  `QUESTION_GROUP_CLUSTER_MISSING`). Brief-9 repairs the generator with a
  no-churn-when-aligned swap; this extends the leaf's owned surfaces by one
  file outside the plan. The 0.5.0 halt on the plan path is the existing
  `SATELLITE_CONFIG_INVALID` (`readSatelliteConfig`'s `_MISMATCH` variant is
  never called by plan); D1's code name is corrected to that, behavior
  unchanged.
- 2026-09-28 (wave 5 findings, recorded for review): recorded weave/model
  fixtures (`fixture-network` 04-content/07-build) cover a superseded page
  set (0.6.0 re-rolled all `configHash` seeds) and rule; regenerating them
  needs model re-authoring, so `test:satellite-fixture-network` stays red
  (accepted limitation, follow-up re-record leaf proposed) and recorded
  fixtures are untouched. Brief-10 rev 2 instead makes render `fixture-ctx`
  emit consistent inputs in the run root only, and re-records the 1.0.0
  expectations golden with the frozen 1.0.0 bytes on current inputs
  (`renderers/1.0.0/` itself untouched).
- 2026-09-28 (check.fix round 1, recorded for review): review-B F1 — the
  `assignSiteAnchors` leftover fallback cycled full `ANCHOR_ORDER` including
  `exact_match`, which has no placement; repair restricts the fallback to
  the three placeable types (branded, partial_match, naked), keeping the
  old allocator's canonical-order fill for deficit-exceeding peers. F2 — the
  0.2.0 shutdown reader shape-rejected footer plans with appended (link-less)
  pages; repair resolves them with the site's footer link since they render
  it, rejecting only when no linked page exists. Both refine D4/D12 without
  changing locked decisions.
