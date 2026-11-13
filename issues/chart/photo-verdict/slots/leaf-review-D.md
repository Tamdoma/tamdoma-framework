# Leaf review D, chart photo-verdict, leaf photo-verdict-carry

Read at framework HEAD efe7cff4b1. Disagreements only. Paths are relative to `.claude/` unless they start with `issues/`.

## F1. Criterion 7 names a session count

- Evidence: brief criterion 7 starts "One real rendered-review worker session". `chart-issues/assets/shapes.md` "Preflight and validation": the audit "refuses a live-run done-criterion that names a session count, which belongs in the handoff review line".
- Correction: start the criterion "A real rendered-review run at the worker's own pin ..." and keep the count only in readiness `bounds` and the handoff review line.

## F2. Criterion 7 asks the runner for checks the runner does not make

- Evidence: `workflow/scripts/run-unit-outcome-proof.ts` runs `evaluateAttempt` only. `skills/_shared/scripts/unit-outcomes.ts` `parseReviewArtifact` parses the review with `parseSiteReviewValue` and nothing else. `workflow/scripts/lib/rendered-review-case.ts` `assertCaseResult` compares `result` only. `requirePhotoVerdicts` is called from one place, `verifyRenderedReview` (verify-rendered-review.ts), which needs a gate handoff, comparison payloads and all site reviews. So "verify's verdict step accepts the review", "carried verdict equal to the carry file" and "no `photo` finding for the relevance photo" are not runner output. Extending the runner is excluded by the design ("no new runner, pool or replay support").
- Correction: split criterion 7. Part a: the run through the runner records a `site-review.json` and the runner exits 0 with the case's `expected.result: fail`. Part b: with the committed case seeded by `seedRenderedReviewCase` and the recorded `site-review.json` put in place, `requirePhotoVerdicts(siteRoot, siteId, review)` returns without a halt, and the recorded review holds the three stated record facts. Name part b as a replay over the committed recording in the leaf's test home, so no machinery changes.

## F3. `site-review.schema.json` is not an owned surface

- Evidence: `skills/_shared/libraries/site-review.schema.json` `photos.items` has `additionalProperties: false` and no `input_key` or `failure`. `writeSiteReview` validates against it through `writeJsonAtomic`. Every write of a keyed verdict fails until the schema changes. The design's owned list names only `satellite-review-records.ts`.
- Correction: add `skills/_shared/libraries/site-review.schema.json` to owned surfaces: `input_key` (sha256 hex, optional so pre-update reviews still parse) and `failure` (non-empty string, optional in schema, required on fail by verify per criterion 5).

## F4. "`batch.reads` include the carry file" needs a unit key whose producers and consumers the design does not name

- Evidence: `batch.reads` lists unit item keys, not paths. `skills/_shared/scripts/context-build.ts` fails `batch-missing-read` when a listed key is absent from a `work.items` unit. `skills/_shared/scripts/check-batch-reads.ts` `checkItems` also requires the path to exist (null is accepted). Units are built in three places: `prepare-rendered-review.ts` `unitFor` (owned), `prepare-rendered-review.ts` `varietyUnit` (the `network-variety` unit shares `batch.reads.review` with site units), and `run-unit-outcome-proof.ts` `renderedCaseSeed` (not owned; it builds `unit_id, unit_type, path, output_path, spec_path, review_only` itself and ignores the case's `review-manifest.yaml` unit). With a new key in `batch.reads.review`, the criterion 7 run fails at context build unless `renderedCaseSeed` changes, and the stub case unit and every variety review unit fail the same way.
- Correction: name the key (for example `carry_path`), and name each producer and consumer: `unitFor` sets it, `varietyUnit` sets it to `null`, `renderedCaseSeed` sets it when the reviewed site has photos and `null` otherwise, `check-batch-reads.ts` `checkItems` and `context-build.ts` consume it. Add `run-unit-outcome-proof.ts` `renderedCaseSeed` to owned surfaces and state in the design's standing-design reading why one unit field is test input and not runner extension. If the door reads that as extending machinery, the binding sentence needs a prerequisite leaf or an operator answer; the implementer cannot pick.

## F5. The criterion 7 case cannot be built as written

1. "One anonymized fixture site" contradicts the loader. `rendered-review-case.ts` `loadRenderedReviewCase` throws when `peers.length === 0`. Correction: "one reviewed site plus one peer".
2. How the case is produced is not stated. The existing cases come from `hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` (real render, real Chromium captures), which is not owned and stages no `06-images/photos.json` (distinct-15 `06-images` holds only svg files and `image-manifest.json`). The case needs a built dist with placed photos, capture PNGs and measured JSON. Correction: name the production route (extend `build-review-cases.ts` and own it, or a hand-assembled case from a named local render) and whether that is test input or machinery.
3. Photo sources are not named and readiness has `inputs: []`. The kitchen photo lives in the consumer repo named in INTAKE; chart proof P1 read it under the operator's `gh` login. Correction: either state that any locally available non-client image serves (the carried entry is never judged, so only its prior verdict text matters) or add the consumer read as an input or grant with path and commit.
4. "Visibly broken on its page" has no staging rule, and two existing checks limit it. `requirePhotoVerdicts` refuses an `asset_href` the built page does not reference, absent from dist, or whose dist bytes differ from `06-images/pages/<slug>/<file>`. The writer (criterion 4) refuses the `photo` finding unless a P1 entry on that page fails. A missing or corrupt asset fails the first check or cannot be judged for its own verdict. Correction: name the breakage (valid bytes, correct reference, page-level defect that fails a `default` capture, for example the image overflowing or covering text) and state which verdict the broken entry gets, since every entry still needs exactly one verdict.

## F6. Seeder: stored `input_key` trusted or rebound

- Evidence: `rendered-review-case.ts` header: "Stored hash fields are never trusted or cross-checked: every build/dist/manifest/prior-review binding is recomputed from the case bytes at seed time". `seedPriorReview` rebinds three hashes. The design says the seeder writes the carry file "via the shared carry function", which compares the stored key to the current one. A committed `prior-review.json` would then need a hand-computed `input_key`, and any later edit to a case page file silently turns the carried entry into a judged one.
- Correction: state that `seedPriorReview` rebinds each prior verdict's `input_key` to the seeded bytes with the shared key function, then the carry function runs. A prior verdict the case wants judged is simply left out of `prior-review.json`.

## F7. The key needs the current `asset_href` before any verdict exists

- Evidence: prep must compute each current entry's key to match prior verdicts, but `asset_href` is today authored by the reviewer in the verdict. The only code that builds it is `dev-render-satellite/scripts/site-dist.ts` `copyHashedAsset` (`/assets/<baseName>.<sha256[0:16]>.<ext>`), which writes files and is not reusable as a read. Brief What says "photo bytes (`asset_href`)" and criterion 1 says "the asset bytes"; the binding says `asset_href`.
- Correction: design names how the one key function gets the current href for an entry at prep (derive from `06-images/pages/<page>/<file>` bytes with the renderer's base-name rule, exported from `site-dist.ts`, or read from the built page), and criterion 1 says "the asset bytes, seen as a changed `asset_href`".

## F8. Criterion 6 precedence across sites

- Evidence: `verify-rendered-review.ts` `mergeReviewFindings` loops sites in config order and throws at the first failed site. Today an earlier site's photo halts before a later site's `page_content`. Criterion 6 says "A `page_content` finding still halts `PAGE_CONTENT_REPAIR_REQUIRED` first" without scope.
- Correction: "on the first failed site in config order, a `page_content` finding still halts first; when that site's first routable defect is a photo, the list covers every failed site, including ones that also hold `page_content` findings".

## F9. Verify with no carry file

- Evidence: criterion 5 and binding Q2 step 4 list refusals for key mismatch, carry inequality and a gone entry. Neither says what `requirePhotoVerdicts` does when `photo-carry.json` is absent or does not parse for a site whose `photos.json` has entries.
- Correction: add to criterion 5: absent or unparseable carry file halts `PHOTO_VERDICTS_INVALID` naming the path and the same re-run message.

## F10. Proof does not reach `--case <dir>`

- Evidence: readiness proof 1 lists "--case selection" under operation, but its command has no `--case` and its result names the committed stub case. Proof 2 also ran the default case. Criterion 7 rests on `--case <new dir>` with a case that carries `06-images` and a prior review. shapes.md key-part rule refuses a criterion clause resting on no proof.
- Correction: add one free dry run, `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case --dry-run`, and record it, or correct proof 1's operation line and name the gap in `limits`.

## F11. An "open for the plan" item that is already answerable

- Evidence: design "Changed state and its consumers" leaves "list every reader of `photos[]`" open. A grep for `.photos` over `.claude/**/*.ts` finds one non-test reader: `verify-rendered-review.ts` `requirePhotoVerdicts`. Other `parseSiteReviewValue` callers (`_shared/scripts/unit-outcomes.ts` `parseReviewArtifact`, `cast-satellite-status-report/scripts/gather-network-state.ts`, `workflow/scripts/check-satellite-live-replay.ts`) do not read `photos`.
- Correction: replace the open item with that list. The second open item (readers of `photo` findings) I did not check.

## Not disputed

Binding text is carried verbatim. Grant bounds and stop line are clear. Fixtures outside the named test homes that call `writeSiteReview` (`hooks/tests/manual-gate-entry.test.ts`, `resolve-gate.test.ts`, `satellite-review-spine.test.ts`, `admin-satellite-discard/test/fixture.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts`) stage no `photos.json`, so the carry-file requirement does not reach them.
