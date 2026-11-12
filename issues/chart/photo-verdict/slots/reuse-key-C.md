# Fork notes: reuse-key, slot C
Blind notes, my own position. Live code read at HEAD 25b9ba5ad3, 2026-11-12.

## Q1. The reuse key

### Pick

Keep an earlier verdict (pass or fail) when all of these match the current entry: `asset_href`, `url_path`, `rule_version`, plus one new `PhotoVerdict.context_hash` = sha256 over {sitemap `page_kind`, photos entry `placement`, `target`, and `photos.json._content_hashes[entry.page]`}. The records writer stamps `context_hash`; the judge never computes or copies a hash. Comparison is scoped to the same site's prior `site-review.json`; `entry_index` is position only and is rebound, never keyed. Cost: any body edit on the photo's page re-judges that page's photos, and a wrong early verdict stays until an input or the rule version changes.

Judge inputs (rule text + subroutine Step 3, which names the built page and the dist asset as judged inputs), and whether a current record holds a stable identity for each:

| Input | Stable identity today (file, field) | What changes it | Rebuild, no content change |
|---|---|---|---|
| Image bytes | Yes. Prior review `photos[].asset_href` = `/assets/<slug>.<sha256(source)[0:16]>.<ext>`; verify already sha256-matches dist to source | Replace, regenerate or re-encode the source file | No change. Bytes are copied and the href is recomputed from them |
| Rule text | Yes, by pin. `photos[].rule_version` against `PHOTO_RELEVANCE_RULE_VERSION`; text drift between copies is refused by `check-photo-relevance-rule.ts` | Code edit. Nothing forces a version bump when text changes | No change |
| Page and page type (home vs treatment/service vs location/landmark) | Partly. `photos[].url_path` is stored; `page_kind` exists only in current `03-ia/sitemap.json pages[]`, not in the verdict | Moving the entry to another page; IA change to slug, url or kind | No change |
| Placement and section (only an identified setting/location section passes a setting photo) | No verdict field. Current `06-images/photos.json entries[].placement` and `target` (hero, section id, block index) | Re-placement; section restructure; adding a block above shifts an inline target | No change |
| Page body (named treatment or place, claims, presented as the actual clinic or staff, section headings) | Not in the verdict. `photos.json._content_hashes[page]` = sha256 of the post-frontmatter body; the build refuses a mismatch (`PHOTO_PLACEMENT_STALE`), so on a built site it equals the current body | Any edit to that page's markdown body | No change |
| Provenance (named in the rule for location pages) | No record field anywhere in `photos.json`, the verdict or the sitemap. It reaches the judge only through the bytes and how the page presents them | Swapping stock for real-clinic material changes bytes; re-captioning changes body. Both are covered by rows above | No change |
| Rest of the built page (chrome, layout around the body) | Only whole-state hashes in `SiteReview`: `dist_tree_hash`, `build_record_hash`, `capture_manifest_hash` | Any content, chrome or design change anywhere on the site | `build_record_hash` changes every rebuild (`build-record.json built_at` is a fresh timestamp). `capture_manifest_hash` changes on recapture. `dist_tree_hash` is stable only if the renderer is byte-deterministic, unproven |
| Judging model and settings (not named by the rule; the producer of the verdict) | No verdict field. The pin lives in `test-rendered-satellite-batch/SKILL.md` frontmatter `model:` | Skill or harness config edit, invisible to the record | Not applicable |

Records already on disk: every built `site-review.json` lacks `context_hash`. The parser accepts it as absent (same pattern as absent `photos` for pre-verdict records), the writer always stamps it, and a verdict without it is never carried. So each built site pays one full re-judge round on its first post-upgrade review, flips are possible in that round only, and no migration runs.

### Rejected

- `asset_href` + `url_path` + `rule_version` only (my map pick; I move off it). Reason: it carries a verdict across a re-placement into another section, a `page_kind` change, and a claims edit, all of which the rule judges on.
- Whole built page bytes, or `dist_tree_hash` / `build_record_hash` / capture hash in the key. Reason: a chrome or unrelated-page edit invalidates every photo, and `build_record_hash` changes on a no-change rebuild, so reuse would never fire in the repair rounds that caused #616.
- Backfilling `context_hash` for legacy verdicts from today's `photos.json` and sitemap. Reason: it assumes the context never changed since the verdict, which is the thing the key exists to check. A verdict stamped this way can then carry wrongly forever.
- Model id in the key, or a separate policy epoch. Reason: no record holds the old model, and a routing change would invalidate every verdict for no input change. `rule_version` is the one invalidation knob; a judgment-policy change bumps it.
- Keying `alt`, file name or decorative flag. Reason: the rule says alt, file names and prompts are never evidence; decorative is not judged differently.

### Evidence

- Tier 1, repo primary, 2026-11-12: `satellite-review-records.ts` rule text (L34-35), `PhotoVerdict` fields (L75-82), `photos.schema.json` entries (`file`, `page`, `placement`, `target`, `_content_hashes`), subroutine Step 3 judged inputs, `verify-rendered-review.ts requirePhotoVerdicts` byte and binding checks, `build-record.ts built_at` (L66), `render-sites.ts` writing a fresh `built_at` per build.
- Tier 1, intake and merged map, 2026-11-12: #616, 10 flips over 7 rounds at equal asset hash and rule 1.0.0; site-14 flip read-only verified on the consumer (pass f4098085f, fail 9d9a19d51).

### Pitfalls

- Rule text edited without a version bump silently inherits old verdicts. Removal: nobody removes it today; name the bump obligation beside `PHOTO_RELEVANCE_RULE_TEXT`, or do not claim the key covers edited text.
- Presentation through chrome (site name, strapline) is outside the body hash. Removal: accepted, named here; adding a chrome hash would invalidate every photo on any chrome edit.
- Two sites can hold the same key values. Removal: matching only ever reads the same site's prior review, never a network-wide pool.
- A carried wrong pass seals. Removal: accepted cost of Q1's question itself; the only deliberate re-judge is replacing the photo or bumping `rule_version`. No per-photo operator invalidation is built.

### Unasked question

Should `rule_version` bump for the carry change itself? My answer is no: the judgment rule is unchanged, and a bump would invalidate every existing verdict, which is the opposite of this fork. The fork does not ask it, and a plan could easily bump it by habit.

## Q2. Where reuse is enforced

### Pick

Four steps, one new file. (1) Find and match: `prepare-rendered-review.ts` `prepareRenderedReview`, in the non-resume branch after capture, reads each planned site's prior `site-review.json`, computes the current key per photos entry, and writes the matching prior verdicts plus their photo findings to a per-site `08-review/photo-carry.json`. On resume the file from the original prep stands. (2) Tell the reviewer: prep names that file on the unit (`unitFor`), `test-rendered-satellite-batch/SKILL.md` frontmatter `batch.reads.review` gains it, its Turn 1 "context only, re-judge fresh" rule stops applying to carried photos, and the subroutine Step 3 Photos paragraph plus its closing "the old verdict is never reused" sentence say: copy a carried verdict verbatim (`result`, `shows`), judge only the rest, and emit the carried photo finding when a carried verdict is `fail`. (3) Write the kept verdict: the judge's single `writeSiteReview` write carries it, and `satellite-review-records.ts writeSiteReview` stamps `context_hash` from disk for every verdict while `parsePhotoVerdicts` and `site-review.schema.json` accept the new optional field. (4) Prove equality: `verify-rendered-review.ts requirePhotoVerdicts` recomputes each `context_hash`, and checks every entry in prep's carry file against the new review's `result` and `shows`, refusing with the existing `PHOTO_VERDICTS_INVALID` on any difference. The piece that removes the overwrite problem is prep's snapshot: after the judge overwrites `site-review.json`, the prior verdict exists nowhere else on disk.

Model-facing, so under the standing design's recorded-output rule each needs one fresh paid call (the smallest real review unit, re-recorded, under the pending N1 grant): the batch SKILL Turn 1 text and `batch.reads` change (instructions and input data), the subroutine Step 3 text (instructions and output behavior), and the carry file as a new judge input. Provable with no model call, on recorded fixtures only: prep's match and snapshot write including resume, the writer's stamp, the parser and schema, verify's recompute and equality refusal, and Q3's message change. Replaying the consumer's recorded rounds (site-14) through prep plus verify proves the script half; it cannot prove the judge copies instead of re-judging, so that one paid unit is not cuttable.

### Rejected

- Verifier-only enforcement (reject a flip at verify). Reason: by verify time the prior review is overwritten; there is nothing on disk to compare against. Reading it back from consumer git history assumes a commit between rounds that nothing guarantees.
- Judge-only enforcement (instructions say carry, no verify check). Reason: it trusts transcription by the same variable judge whose flips caused #616.
- Script-side merge after the judge writes (a new step rewrites `photos[]`). Reason: `site-review.json` has one writer by design, the judge's findings and top-level `result` would disagree with rewritten verdicts, and it adds a pipeline step the blueprint does not have.
- Judge computes or copies `context_hash`. Reason: a model copying a 64-character hash per photo fails in a way verify can only report after the round is spent. The writer stamping it removes that class.

### Evidence

- Tier 1, repo primary, 2026-11-12: subroutine "the old verdict is never reused" and its single-writer `writeSiteReview` flow; batch SKILL Turn 1 and `batch.reads.review: [path, spec_path]`; prep `unitFor`, its resume branch keeping stored units, and `unfinishedUnits`; verify calling `requirePhotoVerdicts` only for fresh affected sites; `satellite-review-records.ts` header (subroutine is the single writer of `site-review.json`).
- Standing design recorded-output rule (read 2026-11-12): a fresh call is made only when a model-facing input changed (prompt, instructions, templates, model pin, settings, input data, output contract), and runs only under a covering grant.
- Tier 1, chart record, 2026-11-12: handed-off leaves `records-tests` (owns `satellite-review-records.test.ts`, the file the new field's parse cases land in) and `envelope-one-path` (edits `verify-rendered-review.ts` too; file overlap, no dependency).

### Pitfalls

- The carry snapshot goes stale if photos change between prep and verify. Removal: that window is already closed for the verdicts themselves, since verify refuses any verdict not bound to the current entries, bytes and built pages; a carry entry naming a gone entry must refuse, not be skipped quietly.
- Entry renumbering between rounds. Removal: carry matching keys on the Q1 key and rebinds to the current `entry_index`, including the carried finding; nothing matches on index.
- A carried `fail` without its finding makes the review invalid. Removal: Step 3 says the finding is emitted for a carried fail, and verify's existing "fail verdict without a photo finding" check catches an omission.
- Resume after a partial round, where finished sites already overwrote their reviews. Removal: finished units are not re-emitted, and prep does not rewrite the carry file on resume.
- Where the one key function lives is unresolved: records needs photos and sitemap fields that today are gathered by `loadPhotosFile` (dev-render) and `readSitemap` (capture). Removal: one pure exported hash function over the four named fields; each caller gathers them. The plan must check imports for cycles before picking the home.

### Unasked question

When every photo on a site is carried, does the site still need a judge unit at all that round? Yes for P1: a photo visibly broken on the rendered page is a fresh capture judgment, separate from the carried relevance verdict. The fork never separates these two, and a plan that skips the unit would silently drop P1.

## Q3. Which failing photos the halt names

### Pick

Name every failing photo in the round. In `verify-rendered-review.ts mergeReviewFindings`: keep today's site-order rule for which halt kind fires (the first failing site decides `PAGE_CONTENT_REPAIR_REQUIRED` versus `PHOTO_REPAIR_REQUIRED`, exactly as now), but when the photo halt fires, its message lists every photo finding from every site in the round, one `site=… photos=… entry=…: failure` per photo, then the same re-place route text once. This does not change what blocks: the same condition (any photo finding in a failed review), the same halt code, no envelope written either way, and nothing downstream parses the message except tests checking it contains named tokens. It is a message change, not a change to what blocks, so it needs no separate N4 item beyond #616's own. What it does change is repairs per round: the photo-gate re-place can fix every known failing photo in one repair, rebuild and re-review, instead of surfacing them one round at a time as in #616's 7 rounds. Cost: a longer halt message, and a round that stops early for other reasons never prints the photo list.

### Rejected

- Keep naming only the first photo. Reason: it spends one full repair, rebuild and re-review round per failing photo after the first, which is part of the reported harm.
- Collect everything and let any `page_content` finding anywhere outrank photos. Reason: today an earlier site's photo halt hides a later site's page-content halt; flipping that precedence changes which repair route the operator is sent to, for no benefit here. Keep precedence, widen only the photo list.
- Turn photo failures into envelope repair entries instead of a halt, like chrome. Reason: that changes what blocks and who gets dispatched; it is outside this fork and is the operator's call under N4.

### Evidence

- Tier 1, repo primary, 2026-11-12: `mergeReviewFindings` uses `findings.find` per kind inside the site loop and throws on the first hit; `run-fixtures.ts` asserts the envelope is not written on this halt and checks the message only for included tokens (`site-1`, `entry=1`, `--reply done`, `--placements`).
- Tier 1, signposts Needs N4, 2026-11-12: the operator decides every change to what blocks; the review-records N4 item ("an unchanged photo under unchanged judgment inputs keeps its earlier verdict") moved to this chart, and the split lock moved first-photo naming here with it.

### Pitfalls

- A carried `fail` (Q2) reappears in the list every round until the photo is replaced. Removal: none needed; it is a real outstanding repair, and now it is named alongside the rest instead of masking them one at a time.
- The message grows with network size (15 sites in #616). Removal: one line per failing photo is the point; a passing photo is never listed, so length tracks actual repair work only.
- A fixture expecting exactly one named entry breaks. Removal: the existing fixture checks included tokens, not exclusivity; a new two-site, three-photo case proves the list.

### Unasked question

Should `PAGE_CONTENT_REPAIR_REQUIRED` also name every failing page? Same message shape, same round cost. The fork asks only about photos; widening page-content naming in the same leaf is scope the operator did not ask for, but leaving it first-only keeps one known one-per-round route in place.

Most important: reuse fires only where the key is complete, so the key is `asset_href` + `url_path` + `rule_version` + a writer-stamped `context_hash` over page kind, placement, target and page body hash, prep snapshots the matches before the judge can overwrite them, verify proves equality from that snapshot, legacy reviews without the stamp are judged once more and never carried, and naming every failing photo changes only the halt message, not what blocks.
