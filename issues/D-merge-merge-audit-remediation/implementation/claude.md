# Position

The planning phase already locked the substantive shape (Fork A: bounded verification pass, no skill-text edits, parity already empirically present across all four global copies). The implementation consultant's job is to translate that lock into an executable contract that `tamdoma-implement-issue` can pick up and run end to end without re-litigating the planning decisions. Three concrete shaping calls remain for the implementation contract:

1. **Where the durable verification artifact lives.** The planning brief writes "in `implementation/plan.md` (or the implementation report)" - intentionally ambiguous. I land on: inside `implementation/plan.md` as new content sections (`## Parity Evidence Pack`, `## Behavioral Scenario Walk-Through`, `## Framework-Checkout Interaction`), not in a separate `report.md` file. Rationale: `implementation/plan.md` is the canonical handle the downstream lifecycle inspects - `tamdoma-check-issue` reads it, and `tamdoma-merge-issue` reads it as part of its pre-merge audit (`.claude/docs/reference-index.md`). The terminal-facing implementation report (the final response from `tamdoma-implement-issue`) summarizes that the in-file sections are complete and QA-cleared; it does not carry the verification evidence itself. Adding a parallel `report.md` would introduce a new file type the framework lifecycle does not standardize.

2. **What "re-verify at implementation time" produces when the live text still matches.** The implementer reads the same four files and the same line ranges quoted in the planning brief's `## Verified State of the Skill Text (Live Surface)`. When the live text matches, the implementer copies the relevant text into `## Parity Evidence Pack` and asserts identity per pair. When the live text has drifted since planning, the implementer halts: writes the diff into `## Doc/Code Tensions` of `implementation/plan.md`, does not edit the global files, and the operator decides whether the drift triggers a fresh consult round (back to `P-draft`) or whether the drift is benign enough to record-and-proceed. The skill-text edit path is the no-op outcome; drift detection is the only path that can produce a skill-text edit out of this issue, and that path requires operator routing because the original consult judgment was made against the planning-time text (`.claude/workflow/orchestrator.md`).

3. **What the QA reviewer pass actually checks.** The QA reviewer (the mandatory agent spawned by `tamdoma-implement-issue` per its `## Mandatory QA Reviewer Pass`) is not auditing for skill-text bugs - Fork A locks the substantive judgment as already-made at planning time. The QA reviewer's job for this issue is verification-of-verification: re-read all four global skill files at QA time, compare against the text quoted in `## Parity Evidence Pack`, independently walk Scenarios A and B against the live skill text, and confirm that no files outside `issues/I-ready-merge-audit-remediation/` changed during the implementation pass. The QA reviewer prompt needs to make this scope explicit, otherwise the reviewer will reflexively look for code-style issues in the global skill text and produce noise.

Beyond those three calls, the implementation contract is well-anticipated by the planning brief's `## Decision` and `## Detailed Checklist` workstreams A through E. The implementation consultant's contribution is to (a) populate the scaffold's pending sections from those workstreams, (b) refine the rollout-notes paragraph (which currently says "the implementation edits global skill files outside the framework checkout's `.claude/` tree" - that is stale post-synthesis: Fork A is a verification pass, not an edit pass), and (c) commit to one concrete ordering for the implementation pass so the executor does not have to re-sequence on the fly.

# Recommended Direction

Run the implementation phase in this exact ordering:

**Step 1: Inherit the planning lock into `implementation/plan.md`.** Rewrite the scaffold's pending sections (`## Inherited Intent Snapshot`, `## Implementation Scope`, `## Deliverables`, `## Risks`, `## Ordered Execution Structure`, `## Regression Checklist`, `## Done Means`) using the planning brief's `## Decision` and `## Detailed Checklist` verbatim where possible, paraphrased where the implementation phase needs sharper concrete-action language. Rewrite `## Rollout Notes` to say: "The implementation phase produces a written verification artifact inside `implementation/plan.md` and changes no files under `~/.claude/skills/`, `~/.codex/skills/`, or the framework checkout's `.claude/` tree. The merge-time reference-index audit will see an empty framework-checkout changed-file set and therefore will not trigger remediation for this issue" (`.claude/docs/reference-index.md`).

**Step 2: Implementation-time live-state re-verification (Workstream A).** Read all four global skill files at implementation time. Quote the target line ranges:

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 41-45 (the `## Anchor Capture Format` cross-reference + polarity sentence)
- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 134-188 (the three-trigger `## Documentation and Index Maintenance` content)
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` lines 41-45 and 134-188 (variant Codex mirror)
- `~/.claude/skills/merge-issue/SKILL.md` lines 97-151 (base Claude `## Documentation and Index Maintenance`)
- `~/.codex/skills/merge-issue/SKILL.md` lines 97-151 (base Codex mirror)

Compare each read against the planning-time text under `## Verified State of the Skill Text (Live Surface)` in `planning/plan.md`. If any read diverges, halt: write the divergence into `implementation/plan.md` under a new `## Doc/Code Tensions` entry with file path, line range, planning-time text, implementation-time text, and a one-line characterization (e.g., "wording strengthened," "new clause added," "polarity reversed"). Do not proceed to Step 3 until the operator routes the drift (back to consult, or record-and-proceed if drift is benign).

**Step 3: Populate `## Parity Evidence Pack` (Workstream B).** Inside `implementation/plan.md`, write a new section with four sub-headings, one per file pair:

- `### Pair 1: variant Claude vs variant Codex, ## Anchor Capture Format` - quote the lines 41-45 block from `~/.claude/skills/tamdoma-merge-issue/SKILL.md` and from `~/.codex/skills/tamdoma-merge-issue/SKILL.md`. End with: "Identity assertion: text-identical except for line-ending convention. Verified by manual side-by-side read at implementation time."
- `### Pair 2: variant Claude vs variant Codex, ## Documentation and Index Maintenance` - quote lines 134-188 from both files. Same identity assertion.
- `### Pair 3: base Claude vs base Codex, ## Documentation and Index Maintenance` - quote lines 97-151 from `~/.claude/skills/merge-issue/SKILL.md` and from `~/.codex/skills/merge-issue/SKILL.md`. Same identity assertion.
- `### Pair 4: variant vs base, ## Documentation and Index Maintenance (shared per-trigger clauses)` - quote only the shared three-trigger clause structure (the boldfaced trigger headers and the ALL-of / ANY-of lists) from the variant Claude copy and from the base Claude copy. Assert: "The three-trigger structure is identical between variant and base; variant additionally carries the audit-trigger clause anchored to `## Anchor Capture Format`, and base does not. Both are structurally correct: the audit lives only in variant."

Reasoning for quoting in full rather than diffing: this implementation phase produces no code, so the durable artifact has to carry the actual text it is asserting identity over. A `diff -q`-style summary would not be inspectable by `tamdoma-check-issue` without re-reading the live files, which defeats the point of the durable artifact.

**Step 4: Populate `## Behavioral Scenario Walk-Through` (Workstream C).** Inside `implementation/plan.md`, write a new section with two sub-headings:

- `### Scenario A: precedent-following row addition resolves to inline repair.` Concrete setup: a merge boundary detects that a new directory `dev-build-astro/test/markdown-field-fixtures/` is in the changed-file set but missing from `.claude/docs/reference-index.md`, while two sibling rows (`dev-build-astro/test/canonical-data-source-fixtures/` and `dev-build-astro/test/image-prop-wiring/`) already exist with established Purpose and Related Docs columns. Walk the ALL-of inline-repair-eligibility list at `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 140-145 condition by condition: for each of the four conditions, quote the condition text and state in one sentence why the scenario satisfies it. Conclude: "All four ALL-of conditions satisfied. Resolves to inline repair under the audit-trigger clause's inline-repair eligibility. No operator intervention required. This is the live trigger from the section-markdown-piping merge."
- `### Scenario B: new Purpose / Related Docs judgment call resolves to route-back to C-fix.` Concrete setup: a merge boundary detects that a new skill `arch-novel-pattern-skill/` is in the changed-file set but missing from `.claude/docs/reference-index.md`, with no sibling-precedent row (the skill introduces a new sub-folder pattern, no `arch-*-skill/` row exists with a matching `Purpose` shape). Walk the ANY-of route-back-required list condition by condition: quote each condition and state in one sentence whether the scenario triggers it. Conclude: "ANY-of conditions triggered: new Purpose prose required, new Related Docs entries to be judged, no sibling-precedent row to copy from. Resolves to route-back to `C-fix-arch-novel-pattern-skill` for the index repair, which then re-enters the merge lifecycle once Purpose and Related Docs are written."

Both scenarios should explicitly cite the ALL-of and ANY-of list line numbers from the live skill text, so a check-issue or merge-issue reviewer can re-read the same lines to verify the walk-through.

**Step 5: Populate `## Framework-Checkout Interaction` (Workstream D).** Inside `implementation/plan.md`, write a short section asserting: (a) no files under the framework checkout's `.claude/` tree change during this issue, (b) no global skill files under `~/.claude/skills/` or `~/.codex/skills/` change, (c) the only files this issue writes are inside `issues/I-ready-merge-audit-remediation/` (specifically `implementation/plan.md` and the consultant files), (d) the merge-time reference-index audit defined by the variant operates only on framework-checkout files and therefore will not fire for this issue, (e) the implementation phase will not vendor any global skill into the framework checkout under `.claude/skills/`. Anchor (a), (b), (d) with `.claude/docs/llm-context.md` (which defines the framework-engine vs global-user-skill boundary) and `.claude/docs/framework-overview.md`.

**Step 6: Honor `## Regression Checklist` from Workstream E.** No active execution step here - Workstream E is a no-touch checklist. The QA reviewer pass verifies it by confirming the implementer touched none of the listed surfaces. Carry the five Workstream E bullets verbatim into `implementation/plan.md`'s `## Regression Checklist`.

**Step 7: Spawn the mandatory QA reviewer agent** (`tamdoma-implement-issue` `## Mandatory QA Reviewer Pass`). The QA prompt should be explicit about scope: the reviewer's job is to (a) re-read all four global skill files and confirm the quoted text in `## Parity Evidence Pack` matches live state, (b) independently walk Scenarios A and B against the live skill text and confirm the implementer's resolution rationale, (c) confirm no files outside `issues/I-ready-merge-audit-remediation/` were modified during the implementation pass, (d) confirm the framework-checkout interaction assertions in Step 5 are true. The QA reviewer should NOT audit the global skill text for style or content issues - that judgment was made at planning time and is out of scope for this implementation pass.

**Step 8: Rename `I-ready-merge-audit-remediation` to `C-ready-merge-audit-remediation`** in both the active worktree and the main checkout once Steps 1-7 are complete and the QA pass clears. Use `git mv` since the source root is already tracked. Re-run the duplicate-state guard before the rename per `tamdoma-implement-issue` `## Issue Root State`.

Note that Steps 2-7 all execute during the `I-ready` state, not `I-draft`. The state transition `I-draft -> I-synth -> I-ready` happens through the consult-issue rebuttal round, the implementation synthesis pass, and operator approval. The implementation phase itself runs against `I-ready` per `tamdoma-implement-issue` `## Issue Root State`.

# Risks

Severity-ordered, evidence-backed:

1. **High: live-state drift between planning-time text and implementation-time text.** The four global skill files are user-editable surfaces under `~/.claude/skills/` and `~/.codex/skills/`. The operator could edit them between the planning synthesis (which already happened) and the implementation execution. Step 2 catches drift, but Step 2's halt-and-route procedure depends on the operator routing the drift correctly. If the operator routes drift back to consult (`P-draft`), the planning judgment is re-evaluated against the new text. If the operator routes it as record-and-proceed, the implementation report carries an out-of-date evidence pack. Mitigation: the Step 2 halt is structural (it stops Step 3); the operator cannot bypass it accidentally because Steps 3-5 reference the planning-time text that Step 2 has just contradicted. The implementer should also surface the drift in the terminal-facing report so the operator sees it before approving the C-ready rename.

2. **Medium: QA reviewer scope creep into skill-text style/content.** The QA reviewer agent is configured to look for "contract compliance, missed files, regressions, overscoped changes, verification gaps, unnecessary duplication" per `tamdoma-implement-issue` `## Mandatory QA Reviewer Pass`. A reviewer who reads the four global skill files at QA time and starts evaluating the ALL-of / ANY-of list wording on style or coverage grounds will produce noise that re-litigates the planning judgment. Mitigation: the QA reviewer prompt must explicitly say "the skill-text content judgment is locked at planning time; your job is verification-of-verification, not text review." This is a prompt-shape issue that the implementer controls when spawning the agent.

3. **Medium: scenario walk-through subjectivity.** Scenarios A and B require the implementer to evaluate ALL-of and ANY-of lists against hypothetical drift cases. The lists are concrete (`tamdoma-merge-issue/SKILL.md` lines 140-145 carry four ALL-of conditions and four ANY-of conditions in the planning-time text), but mapping a hypothetical scenario to each condition involves judgment. Two LLMs running the same scenario should reach the same outcome; if they do not, that is evidence the skill text is still ambiguous and the planning judgment is wrong. Mitigation: the implementer writes each condition's satisfaction rationale in one sentence per condition (eight sentences per scenario), so the QA reviewer can re-evaluate each independently. If the QA reviewer reaches a different conclusion on any condition, the implementer surfaces the disagreement and halts.

4. **Medium: `## Rollout Notes` staleness.** The implementation scaffold at line 51 says: "The implementation edits global skill files outside the framework checkout's `.claude/` tree." That is wrong post-synthesis (Fork A: no edits). The Step 1 rewrite must explicitly fix this paragraph; otherwise a check-issue reviewer reading the scaffold's notes will look for live-file edits and not find any, producing a false-negative "verification gap" finding. Mitigation: Step 1 of the recommended ordering rewrites this paragraph as part of inheriting the planning lock.

5. **Low: merge-pass interaction.** The `tamdoma-merge-issue` skill runs its pre-merge reference-index audit against framework-checkout file changes. This issue's changed file set (the `issues/I-ready-merge-audit-remediation/` tree) is not under the audit's scope, so the audit will see an empty target set and produce no drift findings. The merge will proceed to the post-merge enrichment trigger without remediation activity (`~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 134-188). This is the expected outcome; the merge-pass interaction is benign. Recording it explicitly in Step 5 prevents a future reader from interpreting the absent audit findings as a missed obligation.

6. **Low: archaeology around slug reuse.** Already recorded in the planning brief under `## Doc/Code Tensions`. The implementation phase does not introduce new archaeology; it inherits the existing acknowledgement. No mitigation needed in the implementation contract itself.

# Simpler Alternative

The simpler alternative compresses Workstreams B and C (the parity evidence pack and the two-scenario walk-through) into one combined `## Evidence` section with shorter quotations. Concretely:

- Quote only the polarity sentence at line 43 of `tamdoma-merge-issue/SKILL.md` plus the per-trigger clause headers (not the full ALL-of / ANY-of lists) for each of the four pairs. State identity at the section level rather than per-pair.
- For Scenarios A and B, write a single-sentence outcome per scenario without walking each ALL-of / ANY-of condition individually. Trust the reader to verify against the live text.

Tradeoffs:

- **Pro: smaller artifact, less duplication of the live skill text.** The implementation report becomes ~30% the length.
- **Pro: lower risk of stale quotations drifting from live text** (less text to maintain if the skill is ever re-edited downstream).
- **Con: less auditable.** A `check-issue` reviewer or `merge-issue` audit cannot verify the assertion without re-reading the live skill files. The durable artifact does not stand alone.
- **Con: the planning brief explicitly anticipates two distinct deliverables** (parity evidence pack AND behavioral scenario walk-through). Collapsing them creates a structural mismatch with the planning brief's `## Done Means`.

Ranked preference: the full evidence pack and full per-condition walk-through (Steps 3 and 4 of the recommended direction). The compressed alternative is only justified if the operator wants to minimize the implementation report's length at the cost of inspectability - and given that the artifact is markdown and not code, the size cost is trivial. Not recommended.

# Checklist

The checklist below is the Claude-position-specific contract for the implementation phase. It refines the planning brief's `## Detailed Checklist` workstreams A through E into executable steps with explicit verification handles.

## A. Implementation-time live-state re-verification

- [ ] Read `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 41-45 at implementation time; quote the live text into `implementation/plan.md` `## Parity Evidence Pack`.
- [ ] Read `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 134-188 at implementation time; quote the live text.
- [ ] Read `~/.codex/skills/tamdoma-merge-issue/SKILL.md` lines 41-45 and 134-188; quote the live text.
- [ ] Read `~/.claude/skills/merge-issue/SKILL.md` lines 97-151; quote the live text.
- [ ] Read `~/.codex/skills/merge-issue/SKILL.md` lines 97-151; quote the live text.
- [ ] For each of the five reads, compare to the planning-time text under `planning/plan.md` `## Verified State of the Skill Text (Live Surface)`. If any read diverges, halt and surface under `implementation/plan.md` `## Doc/Code Tensions` with file path, line range, planning-time text, implementation-time text, and one-line characterization.

## B. Parity Evidence Pack - populate `implementation/plan.md` `## Parity Evidence Pack`

- [ ] Sub-heading `### Pair 1: variant Claude vs variant Codex, ## Anchor Capture Format`. Quote lines 41-45 from both Claude and Codex variant copies. Assert text-identity (line endings excepted).
- [ ] Sub-heading `### Pair 2: variant Claude vs variant Codex, ## Documentation and Index Maintenance`. Quote lines 134-188 from both variant copies. Assert text-identity.
- [ ] Sub-heading `### Pair 3: base Claude vs base Codex, ## Documentation and Index Maintenance`. Quote lines 97-151 from both base copies. Assert text-identity.
- [ ] Sub-heading `### Pair 4: variant vs base, shared three-trigger structure`. Quote the trigger headers and the ALL-of / ANY-of list shape from one variant copy and one base copy. Assert structural identity. State that the variant additionally carries the audit-trigger clause anchored to `## Anchor Capture Format`, which is structurally correct because base has no audit.

## C. Behavioral Scenario Walk-Through - populate `implementation/plan.md` `## Behavioral Scenario Walk-Through`

- [ ] Sub-heading `### Scenario A: precedent-following row addition resolves to inline repair`. Setup: missing reference-index row for `dev-build-astro/test/markdown-field-fixtures/` with two sibling-precedent rows already present.
- [ ] Walk all four ALL-of conditions from `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 140-145 condition by condition. Per condition: quote the condition, state satisfaction in one sentence, cite the planning-time expectation.
- [ ] Conclude Scenario A: "All four ALL-of conditions satisfied. Resolves to inline repair under the audit-trigger clause. No operator intervention required."
- [ ] Sub-heading `### Scenario B: new Purpose / Related Docs judgment call resolves to route-back to C-fix`. Setup: new skill folder with no sibling-precedent row and Purpose prose required.
- [ ] Walk all four ANY-of conditions from `~/.claude/skills/tamdoma-merge-issue/SKILL.md` lines 140-145 (the route-back-required list, which immediately follows the ALL-of list). Per condition: quote the condition, state whether the scenario triggers it in one sentence.
- [ ] Conclude Scenario B: "ANY-of conditions triggered. Resolves to route-back to `C-fix-arch-novel-pattern-skill`. The route-back re-enters the merge lifecycle once Purpose and Related Docs are written."

## D. Framework-Checkout Interaction - populate `implementation/plan.md` `## Framework-Checkout Interaction`

- [ ] Assert: no files under the framework checkout's `.claude/` tree change during this issue. Cite `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` for the framework-engine vs global-user-skill boundary.
- [ ] Assert: no global skill files under `~/.claude/skills/` or `~/.codex/skills/` change.
- [ ] Assert: the only files this issue writes are inside `issues/I-ready-merge-audit-remediation/`.
- [ ] Assert: the merge-time reference-index audit will see an empty framework-checkout changed-file set and therefore will not trigger remediation for this issue.
- [ ] Assert: the implementation phase will not vendor any global skill into the framework checkout under `.claude/skills/`. Cite the planning brief's `## Non-Goals` for the vendoring rejection.

## E. Preservation Constraints (Regression Checklist)

- [ ] No alteration to `## Anchor Capture Format` text in either `tamdoma-merge-issue/SKILL.md` copy (the audit's mandatoriness statement at line 43 must remain intact).
- [ ] No alteration to the per-trigger clause structure in `## Documentation and Index Maintenance` of any of the four files.
- [ ] No new lifecycle prefix; the `C-fix-...` route-back prefix stays.
- [ ] No change to `.claude/docs/reference-index.md` (the audit's target surface) during this issue.
- [ ] No edit to the inert base-skill forward reference at `~/.claude/skills/merge-issue/SKILL.md` line 151 and its Codex mirror. Acknowledged doc-smell, deferred to a future issue.

## F. Mandatory QA reviewer pass

- [ ] Spawn one QA reviewer agent per `tamdoma-implement-issue` `## Mandatory QA Reviewer Pass`.
- [ ] Give the agent: `implementation/plan.md` path, the explicit scope statement ("verification-of-verification, not skill-text content review"), the four target file paths and line ranges, the planning brief's `## Done Means` list, and the regression checklist from Workstream E.
- [ ] QA reviewer task 1: re-read all four global skill files and compare against the text quoted in `## Parity Evidence Pack`. Flag any divergence.
- [ ] QA reviewer task 2: independently walk Scenarios A and B against the live skill text. Confirm each condition's satisfaction rationale matches what the implementer wrote.
- [ ] QA reviewer task 3: confirm no files outside `issues/I-ready-merge-audit-remediation/` changed during the implementation pass.
- [ ] QA reviewer task 4: confirm the framework-checkout interaction assertions in `## Framework-Checkout Interaction` are true.
- [ ] QA reviewer task 5 (negative): do NOT audit the global skill text for style or content issues - that judgment is locked at planning time and is out of scope.
- [ ] QA reviewer updates `implementation/plan.md` checklist items per `tamdoma-implement-issue` step 10.

## G. State transition

- [ ] Re-run the duplicate-state guard against the slug `merge-audit-remediation` per `tamdoma-implement-issue` `## Issue Root State`.
- [ ] Rename `I-ready-merge-audit-remediation` to `C-ready-merge-audit-remediation` in the active worktree via `git mv`.
- [ ] Apply the matching rename in the main checkout via `git mv` to honor the issue state sync rule.
- [ ] Verify exactly one prefixed root remains for the slug in each checkout.

# Verification

- The implementation phase produces no executable code, no script, no schema change, and no skill-text edit. Verification is entirely textual: re-reading source files and comparing against quoted text in `implementation/plan.md`.
- The QA reviewer pass is the primary independent verification handle. It re-reads the four global skill files and the implementation artifact at QA time and either confirms identity or flags divergence.
- `tamdoma-check-issue` in the `C-ready` state runs a separate review pass against the completed implementation artifact. It reads the same files and applies the check-phase lenses (`.claude/docs/validation.md`) to the verification report itself.
- The merge-time audit (`tamdoma-merge-issue` pre-merge reference-index audit) will not produce drift findings, because no framework-checkout files changed. This is a verification handle by absence: if the audit produces findings, the implementation phase violated its `## Framework-Checkout Interaction` assertions.

## Rebuttal Addendum

Written in response to Codex's independent implementation position in `codex.md`. The two positions converge on Fork A, on the scaffold-staleness problem, on the halt-on-drift posture, on the two-scenario walk-through structure, on the base-skill forward-reference deferral, and on the no-skill-text-edits constraint. The rebuttal targets three deltas where Codex's framing is stronger than mine, two real gaps in Codex's recommended direction, and one structural preference that synthesis should resolve in favor of the more inspectable form.

### Deltas I concede to Codex

**1. Heading + line-anchor identification instead of bare line numbers.** Codex's Risk 3 correctly flags that line numbers alone are not a stable contract: a harmless preceding edit invalidates the reasoning even though the substantive content is unchanged. My recommended direction quoted line ranges (`lines 41-45`, `lines 134-188`, `lines 97-151`) as if they were the contract. They are descriptive navigation, not the contract. I concede: the durable artifact should identify each section by heading anchor first (`## Anchor Capture Format`, `## Documentation and Index Maintenance`, the ALL-of inline-repair eligibility list, the ANY-of route-back-required list) and treat line ranges as drift-tolerant navigation hints. Adopt for the `## Parity Evidence Pack` sub-headings and the Scenario A / B condition references.

**2. Concrete comparison mechanism using `git --no-pager diff --no-index --ignore-space-at-eol`.** My recommended direction said "Verified by manual side-by-side read at implementation time." That is weaker than necessary and gives a check-issue or QA reviewer no reproducible artifact to re-run. Codex's checklist items 5-6 use `git --no-pager diff --no-index --ignore-space-at-eol` to compare each pair, producing deterministic, line-ending-tolerant output that quotes directly into `## Parity Evidence Pack`. This is also the host project's standing convention for non-interactive git diff usage. I concede: the parity evidence pack should carry the diff command and its output (typically empty plus a CRLF/LF warning) as the identity-assertion evidence, not a manual-read claim.

**3. Live-trigger fixture framing for Scenario A.** My Scenario A used a hypothetical fixture name (`dev-build-astro/test/markdown-field-fixtures/`). Codex's Step 4 cites the actual live trigger from the `D-merge-section-markdown-piping` merge per the planning brief's `## Judge Synthesis`. The live-trigger framing is more grounded and lets a reader compare the scenario walk-through against the historical case that produced this issue, rather than against a made-up case that may not capture the same shape. Adopt the live-trigger framing.

### Real gaps in Codex's recommended direction

**1. Codex omits the mandatory QA reviewer pass entirely.** The `tamdoma-implement-issue` skill's `## Mandatory QA Reviewer Pass` makes the QA reviewer agent spawn mandatory before the `I-ready -> C-ready` transition; the implementer cannot skip it. Codex's seven-step recommended direction ends at the halt-on-drift posture and the base-skill deferral - no QA reviewer step appears. This is a hard gap: an implementation pass that does not spawn the QA reviewer agent violates the implementation skill's contract and would be caught (correctly) by `tamdoma-check-issue` (`.claude/docs/validation.md`). My Step 7 fills this gap and adds the explicit "verification-of-verification, not skill-text content review" scope statement that prevents the QA reviewer from re-litigating the planning judgment by treating the global skill files as fresh code to review. Synthesis should adopt my Step 7 verbatim, including the scope statement, otherwise the QA reviewer will reflexively produce style or coverage findings against ALL-of / ANY-of list wording and re-open the locked planning judgment as a side effect.

**2. Codex omits the state transition rename.** The implementation phase is not complete when the parity evidence pack and the two scenario walk-throughs are written; it is complete when the issue root is renamed from `I-ready-merge-audit-remediation` to `C-ready-merge-audit-remediation` in both the active worktree and the main checkout per the Issue State Sync Rule, with the duplicate-state guard re-run before the rename. Codex's recommended direction does not mention this rename, and Codex's checklist does not include it. My Step 8 carries it explicitly with `git mv` plus the duplicate-state-guard re-run, anchored to `tamdoma-implement-issue`'s `## Issue Root State`. Without this step, the lifecycle stalls at `I-ready` even after the implementation work is done, and `tamdoma-check-issue` has no entry trigger. Synthesis should adopt my Step 8.

### Structural preference: per-condition walk-through vs single conclusion

My Step 4 walks each ALL-of / ANY-of condition individually - one sentence per condition, four conditions per list, two scenarios, total eight sentences per scenario. Codex's Steps 4-5 land on the scenario outcome in a single conclusion ("satisfies every ALL-of inline-repair condition and none of the ANY-of route-back conditions"). The planning brief's `## Detailed Checklist` C.1 says "step-by-step," which authorizes the per-condition walk over the summary form. I prefer the per-condition structure on three grounds:

- **Inspectability.** A check-issue reviewer or the QA reviewer can re-evaluate each condition independently against the live skill text. A disagreement on any single condition surfaces immediately rather than hiding inside a "satisfies every condition" summary.
- **Drift detection.** If the skill text is ever re-edited to add or remove conditions, the per-condition walk shows the change as an empty condition or an unfamiliar new condition rather than as a silent mismatch in the summary.
- **Cost is trivial.** Eight sentences per scenario is sixteen sentences total. The artifact is markdown, not code; size cost is negligible against the inspectability gain.

Not a fork that needs operator resolution. Synthesis should default to per-condition walk-through and only collapse to Codex's summary form if the operator explicitly requests a shorter artifact.

### Net merged position

Synthesis should adopt: (a) Codex's heading-plus-line-anchor identification convention; (b) Codex's `git --no-pager diff --no-index --ignore-space-at-eol` comparison mechanism with diff output captured in `## Parity Evidence Pack`; (c) Codex's live-trigger fixture framing for Scenario A; (d) my per-condition walk-through structure for Scenarios A and B; (e) my Step 7 QA reviewer pass with the explicit "verification-of-verification" scope statement; (f) my Step 8 state transition rename in both checkouts with the duplicate-state-guard re-run. Everything else converges. No operator fork remains.

## Addendum Log

- 2026-05-25 - Claude implementation consultant file written with substantive first independent implementation position. Position inherits the planning brief's Fork A lock and translates Workstreams A through E into an executable seven-step implementation contract: (1) inherit planning lock into `implementation/plan.md` scaffold, (2) implementation-time live-state re-verification, (3) populate `## Parity Evidence Pack` (four file-pair sub-headings with full quotations), (4) populate `## Behavioral Scenario Walk-Through` (two scenarios with condition-by-condition rationale), (5) populate `## Framework-Checkout Interaction` (five assertions about non-touched surfaces), (6) carry preservation constraints into `## Regression Checklist`, (7) spawn the mandatory QA reviewer with explicit "verification-of-verification, not skill-text content review" scope. Six risks recorded, severity-ordered. Simpler alternative considered (compressed evidence pack) and rejected for inspectability reasons. Awaits Codex's independent implementation position before the rebuttal round.
- 2026-05-25 - Claude rebuttal addendum written against Codex's independent implementation position. Concedes three deltas to Codex (heading + line-anchor identification over bare line numbers, `git --no-pager diff --no-index --ignore-space-at-eol` as the comparison evidence mechanism, live-trigger fixture framing for Scenario A). Flags two real gaps in Codex's recommended direction (omitted QA reviewer pass with required scope statement; omitted `I-ready -> C-ready` state transition rename with duplicate-state-guard re-run). Defends per-condition walk-through structure on inspectability, drift detection, and trivial-cost grounds. Net merged position laid out; no operator fork remains. Phase eligible to advance from `I-draft` to `I-synth` once Codex's rebuttal addendum is also written.
