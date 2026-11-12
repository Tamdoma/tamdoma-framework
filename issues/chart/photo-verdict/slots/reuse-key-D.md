# Fork notes, chart photo-verdict, fork reuse-key, slot D

D, 2026-11-12, HEAD 25b9ba5ad3. Blind notes, my own position. Tiers: H = read at HEAD by me, S = read by my Haiku fact-finder with path:line (I spot-checked the starred ones), U = not verified. Paths are under `.claude/skills/`. Short names: REC = `_shared/libraries/satellite-review-records.ts`, VRR = `test-audit-satellite-network/scripts/verify-rendered-review.ts`, PREP = `test-audit-satellite-network/scripts/prepare-rendered-review.ts`, SUB = `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, SK = `test-rendered-satellite-batch/SKILL.md`, PJ = a site's `06-images/photos.json`.

## Q1 Reuse key and where it is stored

Inputs the rule (REC `PHOTO_RELEVANCE_RULE_TEXT`) and SUB Step 3 "Photos" give the judge:

| # | Input | Stable identity on record today | What changes it | Rebuild, no content change |
|---|---|---|---|---|
| I1 | Image bytes | Yes. Verdict `asset_href` = `/assets/<slug>.<sha256(source)[0:16]>.<ext>` (`site-dist.ts` `copyHashedAsset`, S*). VRR already proves dist bytes equal source (H). | Re-placing the photo, or the page slug | Unchanged |
| I2 | Page body ("section", "result the page does not claim", "named place") | Yes, not on the verdict. PJ `_content_hashes[<slug>]`, sha256 of the page body at placement, and a mismatch halts `PHOTO_PLACEMENT_STALE` (H*). | Any copy edit to that page | Unchanged |
| I3 | Where the photo sits ("inside an identified setting or location section") | Yes, not on the verdict. PJ entry `placement` and `target` (H*). | A gate reply that moves it | Unchanged |
| I4 | Page type (treatment, home, location) | Yes, not on the verdict. Sitemap row `page_kind`; verdict holds `url_path` only (S). | A re-plan | Unchanged |
| I5 | Rule | Partly. Verdict `rule_version`. Nothing ties the text to the version: text and both docs can change at `1.0.0` and every check passes (S). | An edit to the rule text | Unchanged |
| I6 | Whole built page HTML (chrome, design) | No. No record holds a per-page HTML hash; only site-level `dist_tree_hash` (S). | Any design or chrome repair on the site | HTML likely unchanged (grep only, U), but `build_record_hash` changes every build because of `built_at` (S) |
| I7 | "Provenance context" | No. PJ entries hold no provenance field (schema is closed, S). | Unknown | n/a |
| I8 | `entry_index` | Position only. The gate rewrites the whole array per reply (S). | Entry order in a gate reply | Unchanged |
| I9 | Model | Not an input the rule names. No record. | Model upgrade | n/a |

- Pick: one new verdict field `input_key` = sha256 of {I1 `asset_href`, `url_path`, I2 body hash, I3 `placement` + `target`, I4 `page_kind`, I5 the rule text itself}. One function in REC computes it from current records. A verdict is kept when its `input_key` equals the current key for an entry. Matching is by key, never by `entry_index`. It is stored on the verdict in `site-review.json` `photos[]` (one schema field). Reason: every part already has a record, none moves on a plain rebuild, and hashing the rule text removes the "edited the rule, forgot the bump" case. Cost: one schema field, one function, and a copy edit on a page re-judges that page's photos (correct: the input changed).
- This changes my map position (three fields). I found I2 on record since then, and it closes my own map question Q4 for free.
- Records already on disk have no `input_key`, so they match nothing and each photo is judged once more, then stored. No migration, no grandfathering (signpost 6a). A network in the middle of repair rounds can see one more flip round. That is the price of not guessing what the body was when the old verdict was made.
- Rejected:
  - Three fields only (`asset_href`, `url_path`, `rule_version`, C and my map): keeps a verdict after a copy edit that changes what the page claims.
  - Built page hash or `build_record_hash` (I6): changes on every build or on any site-wide repair, so nothing would ever be kept. This is today's failure with more parts.
  - Separate explicit fields on the verdict for body hash, placement, target, kind: four schema fields and four comparisons for the same result. Verify recomputes the key anyway.
  - Provenance (I7): no record exists. Adding one is a new producer, outside this chart.
  - Model id or policy epoch (I9): a model upgrade would re-judge every photo on every network, which is the variance source itself.
  - A separate verdict store file per site: a second record of one fact (signpost 7a).
- Pitfalls:
  - A kept wrong pass stays wrong. Removed by: the rule text is in the key, so a deliberate rule edit re-judges everything. That is the only re-judge path. No flag.
  - A kept fail stays a fail. Correct: the fix is a re-place, which changes I1.
  - Two entries with the same bytes, page, placement and target get one key. Harmless: same verdict.
  - "A photo visibly broken on the rendered page" (SUB) is a P1 capture finding, not a relevance verdict. It must stay judged every round. The leaf text must say reuse covers `photos[]` verdicts only.
  - The rule's page words (treatment, location, landmark) are not `page_kind` values (S). Keying on `page_kind` is still right, the mapping stays with the judge.
- Evidence: table above. Flip on site-14 confirmed read-only in the consumer at the map (H, 2026-11-12).
- Question the fork does not ask: should the rule drop "provenance context", since no input carries it (I7)? That is a model-facing rule edit and a separate decision.

## Q2 Enforcement point

- Pick, four steps, one key function shared by all:
  1. Find: PREP. After capture it reads the previous `site-review.json`, computes current keys, and writes `<site>/08-review/capture/photo-carry.json` with `carried` (verdicts whose key matches, re-indexed to the current `entry_index`) and `judge` (entry indexes with no match). Today PREP only checks the file exists (S).
  2. Tell the reviewer: `photo-carry.json` joins `batch.reads` for both modes. SUB Step 3 says: write verdicts only for entries in `judge`. SK Turn 1 drops "re-judge fresh" for photos.
  3. Write: the writer command. A new REC function wraps `writeSiteReview`: it adds the `carried` verdicts, replaces any reviewer verdict for a carried entry (prints what it replaced), stamps `input_key` on every verdict, and for a carried fail adds the `photo` finding and sets `result: fail` (VRR requires both, H).
  4. Prove: VRR `requirePhotoVerdicts`. Every verdict's `input_key` equals the current key, and every `carried` entry in `photo-carry.json` equals the written verdict on `result` and `shows`.
- Reason: the reviewer overwrites the old review, so only a file written before the reviewer runs lets verify compare old against new. The script, not the model, copies the verdict, so a reviewer that ignores the instruction cannot flip anything. Cost: one new small file per site, one REC function, edits in PREP, VRR, the schema and three texts.
- What changes, and how each is proven:

| Change | Model-facing | Proof |
|---|---|---|
| REC: key function, carry-merge writer | No | Unit tests |
| `site-review.schema.json`: `input_key` (optional, so old records still load) | No | Schema test |
| PREP: write `photo-carry.json`, add it to the unit read lists | No (script) | Fixture: two rounds, second shows `carried` |
| VRR `requirePhotoVerdicts`: key and carry equality | No | Unit tests, plus replay of the anonymized site-14 pass then rebuild (N6) |
| SUB Step 3 "Photos" paragraph and its write command | Yes | Paid |
| SUB input description "read for context and overwritten" | Yes | Same paid call |
| SK Turn 1 sentence and the Turn 1 read list | Yes | Same paid call |

- Verdict stability is provable with no model call: with the old texts and a reviewer that re-judges everything, the writer still keeps the carried verdict. The paid call proves only that the reviewer, under the new text, accepts a partial `judge` list and writes a valid review. One `test-rendered-satellite-batch` review unit, one fixture site with one carried and one new photo, one run, under N1.
- Rejected:
  - Reviewer copies the old verdict by instruction (B's worker carry): the variable judge is back in the path, and it needs a check to catch it.
  - Writer reads the previous review itself, no PREP file: fewer files, but verify has nothing to compare against, so Q2's fourth step has no answer.
  - Carry list inside the capture manifest: `captureSite` is shared with the deploy and EmDash lanes (H, grep), and the manifest hash feeds the request fingerprint.
  - Skip verify, trust the writer: a hand-edited or stale review would pass.
- Pitfalls:
  - PREP resume (fingerprint match) skips capture. `photo-carry.json` must be written on both paths, or be rebuilt on resume. Removed by writing it outside the capture branch.
  - An empty `judge` list with a `create` unit cannot happen (no previous review). With a `review` unit it is normal and the text must say so.
  - `envelope-one-path` also edits VRR. File overlap only. Land after it.
- Question not asked: none.

## Q3 What the halt names

- Pick: every failing photo in the round, all sites, one line each (`site`, `entry`, `asset_href`, failure). The halt code and the condition stay as today: the first failing site, in config order, still decides between `PAGE_CONTENT_REPAIR_REQUIRED` and `PHOTO_REPAIR_REQUIRED`. Reason: the gate takes many sites and many entries in one `--placements` reply (S), so one halt can feed one repair. Today a round with N failed photos can cost N rounds. Cost: `mergeReviewFindings` collects instead of `.find` (H), and the tests on the message change.
- Does naming more photos change what blocks: no. The same reviews fail, the same code halts, exit 1 as before. Only the message grows. It needs no N4 answer. Verdict reuse (Q1, Q2) is the part under N4, and it removes blocks.
- With reuse this matters more: a carried fail that the operator did not re-place returns every round with no model call, so the operator must see all of them at once.
- Rejected:
  - Keep first-only: wastes rounds, and it hides carried fails.
  - Also list `page_content` findings of later sites, or let any page-content finding outrank photos: changes which halt code a round shows. That is a change to what blocks and is not needed.
  - A new halt code or an envelope for photos: new part, `rendered-review-verify.md` says photo findings never produce repair entries (S).
- Pitfalls: a long message for a 15-site round. Removed by one line per photo. Tests that pin the exact message (`photo-verdicts.test.ts`, `run-fixtures.ts`, U) need updating in the same leaf.
- Evidence: VRR `mergeReviewFindings` throws on the first site's first match (H, map X6; S quoted). `photo-gate.ts` `--placements` reads an array of `{site_id, entries}` and a `done` reply must include every site with placed photos (S).
- Question not asked: none.
