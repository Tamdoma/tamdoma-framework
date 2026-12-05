# Final-shape check: content-gaps, slot C (round: A's picks 1a 2a 3a, 2026-12-03)

- **[C1] Holds.** Every caller of `projectDirectionPages` / `plannedDirectionPages` (`prepare-briefs.ts:604,608,911`, `check-editorial-direction.ts:118`) feeds `unlandableFactDiagnostics` only, so skipping `contact` and `thank_you` there has no broken consumer.

- **[C2] Concrete defects (3):**
  1. *False file claim:* "written once beside the pool where its authoring rules live" — no authoring-rules file exists beside `.claude/skills/arch-define-entity/data/editorial-identities.json` (`data/name-pools/README.md` covers business-name pools only; `kit/quickref.md:19-26` states only determinism/override rules; the only existing identity content rules live in `test/select-identity.test.ts:80-121,206-228`). Name the exact destination file (e.g. a new section in `arch-define-entity/kit/quickref.md` or a new doc beside the pool).
  2. *Incomplete fixture pin:* `[C2]` names only `select-identity.test.ts:75` (`research_method`), but `:74` in the same `validPersona` fixture copies old `ed-03`'s `topic_focus` (`"Side-by-side comparisons of options, fee structures, and what each choice commits you to over time."`). Update `:74` alongside `:75` if `ed-03`'s `topic_focus` changes.
  3. *Unmentioned live `site_reason` pin:* `select-identity.test.ts:209-228` (`site_reason frames`) asserts no `site_reason` opens with `"This site"` and no two share their first three words. Since `[C2]` now edits `site_reason`, the leaf must either keep `:209-228` green or explicitly retire that text-match pin under `standing-design.md`.

- **[C3] Holds with two leaf-scope constraints:**
  1. `.claude/skills/write-satellite-content/test/verify-network.test.ts:4342-4345,4358` explicitly pins that `'## House style'` repeated across `site-2/page-01` and `site-2/page-02` emits nothing; under `[C3]`, `site-2/page-02` now emits `within_site_heading_repeat`, so this test must be updated as a false expectation.
  2. A single page can carry the same heading twice (tested at `verify-network.test.ts:4338`); the new helper must group by distinct `(siteId, page)` before requiring `pages >= 2` and emit at most one finding per non-keeper page.

- **[C4] Holds.** `bareNameNorms` is already in scope in `collectSite` at `_shared/libraries/network-text/index.ts:813-817` directly above heading emission at `:848-856`, and `cross-site-copy-rule.test.ts:15-31,51-53` derives `exemptSection` dynamically from `cross-site-copy-rule.md` without pinning `"A markdown heading or"`.

- **[C5] Concrete defect (broken test):** `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts:36,71-72` enforces `expect(WRITER_RULE_BULLETS).toHaveLength(1)` (exactly one bullet under `## Rule` without `cross_site_copy_review`). Adding a new bullet for the producer sentence breaks that test; fold the producer sentence into the single existing writer-facing bullet at `cross-site-copy-rule.md:7` (or explicitly update `cross-site-copy-rule.test.ts:72`).

- **[C6] Holds with one constraint:** `verify.md:92,100` already names the `verify-network.ts` rerun after `write-review-copy` and the shared HALT Protocol round bound (`COPY_CYCLE_ROUNDS_BOUND = 2` at `verify-network.ts:1662,2764` covers judge waves only, not floor findings). Note that `cross-site-copy-rule.test.ts:89-90` forbids reintroducing `VERIFY_COPY_REPAIR_LIMIT`, so the floor bound statement must reference the shared HALT Protocol round bound rather than a per-page limit.

- **Split (A) Holds.** The three leaves (`brief-direction-kinds`, `identity-text-truth`, `within-site-repeats`) touch disjoint product files and have no runtime or ordering dependency between them.
