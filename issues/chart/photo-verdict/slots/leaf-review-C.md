# Leaf review, chart photo-verdict, slot C return

Disagreements only. Binding decisions not reopened.

## F1. "Turn 1 and `batch.reads` include the carry file" has no mechanism in the design, and the obvious one breaks other units

Evidence: `batch.reads` entries are unit field keys, not paths (`.claude/skills/test-rendered-satellite-batch/SKILL.md` frontmatter: `create: [spec_path]`, `review: [path, spec_path]`). `.claude/skills/_shared/scripts/check-batch-reads.ts` `checkItems` and `.claude/skills/_shared/scripts/context-build.ts` (batch reads loop) require every listed key present on every handoff item, with an existing file. Site units carry only `path`/`spec_path` (`prepare-rendered-review.ts` `ReviewUnit`, `unitFor`), and the `network-variety` unit also reaches review mode with no carry file (`varietyUnit` in the same script). The rendered-review proof unit is built in `.claude/workflow/scripts/run-unit-outcome-proof.ts` `renderedCaseSeed` (not in the leaf's owned surfaces), and the stub and distinct-15 case `review-manifest.yaml` units carry no carry key. Adding a key to `batch.reads.review` therefore fails the variety unit, both existing cases, and the proof runner, while adding it to review only leaves create-mode site units not reading the carry file in Turn 1. Design "Leaf architecture" names only SKILL.md and the subroutine for this.

Correction: design names the mechanism end to end before handoff, one of: (a) a new site-unit field (name it) produced by prep `unitFor`, by `run-unit-outcome-proof.ts` `renderedCaseSeed`, and in every case `review-manifest.yaml`, with the variety unit exempted by a named rule and the create-mode read stated; or (b) drop the `batch.reads` change and state the subroutine derives `<site_root>/08-review/photo-carry.json` from `spec_path` and reads it in Step 1. Owned surfaces then list every file the chosen mechanism touches.

## F2. The key function cannot reuse `collectSources` as stated, and its sync/async shape is undecided

Evidence: `site-dist.ts` `collectSources(inputs: SiteInputs, siteId)` needs full `loadSiteInputs` input (sitemap, schema payloads, site URL) and returns `PageSource[]` carrying post-frontmatter `bodyMarkdown`, no file name, path, or raw bytes to hash; its `parseFrontmatter` is not exported. So "sha256 of the page source file, found as `collectSources` finds it" cannot be implemented by calling it. Separately, `seedRenderedReviewCase` in `rendered-review-case.ts` is synchronous and called synchronously by `run-unit-outcome-proof.ts` and the spine tests, while the natural helpers `readSitemap` (`satellite-site-capture.ts`) and `hashFileBytes` (`satellite-review-records.ts`) are async. Design says the seeder uses "the same carry function prep uses" without stating that function is synchronous.

Correction: design states the key and carry functions are synchronous, live in `satellite-review-records.ts`, scan `04-content/pages/*.md` parsing frontmatter `url_path` themselves (mirroring `collectSources`' match rule, not calling it), and state the duplicate-`url_path` rule (refuse naming both files, or last-sorted wins as `collectSources`' Map does). Name the function's inputs (site root, site id, entry) so prep, writer, verify, and seeder all call the same signature.

## F3. `site-review.schema.json` and parser optionality are missing from owned surfaces

Evidence: `writeSiteReview` validates against `siteReviewSchema` imported from `.claude/skills/_shared/libraries/site-review.schema.json`, whose photo items have `additionalProperties: false` and a required list with no `input_key` or `failure`; the writer would refuse its own stamped output. That file is not in "Owned surfaces". `parseSiteReviewValue`/`parsePhotoVerdicts` build explicit objects, so unlisted fields are stripped: `seedPriorReview` in `rendered-review-case.ts` writes the parsed object, dropping `input_key` from a case's prior review unless the parser changes. If the parser instead made `input_key` required, verify's main loop (`verifyRenderedReview` parses every review before `requirePhotoVerdicts`) would halt `SITE_REVIEW_INVALID` on a pre-update review, not criterion 5's `PHOTO_VERDICTS_INVALID` re-run message, and prep could not read a pre-update prior review to log "carries nothing".

Correction: add `site-review.schema.json` to owned surfaces, and state in Leaf architecture: parser and `PhotoVerdict` keep `input_key` and `failure` optional and preserve them when present; the schema permits both fields; presence of `input_key` on every verdict and `failure` on fail verdicts is enforced by `requirePhotoVerdicts` (criterion 5), not by the parser.

## F4. Criterion 7's named command does not check what the criterion asserts, and the new case's construction is unnamed

Evidence: `run-unit-outcome-proof.ts` `runKind` passes when dispatch, tier, and `evaluateAttempt` dispositions are clean; it never reads `photos[]`, findings, or the carry file. `assertCaseResult` in `rendered-review-case.ts` compares only `result` to `case.yaml` `expected.result`, and runs in replay tests, not in the runner. A session that writes a relevance `photo` finding (forbidden by criterion 7) still passes the runner. Criterion 7 also says "verify's verdict step accepts the review", but no step or test home is named that calls `requirePhotoVerdicts` on the recorded review. For the case itself: `loadRenderedReviewCase` requires 1 to 14 peers, so brief's "one anonymized fixture site" must mean one reviewed site plus peer(s); existing cases are built by `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` (not owned, not mentioned), and readiness `inputs: []` names no source for the three photos or the capture PNG showing a visibly broken photo.

Correction: criterion 7 or Standing design names where its content assertions live, e.g. the replay test reads the new case's `recording/files/<network>/<site>` tree, asserts the carried/fail/broken records, and calls `requirePhotoVerdicts` on that site root. Design also states how the case is built (extend `build-review-cases.ts`, owned, or hand-assembled from the stub case), that it carries one reviewed site plus at least one peer, and where the three photo byte sets and the broken-photo capture come from.

## F5. Criterion 6 does not settle cross-site precedence, which collect-all listing forces

Evidence: `mergeReviewFindings` loops `siteIds` in order and throws on the first failed site's first routable defect. Binding Q3 says "precedence unchanged: page content first" and "when a failed site's first routable defect is a photo". Brief criterion 6 says "A `page_content` finding still halts `PAGE_CONTENT_REPAIR_REQUIRED` first." When site-1 fails only on photos and site-2 has `page_content`, today's code halts `PHOTO_REPAIR_REQUIRED` (site-1 first), a global page-content scan halts `PAGE_CONTENT_REPAIR_REQUIRED`, and collecting every photo before throwing makes the implementer choose between them.

Correction: state one rule in brief criterion 6 and design Q3. To keep precedence truly unchanged: "Sites are scanned in `siteIds` order; the first failed site with a routable defect decides the halt code; when that defect is a photo, the halt lists every failing photo from all failed sites." If global page-content-first is intended instead, say precedence changes cross-site and record why that is not a change to what blocks.

## F6. Verify's behavior on a missing or unparseable carry file is unnamed

Evidence: criterion 5 lists four `PHOTO_VERDICTS_INVALID` conditions, none of them a missing carry file. Carry equality cannot be checked without the file. The writer's missing-carry refusal (criterion 4) does not cover reviews verify receives by other paths: spliced fixture reviews (`run-fixtures.ts` `writePhotoVerdicts` cases) and any review whose carry file was deleted or never written. Skipping equality silently would let a verdict with a correct key but altered `shows` or `result` pass.

Correction: criterion 5 adds: "When `photos.json` has entries and `<site>/08-review/photo-carry.json` is missing or does not parse, verify halts `PHOTO_VERDICTS_INVALID` naming the path." Or state the skip and why it is safe.

## F7. Criterion 2's "prep log states why" has no log on the no-handoff path and no field on the handoff path

Evidence: `prepareRenderedReview(networkId, handoffPath?)` sets `prepLog` to null when no handoff path is given; `main` accepts `<network_id>` alone, and most `run-fixtures.ts` prep calls pass no handoff, so no prep log exists to state anything. With a handoff, `writePrepLog` writes a log-facts contract log whose stamp is `{status, phase, handoff_id, units, handoffs}` plus an inventory; no per-site reason field exists, and its inventory does not list the new carry files.

Correction: either put the no-carry reason per site in `photo-carry.json` itself (always written on a fresh request, readable by a test) and drop "prep log" from criterion 2, or name the `writePrepLog` stamp field that carries per-site reasons, scope criterion 2 to handoff runs, and add carry files to the `writePrepLog` inventory in owned surfaces.

## F8. The grant's invocation bound counts two different scopes

Evidence: readiness `bounds` says "at most 2 runner invocations for this leaf" and "the door's charting probe (P4) was 1 further invocation under this grant", while `stop_line` says "a third invocation needs new operator approval; stop and report when the second invocation fails". The leaf's second invocation is the grant's third, so bounds allow what stop_line appears to forbid.

Correction: one counting scope in both fields, e.g. bounds: "at most 2 invocations by leaf seats, in addition to the 1 charting probe (P4) already spent, 3 total under this grant; a third leaf-seat invocation needs new operator approval", and stop_line uses the same words.

## F9. Criterion 3 has no seam to vary the rule, so its proof cannot be written as stated

Evidence: `requirementsFingerprint` is an unexported const in `prepare-rendered-review.ts`, and `PHOTO_RELEVANCE_RULE_TEXT`/`PHOTO_RELEVANCE_RULE_VERSION` are module constants in `satellite-review-records.ts` that criterion and design forbid changing in this leaf. No test in one process can "change" them between two prep runs, so "changing rule text changes the fingerprint, so prep starts fresh" rests on a variation point that does not exist on main.

Correction: name the seam in design: prep's fingerprint computation takes the photo rule identity as a parameter defaulting to the two constants (exported for its test), or criterion 3's proof is restated as recomputing the expected fingerprint from the stated makeup independently in the test and comparing it to the `requirements_fingerprint` prep wrote into `request.json`, plus the existing mismatch-starts-fresh behavior.
