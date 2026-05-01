# Implementation Plan — 06 backlink-audit-classification

## Inherited Intent Snapshot

**Requested change.** Encode the planning synthesis's five-bucket anchor taxonomy, the service-intent keyword clustering, and the canonical free-text stripping algorithm as three new artifacts under the existing `test-audit-backlink-portfolio` skill, register them in `SKILL.md`'s subroutine table, and apply a narrow documentation-hygiene update to `meta-update-skill-subroutines` so the documented `subroutine_kind` enum reflects actual usage. Deliverables are markdown contracts plus skill registration — no runtime TypeScript implementation in this issue.

**Execution outcome sought.** Three new files exist under the host skill:

- `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md`

Plus two new rows in `SKILL.md`'s subroutine table, one new entry under `libraries.required`, and a narrow documentation-hygiene update across four files inside `.claude/skills/meta-update-skill-subroutines/` so the documented `subroutine_kind` enum aligns with actual host-skill practice (`feature | prep | unit | data | analysis`). The classifier subroutine consumes `BacklinkPull` from `data/csv-normalise` and emits `ClassifiedAnchorSummaryRow[]` in memory; the cluster subroutine consumes the classifier's output and assigns `cluster_id` only to `bucket === "exact-match"` rows; the library returns residual text plus strip evidence and knows nothing about bucket taxonomy or toxicity tiers.

**Why this implementation matters now.** Six downstream sub-issues depend on this contract: [07] competitor benchmark, [08] patent detectors (surge, branded share), [10] diff vs prior run, [12] report rendering, [13] validators, and [16] toxicity tiering. [16] consumes the same free-text-stripping library, so locking the algorithm in one place prevents drift between [06]'s Branded-vs-Exact-Match disambiguation and [16]'s Tier 1-vs-Tier 2 disambiguation. Without these contracts, every consuming sub-issue would reinvent classification rules.

**Constraints and exclusions.**
- Five public bucket values fixed: `branded`, `naked-url`, `exact-match`, `generic`, `other-spam`. No sixth bucket.
- Spam discriminator is typed: `other_spam_kind: "spam" | "other"`, required when `bucket === "other-spam"` and absent otherwise. Fallthrough produces `other_spam_kind: "other"`. Spam requires explicit positive signal evidence.
- Manifest-first cluster taxonomy precedence with three distinct states:
  - `manifest.target_site_tokens.cluster_taxonomy` **present and non-empty** → manifest is authoritative; pass through casing as declared.
  - `manifest.target_site_tokens.cluster_taxonomy` **omitted entirely** → documented default fallback fires (Title Case, fixture-aligned).
  - `manifest.target_site_tokens.cluster_taxonomy` **present but empty `{}`** → "no clusters declared this run"; pass through with `cluster_id` absent on every row, including Exact Match. Defaults do NOT silently fire. This prevents pest-control clusters from being injected into a manifest that explicitly declared no cluster vocabulary.
- Free-text-stripping order is load-bearing: URL → bare-domain → brand → whitespace → lowercase. Order assertion documented as a verification item.
- Library is bucket-agnostic and tier-agnostic; the classifier's canonical evaluation order is the source of truth, with library output (`free_text_residual`, `strip_evidence`) feeding Branded, Generic, and Exact Match rules as evidence — never as a verdict. Examples like "empty residual after brand-strip" are illustrative evidence inside Branded's evaluation, not the sole rule (e.g. `PestPro pest control` still resolves Branded by top-down brand-token evidence).
- No defensive runtime guards duplicating `[04] target-resolution`'s validation. The classifier's input contract requires `target_site_tokens` and HALTs `MISSING_TARGET_SITE_TOKENS` if absent — not as a fallback, but as a documented input precondition matching the precedent of `csv-normalise` HALTing on missing CSVs. One boundary HALT is enough; no compensating logic sprinkled through bucket rules.
- No runtime TypeScript code in this issue. Markdown contracts plus skill-table registration plus narrow meta-skill documentation hygiene.
- No new analysis-scope orchestrator. `SKILL.md` keeps the existing scaffold-stop for `scope: analysis` until a downstream issue (likely [12] or [13]) wires up the full analysis dispatch.
- Day-1 spam signal set works standalone. Future [16] spam-signals kit, if it lands, extends signals via documented hook without modifying [06].

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: match the file shape of the existing `libraries/url-normalisation.md` precedent for the library, and the existing `subroutines/data/csv-normalise.md` precedent for the subroutines (frontmatter + Purpose/Inputs/Procedure/Outputs/Verification/HALTs body). Meta-skill update is documentation-only and stays narrow.

**Execution trigger.** User approves this synthesized implementation plan.

## Implementation scope

In scope:

1. **`libraries/free-text-stripping.md`** — new file. Flat library contract per the `libraries/url-normalisation.md` precedent. Sections: Purpose, Inputs, Rules (algorithm order), Outputs. Purpose explicitly states the library is bucket-agnostic and tier-agnostic; consumers must invoke by reference and never re-implement the regex.
2. **`subroutines/analysis/anchor-classification.md`** — new file. Subroutine contract per the `subroutines/data/csv-normalise.md` precedent. Frontmatter declares `subroutine_kind: "analysis"`. Body documents bucket rules, classification order (canonical six-step top-down evaluation as source of truth; library residual is evidence, not verdict), output shape (`ClassifiedAnchorSummaryRow`), spam signal set, confidence emission, evidence string format, library invocation contract, HALT conditions.
3. **`subroutines/analysis/anchor-cluster-keywords.md`** — new file. Same shape as the classifier subroutine. Body documents three-state manifest-first cluster taxonomy precedence (present non-empty wins, omitted triggers defaults, present empty `{}` produces no cluster assignments), default fallback set in Title Case, overlap resolution, output shape (`cluster_id` populated on Exact Match rows only when cluster vocabulary resolves), HALT conditions.
4. **`SKILL.md` subroutine-table update** — add two new rows (one per analysis subroutine, sorted alphabetically before the `data/*` block) plus one new entry under `libraries.required` for `free-text-stripping`. The library is registered separately from the subroutine table.
5. **`SKILL.md` analysis-scope behavior update** — keep the scaffold-stop for `scope: analysis`. The new subroutines are registered for downstream callers but are not auto-dispatched yet.
6. **`meta-update-skill-subroutines` documentation hygiene update** — narrow text-level update in four files so the documented `subroutine_kind` enum aligns with actual host-skill practice: `feature | prep | unit | data | analysis`. The validator at `subroutines/spec/validate-schema.md` already passes opaque `subroutine_kind` values (the host skill ships `subroutine_kind: "data"` outside the documented enum without registration failure); this update fixes documentation drift, not registration logic.
7. **Hand-walk verification against the canonical fixture** — confirm each documented bucket has a representative in `kit/fixtures/canonical-pull/raw/anchors.csv`, confirm `cluster_taxonomy` from the fixture's manifest drives cluster output, confirm fallthrough rows would carry `other_spam_kind: "other"`. Each verification entry is labeled `fixture-backed: [row range]` or `synthetic: [case description]`.

Out of scope (deferred to downstream issues):

- Runtime TypeScript implementation of the classifier or cluster algorithms. These are contract-only artifacts.
- Any `phases/whole-skill-analysis.md` orchestrator. Analysis-scope dispatch wiring is downstream.
- Promoting classified rows to disk artifacts. Output is in-memory matching `csv-normalise`'s pattern.
- Patent detectors ([08]), competitor benchmark ([07]), diff pass ([10]), report rendering ([12]), validators ([13]), disavow build ([11]), promotion ([14]), link grading ([15]), toxicity tiering ([16]).
- Editing [16]'s planning brief to harmonize the `libraries/free-text-stripping/` (foldered) reference to `libraries/free-text-stripping.md` (flat). Apply that back-edit when [16] is next touched in its own issue, not from [06].
- Changing the writer at `meta-update-skill-subroutines/subroutines/writer/subroutine-file.md` to emit `subroutine_kind` into generated frontmatter. Separate hygiene fix outside [06]'s scope.

## Non-goals

- Do not introduce a sixth bucket.
- Do not let the library decide buckets; library is a pure transformation that returns residual + evidence.
- Do not add a `phases/whole-skill-analysis.md` orchestrator. The host `SKILL.md` keeps the analysis scaffold-stop.
- Do not add runtime guards that duplicate `[04] target-resolution`'s `EMPTY_TARGET_SITE_TOKENS` halt. The [06] input contract documents that `target_site_tokens` is required and HALTs `MISSING_TARGET_SITE_TOKENS` if absent — same pattern as `csv-normalise`'s missing-CSV halts. One boundary HALT only.
- Do not depend on a future [16] spam-signals kit for [06] to function. Day-1 signal set is standalone.
- Do not vendor or hard-code an external spam vocabulary list outside the documented heuristic signal set.
- Do not write a runtime TypeScript implementation in this issue.
- Do not treat manifest `cluster_taxonomy: {}` as equivalent to omitted. Empty-object means "no clusters this run"; only true omission triggers defaults.
- Do not edit [16]'s issue files from this issue.

## Deliverables

| Deliverable | Path | Format |
|---|---|---|
| Free-text-stripping library | `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` | Flat markdown contract (no frontmatter) per `libraries/url-normalisation.md` precedent. |
| Anchor classification subroutine | `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` | Frontmatter + body markdown per `subroutines/data/csv-normalise.md` precedent. `subroutine_kind: "analysis"`. |
| Anchor cluster keywords subroutine | `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md` | Same shape as the classifier subroutine. |
| Skill subroutine-table update | `.claude/skills/test-audit-backlink-portfolio/SKILL.md` | Two new rows in the subroutine table (sorted alphabetically by `id`, slotting before `data/*`); one new entry under `libraries.required`. |
| Meta-skill documentation hygiene | `.claude/skills/meta-update-skill-subroutines/SKILL.md`, `libraries/subroutine-spec-schema.md`, `kit/subroutine-spec-template.yaml`, `subroutines/writer/subroutine-file.md` | Text-only updates extending the documented `subroutine_kind` enum to `feature | prep | unit | data | analysis`. |

## Risks

- **`target_site_tokens` is currently optional in the `BacklinkPull` contract.** `csv-normalise.md` line 54 declares `target_site_tokens?:`. The [06] subroutine's input precondition has to declare this field required with a documented HALT, otherwise the contract is technically satisfied by a malformed `BacklinkPull` and the classifier becomes uncomputable. Mitigation: HALT `MISSING_TARGET_SITE_TOKENS` is part of the documented contract, listed under HALT Conditions in `anchor-classification.md`. One boundary halt; no compensating logic in bucket rules.
- **Cluster ID casing convention drift.** The canonical fixture's `cluster_taxonomy` uses Title Case keys (`"Bed Bug"`, `"Mice / Rodents"`, `"Pest Control (general)"`). The planning synthesis specced default IDs as kebab-case. Mitigation: pass through whatever casing the manifest provides; for the documented default fallback, align with the fixture's Title Case convention so reports rendered against either path look consistent. Document this casing decision explicitly in the cluster subroutine.
- **Empty manifest `cluster_taxonomy: {}` ambiguity.** Treating `{}` as fallback would silently inject pest-control clusters into a manifest that explicitly declared no cluster vocabulary. Mitigation: document three precedence states (present non-empty, omitted, present empty); empty-object produces no `cluster_id` assignments and does NOT trigger defaults.
- **Library file shape mismatch with prior planning checklist.** The synthesis plan's checklist named `libraries/free-text-stripping/LIBRARY.md` (foldered). Precedent in this skill is `libraries/url-normalisation.md` (flat). Mitigation: implement as a flat file matching precedent; the synthesis-level path naming is harmonized in this implementation plan; record [16]'s back-edit dependency for when [16] is next touched (not from this issue).
- **Fixture coverage gaps.** The fixture's `INDEX.md` confirms representatives for `branded-baseline`, `exact-match`, `naked-url`, `generic`, and `explicit-toxic`, but does not explicitly call out a row class for "fallthrough → `other-spam` with `other_spam_kind: "other"`." Mitigation: hand-walk verification labels each entry as `fixture-backed` or `synthetic`; if no fixture row exercises fallthrough Other, document the gap as a synthetic case and recommend a fixture extension in a follow-up issue rather than adding fixture rows in [06].
- **Default cluster fallback is never exercised by the canonical fixture.** The fixture's manifest already provides `cluster_taxonomy`, so the manifest-first path always wins and the documented default fallback is unverified by the canonical fixture. Mitigation: a `synthetic:` hand-walk entry covers a manifest with `cluster_taxonomy` removed; the documented default Title Case taxonomy must fire and produce sensible `cluster_id` assignments.
- **Empty-object cluster taxonomy is also never exercised by the canonical fixture.** Mitigation: a second `synthetic:` hand-walk entry covers a manifest with `cluster_taxonomy: {}`; the documented "no `cluster_id`" passthrough behavior must fire (not the default fallback).
- **`subroutine_kind: "analysis"` is novel in the documented enum but not in actual host-skill practice.** Codex flagged the closed enum text in four meta-skill files; live verification confirmed the validator at `subroutines/spec/validate-schema.md` does NOT enforce a closed `subroutine_kind` set, the writer doesn't emit `subroutine_kind` into generated frontmatter, and the host skill already ships `subroutine_kind: "data"` outside the documented enum in four files. Mitigation: the meta-skill documentation hygiene update extends the documented enum to `feature | prep | unit | data | analysis` to fix documentation drift; registration logic itself does not change.
- **Library drift via copy-paste.** A future implementer copies the strip regex out of the library "for clarity" or "for performance," and `anchor-classification` and `[16]/analysis/toxicity-tiering` start drifting silently. Mitigation: the library file states explicitly that consumers must invoke by reference, never reproduce the regex; code review catches local regex definitions in either subroutine.
- **Skill-table ordering convention.** The existing subroutine table is sorted alphabetically by `id`. New rows must slot between the table's start and `data/*` (alphabetically: `analysis/*` precedes both `data/*` and `phases/*`). Mitigation: sort new rows correctly during the table update; verify ordering via `git --no-pager diff`.

## Ordered execution structure

The execution order respects file dependencies (library exists before subroutines that reference it; subroutines exist before SKILL.md table edit) and minimizes rework if a step needs adjustment.

**Step 1 — Author `libraries/free-text-stripping.md`.**
Create the file at `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md`. Match the shape of `libraries/url-normalisation.md`: flat markdown, no frontmatter, sections for Purpose, Inputs, Rules (algorithm order — five steps), Outputs. Purpose section states explicitly: "This library returns residual text and strip evidence; it does not decide buckets, toxicity tiers, or any other downstream classification. Consumers must invoke this library by reference and never re-implement the regex." Cross-reference `subroutines/analysis/anchor-classification` (this issue) and `[16]/subroutines/analysis/toxicity-tiering` (future issue) as the two consumers.

**Step 2 — Author `subroutines/analysis/anchor-classification.md`.**
Create the file. Frontmatter: `name`, `parent_skill`, `version`, `subroutine_kind: "analysis"`, `description`, `inputs.required` (`backlink_pull` of type object), `outputs_written: []`, `outputs.classified_anchors` of type array. Body: Purpose, Required Inputs, Bucket Rules, Classification Order (canonical six-step top-down evaluation as source of truth; library residual is evidence, not verdict — call out that anchors like `PestPro pest control` resolve Branded by top-down brand-token evidence even when residual is non-empty), Spam Signal Set, Output Shape (`ClassifiedAnchorSummaryRow` extends `AnchorSummaryRow`), Library Invocation Contract (Branded, Generic, and Exact Match consume residual + strip evidence as input; canonical evaluation order remains the source of truth), Confidence Emission (audit-only), Evidence String Format (short, deterministic, structured — never free-form prose), Procedure, Outputs (in-memory, no disk artifact), Verification, HALT Conditions (`MISSING_INPUT: backlink_pull`, `MISSING_TARGET_SITE_TOKENS`).

**Step 3 — Author `subroutines/analysis/anchor-cluster-keywords.md`.**
Create the file. Frontmatter same shape as Step 2 but `inputs.required.classified_anchors` of type array, `inputs.required.backlink_pull` of type object (required for manifest cluster_taxonomy access), `outputs.clustered_anchors` of type array. Body: Purpose, Required Inputs, Cluster Taxonomy Precedence (three states explicitly documented: present non-empty wins, omitted triggers defaults, present empty `{}` produces no cluster assignments), Default Fallback Taxonomy (Title Case keys aligned with fixture convention), Overlap Resolution (first-match-wins, ordered by specificity), Output Shape (`cluster_id` populated on `bucket === "exact-match"` rows only when cluster vocabulary resolves; passthrough on others), Procedure, Outputs (in-memory), Verification, HALT Conditions (`MISSING_INPUT: classified_anchors`, `MISSING_INPUT: backlink_pull`).

**Step 4 — Update `SKILL.md` subroutine table and library declarations.**
Add two new rows to the subroutine table, sorted alphabetically by `id`, slotting before `data/ahrefs-anchors-pull`:
  - `analysis/anchor-classification`
  - `analysis/anchor-cluster-keywords`
Add one entry under `libraries.required` for `libraries/free-text-stripping.md` with a one-line purpose statement. Preserve the `libraries/url-normalisation.md` entry. Confirm the analysis-scope scaffold-stop sentence in the Purpose paragraph remains unchanged.

**Step 5 — Apply `meta-update-skill-subroutines` documentation hygiene update.**
Extend the documented `subroutine_kind` enum to `feature | prep | unit | data | analysis` in four files:
  - `.claude/skills/meta-update-skill-subroutines/SKILL.md` line 180 (`One of: feature, prep, unit` → `One of: feature, prep, unit, data, analysis`).
  - `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` line 34 (and any example blocks at lines ~270, ~327, ~369, ~410).
  - `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` line 28 (inline enum comment).
  - `.claude/skills/meta-update-skill-subroutines/subroutines/writer/subroutine-file.md` line 36 and Step 3 template-selection table.
This is documentation-only; the validator and writer behavior is not changed.

**Step 6 — Run `meta-update-skill-subroutines` if framework convention requires it.**
Per framework convention, this skill regenerates derived registration metadata. Confirm no diff beyond the additions and any deterministic reformatting. If the writer is not in the registration path for these files (consistent with how the host skill's `data/*` files were authored manually), this step is a no-op confirmation.

**Step 7 — Hand-walk verification against `kit/fixtures/canonical-pull/`.**
For each documented bucket and the typed `other_spam_kind` discriminator, identify representative rows in the fixture's `raw/anchors.csv` and trace the documented evaluation order against each one. Each verification entry under `## Review addendum` is labeled `fixture-backed: [row range or anchor text]`. For cluster output, confirm the manifest's `cluster_taxonomy` produces the expected `cluster_id` assignments on `bucket === "exact-match"` rows.

**Step 8 — Synthetic fallthrough and fallback verification.**
Two `synthetic:` hand-walks:
  - Fallthrough Other: construct a one-row case that fails every classification rule; confirm it emits `bucket: "other-spam"`, `other_spam_kind: "other"`, low confidence, deterministic evidence string.
  - Default cluster fallback: copy the fixture manifest, delete the `cluster_taxonomy` block entirely, trace classifier and cluster subroutines against an Exact Match anchor; confirm the documented default Title Case taxonomy fires.
  - Empty cluster taxonomy: copy the fixture manifest, set `cluster_taxonomy: {}`, trace an Exact Match anchor; confirm `cluster_id` is absent (passthrough), defaults do NOT fire.

**Step 9 — Diff verification.**
Run `git --no-pager diff` and confirm the diff is limited to:
  - `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` (new)
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` (new)
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md` (new)
  - `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (modified: two table rows + one libraries.required entry)
  - `.claude/skills/meta-update-skill-subroutines/SKILL.md` (modified: enum text)
  - `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` (modified: enum text)
  - `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` (modified: enum comment)
  - `.claude/skills/meta-update-skill-subroutines/subroutines/writer/subroutine-file.md` (modified: enum text)
  - `issues/backlink-audit-blueprint/...` (issue files updated; eventual rename to C-ready)
Anything outside this list is scope creep and should be rolled back.

**Step 10 — Record completion in `## Addendum log`.**
Append a dated entry summarizing what landed and any divergences from the implementation plan.

## Review Addendum

- Last review date: 2026-05-01
- Checked by agent: Claude (independent pass on top of prior Codex check)
- Checker LLM: Claude (Opus 4.7)
- Issue state: D-merge-06-backlink-audit-classification
- Summary: Independent contract review confirms Codex's earlier finding of zero blockers. All five deliverables match the plan; diff scope matches Step 9's documented file list exactly; no regressions in protected upstream contracts (`csv-normalise.md`, `target-resolution.md`, `url-normalisation.md`, fixtures, validator); meta-skill changes are documentation-only enum hygiene; analysis-scope scaffold-stop preserved. Issue remains merge-ready.

### Fix Checklist

- [x] No required fixes; issue is merge-ready.
- [x] Verified the three new host-skill contract files exist and encode the required five-bucket taxonomy, free-text stripping order (URL → bare-domain → brand → whitespace → lowercase), three-state cluster taxonomy precedence, in-memory outputs, and `MISSING_TARGET_SITE_TOKENS` boundary HALT.
- [x] Verified the library file states the bucket-agnostic / tier-agnostic constraint explicitly and prohibits regex re-implementation by consumers.
- [x] Verified the classifier documents the `PestPro pest control` worked example for residual-as-evidence; canonical evaluation order is the source of truth.
- [x] Verified `SKILL.md` has only the planned library entry and two analysis subroutine rows in correct alphabetical position before `data/*`, while preserving scaffold-stop behavior for `scope: analysis`.
- [x] Verified the meta-update changes are documentation-only enum hygiene across all four files (`SKILL.md`, `subroutine-spec-schema.md`, `subroutine-spec-template.yaml`, `subroutines/writer/subroutine-file.md`); `subroutines/spec/validate-schema.md` remains unchanged.
- [x] Verified protected upstream contracts and fixtures are unchanged: `csv-normalise.md`, `target-resolution.md`, `url-normalisation.md`, and `kit/fixtures/canonical-pull/`.

### Soft observation (non-blocking)

- The classifier evaluates explicit Spam at step 5 (after Generic and Exact Match) rather than between Branded and Generic as Claude.md proposed. The implementation plan does not fix the relative order of Spam vs Generic vs Exact Match — only that residual is evidence and Naked URL/Branded fire first — so this is a legitimate execution interpretation. The fixture's spam rows do not contain target service tokens, so this order produces no drift on canonical evidence. Future spam-signal extension work in [16] should re-evaluate ordering if any new signal becomes mutually overlapping with service intent.

## Regression checklist

- [x] `csv-normalise.md` is unchanged. The `BacklinkPull` and `AnchorSummaryRow` shapes are preserved exactly.
- [x] `target-resolution.md` is unchanged. `EMPTY_TARGET_SITE_TOKENS` halt remains the upstream boundary.
- [x] `url-normalisation.md` is unchanged. `domain_tokens` derivation continues to feed both [04] and the new free-text-stripping library through the manifest.
- [x] Existing subroutine-table rows are unchanged in content; only ordering may shift to keep alphabetical-by-`id` ordering after the two insertions.
- [x] `SKILL.md`'s analysis-scope behavior remains scaffold-stop. No new orchestrator dispatch is wired up.
- [x] `libraries/url-normalisation.md` continues to be listed as required and is referenced by `prep/target-resolution`.
- [x] No existing fixture rows in `kit/fixtures/canonical-pull/` are modified.
- [x] No existing `manifest.json` field semantics are changed (`cluster_taxonomy`, `brand_tokens`, `domain_tokens`, etc.).
- [x] No existing HALT conditions in upstream subroutines are changed.
- [x] `meta-update-skill-subroutines` validator at `subroutines/spec/validate-schema.md` is unchanged.
- [x] `meta-update-skill-subroutines` writer at `subroutines/writer/subroutine-file.md` retains its existing template logic; only the documented enum text is touched.
- [x] Existing host skills with `subroutine_kind: "data"` (`data/csv-normalise`, `data/ahrefs-*-pull`) continue to register and dispatch correctly.

## Rollout notes

- **Backward compatibility.** All additions and documentation hygiene; no semantic edits to existing contracts. The new analysis subroutines are registered but not dispatched until a downstream issue (likely [12] or [13]) wires them into a `phases/whole-skill-analysis.md`.
- **Consumer onboarding.** Downstream sub-issues ([07], [08], [10], [12], [13], [16]) bind to these contracts by reading the registered subroutine files. [16]'s plan must explicitly declare `libraries/free-text-stripping.md` as a required library when [16] is drafted; record this dependency in [16]'s implementation plan when it lands.
- **Cross-reference back-edits.** [16]'s planning brief already references the shared library at the foldered path `libraries/free-text-stripping/`. Apply the path-harmonization back-edit (`libraries/free-text-stripping/LIBRARY.md` → `libraries/free-text-stripping.md`) when [16] is next touched in its own issue, not from [06]. Note as a follow-up.
- **No runtime change.** Until a downstream issue wires the analysis-scope orchestrator, running the host skill with `scope: analysis` continues to scaffold-stop. No risk of half-implemented runtime behavior.

## Done means

- All five deliverables exist (three host-skill artifacts, one host SKILL.md update, one narrow meta-skill documentation hygiene update).
- `meta-update-skill-subroutines` registration runs cleanly (or is confirmed as a no-op if the writer is not in the registration path for manually-authored files).
- Hand-walk and synthetic verification entries were recorded during implementation and reviewed during check.
- Regression checklist is fully checked.
- `git --no-pager diff` confirms scope is limited to the documented file list.
- All [06] checklist items in the planning synthesis are reflected in concrete file content.
- The check phase ([06] C-ready) confirms zero scope creep, zero regression in unchanged files, and traceable evidence for each documented bucket and cluster output.

## Addendum Log

- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
- 2026-05-01: Implementation plan hydrated with inherited intent snapshot drawn from `../planning/plan.md` synthesis. Added live-repo evidence (existing skill scaffold, `libraries/url-normalisation.md` precedent for library shape, `subroutines/data/csv-normalise.md` precedent for subroutine shape, fixture's Title Case `cluster_taxonomy` keys, `target_site_tokens` currently optional in `BacklinkPull` contract). Recorded the harmonized file shape (`libraries/free-text-stripping.md` flat, not foldered) and the documented input-contract HALT pattern (`MISSING_TARGET_SITE_TOKENS`) that satisfies the planning synthesis's "trust upstream, narrow at input contract" rule without adding defensive runtime guards.
- 2026-05-01: Synthesized. Both consultant positions converged on essentially every structural decision (paths, file shapes, `subroutine_kind: "analysis"`, scaffold-stop preservation, manifest-first cluster precedence in principle, library bucket-agnosticism, audit-only confidence, no defensive validation duplicating [04], Title Case defaults, in-memory output). Three real forks resolved: (1) **Meta-skill enum update — Merged.** Codex framed it as execution-critical registration blocker; Claude verified live evidence that the validator doesn't enforce the enum and the host skill already ships `data` outside it, reframing as documentation hygiene. The merged plan includes the narrow update in [06]'s deliverables (Codex's framing) but accurately describes the runtime impact as documentation drift fix, not registration logic change (Claude's reframe). (2) **Empty `cluster_taxonomy: {}` semantics — Codex.** Codex argued an explicit empty object must not silently fallback to defaults because that injects pest-control clusters into a manifest that explicitly declared no cluster vocabulary. Adopted three-state precedence: present non-empty wins, omitted triggers defaults, present empty `{}` produces no cluster_id assignments. (3) **Residual as evidence vs verdict — Merged.** Both positions agreed in spirit; merged plan explicitly states canonical evaluation order is the source of truth, with library residual as evidence input to Branded/Generic/Exact Match rules — never as the sole rule (e.g. `PestPro pest control` resolves Branded by top-down brand-token evidence even with non-empty residual). Other refinements adopted: verification entries labeled by source (fixture-backed vs synthetic), `git --no-pager diff` scope-creep check added, day-1 spam signal set preserved verbatim from planning synthesis, [16] library-path back-edit deferred to [16]-side follow-up. No real fork remains for user escalation; awaiting user approval.
- 2026-05-01: Implemented the three host-skill markdown contracts, registered the two analysis subroutines and `libraries/free-text-stripping.md` in the host `SKILL.md`, and applied the narrow meta-update subroutine-kind documentation hygiene update. Recorded fixture-backed and synthetic hand-walk verification above; no runtime TypeScript or analysis orchestrator was added.
- 2026-05-01: Codex QA reviewer pass found no contract-compliance findings against the implementation plan's main risks, regression checklist, changed-file scope, and fixture-backed/synthetic verification evidence. No implementation files were changed by the review.
- 2026-05-01: Codex check-issue review by Codex (GPT-5) found no findings. Review verified contract coverage, changed-file scope, protected upstream/fixture diffs, scaffold-stop preservation, and meta-skill documentation-only hygiene; issue marked merge-ready.
- 2026-05-01: Claude (Opus 4.7) independent check-issue review confirmed Codex's no-findings result. Verified all three host-skill contract files against the plan (five buckets, typed `other_spam_kind`, three-state cluster taxonomy, load-bearing strip order, `PestPro pest control` worked example, `MISSING_TARGET_SITE_TOKENS` boundary HALT, in-memory outputs, scaffold-stop preservation). Verified meta-skill enum hygiene across all four documented files with `subroutines/spec/validate-schema.md` untouched. Verified the diff scope matches Step 9 exactly with no scope creep into upstream contracts or fixtures. Recorded one soft non-blocking observation about classifier Spam-step ordering (step 5 vs Claude.md's proposed step 3) — the implementation plan does not fix the relative order of Spam vs Generic vs Exact Match, so the chosen order is a legitimate execution interpretation; flagged for future [16] spam-signals extension work to re-evaluate if signals become mutually overlapping with service intent. Issue remains merge-ready.
