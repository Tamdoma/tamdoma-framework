# Plan: about-identity-title

## Context

Each of the 20 records in
`.claude/skills/arch-define-entity/data/editorial-identities.json` gains a
hand-written `about_title`. `generate-persona.ts` copies the drawn record
verbatim (so `editorial_identity.about_title` rides the existing draw,
blacklist and retry machinery — K3, no new PRNG draw).
`generate-sitemap.ts` reads it for the about page's `display_title`, keeping
`titleize(slug)` for personas without it. The `site-draws.ts` preview draws
the same identity the committed `generatePersona` call will (same seed,
same blacklist, same reserved-retry) so preview and plan agree (A,C).
`prepare-briefs.ts` projects the five writer-facing identity fields
explicitly; `about_title` reaches writers only inside `title` on the about
brief (K2). A catalog check refuses duplicate normalized titles and the
formula strings.

Grant posture (readiness.yaml / state.yaml, 2026-11-03): two grants are
live. Grant-1: at most **4 `write-satellite-batch` sessions** (one per
fixture site whose brief or chrome input changed) **+ 2 reruns**, at the
run-time pin via `readPinnedTier`. Grant-2: at most **3 copy-cycle sessions
per recorder run** (verdict judgment + repair + recheck). The recorder is
`.claude/workflow/scripts/record-fixture-weave.ts` (delivered by
`fixture-weave-recorder`); its `--grant` literal is the const `GRANT` inside
the script, and `UNIT_PATTERN` accepts `site-[1-4]/<slug>` and
`site-N/chrome`.

Design/brief disagreement (design wins, noted for review): the Taken block
says "the fixture network's one recorded about page"; corrected K1 counts
four about pages (site-1 `awards-and-recognition`, site-2
`licensed-bonded-and-insured`, site-3 `our-story`, site-4
`licenses-certifications-and-insurance`). The plan re-records four about
units plus four `chrome` units under grant bounds (K1, DC5).

## Read-first paths

- `.claude/skills/arch-define-entity/data/editorial-identities.json` — the
  catalog; one `about_title` per record.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` —
  `EditorialIdentity` interface, `Persona._schema_version '1.1.0'`,
  `PersonaCell`, `selectEditorialIdentity` (:495), `assertIdentityPoolFits`
  (:489), `canonicalIdentityBlacklist` (:481), `identitySeed` construction
  (:427-435), `validateHandoff` (:246) — where `identity_blacklist` is
  canonicalized and the pool is read.
- `.claude/skills/arch-define-entity/data/persona.schema.json` —
  `editorial_identity` object (`additionalProperties:false`, 5 required
  fields); `about_title` goes in as an optional property, `_schema_version`
  stays `1.1.0` (K4).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  — `PersonaRef` (:26), `loadPersona` (:296), `seedDigest` (:220),
  `titleize` (:216), about-page `display_title` branch (~:665).
- `.claude/skills/_shared/scripts/site-draws.ts` — `peerDrawState` (:241),
  kept-persona snapshot scan (~:580-615), `identityPool` read (:543),
  persona/sitemap draw loop (:792-880), `PreviewArgs`/`SiteDrawResult`
  (:99-135).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` —
  `reservedIdentityIds` seeding (:642, :694), `drawPersona` + reserved-retry
  (:881-919), `PLAN_DRAW_MISMATCH` (:920-925), `drawnSitemap` snapshot
  retitle (:936-948), `assertFitCurrent` binding (:849-855).
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`
  — `pagesHash` (:153) hashes `display_title`; K5.
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts`
  — `AboutPage.name` is bound to `page.display_title` (:346).
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` —
  `anchorText`: `exact_match` returns `page.display_title` (:174); branded,
  naked, partial_match untouched (K7).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` —
  `briefJson` injects `editorial_identity` verbatim (:950); `sitemapFields`
  sets `title = page.display_title`.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` —
  `editorial_identity` is `additionalProperties:false`; a verbatim
  `about_title` would fail writer-side validation, so the projection is
  K2-mandatory.
- `.claude/workflow/scripts/record-fixture-weave.ts` — the consumer: grant
  literal, `--units` shape, per-site create session, chrome repair unit,
  byte-guard, meta write-back.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` —
  `execDilutorFit` regenerates `dilutor-eligibility.json` in-run;
  `execChainDisplayCopy`/`execChainDesignPlan`/`execChainSiteDesign` are
  committed-source stand-ins checked by real gates; `execAuditSites`
  rewrites `build-record.json` each run.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`
  + `seed/PROVENANCE.md` — re-record contract and chain-seed refresh recipe
  (`seedRun`/`executeSteps`, config/ledger/config-schema derivations).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` —
  `buildFixtureSites`, `canChrome` (overwrites `chrome.json` with canned
  labels inside expectation runs), `renderWithVersion`.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` —
  `--record <v>` writes `fixtures/renderer-expectations/<v>.json`;
  `stagePersonasFor` shapes personas to each frozen schema (must strip
  `about_title` for old bundles); package mode ≥ `PACKAGE_MIN_RENDERER`
  renders chain sites site-1/site-2.
- `learnings/LESSONS.md` — recordings never hand-patched; staged pool bytes
  drift sibling draws; byte-guard precedent.

## Decisions

- **D1 `about_title` is a field of `EditorialIdentity`, optional in
  `persona.schema.json`, version stays `1.1.0`.** (K4.) The field enters
  `persona_id` nowhere: `personaDrawSeed`/`personaId` inputs unchanged, so
  `selection_ids_pinned_across_rewrite` semantics hold — same cell, same
  `persona_id`; only `editorial_identity.about_title` differs.
- **D2 The catalog check is `assertAboutTitleCatalog(records)` in
  `generate-persona.ts`, called by `generatePersona`, `validateHandoff` and
  the site-draws preview.** Normalization (K6): lowercase, trim, collapse
  whitespace, drop punctuation. Refusal on a normalized duplicate or a
  normalized hit in the banned-formula set {`about`, `about us`,
  `our story`} or `about <one-or-more-words>`; the committed 20 must pass.
  Halt code `about_title_catalog_invalid` naming the colliding ids/formula.
  Placing it at the generator means every planner hits it through
  `generatePersona` and the preview surfaces it through its own
  `runFailure` — no consumer repeats it.
- **D3 `PersonaRef` widens to carry the identity; `loadPersona` in
  `generate-sitemap.ts` passes `editorial_identity` through.** Shape:
  `Pick<Persona,'persona_id'|'brand_archetype'> & { editorial_identity?:
  { about_title?: string } }`. `buildPages` sets the about page's
  `display_title` to `persona.editorial_identity?.about_title ??
  titleize(rawSlug)` — exactly the about kind, nothing else. `seedDigest`
  keeps hashing `persona_id|niche|geo|seed` only (D1), so adding the field
  moves no draw.
- **D4 The preview draws identity inside `runDraws` with the same seed and
  blacklist sequence the plan uses.** Export one identity-seed helper from
  `generate-persona.ts` (mirroring `personaDrawSeed`, over
  `niche|geography|site_type|seed|canonicalIdentityBlacklist`); both the
  generator and the preview call it. The preview maintains
  `previewIdentityBlacklist` (config-order picks that are pool ids, peers'
  ids in update mode) and `previewReservedIds` (peer ids + kept-affected
  recorded ids). Fresh affected draws apply the plan's reserved-retry;
  kept sites draw once without retry and their recorded id is compared
  through the plan's `PLAN_DRAW_MISMATCH` extension (D5). The drawn record
  feeds `generateSitemap`'s `persona.editorial_identity`, so the preview
  sitemap's about title is the identity's — the only way plan and preview
  agree byte-for-byte.
- **D5 `SiteDrawResult` gains `identity_id?: string`; `PLAN_DRAW_MISMATCH`
  compares `personaDoc.editorial_identity?.identity_id ===
  draw.identity_id`.** Peers' `PeerDrawState` gains
  `editorial_identity?: EditorialIdentity` (absent for 1.0.0 personas, read
  as `PeerPersona` does). The comparison is skipped when the recorded
  persona carries no identity (kept 1.0.0), matching K4.
- **D6 `prepare-briefs.ts` injects
  `editorial_identity: { identity_id, site_reason, topic_focus,
  research_method, voice }` explicitly.** `about_title` never enters the
  brief's identity object (K2); the about brief's `title` already carries
  `display_title`, which now holds the same value — "reaches writers only
  as the about page's title." Non-about briefs gain nothing.
- **D7 Re-record scope = the mechanical diff, expected to be exactly the 4
  about units + 4 chrome units.** The diff is performed at implementation:
  run the real `prepare-briefs.ts` over the fixture's replanned sitemaps in
  a scratch root and diff each emitted `briefs/<slug>.json` against the
  committed one; the changed brief set determines page units. Chrome inputs
  change wherever an about `display_title` changed (prep.md nav labels are
  sourced from `display_title`), so each changed-about site names
  `site-N/chrome`. One recorder invocation:
  `bun .claude/workflow/scripts/record-fixture-weave.ts --grant "<GRANT
  const literal>" --units
  site-1/awards-and-recognition,site-1/chrome,site-2/licensed-bonded-and-insured,site-2/chrome,site-3/our-story,site-3/chrome,site-4/licenses-certifications-and-insurance,site-4/chrome`.
  If the diff names any unit outside the eight, stop and report to the
  operator (that means a non-about surface changed).
- **D8 `07-build` for all four sites is re-rendered through the real
  renderer machinery** (`renderSites` path as seated by the fixture's own
  helpers, not `record-model-artifacts.ts`, which writes synthetic HTML and
  is superseded by the real-renderer requirement). The committed
  `build-record.json` pins are refreshed by `execAuditSites` each run; the
  re-render writes `dist/` fresh and the audit's pin check stays on
  `RENDERER_VERSION`.
- **D9 Renderer expectations are re-recorded for every pooled version whose
  expectation drifts, via `record-expectations.ts --record <v>`** — the
  precedent set by prereq commit `c660cdb05e` (34 pooled files re-recorded
  when only site-3's dist moved). With four sites' about dist bytes
  changing, all four site entries move per version file. `stagePersonasFor`
  copies must shape `editorial_identity` to each frozen persona schema
  (strip `about_title` under pre-field bundles), or the frozen bundle's
  `additionalProperties:false` validation halts every old-version
  verification. Package-mode expectations (≥ `PACKAGE_MIN_RENDERER`, sites
  1/2) are re-recorded after the chain seed refresh lands (D10), since the
  chain's committed sites feed them.
- **D10 `homepage-chain/seed/` is refreshed per `seed/PROVENANCE.md`**:
  `04-content` verbatim copy (new pages/chrome), `02-schema`, `03-ia`,
  `00-network`, config/ledger/config-schema derivations per the listed
  exceptions. `chain-evidence:capture` recaptures `audit-evidence/` v1+v2
  against the new site bytes (input hashes rebind). `s1-display-copy`,
  `design-plan`, `site-packages`, and `review/` legs are committed-source
  stand-ins validated by real checks that read home-page data and routes;
  they are not re-recorded unless `check-home-display`/`check-site-design`
  red against the refreshed seed proves a stale leg — a red gets fixed by
  updating the stand-in it names, never by patching a recording.
- **D11 `about` is the only kind retitled (answered "Open for the plan").**
  `contact` keeps `contact_slug`/`titleize`, `thank_you` keeps
  `titleize('thank-you')`. The brief names the about page only; widening
  the fallback would change two kinds' titles with no criterion behind it.
- **D12 `fixture-network-bookstore.test.ts` mirrors the identity draw** the
  way it mirrors persona draws — extend `drawSites` to apply
  `selectEditorialIdentity` per config order so the bookkeeping parity
  stays the same simulation the plan runs.
- **D13 The `PLAN_DRAW_MISMATCH` message shape is unchanged** (names the
  site and which side disagrees); the identity clause joins the same halt,
  so existing red tests asserting `PLAN_DRAW_MISMATCH` substring still
  pass.

## Interfaces

`generate-persona.ts` (edits):

```ts
export interface EditorialIdentity {
  identity_id: string;
  site_reason: string;
  topic_focus: string;
  research_method: string;
  voice: string;
  about_title?: string;          // absent on pre-field personas / 1.0.0
}
export function normalizeAboutTitle(title: string): string
export function assertAboutTitleCatalog(records: EditorialIdentity[]): void  // D2
export function identityDrawSeed(inputs: Pick<HandoffInputs,'niche'|'geography'|'site_type'|'seed'|'identity_blacklist'>): string  // D4
```

`persona.schema.json`: `editorial_identity.properties.about_title:
{ "type": "string", "minLength": 1, "pattern": "\\S" }`; required list
unchanged.

`generate-sitemap.ts` (edits):

```ts
export type PersonaRef = Pick<Persona, 'persona_id' | 'brand_archetype'> & {
  editorial_identity?: Pick<Persona['editorial_identity'], 'about_title'>;
};
```

`loadPersona` returns `editorial_identity` when present. `buildPages`
about branch: `display_title` = `persona.editorial_identity?.about_title
?? titleize(rawSlug)`.

`site-draws.ts` (edits):

```ts
interface PeerDrawState {
  cell: PersonaCell;
  editorial_identity?: EditorialIdentity;   // absent on 1.0.0 peers
  businessName: string;
  contactProfiles: string[];
  recordIds: string[];
  recordDraws: RecordDraw[];
  qaIdentities: { questionSlugs: string[]; topicSlugs: string[]; geoScopeSlugs: string[] };
}
export interface SiteDrawResult {
  // ...existing fields...
  identity_id?: string;   // drawn-or-recorded id for PLAN_DRAW_MISMATCH parity
}
```

`peerDrawState` reads `persona.editorial_identity` (tolerating absence);
the kept-persona scan seeds `previewReservedIds` from kept docs that carry
one. The draw loop draws identity via `identityDrawSeed` +
`selectEditorialIdentity`, feeds `persona.editorial_identity` into
`generateSitemap`, and records `identity_id` on the result.

`network-plan.ts` (edits): the `PLAN_DRAW_MISMATCH` block gains the
identity comparison (D5/D13); `PeerPlanState` unchanged (already optional
identity); no new imports.

`prepare-briefs.ts` (edit): the literal projection in D6.

`link-allocator.ts`: no edit — `anchorText` already returns
`display_title` for `exact_match` (K7); only tests prove the value.

`record-fixture-weave.ts`: no edit — consumed as built.

## Waves and file/criterion checklist

**Wave 1** — serial prerequisite for everything downstream.

- `W1.U1` Catalog + contract. Owns:
  `data/editorial-identities.json` (20 titles),
  `data/persona.schema.json`,
  `scripts/generate-persona.ts` (`EditorialIdentity`,
  `assertAboutTitleCatalog`, `identityDrawSeed`, hook the check into
  `generatePersona`/`validateHandoff`),
  `.claude/skills/arch-define-entity/test/about-title-catalog.test.ts`
  (new, DC2),
  `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  (`PersonaRef`, `loadPersona`, about `display_title` branch),
  `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
  (about-title + fallback cases),
  `.claude/skills/arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-01.json`
  (extend to a 1.1.0 persona carrying `about_title` for the acceptance
  case),
  `.claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts`
  (exact_match-about + about-fallback cases),
  `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (D6),
  `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
  (projection + byte-identity cases, plus update the existing
  `toEqual(record)` assertion to the projected record).
  Shared resource: none. Everything below reads `EditorialIdentity` or the
  sitemap contract.

**Wave 2** — both need U1's field and check; disjoint owned paths, no
shared resource, so they share the wave.

- `W2.U1` Preview + plan parity. Owns:
  `.claude/skills/_shared/scripts/site-draws.ts` (D4/D5),
  `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
  (D5/D13),
  `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`
  (new `describe('about identity titles')`: DC1 10-site case, DC3
  replay/drift/pages-hash/1.0.0-fallback cases, identity
  PLAN_DRAW_MISMATCH clause),
  `.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts`
  (regenerate `plumbing-plan-baseline.json` for the new titles; add an
  update-mode case asserting peer identity feeds `previewReservedIds`),
  `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`
  (D12).
- `W2.U2` Frozen-persona staging. Owns:
  `.claude/skills/dev-render-satellite/test/record-expectations.ts`
  (`stagePersonasFor` nested-shape),
  `.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts`,
  `render-frozen-nav.test.ts`, `render-frozen-tight-list.test.ts`,
  `render-frozen-titles.test.ts` (same `stagePersonaFor` mechanism each).
  Shared resource: none. Ordering note: the re-record *runs* in wave 3
  after the fixture bytes land, but the staging fix lands here so wave-3
  runs don't silently drop `about_title` under old bundles.

**Wave 3** — needs wave 2 green (preview + sitemap produce final bytes).

- `W3.U1` Fixture weave re-record (grant-gated; serial). D7's invocation.
  Owns `sites/site-{1..4}/04-content/` bytes (named units only per the
  recorder's byte-guard). Shared resource: the operator grant — nothing
  else may spend model sessions concurrently.
- `W3.U2` `07-build` re-render + expectations re-record + chain seed.
  Serial after W3.U1 (all three need final `04-content` bytes; U2's
  expectation re-record needs the D9 staging fix; chain seed copies the
  new `04-content`). Internally ordered: render four `07-build` →
  re-record pooled expectations → refresh `seed/` + recapture
  `audit-evidence/` → re-record package-mode expectations →
  PROVENANCE.md stamps. Owns `sites/*/07-build/`,
  `homepage-chain/seed/`, `homepage-chain/audit-evidence/`,
  `homepage-chain/seed/PROVENANCE.md` (stamps only),
  `dev-render-satellite/test/fixtures/renderer-expectations/*.json`
  (drifted files only).

## Criterion → observation

### C1 (done-criterion 1 — 10 sites, 3-slug about pool)

- **Observation:** a real `network-plan` run over a 10-site
  `partner_business` config, with the `about/default.json` slug pool
  shrunk to three slugs after `writeSizedPools` and `writeAllEligible`
  reseeded against the shrunken pool, produces 10 about `display_title`
  values, each distinct, each equal to its site's recorded
  `persona.editorial_identity.about_title`. `previewSiteDraws` run with
  `ledger:null` on the same staged root produces the same 10 titles
  (preview/plan agreement — A,C). Site-1's `02-schema/schema.json`
  `AboutPage.name` equals its about `display_title` (schema-mapper binds
  it); the about brief's `title` equals it (C4's suite);
  `link-allocator.test.ts` shows `exact_match` anchor text = about
  `display_title` while branded/naked/partial_match keep current text
  (existing behavior, a passing-at-planning regression guard — K7 names
  `anchorText` already returning `display_title`); the rendered page
  title is observed in C5's re-rendered fixture dist
  (`<title>`/hero carry the same string). Second `runPlan` over the same
  root leaves `artifactBytes()` byte-identical — no other draw moves.
- **Boundary:** `runPlan` (real `network-plan.ts` → `generatePersona` →
  `previewSiteDraws` → `generateSitemap` → `renderSiteSchema`) inside the
  existing `network-plan.test.ts` temp-root machinery.
- **Before/after:** before, about titles collapse to 3 titleized slugs
  (the bug); after, 10 distinct identity titles.
- **Product failure it catches:** identities drawn but never reaching
  `display_title` (the leaf's exact bug); preview/plan divergence (A,C
  mismatch halts the plan).
- **Command:** `akrogon run-check --name about-title-plan -- bun test
  ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
  --test-name-pattern "about identity titles"`
- **Size:** minutes (10-site real plan).
- **Rerun trigger:** every checks run; the file is a plain bun test, no
  recording — its model-facing inputs are the pools it writes itself.
- **Conditions checked:**
  - *"titles distinct across sites"* — assertion `new Set(titles).size ===
    10` (case: the 3-slug pool forces collapse if `titleize` still wins —
    red pre-change: no `about_title` field exists, so the test fails at
    `persona.editorial_identity.about_title` being `undefined`).
  - *"preview == plan"* — both `display_title` sets asserted equal
    (red pre-change: preview never draws identity, so parity cannot be
    asserted).
  - *"rerun moves nothing"* — `artifactBytes()` before/after equal;
    covers "same titles and no other draw moves" (red pre-change: n/a —
    rerun is already stable; kept as a regression guard, traced reason:
    `about_title` sits outside every draw seed (D1/D3), so the only way a
    rerun could move a title is if the catalog or pool files changed —
    the test writes them once and holds them fixed).
  - *"identity spread respected"* — 10 distinct `identity_id`s asserted
    alongside the titles (the 20-record pool fit holds; a network > 20
    sites is already covered by the existing pool-fit halt test).
  - *"schema name carries the value"* — `AboutPage.name ===
    display_title` for a named site (red pre-change: name is the
    titleized slug, `about_title` undefined → the equality assertion
    fails).

### C2 (done-criterion 2 — catalog check)

- **Observation:** `assertAboutTitleCatalog` over the committed
  `editorial-identities.json` returns void; over a mutated copy (two
  records' titles equal after normalization; one record titled `About Us`,
  `OUR STORY!`, `About`, or `About Meridian`) it throws
  `about_title_catalog_invalid` naming the offenders.
- **Boundary:** the exported helper, direct call — same code
  `generatePersona` hits.
- **Before/after:** before, no check exists (a malformed catalog ships
  silently); after, refusal is a halt.
- **Product failure it catches:** two sites in a network rendering the
  same about title, or a catalog reintroducing the bug's formulas.
- **Command:** `akrogon run-check --name about-title-catalog -- bun test
  .claude/skills/arch-define-entity/test/about-title-catalog.test.ts`
- **Size:** seconds.
- **Rerun trigger:** every checks run.
- **Conditions checked:**
  - *"committed 20 accepted"* — direct call over the live file (red
    pre-change: function absent).
  - *"duplicate after normalization refused"* — case injects two titles
    equal modulo case/whitespace/punctuation (red: function absent).
  - *"formula refused"* — four sub-cases, one per formula spelling
    including a punctuated/cased variant (red: function absent).

### C3 (done-criterion 3 — recorded plan stability, drift, pages hash, 1.0.0)

- **Observation:** after the 10-site run, `writeAllEligible` reseeds the
  eligibility binding, `pushCycle` opens a cycle on site-1, a real
  `publishSnapshot` is written for it, and a rerun produces about titles
  equal to the first run (recorded snapshot titles win — "frozen plans
  keep recorded titles"), `assertFitCurrent` stays green because
  `pages_hash` binds recorded sitemaps, and `PLAN_DRAW_MISMATCH` never
  fires. A sibling case keeps a 1.1.0 persona with
  `editorial_identity.about_title` deleted: it validates (`loadPersona`
  accepts), plans, and its about page keeps `titleize(slug)`.
- **Boundary:** same temp-root `runPlan` machinery as C1.
- **Before/after:** before, there is no title to keep; after, the snapshot
  retitle and pages-hash binding hold recorded bytes through an update
  cycle.
- **Product failure it catches:** update-cycle redraws overwriting
  recorded titles, or the eligibility binding going stale when titles are
  the only bytes that moved.
- **Command:** `akrogon run-check --name about-title-plan -- bun test
  ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
  --test-name-pattern "about identity titles"`
  (same file, second describe block).
- **Size:** minutes (shares the 10-site root in-file; reuses its plan
  output).
- **Rerun trigger:** every checks run.
- **Conditions checked:**
  - *"recorded titles survive replan"* — snapshot-covered site's sitemap
    bytes equal before/after (red pre-change: no `about_title` exists, so
    the equality-vs-identity-title assertion fails on `undefined`).
  - *"pages hash stays current"* — `assertFitCurrent` green on the rerun;
    traced reason it cannot break: `isPlanRecorded` hashes recorded
    sitemaps and recorded titles don't move under K5's own invariant, so
    the binding is the same bytes; the test proves it by running the real
    gate.
  - *"1.1.0 without the field validates and titleizes"* — delete
    `about_title`, `loadPersona` passes, about `display_title` equals
    `titleize(aboutSlug)` (red pre-change: schema rejects nothing either
    way today, but the `about_title` branch in `buildPages` is absent —
    the titleize-equality assertion itself holds today; the red comes
    from the identity-title half of the same describe failing first,
    recorded as one failing file at planning).

### C4 (done-criterion 4 — non-about briefs byte-identical)

- **Observation:** `prepareBriefsMain` run twice in-file — once with the
  persona's `about_title` present, once deleted — emits byte-identical
  `briefs/<slug>.json` for every non-about page; the about brief differs
  only in `title` (which now holds `about_title` via `display_title`) and
  carries no `about_title` key inside `editorial_identity` (K2
  projection).
- **Boundary:** `prepareBriefsMain` over `writeSite` fixtures — the real
  brief producer.
- **Before/after:** before, there is no field to leak; after, the
  projection is the only seam the field could leak through.
- **Product failure it catches:** the new field bleeding into
  writer-facing JSON (schema `additionalProperties:false` would reject
  writer-side validation anyway) or perturbing unrelated briefs.
- **Command:** `akrogon run-check --name about-title-briefs -- bun test
  .claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- **Size:** seconds.
- **Rerun trigger:** every checks run.
- **Conditions checked:**
  - *"about_title never in brief identity"* — assertion on every emitted
    brief (red pre-change: `about_title` verbatim-injected would trip the
    assertion; today the field is absent so the projection test fails on
    `undefined !== expected` in the identity-equality half).
  - *"non-about briefs identical"* — pairwise byte compare across the
    ±`about_title` runs (traced reason it cannot break: the projection
    drops `about_title` and `display_title` is the only sitemap byte it
    touches, and non-about `display_title`s don't read it — asserted
    anyway).
  - *"about brief title = display_title"* — `sitemapFields` reads the
    sitemap page, no persona needed; covered by the same comparison.

### C5 (done-criterion 5 — fixture re-record + chain refresh + spine)

- **Observation:** the D7 recorder run exits 0 with the real verify
  accepting, `recording-meta.json` on each touched site naming the grant,
  the run-time model pin, sessions and cost; `git status` shows only the
  byte-guard's allowed paths plus `07-build`/`seed/`/`audit-evidence`/
  expectations from W3.U2; `bun run test:satellite-fixture-network` passes
  end-to-end (the real spine over the new bytes).
- **Boundary:** the recorder command itself + the configured spine runner
  (`test:satellite-fixture-network`, in `framework:verify:cheap`).
- **Before/after:** before, recorded outputs assume titleized slugs and
  silently disagree with regenerated inputs; after, recordings, dist,
  seed and evidence all derive from the new titles.
- **Product failure it catches:** committed recordings drifting from the
  inputs a consumer would regenerate (K1's "no spine check compares
  recorded titles" gap closes via the recorder's byte-guard + real
  verify).
- **Command:** `akrogon run-check --name fixture-spine -- bun run
  test:satellite-fixture-network` (spine) and the recorder invocation in
  D7, logged through `run-check` as `--name fixture-weave-rerecord`.
- **Size:** spine = minutes; recorder = hours-class budget (4 batch
  sessions + ≤3 copy-cycle sessions per run, per grant).
- **Rerun trigger (model-facing inputs / recordings / consumers):**
  - `recordings:` `sites/<site>/04-content/{pages,briefs,evidence,
    chrome.json, weave-manifest.json, recording-meta.json}` written by
    the recorder's write-back — replayed by `execWeaveCopy` during the
    spine and by `buildFixtureSites` inside expectation runs.
  - `model-facing inputs:` the regenerated briefs (about `title` =
    `display_title`), the planted chrome defect, the persona's
    `editorial_identity`, sitemap bytes, and `editorial-direction.json`
    synthesized in-consumer.
  - `real consumers:` `execWeaveCopy` → `verify-network` →
    `execAuditSites`/`execRenderedReview`/`execChainDisplayCopy` /
    package render, plus `canChrome` overwriting chrome inside
    expectation roots (a fresh chrome recording changes expectation-seed
    chrome only through `execWeaveCopy`-copied fixture bytes — the
    recorded file, not the canned overlay).
- **Conditions checked:**
  - *"only changed units re-recorded"* — the recorder's byte-guard is
    itself the case; the diff step (D7) is run by hand and the diff set
    is asserted to equal the eight named units before launching
    (operator-visible in `implementation/report.md`).
  - *"never hand-patched"* — every changed `04-content` file arrives only
    through `record-fixture-weave.ts` or a real producer (render,
    capture); a `git log`/`git diff` review of the leaf branch shows no
    edits under `sites/*/04-content/` outside recorder output.
  - *"chrome through its chrome unit"* — `site-N/chrome` named per
    changed-about site; `recording-meta.json.planted_chrome_defects`
    shows the planted label per site.
  - *"07-build by the real renderer"* — `build-record.json` refreshed by
    `execAuditSites` seating; expectation re-records through
    `--record` (the only sanctioned writer).
  - *"seed refreshed per PROVENANCE"* — PROVENANCE.md stamps updated;
    `seed/sites/site-{1,2}/04-content` matches `sites/site-{1,2}/
    04-content` post-record byte-for-byte for the copied tree.

## Red at planning

Recorded through `akrogon run-check` in `implementation/` (paths are
leaf-relative):

- `check about-title-catalog: 1
  implementation/check-about-title-catalog-1793751117605-3914113.log` —
  `SyntaxError: Export named 'assertAboutTitleCatalog' not found`:
  neither the check nor the field exists today.
- `check about-title-plan: 1
  implementation/check-about-title-plan-1793751162236-3915580.log` — the
  criterion-1 case fails `about titles must be distinct: Expected 10,
  Received 3` (the exact reported bug: three titleized slugs shared by
  ten sites); the mismatch-halt case gets `plan completed` where
  `PLAN_DRAW_MISMATCH` is required. The criterion-3 retitle case passes
  already — it preserves today's snapshot-retitle behavior and is kept as
  a regression guard (its `about_title`-specific half is covered by the
  failing criterion-1 file).
- `check about-title-briefs: 1
  implementation/check-about-title-briefs-1793751164255-3915985.log` —
  `PERSONA_INVALID ... additionalProperties: about_title` at
  `/editorial_identity`: the persona schema refuses the field today.
- `check about-title-anatomy: 1
  implementation/check-about-title-anatomy-1793751167225-3916428.log` —
  `inline about display_title "About Story" is not the identity
  about_title`: no `about_title` reaches `display_title` today. The same
  run confirms the titleize-fallback cases in the file.
- `check about-title-anchor: 0
  implementation/check-about-title-anchor-1793751169504-3916784.log` —
  passes already: `anchorText` returns `page.display_title` for
  `exact_match`, so the anchor side needs no product change; the added
  case is a regression guard, recorded as such (it cannot show red for
  this leaf because the behavior it names pre-exists).
- `site-draws-preview` baseline (`plumbing-plan-baseline.json`) — stale
  by construction once titles change; regenerated in W2.U1.

## Risks / limitations

- **R1:** if the D7 diff surfaces a changed unit outside the eight (e.g.
  `weave-manifest` drift, an unexpected chrome input), stop and report;
  the grant bounds the session count but not the *correct* scope.
- **R2:** `s1-display-copy`, `design-plan`, `site-packages`, `review/`
  legs are stand-ins checked by real gates; if `check-home-display` or
  `check-site-design` red against the refreshed seed, the red is real
  data drift — fix the named stand-in, not the recording (D10). This is a
  known residual of committed-source fixtures, unchanged by this leaf.
- **R3:** the kept-1.0.0-with-cycle path (`loadPersona` on a schema-1.0.0
  persona file inside the kept scan) remains a pre-existing hazard:
  `loadPersona` validates against the 1.1.0 schema, so a snapshot-covered
  1.0.0 kept site halts today as `ArtifactLoadStop`. The leaf does not
  widen that boundary — 1.0.0 survives as a peer, not as a kept redraw
  input (K4 names only the peer read); flagged for review.
- **R4:** `assertAboutTitleCatalog` in `validateHandoff` now refuses a
  malformed catalog before any draw — a pool edit introducing a duplicate
  makes every plan fail fast, which is the intended behavior (catalog is
  the writer/checker agreement).
- **Restart boundary:** the recorder run is a single paid sequence —
  failed runs clean the consumer and trust keys (fixture untouched), so
  restart = rerun the command verbatim within grant bounds (≤2 reruns).
  `07-build`, expectations and seed steps are idempotent script work.

## Docs affected

- `fixture-network/README.md` — one line naming the leaf's re-record set
  (four about units + four chrome units) beside the existing
  command-inventory row.
- `fixture-network/seed/PROVENANCE.md` — generated-at / source-revision
  stamps per its own refresh recipe.
- No other agent or human doc changes; `SKILL.md` files are untouched
  because the change lands inside existing contracts, not dispatch shape.

## Implementation notes — 2026-11-04

- **D12 is already satisfied at base:** `fixture-network-bookstore.test.ts`
  `drawSites` (:60-104) already accumulates `identity_blacklist` and runs
  `selectEditorialIdentity` per config order, matching the plan's mirror;
  W2.U1 verifies it stays correct rather than re-implementing it.
- **W2.U1 scope addition within its own file:** the preview must pass the
  drawn-or-recorded `editorial_identity` into `generateSitemap`'s
  `persona` ref (W1.U1 widens `PersonaRef`), including kept sites fed
  from the recorded doc; this is D4/D5's own contract, spelled out so
  the worker does not have to re-derive it.
- **W3.U1's pre-flight diff is mechanical, not a paid step:** the only
  changed model-facing inputs are the four about `display_title` values
  (the only sitemap fields `about_title` reaches) and the four chrome
  `nav_labels` entries keyed by the about `url_path`; the worker asserts
  the diff set equals exactly the eight named units before the recorder
  runs, per D7 and R1.
- **Wave-3 units run serially as two one-unit waves** (W3.U1 then
  W3.U2): U2 consumes U1's committed `04-content` bytes, which the
  plan's own "serial after W3.U1" ordering already names.

## Amendment 2026-11-04 — Gate after repair (design.md)

- In `.claude/workflow/scripts/record-fixture-weave.ts`, move `checkOutsideBaseline` (and the copy "cites no named unit" carry check) out of the per-round loop to one call after the last repair round and its verify, before write-back. `runRepairWave` receives only the named units in the round's entries and no longer fails on outside entries; the bound on repair rounds is unchanged.
- Red-first reproduction: extend the existing fixture-weave-recorder repair test with a seam verify whose first round returns `cross_site_heading_repeat` on a named unit plus two unnamed units (not in baseline) and whose post-repair round returns none → must reach write-back; a post-repair round that still carries an unnamed non-baseline entry → must fail with it, fixture unchanged.
- Then rerun W3.U1 (the eight about+chrome units) under readiness.yaml grants[2], and continue W3.U2a/W3.U2b and the criterion-5 spine as planned.
