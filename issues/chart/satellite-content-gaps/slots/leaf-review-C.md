# Leaf review: satellite-content-gaps, slot C (2026-12-03)

Reviewed against framework HEAD `8db219ee4b` and `issues/chart/satellite-content-gaps/forks/content-gaps.md` (`## Taken`). Disagreements only.

## 1. `thank-you-intents/brief-direction-kinds` (#1004)

1. **Criterion 4 names a test implementation as its result** (`brief-direction-kinds/brief.md:16`): `"...and the instructions agreement test reads the set from editorial-direction.ts rather than a copied list."` No done-criterion may name a test file, assertion, or test structure as its result.
   - *Change:* Rewrite Criterion 4 to state only the product outcome (that `prep.md` Editorial direction, `page-kind-thank_you.md`, `page-kind-contact.md`, `kit/quickref.md`, `verification-gates.json`, and `write-review-copy/subroutines/lanes/satellite.md` agree with the single exported kind set in `editorial-direction.ts`), keeping the agreement-test requirement in `design.md:33,43`.

2. **Criterion 1's base refusal message over-specifies which kind fails first** (`brief-direction-kinds/brief.md:13`): `"On the base the gate refuses with DIRECTION_INVALID for section_intents/thank_you."` In `.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts:67-71`, `loadSiteDirection` iterates `new Set(sitemap.pages.map((page) => page.page_kind))` and returns on the first missing kind; a sitemap listing `contact` before `thank_you` refuses with `section_intents/contact` first.
   - *Change:* Say `"On the base the gate refuses with DIRECTION_INVALID naming the omitted kind (section_intents/thank_you or section_intents/contact)"`.

3. **Missing verified consumers in `design.md:45-47`** (`brief-direction-kinds/design.md:46` leaves an open grep for `brief.direction` readers):
   - `.claude/skills/write-satellite-content/scripts/verify-network.ts:2331` (`repairBrief`) passes `direction: site.direction` into `pageBrief` and validates the built brief against `page-brief.schema.json` at `:2853`; repair briefs for `contact`/`thank_you` therefore drop `direction` through the same `page-brief.ts:153` branch.
   - `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:911` calls `projectDirectionPages` directly (in addition to `check-editorial-direction.ts:118` via `plannedDirectionPages`).
   - *Change:* Name `verify-network.ts:2331,2853` and `prepare-briefs.ts:911` explicitly in `design.md:45-47` and drop the open grep note.

## 2. `identity-truth/identity-text-truth` (#1006)

1. **Criterion 3 names test assertions and a test command as its result** (`identity-text-truth/brief.md:15`): `"...the existing selection pin (selection_ids_pinned_across_rewrite) passes untouched, and the existing pool content checks (BANNED_PATTERNS, site_reason frames) pass on the new texts, all under bun run test:entity-identity."`
   - *Change:* Rewrite Criterion 3 as behavioral invariants only (all 20 ids and their order stay unchanged, deterministic draws for existing seeds produce the same identity ids, and every rewritten field satisfies the pool's existing content bans and `site_reason` opening/distinctness constraints), keeping `selection_ids_pinned_across_rewrite`, `BANNED_PATTERNS`, `site_reason frames`, and `bun run test:entity-identity` in `design.md:34`.

2. **Stale open-grep note in `design.md:41`**: `"Open for the plan: grep every test and fixture ... (for example editorial-identity-e2e.fixtures.ts)"` — `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts` and `editorial-identity-e2e.test.ts` hold zero literal copies of `editorial-identities.json` strings; the only test literal copies are `.claude/skills/arch-define-entity/test/select-identity.test.ts:74-75` (already taken in `content-gaps.md` `## Taken` Q2).
   - *Change:* Cite `select-identity.test.ts:74-75` directly in `design.md:41` and remove the `editorial-identity-e2e.fixtures.ts` conjecture.

## 3. `within-site-repeats/within-site-heading-floor` (#1007)

1. **Copy-pasted wrong consumer proof in `readiness.yaml:16-25`:** `within-site-heading-floor/readiness.yaml:16-25` is copied verbatim from `brief-direction-kinds/readiness.yaml:16-25` (`result: all five thank_you lists ask to confirm receipt; contact lists on sites 3, 4, 5 ask what happens after sending; legacy files carry both kinds`, `limits: ... does not prove the gate or brief behavior`).
   - *Change:* Replace lines 16–25 with the `#1007` consumer evidence (`site-5-direction.json:6,28` required fact / `question_detail` intent and `site-4-direction.json:20-25` `provider_review` intents, proving the producer claim in `brief.md:11`).

2. **Criterion 5 names a test passing as its result** (`within-site-heading-floor/brief.md:19`): `"...and the rule file's agreement test passes."`
   - *Change:* Remove `"and the rule file's agreement test passes"` from Criterion 5 (state the product outcome that writer, verify, and repair instructions stay aligned through `cross-site-copy-rule.md`), keeping `cross-site-copy-rule.test.ts` in `design.md:37,48`.

3. **Proof suite named in `design.md:37` does not run the render-gate tests for Criterion 4:** `design.md:37` cites `bun run test:satellite-content` as proving `"criterion 4 the unchanged render gate through its existing tests"`, but `package.json:145` (`test:satellite-content`) runs only `write-satellite-content/test/`, `ranked-window.test.ts`, `provider-ranking.test.ts`, and `network-text/network-text.test.ts`. The render-gate suite lives at `.claude/skills/dev-render-satellite/test/text-gate.test.ts` under `test:render-satellite` (`package.json:231`).
   - *Change:* Add `bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts` (or `bun run test:render-satellite`) as the proof command for Criterion 4 in `design.md:37` (and `readiness.yaml` if pre-checked).

4. **Misidentified consumer in `design.md:51`:** `"New findings enter the content-verify buckets. Consumers: routeCopyVerdict/addCopyRepairs and the paragraphs repair lane, which work per (site_id, slug)."` In `.claude/skills/write-satellite-content/scripts/verify-network.ts:2165-2272`, `routeCopyVerdict` and `addCopyRepairs` consume `00-network/copy-verdict.json` (judge `cross_site_copy_review` findings), not floor findings emitted by `networkTextFindings` (`:1481-1527`). Floor findings in `buckets` are consumed by `ITEM_KIND` (`:2836`), `repairBrief` (`:2840`), `remediesFor` (`:2850`), `repairs.json` emission (`:2877+`), and `write-satellite-batch` (`repair-paragraphs.md:19`).
   - *Change:* Split `design.md:51` into floor finding consumers (`ITEM_KIND`, `repairBrief`, `remediesFor`, `repairs.json`, `repair-paragraphs.md`) and widened judge finding consumers (`routeCopyVerdict`/`addCopyRepairs` -> `cross_site_copy_review` -> `paragraphs`).

5. **`Taken` Q3 item 4 is absent from `brief.md`:** `forks/content-gaps.md` `## Taken` Q3 item 4 requires the leaf to state which gate reruns after a copy-review edit and that floor repairs fall under the shared round bound (never a per-page limit). `within-site-heading-floor/brief.md` omits both, and `design.md:51` leaves them as `"Open for the plan"`. In current source, `.claude/skills/write-satellite-content/subroutines/phases/verify.md:100` already names the `verify-network.ts` rerun after `write-review-copy` (which runs `networkTextFindings` at `verify-network.ts:2650` before `copyReviewDue` at `:2656`), while `verify.md:92` applies the shared HALT Protocol round bound only to the copy-judgment cycle (and `cross-site-copy-rule.test.ts:89` forbids `VERIFY_COPY_REPAIR_LIMIT`).
   - *Change:* Include both items in `within-site-heading-floor/brief.md` (`## What` and Criterion 5, naming `verify.md` as the doc updated to note that the post-review `verify-network.ts` rerun rechecks the within-site heading floor and that floor repairs stay under the shared HALT Protocol round bound with no per-page limit).
