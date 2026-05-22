# Position

The migrated implementation brief is a complete and execution-ready specification: hybrid template model, section-targeted integration, per-sibling commits plus one grouped defer-note commit, diff-scope primary gate plus exit-code parity secondary gate, TBD-only slot table, and explicit "no speculative defaults" derivation. Approve the brief's spine without re-architecture. Claude's independent implementation position concentrates on the operational gaps that the brief intentionally leaves to the implementer — the order things have to happen in, the failure modes that surface only during execution, and the concrete operator-readable surfaces the implementer must produce to keep the pass auditable. Two concrete additions: a structured pre-flight slot-derivation worksheet (per sibling) that lets the operator approve the populated slot table in one review pass before any commit lands, and a tight escalation protocol that converts ambiguous slot values into one operator decision per sibling rather than mid-execution improvisation.

The execution risk is not the umbrella's prose discipline (the required-literal layer + grep check already pins that mechanically); it is the slot-derivation step that the brief correctly refused to default. Several of the 10 keep-with-promotion-criteria siblings (`P-draft-canonical-business-sections`, `P-draft-canonical-geo-source`, `P-draft-image-prop-wiring`, `P-draft-design-system-motion`, `P-draft-nav-rendering-layer`, `P-draft-section-markdown-piping`, `P-draft-section-shape-alignment`) have content-class names that do not map to a single existing blueprint phase without reading the sibling's planning brief carefully — and several of the sibling planning briefs were authored pre-merge when the verifier matrix did not exist, so the sibling may not have ever named a target phase. The implementer who skips the worksheet pass and tries to slot-populate inline during the per-sibling refresh loop will hit ambiguous siblings and either invent values (violating the brief's no-speculative-defaults rule) or halt mid-loop and lose context. The worksheet shifts every ambiguity decision to a single batched operator review before any sibling commit lands.

# Recommended Direction

## 1. Run the pre-flight in two named sub-passes, not one

The brief's `### Pre-flight` block correctly requires baseline exit codes plus a populated slot table before any commit. In practice, the implementer should split this into two named sub-passes with a distinct operator review in between:

**Sub-pass 1a — Baseline capture (mechanical).** Run the four runtime gates from the umbrella branch's parent commit (`hooks:typecheck`, `contracts:verify`, `test-contracts-verify.ts`, `framework:verify`), record exit codes plus a one-line per-gate stderr tail summary into `issues/I-draft-refresh-sibling-plans/implementation/baseline-exit-codes.md` (an umbrella-scoped working note, not a framework file). The exit-code parity check at end-of-umbrella reads from this file; it should not rely on memory or scrollback.

**Sub-pass 1b — Slot-derivation worksheet (interactive).** Build the slot table as a worksheet file at `issues/I-draft-refresh-sibling-plans/implementation/slot-worksheet.md` with one section per sibling containing:
- The 7 derivation steps from `## Deliverables` > `### Slot-Population Source of Truth` answered explicitly per sibling.
- The line numbers in the sibling's `planning/plan.md` that grounded each derivation.
- Any ambiguity flagged with an `ESCALATE:` marker plus a one-sentence question for the operator.

The implementer presents the full worksheet to the operator in a single review pass before sub-pass 2 begins. The operator either approves the worksheet or annotates the ambiguous rows; the implementer then transcribes the approved rows into the slot table inside `implementation/plan.md` and proceeds. This converts what would otherwise be 11 sequential mid-loop operator interruptions into one batched review (`.claude/workflow/scripts/contracts-verify.ts` is the authority on which pairings the operator must approve).

The worksheet file is a temporary working artifact and is removed at end-of-umbrella per the global cleanup rule. The slot table in `implementation/plan.md` (which is the durable contract) carries only the finalized values.

## 2. Implement the per-sibling refresh as a strict 7-step inner loop

Per sibling, in this exact order:

1. **Read pass:** `issues/<slug>/planning/plan.md` + `planning/claude.md` + read-only inspection of `planning/codex.md` `## Rebuttal Addendum` for substantive content.
2. **Slot lookup:** confirm the sibling's row in the worksheet-approved slot table has no `TBD` cell; otherwise halt and escalate.
3. **Plan edit:** apply the section-targeting rule to `planning/plan.md` (`## User Intent Snapshot`'s `Why this matters now` field, `## Scope`, `## Findings`, `## Decision Framing`, `## Acceptance Criteria`, `## Done Means`, `## Addendum Log`), inlining required literals where the existing section already carries the contract claim, otherwise appending the recommended-prose template paragraph (the keep-with-promotion-criteria template or the keep-and-unblock template, slot-populated).
4. **Claude position rewrite:** materially rewrite `# Position`, `# Recommended Direction`, `# Risks`, `# Simpler Alternative`, `# Checklist` in `planning/claude.md`; reset `## Rebuttal Addendum` to `Pending independent planning position rebuttal — reset by Refresh Sibling Plans umbrella refresh pass.` (verbatim); append one dated `## Addendum Log` entry.
5. **Codex-asymmetry conditional:** if step 1's inspection found substantive Codex `## Rebuttal Addendum`, append one neutral line to `planning/plan.md` `## Addendum Log` recording the asymmetry. Otherwise add nothing.
6. **Implementation-phase conditional (Fork C detector):** read `issues/<slug>/implementation/plan.md`. If the inherited intent block is the only content that differs from the create-flow seed scaffold (every other section says `Pending planning synthesis.` or similar placeholder), leave it alone. Otherwise apply the same section-targeting rule and (if `implementation/claude.md` also carries substantive content) materially rewrite it with the same rebuttal-reset rule.
7. **Per-commit gate:** run the 5 sub-checks from `## Ordered Execution Structure` > `### Per-Sibling Refresh Loop` (diff scope, no `codex.md`, no prefix change, required-literal grep on plan.md, required-literal grep on claude.md). Commit on green; halt on red and emit a diff for operator review.

The step order matters: the slot lookup precedes any edit so an ambiguity always halts before file mutation; the read pass precedes the slot lookup so the implementer has the sibling's context when reasoning about an ambiguity; the per-commit gate is the last step inside each iteration so an empty-diff sibling (e.g., one whose required literals were already on disk) can be detected and either committed as a no-op or skipped per operator instruction.

## 3. Make the required-literal grep mechanical, not eyeballed

The brief specifies `grep` for the required literal set per sibling. The implementer should use a one-liner per sibling that exits non-zero if any required literal is missing, and capture that grep result into the per-sibling commit message footer. Example for a keep-with-promotion-criteria sibling on a Bash shell:

```
required=(
  "owner created by issue <slug>"
  "Promotion criterion:"
  "<canonical_evidence_path>"
  "<meta_skill_gate_name>"
)
for needle in "${required[@]}"; do
  rg -F "$needle" issues/<slug>/planning/plan.md issues/<slug>/planning/claude.md \
    || { echo "MISSING LITERAL: $needle"; exit 1; }
done
```

On PowerShell the equivalent is `Select-String -SimpleMatch -CaseSensitive -Pattern $needle` with `-Quiet` and an exit check. The grep is mechanical, deterministic, and the commit only lands when every required literal is present in the refreshed files. This is the actual drift defense; the recommended-prose layer is convenience.

## 4. Build the slot worksheet against three concrete files per sibling

The brief abstractly names "the sibling's planning brief plus the live owning blueprint plus the verifier matrix" as the slot-derivation sources. Concretely, per sibling, the implementer opens three files in sequence:

1. **`issues/<slug>/planning/plan.md`** — read `## User Intent Snapshot`, `## Scope`, and `## Findings` to learn the sibling's intended runtime owner path and intended target phase name. If the sibling doesn't name a target phase, flag `ESCALATE: target phase not named in planning brief`.
2. **`.claude/workspaces/<workspace>/blueprints/<blueprint>.md`** (located by reading the sibling's owner path back to its blueprint frontmatter `phases:` field) — confirm the target phase exists in the blueprint's `phases:` list. If the sibling's intended phase isn't in any live blueprint's `phases:` list, flag `ESCALATE: target phase not in any live blueprint`.
3. **`.claude/workflow/scripts/contracts-verify.ts`** — read `CROSS_CHECK_MATRIX` (lines 205-239 on current main) to confirm the `enforced_by` × `blocks_at_kind` pairing is valid for the sibling's runtime owner; read `CANONICAL_EVIDENCE` (lines 200-203) to confirm the canonical evidence path for `handoff-schema` or `deterministic-deliverable-verification` siblings; read the `evidencePredicate` for the other four `enforced_by` values to confirm the implementer's intended evidence path satisfies the predicate.

The worksheet records the exact line numbers consulted per derivation step; this makes operator review fast (the operator opens the cited line and sanity-checks the implementer's reading) and makes any later challenge auditable.

## 5. Handle the keep-and-unblock sibling first, separately

`P-draft-decouple-verify-issues` is the only keep-and-unblock sibling and its slot row is qualitatively different (owner already exists; row will be blocking immediately; promotion criterion is `n/a`). Refresh it first in the per-sibling loop. This single commit also lets the implementer validate the per-commit gate's mechanics on the simplest possible case before applying it 10 more times.

The keep-and-unblock template is single-use; populate `{blueprint_path}`, `{target_phase}`, `{enforced_by}`, `{blocks_at_kind}`, `{canonical_evidence}` from the worksheet. The required-literal set for this sibling is the explicit ENOENT-cleared statement plus the blueprint path plus the `enforced_by` enum value plus the canonical evidence path; the advisory-row literals (`owner created by issue {slug}` / `Promotion criterion:`) do not apply because no advisory row exists.

## 6. Group defer notes into one commit; do them last

The 3 defer-sibling Addendum Log appends are mechanically identical except for date. Run them after the 11 kept-sibling commits so the per-sibling gate's mechanics are already proven. The grouped commit's gate is simpler (no required-literal grep beyond the defer-note opening anchor; diff scope across 3 files instead of 1) but should still be a verifiable step, not a footer.

## 7. End-of-umbrella verification is exit-code parity only

Re-run the four runtime gates from the umbrella tip; compare exit codes against `baseline-exit-codes.md` from sub-pass 1a. Per the synthesis, transient stdout/stderr differences (timestamps, walltime, per-run path noise) are tolerated. If any exit code differs, halt and bisect: `git bisect run` is mechanical for the 11 per-sibling commits; the grouped defer-note commit either passes or fails as a unit, which is the bisection-pessimism Codex's preferred grouping accepts.

Append the summary entry to this umbrella's `planning/plan.md` `## Addendum Log` (not `implementation/plan.md`, which carries execution traces in its own log) recording: count of siblings refreshed, count of rebuttal resets performed, count of Codex-asymmetry notes added, exit-code parity result.

# Risks

1. **Sibling planning briefs may not name a target phase at all.** Several of the keep-with-promotion-criteria siblings were authored pre-merge against framework prose that did not yet require a target phase. The worksheet's `ESCALATE: target phase not named in planning brief` flag will fire on those siblings. Mitigation: the operator answers the escalation in the worksheet review pass, before any commit lands. Worst case: a sibling's refresh is deferred to a follow-up issue and recorded in this umbrella's `## Addendum Log`; the brief already accommodates this in its `## Risks` item 1.

2. **`CROSS_CHECK_MATRIX` constrains `enforced_by` × `blocks_at_kind` pairings tightly.** For example, `handoff-schema` can only block at `hook` (the matrix at `.claude/workflow/scripts/contracts-verify.ts:209-212` is explicit); a sibling that intends a `handoff-schema` enforcement at `phase`-level is matrix-invalid and the planning brief must say so. Mitigation: the worksheet's step-3-against-`CROSS_CHECK_MATRIX` makes the invalid pairing visible before any sibling refresh commits; the implementer records the matrix-constraint conflict in the worksheet for operator review and the sibling's refresh prose names the constraint.

3. **The `framework-verify` evidence predicate requires the evidence path to be collected by `collectFrameworkVerifyEvidence` from the actual `framework-verify` script.** Siblings whose runtime owner enforces via `framework-verify` cannot point at an arbitrary path — they must point at a path that the live `framework-verify` runner actually invokes. The implementer cannot verify this from the planning brief alone; mitigation: for any sibling with `enforced_by: framework-verify`, the worksheet records the actual `framework-verify` invocation chain (read from `package.json` script + `framework:verify` runner source) before slot-populating.

4. **Required-literal grep is case-sensitive.** The verifier's `sibling-advisory-missing-issue-slug` check (`.claude/workflow/scripts/contracts-verify.ts:812-816`) scans for the exact substring `owner created by issue <slug>`. A drift like `owner created by Issue <slug>` (capital I) silently passes the implementer's prose review but fails the verifier on the next `contracts:verify` run. Mitigation: use case-sensitive grep (`rg -F` or `Select-String -CaseSensitive`); the per-commit gate's grep one-liner must be case-sensitive by default.

5. **Windows line endings can poison required-literal greps.** The Tamdoma framework runs on Windows; files saved with CRLF line endings can break `rg -F` matches that span line boundaries. Mitigation: the required literals chosen by the synthesis (`owner created by issue {slug}`, `Promotion criterion:`, the canonical evidence path, the meta-skill gate name) are all single-line substrings, so line-ending choice does not affect the grep. Confirm at execution time by running the grep against a known-good fixture before the first per-sibling commit.

6. **Mid-loop scope drift.** During an 11-step inner loop the implementer may notice a sibling's planning brief contains a verifier-language correction unrelated to the Phase Contracts refresh (e.g., a docstring typo or a stale path). The global scope rule in `CLAUDE.md` prohibits collateral improvements; the implementer must not "fix while you're there." Mitigation: any non-refresh observation is recorded in this umbrella's `## Addendum Log` as a follow-up note, not committed into the refresh.

7. **The worksheet file is a working artifact that must not survive merge.** If the implementer forgets to remove `slot-worksheet.md` and `baseline-exit-codes.md` before the final umbrella merge, the merged framework gains two umbrella-scoped working files that read as authoritative. Mitigation: the end-of-umbrella verification step explicitly lists worksheet removal as a sub-check, and the per-commit diff-scope gate fires if either file is staged.

8. **The implementation brief's `## Rollout Notes` says the umbrella's `planning/plan.md` `## Scope` matrix must survive until no downstream consult pass needs it.** This umbrella's own cleanup (the `D-merge-phase-contract-coverage` precedent at commit `97d0840a` removed its source matrix) might at some future date remove this umbrella's folder. The defer-note canonical text references both the preserved `## Scope` and main's git history at `97d0840a`'s parent so the matrix stays recoverable. The implementer must not edit the defer-note canonical text during the per-sibling refresh; the text is locked at synthesis.

# Simpler Alternative

The simplest viable execution that still satisfies the brief is **operator-paced single-sibling iteration**: the implementer refreshes one sibling per turn, presents the diff for operator review, commits on approval, and proceeds to the next sibling. Twelve turns total (11 siblings + 1 grouped defer commit).

**Why this is simpler.** No worksheet, no batched pre-flight, no per-commit grep mechanization. Every sibling's slot derivation, prose integration, and verification happens under operator gaze in one turn each. Ambiguity becomes a direct conversation rather than an `ESCALATE:` marker.

**Why I do not recommend it.** Three concrete costs:
1. **Operator load.** Twelve sequential turns of careful review consume far more operator attention than one worksheet review pass plus a series of mechanical commits the operator only spot-checks.
2. **Slot-derivation context loss.** The implementer who derives a slot value mid-turn does not have the other 10 sibling slot derivations in context; cross-sibling consistency (e.g., siblings sharing a blueprint should share the blueprint path) is harder to notice.
3. **Bisection regression detection.** The exit-code parity check at end-of-umbrella still requires a baseline capture and a tip recheck; the simpler flow does not save that step, only spreads it across 12 turns.

The recommended direction's batched worksheet costs one extra operator review pass up front in exchange for a faster, more auditable execution body. The simpler alternative remains a valid fallback if the worksheet pass exposes more ambiguity than the operator wants to resolve in one batch.

# Checklist

## Pre-flight

- [ ] Capture baseline exit codes of the four runtime gates from the umbrella branch's parent commit into `issues/I-draft-refresh-sibling-plans/implementation/baseline-exit-codes.md`. Record each gate's exit code plus the first/last 5 lines of stderr.
- [ ] Build the slot-derivation worksheet at `issues/I-draft-refresh-sibling-plans/implementation/slot-worksheet.md` with one section per sibling: `## P-draft-decouple-verify-issues` first, then the 10 keep-with-promotion-criteria siblings alphabetically by slug.
- [ ] Per sibling, the worksheet section records (a) the sibling's intended runtime owner path quoted from `planning/plan.md`, (b) the owning blueprint path under `.claude/workspaces/*/blueprints/`, (c) the target phase name confirmed against the blueprint's frontmatter `phases:` list, (d) the chosen `enforced_by` value with a one-sentence justification, (e) the chosen `blocks_at_kind` value with the `CROSS_CHECK_MATRIX` line number that authorizes the pairing, (f) the canonical evidence path with either the `CANONICAL_EVIDENCE` source citation or the `CROSS_CHECK_MATRIX` predicate it satisfies, (g) the subset of `CoverageFinding.kind` values that fire if the row is missing or malformed, (h) the one-sentence promotion criterion, (i) the meta-skill upkeep gate name.
- [ ] Per sibling, mark any ambiguity with `ESCALATE: <one-sentence question>` and skip ahead to the next sibling without halting the worksheet pass.
- [ ] After all 11 worksheet sections exist, present the full worksheet to the operator in one review pass. The operator either approves the worksheet (`APPROVED` marker appended) or annotates the `ESCALATE:` rows with operator-provided values.
- [ ] Transcribe the approved worksheet rows into the slot table in `implementation/plan.md` `## Ordered Execution Structure` `### Per-Sibling Slot Table`, replacing every `TBD` cell with the worksheet value. Stage no commit during transcription; the next sibling refresh commit picks up the transcribed table.

## Per-sibling refresh (execute in slot-table order: `P-draft-decouple-verify-issues` first, then alphabetical)

For each of the 11 kept siblings:

- [ ] Read `issues/<slug>/planning/plan.md` and `issues/<slug>/planning/claude.md` in full.
- [ ] Read `issues/<slug>/planning/codex.md` `## Rebuttal Addendum` only; classify substantive vs placeholder.
- [ ] Confirm the worksheet's row for this sibling has no `TBD` and no unanswered `ESCALATE:` marker.
- [ ] Apply the section-targeting rule to `issues/<slug>/planning/plan.md`:
  - [ ] Integrate into `## User Intent Snapshot` `Why this matters now` field (or sibling's equivalent intent block).
  - [ ] Integrate into `## Scope` (one bullet naming the owning blueprint path and the row classification).
  - [ ] Integrate into `## Findings` (template paragraph or inline literal integration depending on existing prose).
  - [ ] Integrate into `## Decision Framing` (one Fork entry recording the matrix-constrained `enforced_by` choice).
  - [ ] Integrate into `## Acceptance Criteria` (one bullet binding success to `contracts:verify` with the row in place).
  - [ ] Integrate into `## Done Means` (one bullet matching the acceptance criterion).
  - [ ] Append one dated entry to `## Addendum Log` recording the refresh and the touched-section list.
- [ ] Apply the rewrite to `issues/<slug>/planning/claude.md`:
  - [ ] Materially rewrite `# Position`, `# Recommended Direction`, `# Risks`, `# Simpler Alternative`, `# Checklist`.
  - [ ] Reset `## Rebuttal Addendum` to `Pending independent planning position rebuttal — reset by Refresh Sibling Plans umbrella refresh pass.` (verbatim).
  - [ ] Append one dated entry to `## Addendum Log` recording the refresh and the rebuttal reset.
- [ ] Conditional Codex-asymmetry note: if step 1's classification found substantive Codex `## Rebuttal Addendum`, append exactly one neutral line to `issues/<slug>/planning/plan.md` `## Addendum Log`: `Codex-owned rebuttal refresh pending in a future Codex pass — Codex rebuttal currently references pre-refresh Claude prose.` Otherwise skip.
- [ ] Conditional implementation-phase refresh: read `issues/<slug>/implementation/plan.md`; apply the Fork C substantive-content detector. If substantive, apply the same section-targeting rule and (if `implementation/claude.md` also carries substantive content) materially rewrite it with the same rebuttal-reset rule. If not substantive, leave the scaffold alone.
- [ ] Per-commit verification gate:
  - [ ] `git --no-pager diff -- issues/<slug>/` shows changes only under that sibling's folder.
  - [ ] No staged change touches `issues/<slug>/planning/codex.md` or `issues/<slug>/implementation/codex.md`.
  - [ ] No staged rename changes the sibling root prefix.
  - [ ] Case-sensitive grep on `issues/<slug>/planning/plan.md` for each required literal from this sibling's template (keep-and-unblock or keep-with-promotion-criteria) returns at least one match per literal.
  - [ ] Case-sensitive grep on `issues/<slug>/planning/claude.md` for the same required-literal set returns at least one match per literal.
  - [ ] (Optional) `bun .claude/workflow/scripts/contracts-verify.ts` runs to completion with exit code equal to baseline. This is a per-commit sanity check, not a regression gate; the regression gate is end-of-umbrella.
- [ ] Stage and commit with message `refresh-sibling-plans: <slug>` plus one-line section summary (example: `intent + scope + findings + decision framing + acceptance + done means refreshed; Claude position rewritten; rebuttal reset; Codex-asymmetry note added`).

## Grouped defer-note commit (one commit covers 3 defer siblings)

- [ ] For each of `P-draft-meta-verification-coverage`, `P-draft-mockup-content-coverage`, `P-draft-render-image-coverage`: append the canonical defer-note paragraph (verbatim except for `{YYYY-MM-DD}` replaced by today's date in ISO format) to `issues/<slug>/planning/plan.md` `## Addendum Log`. Use the verbatim text locked in `implementation/plan.md` `## Deliverables` `### Recommended-Prose Template Layer` (Defer template) — the text references the umbrella's preserved `## Scope` plus main's git history at commit `97d0840a`'s parent for matrix recoverability.
- [ ] Verification gate:
  - [ ] `git --no-pager diff -- issues/` shows changes only under the 3 defer-sibling `planning/plan.md` files.
  - [ ] No `codex.md` touched anywhere.
  - [ ] No root prefix changed on any of the 3 defer siblings.
  - [ ] Case-sensitive grep for the defer-note opening literal (`Deferred per \`D-merge-phase-contract-coverage\` Planning Fork 5 sibling-retirement matrix`) returns one match per defer sibling.
- [ ] Stage and commit with message `refresh-sibling-plans: defer-notes` plus a one-line summary naming the 3 affected siblings.

## End-of-umbrella verification

- [ ] Re-run the four runtime gates from the umbrella tip; record exit codes inline in this checklist for traceability.
- [ ] Compare each exit code against `baseline-exit-codes.md`; assert parity.
- [ ] If any exit code differs from baseline, halt the umbrella, identify the offending commit via `git bisect run` (per-sibling commits are bisection-friendly; grouped defer-note commit is a unit), and produce a repair patch before re-running parity.
- [ ] Confirm exactly 12 commits with the `refresh-sibling-plans:` prefix on the umbrella branch (11 per-sibling + 1 grouped defer-note).
- [ ] Confirm no sibling root prefix advanced across the umbrella tip.
- [ ] Confirm no `codex.md` changed across the umbrella tip (`git --no-pager log --name-only ^<parent>..HEAD -- '**/codex.md'` returns empty).
- [ ] Confirm no file outside `issues/` changed across the umbrella tip (`git --no-pager log --name-only ^<parent>..HEAD` filtered for non-`issues/` paths returns empty).
- [ ] Remove the working artifacts: `issues/I-draft-refresh-sibling-plans/implementation/baseline-exit-codes.md` and `issues/I-draft-refresh-sibling-plans/implementation/slot-worksheet.md`. Commit the removal as part of the last umbrella commit (`refresh-sibling-plans: cleanup-working-artifacts`) — this 13th commit is the only one that touches the umbrella's own folder rather than a sibling.
- [ ] Append one summary entry to `issues/I-draft-refresh-sibling-plans/planning/plan.md` `## Addendum Log` recording: total siblings refreshed (11 kept + 3 defer-note), rebuttal resets performed (one per kept sibling whose existing rebuttal carried substantive content), Codex-asymmetry notes added (count = N siblings with substantive Codex rebuttal on disk), exit-code parity result (`identical to baseline` or `regressed at commit <sha>`).

## Cleanup

- [ ] Confirm `baseline-exit-codes.md` and `slot-worksheet.md` are removed from the umbrella branch tip.
- [ ] Confirm the umbrella's own `implementation/plan.md` slot table contains finalized values (no `TBD` cells).
- [ ] Confirm the umbrella's own `planning/plan.md` `## Scope` matrix (the 14-row sibling-retirement classification) is preserved — it survives umbrella merge as the recoverable record per `## Rollout Notes`.

## Rebuttal Addendum

Codex's independent implementation position converges with mine on every spine decision: documentation-only inside `issues/`, hybrid template model, no speculative defaults, per-sibling commits for the 11 kept siblings, grouped commit for the 3 identical defer notes, diff-scope per-commit verification, exit-code parity end-of-umbrella, substantive-only implementation-phase refresh detector, and the verifier's role as table-shape enforcer rather than owner-file detector (`.claude/workflow/scripts/contracts-verify.ts`). The disagreements are mechanical and small. Three Codex tightenings improve the execution shape and I adopt them cleanly. Two places I push back on shape; one place I extend a Codex risk into the pre-flight.

### Three Codex tightenings I accept

**1. Expand the worksheet to include conditional-edit detector columns.** Codex proposes recording `planning_codex_rebuttal_substantive`, `implementation_plan_substantive`, and `implementation_claude_substantive` in the pre-flight inventory alongside the Phase Contracts slot data. This is a clean improvement over my worksheet design. My recommended-direction step 1b records slot derivations but leaves the conditional-edit decisions (Fork C substantive detector, Fork D Codex-asymmetry note) to be re-derived inline during each per-sibling iteration. Codex is correct that those conditional decisions are part of the same per-sibling fact set and should be in the same inventory. Concretely, the slot-worksheet.md schema becomes a 12-column-per-row record: the 9 Phase Contracts columns I listed in Pre-flight checklist item (a)-(i), plus three boolean detector columns recording whether the sibling's `planning/codex.md` carries a substantive rebuttal, whether `implementation/plan.md` carries substantive content per the Fork C detector, and whether `implementation/claude.md` carries substantive content. The operator approves all twelve columns in the single worksheet review pass. The per-sibling inner loop reads the worksheet row rather than re-running the detector mid-loop.

**2. The umbrella summary entry needs its own explicit commit, not a footer.** Codex proposes one final bookkeeping commit `refresh-sibling-plans: umbrella-summary` carrying the umbrella addendum-log summary plus exit-code parity record. I had separated this into a `refresh-sibling-plans: cleanup-working-artifacts` 13th commit for removing `baseline-exit-codes.md` + `slot-worksheet.md`, with the summary entry buried inside an end-of-umbrella checklist step. Codex's framing is cleaner: the umbrella's own bookkeeping deserves one named, auditable commit, not an addendum-log append that disappears into scrollback. I accept Codex's commit naming and merge my cleanup into it. The final umbrella-summary commit does three things, all on the umbrella's own folder: (a) appends the summary entry to `issues/I-draft-refresh-sibling-plans/planning/plan.md` `## Addendum Log` recording sibling-refresh counts plus rebuttal-reset count plus Codex-asymmetry-note count plus exit-code parity result, (b) removes `issues/I-draft-refresh-sibling-plans/implementation/baseline-exit-codes.md`, and (c) removes `issues/I-draft-refresh-sibling-plans/implementation/slot-worksheet.md`. Total umbrella commit count: 13 (11 per-sibling + 1 grouped defer-note + 1 umbrella-summary). This replaces my checklist's `refresh-sibling-plans: cleanup-working-artifacts` 13th commit naming.

**3. "Merged into main" belongs to the later D-merge flow, not to implementation Done Means.** Codex correctly observes that the brief's `## Done Means` saying "The 11 kept-sibling refresh commits + 1 grouped defer-note commit merged into main" conflates the umbrella's eventual lifecycle endpoint with what the implementation phase actually produces. The implementation phase produces commits on the umbrella branch and advances the umbrella's root from `I-draft` to `C-ready`; the merge into `main` happens later in the workflow after `C-ready` → (`C-fix` as needed) → `D-merge`. The execution operator should not interpret `Done Means` as authorization to bypass `tamdoma-check-issue`. This is a wording precision fix on the brief; the execution flow is unchanged. The brief's `## Done Means` should be re-read at synthesis time as: "All 13 refresh commits land on the umbrella branch; subsequent invocations against any kept sibling read a refreshed planning brief; exit-code parity holds." The "merged into main" statement is retained but moved to `## Rollout Notes` as the umbrella's eventual lifecycle endpoint, separated from the implementation phase's actual deliverables. I do not propose to edit the implementation brief in this rebuttal — the synthesis pass folds the wording change.

### Two places I push back

**1. The required-literal grep deserves explicit case-sensitive mechanization, not just a checklist bullet.** Codex's checklist item "Grep every refreshed kept sibling for the advisory literals, canonical evidence path, enum values, and meta-skill gate required by its slot" is correct in intent but invisible on mechanism. The verifier's `sibling-advisory-missing-issue-slug` check at `.claude/workflow/scripts/contracts-verify.ts:812-816` scans for the exact case-sensitive substring `owner created by issue <slug>`. A prose drift like `owner created by Issue <slug>` (capital I) is invisible to a default-case `Select-String` on PowerShell and silently passes the implementer's review, then fails on the next live `contracts:verify` run when a sibling lands. My recommended-direction step 3 specifies case-sensitive grep with explicit Bash (`rg -F`) and PowerShell (`Select-String -SimpleMatch -CaseSensitive`) one-liners; this stays. Codex's broader checklist phrasing is accurate but trusts the implementer's prose review to catch a class of drift that the verifier specifically does not. Mechanization wins.

**2. The 7-step per-sibling inner loop ordering matters and should stay.** Codex's checklist is flat; my recommended-direction step 2 specifies a strict order in which slot lookup precedes any file mutation (so any TBD or `ESCALATE:` halts before damage), the read pass precedes the slot lookup (so the implementer has sibling context for ambiguity reasoning), and the per-commit gate is the last step (so empty-diff cases can be detected). Codex's flat list is fine as a contents-of checklist but doesn't constrain the order. In a multi-turn execution context, order matters more than completeness: an implementer who mutates files before confirming slot completeness writes prose that has to be reverted when the operator later corrects the slot value. The strict order is a one-line cost (the order itself) for a real value (no rework). The 7-step ordering stays.

### One Codex risk I extend into pre-flight

**Codex Risk 3 (workflow-state leakage) belongs in Pre-flight as a concrete check.** Codex points out that because the umbrella root has already moved to `I-draft`, the implementer should verify live issue roots with filesystem state plus `git ls-files --stage -- issues` before making sibling commits, especially if any staged rename state remains. This is a real concern that my position did not explicitly check. I extend my Pre-flight to add one item: before sub-pass 1a (baseline capture), the implementer runs `git ls-files --stage -- issues` and confirms (a) the umbrella appears under exactly one canonical root (`issues/I-draft-refresh-sibling-plans/`), (b) no same-slug duplicate root exists for any of the 14 siblings under `issues/`, and (c) no staged rename intermediate state remains from earlier umbrella phase advancements. Any drift halts the umbrella for reconciliation per the `## Duplicate-State Guard`. This pre-flight check costs ~30 seconds and prevents a class of bug where the implementer commits a sibling refresh against a stale root path that gets later reconciled by a separate phase advancement.

### Net effect on the implementation brief

The brief stands as written with three small refinements that synthesis can fold:
- The pre-flight slot worksheet schema expands from 9 to 12 columns per sibling (three conditional-edit detector booleans added).
- The total umbrella commit count is 13: 11 per-sibling refresh commits + 1 grouped defer-note commit + 1 umbrella-summary bookkeeping commit (which also removes the two working artifacts).
- `## Done Means` is reread as "all 13 refresh commits land on the umbrella branch; subsequent consult passes read a refreshed sibling planning brief; exit-code parity holds." The "merged into main" statement moves to `## Rollout Notes` as the umbrella's eventual lifecycle endpoint.
- Pre-flight gains one issue-state-sync sanity check (`git ls-files --stage -- issues` plus `## Duplicate-State Guard` confirmation) before baseline capture.

No fork remains. Both consultants converge on the spine; the three accepted tightenings are mechanical refinements; the two defended Claude-specific tightenings (case-sensitive grep mechanization, strict 7-step inner loop ordering) do not conflict with Codex's position. Synthesis can proceed.

## Addendum Log

- 2026-05-22: Placeholder file created during issue creation. Claude independent implementation position pending until after planning synthesis.
- 2026-05-22: Claude initial independent implementation position written against `implementation/plan.md` plus inherited `planning/plan.md` decision context. Grounded against `.claude/workflow/scripts/contracts-verify.ts` (`CROSS_CHECK_MATRIX`, `CANONICAL_EVIDENCE`, advisory-row literal checks at lines 200-239 and 807-822 on current main), `.claude/docs/reference-index.md` (skills + meta-skill rows), `.claude/skills/meta-create-blueprint/SKILL.md`, and `.claude/skills/meta-update-skill-subroutines/SKILL.md`. Position approves the synthesized brief's spine and adds two concrete operational structures: a pre-flight slot-derivation worksheet (batched operator review before any commit lands) and a strict 7-step per-sibling inner loop with case-sensitive required-literal grep mechanization. One simpler alternative recorded (operator-paced single-sibling iteration) but not recommended on operator-load and cross-sibling-consistency grounds. Eight risks recorded, all derived from live framework constraints (CROSS_CHECK_MATRIX pairings, framework-verify evidence collection, Windows line endings, mid-loop scope drift, working-artifact cleanup discipline). Peer consultant file `implementation/codex.md` not read per Standard Review Sequence step 2 (initial Claude pass). `## Rebuttal Addendum` preserved as pending; rebuttal round runs after Codex's initial implementation position is on disk.
- 2026-05-22: Claude rebuttal addendum written against Codex's independent implementation position. Three Codex tightenings accepted cleanly: (a) expand the pre-flight worksheet from 9 to 12 columns by adding three conditional-edit detector booleans, (b) rename the 13th umbrella commit `refresh-sibling-plans: umbrella-summary` and have it carry both the summary addendum entry and the removal of `baseline-exit-codes.md` + `slot-worksheet.md`, (c) reread `## Done Means` so "merged into main" is the umbrella's eventual lifecycle endpoint (belonging to `## Rollout Notes`) rather than implementation-phase output. Two Claude tightenings defended: case-sensitive grep mechanization with explicit Bash/PowerShell one-liners (Codex's flat checklist would miss the case-sensitivity-of-verifier-substring risk), and the strict 7-step per-sibling inner loop ordering (slot lookup precedes mutation; read pass precedes slot lookup; per-commit gate is last). One Codex risk (workflow-state leakage) extended into Pre-flight as an issue-state-sync sanity check via `git ls-files --stage -- issues` plus `## Duplicate-State Guard` confirmation before baseline capture. No remaining fork. Codex's `## Rebuttal Addendum` deliberately not read per Standard Review Sequence step 4 (rebuttal targets independent position only, not the peer's rebuttal). Synthesis-ready.
