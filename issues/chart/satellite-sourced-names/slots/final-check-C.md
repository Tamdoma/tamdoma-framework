# Final-Shape Check — Slot C: `satellite-sourced-names`

Three problems found (`T1` = direct file read / `bun` check on `main`):

1. **F2 line 15 (`buildPageProperNounAllowlist` replaces `extra` with facts) omits an existing test caller and creates a hidden leaf-overlap trap:**
   - `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts:247-255` (`T1`) calls `buildPageProperNounAllowlist` passing `(brief.topic_facts ?? []).map((fact) => fact.publisher)` and asserts exact equality with `brief.proper_noun_allowlist`. It will fail both typechecking (if `extra: string[]` becomes facts) and exact equality (once `brief.proper_noun_allowlist` includes excerpt names).
   - `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts:1067,1071` (`T1`) also pass `string[]` as the 4th argument `extra` (while `home-display.ts:75` passes `[]`).
   - **Fix:** Assign `prepare-briefs-live-plan.test.ts:247-255` and `content-weaver-contract.test.ts:1067,1071` to `excerpt-allowlist-names` (F2), and keep `research-sourced-facts` (F1+F3) from editing `prepare-briefs-live-plan.test.ts` (run it as verification only) so `No blocked-by` stays genuinely overlap-free.

2. **F2 line 14 (operation order drops marked sentence-initial brands):**
   - Line 14 reads *"strip `®™℠`, split on `, ; ( ) [ ]`, take multi-word runs plus single capitalized tokens, skipping plain Title-case sentence-initial words (marked or internal-cap tokens kept)."*
   - Stripping `®™℠` *before* checking whether a sentence-initial token was marked loses the mark on `"Juvederm® is a filler."`, causing `"Juvederm"` to be skipped as plain Title-case.
   - **Fix:** Specify checking the trademark mark (`®™℠`) on a token before stripping `®™℠`.

3. **F3/F4 omits two committed fixture/test updates that break immediately when `'comparison'` joins `TOPIC_PAGE_KINDS`:**
   - `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/topic-facts-judgments.json` (`T1`) has 40 pages (0 from `site-2`, which draws 2 `comparison` pages: `standard-vs-high-efficiency-heaters`, `acoustic-vs-infrared-leak-detection`). Leaving it untouched causes `run-fixture-network.ts:301-329` (`execTopicFacts`) and `prepare-briefs-live-plan.test.ts` to halt `TOPIC_FACTS_UNCOVERED`. Add those 2 comparison entries from existing fixture captures in `research-sourced-facts`.
   - `.claude/skills/arch-discover-providers/test/topic-facts-snapshot.test.ts:48-61` (`T1`) asserts that the pre-replan `pilot-trials/snapshot` initially prints `STALE pages` before refreezing; once `pilot-trials/snapshot` is re-recorded under `--pages plan`, `--check --pages plan` prints `OK <n> pages` directly, breaking lines 60-61. Name that test update in `research-sourced-facts`.
