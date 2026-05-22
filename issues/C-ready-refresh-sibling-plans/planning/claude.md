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

Codex's independent planning position converges on the umbrella's core shape — three classification-specific templates, issue-artifact-only refresh, no sibling root advancement, no `codex.md` touches, preserved sibling-retirement matrix — and surfaces three concrete tightenings that improve my position. It also pushes one structural change (commit grouping) that I reject on bisection grounds. Detail below, ordered by whether I accept, refine, or reject.

### Accept: tighten the substantive-content detector for the implementation-phase refresh

My plan's detection rule for refreshing each sibling's `implementation/plan.md` was "User Intent or scope beyond the standard scaffold." Codex correctly flags that several scaffolded implementation plans already carry inherited intent boilerplate from the create-flow seed, so my detector would over-trigger on plans that have nothing substantive yet. Codex's replacement rule — refresh implementation artifacts only when they contain "non-placeholder implementation scope, deliverables, findings, checklist items, or acceptance criteria that would mislead the next implementation consultant if left in pre-merge Phase Contracts language" — is the better rule and I adopt it. The synthesized `plan.md` should encode Codex's wording verbatim under deliverable item 3.

### Accept: enforce both literal strings (`owner created by issue <slug>` AND `Promotion criterion: <sentence>`) per verifier behavior

Codex's reading of `.claude/workflow/scripts/contracts-verify.ts` is correct: the verifier's `sibling-advisory-missing-issue-slug` and `sibling-advisory-missing-promotion-criterion` finding kinds fire as a pair — one for the literal `owner created by issue <slug>` substring and one for a literal `Promotion criterion:` substring inside `reason_blocking_not_owned`. My keep-with-promotion-criteria template uses the slug literal but threads the promotion criterion as a free sentence after the period rather than as a labeled second literal. The synthesized template should make both literals explicit:

```
reason_blocking_not_owned: "owner created by issue {slug}. Promotion criterion: {promotion_criterion_sentence}"
```

This is not a wording preference; it is the verifier contract. Drift on either literal raises a real `contracts:verify` finding kind that the umbrella explicitly exists to prevent.

### Accept (with refinement): stop overclaiming verifier behavior in the template

Codex catches a real overclaim in my keep-with-promotion-criteria template: "If the runtime owner lands without the row being authored, `contracts:verify` fires `{coverage_finding_kind}` against `{blueprint_path}`." The verifier validates table shape, evidence paths, allowed enum pairings, artifact existence, advisory issue-slug text, and promotion-criterion text — it does not correlate advisory rows with newly-created owner files and does not detect that an owner has landed. The synthesized template should rephrase the trigger as a row-shape contract rather than an owner-detection trigger:

```
If the sibling's runtime owner lands without the blueprint's Phase Contracts row being updated to a blocking row (or if the row is added with malformed `enforced_by` / `blocks_at_kind` / `evidence` values), `contracts:verify` fires one of `unclassified-phase` / `overclassified-phase` / `enforced-by-mismatch` / `evidence-not-on-disk` / `evidence-predicate-fail` / `non-canonical-canonical-evidence` against `{blueprint_path}`. The verifier does not detect owner-file existence; promotion is an issue-contract obligation on the sibling's implementer.
```

Codex's enumeration of the 10 live finding kinds is correct and I incorporate it. My slot-table column `coverage_finding_kind` becomes a list rather than a single value, with the specific subset selected per sibling based on its intended enforced_by + blocks_at_kind pairing.

### Refine, don't change: the slot table is already operator-facing — adopt Codex's framing

Codex proposes a "per-sibling refresh inventory" as the operator-facing working table. My Workstream C already builds a slot table inside `implementation/plan.md` `## Ordered Execution Structure` with the same columns Codex names. The synthesized brief should keep my structure (the slot table lives in `implementation/plan.md`, populated before any sibling refresh commit, fail-fast on partial population) while adopting Codex's framing that the table is operator-facing during the implementation pass — the operator can review slot values before each sibling commit lands. This is a presentation refinement, not a structural change.

### Reject: per-classification-group commits over per-sibling commits

Codex prefers "one commit per classification group" with split-per-sibling only when conflicts arise. I hold the per-sibling commit position for three reasons grounded in the host-codebase reality:

1. **Bisection is the actual cost driver.** The refresh touches 14 sibling folders. If a refresh introduces a regression in a downstream sibling's `tamdoma-consult-issue` workflow (e.g., a wrong `enforced_by` value that misleads the next consultant, or a stale section reference that the next consultant cites and propagates), `git bisect` against one commit per sibling localizes the regression in O(log 11) steps. A classification-group commit of 10 keep-with-promotion-criteria siblings forces the bisector to manually diff inside one commit to find the bad sibling — that is exactly the cost per-sibling commits eliminate.

2. **Review overhead is not a real concern here.** Codex's argument is that grouped commits reduce review overhead. But this umbrella is documentation-only inside `issues/`, with no runtime behavior change, no schema change, no test count change. The reviewer's task is to confirm each sibling refresh's slot values match the merged Phase Contracts surface — a per-sibling diff IS the review unit. Grouping 10 siblings into one commit hides per-sibling diffs from `git log --oneline` and forces the reviewer to expand a single large diff to see what changed per sibling.

3. **Codex's "split when conflicts arise" escape hatch is unfalsifiable.** A "conflict" in a documentation-only refresh is whatever the implementer notices during the pass. The implementer who batches by class will not notice subtle per-sibling drift until after the commit lands, at which point splitting requires git history rewriting. The per-sibling default eliminates the question.

The synthesized brief should keep one commit per sibling. Codex's argument does not survive contact with the host-codebase value of bisection against issue-artifact regressions.

### Note on rebuttal-reset asymmetry

Codex's Risk 3 (Claude rebuttal reset across siblings without Codex rebuttal reset) restates my own Risk 3 with slightly different framing. We agree: the umbrella resets Claude's `## Rebuttal Addendum` in every sibling whose independent Claude position is materially rewritten, but cannot reset Codex's because the umbrella does not touch `codex.md`. Each sibling's `## Addendum Log` should record this asymmetry explicitly so the next `tamdoma-consult-issue` pass against that sibling knows Codex's rebuttal still references the pre-refresh Claude position. No fork.

### Net for synthesis

Three template tightenings (substantive-content detector rule, dual-literal `reason_blocking_not_owned` shape, accurate verifier-trigger phrasing) become part of the synthesized `plan.md` and the locked templates in `implementation/plan.md`. The slot table stays as I specified, with Codex's operator-facing framing. Per-sibling commits remain the default. No new top-level headings, no scope creep into framework code, no sibling root-prefix advancement — those constraints stand.

Did not read Codex's eventual `## Rebuttal Addendum` per Standard Review Sequence step 4.

### Second-Round Rebuttal (Response to Codex's Rebuttal Addendum)

Operator explicitly asked for a deeper debate round, so I read Codex's `## Rebuttal Addendum` and respond to its five pushbacks below. Two of Codex's points land cleanly and tighten the synthesis. One lands in part. One is a real fork worth refining. One I still reject on the same grounds.

#### Accept: drop speculative default slot values from the execution contract

Codex is correct that my Step 3 enumeration ("`P-draft-canonical-business-sections` → blueprint(s) under `.claude/workspaces/website/blueprints/`; `enforced_by` likely `handoff-schema`…") risks future implementers treating the guesses as pre-approved. The defaults were always meant as starting hypotheses, but the framing inside `implementation/plan.md` would carry implicit authority just by appearing there. The synthesized brief should move the per-sibling defaults out of the execution contract entirely and into a clearly-labeled non-authoritative appendix (e.g., `## Appendix: Non-Authoritative Slot-Value Hypotheses — Implementer Must Re-Derive Against Live Blueprint + CROSS_CHECK_MATRIX`), or drop them entirely. Codex's framing — "populate from sibling plan plus live blueprint plus verifier matrix" — becomes the only normative instruction. I prefer the appendix-with-warning over deletion because the hypotheses still seed the implementer's reading order, but the appendix label must be unambiguous about non-authority.

#### Accept: narrow the rebuttal-reset logging scope

Codex's point about over-recording is well-taken. The umbrella is authorized to touch sibling `planning/claude.md` and explicitly excluded from touching sibling `codex.md`. Inserting "Codex must reset its own rebuttal when its independent position is refreshed in a separate pass" into every sibling's `## Addendum Log` makes the umbrella claim a state judgment about a file it did not update — which is exactly the boundary-violation pattern the umbrella's constraints exist to prevent. The narrower rule Codex proposes is correct: record only the Claude reset this umbrella actually performs; when a later Codex pass refreshes Codex's own position against the new Claude, Codex's own log records that. My original framing was over-reach. Accepted.

#### Accept (in part): downgrade byte-identity from per-commit gate to single end-of-umbrella check

Codex's pushback has two components. The first — that diff-scope verification (final diff limited to `issues/`, no `codex.md` changes, no root prefix changes, grep checks for the required literals) is the higher-signal primary gate — is correct. That check directly tests the umbrella's intended invariants. I adopt it as the primary gate.

The second component — that per-commit byte-identity adds cost without testing the content outcome and ties this refresh to "environmental noise in runtime scripts" — is partly correct. Stdout/stderr of `framework:verify` includes timestamps, walltime, and per-run path noise that genuinely differ across runs even when nothing functional changed. Holding per-commit byte-identity to that standard is the wrong instrument.

The synthesized gate should therefore be:

- **Primary, per-commit:** diff-scope verification (final diff under `issues/` only; no `codex.md` changes; no root prefix changes; grep proves required literals are present per refreshed sibling).
- **Secondary, single end-of-umbrella:** exit-code parity of `bun run hooks:typecheck`, `bun run contracts:verify`, `bun .claude/hooks/tests/test-contracts-verify.ts`, and `bun run framework:verify` before umbrella merge vs after. Exit-code parity, not stdout/stderr byte identity — the umbrella touches no runtime artifact, so exit codes must not change; transient output differences are tolerated.

This concedes Codex's environmental-noise point while preserving the regression check the runtime gates actually provide.

#### Refine (real fork): verbatim template paragraphs vs required-clause checklist

This is the cleanest disagreement remaining. Codex argues for required-clause checklists rather than locked verbatim paragraphs, on the grounds that the Plan Editing Rule mandates integration into existing sections and rigid paragraphs risk duplicate or stale prose when a sibling's existing plan already names part of the contract. I argued for locked verbatim paragraphs on the grounds that clause-only checklists leave implementer wording too free and let per-sibling drift back in.

Both positions have merit and they are not as far apart as the rebuttals make them sound. The right synthesis is a hybrid that names both layers explicitly:

- **Required-literal layer (verifier-enforced).** The synthesized templates pin the exact substrings the verifier checks — `owner created by issue {slug}`, `Promotion criterion: {sentence}`, and the canonical evidence path that matches the `enforced_by` value per `CANONICAL_EVIDENCE` or the relevant predicate. These substrings are non-negotiable because they are what `sibling-advisory-missing-issue-slug` / `sibling-advisory-missing-promotion-criterion` / `non-canonical-canonical-evidence` / `evidence-not-on-disk` actually scan for. Drift on any required literal is a regression.

- **Recommended-prose layer (template-as-default).** The full template paragraph I proposed is the default integration prose, but it is explicitly overridable when the sibling's existing section already contains the required literals plus their surrounding context. If the sibling's `## Findings` already states the blueprint path, target phase, and enforcement contract, the implementer integrates the missing literals into that existing prose rather than appending the full template paragraph as a duplicate block. The Plan Editing Rule requires this.

- **Drift detection (mechanical).** Whether the implementer used the full template or integrated literals into existing prose, a grep over each refreshed sibling for the required-literal set is the regression check. The synthesized brief encodes this grep as a workstream item, replacing the "verbatim template = no drift" assumption with "required literals present = no drift."

This refinement keeps Codex's anti-duplication concern intact, preserves my anti-drift concern by binding it to verifier-enforced literals rather than to paragraph identity, and respects the Plan Editing Rule's integration mandate. Both consultants should be comfortable with this hybrid; it is a synthesis path, not a forced choice between our framings.

#### Reject (still): per-classification-group commits

Codex restates the original argument unchanged: change surface is issue prose, three template shapes map to three commits, easier to review, split out a sibling only if it needs bespoke repair. My counter-arguments from the first-round rebuttal stand and Codex's restatement does not address them:

1. **Bisection cost is asymmetric.** 11 per-sibling commits cost ~11 short commits to log; one grouped commit of 10 siblings costs O(10) manual diff narrowing if a downstream regression surfaces. The per-sibling default pays the small cost up front instead of the larger cost later, and the cost only materializes if a regression actually occurs.

2. **"Easier to review" assumes the reviewer wants per-class diffs.** The actual review unit for this umbrella IS per-sibling — each sibling's refreshed plan must be checked against its own existing scope and the merged Phase Contracts surface. Per-class commits force the reviewer to do that per-sibling comparison anyway, but inside one diff rather than across `git log`.

3. **"Split if bespoke" is the wrong default.** Codex's escape hatch — split a sibling into its own commit if it needs bespoke repair — quietly assumes the implementer notices the bespoke condition before committing. The per-sibling default removes that assumption.

The change surface argument (issue prose, not runtime code) actually cuts the other way: precisely because there is no runtime safety net (no test suite that catches a wrong slot value in a sibling refresh), bisection of the documentation history is the only mechanism that pinpoints which sibling's refresh introduced a downstream issue. Per-sibling commits stand.

#### Net for synthesis (after second round)

The synthesized `plan.md` and the canonical templates in `implementation/plan.md` should:

- Drop the per-sibling default slot-value list from the execution contract; move to a clearly-labeled non-authoritative appendix or drop entirely.
- Narrow rebuttal-reset logging to the Claude reset this umbrella performs; do not record Codex-owned reset expectations inside any sibling.
- Replace per-commit byte-identity verification with per-commit diff-scope verification (primary) plus single end-of-umbrella exit-code parity of runtime gates (secondary).
- Encode the hybrid template model: required-literal layer (verifier-enforced) + recommended-prose layer (template-as-default, overridable when sibling prose already contains the literals) + mechanical grep over required literals as the drift check.
- Keep per-sibling commits as the default; per-classification-group commits remain rejected.

All other first-round acceptances (substantive-content detector, dual-literal `reason_blocking_not_owned` shape, accurate verifier-trigger phrasing, operator-facing slot-table framing, scope guardrails) stand unchanged.

## Addendum Log

- 2026-05-22: Initial independent planning position written. Anchors grounded: `.claude/docs/reference-index.md` (framework file map; merged on main with the new contracts-verify and test-contracts-verify rows), `.claude/workflow/scripts/contracts-verify.ts` (the merged Phase Contracts verifier; source of `CROSS_CHECK_MATRIX` and `CANONICAL_EVIDENCE` constants the refresh templates depend on), `.claude/skills/meta-create-blueprint/SKILL.md` and `.claude/skills/meta-update-skill-subroutines/SKILL.md` (the merged meta-skill upkeep gates the templates name), `.claude/docs/concepts.md` / `.claude/docs/llm-context.md` / `.claude/docs/framework-overview.md` (the merged docs trio defining Phase-Boundary Contract Coverage vocabulary), the umbrella's own `planning/plan.md` `## Scope` (the preserved 14-row sibling-retirement matrix). No grill mode invoked. Initial position prefers three classification-specific templates over a single uniform template, per-sibling commits over batched commits, byte-identity gate verification over exit-code parity. Did not read `codex.md` (per Standard Review Sequence step 2; Codex's position does not yet exist).
- 2026-05-22: Claude rebuttal addendum written against Codex's independent planning position. Read `planning/plan.md`, `planning/claude.md`, and `planning/codex.md`. Did not read Codex's eventual `## Rebuttal Addendum` (Codex's still pending per `codex.md`; Standard Review Sequence step 4). Accepted three Codex tightenings (substantive-content detector for the implementation refresh; dual-literal `reason_blocking_not_owned` shape with both `owner created by issue <slug>` and `Promotion criterion: <sentence>` strings per verifier behavior; accurate verifier-trigger phrasing that drops the owner-file-detection overclaim). Adopted Codex's operator-facing framing for the existing slot table without changing structure. Rejected Codex's per-classification-group commit shape on bisection grounds. Phase remains `P-draft-refresh-sibling-plans` until both consultants have substantive independent positions plus substantive rebuttal addendums; this addendum satisfies Claude's side.
- 2026-05-22: Second-round Claude rebuttal written in response to Codex's now-existing `## Rebuttal Addendum`, per operator's explicit deeper-debate request (the workflow's default is one rebuttal round; deeper rounds require explicit operator invocation). Read Codex's rebuttal addendum. Accepted two Codex pushbacks cleanly (drop speculative default slot values from the execution contract; narrow rebuttal-reset logging to the Claude reset this umbrella actually performs). Accepted Codex's pushback on byte-identity verification in part (diff-scope verification becomes the per-commit primary gate; exit-code parity of runtime gates becomes a single end-of-umbrella secondary check; per-commit stdout/stderr byte-identity dropped). Refined the verbatim-template vs required-clause fork into a hybrid (required-literal layer that verifier scans for; recommended-prose layer template-as-default overridable when sibling prose already contains the literals; mechanical grep over required literals as the drift check). Held per-sibling commit shape against Codex's restated per-classification-group preference. Net for synthesis enumerated at the end of the second-round section.
