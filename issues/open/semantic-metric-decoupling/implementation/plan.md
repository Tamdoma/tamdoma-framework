# Implementation Brief

Seed: `issues/open/semantic-metric-decoupling.md`
Planning brief: `issues/open/semantic-metric-decoupling/planning/plan.md`

## Inherited Intent Snapshot

**Requested change** — Replace the satellite-network audit's fake semantic check with an honest, content-sensitive word-shingle overlap metric that keeps full gate-blocking authority, and delete the embedding provider surface that advertises a capability the audit never used.

**Execution outcome sought** — One atomic change lands `cross_site_content_overlap` in place of `paragraph_embedding_cosine`, deletes the embedding surface entirely, bumps the artifact schemas, and leaves `bun run hooks:typecheck` and `bun run test:audit-satellite-network` both green with fixtures that fail any content-blind implementation.

**Why this implementation matters now** — The planning decision is operator-approved and settled. What remains is execution risk: this change cannot keep the fixture suite green while it is in flight, so the only protection available is that every intermediate failure is the one the implementer expects. Two orderings destroy that property and both are easy to walk into.

**Constraints and exclusions** — No threshold inflation, no artifact forging, no change to the three sound structural metrics, no change to `resolve-gate.ts`, no bypass flag or soft-failure mode, no per-network local edit as the fix, no compatibility adapter or dual-read payload union, no deprecated aliases. The planning decisions are not re-opened during implementation.

**Complexity posture** — Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger** — Implementation synthesis approved and the issue marked execution-ready.

## Implementation Scope

The surface inventory is inherited verbatim from `planning/plan.md` `## Scope` and is not restated here. This brief adds four surfaces that the planning scope did not name, all discovered during the implementation grounding pass:

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `SiteOptions`, `siteFixturePages`, `siteFixtureHtml`, `writeSiteDist`. The fixture site builder is itself a work surface, not just a test file. It cannot currently express a site whose pages differ, which makes four of the required W5 fixtures unwritable.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runNetworkComparison`'s inline `network-deploy-readiness.json` object literal. A fourth `_schema_version`-bearing artifact with no schema file and no declared interface, which planning's "all three artifact schemas" wording does not cover.
- `.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json`, `.../network-comparison.schema.json`, `.../audit-report.schema.json` — named in planning's scope, but promoted here to first-class edit targets in the same wave as the runtime literals rather than a separate documentation step.
- `.claude/skills/test-audit-satellite-network/test/fixtures/` — the halt-code marker tree, resolved below as an inert, incomplete artifact rather than a registry.

## Non-Goals

All planning non-goals carry forward unchanged. Implementation adds three:

- No new module for the metric. The three helpers stay local to `audit-core.ts`; both consultants independently reached this and the host codebase already places `jaccard` and `structuralSimilarity` there.
- No new halt-code marker directory. Resolved below on evidence.
- No mechanical repo-wide find-and-replace for the rename. It would rewrite this issue's own artifacts and the unrelated design-token matches that made a blanket `semantic` grep unusable.

## Deliverables

All planning deliverables carry forward. Implementation adds:

- An additive per-page body-text capability in the fixture site builder, defaulting to today's single-string behavior so no existing fixture changes meaning.
- A recorded expected-failure set for the intermediate steps, so planned breakage is distinguishable from regression.
- A fourth artifact (`network-deploy-readiness.json`) migrated to `2.0.0` alongside the three schema-backed artifacts.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Judge Synthesis

Both implementation positions describe the same change and differ almost entirely on ordering. Codex produced the better *surface inventory*; Claude produced the better *sequence*. Four real forks were resolved.

**Execution order — merged, and one internal contradiction corrected.** Codex's step 1 bundles "schema-version constants" into the first edit; its step 4 then bumps the same versions again. Those cannot both be right, and doing the version constants first is the ordering that turns the entire network fixture set red under a halt code that names nothing about versions. `validateNetworkReadiness` reads the readiness artifact into an inline anonymous type where `_schema_version` is an optional plain `string` and compares it to a hardcoded `'1.0.0'`, so `bun run hooks:typecheck` cannot see a stale comparison. Codex's independent position never names that function. **Decision: keep Codex's step-1 type migration first — it is correct and it generates the compiler worklist — but move every `_schema_version` literal out of it into one late edit that includes the readiness comparison.**

**Fixture harness prerequisite — Claude's find, adopted whole.** `writeSiteDist` builds one HTML string via `siteFixtureHtml` and writes that identical string to every page of the site, and `SiteOptions.bodyText` is a single string. Under the approved all-page suppression rule, every shingle in such a multi-page site is invariant and therefore removed, so the corpus empties, the metric returns `0`, and the pair passes — a two-page suppression fixture written the old way would prove nothing while appearing to pass. Codex's step 2 requires exactly those fixtures before the producer/consumer switch. **Decision: an additive harness step (S0) is the precondition to Codex's step 2, not an alternative to it. It is the only step that leaves the suite green, and doing it first means every later fixture edit is a content edit rather than a harness edit tangled with a content edit.**

**Halt-code registration — Codex wins on evidence, and the evidence is now measured.** Planning's W4 said "register the code wherever the other halt codes are registered"; Claude read that as one `kit/quickref.md` row plus one `test/fixtures/<CODE>/` marker directory. Codex argued the marker directories are inert and add no verification value. A direct count settles it: the marker tree holds 22 halt-code directories while `scripts/` throws 30 distinct codes, and codes including `POST_AUDIT_VALIDATION_FAILED`, `INVALID_HANDOFF`, and `GENERATOR_METADATA_FOUND` have no directory at all. The tree is not a registry — it is an incomplete, drifting artifact with no consumer, since `run-fixtures.ts` reads exactly one file from that path, `cross-leaf-enum-inventory.json`. **Decision: do not create a `PAYLOAD_SCHEMA_VERSION_MISMATCH` marker directory. "Register" resolves to the `AuditHalt` throw site, the executable fixture case, the subroutine contract's halt list, and the `kit/quickref.md` halt-code table row. Deleting the three `EMBEDDING_*` directories stays in scope and breaks no import.**

**The fourth versioned artifact — surfaced by neither independent position, resolved here.** Both positions and the planning brief count three versioned artifacts, and the three schema files do each pin `"_schema_version": { "const": "1.0.0" }`. But `runNetworkComparison` also writes `network-deploy-readiness.json` from an inline object literal carrying `_schema_version: '1.0.0'`, with no schema file and no declared interface; its only validation anywhere is the hardcoded comparison in `validateNetworkReadiness`. Leaving one artifact at `1.0.0` while its three siblings move to `2.0.0` would make the version number meaningless as a migration signal. A repository check confirms the bump is safe: outside the audit skill, only `network-paths.ts`, `phase-input-map.json`, a hook path test, the runbook, and the reference index mention that artifact, and none of them reads `_schema_version`; `resolve-gate.ts` reads `overall_status` only. **Decision: bump `network-deploy-readiness.json` to `2.0.0` in the same edit as the other three and the readiness comparison literal. Four artifacts, one wave.**

**Array ordering — Codex supplied the mechanism.** Both checklists required sorted, deduplicated hash arrays; only Codex named why. `sortValue` recurses into arrays with `value.map(sortValue)` and sorts object keys only, so array order passes through verbatim into the emitted artifact and into `sha256(stableJson(...))`. **Decision: byte-stability of `shingle_hashes` depends entirely on the producer sorting; this is recorded as a named risk, not just a checklist line.**

**Halt detail shape — mechanical correction to both.** Both checklists ask for a halt carrying path, expected version, and received version. `AuditHalt`'s constructor is `(code: string, message: string)` and existing call sites pass a bare path as the message; there is no structured detail object, and `expectHalt` compares only `.code`. **Decision: compose the three facts into one message string. The fixture asserts the code; the message is for the operator reading the halt, not for the assertion.**

**Helper shape and naming — Codex's third helper accepted, planning's names preserved.** Codex proposed a named pure suppression function where Claude put suppression inline in `buildPayload`; the named function is directly testable, whereas suppression buried in the return path can only be observed through emitted payload contents. Codex also wrote `maxContentContainment`, but planning settled `maxContainment`. **Decision: three local pure helpers in `audit-core.ts` — `contentShingles` and `maxContainment` exactly as planning settled them, plus `suppressInvariantShingles` for the site-level transformation. Operator-settled identifiers do not drift during implementation.**

**Distinct-content assertion — merged, with Claude's stricter requirement moved.** Claude required the distinct-content fixture to score strictly between `0` and its threshold, to rule out a coarse implementation. Codex objected that the metric compares exact five-word shingles, so genuinely distinct same-topic prose may correctly share no complete five-token sequence; requiring a non-zero score would make the fixture's wording an accidental contract and invite artificial copied phrasing. Codex is right about where the requirement belongs. **Decision: assert `nearDuplicateScore > distinctScore`, assert the near-duplicate case blocks and the distinct case passes, and put the gradient requirement on the near-duplicate case instead — its score must land strictly between `0` and `1`, which is controllable because that fixture's overlap is authored deliberately. The distinct case is asserted on verdict and ordering only.**

**Placement details — agreed by both, recorded as binding.** Compute all per-page shingles once into a local above `buildPayload`'s return object, so suppression has site-wide scope without adding a fourth full read pass over `htmlFiles(dist)`. Perform the version assertion inside the existing `payloadPaths.map` callback, so the payload path is naturally in scope for the halt message and the assert precedes `verifyPayloadFreshness` by construction rather than by line ordering.

## Risks

Severity-ordered. Each names the smallest fix and its verification.

1. **Wrong-order version bump produces a misleading suite-wide failure.** High severity, high likelihood if unplanned. `validateNetworkReadiness` compares against a hardcoded `'1.0.0'` through an untyped field, so the compiler is silent and every network comparison halts `POST_AUDIT_VALIDATION_FAILED` — a code that points at post-audit validation and says nothing about schema versions. *Smallest fix:* the comparison literal moves in the same edit as the write sites. *Verification:* after S5, a passing network fixture still reaches `pass` and does not halt.
2. **Fixtures that appear to pass while proving nothing.** High severity, high likelihood without S0. Because every page of a fixture site is byte-identical today, a two-page suppression fixture written the old way ends with an empty corpus, scores `0`, and reports `pass` — indistinguishable from the fixture working. *Smallest fix:* land S0 first, and make the suppression fixture assert non-empty `shingle_hashes` in the emitted payload rather than only the network verdict.
3. **The near-duplicate/distinct pair can pass for the wrong reason.** High severity. The default fixture body is one short sentence, which yields at most a couple of five-word shingles; two such pages trivially reach containment `1.0` or `0` with no gradient. *Smallest fix:* give the near-duplicate fixture bodies long enough that its score is a real fraction. *Verification:* the near-duplicate score is strictly between `0` and `1`, and strictly greater than the distinct-pair score.
4. **Non-deterministic payload arrays break `audit_run_id`.** Medium-high severity. `stableJson` sorts object keys but maps arrays without reordering, and the payload feeds `sha256(stableJson({ payloads, config }))`. A set projected to an array in insertion order produces a different run id on a different filesystem walk order. *Smallest fix:* sort at the producer. *Verification:* a fixture asserts the emitted array is sorted, not only that the score is right.
5. **Partial rename outside the type system.** Medium severity. Only the `NetworkPairwiseResult.metric` union is typecheck-covered; the JSON Schema `enum`, subroutine ids, `runCli` dispatch entries, `perSiteCheckIds`, markdown rows, the workspace config schema, and both example configs are not. A miss surfaces at runtime as `POST_AUDIT_VALIDATION_FAILED`. *Smallest fix:* rename all JSON-side surfaces in the same pass as the identifiers. *Verification:* the scoped grep for `cross_site_semantic` and `embedding`, run after S7 and not before.
6. **`cross-leaf enum inventory` fails for reasons unrelated to this issue.** Medium severity, low-to-medium likelihood. That case compares the inventory's manifest paths against a discovery walk of `.claude/skills` and the satellite workspace, flagging any non-test, non-example, non-fixture file containing all four site-type strings, and requires exact set equality. Rewriting the two subroutine contracts or editing the config schema can add or drop a file from the discovered set. *Smallest fix:* if it trips after S4, update the inventory's `surfaces` list. *Do not* "fix" it by re-adding site-type strings to a doc.
7. **Double shingling cost.** Low severity. `verifyPayloadFreshness` rebuilds every payload in full to compare `source_artifact_hashes`, so normalization runs twice per comparison. Acceptable at audit scale, but it rules out any normalization worse than linear in page length. *Smallest fix:* keep `contentShingles` single-pass over the token array.
8. **Intermediate red tree invites premature "fixes".** Low severity but real. Between S1 and S6 the runner reports failures that are expected. *Smallest fix:* record the expected-failure set before starting S1.

## Ordered Execution Structure

Eight steps. The ordering is the deliverable of this phase; the surface inventory is inherited. Only S0 leaves the suite green — everything from S1 to S6 is intentionally red, and that is a property of the operator-locked atomic posture, not a defect.

### S0 — Fixture harness capability, additive

Thread a per-page body-text value from `SiteOptions` through `siteFixturePages` and `writeSiteDist` into `siteFixtureHtml`, keeping the existing single-string `bodyText` as the default so no current fixture changes meaning. Then record the expected-failure set of the runner. Run the suite and confirm it is still fully green before touching `audit-core.ts`.

### S1 — Types first, then follow the compiler

Change `Payload.paragraph_embeddings` → `content_shingles`, the `NetworkPairwiseResult.metric` union, `AuditConfig`'s threshold key, and the readiness/report provenance types in one edit. **Do not touch any `_schema_version` literal in this step.** Run `bun run hooks:typecheck` and capture its output as the worklist for the typecheck-covered portion of the rename. Introduce no legacy/new union compatibility types.

### S2 — Metric helpers and the producer/consumer switch

Add three local pure helpers beside the existing text and similarity helpers in `audit-core.ts`: `contentShingles`, `suppressInvariantShingles`, and `maxContainment`. Build the per-page shingle array into a local above `buildPayload`'s return object and apply suppression there; delete the dead `text` / `vector` locals in the same edit. Swap the `pairwiseResults` entry and confirm no inversion is needed against `pair`'s `value > threshold`. Delete `textVector`, `centroid`, and `cosine` once the compiler reports no callers.

### S3 — Delete the embedding surface

Code first, then the standalone scripts and the fixture data file, then the three `test/fixtures/EMBEDDING_*/` marker directories. No deprecated aliases, no compatibility reads.

### S4 — Rename wave, bounded, JSON side included

One pass covering both wrapper filenames, both subroutine contract files, `audit-core.ts` identifiers, the `runCli` dispatch entries, `perSiteCheckIds`, `requiredThresholdFields`, the `metric.enum` in `network-comparison.schema.json`, the workspace config schema key, both example configs, `SKILL.md`, and `kit/quickref.md`. The JSON-side surfaces move in the same pass as the identifiers, because splitting them means carrying an unverifiable half-rename. Blast radius for the wrapper filenames is exactly seven live files; no hook test and no workflow script references them.

### S5 — Version wave, four artifacts and the comparison literal in one edit

Bump the three schema files, every matching TypeScript string-literal type, all five runtime write sites, the inline `network-deploy-readiness.json` literal, the hardcoded comparison in `validateNetworkReadiness`, and the fixture builders' literal versions — all in one edit, for the reason in Risk 1. Add the `PAYLOAD_SCHEMA_VERSION_MISMATCH` assert inside the existing `payloadPaths.map` callback, composing path, expected version, and received version into the halt message.

### S6 — Fixtures

Delete the case that locks in the defect. Retarget the calibration case to the renamed key. Delete the two embedding preflight cases and the model-mismatch case. **Edit rather than delete** the readiness case asserting `readiness.embedding_fixture_hash.length === 64` — it also asserts the resolved Lighthouse and ExifTool versions, so deleting it silently drops peer-version coverage unrelated to this issue. Then add the new cases against the S0 harness capability.

### S7 — Index, docs, scoped grep

Last, because renames must be final before index rows are written. Then run the scoped grep, `bun run hooks:typecheck`, and `bun run test:audit-satellite-network`.

## Review Addendum

Implementer/QA record: independent QA reproduced both required verification gates and found the implementation materially compliant. Its one low-severity fixture-evidence finding was repaired by explicitly asserting that `dom_structural_similarity`, `url_slug_jaccard`, and `design_system_uniqueness` all pass while content overlap alone blocks; both verification gates passed again after the repair. Historical S0 evidence (the pre-runtime-edit green run and the exact expected-failure set for S1-S6) was not reproducible from the final worktree, so those checklist items remain unchecked as historical verification gaps rather than product defects.

### Review - Codex

- Last review date: 2026-07-25
- Checked by agent: Codex
- Checker LLM: Pi agent session (model label unavailable)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Final re-check confirms every required fix across both reviewer subsections is closed. The promoted size and speed repairs preserve behavior, both verification gates pass, and the worktree branch merges cleanly with current `main`; only the unreproducible historical S0 sequencing evidence remains as a disclosed testing gap.

#### Fix Checklist

- [x] No required fixes found.
- [x] Promoted from AQ-SIZE-01: extract the content-overlap fixture cases added by this issue from the pre-existing oversized `run()` function into named case functions.
- [x] Promoted from AQ-SPEED-01: precompute right-page shingle sets once before `maxContainment` enters its left/right comparison loop.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIZE-01 — low — Function size — physical-line measurement found the extracted issue-added cases at 35, 31, and 15 lines, all within the 50-line threshold; the pre-existing `run` remains 401 lines versus 50, but this repair reduced rather than worsened that inherited debt. A broader runner decomposition is outside this issue's contract.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because the repository has no configured Sonar-compatible analyzer for this surface; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not produced and a line-count proxy is prohibited; the smallest optional analyzer is a TypeScript-capable Halstead/MI reporter.
- AQ-DRY-01 — low — DRY — diff inspection found no clone family meeting 100 tokens and 10 lines and no re-inlined single-source constant; duplicate-line density was not mechanically measured because no project clone analyzer is configured, with `jscpd` the smallest optional analyzer.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; live inspection confirms `maxContainment` now constructs each right-page hash Set once before the nested comparison, so no hoistable pure allocation remains in that loop. No further remedy is indicated without a declared budget.

### Review - Claude

- Last review date: 2026-07-25
- Checked by agent: Claude
- Checker LLM: claude-opus-5 (Claude Code session model label)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check of cycle 2. The cycle-2 merge-conflict item is verified closed — `main` was merged into the worktree branch at `3e1a2596` and `git merge-tree --write-tree main HEAD` now exits 0 with no conflict line. Both promoted advisory repairs are verified in live code (`maxContainment` hoists its right-page Sets above the comparison loop; three issue-added fixture cases are extracted to named functions), and both verification gates were reproduced green again (`hooks:typecheck` clean, fixture suite exit 0 on two consecutive runs, 66 passing cases, zero failures). No required fixes remain in this subsection. Two disclosures carry forward unchanged: the historical S0 sequencing evidence (R1) is not reproducible from the final worktree, and the fixture harness's fixed `tempRoot` makes concurrent suite runs in one checkout race — pre-existing and untouched by this diff.

#### Fix Checklist

- [x] Record the undeclared `writeLocalQaLighthouseFixture` repair in the plan's durable grounding surfaces.
  - Context: `test/run-fixtures.ts` now wraps the page path in `resolve()` before hashing the local-QA Lighthouse sample order. This is **necessary, not overscope** — reverting only that hunk and rerunning `bun run test:audit-satellite-network` fails with `LIGHTHOUSE_SAMPLE_DRIFT` (verified in this review pass). But it repairs a *pre-existing* path-dependence defect in a check this issue does not otherwise touch, and it appears in no `## Implementation Scope` entry, no R1-R8 item, no `## Doc/Code Tensions` entry, and no `## Addendum Log` line.
  - [x] Add a `## Doc/Code Tensions` entry: `sampledPageFiles` orders remaining pages by `sha256(entry.file_path)` where the audit side has already absolutized the path through `resolveRepoPathField`, while the fixture built a relative path — so the recorded sample order and the computed sample order agreed only by coincidence of repo location. Running the suite from a worktree path exposed it.
  - [x] Add a one-line `## Addendum Log` entry attributing the repair to this issue so a later maintainer does not revert it as unrelated noise.
  - [x] No code change is required; the current `resolve()` form is correct because it makes the fixture mirror the audit engine's own path handling.
- [x] Reconcile R3's deletion claim with the on-disk state.
  - Context: R3 checks "Three `test/fixtures/EMBEDDING_*/` directories deleted", but all three directories still exist in the worktree as empty directories. The claim is true in git terms — `git ls-files` tracks none of them and the three `setup.ts` files are recorded as deleted — so this is untracked working-tree residue that git prunes when main checks out the merge. It is not a product defect and not a regression.
  - [x] Either remove the three empty directories in the worktree, or amend the R3 wording to say the tracked fixture files are deleted.
- [x] Reconcile the two copies of this file so the worktree branch merges cleanly into `main`.
  - Context: both copies moved away from the merge base `ab876d56`. `main` is 4 commits ahead and carries the C-fix state commit plus review-cycle content for this file; the worktree branch is 2 ahead and carries the repair pass's checkbox flips and its new `## Doc/Code Tensions` and `## Addendum Log` entries. `git merge-tree --write-tree main HEAD` reports `CONFLICT (content): Merge conflict in issues/open/semantic-metric-decoupling/implementation/plan.md`, so `merge-issue` will halt on this file. Verified in this review pass; no other path conflicts.
  - [x] Bring `main` into the worktree branch (or mirror the reconciled content into the control-root copy) so both sides agree on one union of this file.
  - [x] Re-run `git merge-tree --write-tree main HEAD` and confirm it exits 0 with no conflict line before merge approval.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SPEED-01 — low — Execution speed — resolved by the promoted repair and re-measured this cycle: `maxContainment` now builds `rightPages` with one `new Set` per right page above the `left.flatMap`, so the allocation is no longer L×R. No hoistable pure allocation remains in that loop and no further remedy is indicated; no timing budget is declared, so this stays an inspection result rather than a measured one.
- AQ-SIZE-01 — low — Function size — partially resolved by the promoted repair. The three issue-added cases are now named functions measured at `contentOverlapSensitivityCase` 36, `contentShingleSuppressionCase` 32, and `emptyContentOverlapCase` 14 physical lines, all inside the 50-line threshold. `run` in `test/run-fixtures.ts` remains oversized at lines 1040-1431, 392 physical lines versus 50 — inherited debt this repair shrank rather than grew. My 392 differs from Codex's 401 for the same function; both are far above threshold, so the discrepancy changes no conclusion. Decomposing the rest of `run` is outside this issue's contract.
- AQ-COMPLEXITY-01 — low — Complexity — recounted against the current code after the speed repair, under the sidecar's counting rules (short-circuits count): `contentShingles` 2 (base plus the `||` in `text.toLowerCase().match(...) || []`), `suppressInvariantShingles` 2 (base plus `if`), `maxContainment` 4 (base, the `if`, its `||`, and the final ternary — correcting my own cycle-2 figure of 3, which omitted the guard's `||`; the short-circuit was present before the speed repair too, so this is a counting fix, not a change in the code) against the threshold of 10. All pass. Note the implementer's `## Quality Self-Check` records `contentShingles` as 1; the sidecar counts short-circuit conditions, so 2 is the reproducible figure. No remedy indicated.
- AQ-DEADCODE-01 — low — Dead code — measured clean: repo-wide grep finds zero surviving references to `bootstrap-embedding-fixture`, `provider-embedding-hash`, `bootstrapEmbeddingFixture`, or `EMBEDDING_PROVIDER_UNREACHABLE`, and `withEnv`, `nonEmpty`, `commandOutput`, and `writeJson` all retain live call sites. No new unused export was introduced.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because the repository has no configured Sonar-compatible analyzer; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not produced and a line-count proxy is prohibited; the smallest optional analyzer is a TypeScript-capable Halstead/MI reporter.
- AQ-DRY-01 — low — DRY and churn — no clone family meeting both 100 tokens and 10 lines and no re-inlined single-source constant found by diff inspection; duplicate-line density not mechanically measured because no clone analyzer is configured, with `jscpd` the smallest optional analyzer.
- AQ-AGENTMD-01 — low — Agent Markdown — the reference-index rows added by S7 exceed the five rows R7 required, adding rows for the three schema files, `kit/quickref.md`, `subroutines/validation/preflight.md`, and `test/run-fixtures.ts`. These files were changed by the issue and the plan's own `## Doc/Code Tensions` flags index drift, so the additions are defensible; recorded as scope observation only.

## Regression Checklist

### R1 — Harness (S0)

- [x] Per-page body text threads through `SiteOptions` → `siteFixturePages` → `writeSiteDist` → `siteFixtureHtml`.
- [x] Existing single-string `bodyText` remains the default; every current fixture's emitted HTML is unchanged.
- [ ] Full suite green before `audit-core.ts` is touched.
- [ ] Expected-failure set recorded for S1–S6.

### R2 — Metric behavior (S1, S2)

- [x] `contentShingles`: `stripHtml` → lowercase → existing `/[a-z0-9]+/g` tokenizer → five-token sliding window → `sha256(shingle).slice(0, 16)`, reusing `sha256` from `audit-io.ts`.
- [x] Emitted arrays deduplicated and lexically sorted at the producer.
- [x] `suppressInvariantShingles` drops only hashes present on **every** page of a site with at least two pages; never applied to a single-page site.
- [x] `maxContainment`: `max` over every cross-site page pair of `|A ∩ B| / min(|A|, |B|)`; empty-set pairs skipped; `0` when no comparable pair exists; six-decimal rounding convention.
- [x] Per-page shingles computed once into a local above `buildPayload`'s return; no fourth read pass over `htmlFiles(dist)`.
- [x] `jaccard` and `structuralSimilarity` untouched.
- [x] `textVector`, `centroid`, `cosine`, and the dead `text` / `vector` locals deleted with no surviving callers.
- [x] `contentShingles` is single-pass over the token array.

### R3 — Deletion (S3)

- [x] Every surface in planning W2 removed, including the four operator-doc surfaces planning added.
- [x] Three `test/fixtures/EMBEDDING_*/` directories deleted.
- [x] **No** `PAYLOAD_SCHEMA_VERSION_MISMATCH` marker directory created.
- [x] No deprecated alias, compatibility read, feature flag, or advisory second metric introduced.

### R4 — Rename (S4)

- [x] Settled identifiers used verbatim: metric `cross_site_content_overlap`, config key `cross_site_content_overlap_threshold`, payload field `content_shingles`, per-site check `check-cross-site-content-overlap-deferred`, network subroutine `network-content-overlap-pairwise`, helpers `contentShingles` / `maxContainment`.
- [x] JSON-side surfaces renamed in the same pass as the identifiers.
- [x] Sentinel string equality in `resolvePreflight` still guards the renamed key; the `THRESHOLDS_NOT_CALIBRATED` fixture still halts.
- [x] `test-audit-pbn-network` alias preserved.

### R5 — Version migration (S5)

- [x] All four artifacts at `2.0.0`: per-site payload, network comparison, audit report/readiness, **and** `network-deploy-readiness.json`.
- [x] `validateNetworkReadiness`'s hardcoded comparison moved in the same edit as the write sites.
- [x] `PAYLOAD_SCHEMA_VERSION_MISMATCH` asserted inside the existing `payloadPaths.map` callback, before `verifyPayloadFreshness`.
- [x] Halt message composes path, expected, and received; the fixture asserts on `.code`.
- [x] `verifyPayloadFreshness` / `STALE_PAYLOAD_DETECTED` behavior unchanged and not masking the version rejection.
- [x] After S5, a passing network fixture still reaches `pass` — no `POST_AUDIT_VALIDATION_FAILED`.

### R6 — Fixtures (S6)

- [x] Defect-locking case deleted; calibration case retargeted; embedding preflight and model-mismatch cases deleted.
- [x] Readiness peer-versions case **edited**, dropping only the `embedding_fixture_hash` assertion and keeping the Lighthouse and ExifTool assertions.
- [x] Near-duplicate pair → content metric fails → `blocked`; its score strictly between `0` and `1`.
- [x] Distinct same-topic pair → content metric passes → `pass`; asserted on verdict and on `nearDuplicateScore > distinctScore`, **not** on a non-zero floor.
- [x] Shared chrome with distinct body prose, including a thin page → `pass`.
- [x] Two-page site → suppression does not empty the corpus; asserts non-empty `shingle_hashes` in the emitted payload, not only the verdict.
- [x] Empty / sub-five-token corpus → deterministic `0`, no division or `undefined` error.
- [x] Threshold equality → passes, matching `pair`.
- [x] Failing content metric alone drives `blocked` with all three structural metrics passing.
- [x] `1.0.0`-shaped payload → `PAYLOAD_SCHEMA_VERSION_MISMATCH`, not a `TypeError`.
- [x] Emitted `shingle_hashes` asserted sorted, deduplicated, sixteen hex characters wide.

### R7 — Docs, index, verification (S7)

- [x] Reference-index rows added for `audit-core.ts`, both renamed scripts, and both renamed subroutine contracts; every other changed row updated.
- [x] `cross-leaf enum inventory` case re-checked specifically after the doc rewrites; if it trips, the inventory's `surfaces` list is updated rather than the docs reverted.
- [x] Scoped grep for `cross_site_semantic` and `embedding` returns no orphan outside this issue's own artifacts.
- [x] `bun run hooks:typecheck` passes.
- [x] `bun run test:audit-satellite-network` passes.
- [x] `git --no-pager diff` inspected and `git diff --check` clean.

### R8 — Preservation (must not regress)

- [x] `dom_structural_similarity`, `url_slug_jaccard`, `design_system_uniqueness` values, thresholds, and semantics unchanged.
- [x] `INSUFFICIENT_SITES` / `network_comparison_min_sites` behavior unchanged.
- [x] `audit_run_id` determinism and byte-stable artifact writes preserved.
- [x] `resolve-gate.ts` untouched; no override path, no bypass flag, no soft-failure mode.

## Rollout Notes

- **Breaking by design.** Every consumer network with `1.0.0`-shaped payloads must re-run its per-site audits before its next network comparison. Old payloads now halt `PAYLOAD_SCHEMA_VERSION_MISMATCH` at ingest instead of crashing on a missing field. This is the operator-locked migration posture, not an incidental cost.
- **Breaking config change.** Any network config setting `cross_site_semantic_similarity_threshold`, `embedding_provider`, or `embedding_model_id` fails schema validation after this change. The threshold key is renamed, the two embedding keys are removed.
- **The threshold ships uncalibrated.** `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` remains the shipped default and `THRESHOLDS_NOT_CALIBRATED` still halts. An operator must calibrate against real scores before the renamed metric can block anything. Fixtures use explicit thresholds to prove ordering, never to imply a population value.
- **The tree is red mid-change.** S1 through S6 leave the fixture runner failing. Record the expected-failure set at S0 so a genuine regression is distinguishable from planned breakage. Do not "repair" an expected failure.
- **Recorded fallback, not planned work.** If calibration shows maximum containment is too noisy, the retreat is a rollup-only change to union Jaccard over the same payload contents. The payload contract does not move, so no second version bump is required.

## Done Means

The audit's duplicate-content check reads the actual words on the pages, the embedding surface is gone from code, config, schemas, docs, and fixtures, all four versioned artifacts are at `2.0.0` with old payloads halting cleanly at ingest, and both verification gates pass against fixtures that would fail any content-blind implementation.

## Grounding Anchors

All planning anchors carry forward. Consulted or re-confirmed during the implementation grounding and synthesis passes:

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `buildPayload`, `runNetworkComparison`, `validateNetworkReadiness`, `AuditHalt`, `textVector`, `centroid`, `cosine`, and every `_schema_version` write site; the ordering constraints in this brief derive from these symbols.
- `.claude/skills/test-audit-satellite-network/scripts/audit-io.ts` — `sha256`, `stableJson`, `sortValue`; establishes that arrays are not reordered by serialization.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `SiteOptions`, `siteFixturePages`, `siteFixtureHtml`, `writeSiteDist`, `writeBaseConfig`, `expectHalt`, `validateCrossLeafEnumInventory`, and the readiness peer-versions case; the source of the S0 gap and the fixture-editing constraints.
- `.claude/skills/test-audit-satellite-network/test/fixtures/` — the halt-code marker tree; 22 code directories against 30 thrown codes, which is what resolves the registration fork.
- `.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json`, `.../network-comparison.schema.json`, `.../audit-report.schema.json` — the three schema-backed `_schema_version` constants and the metric enum.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — confirms the gate reads `overall_status` only and never `_schema_version`.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` and both `examples/satellite-network-config*.json` — the unprotected JSON-side rename targets.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`, `.../phase-input-map.json`, `.claude/hooks/tests/test-satellite-network-paths.ts` — checked for `network-deploy-readiness.json` consumers; all path-only references.
- `.claude/docs/reference-index.md` — configured grounding index, read partially (satellite-network rows).
- `package.json` — confirms the fixture-runner command is `bun run test:audit-satellite-network`.

## Doc/Code Tensions

All planning tensions carry forward. Four were confirmed and three added during the implementation passes:

- **Confirmed — schema files vs. hardcoded version literals.** `validateNetworkReadiness` compares an untyped `_schema_version` against a hardcoded `'1.0.0'` that no schema file covers, and `run-fixtures.ts` carries literal versions in its fixture builders. Both confirmed live.
- **New — a fourth versioned artifact with no schema.** `runNetworkComparison` writes `network-deploy-readiness.json` from an inline object literal carrying `_schema_version: '1.0.0'`, with no schema file and no declared interface. Planning's "all three artifact schemas" wording does not reach it. Resolved by bumping it in the same wave; no consumer outside the audit skill reads that field.
- **New — the halt-code marker tree is not a registry.** `kit/quickref.md` presents a halt-code fixture table implying per-code fixture directories, but the tree holds 22 code directories against 30 codes thrown in `scripts/`, and `run-fixtures.ts` reads only `cross-leaf-enum-inventory.json` from that path. The directories are inert markers with no importer. Resolved by not adding a new one.
- **New — the fixture harness cannot express per-page variation.** `writeSiteDist` writes one identical HTML string to every page of a site, so the fixtures the planning brief requires are unwritable as the harness stands. Resolved by the additive S0 step.
- **Confirmed — `stableJson` does not sort arrays.** `sortValue` recurses into arrays with `value.map(sortValue)` and sorts object keys only. Confirmed live in `audit-io.ts`.
- **Confirmed — reference-index drift.** The index carries rows for `audit-io.ts`, `contrast-core.ts`, `check-rendered-contrast.ts`, one subroutine contract, and `data/jaccard-threshold.json`, but none for `scripts/audit-core.ts` or either wrapper being renamed. Confirmed live; W6/S7 closes the gap for files this issue changes.
- **New — `AuditHalt` carries no structured detail.** Its constructor is `(code: string, message: string)` and existing call sites pass a bare path as the message; `expectHalt` compares only `.code`. Both consultant checklists asked for a halt "carrying path, expected, and received" without naming the mechanism. Resolved by composing one message string.
- **New — local-QA Lighthouse fixture path normalization differed from the audit engine.** `sampledPageFiles` orders remaining pages by hashing `entry.file_path` after audit input paths have been absolutized through `resolveRepoPathField`, while `writeLocalQaLighthouseFixture` previously hashed relative fixture paths. Their sample order therefore agreed only by coincidence of checkout location and diverged in a managed worktree with `LIGHTHOUSE_SAMPLE_DRIFT`. Resolved by applying `resolve()` before the fixture hashes each page path, mirroring the audit engine's live path shape.

### Quality Self-Check

Assessed changed-file inventory: the satellite-audit runtime, schemas, wrappers, subroutine contracts, fixture runner, quick reference, skill definition, preflight surfaces, satellite config schema/examples, leaf-9 dependency check, and reference-index rows shown by `git status --short` in the managed worktree. Tier 2 is TypeScript for executable code, Agent Markdown for skill/subroutine/reference prose, and structured JSON for schemas/config examples. The change creates no dependency and deliberately replaces rather than clones the old embedding path.

- AQ-COMPLEXITY-01 — low — Complexity — manual McCabe counts on the new or materially changed metric functions found `contentShingles` 2 (base plus the `||` short-circuit), `suppressInvariantShingles` 2 (base plus `if`), and `maxContainment` 3 (base, empty-pair `if`, final conditional) against the advisory threshold of 10 (McCabe/NIST); no remedy indicated.
- AQ-NESTING-01 — low — Nesting — manual lexical inspection found maximum control-flow nesting of 2 in the changed metric path against the threshold of 4; no remedy indicated.
- AQ-SIZE-01 — low — Function size and signatures — the three content-overlap fixture cases added by this issue were extracted from the pre-existing oversized `run()` into named case functions; the remaining runner size is pre-existing debt and this diff no longer grows it with inline cases. The metric helpers remain below 15 physical lines and at no more than two declared parameters against thresholds of 50 lines and three parameters.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because the repository has no configured Sonar-compatible analyzer for this surface; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not produced and a line-count proxy is prohibited; the smallest optional analyzer is a TypeScript-capable Halstead/MI reporter.
- AQ-DRY-01 — low — DRY and churn — `git --no-pager diff` inspection found no new clone family of at least 100 tokens and 10 lines, no re-inlined single-source constant, and net deletion of the parallel embedding path; duplicate-line density was not mechanically measured because no project clone analyzer is configured, with `jscpd` the smallest optional analyzer.
- AQ-DEADCODE-01 — low — Dead code — scoped grep found no surviving `cross_site_semantic`, `paragraph_embedding`, provider/model/fixture embedding identifier, or `EMBEDDING_` halt surface in the affected audit/config/index paths; renamed wrappers are referenced by `SKILL.md`, subroutine contracts, and the reference index, so no new unused file or export was observed.
- AQ-ELEGANCE-01 — low — Elegance — the change passes the focused tests, reveals the content-overlap intent, deletes the obsolete provider machinery, and adds only three local helpers plus thin renamed wrappers; no Ousterhout red flag or single-call-site abstraction beyond the repository's established wrapper pattern was observed.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; right-page shingle sets are now precomputed once before the left/right comparison loop, removing the reported hoistable invariant, while page shingles remain computed once per payload build with no repeated I/O.
- AQ-AGENTMD-01 — low — Agent Markdown — changed prose preserves heading order and machine identifiers; the pre-existing `SKILL.md` length remains above the Agent Markdown advisory band, but this diff does not create or materially worsen that debt.

## Addendum Log

- Scaffold created during portable seed import; content pending planning synthesis.
- Implementation synthesis: merged both independent implementation positions and both rebuttals into an eight-step ordered execution contract. Adopted Codex's surface inventory and array-ordering mechanism, adopted Claude's fixture-harness prerequisite and version-wave grouping, corrected Codex's step-1/step-4 version contradiction, resolved the halt-marker fork against the marker directory on measured evidence (22 directories vs 30 thrown codes), surfaced and settled `network-deploy-readiness.json` as a fourth versioned artifact, moved the score-gradient assertion from the distinct case to the near-duplicate case, and corrected the halt-detail mechanism against `AuditHalt`'s two-string constructor. No fork left open.
- Implementation quality pass: assessed the complete managed-worktree diff against the advisory quality bands before independent QA; no blocking quality defect or advisory threshold exceedance was observed, with cognitive complexity, maintainability index, and duplicate density explicitly left unmeasured where no project analyzer exists.
- Independent QA pass: reproduced typecheck, the full satellite-audit fixture suite, scoped legacy-term search, and diff cleanliness; corrected the manual McCabe count for `suppressInvariantShingles`; the one structural-metric fixture assertion finding was repaired and both verification gates passed again.
- 2026-07-25 — Review cycle 1, checked by Codex (Pi agent session, model label unavailable): merge-ready with no required fixes; five advisory items, three of them explicit measurement gaps where no analyzer is configured.
- 2026-07-25 — Review cycle 1, checked by Claude (claude-opus-5): two required fixes, both documentation-grade; eight advisory items, three of them explicit measurement gaps. Reproduced both verification gates independently and empirically established that the undeclared `resolve()` repair in `writeLocalQaLighthouseFixture` is necessary rather than overscope by reverting the hunk and observing `LIGHTHOUSE_SAMPLE_DRIFT`. Also reconciled a live divergence between the control-root and worktree copies of this file, in which the implementer's checked regression items existed only in the control root while the peer reviewer's subsection existed only in the worktree.
- 2026-07-25 — Review repair pass: documented the necessary local-QA Lighthouse fixture path-normalization repair, removed the three empty embedding-fixture directories from the managed worktree, corrected the `contentShingles` McCabe count, and confirmed that neither review addendum contains a high- or medium-severity advisory requiring promotion.
- 2026-07-25 — Review cycle 2 (re-check), checked by Claude (claude-opus-5): verified both cycle-1 required items repaired and reproduced both verification gates green again. One new required item raised — the control-root and worktree copies of this file have diverged on both sides of the merge base and `git merge-tree` reports a content conflict, so `merge-issue` would halt. Advisory set unchanged at eight items, three of them measurement gaps. Also disclosed a pre-existing verification-robustness gap outside this diff: the fixture harness uses a fixed `tempRoot` that `reset()` deletes, so concurrent suite runs in one checkout race and can fail with a spurious `ENOENT`.
- 2026-07-25 — Review cycle 2, checked by Codex (Pi agent session, model label unavailable): merge-ready with zero required fixes; five low-severity advisory items retained, with cognitive-complexity, maintainability-index, duplicate-density, and timing-budget measurement gaps disclosed.
- 2026-07-25 — Review repair pass 2: merged current `main` into the managed worktree to eliminate the plan conflict and promoted the two actionable low-severity AQ findings for fixture-runner size and containment-loop invariants into required repairs.
- 2026-07-25 — Review cycle 3, checked by Codex (Pi agent session, model label unavailable): merge-ready with zero required fixes; promoted AQ size and speed repairs verified, three analyzer-dependent measurements remain unavailable, and no timing budget is declared.
- 2026-07-25 — Review cycle 3 (re-check), checked by Claude (claude-opus-5): cycle-2 merge-conflict item verified closed (`git merge-tree --write-tree main HEAD` exits 0), both promoted AQ repairs verified in live code, both verification gates reproduced green twice. Zero required fixes remain; subsection moved to merge-ready. Advisory set now eight items, of which three are analyzer measurement gaps; AQ-SPEED-01 resolved, AQ-SIZE-01 partially resolved, and AQ-COMPLEXITY-01 corrected upward to 4 for `maxContainment` after my own cycle-2 undercount.
