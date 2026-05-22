# Position

The smallest scope that satisfies the planning brief is a documentation-only refresh inside `issues/`, executed sibling-by-sibling, that integrates the merged Phase Contracts surface into each sibling's existing `planning/plan.md` and `planning/claude.md` sections per the `## Plan Editing Rule` rather than appending a new top-level section. The refresh is content-only — no framework code, blueprint, hook, skill, or doc outside `issues/` is touched. The umbrella's own implementation phase is itself a content-editing pass, not a code change, so the standard implement-issue verification gates (`hooks:typecheck`, `contracts:verify`, `framework:verify`) should exit with byte-identical output before and after the umbrella merges — that byte-identity IS the regression check, not a separate gate.

The classification surface for which sibling gets which refresh template is already authoritatively locked: it is the sibling-retirement matrix that landed inside `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` and was cleaned up by commit `97d0840a`. This umbrella's `planning/plan.md` `## Scope` preserves those 14 rows verbatim because the source folder has been removed from main. Re-litigating those classifications inside this umbrella violates the seed-report constraint at `issues/P-draft-phase-contract-coverage.md` line 122 and the merged Planning Fork 5 decision; this umbrella refreshes sibling planning prose to match the merged classifications, not the other way around (`.claude/docs/framework-overview.md`).

Three refresh templates suffice — one per classification — and each template carries the exact set of framework-contract claims a sibling consultant needs to know without re-reading the entire merged Phase Contracts surface from scratch:

1. **Keep-and-unblock template** (used once, for `P-draft-decouple-verify-issues`): the sibling already owns runtime work that the umbrella surface depends on; the refresh records that the umbrella's `framework:verify` exit code is conditional on this sibling's merge, and that the sibling's Phase Contracts row is `framework-verify` enforced at `framework-verify-script` blocks-at-kind, pointing at `.claude/workflow/scripts/contracts-verify.ts` per the `framework-verify` predicate matching the `framework:verify` script chain in `package.json` (`.claude/workflow/scripts/contracts-verify.ts`).

2. **Keep-with-promotion-criteria template** (used 10 times): the sibling's runtime owner does not yet exist on disk; the refresh records an advisory-row plan with the literal `owner created by issue <slug>` plus a one-sentence promotion criterion, the target blueprint path, the target phase name(s), the projected `enforced_by` value, the projected `blocks_at_kind` value, and the canonical evidence path the future blocking row will name (`.claude/workflow/scripts/contracts-verify.ts` `CANONICAL_EVIDENCE`).

3. **Defer template** (used 3 times): the sibling's verifier-owner surface is genuinely unclear pre-umbrella-merge; the refresh records a one-paragraph defer note inside the existing `## Addendum Log` (no new heading per `## Plan Editing Rule`) recording the classification source and the trigger for re-review.

The umbrella's own refresh pass is single-actor work (no consultant fork inside each sibling refresh) because the refresh is contract-derived: the template choice is mechanically determined by the matrix classification, and the slot-filling inside each template is mechanically derived by reading the sibling's current planning brief and locating the owning blueprint. A consultant fork inside each sibling refresh would amplify cost without surfacing a real decision. The consultant fork at the umbrella level (this planning phase) is sufficient to lock the templates, the section-targeting rule, and the per-sibling commit shape; downstream sibling refreshes follow mechanically.

# Recommended Direction

## Step 1 - Lock the three templates verbatim inside `implementation/plan.md`

Inside the umbrella's `implementation/plan.md`, the canonical text of each of the three templates lives as a literal string under `## Deliverables`, with slot markers for the per-sibling values. Slot markers use the convention `{slug}`, `{blueprint_path}`, `{target_phase}`, `{enforced_by}`, `{blocks_at_kind}`, `{canonical_evidence}`, `{promotion_criterion_sentence}`. The implementer fills slots by reading each sibling's current planning brief; no template wording is invented per sibling.

Keep-and-unblock template (single use):

```
Refreshed against the merged D-merge-phase-contract-coverage Phase Contracts surface (on main via commit 5ccf8722). This sibling owns the runtime work that clears the framework's pre-existing `test:satellite-network-blueprint` ENOENT at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:251` (read of `issues/satellite-network/06-integration/`). When this sibling merges, the framework's Phase Contracts row for the affected blueprint(s) at `{blueprint_path}` becomes a blocking row with `enforced_by: {enforced_by}`, `blocks_at_kind: {blocks_at_kind}`, `evidence: {canonical_evidence}`, classified against the target phase(s) `{target_phase}`. The umbrella `D-merge-phase-contract-coverage`'s `## Rollout Notes` line 308 names this sibling as a merge-ordering dependency for a fully-green `framework:verify` on main.
```

Keep-with-promotion-criteria template (10 uses):

```
Refreshed against the merged D-merge-phase-contract-coverage Phase Contracts surface (on main via commit 5ccf8722). This sibling's runtime owner does not yet exist on disk. Until the runtime owner lands, the owning blueprint `{blueprint_path}` carries an advisory row for target phase `{target_phase}` with `reason_blocking_not_owned: "owner created by issue {slug}. {promotion_criterion_sentence}"`. When the runtime owner lands, the advisory row is promoted to a blocking row with `enforced_by: {enforced_by}`, `blocks_at_kind: {blocks_at_kind}`, `evidence: {canonical_evidence}`. If the runtime owner lands without the row being authored, `contracts:verify` fires `{coverage_finding_kind}` against `{blueprint_path}`. If the sibling's work creates a new blueprint, the meta-skill `meta-create-blueprint` gate runs `bun run contracts:verify` before success; if the sibling hard-pins or phase-impacts a subroutine, `meta-update-skill-subroutines` halts with `PHASE_CONTRACT_UPDATE_REQUIRED` or `CONTRACTS_VERIFY_FAILED` if the affected blueprint's Phase Contracts row is not refreshed in the same change.
```

Defer template (3 uses, as a single paragraph appended to `## Addendum Log`):

```
- YYYY-MM-DD: Deferred per Planning Fork 5 of the merged D-merge-phase-contract-coverage umbrella (sibling-retirement matrix classification: defer). The verifier-owner surface for this sibling is not yet clear; review for absorption or for an independent runtime owner once the merged Phase Contracts surface settles. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder cleaned by main commit 97d0840a; matrix content preserved in `issues/P-draft-refresh-sibling-plans/planning/plan.md` `## Scope`).
```

The implementer does not improvise alternative wordings. Drift from the locked templates is treated as a regression in the implementation `## Review Addendum`.

## Step 2 - Lock the section-targeting rule per the Plan Editing Rule

The refresh integrates into the sibling's existing sections, not as a new top-level heading. Concrete targeting:

- `## User Intent Snapshot` (or equivalent intent block): add one sentence at the end of `Why this matters now` (or equivalent field) recording the merged Phase Contracts dependency.
- `## Scope`: add one bullet point naming the owning blueprint path and the Phase Contracts row classification (advisory now, blocking after runtime owner lands).
- `## Findings` (or equivalent): integrate the template's paragraph above into the existing findings prose; do not duplicate it elsewhere.
- `## Decision Framing` (or equivalent): add one Fork entry (or augment an existing one) recording that the choice of `enforced_by` value is constrained by `CROSS_CHECK_MATRIX`, not a free decision.
- `## Acceptance Criteria` and `## Done Means`: add one bullet each binding success to passing `contracts:verify` with the new Phase Contracts row in place.
- `## Addendum Log`: append one dated entry recording the refresh, the section list above, and (if applicable) the reset-rebuttal note.

No new top-level heading is introduced inside any sibling. No section is wholesale rewritten unless its existing content directly contradicts the merged framework reality, in which case the contradicting prose is replaced inline, not appended-around.

## Step 3 - Per-sibling enumeration of slot values

The implementer maintains a slot table inside `implementation/plan.md` `## Ordered Execution Structure`, one row per sibling, columns `slug | template | blueprint_path | target_phase | enforced_by | blocks_at_kind | canonical_evidence | promotion_criterion_sentence | coverage_finding_kind`. The table is populated before any sibling refresh commit lands; partial population is a fail-fast condition. Reading each sibling's planning brief plus the merged blueprint surface plus `CROSS_CHECK_MATRIX` plus `CANONICAL_EVIDENCE` mechanically determines every slot value; ambiguity in any slot value is escalated to the operator before the refresh commit.

Default slot values for the 10 keep-with-promotion-criteria siblings, derived from each sibling's slug:

- `P-draft-canonical-business-sections` → blueprint(s) under `.claude/workspaces/website/blueprints/` that consume canonical business-section data (likely `local-business-website.md` and `national-brand-website.md`); target phase TBD per sibling planning brief read; `enforced_by` likely `handoff-schema` if the canonical source is a typed handoff field.
- `P-draft-canonical-geo-source` → same workspace family; `enforced_by` likely `handoff-schema` or `deterministic-deliverable-verification`.
- `P-draft-design-system-motion` → blueprint(s) under `.claude/workspaces/website/blueprints/`; likely `enforced_by: deterministic-deliverable-verification`.
- `P-draft-handoff-constraint-propagation` → cross-cutting; likely `enforced_by: handoff-schema` pointing at `.claude/hooks/validation/validate-handoff-schema.ts`.
- `P-draft-image-prop-wiring` → website / landing-pages blueprints; likely `enforced_by: deterministic-deliverable-verification` or `hook`.
- `P-draft-nav-rendering-layer` → website blueprints; likely `enforced_by: deterministic-deliverable-verification`.
- `P-draft-orchestrator-resume-contract` → cross-cutting; likely `enforced_by: hook` pointing at a future orchestrator-resume validator under `.claude/hooks/validation/`.
- `P-draft-parallel-execution-mandate` → cross-cutting; the merged surface already enforces `parallel-barrier-missing` for downstream barrier rows, so this sibling likely promotes additional barrier-coverage checks; `enforced_by: deterministic-deliverable-verification` pointing at `.claude/workflow/orchestrator/verification.md`.
- `P-draft-section-markdown-piping` → website blueprints; likely `enforced_by: deterministic-deliverable-verification`.
- `P-draft-section-shape-alignment` → website blueprints; likely `enforced_by: deterministic-deliverable-verification` or `handoff-schema`.

These defaults are starting points; the implementer must read each sibling's actual planning brief before committing the per-sibling slot values.

## Step 4 - Reset-rebuttal interaction with the Substantive Consultant File Rule

Per the skill's Substantive Consultant File Rule, "If an independent position is materially rewritten after a rebuttal addendum already exists, reset that rebuttal addendum to pending and keep the phase in `P-draft` or `I-draft` until fresh rebuttals are written." The refresh materially rewrites the Claude independent position in every sibling that already had a substantive position written. The implementer must check each sibling's `planning/claude.md` for a `## Rebuttal Addendum` carrying substantive content; when present, the refresh replaces it with `Pending independent ... position rebuttal — reset by Refresh Sibling Plans umbrella refresh pass.` and the sibling's `## Addendum Log` records that reset. This is not optional; it is the mechanical consequence of the rule.

The sibling's root prefix does not advance as part of this umbrella regardless of rebuttal-reset state; the umbrella only refreshes content. Phase-state advancement is the responsibility of whoever next invokes `tamdoma-consult-issue` against the sibling.

## Step 5 - Per-sibling commit shape

One commit per sibling refresh. Commit message convention: `refresh-sibling-plans: <slug>` followed by a one-line summary of which sections were rewritten. The 3 defer-note commits use convention `refresh-sibling-plans: <slug> (defer note)`. This makes bisection mechanical if a sibling refresh introduces a downstream regression in that sibling's consult workflow.

## Step 6 - Verification gate

Final verification is byte-identity of framework-runtime gate outputs:

- `bun run hooks:typecheck` exit code + stdout/stderr identical before and after the umbrella merges.
- `bun run contracts:verify` exit code + stdout/stderr identical (modulo the pre-existing `test-audit-backlink-portfolio` warnings already documented in the merged `D-merge-phase-contract-coverage` artifacts).
- `bun .claude/hooks/tests/test-contracts-verify.ts` exit code identical (26/26 expected after `P-draft-decouple-verify-issues` merges; before it merges, the test count may differ depending on what `P-draft-decouple-verify-issues` lands).
- `bun run framework:verify` exit code identical, reaching the same satellite-network ENOENT pre-existing failure unless `P-draft-decouple-verify-issues` merges first.

Byte-identity IS the verification — the umbrella touches only `issues/` content, so framework runtime gate outputs must not change. Any difference is a regression introduced by the refresh.

# Risks

1. **Sibling planning briefs may be too sparse to slot-fill mechanically.** Several sibling roots may currently carry placeholder-only `planning/plan.md` content without a clear target blueprint or phase name. Mitigation: the implementer escalates to the operator before committing a sibling's refresh; the refresh template's slot values are not invented. Worst case: a sibling's refresh is deferred to a follow-up issue and recorded in this umbrella's `## Addendum Log`.

2. **`CROSS_CHECK_MATRIX` constraints may invalidate a sibling's intended `enforced_by` value.** For example, a sibling intending `handoff-schema` enforcement at `phase` blocks-at-kind violates the matrix (handoff-schema must block at `hook`). Mitigation: the implementer cross-references each sibling's intended enforcement against the matrix before populating the slot; mismatches surface in the slot-table population pass and force the sibling's planning brief to adjust.

3. **Materially-rewritten independent positions reset rebuttals across siblings.** If a sibling already has both substantive consultant positions plus both rebuttals (i.e., the sibling was at `P-synth` content-wise even if its prefix says `P-draft`), the refresh resets Claude's rebuttal but cannot reset Codex's because the umbrella does not touch `codex.md`. This creates an asymmetric reset state that a future `tamdoma-consult-issue` pass must reconcile. Mitigation: the refresh log entry explicitly records "Codex rebuttal not reset by this umbrella; Codex must reset its own rebuttal when its independent position is refreshed in a separate pass." This is documented as a known asymmetry, not a bug.

4. **Sibling-specific edits drift the refresh template per sibling.** The risk is that the implementer "improves" the template wording per sibling rather than holding the canonical text constant. Mitigation: Step 1 locks the template verbatim; implementation `## Review Addendum` flags wording drift as a regression. The slot-fill convention `{slug}` etc. makes drift mechanically visible.

5. **The `framework:verify` byte-identity check can hide a real regression** if both before-state and after-state share the same pre-existing failure (the `test:satellite-network-blueprint` ENOENT) and a separate regression also produces a similar-looking diff. Mitigation: the verification is byte-identity, not exit-code parity alone — any stdout/stderr diff is treated as a finding, not normalized away. The check is run after each sibling refresh commit, not just at the end, so any regression is bisected to one sibling.

6. **The merged `D-merge-phase-contract-coverage` cleanup commit `97d0840a` removed the source matrix.** This umbrella's `planning/plan.md` `## Scope` is the canonical preserved record of those 14 rows. If the umbrella's own folder is later removed by a similar cleanup, the matrix content disappears from the framework history outside of git history. Mitigation: the umbrella's `## Scope` matrix is the canonical reference path going forward; merge-issue against the umbrella should preserve `## Scope` in any post-merge cleanup. Document this constraint in the umbrella's `## Rollout Notes` at synthesis time.

# Simpler Alternative

If the full proposal proves too ambitious, the smallest defensible version is:

- Refresh only `planning/plan.md` for the 11 kept siblings; do not touch `planning/claude.md` (let each sibling's next consult pass refresh its own consultant file naturally when it resumes).
- Use a single canonical refresh paragraph instead of three classification-specific templates; the implementer writes one paragraph per sibling pointing at the merged Phase Contracts surface.
- Skip the defer-note pass for the 3 deferred siblings; their planning briefs remain as-is because they will be re-evaluated for absorption later anyway.
- Skip the implementation-phase refresh entirely; refresh only planning artifacts.
- Skip the byte-identity verification; rely on standard `framework:verify` exit code parity.

This simpler version satisfies "the kept sibling plans name the merged Phase Contracts reality" but does not satisfy the operator's stated outcome that independent Claude positions also reflect the new reality. The operator's instruction explicitly named both `plan.md` AND `claude.md` as refresh targets, so the simpler alternative undershoots the asked-for scope. I do not recommend the simpler alternative; the cost difference is small (15 additional file edits across 11 siblings versus 11 edits) and the value of refreshing `claude.md` is real because each sibling's next consult pass would otherwise be authored against a stale Claude position.

# Checklist

## Workstream A - Template lock

- [ ] Inside `implementation/plan.md` `## Deliverables`, embed the three canonical refresh templates verbatim (keep-and-unblock, keep-with-promotion-criteria, defer).
- [ ] Define the slot-marker convention (`{slug}`, `{blueprint_path}`, etc.) explicitly.
- [ ] Forbid per-sibling wording drift; flag drift as a regression in `## Review Addendum`.

## Workstream B - Section-targeting rule

- [ ] Inside `implementation/plan.md`, define which sibling sections the refresh integrates into (intent / scope / findings / decision framing / acceptance criteria / done means / addendum log).
- [ ] Forbid new top-level headings inside any sibling per the `## Plan Editing Rule`.
- [ ] Define the inline-replacement vs append-around rule for contradicting prose.

## Workstream C - Per-sibling slot table

- [ ] Inside `implementation/plan.md` `## Ordered Execution Structure`, build the 11-row slot table with columns `slug | template | blueprint_path | target_phase | enforced_by | blocks_at_kind | canonical_evidence | promotion_criterion_sentence | coverage_finding_kind`.
- [ ] Populate every slot before any sibling refresh commit lands; partial population is fail-fast.
- [ ] Escalate ambiguous slot values to the operator before committing.

## Workstream D - Reset-rebuttal handling

- [ ] For each sibling whose `planning/claude.md` carries a substantive `## Rebuttal Addendum`, mark it `Pending ... reset by Refresh Sibling Plans umbrella` and record the reset in the sibling's `## Addendum Log`.
- [ ] Record in each sibling's `## Addendum Log` that Codex's rebuttal was not reset by this umbrella and Codex must reset its own when its position is refreshed.

## Workstream E - Commit shape

- [ ] One commit per sibling refresh; commit message convention `refresh-sibling-plans: <slug>` followed by a one-line section summary.
- [ ] One commit per defer-note; commit message convention `refresh-sibling-plans: <slug> (defer note)`.
- [ ] No squash-merge of sibling commits; preserve per-sibling bisection.

## Workstream F - Verification

- [ ] Before umbrella merge, capture baseline output of `bun run hooks:typecheck`, `bun run contracts:verify`, `bun .claude/hooks/tests/test-contracts-verify.ts`, and `bun run framework:verify`.
- [ ] After each sibling refresh commit, re-run the four gates; assert byte-identity against baseline (modulo the documented pre-existing satellite-network ENOENT).
- [ ] If any sibling refresh produces a non-byte-identical gate output, halt the umbrella and bisect to that sibling.

## Workstream G - Documentation

- [ ] Append one entry to each refreshed sibling's `planning/plan.md` `## Addendum Log`.
- [ ] Append one entry to each refreshed sibling's `planning/claude.md` `## Addendum Log`.
- [ ] Append one umbrella-level summary entry to this umbrella's `planning/plan.md` `## Addendum Log` once all sibling refreshes land.

## Rebuttal Addendum

Pending Codex independent planning position. Will write Claude's owned rebuttal against Codex's independent position once Codex's position exists on disk; will not read Codex's eventual rebuttal addendum.

## Addendum Log

- 2026-05-22: Initial independent planning position written. Anchors grounded: `.claude/docs/reference-index.md` (framework file map; merged on main with the new contracts-verify and test-contracts-verify rows), `.claude/workflow/scripts/contracts-verify.ts` (the merged Phase Contracts verifier; source of `CROSS_CHECK_MATRIX` and `CANONICAL_EVIDENCE` constants the refresh templates depend on), `.claude/skills/meta-create-blueprint/SKILL.md` and `.claude/skills/meta-update-skill-subroutines/SKILL.md` (the merged meta-skill upkeep gates the templates name), `.claude/docs/concepts.md` / `.claude/docs/llm-context.md` / `.claude/docs/framework-overview.md` (the merged docs trio defining Phase-Boundary Contract Coverage vocabulary), the umbrella's own `planning/plan.md` `## Scope` (the preserved 14-row sibling-retirement matrix). No grill mode invoked. Initial position prefers three classification-specific templates over a single uniform template, per-sibling commits over batched commits, byte-identity gate verification over exit-code parity. Did not read `codex.md` (per Standard Review Sequence step 2; Codex's position does not yet exist).
