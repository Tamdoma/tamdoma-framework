# Pull handoff, blind notes B

Read 2026-10-12 at main `1b8d3a4373f3a6b898d1634b330a83ac5465a056`. No A notes, merged notes, or this fork's Findings read. No outside calls or implementation edits.

`S` below means `.claude/skills/test-audit-backlink-portfolio/`, relative to `/home/ivan/Work/infra/tamdoma/framework`. `R` is the identity-validated manifest directory, `seo/[site_slug]/backlink-pulls/[run_id]/`. Evidence tier throughout is **better-than-training**, inspected repository source and contracts, dated 2026-10-12. Intake reports are observations, not executable proof.

## Q1. Reconstruct at analysis or persist the normalized pull

### 1. Pick, reason and cost

Persist one versioned `BacklinkPullResult` at successful pull completion, proposed path `R/backlink-pull-result.json`. Analysis receives its path, schema-parses it once, and consumes the recorded target and competitors. Keep the existing bound site_slug/run_id and manifest_path. No nested handoff object and no fallback reconstruction on a missing or invalid result.

This gives separately dispatched analysis a durable producer-owned input and freezes the normalized evidence it actually consumes. Cost: one declared intermediate artifact, a versioned writer/reader schema, and explicit exclusion from the promoted analytical pack. Raw CSVs remain retained source evidence. A snapshot does not invent missing metadata. Resolve the metadata gaps below at the producing boundary before claiming completeness.

### 2. Rejected option

Reconstruct at every analysis dispatch from raw CSVs plus the current manifest. Row normalization is mostly recoverable, but “every required field is recorded” is false today. Reconstruction also reruns normalization against a manifest which later phases mutate. It could work after making every non-row input durable and immutable, but that adds a source-snapshot contract while still leaving normalization at the consumer. The producer-owned normalized result directly closes the missing phase input.

### 3. Evidence

`S/subroutines/data/csv-normalise.md:49-146` defines `{ target, competitors }`. Each pull carries identity, target URL, pulled_at, input mode, costs, competitor identity, vocabulary, unknown headers and pull accounting, plus anchor summaries, referring-domain rows and backlink rows. It does **not** contain classified or clustered anchor caches. `:219` explicitly writes nothing. `phases/whole-skill-pull.md:19-23,44-51` returns only that in-memory result, whereas `phases/whole-skill-analysis.md:14-16` requires it at admission.

Data completeness today:

- **API rows:** `S/scripts/run-ahrefs.ts:177-191,272-289` writes the three target CSVs and competitor equivalents, plus cost accounting. Most normalization inputs survive. Competitor profiles intentionally omit traffic and snippets (`scripts/libraries/ahrefs-cost.ts:79-95,119-125`), so those values must remain unavailable rather than become measured zeros or target evidence.
- **API metadata:** setup records identity/vocabulary; pull records costs and discovered competitor hosts. The required normalized `pulled_at` has no writer in init-run-manifest or run-ahrefs. API competitor brand rules permit a salient noun phrase from SERP title (`csv-normalise.md:158`), but the actual query selects `position,url,type` (`scripts/libraries/ahrefs-pull.ts:146`), and discovery saves no title. No normalized-result choice can recover evidence that was never obtained.
- **CSV mode:** target raw files, optional competitor folders and sidecar brand_tokens are supported (`csv-normalise.md:153-165,206-215`). Unknown columns and CSV-only spam_score_raw must survive with their provenance. Required-header checks alone do not define defaults for every optional typed field. Preserve the distinction between absent taxonomy and explicit `{}`. Competitor host must come from actual identity evidence, not reversing a lossy folder slug. The fixture helper currently replaces hyphens with dots (`scripts/verify-canonical-pull-fixture.py:229-236`), which is not a general inverse of slug generation.
- **Partial competitors:** the API runner can leave incomplete folders while recording endpoint failures (`run-ahrefs.ts:429-455`); normalization currently refuses missing competitor CSVs (`csv-normalise.md:242-245`). Persisting an envelope must not silently drop those folders or publish a target-only intermediate as final success.

No recorded real Ahrefs pull found. The canonical fixture explicitly says it is synthetic and contains no Ahrefs/customer rows (`S/kit/fixtures/canonical-pull/INDEX.md:3`). Runner mocks construct responses (`S/scripts/test/_helpers/ahrefs-rest-mock.ts:26-39`). Tracked and hidden CSV inventories outside chart/worktree copies found only fixture paths, including copied fixtures under `.temp`. The available live-smoke script is a call mechanism, not a recording. Its saved no-argument run failed before the call (`issues/closed/verify-gate/test-cleanup-shared/implementation/evidence-u1/ahrefs-smoke-noargs.log:9-12`).

### 4. Pitfalls and what removes them

- **P1: A file exists but belongs to another run or is incomplete.** Publish the final envelope only after required normalization succeeds. Validate version and bound identity at analysis admission. Missing, invalid and mismatched artifacts refuse without reconstructing or making API calls.
- **P2: Tests only prove their invented provider shape.** Use the real writer/parser for CSV-mode proof. A provenance-bearing real Ahrefs capture is still needed for API-mode proof under systemic 3a. Synthetic fixtures remain useful for deliberate breaks. This pass makes no paid call and supplies no API proof.
- **P3: API-only anchor caches disappear across phases.** Do not rely on undocumented optional handoff caches. Q2's shared deterministic functions must produce the same target rows for discovery and analysis from the persisted normalized evidence, with no second paid pull.

### 5. Additional question

**Q4:** What producing step records pull time and authoritative competitor host/brand evidence in both modes? Recommend recording actual pull completion metadata and supplied/resolved brand evidence once, not substituting analysis time or guessing a brand phrase from the slug. The brand-evidence owner must settle the title gap. Keep the existing missing-file refusal for partial competitors unless the operator explicitly chooses a different outcome.

## Q2. Scripts or inline normalization/classification/clustering

### 1. Pick, reason and cost

Implement the transformations as shared deterministic functions called by the real phase scripts and their proofs. Declare target `R/classification.csv` and `R/cluster.csv` as outputs of their respective writers. Promotion maps those two paths to the existing flat destination. CSVs are serialized from the same classified/clustered rows used by discovery, findings and reports. Competitor processing must never overwrite target CSVs.

Normalization is mechanical parsing. Classification and clustering express rule intent, not open-ended analyst judgment, but several rules need closure before a script can implement them honestly. Cost: executable boundary schemas and explicit matching/serialization rules. Do not mechanically copy the fixture approximations.

### 2. Rejected options

- Keep all three inline. This retains the memory-only boundary, missing writers and repeated agent interpretations of fixed rules.
- Add CSV writers inside reporting or promotion. Those stages consume completed analysis. They must not reclassify, reconstruct clusters or manufacture missing evidence.
- Treat every prose example as a complete algorithm. Generic and spam examples are not exhaustive matching rules, and confidence cases overlap. Settle those small ambiguities before implementation rather than labeling current prose fully deterministic.

### 3. Evidence

`S/subroutines/data/csv-normalise.md:167-215` specifies aliases, required headers, typed conversion, stable competitor order, link hashing and nofollow precedence. The Python fixture contains a separate parser, not a production entrypoint (`scripts/verify-canonical-pull-fixture.py:239-350`).

`analysis/anchor-classification.md:57-64` fixes bucket precedence. `:72-75` lists spam examples, and `:108-135` defines confidence and stable evidence. The phrase “closed generic navigation phrases” at `:61` lacks a complete declared list. Shared stripping is ordered but prose-only (`libraries/free-text-stripping.md:20-30`).

`analysis/anchor-cluster-keywords.md:38-45,90-108` fixes taxonomy precedence, declared cluster casing, keyword order and first match. Omitted taxonomy uses documented defaults, `{}` means no clusters, and non-object collections normalize to omission. Exact token/phrase matching still needs one specified implementation. Rows without a cluster stay in classification evidence and never become an invented cluster.

Both subroutines currently declare no disk outputs (`anchor-classification.md:13`, `anchor-cluster-keywords.md:16`). Current consumers are the diff (`analysis/diff-vs-prior-run.md:16-17,68`), both report renderers (`report/render-team-report.md:16-18`, `render-client-report.md:17-19`) and promotion (`finalize/promote-deliverable.md:19-20`). Findings also retains the full row arrays (`analysis/findings-consolidate.md:87-88`). Reports consume current RunArtifacts values, not necessarily independent disk reads.

The smoke helper's CSVs are not truthful writer proof. `scripts/smoke-promotion.ts:253-270` computes classifications with its own simpler rules and calls fixture-only source_cluster a cluster_signature. The real signature contract is SHA1 of normalized label and sorted member-anchor set (`libraries/run-diff-contract.md:75-88`). The diff CSV reader expects bucket/count and cluster_signature/link_count (`scripts/verify-diff-fixture.py:42-55`), while public bucket literals use hyphens and the fixture uses underscores. Declare the serialization relationship explicitly.

### 4. Pitfalls and what removes them

- **P4: Script and verifier implement different rules.** Proof calls the production functions. Use existing fixtures for input conditions, not a second implementation as the oracle. Include brand-plus-service precedence, alias headers, unknown columns, empty taxonomy, overlap order and unclustered exact-match rows.
- **P5: Target evidence changes between discovery and reporting.** Both phases use the same functions and recorded vocabulary. Emit CSVs from those actual rows. Check output declarations and promotion/read declarations under systemic 2a.
- **P6: Counts silently change meaning.** Define counts and grouping before writing the CSV schema. Recommend link-weighted bucket and cluster counts using links_to_target, with stable signatures computed from cluster members, not fixture labels.

### 5. Additional question

**Q5:** Which closed phrase sets, matching boundaries and confidence precedence are intended? Recommend literal data-driven rules. Also confirm that the CSV counts mean links, rather than distinct anchor strings. The smoke writer weights links while the canonical fixture's bucket_distribution counts rows (`verify-canonical-pull-fixture.py:447-465`), so the existing helpers cannot settle that choice.

## Q3. Prior-pack reads

### 1. Pick, reason and cost

Declare the actual four parsed prior inputs: findings.json, classification.csv, cluster.csv and competitor-benchmark.csv. Remove prior diff.json as a presence-only dependency. Keep all nine promoted artifacts, since promotion's pack contract is already taken. Align the diff with the real findings writer's schema and preserve segmented-benchmark migration behavior.

This is the known reader set, not a claim that its current semantics are complete. The toxic-tail and current-input gaps below need resolution before a final reader contract. Cost: correcting prose and fixture expectations, then proving the consumer on actual writer outputs.

### 2. Rejected options

- Require every promoted artifact merely because it is in the nine-file pack. Reports and link-grades are not read by the fixture diff, and pack membership is not evidence of a reader dependency.
- Declare five reads because PRIOR_REQUIRED contains five names. diff.json is checked for existence but never parsed. That dependency has no demonstrated role in calculating this diff.
- Take the fixture's findings object as the production schema. It requires fields absent from the real writer and uses a different toxic-tail source.

### 3. Evidence

`S/scripts/verify-diff-fixture.py:12-13` requires five prior names, but `:139-140,167-195` parses only the four above. Benchmark is read for its segmented header. The fixture does not implement the benchmark row comparisons described by `libraries/run-diff-contract.md:118`.

The findings mismatch is concrete. The fixture reads top-level brand_share and service_page_coverage (`verify-diff-fixture.py:88-92,199-201`); `analysis/findings-consolidate.md:83-95` emits patent_findings and coverage_findings instead. Branded share is a detector metric (`analysis/patent-branded-share.md:49,64`). The consumer must read the producer's schema, not require hand-added fields.

Toxic-tail mismatch: the fixture derives domain sets solely from patent-source-topicality findings (`verify-diff-fixture.py:80-85`). Production prose instead pins evidence to raw/toxic-links-summary.json (`analysis/diff-vs-prior-run.md:58,74`). That summary has aggregate counts and no flagged-domain list (`analysis/toxicity-tiering.md:92-99`), while RunDiff requires new, resolved and persistent domain lists. The flat prior pack also has no raw/ subtree. A filename declaration alone cannot fix this information gap.

### 4. Pitfalls and what removes them

- **P7: A second run passes only with fixture-added fields.** Generate the first pack through real writers, promote it, then run the actual diff reader for the second audit. Deliberate missing/schema breaks must refuse. Preserve first-run baseline and segmented migration semantics.
- **P8: Circular current evidence.** Analysis invokes diff before findings-consolidate (`phases/whole-skill-analysis.md:63-64`), while diff asks for current findings and findings includes run_diff. Give diff explicit pre-consolidation current evidence, then consolidate the returned diff. Do not require a current findings file that cannot yet exist.

### 5. Additional questions

**Q6:** Confirm the current-input order: diff consumes the existing pre-consolidation analysis values, then findings is written with the resulting run_diff. This removes the circular dependency without a temporary incomplete findings file.

**Q7:** Which domain set defines toxic_tail: topicality flags, toxicity-tier candidates, or another named upstream set? The fixture and prose disagree, and the summary lacks the required domain identities. Settle the meaning and its retained evidence with the toxicity/disavow owner before declaring that reader sufficient. Do not silently substitute topicality for all toxicity.
