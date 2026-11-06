# Plan: ranked-window-assignment

## Context

- Brief and design are locked; no `Open for the plan:` questions exist in design.md. Design is verbatim from `issues/chart/ranked-opening-run/forks/assigned-windows.md` (Taken 1a, 2a, 3a plus corrections) and wins over brief where they could diverge.
- `akrogon status` shows no `Missing:` env lines; `env: []`, `produces: []`, `grants: []`. No external operation; all proofs run the repo's own scripts on fixture trees.
- Open limitation preserved (design proof limits): no committed recording replays the changed ranked writer or repair instructions, so writer behavior under them is unproven by this leaf and is not claimed.

## Read-first paths

- `.claude/skills/_shared/libraries/ranked-list.ts` — `rankedListItems` returns `{items, start}`; the window check and the audit build on it. Unchanged in shape.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `main` computes the assignment once before the affected loop; `siteInputs`/`SiteInputs`/`briefJson` project `ranked_window` into `topn_list` briefs.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `main` computes the same assignment before the site loop; `checkPage` calls the shared check; `repairBrief` copies the window plus legacy link context; `ITEM_KIND` gains `ranked_list_window_mismatch`.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — the inline ranked block (lines ~505-540) is replaced by the shared check.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — optional `ranked_window` on `topn_list` briefs.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `assertPageLinks` (rank-item link rules, provider-named anchors), `injectClientLink`, `effectiveClientAnchor`, `rankItems`, `parseRanking` (label). The provider-named anchor rule already exempts the planned client link (`link.target !== opts.clientUrl`); no contract change needed.
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — `evaluateClientLinkPlan` rank placement leg.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`, `repair-links.md`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-link-payload.md` — writer, repair and audit instruction surfaces.
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` + `test/fixtures/one-client-link-e2e/` — the writer stand-in and its top-N fixture bodies.
- `learnings/LESSONS.md` — no lesson governs this mechanism; the 2026-11-03 ranked-list lesson (source labels vs rendered positions) confirms the check judges rendered `<ol start>` semantics via `rankedListItems`, which this leaf keeps.
- Test surfaces: `.claude/skills/write-satellite-content/test/{prepare-briefs,assemble-page,verify-network}.test.ts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`.

## Decisions

- D1 — Shared library `.claude/skills/_shared/libraries/ranked-window.ts` exports two pure functions. `ranked-list.ts` is untouched (`rankedListItems` shape unchanged).
  - `RankedWindow = { start: number; length: number }` where `length` is the requested run length; the printed count is `min(length, N - start + 1)`.
  - `RankedPageInventory = { site_id: string; slug: string; orderKey: string; order: string[]; planned: boolean; fixedWindow: RankedWindow | null }`. `orderKey` is the group's dedup key (the city's `ranking.order` identity); callers order pages canonically: config site order, then sitemap page order.
  - `assignRankedWindows(pages: RankedPageInventory[]): Map<string, RankedWindow>` keyed `site_id/slug`. Deterministic, pure.
  - `checkRankedList(input: { body: string; order: string[]; label: string; window: RankedWindow | null; plannedPage: boolean; clientLinkExpected: boolean; clientUrl: string; clientName: string }): { code: string; detail: string }[]`. The single ranked check assembly and verify both call.
- D2 — Assignment algorithm, per `orderKey` group:
  - Canonical page order = caller order (config sites, then sitemap pages).
  - Candidates `{start, length}`: `start ∈ 1..max(1, N-2)`, `length = min(5, N - start + 1)`, `length >= min(3, N - start + 1)`; enumeration by ascending `start`. Printed run = `order[start-1 .. start-1+min(length, N-start+1)]`.
  - A window's opening run = its first `min(4, printed)` providers. Fixed windows register their openings first.
  - Covering: if no fixed window covers the client's rank `k = order.indexOf(clientName)+1`, the first unfixed **planned** page in canonical order gets `{start: k, length: min(5, N - k + 1)}` (for `k=1` it is `{1, min(5,N)}`, matching every legacy rank-1 printed run). If some fixed window covers `k`, no planned page covers. Non-planned pages are never cover targets and never receive a covering window when one is already spoken for — covering is a planned-page decision only; a non-planned page's window never contains the client unless it is the assigned cover (see below).
  - Non-planned pages never cover the client at all. Every window containing the client rank is a covering window; covering windows exist only on the single chosen cover page (or a fixed peer that already covers). All other pages' candidate sets exclude any window containing `k`. This is the tightest reading of "at most one planned page per shared opening gets a window covering the client's rank" and removes a second source of client-led runs.
  - Remaining pages in canonical order take the first candidate whose opening is unused and — for non-cover pages — that does not contain `k`. If none remains (short order), take the first candidate not containing `k` for non-cover pages / first candidate overall for the cover page — honest repetition, never an invented provider. When even a non-containing candidate does not exist (N=3 with `k` interior — every candidate contains `k`), non-cover pages take the first candidate overall: repetition and the client may print; honest, nothing else exists.
  - `orderKey` grouping: pages sharing the same `DossierGeography` (callers key it by dossier geography identity or `site target_city`; same-city sites resolve to the same geography object) form one group. Different cities are independent groups even when their orders coincide.
- D3 — "windows already on disk" precedence for a ranked page: its `04-content/briefs/<slug>.json` `ranked_window` when that file carries it; otherwise the committed `04-content/pages/<slug>.md` body's printed window via `rankedListItems` (start + item count); otherwise null. A malformed brief window is not trusted: ignore it and treat as null (the check flags it on the next verify).
  - Prep `main`: fixed = non-affected (peer) sites only, using the on-disk rule; affected pages are always assigned fresh. Peer bodies with no discernible window contribute `fixedWindow: null`.
  - Verify `main`: fixed = any brief `ranked_window` (affected or peer) plus peer printed windows; affected pages without a brief window are the only unfixed inputs.
- D4 — `SiteInputs` gains `windowsBySlug: Map<string, RankedWindow>`; `briefJson` emits `ranked_window` only when `page_kind === 'topn_list'`. Schema: `ranked_window: { start: integer >=1, length: integer >=1 }`, optional, `additionalProperties:false` — on any brief, emitted only for `topn_list` (schema cannot express kind-conditional; the unit owns the emit condition, the schema owns the shape).
- D5 — `checkPage` calls `checkRankedList` for `entry.kind === 'topn_list' && site.geography !== null`, outside the stale-generation gate (the window is plan state, not evidence state). This is verify's first ranked-shape check: today it has none (`ITEM_KIND` already lists the `ranked_list_*` codes though nothing emits them). Inputs: `window = brief.ranked_window ?? assignment[site/slug]` (null only when the page is absent from the inventory); `plannedPage = site.linkPlan.site_placement === 'rank' && slug === site.linkPlan.rank_topn_slug`; `clientLinkExpected = plannedPage`; `clientUrl = dossier client website`; `clientName = dossier.client.name`; `label = site.geography.ranking.label` (parsed). Codes go through `add()` verbatim; `ITEM_KIND` gains `ranked_list_window_mismatch: 'links'`.
- D6 — `checkRankedList` logic (order of emission):
  1. `rankedListItems` on the rendered body → `null` ⇒ `ranked_list_section_missing` and stop.
  2. `ranked_list_numbering` when `items[0].provider !== null && start !== order.indexOf(items[0].provider)+1`.
  3. `ranked_list_extra_item` per item with `start+index > order.length` (existing detail).
  4. `ranked_list_item_wrong_provider` per item where `provider !== order[start-1+index]`, with the existing client-item exemption (`index === clientRank - start && itemLinksClient(item)` — the client link counts as naming the client).
  5. `window !== null` and (`start !== window.start` or `items.length !== min(window.length, order.length - window.start + 1)`) ⇒ `ranked_list_window_mismatch: expected start <s> length <l>, printed start <s> length <l>`.
  6. Planned-page client rules (`plannedPage`): `windowCovers = window === null ? items.some(i => i.provider === clientName) || (clientRank >= start && clientRank < start + items.length) : clientRank >= window.start && clientRank < window.start + min(window.length, N - window.start + 1)`. Covering ⇒ `ranked_list_excludes_client` when the client's rank is outside the printed run, plus `ranked_list_client_link_wrong_item` when `clientLinkExpected` and the client's item lacks the link (existing semantics). Excluding ⇒ the client printed anywhere in the list already fails rule 4 (`ranked_list_item_wrong_provider`: its expected slot names another provider), so the client rule here is only `ranked_list_client_link_wrong_item` when `clientLinkExpected` and the client anchor is missing, sits inside the `<ol>` or a `<footer>`, or sits in a `<p>` whose text does not contain `label`.
  7. A `window` that covers `k` only via `min()` clamping counts by the clamped printed range.
- D7 — Assembly `assemble-page.ts`: the ranked block becomes `checkRankedList` with `window = brief.ranked_window` (undefined ⇒ null: legacy briefs keep the old no-window contract), `plannedPage = slug === brief.planned_topn_slug`, `clientLinkExpected = effectiveLink !== undefined && injectionRefusal === null`, `clientUrl`, `clientName = brief.client_name ?? order[0]`, `label` from `brief.provider_context.ranking` via `parseRanking`. Emission maps `{code, detail}` → `addFinding('links', 0, code + (detail ? ': ' + detail : ''))` with paragraph-0 scope, skipping the whole check on swap repairs (existing gate).
- D8 — `evaluateClientLinkPlan` rank placement leg: unchanged when `found === null || item defined` — the anchor must descend from the client item. New: when `found !== null` and `found.items[k - found.start]` is `undefined` (the printed list's start/length exclude `k`), the placement holds iff the anchor is outside every `<ol>` and outside `<footer>` (`anchor.closest('ol') === null && anchor.closest('footer') === null`); an in-ol or in-footer anchor fails `position_mismatch` as today.
- D9 — `repairBrief`: the synthesized no-brief page base gains `client_link` (from the link plan's body-position entry when present), `client_url` (plan `client_url` ?? dossier client website), `client_name` (dossier), `planned_topn_slug` (plan `planned_topn_slug` ?? `rank_topn_slug` ?? null), and `ranked_window` for `topn_list` page-kind units (from the computed assignment). A copied prep brief without `ranked_window` gets it added from the assignment; one that carries it keeps it (copy semantics unchanged).
- D10 — Instruction docs: `page-kind-topn_list.md` restates the list duty as the brief's `ranked_window` (keep "starting at any rank" and "contiguous run of `ranking.order`" phrases), and on a window excluding the client's rank the planned page writes `[[BODY_LINK_HOST]]` inside the methodology sentence that names `ranking.label` instead of inside a rank item; `repair-links.md` names `ranked_list_window_mismatch` (rewrite the run to the brief's `ranked_window`) and the prose client-link location for excluding windows; `check-link-payload.md`'s rank bullet states the excluded-window acceptance.
- D11 — The e2e runner generates each top-N body from `brief.ranked_window` and the dossier order (methodology naming the label; sentinel in the client item when covered, in the methodology sentence when excluded; intro states the range in words). Its rank-route assertion accepts the item position when the printed list covers `k` and the paragraph position otherwise. `body-topn.md`/`body-topn-client.md` become dead files and are deleted.
- D12 — Existing `topn_list` fixtures in `verify-network.test.ts` that must stay green get `ranked_window` pinned to the window their seeded body prints (brief-carrying pages) — never a body rewrite, which would change what the case proves. Brief-less pages keep the legacy path.

## Units and waves

- **U1** (wave 1): `.claude/skills/_shared/libraries/ranked-window.ts`, `.claude/skills/_shared/libraries/ranked-window.test.ts`. Assign + check functions per D1/D2/D6. Nothing else lands first.
- **U2** (wave 2): `write-satellite-content/scripts/prepare-briefs.ts`, `data/page-brief.schema.json`, `test/prepare-briefs.test.ts`. Needs U1.
- **U3** (wave 2): `write-satellite-content/scripts/verify-network.ts`, `test/verify-network.test.ts`. Needs U1 (the committed test file calls verify on windowed + legacy fixtures).
- **U4** (wave 2): `write-satellite-content/scripts/assemble-page.ts`, `test/assemble-page.test.ts`. Needs U1, which also lands `page-brief.schema.json` so windowed briefs validate for both consumers.
- **U5** (wave 2): `test-audit-satellite-network/scripts/link-payload-core.ts`, `subroutines/validation/check-link-payload.md`, `test/run-fixtures.ts`. Needs nothing (pure core + doc + CLI fixture).
- **U6** (wave 2): `subroutines/targeted/page-kind-topn_list.md`, `subroutines/targeted/repair-links.md`, `test/cross-site-copy-rule.test.ts`. Needs nothing.
- **U7** (wave 3): `arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`, deletes `test/fixtures/one-client-link-e2e/body-topn.md` and `body-topn-client.md`. Needs U2 (windowed briefs) + U4 (assembly) + U5 (audit) — its run is the end-to-end replay.

Final ownership: **U1** = `ranked-window.ts`, `ranked-window.test.ts`, `page-brief.schema.json`. **Wave 1: U1. Wave 2: U2, U3, U4. Wave 3: U5, U6. Wave 4: U7.** U5/U6 have no code dependency; they sit in wave 3 only because of the 3-per-wave cap.

Every wave ≤ 3 units, disjoint owned paths, no shared test resource (each unit owns its test files; the tmp repo fixtures are per-run scratch, not shared).

## Criterion proofs

### C1 — distinct assigned openings across the network, client covered once

- Observation: run real `prepare-briefs.ts` (`runPrep`) on a fixture network of three same-city rank sites plus one non-rank site, dossier `active` with `order` of 8 and the client at rank 1; read the emitted `briefs/*.json` and assert every `topn_list` brief's `ranked_window`, distinct opening runs, ≥3 printed, ≤1 covering-planned window, and that the peer page's body/peer brief files are byte-unchanged.
- Test: `prepare-briefs.test.ts` new `describe('ranked window assignment')` — seeds `writeSite` sitemaps with `topn_list` pages, `writeLinkPlan`-style rank link plans, a `writeDossier` helper (active: true) replacing `writePools`' empty geography. Peer leg: a ledger cycle where a fourth site is `deployed` (non-affected) carrying a `topn_list` page printed at {3,4}; assert prep leaves its files untouched and gives affected pages openings distinct from it.
- Proof command: `bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` via `akrogon run-check`. Size: minutes. Rerun trigger: prep inputs (sitemap, link plan, dossier, config) change — the test is the consumer; the fixture replay is in-process.
- Conditions checked against D3/D4/D2:
  - "windows ride in the brief" — violation = `briefJson` drops `ranked_window`; case asserts the field on every topn brief and absent on non-topn briefs. Red shown by absence (product state missing at planning; the assertion fails on omission, not only on wrong value).
  - "distinct starts where the order allows" — violation = the assignment repeats an opening; case asserts pairwise-distinct opening runs. The repeated-assignment implementation IS the violation and fails this case; no temp edit possible at planning (the function does not exist yet).
  - "at most one planned page covers" — violation = two planned pages covering; case counts covering windows across planned pages. Same reasoning.
  - "peer windows unchanged" — violation = prep rewrites a peer file; case snapshots peer bytes and compares after `runPrep`. Temp edit moot: a run that writes the peer path IS the violation.
  - "earned order unchanged" — providers.json is read-only input; `writeProviders`/`writeDossier` bytes compared after the run. Same reasoning.

### C2 — excluding planned page passes all three gates; in-list client or footer link fails

- Observations: `assemble-page.ts` on a `topn_list` brief carrying an excluding `ranked_window` plus a body with `[[BODY_LINK_HOST]]` inside a `ranking.label`-naming paragraph → `ASSEMBLY_OK`; the same body with the sentinel in a rank item, a client item printed in the list, or the link paragraph missing the label → `ASSEMBLY_FINDING`. `evaluateClientLinkPlan` on a rank route whose rendered list excludes `k`: prose anchor passes; footer or in-list anchor violates. `verify-network` checkPage: a committed topn page whose brief window excludes and whose body has the label-naming prose link verifies clean; the same page with the link in a footer or the client in the list produces `ranked_list_*` repairs.
- Tests: `assemble-page.test.ts` (covering-window still passes; excluding-window pass + three failure legs); `link-payload-core.test.ts` new (pure `evaluateClientLinkPlan` cases); `run-fixtures.ts` new case (real `check-link-payload` CLI on a synthesized site whose rendered planned page prints an excluding list with the prose link — passes; then the anchor is moved into `<footer>` — `CLIENT_LINK_PAYLOAD_MISSING`); `verify-network.test.ts` (excluding-window page clean; footer-link and in-list-client legs).
- Proof commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/{assemble-page,verify-network}.test.ts` and `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (+ `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/` for the pure cases). Size: minutes. Rerun trigger: the check, audit rule, or fixture bodies change.
- Conditions checked against D6/D7/D8:
  - "paragraph names `ranking.label`" — violation = the check accepts a label-less link paragraph; case gives the sentinel a paragraph that omits the label. Red by absence at planning; the vacuity guard is the paired pass case (only the label differs).
  - "client absent from the list when excluded" — violation = client item accepted; case prints the client as a mid-list item. Same reasoning; paired covering case proves the exclusion path is being judged.
  - "outside any footer" — violation = footer anchor accepted; `evaluateClientLinkPlan` footer case. The shipped code already fails any prose link on this shape, so a temp edit cannot isolate: instead the pure case asserts `violations` on the footer variant while the paired prose variant asserts none — recorded below.
  - "covering window keeps the item rule" — violation = covering case stops requiring the item link; the existing covering test plus a no-link covering leg (`ranked_list_client_link_wrong_item`).

### C3 — `ranked_list_window_mismatch` at assembly and verify; repair brief carries the window

- Observations: assembly on a windowed brief whose body starts elsewhere / prints a different count → `ASSEMBLY_FINDING links … paragraph-0 ranked_list_window_mismatch: expected start <s> length <l>`. `verify-network` on a windowed brief whose page body prints a different run → repair items name `ranked_list_window_mismatch` with expected start/length; `kind` resolves `links`; the written repair brief `repairs/<slug>.json` carries `ranked_window`.
- Tests: `assemble-page.test.ts` (start-mismatch and length-mismatch legs); `verify-network.test.ts` (repair items + kind + repair-brief `ranked_window` equality).
- Proof command: same bun test commands. Size: minutes. Rerun trigger: the check or `repairBrief` changes.
- Conditions checked: "code names expected start and length" — assertion on the detail string; "routes to link repair" — `kind === 'links'`; "repair brief carries that window" — `repairBrief.ranked_window` equals the brief's window (violation = dropped field; absent-at-planning red).

### C4 — legacy brief-less network: network-wide assignment check, repairs route, no replan

- Observations: a fixture network whose briefs carry no `ranked_window` and whose pages print rank-1 starts fails `verify-network` with `ranked_list_window_mismatch` findings naming the *assigned* windows (computed by D2's spec values); repair briefs for a planned page that never had a prep brief carry `ranked_window`, `client_link`, `client_url`, `client_name`, `planned_topn_slug`; a non-planned no-brief page's repair carries `ranked_window` and no `client_link`; nothing else under the sites' `04-content` is written besides `briefs/repairs/*.json`.
- Test: `verify-network.test.ts` new `describe('legacy ranked windows')` — two sites sharing the order, three topn pages (two planned on two rank sites, one non-planned), all printed `1. Client Co …` rank-1 runs, no `ranked_window` anywhere. No cycles → `affectedSites` returns all config sites, so every page is unfixed input and the assignment is asserted verbatim.
- Expected assignment (D2 spec, used in assertions): cover target = first canonical planned page → `{start:1,length:5}`; other pages get `{4,5}`, `{5,4}` … in canonical order.
- Proof command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. Size: minutes. Rerun trigger: the assignment or `checkPage`/`repairBrief` changes.
- Conditions checked against D5/D9: "checked against the network-wide assignment" — the expected values above are literals in the test; a verify that re-derives per-page or reads the printed body passes nothing (the mismatch items would be absent). "Including planned pages with no prep brief" — the no-brief planned page's repair brief asserts the projected client fields. "Without body edits outside the repair lane" — the test compares committed `pages/*.md` bytes before/after the run.

### C5 — short order yields repetition, never invention

- Observations: a dossier order of 4 with three same-city topn pages: two pages' assigned windows necessarily repeat (distinct openings are impossible — only starts 1 and 2 exist); every `topn_list` brief carries `start >= 1`, `start + printed - 1 <= order.length`, printed `>= min(3, order length)`; no page's window names a provider outside `order` (structurally impossible — windows are `{start,length}` into the order; the assertion is on bounds and the writers print the run).
- Tests: `prepare-briefs.test.ts` (order-4 fixture; assert bounds and that at least one repetition occurred). The brief-level assertion in prep suffices; verification mechanics are identical for short orders.
- Proof command: prep test command. Size: minutes.

### Doc checklist (affected human/agent docs, one line each)

- `subroutines/targeted/page-kind-topn_list.md` — windowed-list + excluding-window prose-link instruction (D10).
- `subroutines/targeted/repair-links.md` — `ranked_list_window_mismatch` + prose client link (D10).
- `test-audit-satellite-network/subroutines/validation/check-link-payload.md` — rank bullet (D10).
- `test/cross-site-copy-rule.test.ts` — consumer pin for the instruction changes (not a doc; listed for completeness).
- No other doc: `kit/quickref.md`, `repair-paragraphs.md`, `repair-review.md`, `write-satellite-content/SKILL.md`, `write-satellite-batch/SKILL.md`, `docs/`, and renderer docs carry no ranked-window contract.

## Criterion→test name index

- C1 → `prepare-briefs.test.ts` describe `ranked window assignment` (+ C5 short-order test).
- C2 → `assemble-page.test.ts` describe `ranked window assembly`; `test-audit-satellite-network/test/link-payload-core.test.ts` describe `evaluateClientLinkPlan rank placement`; `run-fixtures.ts` cases `client-link rank rank-excludes-prose` (pass) and `client-link rank rank-excludes-footer` (fail); `verify-network.test.ts` describe `ranked window verification`.
- C3 → same two files' mismatch legs.
- C4 → `verify-network.test.ts` describe `legacy ranked windows`.
- C5 → `prepare-briefs.test.ts` short-order test.

## Recorded red runs

All failing commands logged under `implementation/` by `akrogon run-check --name cheap`:

- `bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts` → `Cannot find module './ranked-window'` (U1; 0 pass, module absent).
- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts --test-name-pattern "ranked window"` → 3 fail: briefs carry no `ranked_window` (C1/C5).
- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts --test-name-pattern "ranked window"` → 5 fail: `ASSEMBLY_BRIEF_SCHEMA_INVALID` on `ranked_window`, and no window checks (C2/C3); the legacy-window test passes as the control leg.
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts --test-name-pattern "window|legacy ranked"` → 3 fail: verify emits no window findings and repair briefs carry no window (C2/C3/C4). Fixture notes recorded for the implementer: default chrome `/topics` nav and repeated `## Our ranked list` headings plus repeated "X follows" item tails trip the copy gate, so every seeded top-N page got slug-unique headings and item prose; `writeSitemap`/`PageSpec` gained a `providers` field because `loadSitemap` requires it on `topn_list`.
- `bun test ./.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts` → 1 fail: `rank-excludes-prose` earns `position_mismatch` today (any prose link fails placement — the audit has no excluded-window acceptance; the footer/in-list legs already fail as the control legs) (C2).
- `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` → `fixture failures: client-link rank rank-excludes-prose` — the real CLI fails the excluding-window prose shape with `position_mismatch` (C2).
- `bun test ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts --test-name-pattern "ranked window"` → 3 fail: `ranked_window`/`ranked_list_window_mismatch` absent from the writer, repair and audit instructions (doc leg).

No e2e red run: `one-client-link-e2e.test.ts` only fails once the implementation emits windowed briefs (the U7 runner rewrite then proves the full chain); running it pre-change would pass, which is the point of the recorded note.

## Implementation notes (2026-11-05, implement pass)

- 2026-11-05 check.repair: F3 enforces the rendered audit paragraph location and client absence required by design’s “1a location” correction, F4 passes the effective planned URL into verification as required by “2a legacy context”, and F5 explicitly rejects any excluded client mention inside a ranked item as required by “1a location” and brief criterion 2. These required steps were missing from D8/D5/D6 respectively.

Corrections discovered during implementation; refine the decisions named without weakening criteria.

- D2 enumeration order: candidates enumerate by descending printed end, then ascending start (tail-first spread), not ascending start. Selection rule unchanged (first unused-opening non-covering). The committed verify-network test pins `{4,5}`/`{5,4}` after the `{1,5}` cover, unreachable under ascending enumeration; U1/U2 pins hold under both.
- D6 surface: `verify-item-kinds.json` does not exist. `ITEM_KIND` inside `verify-network.ts` is the code→kind table; `ranked_list_window_mismatch: 'links'` landed there.
- D8 label: `LinkPlan` carries no `rank_label`. The audit's excluded-window acceptance is position-only (anchor outside every `ol`/`footer`); the labeled-paragraph requirement is enforced writer-side by `checkRankedList`, whose `label` arg comes from `parseRanking(brief.provider_context.ranking).label`.
- D9 ownership: `repairBrief`, `checkPage`, `repairSpecAbs` live in `verify-network.ts`, not `assemble-page.ts`. Synthesized repair bases (`client_link`, `client_url`, `client_name`, `planned_topn_slug`, `ranked_window`) and the client_link deletion on non-planned copies landed in verify's `repairBrief`. `assemble-page.ts` never writes briefs; its U4 change is inside `assemble()` (delegates to `checkRankedList`, `window = brief.ranked_window ?? null`, emission `code: detail` at paragraph-0 under `links`).
- Inventory: `assignRankedWindows` inventory built in verify (`rankedInventory`) and prepare-briefs only; assemble reads the window from the artifact brief (no own inventory — standalone assemble runs have no sitemap network context; the plan's "assemble computes the same assignment" was wrong: a standalone assemble brief with no `ranked_window` checks window `null`, matching the legacy contract).
- `clientName` fallback: when a brief/inventory carries no client name, the client resolves to `order[0]` — the head-of-order invariant every fixture and dossier write keeps.
- U5/U6 split: `check-link-payload.md` and audit `SKILL.md` moved wholly into U6's owned paths (U5 = `link-payload-core.ts` only) — same wave, disjoint files.
- U5 §7 correction: `one-network-audit-e2e.test.ts` does not exist; the audit e2e coverage is `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only client-link` (30/30 green incl. `rank-excludes-prose`/`rank-excludes-footer`).
- U7 note: the e2e suite is one test of 23 expects, not eight; the excluded-window prose path is covered by unit+fixture tests, never exercised in the e2e chain because the fixture client is rank 1 (every cover includes it).
