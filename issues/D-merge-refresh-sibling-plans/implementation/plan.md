# Implementation Brief - Refresh Sibling Plans

## Inherited Intent Snapshot

**Requested change.** Inherited from the synthesized planning brief at `issues/D-merge-refresh-sibling-plans/planning/plan.md`. Execute the documentation-only refresh of all 14 sibling roots so that each sibling's `planning/plan.md` (and `planning/claude.md` for the 11 kept siblings) names the merged Phase Contracts surface (blueprint path, target phase, `enforced_by`, `blocks_at_kind`, canonical evidence path, expected `CoverageFinding.kind`s, advisory-row required literals, meta-skill upkeep gate, promotion criterion) instead of pre-merge framework prose. The 3 deferred siblings receive a canonical defer-note paragraph appended to their existing `## Addendum Log`.

**Execution outcome sought.** All 14 umbrella commits land on the umbrella branch: 1 pre-flight-baseline commit (populates the slot table inline in this brief plus records the four runtime gates' baseline exit codes), 11 per-sibling refresh commits (`refresh-sibling-plans: <slug>` each), 1 grouped defer-note commit (`refresh-sibling-plans: defer-notes`), and 1 final umbrella-summary commit (`refresh-sibling-plans: umbrella-summary` appending the summary entry to this umbrella's `planning/plan.md` `## Addendum Log`). A subsequent `tamdoma-consult-issue` invocation against any kept sibling reads a `planning/plan.md` that names the sibling's Phase Contracts row, canonical evidence path, and meta-skill upkeep gate; an invocation against any deferred sibling sees the defer note and stops before re-litigating absorption. No framework runtime artifact was touched; exit codes of the four runtime gates from the umbrella tip match the recorded baseline (modulo the pre-existing satellite-network ENOENT).

**Why this implementation matters now.** The merged Phase Contracts discipline is enforcing on `main`. Sibling planning briefs authored pre-merge contradict the merged framework reality and risk reintroducing the orphan-promise pattern Phase Contracts was created to prevent. Without this refresh, every next sibling consult pass re-authors against a stale picture of the framework.

**Constraints and exclusions.**
- No advancement of any sibling root prefix (every sibling stays at `P-draft-` or `I-draft-` regardless of how this umbrella affects its consultant files).
- No absorption of any kept-with-promotion-criteria sibling into this umbrella.
- No modifications to any sibling's `codex.md` — Codex must rewrite its own independent position in its own consult pass.
- No modifications to framework code, blueprints, hooks, skills, or docs outside `issues/`.
- No deletion of any sibling folder, including the 3 `defer` rows.
- No new top-level headings inside any sibling planning or implementation brief — integrate into existing sections per the `## Plan Editing Rule`.
- No temporary working files outside the canonical `plan.md` / `claude.md` / `codex.md` model. The slot inventory and baseline exit-code record live inline inside this brief; no `slot-worksheet.md` or `baseline-exit-codes.md` is created.
- Honor the `P-draft-decouple-verify-issues` merge-ordering precondition: that sibling's merge clears the pre-existing `test:satellite-network-blueprint` ENOENT.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The refresh is documentation-only inside `issues/`; the implementation surface is prose, not code.

**Execution trigger.** Operator approval of the synthesized implementation brief authorized execution from `I-ready-refresh-sibling-plans`. The implementation pass and independent check are complete, and the issue root is now `D-merge-refresh-sibling-plans` for merge.

## Implementation Scope

The implementation pass executes 14 commits against the `issues/` tree only:

1. **One pre-flight-baseline commit** (`refresh-sibling-plans: pre-flight-baseline`): populates the 13-column slot inventory in this brief's `### Per-Sibling Slot Inventory` table (Phase Contracts slots + 3 conditional-edit detector booleans per sibling), records the four runtime gates' baseline exit codes in the `### Baseline Exit Codes` table, and notes the result of the `git ls-files --stage -- issues` Duplicate-State Guard sanity check in this brief's `## Addendum Log`. Diff scope: this umbrella's own folder only.
2. **Eleven per-sibling refresh commits** (`refresh-sibling-plans: <slug>` each, one per kept sibling). Diff scope: that sibling's folder only.
3. **One grouped defer-note commit** (`refresh-sibling-plans: defer-notes`) covering all 3 deferred siblings. Diff scope: the 3 defer-sibling `planning/plan.md` files only.
4. **One umbrella-summary commit** (`refresh-sibling-plans: umbrella-summary`): records the four runtime gates' tip exit codes in this brief's `### Tip Exit Codes` table, asserts parity against baseline, and appends one summary entry to this umbrella's `planning/plan.md` `## Addendum Log` recording sibling-refresh counts, rebuttal-reset count, Codex-asymmetry-note count, and exit-code parity result. Diff scope: this umbrella's own folder only.

Each per-sibling commit edits:
- The sibling's `planning/plan.md` (intent block + scope + findings + decision framing + acceptance criteria + done means + addendum log, per the section-targeting rule below).
- The sibling's `planning/claude.md` (independent position materially rewritten; existing substantive `## Rebuttal Addendum` reset; one dated addendum-log entry appended).
- Conditionally, the sibling's `implementation/plan.md` and `implementation/claude.md` per the Fork C substantive-content detector (the slot inventory's `implementation_plan_substantive` and `implementation_claude_substantive` booleans control these edits).
- Conditionally, one neutral addendum-log line in the sibling's `planning/plan.md` recording Codex-rebuttal-refresh-pending status, only when the slot inventory's `planning_codex_rebuttal_substantive` boolean is `Y`.

The grouped defer-note commit edits only the `planning/plan.md` `## Addendum Log` of the 3 deferred siblings, appending the canonical defer-note paragraph (verbatim except for date) under the existing heading. No new heading; no other section touched.

## Non-Goals

- No edits to any sibling's `codex.md`.
- No edits to framework code, blueprints, hooks, skills, or docs outside `issues/`.
- No advancement of any sibling root prefix.
- No deletion of any sibling folder.
- No re-litigation of the sibling-retirement matrix classifications (Planning Fork 5 of the merged `D-merge-phase-contract-coverage` umbrella is the classification authority).
- No new top-level headings inside any sibling brief.
- No creation of temporary working files (`slot-worksheet.md`, `baseline-exit-codes.md`, etc.) outside the canonical `plan.md` / `claude.md` / `codex.md` model.

## Deliverables

### Recommended-Prose Template Layer (template-as-default, overridable)

Per the synthesized Fork B decision, the implementation pass uses these template paragraphs as the **default integration prose** for each sibling refresh. They are explicitly overridable when the sibling's existing section already contains the required literals plus surrounding context, in which case the implementer integrates the missing literals into existing prose rather than appending the template as a duplicate block. The Plan Editing Rule's integration mandate is honored before the template's wording preference.

Slot-marker convention used inside templates: `{slug}`, `{blueprint_path}`, `{target_phase}`, `{enforced_by}`, `{blocks_at_kind}`, `{canonical_evidence}`, `{promotion_criterion_sentence}`, `{coverage_finding_kind_list}`, `{meta_skill_gate}`.

**Keep-and-unblock template (single use, for `P-draft-decouple-verify-issues`):**

```
Refreshed against the merged D-merge-phase-contract-coverage Phase Contracts surface (on main via commit 5ccf8722). This sibling owns the runtime work that clears the framework's pre-existing `test:satellite-network-blueprint` ENOENT at `.claude/workflow/scripts/test-satellite-network-blueprint.ts:251` (read of `issues/satellite-network/06-integration/`). When this sibling merges, the framework's Phase Contracts row for the affected blueprint(s) at `{blueprint_path}` becomes a blocking row with `enforced_by: {enforced_by}`, `blocks_at_kind: {blocks_at_kind}`, `evidence: {canonical_evidence}`, classified against the target phase(s) `{target_phase}`. The merged `D-merge-phase-contract-coverage` umbrella's `## Rollout Notes` names this sibling as a merge-ordering dependency for a fully-green `framework:verify` on main.
```

**Keep-with-promotion-criteria template (10 uses):**

```
Refreshed against the merged D-merge-phase-contract-coverage Phase Contracts surface (on main via commit 5ccf8722). This sibling's runtime owner does not yet exist on disk. Until the runtime owner lands, the owning blueprint `{blueprint_path}` carries an advisory row for target phase `{target_phase}` with `reason_blocking_not_owned: "owner created by issue {slug}. Promotion criterion: {promotion_criterion_sentence}"`. When the runtime owner lands, the implementer of the sibling promotes the advisory row to a blocking row with `enforced_by: {enforced_by}`, `blocks_at_kind: {blocks_at_kind}`, `evidence: {canonical_evidence}`. If the sibling's runtime owner lands without the blueprint's Phase Contracts row being updated to a blocking row (or if the row is added with malformed `enforced_by` / `blocks_at_kind` / `evidence` values), `contracts:verify` fires one or more of `{coverage_finding_kind_list}` against `{blueprint_path}`. The verifier does not detect owner-file existence; promotion is an issue-contract obligation on the sibling's implementer, not an automatic verifier behavior. If the sibling's work creates a new blueprint, the `meta-create-blueprint` gate runs `bun run contracts:verify` before success. If the sibling hard-pins or phase-impacts a subroutine, `meta-update-skill-subroutines` halts with `PHASE_CONTRACT_UPDATE_REQUIRED` or `CONTRACTS_VERIFY_FAILED` if the affected blueprint's Phase Contracts row is not refreshed in the same change. Meta-skill upkeep gate for this sibling: `{meta_skill_gate}`.
```

**Defer template (3 uses, single paragraph appended to existing `## Addendum Log`, no new heading):**

```
- {YYYY-MM-DD}: Deferred per `D-merge-phase-contract-coverage` Planning Fork 5 sibling-retirement matrix. Review for absorption or independent runtime owner once the merged coverage surface clarifies where the verifier owner should live. Classification source: the now-removed `D-merge-phase-contract-coverage/implementation/sibling-retirement-matrix.md` (folder removed by main commit `97d0840a`; matrix content preserved in the refresh-sibling-plans umbrella's planning brief `## Scope` prior to its own merge cleanup, and recoverable from main's git history at commit `97d0840a`'s parent).
```

### Required-Literal Layer (verifier-enforced, non-negotiable)

Regardless of whether the implementer used the full template paragraph or integrated literals into existing prose, the following substrings must be present in each refreshed sibling. Drift on any required literal is a regression flagged in `## Review Addendum`. Required-literal grep is case-sensitive — the verifier's `sibling-advisory-missing-issue-slug` check at `.claude/workflow/scripts/contracts-verify.ts` scans for an exact-case substring, so a drift like `owner created by Issue <slug>` (capital I) silently passes a default-case prose review and fails the live verifier on the next `contracts:verify` run.

For the 10 keep-with-promotion-criteria siblings:
- `owner created by issue {slug}` (verbatim, with `{slug}` replaced by the sibling's actual slug). Verifier finding if absent: `sibling-advisory-missing-issue-slug`.
- `Promotion criterion:` (verbatim literal label; the criterion sentence follows). Verifier finding if absent: `sibling-advisory-missing-promotion-criterion`.
- The canonical evidence path matching `enforced_by` per `CANONICAL_EVIDENCE` (for `handoff-schema` / `deterministic-deliverable-verification`) or per the relevant `CROSS_CHECK_MATRIX` predicate (for `hook` / `skill-gate-script` / `test-verify` / `framework-verify`). Verifier finding on mismatch: `non-canonical-canonical-evidence` or `evidence-not-on-disk` or `evidence-predicate-fail`.
- The exact `enforced_by` enum value from `EnforcedBy = handoff-schema | hook | deterministic-deliverable-verification | skill-gate-script | test-verify | framework-verify`.
- The exact `blocks_at_kind` enum value from `BlocksAtKind = phase | checkpoint | hook | verification-phase | skill-gate-script | framework-verify-script`.
- The meta-skill upkeep gate name (`meta-create-blueprint` if the sibling adds a blueprint; `meta-update-skill-subroutines` if it hard-pins a subroutine that touches a phase).

For the keep-and-unblock sibling (`P-draft-decouple-verify-issues`):
- The blueprint path(s) under `.claude/workspaces/*/blueprints/`.
- The exact `enforced_by` and `blocks_at_kind` values.
- The canonical evidence path matching the enforcement.
- An explicit statement that this sibling's merge clears the pre-existing `test:satellite-network-blueprint` ENOENT for the framework as a whole.

For the 3 defer siblings:
- The defer-note paragraph opening `Deferred per \`D-merge-phase-contract-coverage\` Planning Fork 5 sibling-retirement matrix` (the literal substring acts as the grep anchor for the drift check).

### Slot-Population Source of Truth (no speculative defaults)

The synthesized planning brief explicitly dropped Claude's per-sibling default `enforced_by` / blueprint-family guesses from the execution contract. The implementer derives every slot value against the live framework surface, in this order, per sibling, during the pre-flight-baseline commit:

1. Read the sibling's `planning/plan.md` to learn the sibling's intended runtime owner path, target blueprint, and target phase name(s).
2. Locate the owning blueprint under `.claude/workspaces/*/blueprints/` and read its frontmatter `phases:` list to confirm the target phase exists in the blueprint.
3. Determine `enforced_by` by reasoning about which enforcement mechanism the sibling's runtime owner uses (typed handoff field → `handoff-schema`; deterministic deliverable check → `deterministic-deliverable-verification`; hook validator → `hook`; skill-gate script → `skill-gate-script`; test → `test-verify`; framework-level verify → `framework-verify`).
4. Determine `blocks_at_kind` against `CROSS_CHECK_MATRIX` in `.claude/workflow/scripts/contracts-verify.ts` — the matrix dictates which `blocks_at_kind` values are valid for each `enforced_by`. Choosing an invalid pairing raises `enforced-by-mismatch`.
5. Determine the canonical evidence path: `CANONICAL_EVIDENCE` map for `handoff-schema` (`.claude/hooks/validation/validate-handoff-schema.ts`) and `deterministic-deliverable-verification` (`.claude/workflow/orchestrator/verification.md`); the relevant `CROSS_CHECK_MATRIX` predicate path for the other four `enforced_by` values. For `framework-verify` siblings, additionally confirm the evidence path is collected by `collectFrameworkVerifyEvidence` from the actual `framework:verify` invocation chain.
6. Determine the subset of `CoverageFinding.kind` values that fire if the row is missing or malformed, against the chosen `enforced_by` + `blocks_at_kind` pairing.
7. Compose the one-sentence promotion criterion that flips the row from advisory to blocking when the runtime owner lands.
8. Inspect the sibling's `planning/codex.md` `## Rebuttal Addendum` and record whether it carries substantive content (anything other than `Pending ...`, `To be written from ...`, or `Placeholder file created ...`) as the `planning_codex_rebuttal_substantive` boolean.
9. Inspect the sibling's `implementation/plan.md` against the Fork C detector (non-placeholder implementation scope, deliverables, findings, checklist items, or acceptance criteria that would mislead the next implementation consultant; inherited intent boilerplate alone is not substantive) and record the result as the `implementation_plan_substantive` boolean.
10. Inspect the sibling's `implementation/claude.md` against the same substantive-content detector and record the result as the `implementation_claude_substantive` boolean.

If any slot value remains ambiguous after reading the live surface, mark the cell `ESCALATE: <one-sentence question>` and continue with the next sibling. The implementer presents any `ESCALATE:` rows to the operator before staging the pre-flight-baseline commit; unambiguous rows do not require per-row operator approval, but any `ESCALATE:` row must be operator-answered before the pre-flight commit lands. Do not invent values.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

1. **Sibling planning briefs may be too sparse to slot-fill mechanically.** Several sibling roots may currently carry placeholder-only `planning/plan.md` content without a clear target blueprint or phase name. Mitigation: the implementer marks the affected cell `ESCALATE:` and presents it to the operator before the pre-flight-baseline commit lands; slot values are not invented. Worst case: a sibling's refresh is deferred to a follow-up issue and recorded in this umbrella's `## Addendum Log`.

2. **`CROSS_CHECK_MATRIX` pairing constraints may invalidate a sibling's intended enforcement.** For example, an intended `handoff-schema` enforcement at `phase` blocks-at-kind violates the matrix (`handoff-schema` must block at `hook`). Mitigation: the implementer cross-references each sibling's intended enforcement against the matrix during slot derivation; mismatches force the sibling's planning brief to adjust before the refresh commit, recorded in the slot inventory's `ESCALATE:` lane.

3. **`framework-verify` evidence predicate requires `collectFrameworkVerifyEvidence` collection.** Siblings whose runtime owner enforces via `framework-verify` cannot point at an arbitrary path — they must point at a path that the live `framework-verify` runner actually invokes. Mitigation: for any sibling with `enforced_by: framework-verify`, the slot-derivation step 5 reads the actual `framework-verify` invocation chain from `package.json` and the `framework:verify` runner source before slot-populating.

4. **Required-literal grep must be case-sensitive.** The verifier scans for exact-case substrings; a drift like `owner created by Issue <slug>` (capital I) silently passes a default-case prose review but fails the live verifier. Mitigation: the per-commit gate uses `rg -F` (Bash) or `Select-String -SimpleMatch -CaseSensitive` (PowerShell) one-liners; case-sensitive matching is the default, not the option.

5. **Materially-rewriting Claude's independent position resets Claude's rebuttal but not Codex's.** The umbrella does not touch `codex.md`. Per the synthesized Fork D decision, the implementer reads the slot inventory's `planning_codex_rebuttal_substantive` boolean and only adds a neutral "Codex-owned rebuttal refresh pending in a future Codex pass" note to the sibling's `planning/plan.md` `## Addendum Log` when that boolean is `Y`. Siblings with `N` receive no boilerplate. This avoids the umbrella making blanket state claims about a file it does not modify.

6. **Per-sibling wording drift in the recommended-prose layer.** Even with the locked template paragraphs, the implementer may shape sentences per sibling. Mitigation: the verifier-enforced required-literal layer plus the case-sensitive grep gate is the actual drift check. Cosmetic prose drift outside the literals is acceptable.

7. **Mid-loop scope drift.** During an 11-step inner loop the implementer may notice a sibling's planning brief contains a verifier-language correction unrelated to the Phase Contracts refresh (e.g., a docstring typo or a stale path). The global scope rule prohibits collateral improvements; the implementer must not "fix while you're there." Mitigation: any non-refresh observation is recorded in this umbrella's `## Addendum Log` as a follow-up note, not committed into the refresh.

8. **The exit-code parity end-of-umbrella check can hide a real regression** if both before-state and after-state share the same pre-existing failure (the `test:satellite-network-blueprint` ENOENT) and a separate regression also surfaces as the same exit code. Mitigation: the per-commit primary gate is diff-scope, not exit-code, so any unexpected file touched by a sibling refresh commit is caught before the runtime gate is run.

9. **The merged `D-merge-phase-contract-coverage` cleanup commit `97d0840a` removed the source matrix.** This umbrella's `planning/plan.md` `## Scope` is the canonical preserved record of those 14 rows. If this umbrella's own folder is later removed by a similar cleanup, the matrix content disappears from the framework outside of git history. Mitigation: the defer-note canonical text references both the umbrella's preserved `## Scope` and git history at `97d0840a`'s parent so the reference survives umbrella cleanup. The defer-note canonical text is locked at synthesis and must not be edited during the per-sibling refresh.

## Ordered Execution Structure

### Pre-flight-Baseline Commit (one commit, before any sibling commit)

This single commit populates the slot inventory and baseline exit codes inline in this brief. Diff scope: this umbrella's `implementation/plan.md` (and `## Addendum Log` of this brief) only. Steps in order:

- [ ] Run `git ls-files --stage -- issues` and confirm:
  - [ ] This umbrella appears under exactly one canonical root.
  - [ ] No same-slug duplicate root exists for any of the 14 siblings under `issues/`.
  - [ ] No staged rename intermediate state remains from earlier umbrella phase advancements.
- [ ] If any drift surfaces, halt the umbrella for Duplicate-State Guard reconciliation per the skill's `## Duplicate-State Guard`.
- [ ] Run the four runtime gates from the umbrella branch's parent commit and record each gate's exit code into the `### Baseline Exit Codes` table below:
  - [ ] `bun run hooks:typecheck`
  - [ ] `bun run contracts:verify`
  - [ ] `bun .claude/hooks/tests/test-contracts-verify.ts`
  - [ ] `bun run framework:verify` (expected non-zero unless `P-draft-decouple-verify-issues` already merged).
- [ ] For each of the 11 kept siblings, execute the 10-step slot-derivation source-of-truth pass (`## Deliverables` `### Slot-Population Source of Truth` steps 1-10), filling every cell of the `### Per-Sibling Slot Inventory` table below. Mark ambiguous cells `ESCALATE: <one-sentence question>` and continue.
- [ ] After all 11 rows are filled, present any `ESCALATE:` rows to the operator. Operator-answered values replace `ESCALATE:` cells.
- [ ] Stage and commit with message `refresh-sibling-plans: pre-flight-baseline` plus a one-line summary (example: `populated 11-row slot inventory; recorded baseline exit codes; Duplicate-State Guard clean`).
- [ ] Per-commit verification gate:
  - [ ] `git --no-pager diff -- issues/D-merge-refresh-sibling-plans/` shows changes only under this umbrella's folder.
  - [ ] No change touches any sibling folder.
  - [ ] No change advances any sibling root prefix.
  - [ ] No `slot-worksheet.md`, `baseline-exit-codes.md`, or other non-canonical file is staged.

### Baseline Exit Codes (filled by the pre-flight-baseline commit)

| gate | exit code | tail summary |
|------|-----------|--------------|
| `bun run hooks:typecheck` | 0 | TypeScript hook typecheck passed after local `bun install`; dependencies were already declared in `package.json`. |
| `bun run contracts:verify` | 0 | `contracts: ok`; existing backlink-portfolio `outputs_written` warnings remain non-blocking. |
| `bun .claude/hooks/tests/test-contracts-verify.ts` | 0 | 26 contract-verifier fixture assertions passed. |
| `bun run framework:verify` | 1 | Expected pre-existing `test:satellite-network-blueprint` ENOENT at `issues/satellite-network/06-integration`; this is the merge-ordering dependency cleared by `P-draft-decouple-verify-issues`. |

### Tip Exit Codes (filled by the umbrella-summary commit)

| gate | exit code | parity vs baseline |
|------|-----------|--------------------|
| `bun run hooks:typecheck` | 0 | identical to baseline |
| `bun run contracts:verify` | 0 | identical to baseline |
| `bun .claude/hooks/tests/test-contracts-verify.ts` | 0 | identical to baseline |
| `bun run framework:verify` | 1 | identical to baseline; same pre-existing `test:satellite-network-blueprint` ENOENT |

### Per-Sibling Slot Inventory (operator-facing; populated by the pre-flight-baseline commit)

The 13 columns are: slug, template class, the 8 Phase Contracts slots, and 3 conditional-edit detector booleans (`pc_reb` = `planning_codex_rebuttal_substantive`, `imp_p` = `implementation_plan_substantive`, `imp_c` = `implementation_claude_substantive`).

| slug | template | blueprint_path | target_phase | enforced_by | blocks_at_kind | canonical_evidence | promotion_criterion_sentence | coverage_finding_kind_list | meta_skill_gate | pc_reb | imp_p | imp_c |
|------|----------|----------------|--------------|-------------|----------------|--------------------|------------------------------|----------------------------|-----------------|--------|-------|-------|
| `P-draft-decouple-verify-issues` | keep-and-unblock | `.claude/workspaces/seo/blueprints/satellite-network.md` | `framework:verify` satellite-network blueprint fixture lane | framework-verify | framework-verify-script | `.claude/workflow/scripts/test-satellite-network-blueprint.ts` | n/a | evidence-not-on-disk, evidence-predicate-fail, non-canonical-canonical-evidence | meta-update-skill-subroutines | N | Y | N |
| `P-draft-canonical-business-sections` | keep-with-promotion-criteria | `.claude/workspaces/website/blueprints/local-business-website.md` | `development-component-build` / `composition-maps` | skill-gate-script | skill-gate-script | `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` | Runtime owner lands when the Local-Business Coverage Contract and canonical section validator tests are wired into the component/composition gates. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-update-skill-subroutines | N | Y | N |
| `P-draft-canonical-geo-source` | keep-with-promotion-criteria | `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` | `composition-maps` / `development-data-extraction` | skill-gate-script | skill-gate-script | `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` | Runtime owner lands when `dataSource` validation, derived-dataset generation, and writer-side canonical-source refusal are implemented and covered by the build/composition verification lane. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-update-skill-subroutines | N | Y | N |
| `P-draft-design-system-motion` | keep-with-promotion-criteria | `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` | design-system and downstream build phases | skill-gate-script | skill-gate-script | `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` | Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-update-skill-subroutines | N | N | N |
| `P-draft-handoff-constraint-propagation` | keep-with-promotion-criteria | `.claude/workspaces/global/blueprints/_template.md` | all downstream handoff-consuming phases | handoff-schema | hook | `.claude/hooks/validation/validate-handoff-schema.ts` | Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, non-canonical-canonical-evidence, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-create-blueprint; meta-update-skill-subroutines | N | N | N |
| `P-draft-image-prop-wiring` | keep-with-promotion-criteria | `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md` | `development-page-assembly` / `per-site-build` | skill-gate-script | skill-gate-script | `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` | Runtime owner lands when image-bearing section wiring, asset staging, and missing-source HALTs are implemented for every website-producing blueprint. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-update-skill-subroutines | N | N | N |
| `P-draft-nav-rendering-layer` | keep-with-promotion-criteria | `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` | `development-render-verify` | test-verify | verification-phase | `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` | Runtime owner lands when the typed header/mobile-nav renderer and `nav-render-coverage` verifier are wired into every website-development blueprint. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-update-skill-subroutines | N | Y | N |
| `P-draft-orchestrator-resume-contract` | keep-with-promotion-criteria | `.claude/workspaces/global/blueprints/_template.md` | resumed phase startup / compact boundary | hook | hook | `.claude/hooks/validation/validate-orchestrator-work.ts` | Runtime owner lands when resume-state persistence and compact-boundary validation are wired into the orchestrator hook path. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-create-blueprint; meta-update-skill-subroutines | N | N | N |
| `P-draft-parallel-execution-mandate` | keep-with-promotion-criteria | `.claude/workspaces/global/blueprints/_template.md` plus every blueprint hard-pinning a parallelizable skill | parallelizable skill spawn handoff | hook | hook | `.claude/hooks/validation/validate-parallel-execution.ts` | Runtime owner lands when non-batch partitions are refused for `unit_execution.batching` skills and the explicit override surface is audited. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-update-skill-subroutines | N | Y | N |
| `P-draft-section-markdown-piping` | keep-with-promotion-criteria | `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` | `development-render-verify` / build validation | skill-gate-script | skill-gate-script | `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` | Runtime owner lands when markdown-typed fields pipe through the renderer and the built-HTML markdown-leak gate is wired into the build verification lane. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-update-skill-subroutines | N | N | N |
| `P-draft-section-shape-alignment` | keep-with-promotion-criteria | `.claude/workspaces/global/blueprints/_template.md` plus every writer-to-component blueprint | writer-to-component build verification | framework-verify | framework-verify-script | `.claude/hooks/scripts/scan-section-shape-alignment.ts` | Runtime owner lands when the section-shape scanner is wired into `framework:verify` and every writer-to-component blueprint inherits the shared shape contract. | unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion | meta-create-blueprint; meta-update-skill-subroutines | N | N | N |

Defer siblings (`P-draft-meta-verification-coverage`, `P-draft-mockup-content-coverage`, `P-draft-render-image-coverage`) do not appear in this table; they are handled by the grouped defer-note commit.

### Section-Targeting Rule (applies to every kept-sibling refresh)

The refresh integrates into the sibling's existing sections per the `## Plan Editing Rule`. No new top-level heading is introduced. Concrete targeting:

- **`## User Intent Snapshot`** (or the sibling's equivalent intent block): integrate one sentence at the end of `Why this matters now` (or the equivalent field) recording the merged Phase Contracts dependency. If the existing field already names the dependency in pre-merge language, replace the contradicting prose inline.
- **`## Scope`**: integrate one bullet naming the owning blueprint path and the Phase Contracts row classification (advisory now, blocking after the runtime owner lands).
- **`## Findings`** (or the sibling's equivalent): integrate the template paragraph into existing findings prose if the section does not already carry the contract claim. If it already carries part of the claim in pre-merge language, integrate the required literals into the existing prose rather than appending the full template as a duplicate.
- **`## Decision Framing`** (or the sibling's equivalent): integrate one Fork entry (or augment an existing one) recording that the choice of `enforced_by` value is constrained by `CROSS_CHECK_MATRIX`, not a free decision.
- **`## Acceptance Criteria`** and **`## Done Means`**: integrate one bullet each binding success to passing `contracts:verify` with the new Phase Contracts row in place (blocking for keep-and-unblock; advisory now plus blocking after promotion for keep-with-promotion-criteria).
- **`## Addendum Log`**: append one dated entry recording the refresh, the section list above, and (if applicable) the Claude-rebuttal-reset note.

Inline replacement of contradicting prose is preferred over append-around; contradicting prose left in place would mislead the next consultant. Append-around is used only when the existing section carries no contradicting prose.

### Per-Sibling Refresh Loop (11 commits, one per kept sibling)

Execute the kept-sibling commits in this order: `P-draft-decouple-verify-issues` first (the keep-and-unblock sibling, which validates the per-commit gate's mechanics on the simplest case), then the 10 keep-with-promotion-criteria siblings alphabetically by slug.

Per sibling, execute the strict 7-step inner loop in this exact order:

1. **Read pass.** Read `issues/<slug>/planning/plan.md` and `issues/<slug>/planning/claude.md` in full. Re-confirm the slot inventory's `planning_codex_rebuttal_substantive` boolean against the live `issues/<slug>/planning/codex.md` `## Rebuttal Addendum` (read-only). The read precedes the slot lookup so the implementer has sibling context when reasoning about any cell.
2. **Slot lookup.** Confirm the sibling's row in `### Per-Sibling Slot Inventory` has no `TBD` and no unanswered `ESCALATE:` marker. If either remains, halt the umbrella and escalate to the operator. The slot lookup precedes any file mutation so an unresolved ambiguity always halts before damage.
3. **Plan edit.** Apply the section-targeting rule to `issues/<slug>/planning/plan.md`:
   - Integrate into `## User Intent Snapshot` `Why this matters now` field (or sibling's equivalent intent block).
   - Integrate into `## Scope` (one bullet naming the owning blueprint path and the row classification).
   - Integrate into `## Findings` (template paragraph or inline literal integration depending on existing prose).
   - Integrate into `## Decision Framing` (one Fork entry recording the matrix-constrained `enforced_by` choice).
   - Integrate into `## Acceptance Criteria` (one bullet binding success to `contracts:verify` with the row in place).
   - Integrate into `## Done Means` (one bullet matching the acceptance criterion).
   - Append one dated entry to `## Addendum Log` recording the refresh and the touched-section list.
4. **Claude position rewrite.** Apply the rewrite to `issues/<slug>/planning/claude.md`:
   - Materially rewrite `# Position`, `# Recommended Direction`, `# Risks`, `# Simpler Alternative`, `# Checklist`.
   - Reset `## Rebuttal Addendum` to `Pending independent planning position rebuttal — reset by Refresh Sibling Plans umbrella refresh pass.` (verbatim).
   - Append one dated entry to `## Addendum Log` recording the refresh and the rebuttal reset.
5. **Codex-asymmetry conditional.** If the slot inventory's `planning_codex_rebuttal_substantive` boolean is `Y`, append exactly one neutral line to `issues/<slug>/planning/plan.md` `## Addendum Log`: `Codex-owned rebuttal refresh pending in a future Codex pass — Codex rebuttal currently references pre-refresh Claude prose.` Otherwise skip.
6. **Implementation-phase conditional (Fork C detector).** Read the slot inventory's `implementation_plan_substantive` and `implementation_claude_substantive` booleans:
   - If `implementation_plan_substantive` is `Y`: apply the section-targeting rule to `issues/<slug>/implementation/plan.md`.
   - If `implementation_claude_substantive` is `Y`: materially rewrite `issues/<slug>/implementation/claude.md` with the same rebuttal-reset rule as step 4.
   - If either boolean is `N`: leave that file alone.
7. **Per-commit verification gate.** Run all sub-checks; commit on green, halt on red and emit a diff for operator review:
   - `git --no-pager diff -- issues/<slug>/` shows changes only under that sibling's folder.
   - No staged change touches `issues/<slug>/planning/codex.md` or `issues/<slug>/implementation/codex.md`.
   - No staged rename changes the sibling root prefix.
   - Case-sensitive grep on `issues/<slug>/planning/plan.md` for each required literal from this sibling's template returns at least one match per literal. Bash one-liner: `for needle in "${required[@]}"; do rg -F "$needle" issues/<slug>/planning/plan.md issues/<slug>/planning/claude.md || { echo "MISSING LITERAL: $needle"; exit 1; }; done`. PowerShell equivalent: `Select-String -SimpleMatch -CaseSensitive -Pattern $needle -Quiet`.
   - Case-sensitive grep on `issues/<slug>/planning/claude.md` for the same required-literal set returns at least one match per literal.
- Stage and commit with message `refresh-sibling-plans: <slug>` plus one-line section summary (example: `intent + scope + findings + decision framing + acceptance + done means refreshed; Claude position rewritten; rebuttal reset; Codex-asymmetry note added`).

The step order is normative: read precedes slot lookup; slot lookup precedes any file mutation; the per-commit gate is the last step inside each iteration. Implementations that mutate files before confirming slot completeness write prose that has to be reverted when the operator later corrects the slot value.

### Grouped Defer-Note Commit (1 commit, covers 3 deferred siblings)

For each of `P-draft-meta-verification-coverage`, `P-draft-mockup-content-coverage`, `P-draft-render-image-coverage`:

- [ ] Read `issues/<slug>/planning/plan.md` to confirm `## Addendum Log` exists.
- [ ] Append the canonical defer-note paragraph (verbatim except for `{YYYY-MM-DD}` replaced by today's date in ISO format) under the existing `## Addendum Log`. No new heading; no other section touched.

After all 3 defer-note appends:
- [ ] Run the per-commit verification gate:
  - [ ] `git --no-pager diff -- issues/` shows changes only under the 3 defer-sibling `planning/plan.md` addendum logs.
  - [ ] No `codex.md` touched.
  - [ ] No root prefix changed.
  - [ ] Case-sensitive grep each of the 3 defer-sibling `planning/plan.md` files for the literal `Deferred per \`D-merge-phase-contract-coverage\` Planning Fork 5 sibling-retirement matrix` — present in all three.
- [ ] Stage and commit all 3 file changes with message `refresh-sibling-plans: defer-notes` and a one-line summary naming the 3 affected siblings.

### Umbrella-Summary Commit (1 commit, after all per-sibling and defer-note commits land)

- [ ] Re-run the four runtime gates from the umbrella tip and record exit codes into the `### Tip Exit Codes` table above.
- [ ] Compare each tip exit code against the baseline; mark each row `identical to baseline` or `regressed at commit <sha>` in the parity column.
- [ ] If any exit code regressed, halt the umbrella, identify the offending commit via `git bisect run` (per-sibling commits are bisection-friendly; the grouped defer-note commit is a unit), and produce a repair patch before re-running parity.
- [ ] Confirm exactly 14 commits with the `refresh-sibling-plans:` prefix on the umbrella branch (1 pre-flight-baseline + 11 per-sibling + 1 grouped defer-note + 1 umbrella-summary).
- [ ] Confirm no sibling root prefix advanced across the umbrella tip.
- [ ] Confirm no `codex.md` changed across the umbrella tip (`git --no-pager log --name-only ^<parent>..HEAD -- '**/codex.md'` returns empty).
- [ ] Confirm no file outside `issues/` changed across the umbrella tip.
- [ ] Append one summary entry to `issues/D-merge-refresh-sibling-plans/planning/plan.md` `## Addendum Log` recording: total kept siblings refreshed (11), total defer-note siblings touched (3), rebuttal resets performed (one per kept sibling whose existing rebuttal carried substantive content), Codex-asymmetry notes added (count = N siblings with substantive Codex rebuttal on disk), exit-code parity result (`identical to baseline` or `regressed at commit <sha>`).
- [ ] Stage and commit with message `refresh-sibling-plans: umbrella-summary` plus a one-line summary. Diff scope: this umbrella's own folder (implementation tip-exit-codes table edit plus the planning summary entry).

## Review Addendum

- Last review date: 2026-05-22
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: D-merge-refresh-sibling-plans
- Summary: Independent check found no contract findings. The implementation is documentation-only under `issues/`, preserves sibling root and `codex.md` boundaries, carries the required Phase Contracts literals/defer notes, and matches the recorded verification baseline.

### Fix Checklist
- [x] No required fixes from this review pass.
  - [x] Confirmed 14 `refresh-sibling-plans:` commits from base `fea9d270`.
  - [x] Confirmed no committed file outside `issues/` changed across `fea9d270..HEAD`.
  - [x] Confirmed no refreshed/deferred sibling `codex.md` changed.
  - [x] Confirmed required kept-sibling literals and deferred-sibling defer notes are present case-sensitively.
  - [x] Confirmed runtime-gate parity: `hooks:typecheck` 0, `contracts:verify` 0, `test-contracts-verify` 0, `framework:verify` 1 for the same pre-existing satellite-network ENOENT.

## Regression Checklist

- [x] No framework code under `.claude/` modified.
- [x] No blueprint file under `.claude/workspaces/*/blueprints/` modified.
- [x] No hook under `.claude/hooks/` modified.
- [x] No skill under `.claude/skills/` modified.
- [x] No doc under `.claude/docs/` modified.
- [x] No sibling `codex.md` modified (planning or implementation).
- [x] No sibling root prefix changed.
- [x] No sibling folder deleted.
- [x] Exactly 14 commits on the umbrella branch with the `refresh-sibling-plans:` prefix: 1 pre-flight-baseline + 11 per-sibling + 1 grouped defer-note + 1 umbrella-summary.
- [x] Each per-sibling commit uses the convention `refresh-sibling-plans: <slug>`.
- [x] The defer-note commit uses the convention `refresh-sibling-plans: defer-notes`.
- [x] The pre-flight and umbrella-summary commits use their reserved names exactly.
- [x] No temporary working files (`slot-worksheet.md`, `baseline-exit-codes.md`, etc.) created or left behind anywhere on the umbrella branch.
- [x] Required-literal grep over each refreshed sibling passes case-sensitively: `owner created by issue <slug>` (10 keep-with-promotion-criteria siblings), `Promotion criterion:` (10 siblings), canonical evidence path matching the row's `enforced_by` (all 11 kept siblings), meta-skill gate name (all 11 kept siblings).
- [x] Defer-note literal `Deferred per \`D-merge-phase-contract-coverage\` Planning Fork 5 sibling-retirement matrix` present in all 3 deferred siblings.
- [x] Exit-code parity of the four runtime gates against baseline.
- [x] Codex-asymmetry notes appear only in siblings whose `planning/codex.md` carries a substantive `## Rebuttal Addendum`.

## Rollout Notes

- This umbrella is documentation-only inside `issues/`. There is no runtime rollout, no feature flag, no migration. The eventual merge of the umbrella branch into `main` (after `C-ready` → optional `C-fix` → `D-merge` lifecycle steps complete) is the rollout endpoint, not the implementation phase's deliverable.
- Sibling root prefix changes are explicitly out of scope. The next person to invoke `tamdoma-consult-issue` against any kept sibling will encounter Claude's reset `## Rebuttal Addendum` and must run a fresh rebuttal round before that sibling can advance to `P-synth`.
- The 3 deferred siblings stay at `P-draft` with their defer note recorded; a future operator decision triggers their review for absorption or independent ownership.
- The umbrella's own cleanup at merge time should preserve `planning/plan.md` `## Scope` (the 14-row sibling-retirement matrix) until the matrix is no longer needed by any downstream consult pass. If the umbrella folder itself is removed post-merge (following the `D-merge-phase-contract-coverage` precedent at commit `97d0840a`), the matrix remains recoverable from git history at the parent of the cleanup commit, per the defer-note's git-history reference.

## Done Means

- All 14 refresh commits land on the umbrella branch: pre-flight-baseline + 11 per-sibling + 1 grouped defer-note + umbrella-summary.
- A subsequent `tamdoma-consult-issue` invocation against any kept sibling reads a `planning/plan.md` that already names the sibling's Phase Contracts row, canonical evidence path, and meta-skill upkeep gate.
- A subsequent `tamdoma-consult-issue` invocation against any deferred sibling sees the defer note and stops before re-litigating absorption.
- Tip exit codes of `bun run hooks:typecheck`, `bun run contracts:verify`, `bun .claude/hooks/tests/test-contracts-verify.ts`, and `bun run framework:verify` match the recorded baseline (modulo the documented pre-existing satellite-network ENOENT, which is conditional on `P-draft-decouple-verify-issues` merge ordering).
- No framework runtime artifact was touched.
- No sibling `codex.md` was touched.
- No sibling root prefix advanced.
- No temporary working files exist anywhere on the umbrella branch tip.

## Addendum Log

- 2026-05-22: Second-opinion `tamdoma-check-issue` pass by Claude Opus 4.7 (1M context) against the same `refresh-sibling-plans:` range (`fea9d270..51982053`, 14 commits) plus the trailing state-sync commit `d83b1945`. Confirms the Codex check-issue pass with no new findings: no file outside `issues/` modified, no sibling `codex.md` modified, no sibling root prefix advanced, no `slot-worksheet.md` / `baseline-exit-codes.md` artifact left behind, per-commit diff scope respected for every commit, required literals present in `planning/plan.md` and `planning/claude.md` for all 10 keep-with-promotion-criteria siblings, keep-and-unblock literals present in `P-draft-decouple-verify-issues`, defer-note literal present in all 3 deferred siblings, and runtime-gate exit codes re-verified live at the umbrella tip (`hooks:typecheck` 0, `contracts:verify` 0, `test-contracts-verify` 0, `framework:verify` 1 for the same pre-existing satellite-network ENOENT). Observation only, not a finding: the working tree carries an unstaged CRLF normalization noise diff on `.claude/hooks/tests/context-loading-coverage.md` from prior session activity unrelated to this umbrella; recommend the operator drop it before the merge step.
- 2026-05-22: Codex check-issue review completed with no findings. Checker LLM: Codex (GPT-5). Root advanced from `C-ready-refresh-sibling-plans` to `D-merge-refresh-sibling-plans`; active review addendum refreshed into the required review format. Verification rerun matched the recorded baseline: `hooks:typecheck` 0, `contracts:verify` 0 with existing backlink-portfolio warnings, `test-contracts-verify` 0, and `framework:verify` 1 for the same pre-existing satellite-network ENOENT.
- 2026-05-22: Umbrella-summary pass recorded tip exit-code parity: hooks:typecheck 0, contracts:verify 0, test-contracts-verify 0, framework:verify 1 with the same pre-existing satellite-network ENOENT. Confirmed 13 refresh-sibling-plans commits before this summary commit; this commit brings the prefix count to 14. No sibling root prefix advanced, no sibling `codex.md` changed, and no file outside `issues/` changed across the umbrella range.
- 2026-05-22: Implementation completed with QA pass. Root advanced from `I-ready-refresh-sibling-plans` to `C-ready-refresh-sibling-plans` after the QA reviewer found no open findings and the final invariant sweep confirmed 14 refresh commits, required literals, defer-note literals, exit-code parity, and no sibling root-prefix or `codex.md` drift. Next durable step: run `tamdoma-check-issue` against `issues/C-ready-refresh-sibling-plans`.
- 2026-05-22: Pre-flight baseline populated by implementation pass. Slot inventory resolved with no `ESCALATE:` rows; Duplicate-State Guard sanity check used filesystem plus `git ls-files --stage -- issues` and found one canonical umbrella root (`issues/I-ready-refresh-sibling-plans`) with no same-slug duplicate folder. Baseline gates recorded above: hooks:typecheck 0, contracts:verify 0, test-contracts-verify 0, framework:verify 1 for the expected satellite-network ENOENT.
- 2026-05-22: Implementation brief scaffold created during issue creation. All substantive sections pending planning synthesis.
- 2026-05-22: Implementation plan migration. Operator approved the synthesized planning brief; root advanced from `P-synth-refresh-sibling-plans` to `I-draft-refresh-sibling-plans`. Migrated this brief from scaffold into execution-shaped form using only the locked planning-synthesis decisions: hybrid template model (required-literal layer + recommended-prose template-as-default, overridable per Plan Editing Rule); per-sibling refresh loop for 11 kept siblings + grouped defer-note commit for 3 deferred siblings; section-targeting rule for refresh integration; substantive-only implementation refresh detector (Codex's wording); inspection-conditional Codex-asymmetry notes; diff-scope primary per-commit verification + exit-code parity end-of-umbrella secondary check; no speculative default slot values (slot table contains TBD until populated against live blueprint + CROSS_CHECK_MATRIX). Next durable step: write Claude's initial independent implementation position against this brief.
- 2026-05-22: Implementation synthesis pass. Both consultant positions plus both owned rebuttal addendums evaluated. Convergence on the spine confirmed (documentation-only inside `issues/`, hybrid template model, no speculative defaults, per-sibling commits + grouped defer-note, diff-scope primary gate + exit-code parity secondary gate). One real fork resolved on host-codebase-fit grounds: Codex wins the working-files question (Tamdoma's canonical file model lists exactly `plan.md` / `claude.md` / `codex.md`; no `slot-worksheet.md` or `baseline-exit-codes.md` created) — the slot inventory and baseline-exit-codes table live inline in this brief. Claude's concrete safety mechanisms folded: strict 7-step per-sibling inner loop ordering (read → slot lookup → plan edit → claude rewrite → codex-asymmetry conditional → implementation-phase conditional → per-commit gate); case-sensitive grep mechanization with explicit Bash/PowerShell one-liners; `git ls-files --stage -- issues` Duplicate-State Guard sanity check folded into the Pre-flight-Baseline commit. Codex's wording precision folded: `## Done Means` strips "merged into main" (moved to `## Rollout Notes` as the eventual lifecycle endpoint); the umbrella's bookkeeping gets its own named commit (`refresh-sibling-plans: umbrella-summary`). Commit count finalized at 14: 1 pre-flight-baseline + 11 per-sibling + 1 grouped defer-note + 1 umbrella-summary. Slot inventory expanded from 10 columns to 13 columns (added `planning_codex_rebuttal_substantive`, `implementation_plan_substantive`, `implementation_claude_substantive` boolean detectors per sibling). Pre-flight-baseline commit's diff scope reserved to this umbrella's own folder; per-sibling commits' diff scope reserved to that sibling's folder; defer-note commit's diff scope reserved to the 3 defer-sibling addendum logs; umbrella-summary commit's diff scope reserved to this umbrella's own folder. Next durable step: operator approval of this synthesized implementation brief, which advances the umbrella from `I-synth-refresh-sibling-plans` to `I-ready-refresh-sibling-plans`.
- 2026-05-22: Operator approved the synthesized implementation brief. Root advanced from `I-synth-refresh-sibling-plans` to `I-ready-refresh-sibling-plans`. In-brief path references updated from the I-synth root to the I-ready root; historical addendum-log narratives preserved as written. Duplicate-State Guard sanity check at advancement: `git ls-files --stage -- issues` confirmed exactly one canonical root for this umbrella, staged-index agreement, no same-slug duplicate folder. Next durable step: implementer invokes `tamdoma-implement-issue` against `issues/I-ready-refresh-sibling-plans/implementation/` to begin execution at the Pre-flight-Baseline commit.

## Framework Anchors

### Skills
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`

### Documentation
- `.claude/docs/reference-index.md`
- `.claude/docs/concepts.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

### Workflow
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator/handoff-schema.md`

### Principles
- None consulted during this implementation synthesis pass.

### Root Artifacts
- `issues/D-merge-refresh-sibling-plans/planning/plan.md` (synthesized planning brief; source of every locked decision in this implementation brief).
- `issues/D-merge-refresh-sibling-plans/implementation/claude.md` and `issues/D-merge-refresh-sibling-plans/implementation/codex.md` (consultant positions and rebuttal addendums evaluated during this synthesis).
- All 14 sibling `issues/P-draft-*/` folders enumerated in the slot inventory and the defer-note pass.

## Doc/Code Tensions

None observed during the implementation synthesis pass. The merged Phase Contracts surface, the docs trio, and the meta-skill upkeep gates are mutually consistent on `main` after commit `97d0840a`. The only tension the umbrella resolves is between sibling planning briefs authored pre-merge and the merged framework reality — that tension is the umbrella's reason for existing, not a doc/code divergence to flag for repair.
