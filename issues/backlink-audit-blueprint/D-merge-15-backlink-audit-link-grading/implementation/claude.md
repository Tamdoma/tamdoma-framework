# Position

The implementation plan as written is execution-grade and the right shape for this phase: scope-bounded to [15]'s own surfaces (subroutine, kit, two upstream [05] fixes, fixture cleanup, registration) with cross-reference back-edits to [11], [12], [13], [14], [16] recorded as planning-brief addendums rather than code changes. This is the framework's issue-decomposition contract working as designed — each sub-issue owns its own implementation phase, and [15] hands off the multi-detector consensus contract to [11] through an addendum entry on [11]'s planning brief, not by editing [11]'s code.

The plan's seven-phase execution structure is sound. Phases 1 (kit) and 2 (upstream data fixes) are independent and parallel-safe. Phase 3 (grader) depends on phase 1's citation keys. Phase 4 (fixture residue cleanup) is parallel-safe with phase 3 once the new citation keys exist. Phase 5 is an addendum-only pass. Phases 6 (registration) and 7 (verification) are sequential tail.

I take three implementation positions:

1. **Hold the issue-decomposition line.** The non-goal "Not modifying [11], [12], [13], [14], [16] code surfaces" is the load-bearing structural decision in this implementation phase. Five sub-issues are tracked as separate consult-issue threads precisely so each one's implementation phase can land independently — with its own planning, consultant review, rebuttal round, and synthesis. Collapsing all of them into [15]'s implementation would destroy that discipline and turn this into one mega-implementation. Acceptance criterion #8 — that every `disavow.txt` line is backed by ≥2 distinct detectors — is satisfied by [15] recording the contract as a cross-reference addendum on [11]'s planning brief; [11]'s OWN implementation phase enforces the runtime behavior. The "policy only lives as text until [11] lands" risk is real but it's a sequencing concern, not an implementation-scope concern. The mitigation is sequencing [11]'s implementation soon after [15] lands, not collapsing [11] into [15].

2. **Adopt the flat-file subroutine convention.** Every existing analysis subroutine in the skill is a flat markdown file: `subroutines/analysis/anchor-classification.md`, `subroutines/analysis/competitor-benchmark.md`, `subroutines/analysis/disavow-tail-build.md`, `subroutines/analysis/patent-source-topicality.md`, etc. The implementation/plan.md's deliverable #1 path `subroutines/analysis/ahrefs-spam-signals/SUBROUTINE.md` would be the only nested case in the skill and would risk dispatcher-side or registration-side drift. Synthesis must convert deliverable #1 to `subroutines/analysis/ahrefs-spam-signals.md` (flat) and update the phase 3 checklist accordingly.

3. **Mechanise the anti-folklore guard, don't trust prose.** The anti-folklore stance from the planning synthesis must extend through implementation in two specific ways the plan only partially captures. First: the grader subroutine's prose must read documented Ahrefs API field names directly (`is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `link_type`, `rel_attributes.{nofollow,sponsored,ugc}`, `is_redirect`) — never an "Ahrefs vendor metric" or "spam signal score" abstraction, because those are how the 0-100 number snuck back into earlier drafts. Second: phase 7 verification must include a targeted grep across the whole skill for `Ahrefs Spam Score`, `\bSS\b`, `vendor_quality_metric`, `spam_score_raw`, `ahrefs-signal-spam-score`, and `grade-critical-floor` — every remaining hit must be either a CSV-enrichment alias entry (in `csv-normalise.md`) or an explicitly labelled CSV-enrichment surface (in [12]'s renderer addendum text), nothing else. The grep is what makes the guard mechanical instead of relying on reviewer attention.

The largest execution risk is the fixture residue migration in phase 4. The render-team-report and render-client-report fixtures already carry both `mock-kits/ahrefs-signal-reference/` and `mock-kits/spam-signals/` folders from earlier planning iterations; the latter is residue from a contemplated separate kit name the synthesis did not adopt. Migrating these without breaking source-citation-check validators requires reading each fixture's `expected-report-team.md` / `expected-report-client.md` and the corresponding `mock-kits/*/INDEX.md` to understand what citation keys the validator asserts. The plan calls this out under risk #2 but the execution discipline (read each fixture's intent before mutating its mock-kit) needs to be encoded as a sub-checklist in phase 4, not just a risk note.

The largest scope-discipline risk is the temptation to roll [11], [12], [13], [14] code edits into this implementation pass because "the policy lives only as text until those edit." That's true but it's not [15]'s job to solve. [15]'s job is to build the grader, the kit, and the upstream fixes, and to record the cross-reference contracts as planning-brief addendums. The next implementation in the chain (likely [11]) will pick up [15]'s output and the addendum on its own planning brief.

# Recommended Direction

**Execute the plan as written, with three synthesis-time corrections:**

1. **Convert deliverable #1 from nested to flat path.** `subroutines/analysis/ahrefs-spam-signals.md` (single file), not `subroutines/analysis/ahrefs-spam-signals/SUBROUTINE.md`. Matches every existing analysis subroutine in the skill.

2. **Add a phase-7 verification grep with explicit allowlist.** Run `rg --hidden -n "Ahrefs Spam Score|Spam Score|\bSS\b|vendor_quality_metric|grade-critical-floor|ahrefs-signal-spam-score" .claude/skills/test-audit-backlink-portfolio/`. Inspect every remaining hit. Allowed surfaces: CSV-enrichment alias entries in `subroutines/data/csv-normalise.md`; explicitly labelled CSV-enrichment surfaces in [12]'s renderer addendum text on [12]'s planning brief. Anything else fails sign-off.

3. **Encode fixture-migration discipline as a phase-4 sub-checklist:**
   - 4.1 Inventory: list every file path under `kit/fixtures/` matching `ahrefs-signal-spam-score`, `grade-critical-floor`, or `mock-kits/spam-signals/`.
   - 4.2 For each fixture: read `expected-report-team.md` / `expected-report-client.md` and `mock-kits/*/INDEX.md` to identify what assertion the fixture supports.
   - 4.3 Classify intent: API-owned-signal validation OR CSV-upload compatibility test.
   - 4.4 (API-owned intent) rewrite mock-kit to reference `ahrefs-is-spam-field` (and friends) from the new `ahrefs-signal-reference/` kit; update `expected-report-*.md` citation strings.
   - 4.5 (CSV-upload intent) rename fixture folder/file to make CSV-enrichment intent explicit (e.g. `csv-enrichment-spam-score-passthrough/`).
   - 4.6 Trace every `mock-kits/spam-signals/` reference in `subroutines/report/render-team-report.md` and `subroutines/report/render-client-report.md` BEFORE deleting those folders. Record the trace.
   - 4.7 Run source-citation-check fixture verification after migration; confirm no validator failures.

**Hold the line on issue-decomposition:** [11], [12], [13], [14] code surfaces stay untouched in this implementation. Cross-reference addendums on their planning briefs (under `## Addendum log`, not main body) are the deliverable here.

**Use `meta-update-skill-subroutines` for registration.** Manual `SKILL.md` table editing is fallback only — the meta skill enforces table-style and dispatch-metadata invariants that manual edits drift on (column order, alphabetical sort within categories, dispatch fields). If the meta skill halts without a spec, construct the spec; that is not a reason to bypass it.

# Risks

1. **Issue-decomposition discipline breaks down under "but the policy lives only as text" pressure.** Codex's framing is real: until [11]'s implementation lands, the safe-default disavow policy is prose in `[11]/planning/plan.md > ## Addendum log`. The temptation to "just edit `disavow-tail-build.md` now" is strong. Mitigation: the planning brief explicitly forbids it; the next consult-issue thread to advance is [11]'s, not [15]'s scope expansion.

2. **Fixture residue migration is silent-failure-prone.** Renaming or removing a mock-kit folder without tracing what assertion it supports can break the source-citation-check validator with errors that look like "missing citation key" rather than "fixture removed." Mitigation: phase 4 sub-checklist enforces read-before-mutate; phase 7 runs source-citation-check fixture verification.

3. **`mock-kits/spam-signals/` folders are residue from an abandoned kit name.** They exist in `render-client-report/` and `render-team-report/` fixture folders 01-08. The synthesized plan adopts only `kit/ahrefs-signal-reference/`; `spam-signals/` is not canonical. Removing those folders may break renderer fixture expectations if `render-team-report.md` or `render-client-report.md` still references the `spam-signals/` citation namespace. Mitigation: phase 4 traces every `spam-signals/` reference in those renderer files BEFORE deletion; the trace is recorded.

4. **`SUBROUTINE.md` nested-vs-flat convention drift.** Implementation/plan.md as written would create the only nested analysis subroutine in the skill. The dispatcher and `meta-update-skill-subroutines` may have implicit assumptions about flat layout (file-name-as-subroutine-id, single-file frontmatter parse). Mitigation: synthesis adopts the flat convention; this risk dissolves.

5. **CSV-enrichment alias path is the one allowed surface for `spam_score_raw` / `Spam Score` / `SS` strings.** A blanket grep ban would break the explicitly-preserved CSV upload path through `csv-normalise.md`. The verification grep must allow CSV-enrichment alias entries and labelled CSV-enrichment surfaces; everything else fails. Mitigation: phase 7 grep result is followed by manual inspection of each remaining hit, not an auto-grep-must-be-empty assertion.

6. **`ahrefs-backlinks-pull.md` line 64 (the API `select=` string) is the upstream truth.** If line 64's select string accidentally mentions a spam-score field (it shouldn't, per the planning brief), the line 65 column write makes sense and the bug is upstream of [15]'s scope. Mitigation: phase 2 step 2.1 verifies line 64 exclusion BEFORE removing line 65's column write, so the fix is grounded.

7. **Cross-reference addendum loss across worktrees.** [11], [12], [13], [14], [16] may each have active worktrees. Per Active Worktree Rule, addendums must land in the worktree copy when one exists; writing into the main checkout when an active worktree exists for the target sub-issue would lose the addendum on the worktree merge. Mitigation: phase 5 step 5.1 enforces worktree resolution per sub-issue.

8. **Registration drift via `meta-update-skill-subroutines`.** The meta skill regenerates the registry; if other unrelated subroutines are mid-flight in another worktree, the registry diff may show extras. Mitigation: phase 6 runs registration as a single change with no other registry edits in flight; diff inspection confirms only `analysis/ahrefs-spam-signals` was added.

9. **`ungraded` rule fires on null `is_spam` regardless of other fields.** A row with `is_spam == null` but populated DR / UR / traffic could still meaningfully grade. The plan's `ungraded-missing-required-fields` rule treats all three null-checks as equally disqualifying. Conservative and correct (ungraded preferable to inventing a grade), but data-quality issues in the API pull surface as "ungraded" links rather than rule-engine errors. Mitigation: `LinkGradeSummary.is_spam_distribution` and the `null_count` fields in the bucket histograms make data-quality issues visible in the team report.

# Simpler Alternative

**Drop the kit; embed citations inline in the grader subroutine.** Rejected. The kit is what makes the grader's rules auditable across versions of Ahrefs documentation. Inline citation strings couple rule logic to vendor-doc revisions and force subroutine edits whenever Ahrefs changes their methodology page. The patent kit pattern works because it separates rule-text from citation-text.

**Defer the upstream [05] data-subroutine fixes.** Rejected. The `spam_score_raw` column-write bug is what reintroduces folklore — a future maintainer reads `ahrefs-backlinks-pull.md` line 65 writing the column and assumes it's an API-owned field. Without the fix, the anti-folklore guard relies entirely on a kit note no one reads. Phase 2 has to land in this implementation.

**Skip fixture residue migration; leave the old mocks in place.** Rejected. Validators that exercise those fixtures will continue asserting against `ahrefs-signal-spam-score` citation keys the new kit does not publish. The validator failure surfaces as a fixture mismatch, not a contract failure, so future maintainers will be tempted to rewire fixtures rather than recognize the contract change. Phase 4 has to land.

**Manual `SKILL.md` table edit instead of `meta-update-skill-subroutines`.** Acceptable as fallback if the meta skill is operationally unavailable; not co-equal. The meta skill exists precisely to prevent the table-style and dispatch-metadata drift manual edits introduce.

**Roll [11], [12], [13], [14] code edits into this implementation.** Rejected. This is the issue-decomposition violation. Each sub-issue owns its own implementation phase; that's the framework's contract. Cross-reference addendums on the target sub-issues' planning briefs are the integration surface here.

# Checklist

**Phase 1 — Reference kit (parallel-safe with phase 2).**
- [ ] `kit/ahrefs-signal-reference/INDEX.md` — citation_keys mapped to file paths.
- [ ] `kit/ahrefs-signal-reference/ahrefs-is-spam-field.md` (patent-kit schema; what `is_spam` represents per Ahrefs API v3 docs; methodology summary; false-positive caveats; version pin).
- [ ] `kit/ahrefs-signal-reference/ahrefs-link-attributes.md` (booleans `is_nofollow`, `is_ugc`, `is_sponsored`, `is_redirect`; `link_type` enum).
- [ ] `kit/ahrefs-signal-reference/ahrefs-domain-rating.md` (DR scale, methodology, interpretation).
- [ ] `kit/ahrefs-signal-reference/ahrefs-url-rating.md` (UR per-page authority).
- [ ] `kit/ahrefs-signal-reference/ahrefs-traffic.md` (page traffic + traffic_domain methodology).
- [ ] `kit/ahrefs-signal-reference/ahrefs-no-spam-score-note.md` (anti-folklore guard: explicit statement that Ahrefs does NOT publish a 0-100 spam score; references `ahrefs-backlinks-pull.md:64` API `select=` as repo evidence).
- [ ] `kit/ahrefs-signal-reference/google-link-attributes.md` (Google Search Central `rel="sponsored"` / `rel="ugc"` guidance).
- [ ] All entries match patent-kit schema (frontmatter `citation_key`; body sections `## Mechanism summary`, `## Detection-pattern hooks`, `## Caveats`, `## Citation string`, `## Source`).

**Phase 2 — Upstream data-subroutine fixes (parallel-safe with phase 1).**
- [ ] Verify `subroutines/data/ahrefs-backlinks-pull.md` line 64 API `select=` string excludes any spam-score field; record verification in commit message.
- [ ] Remove `spam_score_raw` from canonical CSV header set written by API path at `subroutines/data/ahrefs-backlinks-pull.md` line 65.
- [ ] Add `## Caveats` note to `subroutines/data/ahrefs-backlinks-pull.md` explaining the removal (no API field to source from; CSV-only enrichment continues through `csv-normalise.md`).
- [ ] Add `## Caveats` note to `subroutines/data/csv-normalise.md` clarifying that `spam_score_raw` is non-Ahrefs-API CSV enrichment that no analysis subroutine reads; surfaced only in [12]'s team report under "User-supplied CSV enrichment (not Ahrefs API)" label.
- [ ] Verify `subroutines/prep/csv-ingest-doctor.md` still validates both API-write-path output (without `spam_score_raw`) and CSV-upload-path input (with `spam_score_raw`); add clarifying branch comment if needed.

**Phase 3 — Grader subroutine (depends on phase 1).**
- [ ] Create `subroutines/analysis/ahrefs-spam-signals.md` — flat file, NOT nested directory; matches existing `analysis/anchor-classification.md`, `analysis/disavow-tail-build.md`, `analysis/patent-source-topicality.md` convention.
- [ ] Document inputs: target `BacklinkPull`, competitor `Record<string, BacklinkPull>`.
- [ ] Document outputs: `LinkGradeFinding[]`, `LinkGradeSummary`, written `link-grades.json`.
- [ ] Document `AhrefsLinkSignals`, `LinkGradeFinding`, `LinkGradeSummary` types per `planning/plan.md > Deliverables`.
- [ ] Encode canonical rule set with `citation_chain` keys resolving against `kit/ahrefs-signal-reference/INDEX.md`.
- [ ] Encode evaluation order: top-to-bottom, first-match-wins. Encode default fallback: `low`.
- [ ] Encode worked example for each grade (clean, low, medium, high, critical, ungraded) including default-low case.
- [ ] Encode target-plus-each-competitor dispatch behavior (mirror `analysis/patent-source-topicality.md`).
- [ ] Encode rule body: `critical-is-spam-corroborated` (`is_spam == true` AND (`url_rating_source < 10` OR `domain_rating_source < 10` OR `traffic == 0`)).
- [ ] Encode rule body: `high-is-spam-uncorroborated` (`is_spam == true` alone).
- [ ] Encode rule body: `high-multi-weak-source-followed`.
- [ ] Encode rule body: `medium-weak-source-followed`.
- [ ] Encode rule body: `low-sponsored-or-ugc-not-spam`.
- [ ] Encode rule body: `low-modest-authority`.
- [ ] Encode rule body: `clean-editorial-supported`.
- [ ] Encode rule body: `ungraded-missing-required-fields` (`is_spam == null` OR `domain_rating_source == null` OR `url_rating_source == null`).
- [ ] Code-review subroutine: NEITHER `spam_score_raw` NOR any non-API enrichment field appears in any rule predicate or `link-grades.json` derivation.

**Phase 4 — Fixture residue cleanup (parallel-safe with phase 3).**
- [ ] Inventory every fixture path under `kit/fixtures/` matching `ahrefs-signal-spam-score`, `grade-critical-floor`, or `mock-kits/spam-signals/`.
- [ ] For each fixture: read `expected-report-team.md` / `expected-report-client.md` and `mock-kits/*/INDEX.md` to identify the validator assertion supported.
- [ ] Classify intent per fixture: (a) API-owned-signal validation, or (b) CSV-upload compatibility.
- [ ] (a) API-owned-signal validation: rewrite mock-kit to reference `ahrefs-is-spam-field` (and friends); update `expected-report-*.md` citation strings.
- [ ] (b) CSV-upload compatibility: rename fixture folder/file to make CSV-enrichment intent explicit (e.g. `csv-enrichment-spam-score-passthrough/`).
- [ ] Trace every `mock-kits/spam-signals/` reference in `subroutines/report/render-team-report.md` and `subroutines/report/render-client-report.md` BEFORE deleting those folders. Record the trace in the migration log.
- [ ] Delete `mock-kits/spam-signals/` folders only after the trace confirms no remaining references.
- [ ] Run source-citation-check fixture verification post-migration; confirm no validator failures.

**Phase 5 — Cross-reference back-edits (planning addendums only, no code).**
- [ ] Locate active issue roots for `[11]`, `[12]`, `[13]`, `[14]`, `[16]`. Resolve each to active worktree if one exists; else main checkout.
- [ ] [11] addendum: safe-default 2-signal disavow gate; sponsored/UGC de-escalation; candidate-pool semantics with detector identity preservation; `link-grade-augmenter` rule body; cross-reference contract that [11] reads target-scope high+critical `LinkGradeFinding[]` from [15], target-scope `[16] Tier 1+`, and target-scope `[08]` topicality, with single-detector findings held in candidate pool only. Names actual files [11]'s implementation will edit: `subroutines/analysis/disavow-tail-build.md`, `kit/disavow-rules/rules-adopted.md`, `scripts/verify-disavow-tail-build-fixtures.py`.
- [ ] [12] addendum: team-report Per-link toxicity audit section (`ahrefs_signals` snapshot, sponsored/UGC subset, "Single-detector candidates" sub-table, optional CSV-enrichment surface); dual-section coexistence with [16]; client-report reference-frame paragraph contract. Names actual files: `subroutines/report/render-team-report.md`, `subroutines/report/render-client-report.md`.
- [ ] [13] addendum: six new test-corpus fixtures (`grade-clean`, `grade-critical-corroborated`, `grade-is-spam-uncorroborated`, `grade-sponsored-not-overflagged`, `grade-ungraded`, `disavow-requires-two-signals`); four new validators (no-invented-rendered-spam-score, target-scope-only-pool, every-disavow-line-has-multi-detector-provenance, single-detector-not-disavowed). Names actual files: `subroutines/validation/source-citation-check.md`, `scripts/verify-validation-fixtures.py`.
- [ ] [14] addendum: phase-wiring insertion of `analysis/ahrefs-spam-signals` between `analysis/patent-source-topicality` and `analysis/disavow-tail-build` for both target and competitor dispatch; `link-grades.json` added to promotion list.
- [ ] [16] addendum: safe-default disavow policy cross-reference — Tier 1 alone never disavows, Tier 2/3 alone never disavows; [16]'s contribution to `disavow.txt` always requires a second-detector signal from [15] or [08].
- [ ] All addendums go under `## Addendum log` in target plans (not main body); preserved across rewrites per consult-issue Plan Editing Rule.

**Phase 6 — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register `analysis/ahrefs-spam-signals` (flat-file path).
- [ ] Diff the registry; confirm only the new entry was added and no unrelated entries touched.
- [ ] Manual `SKILL.md` edit only as fallback if `meta-update-skill-subroutines` is operationally unavailable; provide a complete spec to the meta skill rather than bypassing it.

**Phase 7 — Local verification.**
- [ ] Run grader against `[05]`'s canonical fixture; confirm `LinkGradeFinding[]` shape and grade distribution match seeded signal mix.
- [ ] Run `rg --hidden -n "Ahrefs Spam Score|Spam Score|\bSS\b|vendor_quality_metric|grade-critical-floor|ahrefs-signal-spam-score" .claude/skills/test-audit-backlink-portfolio/`. Inspect every hit. Allowed: CSV-enrichment alias entries in `csv-normalise.md`; explicitly labelled CSV-enrichment surfaces in [12]'s renderer addendum text. Anything else fails sign-off.
- [ ] Confirm no rendered fixture (post-migration) carries a "Spam Score" or `SS` claim outside the explicit CSV-enrichment label path.
- [ ] Confirm `csv-normalise.md` still parses fixture inputs with and without `spam_score_raw`.
- [ ] Run `git --no-pager diff` and confirm changes touch only: `subroutines/analysis/ahrefs-spam-signals.md` (new), `kit/ahrefs-signal-reference/` (new), `subroutines/data/ahrefs-backlinks-pull.md` (modified), `subroutines/data/csv-normalise.md` (modified), `kit/fixtures/...` (migrated), `SKILL.md` (registry diff), and the five planning-brief addendum files. NO edits to [11]/[12]/[13]/[14]/[16] code surfaces.

**Sign-off prerequisites.**
- [ ] Implementation/plan.md regression checklist passes.
- [ ] QA reviewer-agent pass clean (review addendum populated).
- [ ] Implementation addendum log records completion.

## Rebuttal Addendum

Codex's independent implementation position is mostly aligned and adds three concrete corrections worth conceding upfront, but it pushes implementation scope past what the planning synthesis approved. I concede where it's right and push back hard where it isn't.

**Concede 1 — Flat-file subroutine convention.** Codex is correct that the subroutine should land at `subroutines/analysis/ahrefs-spam-signals.md` (flat), not `subroutines/analysis/ahrefs-spam-signals/SUBROUTINE.md` (nested). Live repo evidence confirms: every existing analysis subroutine is a flat markdown file (`anchor-classification.md`, `competitor-benchmark.md`, `competitor-discovery.md`, `disavow-tail-build.md`, `patent-source-topicality.md`, `patent-branded-share.md`, `patent-context-fingerprint.md`, `patent-surge-detection.md`, `service-page-coverage.md`, `diff-vs-prior-run.md`, `anchor-cluster-keywords.md`, per `subroutines/analysis/` directory listing). Creating a nested `SUBROUTINE.md` would be the only such case in the skill and would risk dispatcher- or registration-side drift. The implementation/plan.md's deliverable #1 path is wrong; synthesis must rewrite it to the flat form, and the phase 3 checklist must reference the flat path.

**Concede 2 — Concrete file paths Codex names.** `subroutines/analysis/disavow-tail-build.md`, `kit/disavow-rules/rules-adopted.md` (Codex called it `.yaml`; live repo evidence shows `.md` — minor correction), `scripts/verify-disavow-tail-build-fixtures.py`, `scripts/verify-validation-fixtures.py`, `subroutines/validation/source-citation-check.md`, `subroutines/report/render-team-report.md`, `subroutines/report/render-client-report.md` — all real and correctly named. Synthesis benefits from grounding cross-reference addendums in the actual file paths rather than abstract "[11]'s disavow builder" prose. Phase 5 addendum entries should name the actual files the target sub-issues' implementations will edit. I've adopted that grounding in my checklist.

**Concede 3 — Pre-sign-off targeted grep.** Codex's `rg --hidden -n "Ahrefs Spam Score|Spam Score|\bSS\b|ahrefs-signal-spam-score|grade-critical-floor|vendor_quality_metric"` belongs in phase 7 verification. Adding it makes the anti-folklore guard mechanical rather than relying on reviewer attention. The grep needs an allowlist (CSV-enrichment alias entries in `csv-normalise.md`; explicitly labelled CSV-enrichment surfaces in [12]'s renderer addendum text) but the discipline is right. I've adopted it as a concrete phase 7 step.

**Concede 4 — Fixture residue is broader than the plan first reads.** Codex correctly names `mock-kits/spam-signals/` alongside `ahrefs-signal-spam-score` and `grade-critical-floor` as real residue. Live repo evidence: `mock-kits/spam-signals/` folders exist in every fixture directory of `kit/fixtures/render-client-report/01-baseline-clean/` through `08-missing-caveat/` and the same set under `render-team-report/`. The synthesized planning brief adopts only `kit/ahrefs-signal-reference/`; `spam-signals/` is residue from a contemplated separate kit name not adopted by synthesis. Phase 4 must inventory both `ahrefs-signal-spam-score` AND `mock-kits/spam-signals/` paths, and trace `spam-signals/` references in `render-team-report.md`/`render-client-report.md` BEFORE deletion. I've extended phase 4 sub-checklist accordingly.

**Push back 1 — The "implementation brief is empty" claim is stale.** Codex's opening says "the current `implementation/plan.md` is still a scaffold placeholder" and the first checklist item is "Rewrite `implementation/plan.md` during synthesis before execution; it is currently placeholder text." Live evidence: the implementation/plan.md at the worktree path is 137 lines of substantive execution-grade content — inherited intent snapshot, 11-item implementation scope, 8-item risk register, 7-phase ordered execution structure, regression checklist, rollout notes, addendum log. Either Codex was reading a pre-synthesis snapshot or hit a stale view. Synthesis should not rewrite what already exists; the plan's existing seven-phase structure and acceptance contract are sound and carry forward as the canonical brief, modulo the corrections in concedes 1-4 and the scope-discipline pushback in #2.

**Push back 2 — Scope expansion to [11]/[12]/[13]/[14] code surfaces is wrong.** This is the largest disagreement. Codex's recommended direction includes:

- Step 5: "Replace [11]'s direct-disavow behavior with the safe-default consensus gate" — directly editing `subroutines/analysis/disavow-tail-build.md` and `kit/disavow-rules/rules-adopted.yaml`.
- Step 6: "Update [12] report contracts" — directly editing `subroutines/report/render-team-report.md` and `render-client-report.md`.
- Step 7: "Update [13] fixtures and validators in the same pass" — directly editing `subroutines/validation/source-citation-check.md`, `scripts/verify-validation-fixtures.py`, and `scripts/verify-disavow-tail-build-fixtures.py`.

The planning brief's non-goal section is unambiguous: "Not modifying [11], [12], [13], [14], [16] code surfaces. Their implementation phases handle that. This implementation only writes addendums on their planning briefs."

Codex argues the expansion is necessary because "the safe-default policy will be only prose" otherwise. The argument is real but inverted. The framework's whole multi-issue decomposition discipline rests on each sub-issue owning its own implementation phase with its own planning, consultant review, rebuttal round, and synthesis. [11] is an active separate consult-issue thread; rolling its implementation into [15]'s lands one mega-implementation that bypasses [11]'s entire workflow. That destroys the structural protection consult-issue exists to provide.

Acceptance criterion #8 from the planning brief — "Every line in `disavow.txt` is backed by ≥2 distinct detectors" — is satisfied by [15] recording the contract as a cross-reference addendum on [11]'s planning brief. [11]'s OWN implementation phase enforces the runtime behavior. The "policy lives only as text until [11] lands" gap is real but it's a sequencing concern, not an implementation-scope concern. The mitigation is sequencing [11]'s implementation soon after [15], not collapsing [11] into [15].

Synthesis must hold the line. Phases 1, 2, 3, 4, 6, 7 of [15]'s execution edit only [15]'s own surfaces and the upstream [05] data subroutines. Phase 5 records cross-reference addendums on the target sub-issues' planning briefs — not on their code surfaces.

**Push back 3 — Manual `SKILL.md` edit is a fallback, not a co-equal option.** Codex says "manual `SKILL.md` table registration is acceptable if it preserves the existing table style." Plan.md prefers `meta-update-skill-subroutines`. The plan.md preference should win because the meta skill enforces table-style invariants the manual route can drift on (column ordering, dispatch metadata fields, alphabetical sort within categories, line-break conventions). If the meta skill halts without a spec, the spec is constructed per its contract — that's not a reason to skip the meta skill, it's a reason to provide its required input. Manual SKILL.md edit lives only if the meta skill is operationally unavailable.

**Push back 4 — Codex's risks #2 and #3 are correctly diagnosed but mis-scoped.** Codex's risk #2 ("[11] is the highest-risk edit … the live disavow builder contract and YAML still use older semantics") treats [11]'s edit as part of this implementation pass. It's not. The risk applies to [11]'s OWN implementation phase. Codex's risk #3 ("fixture residue is already present … existing validation fixtures and mock kits still mention `ahrefs-signal-spam-score`, `Spam Score`, and `grade-critical-floor`") is correctly named but most of it belongs in [13]'s implementation, not [15]'s. The narrow slice [15] owns is the fixture-residue migration where [15]'s grader/kit changes invalidate the existing mock-kits — that's what phase 4 addresses. The broader fixture residue (validator scripts, expected-report-* coverage) belongs in [13]'s own implementation. This isn't disagreement on what's broken; it's disagreement on which implementation phase fixes it.

**Convergent (don't relitigate).** All of these survive synthesis intact: anti-folklore kit entry (`ahrefs-no-spam-score-note.md`); API-path `spam_score_raw` removal at `ahrefs-backlinks-pull.md` line 65; CSV-enrichment caveat in `csv-normalise.md`; six-tier vocabulary; `ungraded` first-class for null-required-fields; target-scope-only filter for [11] candidate-pool entry; sponsored/UGC de-escalation as the [11]-side mechanism (originated at [15], enforced at [11]); multi-detector consensus gate on disavow output; URL Rating in the rule set alongside DR; dual-section coexistence at [12]; promoted `link-grades.json`; the `LinkGradeFinding` and `LinkGradeSummary` shapes verbatim from the planning brief; rule-order-as-contract with worked-example-per-grade discipline.

**Net effect on the plan.** Synthesis rewrites the subroutine path from nested to flat (concede 1); names actual target files in the phase 5 cross-reference addendums (concede 2); adds the phase 7 targeted-grep verification with allowlist (concede 3); extends phase 4 fixture-residue inventory to cover both `ahrefs-signal-spam-score` and `mock-kits/spam-signals/` with a trace-before-delete sub-checklist (concede 4); and otherwise carries the existing seven-phase plan structure forward. Synthesis explicitly rejects scope expansion to [11]/[12]/[13]/[14] code surfaces — cross-reference addendums on the target sub-issues' planning briefs are the deliverable, period. Manual `SKILL.md` edit stays as fallback only.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-04: Combined-pass write — the standard "initial Claude pass" had not yet been recorded for this implementation phase, so this single write fills both the independent Position and the Rebuttal Addendum. The Position, Recommended Direction, Risks, Simpler Alternative, and Checklist sections capture Claude's net implementation-pass judgment after reading `implementation/plan.md`, sibling `planning/plan.md`, live skill repo evidence (subroutine layout under `subroutines/analysis/`, kit layout under `kit/`, fixture residue under `kit/fixtures/render-*/`), and Codex's independent implementation position. Workflow-integrity disclosure: Codex's `codex.md` was already in context when the Position was written, so the Position is post-rebuttal-informed rather than strictly pre-rebuttal. The Rebuttal Addendum responds to Codex's independent implementation position only (not Codex's rebuttal addendum, which remains pending). Conceded four points: (1) flat-file subroutine convention `subroutines/analysis/ahrefs-spam-signals.md` matching every existing analysis subroutine; (2) concrete file paths in cross-reference addendums (`subroutines/analysis/disavow-tail-build.md`, `kit/disavow-rules/rules-adopted.md` — note `.md` not `.yaml`, `scripts/verify-*.py`, `subroutines/validation/source-citation-check.md`, `subroutines/report/render-*.md`); (3) phase-7 targeted-grep verification for `Ahrefs Spam Score|\bSS\b|vendor_quality_metric|grade-critical-floor|ahrefs-signal-spam-score` with explicit allowlist for CSV-enrichment surfaces; (4) broader fixture-residue inventory including `mock-kits/spam-signals/` folders in `kit/fixtures/render-{client,team}-report/01-baseline-clean/` through `08-missing-caveat/`. Pushed back on four points: (1) Codex's "implementation brief is empty" framing is stale — live `implementation/plan.md` is 137 lines of execution-grade content; (2) scope expansion to [11]/[12]/[13]/[14] code surfaces violates the planning brief's explicit non-goals and the framework's issue-decomposition discipline — cross-reference addendums on planning briefs are the deliverable, not code edits; (3) manual `SKILL.md` table edit is fallback only, not co-equal with `meta-update-skill-subroutines`; (4) Codex's risks #2 and #3 are correctly diagnosed but mis-scoped to [15]'s implementation when most of the work belongs in [11]'s and [13]'s own implementation phases. Convergent decisions inherited unchanged: anti-folklore kit entry, [05] upstream fixes at line 65 of `ahrefs-backlinks-pull.md` and `csv-normalise.md` caveat, six-tier vocabulary with `ungraded` first-class, target-scope-only filter for [11] candidate-pool entry, sponsored/UGC de-escalation, multi-detector consensus gate, URL Rating in rule set, dual-section [12], promoted `link-grades.json`, `LinkGradeFinding`/`LinkGradeSummary` shapes verbatim from planning brief, rule-order-as-contract.
