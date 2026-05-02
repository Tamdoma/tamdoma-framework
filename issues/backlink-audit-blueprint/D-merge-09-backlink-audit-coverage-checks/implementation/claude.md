# Position

The merged execution plan is sound. Three subroutine surfaces (one analysis, one validator, one back-edit set) plus one registration step is the correct decomposition, and the ordering — Phase 0 alignment, then back-edit, then new subroutines, then registration, then verification — is the only ordering that does not break a step before its prerequisite lands.

Live repo grounding I confirmed before writing this position:

- This worktree's HEAD is `2396e76` (`07-backlink-audit-competitor-pass: remove merged D-merge issue folder`). [08]'s merge commit is **not** in the branch.
- `subroutines/analysis/patent-surge-detection.md` and `libraries/patent-finding-contract.md` **do not exist** in this worktree. Both are required edit targets in Phase 1.
- `subroutines/analysis/anchor-cluster-keywords.md` **does** exist and confirms the canonical cluster-vocabulary field path is `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` (with documented precedence: manifest, then default fallback, then explicit empty object meaning "no clusters declared").
- `subroutines/validation/` does not exist on this skill yet — Phase 3 step 10 (create the directory) is real new structure, not a no-op.
- Peer subroutine convention is `<name>.md` directly under `subroutines/<category>/`. The plan correctly inlines all contract content into a single `.md` file rather than splitting into a `<name>/SUBROUTINE.md` form. Hold this convention.

Three positions I take that the synthesis brief either underspecifies or that need pinning before code moves:

1. **Phase 0 is structural, not advisory.** The plan calls it a "must run before any edits" step, but in practice it is the only step that determines whether Phase 1 can be reviewed at all. I recommend executing Phase 0 as a separate commit on the implementation branch — a clean fast-forward merge of `origin/main` — before any [09]-specific edits. That keeps the [09] commit's diff against the post-merge tree minimal and reviewable. Squashing the merge into the implementation commit destroys diff legibility.

2. **The [08] back-edit diff snippets are illustrative, not literal.** The plan's `+` / `-` blocks for `subroutines/analysis/patent-surge-detection.md` reference "step 5", "step 5a", "step 6", "step 6a" inside the Procedure section. Those step numbers cannot be assumed correct in advance — `patent-surge-detection.md` is not in this worktree. After Phase 0, the implementer must read the actual file, locate the window-count step, and adapt the insertion point to the real numbering. Recommend renaming the new procedure step labels in the plan from "5a/6a" to descriptive labels ("temporal-metrics-population", "clean-baseline-trace-emit") so the implementer is anchored to intent rather than position.

3. **Verification matrix items 19–25 are unit-style assertions against synthetic `PatentFinding[]` fixtures, not end-to-end runs.** The plan's wording ("Sanity check passes after a normal [08] run with a real surge finding") could be misread as requiring a live Ahrefs pull. That is not implementable at framework-test time. The intended verification is: pre-construct synthetic `PatentFinding[]` arrays that match the four pass cases and four fail cases, feed each to `validation/temporal-distribution-sanity` per its contract, and assert the validator behavior. State this explicitly in the verification matrix so the implementer does not look for a runner that does not exist. Items 14–18 (coverage subroutine) are similarly contract-trace assertions against synthetic `clustered_anchors` arrays, mocked source content, and a stubbed cluster vocabulary — not live network fetches.

Two execution-time refinements that close real gaps without re-planning:

4. **`unavailable_reason` values should be a small enumeration**, not free text. The plan calls it "structured" but does not list the values. To keep [10]'s diff pass meaningful across runs, recommend pinning four values in the coverage contract: `"shared-pack-missing"`, `"shared-pack-no-usable-evidence"`, `"sitemap-unreachable"`, `"sitemap-no-usable-evidence"`. The first two cover the technical-seo-audit branch outcomes; the latter two cover the sitemap branch outcomes. The combination "neither source available" produces whichever of the two unsuccessful states applied last (sitemap-* if the fetch was attempted; shared-pack-* if even the fetch was skipped). Document the precedence inline.

5. **Cluster vocabulary read must specify the exact field path.** The plan says "manifest-first" and references `analysis/anchor-cluster-keywords`. The concrete read path I confirmed against the existing peer subroutine is `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` with the documented precedence — manifest non-empty → use it; manifest omitted → default taxonomy; manifest `{}` → no clusters (return all rows with `cluster_id` absent, which means coverage emits zero findings overall). The coverage subroutine must reuse this same precedence ladder verbatim, not reimplement it. Recommend phrasing the input to `service-page-coverage` as "the `clustered_anchors` array's already-resolved `cluster_id` values plus the same `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` resolution that produced them" — and have the subroutine pull the cluster vocabulary either from a caller-passed `cluster_vocabulary` map or from `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` with the same precedence. Pick one and pin it.

# Recommended Direction

**Phase 0 — separate commit, clean fast-forward.**

```
git fetch origin main
git merge --ff-only origin/main      # if FF possible
# else
git merge origin/main                # explicit merge commit, no rebase
```

Do not rebase the implementation branch over main. Rebase rewrites every prior [09] commit's hash and any pre-existing planning/synthesis artifacts in the worktree become harder to trace. A merge commit is reviewable in one line.

If the merge introduces conflicts inside `issues/backlink-audit-blueprint/I-draft-09-backlink-audit-coverage-checks/`, keep the worktree side. The synthesis is authoritative for this sub-issue's planning and implementation briefs.

After the merge, immediately verify these three files exist in the worktree:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-surge-detection.md`
- `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (already exists, confirm it now lists `analysis/patent-surge-detection`)

If any are still missing after the merge, halt — the merge did not bring [08] in.

**Phase 1 — coordinated [08] back-edit, single commit.**

Order within the commit:

1. `libraries/patent-finding-contract.md` — widen `evidence.metrics` typing per the diff.
2. `subroutines/analysis/patent-surge-detection.md` — locate the window-count step (do not assume position 5), insert temporal-metrics-population logic, then emit-condition step, then clean-baseline-trace-emit branch. Update the Detector-Specific Values table and the Verification block in the same edit.
3. Read the four other patent detectors' `Detector-Specific Values` sections — `patent-branded-share`, `patent-context-fingerprint`, `patent-source-topicality`, and any other that exists — and confirm none uses an array-valued metric today. If all currently use only `number | string` values, the widening is structurally safe. Record this confirmation inline in the implementation commit message or addendum log.

The commit should diff cleanly against the Phase 0 merge.

**Phase 2 — coverage subroutine, single file.**

Create `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md` as a single `.md` matching the frontmatter and section order of `analysis/anchor-cluster-keywords.md`. Sections in order: frontmatter, Purpose, Required Inputs, Sourcing Rule, Token Matching, Severity Table, Procedure, Verification Block.

Inline the `recommendation_seed` phrase set inside the Procedure section's step 8 — do not split it into a separate `kit/coverage-recommendation-seeds.md` file. The phrase set is small (4–8 strings keyed by `coverage_status` × cluster size band), and a separate kit file is premature DRY. If [12] later needs a richer phrase set, extract then.

Pin the `unavailable_reason` enumeration as listed under recommendation 4 above.

Pin the cluster-vocabulary read path: declare a required input `cluster_vocabulary: Record<string, string[]>` resolved by the caller using the same `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` precedence ladder as `analysis/anchor-cluster-keywords`. The subroutine itself does not re-walk the precedence — it trusts the resolved vocabulary. This avoids two subroutines independently implementing the manifest precedence, which would drift.

**Phase 3 — sanity validator, single file.**

Create `subroutines/validation/temporal-distribution-sanity.md` with `subroutine_kind: "validation"`, frontmatter, Purpose, Required Inputs (`patent_findings: PatentFinding[]`), Validator Contract (the six-step contract from the synthesis brief), Procedure, Verification Block.

HALT message format pinning — the validator's failure messages should be symmetrical with the existing `HALT: MISSING_INPUT: <key>` convention used elsewhere on this skill:

```
HALT: SANITY_FAIL: temporal-distribution-sanity: <reason-label>: <detail>
```

Where `<reason-label>` is one of `missing-surge-output`, `missing-temporal-metrics`, `empty-daily-counts`, `first-seen-not-counted`, and `<detail>` is the specific finding index plus offending field name (when applicable).

Success path emits one structured log line `SANITY_OK: temporal-distribution-sanity` and returns no findings.

**Phase 4 — registration.**

Add the two rows to `SKILL.md`'s subroutine table per the synthesis brief, then run `meta-update-skill-subroutines` on a clean working tree. Inspect the resulting diff. Revert any unrelated changes (e.g., re-orderings of existing rows that are not alphabetical drift, frontmatter rewrites) before staging.

**Phase 5 — verification matrix, mostly synthetic.**

Recommend regrouping the matrix into two sections in the verification block:

- **Coverage subroutine — synthetic inputs only.** Items 14–18 from the plan, each with a named fixture: a `clustered_anchors` array, a stubbed sourcing branch (mock the technical-seo-audit `findings.json` content as a small object literal in the test fixture, mock the sitemap as a small XML string literal, mock the unavailable case by passing both as empty), a stubbed cluster vocabulary, and the expected `CoverageFinding[]`.
- **Sanity validator — synthetic `PatentFinding[]` only.** Items 19–25 from the plan, each constructed as a small `PatentFinding[]` literal that exercises the specific case: real surge finding present, trace-only baseline present, surge findings missing, surge findings without temporal metrics, empty `daily_counts`, `first_seen_row_count > 0 && sum(daily_counts) === 0`, and the legitimate empty-input baseline (`first_seen_row_count == 0 && sum(daily_counts) == 0`).

Both sections are unit-style assertions on contract documents — no Ahrefs pull, no live HTTP, no run of [08]. The framework's verification posture for documented subroutines is contract-trace, not execution.

**Phase 6 — final cleanup.**

Confirm both consultant placeholders for [09] implementation now contain substantive positions plus rebuttals before phase advance. Confirm `meta-update-skill-subroutines` produced no spurious diff. Stage and commit.

# Risks

- **Phase 0 merge introduces conflicts in unrelated files.** Most likely culprits: the parent blueprint `seo-backlink-portfolio-blueprint.md` and `SKILL.md`'s subroutine table. Both are touched in [08]. **Mitigation:** if conflicts exist there, prefer the post-[08] main version (since this sub-issue is downstream of [08]); resolve by hand-merging only the [09] additions on top of [08]'s state. Do not auto-pick "ours" for these two files.

- **`patent-surge-detection.md` Procedure structure differs from the synthesis brief's assumed numbering.** The plan's diff snippets reference steps 5 and 6 by number. **Mitigation:** read the file post-merge, locate the step that currently does the window count and the step that currently emits the finding, and apply the additions there regardless of position. Include both step numbers and a short context excerpt in the commit message so a reviewer can verify the insertion point.

- **The four patent detectors include one or more that already use an array-valued metric.** If `patent-context-fingerprint` or another already encodes something like a histogram array, the widening is fine for typing but my "regression check" of "confirm none use arrays" becomes false. **Mitigation:** run the regression check by reading each detector's metrics field list. If one already uses an array, the widening is still correct; just record this in the addendum log without surprise.

- **`meta-update-skill-subroutines` regenerates content beyond the table.** The skill's automation may rewrite kit references, library references, or frontmatter. **Mitigation:** explicit `git diff` review post-run; revert any change that is not "added two rows to the subroutines table". Do not commit a noisy regenerated SKILL.md.

- **Sitemap fetch fixture in tests is non-deterministic if implemented as a live URL.** **Mitigation:** the verification matrix is documented contract-trace, not live execution. The fixture is an inline XML string literal. Pin this in the verification block so a future implementer doesn't try to add a real network fetch.

- **`recommendation_seed` phrase set drifts from [12]'s renderer expectations.** If [12] is implemented later with a different vocabulary, the phrases need updating. **Mitigation:** the seeds are inline in `service-page-coverage.md` and small. A diff at [12] time can update them in one place. Do not pre-coordinate with a renderer that does not yet exist.

- **The validator's HALT format I propose is not enforced anywhere as a framework convention.** **Mitigation:** the format I'm pinning matches the existing `HALT: MISSING_INPUT: <key>` shape used elsewhere on this skill (verified on `analysis/anchor-cluster-keywords.md` step 1 in the procedure). It's a continuation, not a new convention.

# Simpler Alternative

**Drop Phase 0's separate commit and merge during the same implementation commit as Phase 1.** Rejected. The merge brings in dozens of files (all of [08]'s additions) and combining that with the [09] back-edit produces a single diff that is hard to review. One concern of this sub-issue is precisely the "report rendered fine but the detector was skipped" failure mode; the implementation commit should be small and focused so a reviewer can verify each change. Phase 0 as a separate fast-forward (or merge commit, no rebase) keeps the [09] diff scoped.

**Drop the `unavailable_reason` enum and use free text.** Rejected. [10]'s diff pass needs to compare coverage-source health across runs without natural-language clustering. A four-value enum is small enough to be cheap and large enough to distinguish the actual operational states.

**Inline the cluster vocabulary precedence ladder in `service-page-coverage`.** Rejected. Two subroutines walking the same manifest precedence is a DRY violation that drifts. Pass the resolved vocabulary from the caller (or read the same field path with the same precedence as a one-liner) so there is one canonical resolution path.

# Checklist

**Phase 0 — Worktree alignment**

- [ ] `git fetch origin main` succeeds.
- [ ] Merge brings [08]'s files into the worktree (`subroutines/analysis/patent-surge-detection.md`, `libraries/patent-finding-contract.md`, `SKILL.md` updated to register `analysis/patent-surge-detection`).
- [ ] No unintended changes to [09] planning or implementation briefs after the merge.
- [ ] Phase 0 lands as its own commit (not folded into Phase 1).

**Phase 1 — Coordinated back-edit**

- [ ] `libraries/patent-finding-contract.md` widens `evidence.metrics` typing to `Record<string, number | string | number[]>`.
- [ ] One-line note added under the interface documenting the array-valued case is scoped to `patent-surge-detection`.
- [ ] `subroutines/analysis/patent-surge-detection.md` Detector-Specific Values table requires the five temporal metrics fields plus the existing fields.
- [ ] Procedure section adds temporal-metrics-population logic at the actual window-count step (number verified post-merge).
- [ ] Procedure section adds clean-baseline-trace-emit at the not-met-emit-condition branch.
- [ ] Trace finding has severity `info`, `pattern_name == "no surge detected"`, empty evidence row arrays, full temporal metrics object including the observed `surge_ratio`.
- [ ] Verification block adds the three new checks per the synthesis brief.
- [ ] Confirmation that none of the four other patent detectors regress on the type widening (recorded inline or in addendum log).

**Phase 2 — Coverage subroutine**

- [ ] `subroutines/analysis/service-page-coverage.md` exists with frontmatter matching `analysis/anchor-cluster-keywords.md` shape.
- [ ] `CoverageFinding` interface declared inline (not in `patent-finding-contract.md`).
- [ ] Severity table bound to `coverage_status` × `cluster_anchor_count`; no `critical` tier.
- [ ] Sourcing rule: technical-seo-audit shared pack first, sitemap fallback second, unavailable third.
- [ ] Apex/first-level path filter and exclusion list (`/blog/`, `/blogs/`, `/news/`, `/tag/`, `/tags/`, `/category/`, `/categories/`, `/author/`, `/authors/`, `/feed/`, `/feeds/`, `/rss/`, `/sitemap`, `/robots`) are listed deterministically.
- [ ] Token matching reuses caller-resolved cluster vocabulary, not anchor-text re-derivation.
- [ ] `unavailable_reason` enumeration pinned to four values: `"shared-pack-missing"`, `"shared-pack-no-usable-evidence"`, `"sitemap-unreachable"`, `"sitemap-no-usable-evidence"`.
- [ ] `recommendation_seed` populated only on `zero` and `one`.
- [ ] Procedure step 8's seed phrase set inlined in the document, not in a separate kit file.
- [ ] Findings sorted by `cluster_id` for deterministic emit order.
- [ ] Verification block lists the apex/first-level filter, the no-HTTP-beyond-sitemap-and-robots constraint, the no-block-on-unavailable behavior, and the severity-table conformance check.

**Phase 3 — Sanity validator subroutine**

- [ ] `subroutines/validation/` directory created.
- [ ] `subroutines/validation/temporal-distribution-sanity.md` exists with `subroutine_kind: "validation"`.
- [ ] Validator contract exactly matches the six-step rule from the synthesis brief.
- [ ] HALT format `HALT: SANITY_FAIL: temporal-distribution-sanity: <reason-label>: <detail>` is used for all four failure modes.
- [ ] Success emits a single `SANITY_OK: temporal-distribution-sanity` log line and returns no findings.
- [ ] Validator does not modify `patent_findings`.
- [ ] `first-seen-not-counted` rule operationally defined as `first_seen_row_count > 0 && sum(daily_counts) === 0`.

**Phase 4 — Registration**

- [ ] `SKILL.md` subroutine table adds `analysis/service-page-coverage` row in alphabetical position within the analysis category.
- [ ] `SKILL.md` subroutine table adds `validation/temporal-distribution-sanity` row, creating a new validation category if not already present.
- [ ] `meta-update-skill-subroutines` is run on a clean working tree.
- [ ] Diff inspected post-run; only the two added rows survive into the commit.

**Phase 5 — Verification matrix**

- [ ] Coverage with mocked usable shared pack → emits per-cluster findings, `source_used == "technical-seo-audit"`.
- [ ] Coverage with empty shared pack but reachable mock sitemap → `source_used == "sitemap-fallback"`.
- [ ] Coverage with neither source → per-cluster `unavailable` findings, structured `unavailable_reason`, no block.
- [ ] Coverage severity-table conformance across `zero | one | covered | unavailable` × `< 3 | [3, 10] | > 10`.
- [ ] Coverage `recommendation_seed` populated only on `zero` and `one`.
- [ ] Validator passes on synthetic `PatentFinding[]` with a real surge finding (severity matches existing table; temporal metrics present).
- [ ] Validator passes on synthetic `PatentFinding[]` with a clean-baseline trace finding only (severity `info`, full temporal metrics object present).
- [ ] Validator hard-fails on empty `PatentFinding[]` filtered to `patent-surge-detection` → `missing-surge-output`.
- [ ] Validator hard-fails on a finding without temporal metrics → `missing-temporal-metrics`.
- [ ] Validator hard-fails on a finding with empty `daily_counts` → `empty-daily-counts`.
- [ ] Validator hard-fails on a finding with `first_seen_row_count > 0 && sum(daily_counts) === 0` → `first-seen-not-counted`.
- [ ] Validator passes on the legitimate empty-input baseline (`first_seen_row_count == 0 && sum(daily_counts) == 0`).

**Phase 6 — Cleanup**

- [ ] No `Pending` placeholders remain in any [09] consultant or plan file.
- [ ] Final diff against post-Phase-0 tree is scoped to: 1 metrics-typing widening, 1 surge-detection back-edit, 1 new coverage subroutine, 1 new validation directory + 1 new validator subroutine, 1 SKILL.md table update.
- [ ] Implementation commit message includes a one-line summary plus a list of the touched files.

## Rebuttal Addendum

Codex's independent position is mostly a contract refinement on one specific surface — `analysis/service-page-coverage`'s input shape — plus three execution-time refinements and a small set of preservation points we already agree on. The disagreement is narrow and concrete; the convergence is wide. I concede the central refinement, accept three secondary catches, hold one execution-time decision Codex did not address, and flag five contract pins from my position that synthesis will need to integrate because Codex's position did not reach them.

**Conceded outright: `backlink_pull` is the right input, my pre-resolved `cluster_vocabulary` is not.** I argued for a caller-resolved `cluster_vocabulary: Record<string, string[]>` passed in as a value, on the grounds that two subroutines walking the same precedence ladder is a DRY violation that drifts. Codex argues for `backlink_pull` as a required input matching the existing local style of `anchor-classification`, `anchor-cluster-keywords`, and the patent detectors. Codex is right. The skill's actual contract style — every analysis subroutine that needs manifest-derived state takes `backlink_pull` directly — is the precedent that wins. My pre-resolution proposal would have invented a new caller responsibility (someone external resolves vocabulary first) and a new input type (`Record<string, string[]>`) that does not appear on any other subroutine in this skill. That is added contract surface for no real DRY win, because the precedence ladder is short, well-documented, and stable.

The DRY concern collapses to a documentation problem, not a contract problem. The right resolution: in `service-page-coverage.md`, do not independently rephrase the three-state precedence rule. Cite `analysis/anchor-cluster-keywords` as the canonical owner and reference its prose by name (e.g., "resolve cluster vocabulary from `backlink_pull.manifest.target_site_tokens.cluster_taxonomy` using the same three-state precedence rule documented in `analysis/anchor-cluster-keywords` — manifest non-empty wins, omitted falls back to the documented default taxonomy, present-empty (`{}`) means no clusters declared"). Documentation-DRY without a contract change.

Concrete consequence for the implementation brief: the proposed `service-page-coverage` frontmatter changes to `clustered_anchors` + `backlink_pull` as the required inputs (drop `target_url` and `site_slug` as separate inputs — both are already on `backlink_pull.manifest` and carrying them twice is redundant). The optional `shared_pack_root` override stays for testing. This matches `anchor-cluster-keywords.md`'s exact frontmatter shape.

**Conceded: trace finding deterministic ordering and `finding_id`.** I missed this. Codex correctly catches that adding a clean-baseline trace introduces a new emit-ordering question on `patent-surge-detection`. The contract should pin three things explicitly:

1. Real-surge findings and the trace finding are mutually exclusive — when the emit condition (`surge_ratio >= 2.0 && window_link_count >= 10`) is met, the trace is not emitted; when it is not met, the trace is emitted exactly once. Never both, never neither.
2. The trace finding's `finding_id` (or whatever key the existing `PatentFinding` contract uses for stable identity across re-runs) is deterministic from the temporal window bounds — a hash of `window_start` + `window_end` + `pattern_name == "no surge detected"` is sufficient. The trace must not change identity when re-run on identical input.
3. Trace emit order is "after all other detector findings, in the slot reserved for `patent-surge-detection`'s output" — i.e., it occupies the same position in the emitted stream that a real surge finding would have occupied. This keeps [10]'s diff pass stable and means the validator's filter to `detector_id == "patent-surge-detection"` always finds exactly one element on a clean baseline.

Add these as explicit edits to the back-edit list for `subroutines/analysis/patent-surge-detection.md` — they belong with the trace-emission edit, not as a follow-on.

**Conceded: pre-merge duplicate-state guard.** Codex is right that the I-draft rename state should be confirmed clean before merging main, not just trusted. The Duplicate-State Guard rule already mandates this verification at every rename boundary, but it applies equally well as a Phase 0 pre-merge sanity check, and surfacing it explicitly avoids the merge accidentally bringing in a stale state from main.

Operational form: before `git merge origin/main`, verify (a) exactly one issue root for slug `09-backlink-audit-coverage-checks` exists in this worktree, prefixed `I-draft-`; (b) exactly one matching root exists in the main checkout, also prefixed `I-draft-`; (c) live filesystem agrees with `git ls-files --stage -- issues` — no staged intermediate rename states, no untracked duplicate folders. If any of those are not satisfied, halt and reconcile before merging.

**Held: my Phase 0 commit-boundary decision.** Codex says "merge or rebase main before editing" but does not pin whether the merge lands as its own commit or is folded into the implementation commit. I argued for a separate commit (clean fast-forward when possible, explicit merge commit otherwise; never rebase). The reason matters for review: the implementation commit's diff against the post-Phase-0 tree should contain only [09]'s additions and back-edit. A merge folded into the implementation commit produces a diff that includes all of [08]'s additions plus [09]'s changes in one blob, which is the exact pattern this sub-issue is designed to prevent failure modes from. Synthesis should adopt the separate-commit form.

This is a soft hold — Codex did not push back on it explicitly, just did not address it. Calling it out so synthesis pins it.

**Held: documentation-DRY framing of the precedence ladder, not contract drift.** Codex's recommendation 3 says "Document that coverage resolves cluster vocabulary by reusing the same three-state rule as `analysis/anchor-cluster-keywords`, including the default fallback taxonomy and the explicit-empty taxonomy behavior." Read literally, this could be implemented two ways: (a) restate the rule inline in `service-page-coverage.md`, or (b) cite the canonical owner. I prefer (b) — cite, do not restate — for the reason in my concession above. If the rule restate happens, drift between the two documents becomes a real risk over time. Synthesis should pin the citation form, not the restatement form.

**Five contract pins from my position that Codex's position did not reach.** These are not disagreements — they are gaps the synthesis will need to integrate from my brief because Codex's brief does not address them:

1. **`unavailable_reason` enumeration.** Pin to four values: `"shared-pack-missing"`, `"shared-pack-no-usable-evidence"`, `"sitemap-unreachable"`, `"sitemap-no-usable-evidence"`. Free-text reasons would defeat [10]'s diff pass across runs.
2. **Validator HALT message format.** Pin to `HALT: SANITY_FAIL: temporal-distribution-sanity: <reason-label>: <detail>` matching the existing `HALT: MISSING_INPUT: <key>` style on this skill. The four `<reason-label>` values are exactly the ones already pinned in the synthesis brief.
3. **Verification matrix is unit-style contract-trace, not live runs.** The plan's items 19–25 read as if a real [08] execution is required. They are not — the implementer pre-constructs synthetic `PatentFinding[]` literals exercising each pass and fail case and asserts validator behavior. Coverage's items 14–18 are similarly synthetic — mock the technical-seo-audit pack as an inline object literal, mock the sitemap as an inline XML string literal, mock the unavailable case by passing both as empty. State this explicitly so an implementer does not look for a runner that does not exist.
4. **`recommendation_seed` phrases inline, not in a separate `kit/coverage-recommendation-seeds.md`.** Premature DRY. The phrase set is small (4–8 strings keyed by `coverage_status` × cluster size band). If [12] later wants more variety, extract then. The implementation plan's Phase 2 step 9 currently leaves this as "if using a kit file" — pin to inline.
5. **Procedure step labels in the back-edit diff.** The plan's `+`/`-` snippets reference "step 5a", "step 6a" by number. The actual `patent-surge-detection.md` is not in this worktree yet. Synthesis should rename these labels to descriptive ones — `temporal-metrics-population` and `clean-baseline-trace-emit` — so the implementer is anchored to intent, not to position numbers that can drift.

**Net effect on the synthesis.** Codex's contract refinement is correct and should be adopted. My pre-resolution proposal should be replaced. Both sides converge on Phase 0 alignment, [08] back-edit additivity, no `critical` coverage tier, no crawler, no `test-audit-technical-seo` change, and the four-fail-mode validator scope. Synthesis additions: `clustered_anchors` + `backlink_pull` as the only required inputs to `service-page-coverage` (with `shared_pack_root` optional); cite `anchor-cluster-keywords` for precedence not restate it; trace finding emit-exclusivity, deterministic `finding_id`, and stream-position rule on `patent-surge-detection`'s back-edit; pre-merge duplicate-state guard as Phase 0 step; Phase 0 lands as a separate commit; plus my five contract pins (unavailable_reason enum, HALT format, verification-as-contract-trace, recommendation_seed inline, descriptive step labels). None of this changes architecture or scope. It tightens contracts and execution mechanics that one or both positions left under-specified.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-02: Independent implementation position written from `implementation/plan.md`, `../planning/plan.md`, and live worktree state (HEAD `2396e76`, [08] files absent, `anchor-cluster-keywords.md` confirms cluster-vocabulary precedence ladder, `subroutines/validation/` does not yet exist). No peer consultant file read for this pass.
- 2026-05-02: Rebuttal addendum written against Codex's independent implementation position. Concedes the `backlink_pull` input refinement (drops the `cluster_vocabulary` pre-resolution proposal and the redundant `target_url`/`site_slug` separate inputs); concedes trace-finding deterministic ordering and `finding_id`; concedes pre-merge duplicate-state guard. Holds Phase 0 commit boundary as separate commit. Holds documentation-DRY citation form for the precedence ladder. Flags five contract pins from my position (unavailable_reason enum, HALT format, verification-as-contract-trace, recommendation_seed inline, descriptive step labels) that Codex's position did not address.
