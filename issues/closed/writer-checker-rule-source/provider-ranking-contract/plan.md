# Plan: provider-ranking-contract

Leaf of chart writer-checker-rule-source. Slot A synthesis from `brief.md` and
`design.md` in this folder. All proofs free and in-process; no model stage, no
env values (akrogon status: no `Missing:` lines).

The three copies are now three genuinely different rules, confirmed by the
planned tests: `validateProviders` (build-providers.ts:246) is the design's
rule — rankable-only membership plus `compareRanked` ordering; the sitemap's
`loadProviderOrder` (generate-sitemap.ts:459) sorts evidence with a bare stable
sort (no review-count/name tie-breaks) and computes membership from its own
`nullCriterion`; `validateDossierGeography` (content-weaver-contract.ts:578)
requires evidence for every provider, which is report 584's producer-accepted /
loader-refused contradiction. `verify-network.ts` holds no fourth copy — it
trusts `loadProvidersDossier` then reads `ranking.order` directly.

## Decisions

- **D1. One definition, new shared module.** `.claude/skills/_shared/libraries/provider-ranking.ts`
  exports `rankableProviderNames(providers, criterion)` (producer's
  `expectedEvidenceProviders` verbatim), `compareRanked(left, right, direction,
  secondary)` (producer's comparator verbatim) and
  `checkProviderRanking(providers, ranking): string | null`, which returns a
  reason string for the first violation class found or `null` when the rule
  holds. It checks, in producer order: duplicate evidence (case-insensitive),
  evidence for a name not in `providers`, exactly one finite entry per
  rankable name, `order` a duplicate-free permutation of `providers`, then
  `order` equals `evidence` sorted under direction (value, review count desc on
  `google_rating` ties with null counted as -Infinity, then name) followed by
  the unranked names in the order they are listed. The stored evidence array
  order is never compared. `_shared/libraries` is the precedent home for rules
  every suite imports (`ranked-window.ts`, `ranked-list.ts`); it lands outside
  all three owning skills so no script's module graph reaches into a sibling.
- **D2. Producer rewires, keeps its own messages.** `build-providers.ts`
  deletes its local `compareRanked` and `expectedEvidenceProviders`, imports
  both from the library (its `rankGeography`/`rankWithOverride` sorts keep the
  identical comparator), and `validateProviders` replaces the evidence
  duplicate/membership/order-equality block with `checkProviderRanking`,
  prefixing the returned reason with `${geography.target_city}: ` and throwing
  through the existing `schemaInvalid`/`PROVIDERS_SCHEMA_INVALID` path. Name
  uniqueness, client-exactly-one, permutation, GBP and `maps_read` checks stay
  where they are — D3 keeps order/permutation in the library but the producer's
  separate permutation check is also kept so its error text stays.
- **D3. The shared check returns reasons, callers keep their own envelopes.**
  Reason strings reuse the producer's phrasing where the classes overlap
  (`duplicate evidence for X`, `evidence must have exactly one numeric entry
  per rankable provider`, `ranking.order does not equal evidence sorted under
  direction`) plus `evidence for provider X with no criterion value` —
  producer-distinct text the loader's `missing/extra evidence entry` pair
  folds into. Callers prefix (`${city}: `, `geography ${city} `) or map the
  reason into `SitemapGenerationError.details.reason` /
  `providersInvalid(cause)`. No caller's failure code changes.
- **D4. Sitemap loads through the same call.** `loadProviderOrder` replaces
  its `nullCriterion`/membership/`sortedByValue` block with
  `checkProviderRanking`, throwing `SitemapGenerationError('PROVIDERS_SCHEMA_INVALID',
  { reason })`. The drawable filter and the `nullCriterionAllowed`
  null-criterion refusals stay local — that is criterion 6's separate rule and
  its reasons (`null google_rating under google_rating criterion`) are
  asserted verbatim by the tests. The naive stable sort disappears; the
  sitemap now refuses tied-value orders a plain sort accepted, which the
  producer already refused (one rule).
- **D5. Loader loads through the same call.** `validateDossierGeography`
  replaces its `missing evidence entry`/`extra evidence entry`/monotone-value
  block with `checkProviderRanking`, throwing
  `providersInvalid(\`geography ${city} ${reason}\`)`. The `evidence` shape
  checks in `validateDossierRanking` (entry fields, `observed_at` pattern) and
  the permutation check stay. This is the single edit that makes the
  unrated-competitor dossier load in all three scripts.
- **D6. Chain proof runs the real five-leg path.** One test in
  `verify-network.test.ts` builds real producer output
  (`buildProviders` on the shipped two-city fixtures), mutates the Denver
  `no_listing` provider into a drawable zero-review profile read (GBP +
  `maps_read.url` = place URL, `google_review_count` {value:0}), then runs
  `prepareBriefsMain` → `assembleMain` → `finalizeMain` → `verifyMain` →
  `renderSites(dev_source)`. The sitemap fixture lists one topn page; with
  client `Acme Plumbing` at rank 1 the `footer` placement leaves the page
  unplanned, so `assignRankedWindows` deterministically grants the widest
  non-covering candidate `{start:8, length:5}` on the 12-name order — the
  window whose item 5 is the unrated rank 12. The page body prints names
  only; the render leg grafts the assembled page + evidence + weave-manifest
  row + writer body onto the committed `homepage-chain/seed/sites/site-2`
  (the seed that ships a `topn_list` template) so the slug
  `water-heater-installers` keeps its committed schema payload.
- **D7. Existing tests updated where the new rule replaces a stale one** —
  the new producer refusal cases land inside the existing `test.each`
  mutation table; no existing case is deleted (every red the base produced
  it still produces under the shared check).
- **D8. `arch-discover-providers/SKILL.md` line 30 keeps its wording.** "One
  evidence entry per provider in every geography" describes the operator-
  supplied override input (`--operator-ranking` evidence), not the dossier
  rule; the override contract already supplies an entry per provider and
  stays as written.
- **D9. Serial units in wave order; mocks prove single-definition.**
  `mock.module` on the library's absolute path stubs `checkProviderRanking`
  for all three callers in one test — verdict flips in both directions prove
  the call sites share it. If `mock.module` turns out not to intercept
  already-imported ESM under bun 1.4.4, the fallback is `spyOn` on the
  module namespace; implementation resolves and records the choice.

## Read-first paths

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`
  (`compareRanked` ~L222, `expectedEvidenceProviders` ~L235, `validateProviders`
  ~L246, `assertMapsReadConsistent` ~L154, `CLIENT_NOT_RANKABLE` ~L370/415)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  (`loadProviderOrder` ~L459, evidence checks ~L490-516, `drawable` ~L486)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  (`validateDossierGeography` ~L578, `loadProvidersDossier` ~L617,
  `resolveBinding` ~L858 — `google_rating`/`google_review_count` null
  measurement and `ranking_evidence` absent entry already fail
  `CLAIM_BINDING_UNKNOWN_FACT`)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
  (`loadProvidersDossier` ~L763, `RankedPageInventory` + `assignRankedWindows`
  ~L769-795, `ranked_window` brief field ~L1052)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  (`loadProvidersDossier` ~L360, `rankedInventory` ~L548, `checkPage` ~L625,
  `rankedDataRows` ~L1490)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
  (`checkRankedList` call ~L508, `finalBodyFor` ~L275)
- `.claude/skills/_shared/libraries/{ranked-window,ranked-list}.ts`
  (`assignRankedWindows` candidate ordering, `checkRankedList`, `ol[start]`)
- `.claude/skills/write-satellite-content/test/{verify-network,assemble-page,content-weaver-contract}.test.ts`,
  `run-in-process.ts`, `direction-fixture.ts`
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`
  (`copyTree`, `activateRunRoot`, `writeHomeDisplay`);
  `workspaces/seo/satellite-network/test/fixture-network/homepage-chain/{seed,site-packages}`
- `learnings/LESSONS.md` — no lesson names this mechanism; the chart's
  writer-contract lesson (missing required fields invite repair globs) is
  about brief contents, not this rule.

## Needed interfaces

```ts
// .claude/skills/_shared/libraries/provider-ranking.ts (new)
export interface RankingProviderLike {
  name: string;
  google_rating: { value: number } | null;
  google_review_count: { value: number } | null;
}
export interface RankingEvidenceEntry { provider: string; value: number }
export interface RankingLike {
  criterion: string;
  direction: 'desc' | 'asc';
  evidence: RankingEvidenceEntry[];
  order: string[];
}
export function rankableProviderNames(
  providers: readonly RankingProviderLike[],
  criterion: string,
): string[];
export function compareRanked(
  left: RankingEvidenceEntry,
  right: RankingEvidenceEntry,
  direction: 'desc' | 'asc',
  secondary: (provider: string) => number,
): number;
export function checkProviderRanking(
  providers: readonly RankingProviderLike[],
  ranking: RankingLike,
): string | null;
```

All three existing provider shapes are already structurally compatible
(`Sourced<number>` assignable to `{value: number}`).

## Implementation checklist (waves)

- **Wave 1 — U1 (shared module).** Write `provider-ranking.ts` (D1). Its
  `provider-ranking.test.ts` rule matrix goes green. Owned paths:
  `.claude/skills/_shared/libraries/provider-ranking.ts`.
- **Wave 2 (≤3 workers, disjoint paths).**
  - U2 producer: `build-providers.ts` rewire (D2).
  - U3 sitemap: `generate-sitemap.ts` rewire (D4).
  - U4 loader: `content-weaver-contract.ts` rewire (D5).
- **Wave 3 — U5 (integration).** Run every criterion command, land the
  C5/C6 single-definition and deliberate-break records in
  `implementation/report.md`, run `bun run hooks:typecheck`, confirm suite
  greens. No new product code expected; if a test exposes a miss it repairs
  in the owning unit's file only.

Doc/schema surfaces: none. `page-brief.schema.json` already permits
`ranked_window`/`provider_context`; the dossier schema does not reject
value-less fields, so a saved dossier with an unrated provider validates.

## Test changes (already written and run; committed before product code)

File: `.claude/skills/_shared/libraries/provider-ranking.test.ts` (new)

- **T1 (all criteria).** Hand-written rule matrix: `rankableProviderNames`
  per criterion; `compareRanked` tie-breaks; `checkProviderRanking` accepts
  unrated tail (both tail orders), reversed evidence storage, count-0
  profile, asc direction; refuses evidence-on-unrankable, missing entry,
  duplicate, non-finite, wrong order, ghost name, unrated-before-ranked,
  name-tie-broken order. Red at base: module absent.

File: `.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts` (new)

- **T2 (criterion 1).** `generateSitemap` on real `buildProviders` output —
  review pages draw drawable names only, topn `providers` equal the dossier
  order; `loadProvidersDossier` on the same bytes returns the Denver order
  with the unrated tail last. Red at base on the loader leg (the bug); the
  sitemap leg is already green.
- **T3 (criterion 3).** `test.each` over four dossier violations — wrong
  order, evidence on the unrankable (value below the rated minimum so the
  base loader's own monotone check cannot mask the membership difference),
  missing entry, non-finite value — asserted `PROVIDERS_SCHEMA_INVALID` on
  `validateProviders` + `generateSitemap` + `loadProvidersDossier` each.
  Reds at base: unrankable-entry (base loader accepts — the `names.every`
  check sees all names covered) and non-finite (base producer accepts
  `Infinity` — AJV `type:number` never checks finiteness).
- **T4 (criterion 3).** Reversed evidence storage accepted by all three.
  Red at base on the loader leg (`missing evidence entry` fires before
  storage order is even reached — the bug).
- **T5 (criterion 5).** `mock.module` stub `checkProviderRanking → null`
  accepts the wrong-order dossier under all three callers; stub
  `→ 'forced violation'` refuses the clean dossier under all three with the
  reason surfacing through each caller's own envelope. Red at base: module
  absent.
- **T6 (criterion 6).** Dossier provider with no `maps_read` record and a
  null criterion value stays refused with `details.reason === 'null
  google_rating under google_rating criterion'` — the preserved refusal,
  reason text pinned.

File: `.claude/skills/arch-discover-providers/test/build-providers.test.ts`

- **T7 (criterion 3).** Three new `test.each` rows on the built dossier:
  duplicate evidence entry; evidence entry for the unrated Aurora;
  unrated name ordered before ranked ones — all `PROVIDERS_SCHEMA_INVALID`.
  Green at base (producer already implements the rule; single-source keeps
  it).
- **T8 (criteria 1, 3).** `evidence storage order and unrated tail order are
  not part of the rule`: reversed evidence and a second unrated provider
  ordered last in listed (non-alphabetical) order both validate. Green at
  base; keeps the honest-shape leg pinned while the rule is re-derived.

File: `.claude/skills/write-satellite-content/test/verify-network.test.ts`

- **T9 (criteria 1, 2).** `provider-ranking chain` describe (D6): asserts
  `brief.ranked_window === {start:8,length:5}` and
  `provider_context.ranking.order` equals the dossier order, `ASSEMBLY_OK`,
  verify clean, then the rendered `ol[start=8]` whose fifth `li` names the
  unrated provider and carries no digit, plus the JSON-LD `ItemList`
  position-12 entry. Red at base at the prep leg
  (`loadProvidersDossier` refuses inside `prepareBriefsMain`).
- Imports added: `prepareBriefsMain`, `writeDirectionForSite`,
  `buildProviders`, `renderSites`, `SITE_PACKAGE_DIR`, `fixture-ctx`
  helpers, `CHAIN_SITE_PACKAGES`, `node-html-parser`; `PREPARE` registered
  in `SCRIPT_MAINS`.

File: `.claude/skills/write-satellite-content/test/assemble-page.test.ts`

- **T10 (criterion 4).** `unrated-provider rating refusal` describe: an
  unrated `provider_context` provider printed as a window item with no
  rating assembles clean; a `google_rating` claim binding and a
  `ranking_evidence` binding on that provider each refuse
  `claim_binding_unknown_fact`. Green at base (the refusal exists); temp-edit
  probes below prove the tests detect its removal.

## Done-criteria → observation

All runs `akrogon run-check --name <label> -- bun test
./.claude/skills/<file>` from the worktree root; runner exists at
`AKROGON_BASE` (bun:test, in-process mains, tmp-repo fixtures). Rerun
trigger for every criterion: any change under `provider-ranking.ts` or the
three rewired scripts; T5 additionally reruns on any change to the three
call sites' wiring.

### C1 — the dossier with an unrated competitor loads through all three scripts

- Observation: `validateProviders` no-throw, `generateSitemap` returns pages
  drawing drawable order, `loadProvidersDossier` returns the Denver
  geography with `ranking.order` tailing the unrated name; the chain test
  additionally crosses prep → assembly → finalize → verify with real
  producer bytes. Commands: T2, T9. Size: seconds.
- Condition check: the decision that can break acceptance is the shared
  membership rule being skipped by a caller → T5's two-direction stub flips
  verdicts only through the shared function, so a bypassed caller fails T5
  directly.

### C2 — windowed ranked page carrying the competitor flows to render

- Observation: prep assigns `{start:8,length:5}` on the 12-name order;
  assembly's `checkRankedList` accepts the printed run; verify clean;
  `dist/water-heater-installers/index.html` prints `ol[start=8]` item 5 =
  `Aurora Budget Plumbing` with no digit, and `ItemList` position 12 lists
  it. Command: T9. Size: seconds.
- Condition check: the one decision that could break it is the inventory
  order feeding `assignRankedWindows` — the unrated tail keeps its dossier
  slot so rank 12 lands in the granted window; T9 asserts the window value
  verbatim so a different assignment fails loudly instead of silently
  re-windowing.

### C3 — one evidence rule in all three scripts

- Observation: four violation classes refused `PROVIDERS_SCHEMA_INVALID` by
  every script; stored evidence order irrelevant; unranked tail order
  preserved; equal values sort by review count then name under the shared
  comparator. Commands: T1, T3, T4, T7, T8. Size: seconds.
- Condition check: T3's per-leg assertions isolate which script diverges;
  the unrankable-entry case fails base only at the loader and the
  non-finite case only at the producer — each exposes a different
  rule-shape drift rather than a shared symptom.

### C4 — no rating path for a provider with no rating

- Observation: assembly refuses `claim_binding_unknown_fact` on
  `google_rating` and `ranking_evidence` bindings for the unrated provider;
  the honest no-rating item assembles. Command: T10. Size: seconds.
- Condition check: the refusal exists today; the probes below show each
  test fails when its refusal branch is removed — the leaf's rule must not
  open a path around `resolveBinding`.

### C5 — all three evaluate through one definition

- Observation: `mock.module` stub flips every caller's verdict on the same
  dossier in both directions; the stub is never reimplemented per script.
  Command: T5. Size: seconds.
- Condition check: if the intercept mechanism fails under bun 1.4.4
  (`mock.module` vs `spyOn`), implementation records the chosen mechanism in
  `implementation/report.md`; the criterion assertion (all three share the
  definition) is unchanged.

### C6 — preserved behaviors stay preserved

- Observation: `no_listing` draws nothing (existing `maps-read.test.ts`
  suite green), a no-record dossier still refuses with the
  `null google_rating under google_rating criterion` reason (T6), an
  unrated client still halts `CLIENT_NOT_RANKABLE` (existing producer
  cases), `resolveBinding` refusal code unchanged (T10). Command: T6 +
  `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts`.
  Size: seconds.
- Condition check: T6 pins the refusal reason text; the maps-read suite
  pins draw behavior — a shared-check rewrite that swallowed either shows
  immediately.

### C7 — no regressions

- Observation: the four suites' existing cases stay green — provider
  discovery, satellite anatomy, satellite content, render. Commands: the
  baseline runs below plus `akrogon run-check --name cheap` at merge.
  Size: cheap gate minutes.
- Condition check: test changes touched only these files; the green
  first-run record below names the exact expected reds, so any other red
  is the leaf's own regression.

## Red-run record

All runs `bun test ./.claude/skills/<file>` in this worktree at base
`d41fd0ce3f`, bun 1.4.4, 2026-11-12. `akrogon run-check` naming happens at
implement time per criterion (each command above); the raw baselines:

- `provider-contract.test.ts`: 5 pass, 4 fail.
  - `the same dossier loads through the weaver dossier loader` —
    `PROVIDERS_SCHEMA_INVALID: geography Denver missing evidence entry`
    (report 584 verbatim on real producer output).
  - `all three scripts refuse an evidence entry for a provider with no
    criterion value` — base loader accepted the dossier (the `names.every`
    check can't see unrankable-vs-ranked); producer and sitemap refused.
  - `all three scripts refuse a non-finite evidence value` — base
    `validateProviders` accepted `Infinity` (no finiteness check in the
    producer copy at all).
  - `all three scripts accept evidence stored in any order` — base loader
    refused `missing evidence entry` (the bug fires before storage order
    matters).
  - `all three scripts evaluate dossiers through the shared check` —
    module absent (expected: spec-first test).
- `provider-ranking.test.ts` (shared lib): file red — `Cannot find module`
  (spec-first; no probe alternative exists for an absent module).
- `verify-network.test.ts`: 154 pass, 1 fail — chain test red at prep with
  `PROVIDERS_SCHEMA_INVALID: geography Denver missing evidence entry`.
  Deliberate-edit proof: with `validateDossierGeography`'s evidence block
  temporarily rewritten to the new rule (rankable-only membership,
  evidence-sort order, unranked tail), the identical test passed every leg
  — prep wrote `ranked_window {8,5}`, `ASSEMBLY_OK`, verify clean, and the
  rendered page printed the unrated provider at `ol start=8` item 5 with
  no rating plus JSON-LD `ItemList` position 12. Edit reverted; the test
  fails at prep again.
- `assemble-page.test.ts`: 192 pass, 0 fail including the three new cases.
  Temp-edit probes: bypassing `resolveBinding`'s `measurement == null →
  fail()` failed `a rating claim bound to the unrated provider refuses`;
  bypassing `entry === undefined → fail()` failed `a ranking-evidence
  claim bound to the unrated provider refuses`. Edits reverted; 3 pass.
- `build-providers.test.ts`: green including the four new rows (producer
  already owns the rule; these pin it so the rewire cannot relax it).
- `maps-read.test.ts`: green baseline (criterion-6 guard).
- `content-weaver-contract.test.ts`: 77 pass, 0 fail baseline (no edits —
  loader rule coverage lives in `provider-contract.test.ts` where the
  three scripts sit side by side).

Open probes reserved for implementation: T5's `mock.module` intercept is
unverified on bun 1.4.4 (falls back to `spyOn` if needed); T9's
`prepareBriefsMain` leg is proven only against the relaxed loader — its
own fixture plumbing is verified but the load order under the real shared
check is implementation's job.

## Notes

- Brief/design agreement: none found — the rule text above is the design's
  decisions A+B verbatim (membership, finiteness, ordering, tail,
  storage-order exclusion), and the chain leg is criterion 2's
  producer→prep→assembly→verification→render requirement.
- Readiness proofs reused: the paid-proof fork already showed
  `validateProviders` accepts and `loadProvidersDossier` refuses the same
  unrated dossier on base, and that a hand-written window renders with its
  true start number — this plan's T9 is that probe with the real loader in
  the path, which the probe explicitly left open.
- Akrogon-owned paths: none — the leaf touches only skill code and tests in
  this repo (operator's "this repo only" signpost; `seed-issue` remains
  available if implementation finds an akrogon-side defect).
- Sibling attachments respected: no edits to `validateDossierProvider`,
  `briefJson`, `repairBrief`, or chrome/label code — sibling leaves own
  those.
- Paid calls: 0 (all bun test runs, in-process mains, free render).
- `git status` clean at planning start; `bun install` was needed once in
  this fresh worktree — done, not part of the diff.

## Implementation notes

- None yet.
