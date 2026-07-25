# Position

The operator-locked direction is sound and I do not re-open it. My position concerns the six items the brief left genuinely open, plus one item the brief mis-classifies as a verification step when it is actually build work.

**The brief's largest gap is on the ingest side of the migration, not the metric side.** `## Detailed Checklist` W4 lists "Confirm an old-shaped payload produces a clear version rejection, not a missing-field crash" as a confirmation item. That confirmation will fail as written, because no ingest-side validation exists at all. `runNetworkComparison` reads payloads with a bare `readJson<Payload>` and passes them straight to `verifyPayloadFreshness` and `buildPairwiseResults` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNetworkComparison`). The only place the payload schema is enforced is `validatePostAudit`, which validates the *per-site* payload after the *per-site* run — the network-comparison branch of that same function validates only `network-comparison.json` and the network readiness file, never the incoming payloads (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `validatePostAudit`).

The concrete failure this produces after the rename: a stale payload whose site tree is unchanged passes `verifyPayloadFreshness`, because that function reconstructs the payload and compares only `source_artifact_hashes` — nothing about payload shape or version (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `verifyPayloadFreshness`). It then reaches `pairwiseResults`, where the renamed content field is `undefined` and `.map` throws a raw `TypeError`, not an `AuditHalt`. The operator sees a stack trace instead of a halt code. Bumping `_schema_version` is therefore necessary but not sufficient: **the version assert must be added, not confirmed.**

**On metric shape, I differ from the obvious host-mirroring answer.** The brief's own framing points at reusing `jaccard` over a unioned per-site set, exactly as `structuralSimilarity` does (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `structuralSimilarity`, `jaccard`). That mirroring is right for DOM shape and URL architecture, where both sides are whole-site sets of comparable size. It is wrong for content, because content duplication is *per-page and asymmetric*. If a five-page site copies its five pages verbatim out of a twenty-page site, union Jaccard scores about `0.25` — a clean pass on the single failure mode that actually gets a network deindexed. A metric that misses wholesale page theft is a second-generation version of the defect this issue exists to remove.

**On the threshold default, I take the strict position:** ship the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel, not a number. The operator locked full blocking authority, and `approveSatelliteGate` throws `SATELLITE_APPROVAL_BLOCKED` unless `overall_status === 'pass'` with no override branch (`.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate`). Shipping a guessed number into a veto with no escape hatch is precisely how the current bug reached production. The sentinel plus the existing `THRESHOLDS_NOT_CALIBRATED` preflight halt forces the operator to look at real scores from their own network before the gate can block on them.

**One live-code correction to the brief's scope.** `buildPayload` computes `const text = ...` and `const vector = textVector(text)` and then never uses either — the returned object references only the per-page `pageVector` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `buildPayload`). Those two lines are already dead today, which also means `textVector` has exactly two call sites and both disappear with this change; `centroid` and `cosine` have exactly one caller each, `pairwiseResults`. The brief's "confirm no surviving callers" item resolves cleanly to yes for all three.

# Recommended Direction

**1. Payload shape — per-page shingle hash sets, mirroring `structural_digests`.**

Replace `paragraph_embeddings` with `content_shingles: Array<{ page_slug: string; shingle_hashes: string[] }>`. This matches the established shape of `structural_digests` and the plural-noun naming of `url_slugs` in the same interface (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `Payload`), and carries no metric name in the field, consistent with how `structural_digests` feeds `dom_structural_similarity`.

Keep the per-page grouping rather than flattening to a site-level set. It is required for the rollup in point 3, and it preserves the diagnostic value the current per-page structure already has.

**2. Shingles — `n = 5`, normalized, boilerplate-suppressed, hashes truncated to 16 hex characters.**

- Normalize with the same lowercase-and-alphanumeric-token rule already used in `textVector` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `textVector`), applied to `stripHtml` output. Reusing that exact token rule keeps one tokenization convention in the file rather than introducing a second.
- `n = 5`. Three-word shingles match common trade phrasing ("call us today", "licensed and insured") and inflate every same-industry pair; eight or more misses lightly-edited copies. Five is the standard near-duplicate window and sits between those failure modes.
- **Suppress site-internal boilerplate before emitting.** Drop any shingle appearing on at least half of that site's own pages. Navigation, footer, and CTA text repeats across a site by construction, and it is the single most likely cause of a false block under the new metric. This is computable entirely within one site's payload build, needs no configuration, and stays deterministic. I regard this as the highest-value detail in the whole change and the brief does not name it.
- Store `sha256(shingle).slice(0, 16)`. Sixty-four bits is collision-negligible at the ~10^4 shingles a site produces, and it bounds payload growth against raw strings. Reuse `sha256` from `audit-io.ts` (`.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` `sha256`).
- **Sort every emitted hash array.** `stableJson` sorts object keys but maps arrays without reordering them (`.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` `stableJson` / `sortValue`), and the payload feeds `audit_run_id` directly via `sha256(stableJson({ payloads, config }))` in `runNetworkComparison`. Unsorted arrays would break run-id determinism.

**3. Rollup — maximum symmetric containment over cross-site page pairs.**

For a site pair, score `max` over every cross-site page pair of `|A ∩ B| / min(|A|, |B|)`, where `A` and `B` are the two pages' shingle-hash sets. Skip page pairs where either set is empty; score `0` when no comparable pair exists.

- Containment rather than Jaccard because page lengths differ legitimately; a short page lifted into a longer one is still duplication, and Jaccard's denominator hides it.
- Maximum over page pairs rather than a union rollup because the deindexing failure mode is "these two pages are the same page," and any aggregate dilutes a real hit below any usable threshold, as the five-into-twenty example above shows.
- Cost is bounded: ten sites is forty-five site pairs, and ten pages a side is one hundred set comparisons each — a few thousand set intersections, trivially inside the existing runtime.
- The score rises monotonically with duplication, so `pair`'s `status: value > threshold ? 'fail' : 'pass'` needs no inversion (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `pair`).

This does add a comparison function alongside `jaccard` rather than reusing it. I accept that cost deliberately: `jaccard` stays untouched and keeps serving `structuralSimilarity` and `url_slug_jaccard`, and the new function is a peer at the same level of the same file, not a parallel module or a new placement location.

**4. Naming.** Take the brief's working names as-is: metric `cross_site_content_overlap`, config key `cross_site_content_overlap_threshold`, payload field `content_shingles`, subroutine ids `validation/check-cross-site-content-deferred` and `validation/network-content-overlap-pairwise`, with script and contract filenames matching. I found no collision against the existing metric enum or subroutine table (`.claude/skills/test-audit-satellite-network/SKILL.md` `## Subroutines`; `.claude/skills/test-audit-satellite-network/data/network-comparison.schema.json` `pairwise.items.properties.metric.enum`).

**5. Version bump — `2.0.0`, with the assert added at ingest.**

- `per-site-comparison-payload.schema.json` and `network-comparison.schema.json` both pin `"_schema_version": { "const": "1.0.0" }`; `audit-report.schema.json` pins the same. The readiness shape changes too, because `embedding_model_id` / `embedding_provider` / `embedding_fixture_hash` leave the `Readiness` interface (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `Readiness`), so all three artifacts bump together.
- The TypeScript side is partly self-enforcing: `Readiness._schema_version` and `Payload._schema_version` are string-literal types, so the literal at each write site must move with them.
- `validateNetworkReadiness` compares against a hardcoded `'1.0.0'` string rather than reading the schema (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `validateNetworkReadiness`). That literal is easy to miss and is not covered by the schema files.
- Add an explicit ingest assert in `runNetworkComparison`, immediately after the payloads are read and before `verifyPayloadFreshness`, raising a new halt code — `PAYLOAD_SCHEMA_VERSION_MISMATCH` — naming the offending payload path and the version found. This is the only thing standing between an old payload and a raw `TypeError`.

**6. Regression coverage — four cases, two of them adversarial.**

Beyond replacing the case at `run-fixtures.ts:978-988`, the suite needs a case that fails against a content-blind constant. A near-duplicate case and a distinct case together satisfy that: any implementation returning a fixed value fails one of them. Add the boilerplate case explicitly — two sites sharing navigation and footer text but with genuinely distinct body prose must **pass** — because that is the exact regression that would re-create the reported symptom under a new name.

# Risks

Severity-ordered.

1. **Boilerplate re-creates the false block.** Shared nav, footer, and CTA text across blueprint-built sites is real shingle overlap. Without site-internal suppression, thin pages (contact, privacy) will score near `1.0` on containment and hard-block a clean network — the reported bug with a new metric name. *Smallest safe fix:* the ≥50%-of-own-pages suppression in Recommended Direction point 2, plus the mandatory boilerplate fixture in point 6. *Verification:* a two-site fixture sharing chrome but not body prose must reach `overall_status: pass`.

2. **The version bump does not reject anything by itself.** Covered above; without the ingest assert the migration surfaces as an unhandled `TypeError` rather than a halt. *Smallest safe fix:* the `PAYLOAD_SCHEMA_VERSION_MISMATCH` assert. *Verification:* a fixture feeding a `1.0.0`-shaped payload into network-comparison must produce that halt code.

3. **Threshold miscalibration is terminal.** Full blocking authority plus no override in `approveSatelliteGate` means a wrong default number strands every network. *Smallest safe fix:* ship the sentinel, not a number. *Verification:* the existing `THRESHOLDS_NOT_CALIBRATED` fixture, retargeted to the renamed key.

4. **Max-containment is sensitive to one bad page.** By construction a single duplicated page blocks the network. That is the intended semantics, but it means one shared legal-boilerplate page is a hard block. Risk 1's suppression handles the within-site case; a page that is *wholly* boilerplate may still trip it. *Verification:* the boilerplate fixture should include a thin page, not only content pages.

5. **Rename blast radius is not typecheck-covered.** The metric string lives in a TypeScript union *and* in a JSON Schema `enum` *and* in subroutine ids *and* in the `runCli` dispatch table *and* in `SKILL.md`. Only the first is caught by `bun run hooks:typecheck`; a missed JSON site surfaces as a `POST_AUDIT_VALIDATION_FAILED` at runtime. *Smallest safe fix:* a repo grep for both `semantic` and `embedding` as an explicit acceptance gate, which the brief already has.

6. **Payload build runs twice per comparison.** `verifyPayloadFreshness` rebuilds every site's full payload to compare `source_artifact_hashes`, discarding the rest. Shingling therefore runs once at per-site audit and again for every site at network comparison. Acceptable at ten sites with single-pass normalization; it argues against any quadratic-in-page-length normalization step.

7. **Fixture payload versions are hardcoded.** `run-fixtures.ts` carries literal `_schema_version` values in its fixture builders, including a `0.3.0` and a `1.0.0`. These move with the bump and are easy to miss.

# Simpler Alternative

Union the per-site shingle hashes into one set per site and score with the existing `jaccard` helper, mirroring `structuralSimilarity` exactly. The payload field becomes a flat `string[]`, no new comparison function is added, and the diff shrinks to roughly a dozen lines in `audit-core.ts`.

I do not recommend it, and the reason is specific rather than aesthetic: union Jaccard cannot see partial duplication. A site pair where a handful of pages were copied and the rest are original scores low enough to pass any threshold that a clean same-topic pair also passes, so there is no threshold that separates them. The metric would be honest about what it computes — a real improvement over today — but still unable to catch the failure mode the audit exists for. Given the operator granted this metric full blocking authority, an honest-but-blind metric holding a veto is close to the position the issue is trying to leave.

It is, however, the right fallback if the max-containment rollup proves too noisy in calibration against a real network. Both share the same payload contents; only the rollup differs, so retreating to it later is a small change.

# Checklist

- [ ] Add `contentShingles(text: string): string[]` to `audit-core.ts`, reusing `textVector`'s token rule and `audit-io.ts` `sha256`; emit sorted, deduplicated, 16-character truncated hashes.
- [ ] Apply site-internal boilerplate suppression (drop shingles present on ≥50% of the site's own pages) inside the payload build, where all of one site's pages are already in scope.
- [ ] Replace `Payload.paragraph_embeddings` with `content_shingles: Array<{ page_slug: string; shingle_hashes: string[] }>` and update `per-site-comparison-payload.schema.json` (`additionalProperties: false` makes this a hard swap).
- [ ] Delete the dead `text` / `vector` locals in `buildPayload`, then delete `textVector`, `centroid`, and `cosine` — all three lose their last callers with this change.
- [ ] Add `maxContainment(left: Payload, right: Payload): number` beside `jaccard` and `structuralSimilarity`; leave `jaccard` untouched for its two existing consumers.
- [ ] Swap the first entry of `pairwiseResults` to `cross_site_content_overlap` reading `config.cross_site_content_overlap_threshold`; confirm no inversion is needed against `pair`'s `value > threshold`.
- [ ] Update the `NetworkPairwiseResult.metric` union and the `metric.enum` in `network-comparison.schema.json` together.
- [ ] Add the `PAYLOAD_SCHEMA_VERSION_MISMATCH` assert in `runNetworkComparison` after the payload read and before `verifyPayloadFreshness`; register the halt code wherever the other halt codes are registered.
- [ ] Bump `_schema_version` to `2.0.0` across the three schema files, the two TypeScript literal types, every write site, and the hardcoded literal in `validateNetworkReadiness`.
- [ ] Remove `embedding_model_id` / `embedding_provider` / `embedding_fixture_hash` from `Readiness` and `PreflightContext`, and the `EmbeddingProvider` type, `embeddingProvider`, `modelByProvider`, `embeddingFixtureHash`, `bootstrapEmbeddingFixture`, and `liveEmbeddingHashForProvider`.
- [ ] Delete `scripts/provider-embedding-hash.ts`, `scripts/bootstrap-embedding-fixture.ts`, `data/embedding-fixture.json`, and the four embedding halt codes with their fixtures.
- [ ] Rename `scripts/check-cross-site-semantic-deferred.ts` and `scripts/network-paragraph-embedding-pairwise.ts`, their subroutine ids, the `runCli` dispatch entries, and the two subroutine contract files — rewriting the contracts' Inputs (which currently list `embedding_provider` / `embedding_model_id`) and Halt Conditions (which currently list three embedding codes).
- [ ] Update `SKILL.md` subroutine rows and the `## Validation Checklist` line that mentions missing embedding fixtures.
- [ ] Rename `cross_site_semantic_similarity_threshold` and delete `embedding_provider` / `embedding_model_id` in `satellite-network-config.schema.json`; carry the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel onto the renamed key unchanged; update both example configs.
- [ ] Fixtures: near-duplicate content → `blocked`; distinct same-topic content → `pass`; shared-chrome-but-distinct-body (including a thin page) → `pass`; old-version payload → `PAYLOAD_SCHEMA_VERSION_MISMATCH`; retarget the `THRESHOLDS_NOT_CALIBRATED` case to the renamed key; delete the embedding preflight and model-mismatch cases; move the hardcoded fixture `_schema_version` literals.
- [ ] Add `reference-index.md` rows for `audit-core.ts` and both renamed scripts, which the index currently omits entirely.
- [ ] Run `bun run hooks:typecheck` and `bun run test:audit-satellite-network`; grep the repo for `semantic` and `embedding` and confirm no orphan outside this issue's own artifacts.

## Rebuttal Addendum

The peer's position and mine converge on most of the change: five-word shingles, the existing `/[a-z0-9]+/g` token rule, SHA-256 fingerprints, sorted output, the `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` sentinel as the shipped default, full blocking authority, total deletion of the provider surface, and an added ingest-side version assert. Three things I contest, four I adopt, and one finding neither of us caught.

**1. The site-union rollup is the one material defect, and the peer's argument for it inverts the failure mode.**

The peer rejects containment on symmetry grounds: containment "can report a small site as fully copied from a large site even when the copied material is a small fraction of the larger corpus." That describes a satellite that lifted its entire corpus verbatim out of a network peer. It is not a false positive — it is the single clearest footprint the audit exists to catch. Deindexing is adjudicated per URL; the donor's corpus size is not a mitigating fact about the copied page.

The arithmetic is worse than the peer's framing suggests, because the real damage is not the wholesale case but the partial one. Take two twenty-page sites at roughly five hundred words per page, so about ten thousand unique five-word shingles each. If two pages are copied verbatim, the shared set is about one thousand shingles and union Jaccard is roughly `1000 / 19000 ≈ 0.053`. Two clean same-topic sites in the same trade will land somewhere in a comparable low band from shared stock phrasing. There is no threshold that separates `0.053` from same-topic noise, and two duplicated pages across a network is a real, reportable footprint. Union Jaccard's score tracks *what fraction of the corpus was copied*, not *whether any page is a duplicate*, and the gate's question is the second one. Max symmetric containment over cross-site page pairs returns roughly `1.0` for that same pair and leaves the clean pairs low.

The peer also declines page-pair comparison because it "avoids page-route alignment assumptions that the current payload does not establish." This is a misreading of what the rollup requires. Maximum containment is taken over *every* cross-site page pair, not over slug-matched pairs; it assumes no route correspondence whatsoever and never reads `page_slug` as anything but a diagnostic label. The payload already groups the comparison signal per page (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `Payload`), so per-page sets preserve the existing artifact shape rather than assuming a new one.

**2. The peer's boilerplate stance depends on the same dilution it should be arguing against.**

The peer forbids boilerplate handling and justifies it with "site-wide set Jaccard dilutes small repeated chrome against the full corpus." That is true, and it is the same mechanism that hides two copied pages inside a twenty-page corpus. Dilution cannot be a safety feature for chrome and a neutral property for duplicated prose; it is one behavior. So the boilerplate question is not independent of the rollup fork — it is downstream of it. Under site-union, chrome is genuinely diluted and no suppression is needed; under any per-page rollup, a page that is mostly chrome scores high against the peer site's equivalent page and suppression becomes mandatory. Resolving the rollup resolves this.

**3. Deferring the hash-width decision to "measure during implementation" is not free here.**

The peer keeps full sixty-four-character hashes and treats truncation as a later evidence-backed change. In a normal codebase that ordering is right. Here the hash width is a shipped artifact contract inside a migration the brief locked as one atomic change (`## Decision Framing`, sequencing), so narrowing it later is a second `_schema_version` bump and a second forced re-audit of every site. The decision is now or never-cheaply.

The arithmetic is available without measurement. `stableJson` pretty-prints at two-space indent (`.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` `stableJson`), so a nested array element costs about seventy-six bytes at sixty-four hex characters versus about twenty-eight at sixteen. A twenty-page site is roughly ten thousand shingles: about 760 KB against about 280 KB, and a ten-site network multiplies that. The payload is then serialized again in full for `audit_run_id` via `sha256(stableJson({ payloads, config }))`, and `verifyPayloadFreshness` rebuilds every site's payload from disk to compare hashes (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNetworkComparison`, `verifyPayloadFreshness`). Sixteen hex characters is sixty-four bits of collision space against roughly `10^4` shingles per site — negligible by a wide margin. I hold to truncation, and note the peer's own deduplication point does not bound this, because deduplication removes repeats, not the corpus.

**4. Four things in the peer's position I adopt outright.**

- *Empty and short corpora.* Pages under five normalized tokens emit no shingles, and the behavior must be defined rather than discovered. Adopted: skip page pairs where either set is empty, score `0` when no comparable pair exists, and fixture the all-empty case. My position asserted this for the rollup but did not carry it down to the sub-window page.
- *Threshold equality.* `pair` fails only on `value > threshold`, so an exactly-equal score passes (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `pair`). A boundary fixture belongs in the suite. I missed this.
- *`perSiteCheckIds`.* The renamed per-site check id is registered there (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `perSiteCheckIds`), a rename site my checklist omitted while naming the `runCli` dispatch table.
- *Non-ASCII normalization.* Reusing the `/[a-z0-9]+/g` vocabulary silently drops non-ASCII prose (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `textVector`). I recommended that reuse for single-tokenizer consistency and still do, but the peer is right that the consequence should be recorded as an accepted limit rather than inherited unstated.

I also accept the peer's rejection of raw shingle storage for the additional reason it gives — committing audited prose into a framework artifact — and its `requiredThresholdFields` observation, which I confirm: the threshold name is a literal in that array and the sentinel comparison is a string equality inside `resolvePreflight`, so the rename must move both (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `requiredThresholdFields`, `resolvePreflight`).

**5. One correction to my own position, triggered by the peer's short-corpus risk.**

The peer's short-pages risk generalizes past the case it states: a site can have few *pages*, not just short ones, and nothing upstream guarantees otherwise — `runNetworkComparison` enforces a minimum number of sites, never a minimum number of pages per site (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `runNetworkComparison`). My "drop shingles present on at least half of the site's own pages" rule fails outright on a two-page site, where every shingle on either page meets the ratio and the whole corpus is erased. I withdraw the ratio. The safe form is narrower: suppress only shingles present on *every* page of a site with at least two pages, which removes invariant navigation and footer chrome without touching prose repeated across a subset of pages. The fixture set needs a two-page case proving suppression does not empty the corpus.

**6. A deletion surface neither checklist names.**

A scoped grep across the skill returns 163 matches for `semantic` or `embedding` across 22 files. Four carrying surfaces appear in neither position's checklist nor the brief's `## Scope`: `kit/quickref.md`, which lists `cross_site_semantic_similarity_threshold` in its `## Threshold Reference` table with a calibration start of `0.82`, carries an `## Embedding Bootstrap` section invoking the deleted script, and lists two embedding halt codes in its fixture-coverage table; the header comment in `scripts/preflight.ts`, which enumerates three embedding halt codes; `subroutines/validation/preflight.md`, whose `## Halt Conditions` lists `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED`; and the three fixture directories `test/fixtures/EMBEDDING_PROVIDER_DRIFT/`, `EMBEDDING_MODEL_MISMATCH/`, and `EMBEDDING_FIXTURE_NOT_BOOTSTRAPPED/`. The quickref threshold table is the most consequential: it is operator-facing calibration guidance that would survive the rename pointing at a dead key.

The same grep corrects an acceptance criterion I proposed. A blanket repo grep for `semantic` is unusable as a gate: `scripts/contrast-core.ts` alone carries twenty hits from design-token paths such as `semantic.colors.<scheme>.surface`, entirely unrelated to this metric. The gate must be scoped to the comparison path or matched against `cross_site_semantic` and `embedding` specifically.

## Addendum Log

- Placeholder file created during portable seed import.
- Independent planning position written against the grill-sharpened brief; recommends per-page shingle sets with max-containment rollup, boilerplate suppression, sentinel-as-default, and an added ingest version assert.
- Planning rebuttal round 1: held per-page max containment and 16-character hashes against the site-union position, adopted the peer's empty-set, threshold-equality, `perSiteCheckIds`, and non-ASCII items, narrowed own boilerplate rule from a half-page ratio to all-page recurrence, and added four undocumented deletion surfaces plus a scoped-grep correction.
