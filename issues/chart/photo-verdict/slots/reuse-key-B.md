# Blind notes B: reuse-key
Read 2026-11-12 at HEAD `25b9ba5ad3f090dc8980720babc44c53b1b164c1`. No model calls or consumer writes.
Paths below start at `.claude/skills/` unless explicitly rooted elsewhere. Records-module basenames refer to `_shared/libraries/`. These are my picks, not a review of another seat.

## Q1: What makes the judgment input unchanged?

### Pick, reason and cost
D1: Keep both pass and fail in the existing `site-review.json` `photos[]`, adding optional `input_key` for reader compatibility. Scripts compute SHA-256 over a canonical tuple of full image SHA-256, url_path, sitemap page_kind, full emitted page HTML SHA-256, placement/target/decorative, and rule_version. Scope lookup to the same site. Full page bytes conservatively cover the treatment, claims, section and attribution the judge sees without building a semantic HTML extractor. Cost: an unrelated edit on that same page can cause a fresh judgment; an edit on another page does not.
D2: Make provenance evidence explicit: the current subroutine declares built HTML and image bytes as its judged inputs. Bind page attribution and embedded image metadata through those bytes. It names no independent provenance artifact. Do not invent a provenance hash or assume a filename proves origin. If independent provenance is actually consumed, its source and content digest must join this tuple before that case can reuse a verdict. This is an unresolved input-contract question, not permission to ignore provenance.
D3: Use the existing rule_version as the judgment-policy revision, including deliberate changes to the photo-specific judgment instructions. No separate model epoch or automatic expiry. A different model in a later round must not reopen an unchanged recorded decision under the same policy.

Input inventory, current identity, invalidation, and no-content rebuild behavior:
- F1 Image content, treatment/equipment/setting/result, named-place visual identity: `site-review.json.photos[].asset_href` embeds only the first 16 SHA-256 hex digits plus a slug. `requirePhotoVerdicts` compares full dist/source byte hashes, but no per-verdict full hash is stored. New key records full-byte identity. Changed source/dist bytes invalidate; an identical rebuild does not. Filename alone is never image evidence.
- F2 Page route and kind, named treatment/place, medical-result claims, stock-versus-actual-clinic/staff claims: `photos[].url_path` already stores the route; `03-ia/sitemap.json.pages[]` supplies `url_path`, `page_kind`, `slug`. No per-page HTML hash is stored with the verdict. `site-review.json.dist_tree_hash` covers all dist, while `07-build/build-record.json.input_hashes.content` and `.sitemap` cover whole inputs. Hash the emitted page at the mapped route plus page_kind. Changing its words, claims, markup or route invalidates. Rebuilding identical emitted bytes does not.
- F3 Placement and identified setting/location section: `06-images/photos.json.entries[].page`, `.placement`, `.target`, `.decorative` are explicit current values, but `photos[].entry_index` is only an array locator and stores none of their prior values. `_content_hashes[slug]` pins the source page body at placement time, not the full emitted page or section placement. Include the placement tuple and HTML. Moving the photo or changing its section invalidates; rebuild alone does not. Remap reordered entries by key, never old index.
- F4 Provenance context for a named location and stock attribution: no provenance property exists in `photos.schema.json` or `PhotoVerdict`. Page attribution and image metadata are covered by F1/F2. Any separate provenance record currently has no declared path/field or recorded identity here. Updating bound attribution/metadata invalidates; identical bytes survive rebuilding. An unspecified external provenance source cannot be called unchanged.
- F5 Rubric: `photos[].rule_version` and `satellite-review-records.ts` `PHOTO_RELEVANCE_RULE_VERSION` already pin version `1.0.0`; `PHOTO_RELEVANCE_RULE_TEXT` owns the text and the existing rule checker checks the copies. Changing policy must bump that version. Rebuild alone does not change it.
- F6 Rendered visibility/breakage, widths/states, opaque text surfaces, console/request/font/contrast/focus/motion failures, JS-off visibility, menu/header/nav fit, pinned-surface and anchor cover, and bound design-contract hard failures: these are separate P1 judgments from subroutine Step 2, using manifest `pages[].captures[]` PNG/measured paths and current built markup/package. `site-review.json` stores P1 tuples and evidence, `capture_manifest_hash`, `build_record_hash`, `dist_tree_hash`; capture manifest also stores `measurement_hash` and optional `site_package_hash`. These are current review identities, not reusable relevance identities. A normal rebuild changes build-record `built_at`, hence its byte hash and the manifest hash embedding it, even with identical dist. Always run current P1 review; never carry an old broken-render finding merely because relevance reused.
- F7 Alt text, filenames and generation prompts are explicitly excluded as evidence of image content. `entries[].alt`/`.file` are present but not independent visual identities. Full HTML may conservatively invalidate on an alt change. Do not parse alt/prompts into a substitute for judging the bytes.
- F8 The review session, batch/round, whole-site build/capture hashes, model identity and other sites are not additional relevance evidence in Step 3. `review_session_id` and current freshness hashes change between rounds without changing the photo's content. They still bind the newly written whole-site review, but stay outside D1.
D4: An old on-disk verdict without `input_key` remains readable and is not retroactively certified from today's files. The next affected review judges it once and writes its key. No migration and no preserved old pass solely on href+version. Old untouched peer reviews retain the existing peer-freshness behavior.

### Rejected options
O1: href+url_path+rule_version only. It misses changed placement, page claims and attribution with the same photo and route.
O2: build-record hash or capture-manifest hash. `built_at` propagates into both and defeats no-change rebuild reuse. Whole dist hash is stable on identical output but invalidates an unchanged page when another page changes.
O3: source-page `_content_hashes` alone. It omits rendered template/chrome claims, image bytes, placement and provenance. A new semantic context extractor adds unnecessary parsing policy.
O4: rejudge every round, reuse passes only, or key by entry index. These respectively retain variance, reopen unchanged failures, or attach verdicts to different entries after reorder.
O5: a separate permanent cache or model-specific epoch. The review already owns the verdict, and existing rule_version can own deliberate policy invalidation.

### Evidence, tier, source and date
E1 Tier 1, live code/contracts, 2026-11-12: `satellite-review-records.ts` `PHOTO_RELEVANCE_RULE_TEXT`, `PhotoVerdict`, `SiteReview`; `site-review.schema.json`; `dev-render-satellite/schemas/photos.schema.json`; `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, Steps 1–3.
E2 Tier 1, live code, same date: `dev-render-satellite/scripts/render-sites.ts` `renderSiteRecorded` writes `built_at` after rendering; `_shared/libraries/satellite-site-capture.ts` manifest binds the build-record byte hash. Existing `dev-render-satellite/test/run-render-sites.test.ts` test `rerender is deterministic (same dist tree hash)` asserts equal dist hashes. I read the test, did not run it in this notes task.
E3 Tier 2, inherited observation, same date: permitted opening maps report one consumer flip at the same href/route/version, not proof that all contextual inputs were equal. No new consumer history read here.

### Pitfalls and what removes each
R1 A cache stabilizes wrong passes too. Deliberate policy changes invalidate via rule_version; this work must not claim verdict correctness from stability.
R2 Hidden provenance invalidates the sufficiency claim. Resolve D2's named source before promising reuse of such evidence; require the judge's admitted evidence to be the bound inputs.
R3 Rendering repair and relevance repair can share `kind: photo`. Rebuild current P1 findings independently; synthesize a reused relevance-fail finding from the kept verdict, rather than copying every old photo finding.

### Unasked question
Q4: Where, exactly, does the location-photo judge obtain provenance beyond built-page attribution and image metadata? Neither declared inputs nor photos schema answer this. If there is another source, name it before finalizing the key.

## Q2: Where is reuse enforced?

### Pick, reason and cost
D5: Prep freezes the expected carried verdict before any worker can overwrite the old review; the existing atomic writer supplies the carried value; verify checks that value against prep's snapshot. One authoritative review, one transient request snapshot for the current run. Cost: extend the existing request record and its readers, not a new permanent cache.
A1 `prepare-rendered-review.ts` `prepareRenderedReview` reads the prior review before dispatch, computes current input keys with one shared helper, and records per-site keyed carry candidates under `08-review/request.json`. `requirementsFingerprint` includes the current photo-input identity and applicable policy so provenance/placement changes cannot resume an old request. Preserve the same snapshot on unchanged resume; recomputing it from an already overwritten review would make equality tautological.
A2 `_shared/libraries/satellite-review-records.ts`: extend `PhotoVerdict` and `parsePhotoVerdicts` for optional `input_key`; extend `site-review.schema.json.photos.items` likewise. Add one shared computation/selection helper used by prep, writer and verifier, using current parsed photo entries, sitemap and bytes. Reuse existing hash/canonical-JSON helpers. No change to whole-site `reviewFreshness` or its sync form.
A3 `test-rendered-satellite-batch/SKILL.md`, Work/Turn 1: replace the unconditional fresh-photo instruction and permit reading the current request's site-specific carry plan. `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, Step 3: judge only entries without a carry candidate, keep P1 current, revise the photos/output example and final never-reused sentence. State the exact evidence contract from D2 and version changes from D3. Step 2's P1 tests remain current, not reusable.
A4 `writeSiteReview`: read the current request snapshot, recompute/bind keys to current files, merge the frozen verdicts with newly judged entries, and remap only current locators. The worker cannot substitute new result/shows for a carried value. Attach computed keys rather than trusting a model to hash. Preserve carried result/shows/rule/asset/page, generate relevance-fail findings from kept failures, and derive aggregate result from current P1 plus the complete photo set. Do not copy old P1 findings. Atomic write and schema validation remain the existing boundary.
A5 `verify-rendered-review.ts` `requirePhotoVerdicts` checks carried values against the frozen request snapshot and current key, in addition to existing coverage/source-byte/page-reference/rule checks. `verifyRenderedReview` supplies the request context. This closes the bypass where a worker hand-edits a valid-shaped record instead of using the writer. Old records remain parseable; new affected-round outputs must carry current computed keys.
A6 Proofs: extend the existing records, prep and rendered-verifier suites for legacy miss, unchanged pass/fail, real rebuild changing only freshness metadata, changed image/page/placement/provenance/policy, entry reorder, interrupted resume, mixed new/reused entries, preserved shows, attempted overwrite and fresh broken-image P1 despite relevance reuse. No new merge check or test-script wiring in this fork. Rebase file overlaps with `envelope-one-path` and `records-tests`; neither is a runtime dependency.
D6: A3's instruction/read-set/output-contract changes and the carry plan delivered by A1 are model-facing. A2/A4 also alter the model's write contract. Under the standing recorded-output rule, old traces cannot prove the changed worker behavior: retain a fresh real minimal worker interaction exercising one carried and one new verdict through actual consumers, with request/trace/output/usage/cost. Run only after a covering N1 grant; N4 also remains pending for reuse policy. No paid call made or grant assumed here.
D7: Hashing, candidate selection, snapshot resume, deterministic merge, tamper detection, legacy parsing and Q3 halt enumeration are provable without a model call. Those local proofs establish script behavior; they cannot establish that the changed worker follows its new instructions. Model-facing changes require a new recording once, not a live paid run at every merge.

### Rejected options
O6: worker-only reuse. A probabilistic writer can reinterpret or overwrite the verdict; deterministic merge removes that authority.
O7: verify-only rescue of a freshly rejudged failure. It still spends the judgment, permits contradictory records and leaves the actual producer unfixed.
O8: writer compares only against the file it is about to replace, or verifier compares only with that replacement. A rerun/overwrite loses the original evidence; freeze the current request's expected values first.
O9: add keys only to the schema/parser. `writeSiteReview` currently only validates/writes atomically; schema validity alone neither computes identity nor preserves decisions.

### Evidence, tier, source and date
E4 Tier 1, live code, 2026-11-12: `prepareRenderedReview`, `requirementsFingerprint`, `unitFor`/resume flow currently carry no photo plan; `writeSiteReview` only calls `writeJsonAtomic`; `parsePhotoVerdicts` returns six fields; `requirePhotoVerdicts` validates current bindings but reads no prior verdict; `verifyRenderedReview` distinguishes affected reviews from peers.
E5 Tier 1, process contract, same date: standing-design.md, `Standing design lines`, recorded-output bullet says changed model-facing instructions/data/output contracts require the smallest fresh real recording under a covering grant. Permitted signposts Taken 4a/5a/6a and Needs N1/N4/N6 retain those boundaries. Handed-off `envelope-one-path` and `records-tests` brief/design identify the shared files and exclusions.

### Pitfalls and what removes each
R4 A resumed request could validate a changed input against its old carry plan. Include every photo-input dependency in request invalidation and recompute keys at write/verify boundaries.
R5 A copied relevance failure can be lost from findings/result, or stale P1 can be carried. Merge relevance verdicts in the script, derive their findings, and combine them with newly judged P1.
R6 A new snapshot file would become a second cache. Keep it inside the already existing request lifecycle; site-review remains the lasting verdict owner.

### Unasked question
Q5: Does the existing batch context/read contract include the network request record? Today Turn 1 promises only its declared reads and the old review. The new request read must be explicit in A3 and exercised by the fresh recording, not assumed from script tests.

## Q3: Which photos does PHOTO_REPAIR_REQUIRED name?

### Pick, reason and cost
D8: Name every current photo finding across the validated affected round when the existing control flow reaches a photo halt. Include site_id, photos_path, entry_index and failure, in stable site/entry order, deduplicating identical photo targets without dropping distinct reasons. Cost: a longer actionable halt, no new repair artifact. `mergeReviewFindings` changes its photo diagnostic construction while keeping its existing halt-selection precedence.
D9: Naming more photos does not change what blocks. A nonempty set already blocks; the code remains `PHOTO_REPAIR_REQUIRED`, no threshold or new acceptance predicate. Preserve page-content and peer/freshness refusals and don't delay an existing earlier refusal just to collect diagnostics. If a page-content refusal wins, this need not promise a complete photo list from that halted run. N4's pending reuse-policy item is separate from this diagnostic change.

### Rejected options
O10: first photo only. It hides already known repair targets and forces avoidable reruns.
O11: new dispatchable photo repair entries, relaxed failure thresholds, or changing refusal precedence to gather everything. These change routing/acceptance beyond the diagnostic question.

### Evidence, tier, source and date
E6 Tier 1, live code, 2026-11-12: `mergeReviewFindings` loops failed sites, checks page_content first, then uses `.find(kind === 'photo')` and immediately throws. `verifyRenderedReview` validates the review map before merge and refuses failed peers separately. Tier 1 scope: fork Carries explicitly assigns the first-photo issue to this chart.

### Pitfalls and what removes each
R7 Collecting only `photos[].result === fail` misses broken-render photo findings. Enumerate the existing typed photo findings, which already cover both paths.
R8 Throwing a global aggregated photo error before the existing loop changes which refusal wins. Build its diagnostic only at the existing photo-halt branch.

### Unasked question
Q6: Is the halt text ever machine-parsed beyond its code? Confirm callers before changing the message shape; preserve the existing code and target identifiers regardless.
