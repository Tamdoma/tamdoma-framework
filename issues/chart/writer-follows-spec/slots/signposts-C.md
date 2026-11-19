# Signposts angles, slot C

## 1. Missed signposts questions

1. **Strict-schema & `ia-spine` fixture evolution** (`#694, #696, #697, #703, #707, #709, #710, #711, #713, #716`).
   - *Options:* **Q1a (rec)** Update deterministic script fixtures in place from committed raw recordings + apply minimal mechanical migrations to LLM-captured fixtures (`page-plan.yaml`, `meta-mapping.md`), noting edits in `stages.json`, with no paid model recapture. **Q1b** Keep new fields optional and leave committed fixtures frozen. **Q1c** Re-capture `ia-spine` stages with live model runs.
   - *Why:* `ia-spine.test.ts` enforces strict unknown-key refusal (`keyword-research.ts:89`, `business-facts.ts:84`) and exact `toEqual` snapshots across stages 1, 2, 4, 6, 7, 8, 9 (`ia-spine.test.ts:268, 561, 4680, 5094, 5168`). Q1b fails immediately on `#707` (Stage 7's `seo-planning/buffalo/output/meta-mapping.md:420` has `Target Keyword: bee removal near me` without `"near me"` in its title tag).
   - *Steers:* Schema strictness, fixture-update discipline, and `stages.json` honesty across 4 of 5 charts.

2. **Template family vs per-page section order/set boundary** (`#709, #694, #710, #721`).
   - *Options:* **Q2a (rec)** `<stem>.md` remains the template family's canonical section catalog (one composition per family), while `page_brief.required_sections` owns each page's ordered subset and `wireframe.ts` `joinRoute().sections` reads `page_brief.required_sections` when present. **Q2b** Split one `<stem>.md` (and composition) per section-order variant. **Q2c** Keep one fixed order per stem and vary copy only (conflicts with `#709` operator decision).
   - *Why:* Today `wireframe.ts:355` returns `entry.list` (stem list), `ia-spine.test.ts:5203` asserts every page matches its stem list, and `design-create-compositions/subroutines/prep/page-planner.md:316` requires all members of a template unit to resolve to one `<stem>.md`.
   - *Steers:* `#709`, `#694`, `wireframe.ts`, `carry-wireframe-briefs.ts`, and composition/Astro template reuse.

3. **`page-plan.yaml` vs `ia.md` single source of truth** (`#694, #703, #707, #711, #718`).
   - *Options:* **Q3a (rec)** Make `page-plan.yaml` the complete per-page machine contract (`type`/`template`, `keyword`, `tree_parent`, `office`, `area`), verify parity with `ia.md` once in `check-page-plan.ts`, and read `page-plan.yaml` in downstream scripts (`plan-units.ts`, `seo-planning`, `check-seo-plan.ts`, `carry-wireframe-briefs.ts`, `allocate-area-facts.ts`, `page-planner.md`), keeping `map-unit-types.ts <ia>` CLI intact for `#718`. **Q3b** Keep `TYPE`/`keyword` in `ia.md` only and add `parseIaRows` calls to more downstream skills.
   - *Steers:* `PLAN_ENTRY_SHAPE` (`ia-plan.ts:96-108`), whether `check-seo-plan.ts` needs `--ia`, and retiring duplicate prose parsers.

4. **Shared-file serialization & wave boundaries** (`#694, #703, #704, #709, #710, #711, #713, #718, #721`).
   - *Options:* **Q4a (rec)** Serialize leaves that edit the same hotspot (`ia-plan.ts` + `page-plan.yaml` fixtures; `assemble-wireframes.ts` `pageSection`; `custom-page.md` Step 4 for `#718`/`#721`) while running disjoint `independent-fixes` (`#705, #706, #708, #715`) in parallel. **Q4b** Dispatch all leaves in parallel and resolve conflicts at merge.
   - *Steers:* Overnight akrogon dispatch waves and merge-conflict avoidance.

5. **In-flight consumer upgrade contract** (`#710` R3, `#694, #711, #716`).
   - *Options:* **Q5a (rec)** Keep new schema fields strict-required from producer forward, with fail-loud errors naming the exact deterministic script to rerun (`build-gbp-profiles.ts`, `plan-units.ts`, `assemble-wireframes.ts`). **Q5b** Add silent consumer fallbacks for missing fields.
   - *Steers:* Strict vs optional typing in `business-facts.ts`, `ia-plan.ts`, `wireframe.ts`, and mid-run consumer updates.

6. **Business-record discovery & claim-source provenance** (`#712, #716, #719, #720`).
   - *Options:* **Q6a (rec)** Unify business-record discovery (`_shared/business-data-discovery.md` + skill data categories), emit PLB-only coords in `gbp-profiles.yaml` (never SAB hidden placeholder), and separate competitor-derived `required_topics` from business-record claim sources in `writer-brief.md:27`. **Q6b** Patch each record path locally per skill.
   - *Steers:* `#712, #716, #719, #720` designs so records neither get dropped nor launder competitor claims into facts.

7. **Second-order write-batch capacity risk after `#721`** (`write-content/SKILL.md:108`).
   - *Options:* **Q7a (rec)** Keep `#721` strictly to its settled decision, and track section/word-budget batch sizing (`units_per_agent_per_round: 8` yields ~128-144 sections / ~14.6k words per batch after `#721`) as an explicit follow-up issue/check rather than folding it into `#721`. **Q7b** Defer unlogged.
   - *Steers:* Preventing output-token truncation on the next Buffalo write-content run without reopening `#721`.

## 2. Disagreements with A's draft recommendations

- **Signpost 1 (Chart order — disagree with 1a for charts 2-4):** Putting `place-pages` before `local-page-plan` and `wireframe-brief-control` inverts hard schema/code dependencies. Evidence: `#711` (`place-pages`) adds `tree_parent` to `ia-plan.ts:96-108` (`2026-11-17`), while `#694` and `#703` (`local-page-plan`) add `type`/`template` and the service-in-geo-area role (`SERVICE-AREA-COMBO`, `area`, `office`) that `#709` and `#719` (`place-pages`) consume; `#710`, `#709` (`place-pages`), and `#713` (`wireframe-brief-control`) all modify `assemble-wireframes.ts:135-155` (`2026-11-18`). Moreover, Signpost 7a reconciles Buffalo at its next framework update anyway, so charts 2-4 do not unblock Buffalo mid-stream. **Recommend 1c:** `writer-follows-spec` first (zero upstream schema coupling), then `local-page-plan` (settles `page-plan.yaml` once, ideally absorbing `#711`'s `tree_parent` schema addition), then `wireframe-brief-control`, then `place-pages`; run disjoint `independent-fixes` (`#705, #706, #708, #715`) in parallel.
- **Signpost 4 (Proof — refine 4a):** 4a's "recorded data only" omits fixture migration and misstates the rationale. Evidence: `ia-spine.test.ts:268, 561, 4680, 5094, 5168` (`2026-11-18`) and `seo-planning/buffalo/output/meta-mapping.md:420` (`2026-11-17`) fail against `#716, #696, #697, #707, #710` unless deterministic/mechanical fixture updates (Q1a) are permitted; also operator mid-turn message (`2026-11-19`) already granted full autonomy, so avoiding live paid calls is for determinism/cost, not missing approval.
- **Signpost 6 (Leaf size — disagree with strict 6a on 3 seams):** Evidence: (i) `#703` is explicitly split by its operator decision (`2026-11-19`: commercial segment settled, service-in-geo open); (ii) `#696` and `#697` both change `keyword-research.ts` -> `phrases.yaml` -> IA Keyword Cells (`#696` hub keywords depend directly on `#697`'s wider-area region field) — join them into one leaf or explicit pair so `phrases.yaml` fixtures change once; (iii) `#718` and `#721` both edit `write-content/subroutines/units/custom-page.md` Step 4 — serialize `#721` and `#718` so the Status pages block lands cleanly inside the refactored step.
- **Signpost 3 (Checks — caveat on `#711` and `#715`):** `#711`'s own decision has an internal tension (`nav-closure` checks reachability from `/` vs `Done when` checking parent-to-child inbound link + `check-page-plan` checking `tree_parent`); `#715` passed all 4 existing gates because `network-variety` checks visual treatment, not scene subject (`INTAKE.md` `#715`, `2026-11-19`). Clarify that 3a permits upgrading an *existing* check (`check-page-plan.ts`, `network-variety`) where the current check creates a false-green loop.

## 3. Missed needs-sheet rows

- **GitHub push / PR merge / issue close (all 21 reports):** Operator mid-turn message (`2026-11-19`) grants overnight autonomous merge/close; note `#703` closes only after *both* halves (settled commercial + open service-in-geo) land.
- **Cross-session read from `m-buffalo-exterminators` / Buffalo consumer files (`#694, #703, #709, #718-#721`):** Operator door message (`2026-11-19`) grants querying `m-buffalo-exterminators` and reading consumer records (`google-reviews-by-page.md`, `facts/local.md`) to build scrubbed hand fixtures without mutating the consumer repo.
- **External anti-bot / live-API boundaries (explicitly disallowed at implementation):**
  - `#706`: No live probe or Cloudflare challenge bypass against `jcadonline.com`; prove with local HTTP stub returning `cf-mitigated: challenge`/403. Human browser verification remains a human-only runtime step in the designed attestation flow.
  - `#708`: No live Lens API mutation; prove offline against `integrations/lens/closure-proof.ts` and `closure-proof-input.ts`.
  - `#697, #703`: No live DataForSEO calls; prove on committed recordings + synthetic all-null volume fixtures.
  - `#715`: No paid image-generation or vision-review calls; prove via rule/schema/fixture tests, with true visual diversity observed on the next real satellite run.
- **Host/privilege boundary (`#705`):** Do not require `systemd-run --user --scope -p CPUQuota=15%` in tests; prove env-isolation deterministically via in-process timeout/async cleanup test.
- **Post-merge consumer reconciliation (human/consumer-session step, outside overnight charts):** Running `framework:update`, retiring Buffalo's local `#718`/`#721` patch, and rerunning deterministic prep scripts (`build-gbp-profiles.ts`, `plan-units.ts`, `assemble-wireframes.ts`) on active client repos.

## 4. Systemic root causes across the 21 reports

1. **Incomplete machine page contract:** `page-plan.yaml` omits `type`/`template`, `keyword`, `tree_parent`, and normalized `office`/`area`, forcing consumers to re-parse `ia.md` or substitute `read.query`/`parent.route` (`#694, #703, #707, #710, #711`).
2. **Stem-level pooling erases per-page/office/role identity:** One sidecar and `<stem>.md` stamp identical section order, source refs, and briefs onto every sibling page, while card briefs shadow targeted sidecar edits (`#709, #710, #713`).
3. **Drifting duplicate rules and split vocabularies:** Unretired copies across 15 unit writers, 4 title-tag docs, `ROLE_TYPES` vs `classify()`, missing `SECONDARY` TYPE rule, and library-only `staleOverrides` (`#703, #707, #714, #718, #721`).
4. **Upstream records dropped or ignored before consumers:** DataForSEO coords stripped in `build-gbp-profiles.ts`, `google-reviews-by-page.md` missing from discovery, `facts/local.md` rationed ignoring service fit, and market regions dropped by volume/city-name heuristics (`#696, #697, #716, #719, #720`).
5. **Narrow topology assumptions baked into gates:** Single-office `home+city` merge rule, geo-only read borrow, single-root Lens E4 containment, and challenge-as-dead dilutor policy block valid real-world cases (`#703, #704, #706, #708`).
6. **False-green verification loops:** Gates check cards instead of business records, ref existence instead of office match, literal `hero` instead of `^hero(-|$)`, and visual framing instead of photo subject (`#710, #712, #715, #721`).
7. **Mutable global test env across async timeouts:** `createTempProjectRoot` mutates `process.env` and its late post-timeout `cleanup()` clobbers the next test case (`#705`).
