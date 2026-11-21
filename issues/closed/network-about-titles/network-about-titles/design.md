# Design: network-about-titles

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, A's picks)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### #732 identity text (issues/chart/operator-network-spread/forks/identity-text.md)


A's pick under full autopilot, 2026-11-19, not operator words: 1a 2a. Q3 is answered inside 1a: a new step, no recorder.

- Q1 1a: a new subroutine `discovery/about-titles` writes one About title per config site that has no kept persona, grounded in that site's config (working title, persona angle, target keywords, site type, city, client industry).
  - `build-pools.ts` freezes it into `00-network/pools/about-titles.json`, bound to the config hash.
  - Titles already frozen for a site are carried over byte-identical.
  - The freeze runs `assertAboutTitleCatalog` over the network's titles plus the kept personas' titles.
  - `build-pools.ts --check` reports `MISSING|STALE|INVALID about-titles.json` as an exit 4 verdict. The resume route runs `discovery/about-titles`, before `finalize/dilutor-fit` and `finalize/topic-facts`, on not-live and live networks alike.
  - network-plan.ts and site-draws.ts take a fresh draw's `about_title` from the file. A fresh site with no title halts, naming the file and the route.
  - `editorial-identities.json` drops `about_title`. Kept personas are untouched (6a).
  - Reason: removes the shared literal at its source, with no store and no supply limit (simplicity, removing over adding).
  - Rejected: the reporter's patch (exhausts after about 4 networks, hash-locked, moves every pin); D1 draw record (still exhausts); whole per-network identities (redesigns the identity lane and stales every fixture page, B R6); titles inside topic-ownership (closed schema, top-up drift, absent on live networks); a new recorder (machinery).
  - Standing dissent: C prefers whole identities (homepage angles). Recorded under Off route.
- Q2 2a: page-kind-about.md and page-kind-home.md tell the writer to express `site_reason` in the page's own words and never copy the field sentence.
  - Fixture About and home units re-record through record-fixture-weave.ts under an N1 grant.
  - Rejected: per-network reason (stales every page brief); script sentence check (a new gate with no decision).
- Binding avoidance mechanisms:
  - Fresh-site halt naming the file and route.
  - Carry-over of frozen titles.
  - The catalog check over network plus kept titles.
  - Hand-written seeded fixture titles equal to today's drawn titles.
  - The title wording is the research model's choice. It is unproven until a run records it, and the leaf says so.
  - The reason re-record is its own leaf, so a refused grant parks only that leaf.

Correction 2026-11-19 from final-shape check (A's pick under full autopilot, not operator words; slots/final-check-B.md, slots/final-check-C.md):
- Catalog checks: `loadIdentityPool` (generate-persona.ts:501-504) and the preview (site-draws.ts:646) stop running `assertAboutTitleCatalog` on the static pool. about-title-catalog.test.ts retargets to the network file (B ID1, C I1).
- Persona writer: the title enters through the `generatePersona` handoff as an input, as `business_name` does (network-plan.ts:1359-1361). `arch-define-entity` SKILL.md, handoff validation and kit/quickref.md change with it. The preview merges the title onto the fresh identity it passes to `generateSitemap` (site-draws.ts:1164). A fresh site never reaches the sitemap generator without a title (B ID2, C I2).
- Step order: stock freeze, then the title freeze, then the owned topic-ownership build. The title freeze is its own `build-pools.ts` mode that skips the draw gate, as the plain stock freeze does (build-pools.ts:1274-1277). That mode is also allowed on recorded live networks, where the recorded build writes only citations today (build-pools.ts:1017-1036) (B ID3, ID5, C I3).
- Verdict from need: `--check` reports `MISSING about-titles.json <site>` when a site that draws fresh in this plan has no title, and `INVALID` on a formula or duplicate title. It never reports from file presence. A live network with no fresh site never sees the verdict, so citation refreshes are unchanged (6a). The verdict comes from its own stop class in `parityGate`, as exit 4, before the eligibility and facts verdicts (build-pools.ts:908-943). SKILL.md routes add `discovery/about-titles` in that order (B ID4, C I3, I5).
- No hash binding: titles are keyed by `site_id` and carried over byte-identical. Coverage is recomputed on every check, so no STALE axis exists. Binding to the config hash would wrongly go STALE on live config edits (B ID7, C I3).
- "Fresh" means a site that draws fresh in this plan. Distinctness runs against every recorded persona title in the network: peers, kept sites and fresh titles (network-plan.ts:1075-1079, 1109-1138) (B ID6).
- Consumers: every preview and plan caller with fresh draws gets a title source through one shared test helper that seeds today's drawn titles. That covers the replay and recorder drivers (run-satellite-live-replay.ts, run-satellite-update-replay.ts, run-satellite-cadence-capture.ts, record-topic-ownership.ts, run-fixture-network.ts) and the synthetic suites B ID8 and C I4/I5 list. `BASE_PREVIEW_SHA256` holds. `plumbing-plan-baseline.json` is regenerated by its script because the new file is hashed (B ID8, C I5).
- With no re-record, `network-about-titles` needs no grant. The title wording stays the research model's choice, unproven, as before.
- Q2 2a scope: the verbatim reason also enters through page-kind-contact.md:11-17, prep.md:38 (editorial direction) and record-fixture-weave.ts:310 `buildDirection`, which embeds `site_reason` into `section_intents`, and direction outranks identity (quickref.md:34). The `about-reason-own-words` leaf covers all four before its N1 re-record (C I6).

Correction 2026-11-19 at leaf drafting (A's pick under full autopilot, not operator words): the Q2 2a scope narrows to page-kind-about.md and page-kind-home.md. Their rule names both sources of the reason: the identity field, and a direction intent that quotes it.
- `record-fixture-weave.ts` `buildDirection` is the recorder's script stand-in for the prep model's direction. Editing it changes every fixture site's direction and stales every recorded unit, not only About and home.
- prep.md is a model stage with no recorder.
- page-kind-contact.md asks for consistency with `site_reason`, not a statement of it.
- The re-record then proves the writer does not copy the reason from either source.
- Rejected: editing `buildDirection`, prep.md and page-kind-contact.md (C I6). That widens the re-record to every unit and leaves prep unproven.
- Standing dissent: none. C withdrew it at leaf review.

Correction 2026-11-19 from leaf review (A's pick under full autopilot, not operator words; slots/leaf-review-B.md, slots/leaf-review-C.md):
- Distinctness set: the file's titles plus the persona titles of sites that do not draw fresh in this plan. Not-live networks redraw every site on every plan, so their on-disk personas carry the file's own titles (B TL1).
  - Kept sites are found the way network-plan.ts finds them (`currentSnapshot`) (C L2-4).
- `scratchGate` copies `pools/about-titles.json` into the scratch tree, or the owned build halts after a good title freeze (C L2-1).
- `about_title` is an optional `generatePersona` input, like `business_name`. network-plan.ts always passes it for a fresh draw (C L2-5).
- The same routing lives in kit/quickref.md, finalize/build-pools-file.md, discovery/topic-ownership.md step 1 and the SKILL.md subroutine catalog. All of them change (B TL4, C L2-6).
- run-satellite-live-replay.ts seeds titles before its pools preflight, which swallows exit 4 (B TL6).
- Script-regenerated indexes that may change:
  - the plumbing baseline, by its `_note` capture recipe (there is no script)
  - the pilot-trials snapshot manifest, by its live-replay writer
  - Committed ledgers are not regenerated (B TL2, C L2-2).
- Q2 2a: the earlier "Q2 2a scope" bullet is superseded by the leaf-drafting correction. C withdraws the dissent on it (leaf-review-C.md L3-2).
- Re-record:
  - The recorder's fixed grant literal is reused under the new approval. The earlier renewal did the same (issues/closed/writer-checker-rule-source/satellite-writer-contract/readiness.yaml grants), so no recorder edit is needed (B RL1, C L3-1).
  - The free refresh after the run is owned: briefs, evidence and the weave manifest from the recorder, a 07-build re-render at the recorded renderer pin and frozen time, and moved renderer expectations via `record-expectations.ts --record`, as fixture-network/README.md describes (B RL2, C L3-5).
  - The page-kind-about.md Validation line changes with the Duties line (C L3-3).
  - The "state only their `editorial_identity` field" phrase stays for the other three fields (B RL3).

### Split (issues/chart/operator-network-spread/forks/split.md)


A's pick under full autopilot, 2026-11-19, not operator words: **1a**.

Reason: signpost 4a and 5a. A refused paid launch parks only the re-record. #732 stays open until both its literal footprints are gone, the reason sentences being the last.

Rejected: 1b, which parks the deterministic title leaf on a grant it does not need.

Recorded only: #732's Expected line asks for no repeated identity draw across networks. The taken design lets ids repeat with no literal footprint. Homepage-angle convergence is under Off route.

Applies here: identity-text Q1 1a with its final-shape and leaf-review corrections. Excluded: identity-text Q2 2a and every correction bullet about it (leaf about-reason-own-words); forks/provider-exclusion.md (leaf provider-exclusion-list).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: the title text is the research model's choice, recorded in the frozen file and never replaced by a script. The script checks only what has one right answer: presence for each fresh site, the existing `assertAboutTitleCatalog` rules (non-empty, not a formula, normalized distinctness), and byte-identical carry-over. No new recorder is built (machinery), so the new stage's output is unproven and the leaf says so. Test and fixture networks get titles by hand, as the fixture network's topic-ownership judgments already are (fixture-network README "Recorded inputs"), seeded with today's drawn catalog titles so no recorded page moves. No live call, no model stage.

## Leaf architecture

Owned:
- `arch-define-entity`: data/editorial-identities.json (drop `about_title`), persona.schema.json, scripts/generate-persona.ts (`loadIdentityPool`, `generatePersona` optional `about_title` handoff input like `business_name`, `assertAboutTitleCatalog` export kept), SKILL.md handoff text, kit/quickref.md. Standalone `generatePersona` callers without a title keep working, and the persona then carries no `about_title`.
- `arch-discover-providers`: scripts/build-pools.ts (title freeze mode, `--check` verdict through `parityGate`, `scratchGate` copying `pools/about-titles.json` into the scratch tree), a new schemas/about-titles.schema.json, a new subroutines/discovery/about-titles.md, SKILL.md routes, subroutine catalog and exit 4 verdict table, kit/quickref.md (Topic ownership and Preflight lines), subroutines/finalize/build-pools-file.md, subroutines/discovery/topic-ownership.md (Procedure step 1).
- `arch-plan-satellite-network`: scripts/network-plan.ts (title per fresh draw into the `generatePersona` handoff, halt when absent).
- `_shared/scripts/site-draws.ts`: `previewSiteDraws` (merge the title onto the fresh identity passed to `generateSitemap`, stop running the catalog check on the static pool).
- A shared test helper that seeds `pools/about-titles.json` with today's drawn titles, and its callers.

Interfaces:
- File: `{ "titles": { "<site_id>": "<title>" } }`, closed schema, keyed by config `site_id`, with no hash binding. Coverage is recomputed on every check.
- Fresh site: a site that draws fresh in this plan, not an unaffected peer (read from disk) and not a kept persona (network-plan.ts deployed-persona keep).
- Distinctness set: every title in the file plus the persona `about_title` of each site that does not draw fresh in this plan. Peers are read from disk, and kept sites are found through `currentSnapshot` the way network-plan.ts finds them. A not-live network redraws every site, so its on-disk personas are never in the set.
- `--check`: a new stop class next to `TopicOwnershipStop`, caught in `parityGate` as exit 4 before the eligibility and facts verdicts. Computed from need, never from file presence.
- Freeze mode: its own `build-pools.ts` flag. It skips the draw gate, as the plain stock freeze does, and is allowed on recorded live networks, where the recorded build writes citations only today.

Consumers of the changed state (each needs the seeded file or the helper):
- generate-sitemap.ts reads `persona.editorial_identity.about_title`. It is unchanged, because the title arrives on the persona.
- Drivers: run-satellite-live-replay.ts, run-satellite-update-replay.ts, run-satellite-cadence-capture.ts, record-topic-ownership.ts, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-topic-facts.ts`.
- Fixtures: fixture-network, fixture-network-bookstore, three-theme-network, the pilot-trials snapshot (`fixture-network-2026-q1/00-network/pools/`).
- Suites: arch-plan-satellite-network tests (network-plan, site-draws-preview, dilutor-fit, appended-page-records-e2e, topic-ownership-plan, one-client-link-e2e-runner, replan-kill-child), arch-discover-providers tests (pool-parity, topic-ownership, topic-ownership-absent), arch-define-entity tests (about-title-catalog retargeted to the network file, editorial-identity-e2e, select-identity pins unchanged), arch-differentiate-satellite-anatomy page-records-e2e, write-satellite-content prepare-briefs, the satellite-network workspace tests.
- `plumbing-plan-baseline.json` hashes every file under pools/, so it is recaptured by the recipe in its `_note` (stage snapshot, seed eligibility, runPlan, sha256 each artifact). There is no script. The pilot-trials snapshot manifest is rewritten by its writer in run-satellite-live-replay.ts. Committed ledgers are not regenerated.
- run-satellite-live-replay.ts seeds the titles before its pools preflight, which accepts exit 4 without reading the verdict.

Open for the plan:
- Whether run-satellite-update-replay.ts and run-satellite-cadence-capture.ts plan any site fresh. Each needs a seeded file only if it does.
- How `record-topic-ownership.ts` stages the title freeze for three-theme-network before its paid session, without changing its recorded output.

Exclusions: no re-record of any model stage, no migration of deployed personas (6a), no change to the identity id draw or its pins, no change to `site_reason` handling (about-reason-own-words), no recorder for `discovery/about-titles`.
