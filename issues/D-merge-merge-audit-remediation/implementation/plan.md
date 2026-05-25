# Implementation Brief

This brief is the executable contract for the bounded verification-pass implementation of the merge-audit-remediation issue. It inherits Fork A from `planning/plan.md` and resolves the merged consult position into a single eight-step execution structure that `tamdoma-implement-issue` can pick up and run end to end without re-litigating any consultant deltas.

## Inherited Intent Snapshot

- Requested change: Verify (without editing) that the four global skill files in scope already implement option (c) from the seed's `## Recommended Direction`, and record the verification durably so `tamdoma-check-issue` and `tamdoma-merge-issue` can inspect it.
- Execution outcome sought: One coherent reference-index sync behavior expressed in the live skill text, with a parity evidence pack and a two-scenario behavioral walk-through recorded inside `implementation/plan.md`, and no edits to any global skill file or framework-checkout file.
- Why this implementation matters now: The planning phase locked Fork A as a bounded verification pass. The seed's contradiction is empirically already remediated; what this phase records is the durable evidence that the remediation holds across the parity surface and that the two behavioral outcomes (inline repair, route-back to `C-fix`) reach the right conclusion against the live skill text.
- Constraints and exclusions: No edits to any of the four global skill files unless implementation-time re-verification surfaces drift. No edits to `.claude/docs/reference-index.md`. No new lifecycle prefix. No new schema or hook-level enforcement. No vendoring of global skills into the framework checkout under `.claude/skills/`. No modification to `consult-issue`, `implement-issue`, `check-issue`, or `explain-issue` skills. Preserve the inert base-skill forward reference at `~/.claude/skills/merge-issue/SKILL.md` and its Codex mirror as a deferred doc-smell.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. The substantive remediation work already shipped in prior edits; this phase records durable evidence rather than adding new code or new abstraction.
- Execution trigger: Synthesis is complete; operator approval advances the issue from `I-synth` to `I-ready`, after which `tamdoma-implement-issue` executes this brief end to end.

## Implementation Scope

Read all four global skill files at implementation time. Identify each in-scope section by heading anchor first and line range second (line ranges are drift-tolerant navigation, not contracts). Run pairwise `git --no-pager diff --no-index --ignore-space-at-eol` comparisons across the variant pair, the base pair, and the variant-vs-base shared structure. Quote only the decisive clauses needed for the two behavioral walks (the polarity sentence, the four ALL-of inline-repair conditions, the four ANY-of route-back conditions). Walk Scenarios A and B condition by condition against the ALL-of and ANY-of lists. Record the framework-checkout interaction. Spawn the mandatory QA reviewer with explicit verification-of-verification scope. Rename the issue root in both checkouts on QA clearance.

## Non-Goals

- No changes to `consult-issue`, `implement-issue`, `check-issue`, `explain-issue`, `seed-issue`, or `merge-issue` skill families.
- No changes to `.claude/docs/reference-index.md` format or content.
- No new lifecycle prefix introduction; the `C-fix-...` route-back prefix stays.
- No new schema or hook-level enforcement of the contract.
- No vendoring of any of the four affected global skills into the framework checkout under `.claude/skills/`.
- No edit to the inert base-skill forward reference at `~/.claude/skills/merge-issue/SKILL.md` and its Codex mirror.
- No re-litigation of the planning judgment by the QA reviewer.
- No silent rewind from an `I-*` prefix back to `P-draft` on implementation-time drift; halt and record under blocked status instead, and require explicit operator routing.

## Deliverables

- A populated `## Parity Evidence Pack` inside `implementation/plan.md` carrying, per file pair, the heading anchor, the current-time line range, the exact `git --no-pager diff --no-index --ignore-space-at-eol` command run, and the command output (typically empty plus a CRLF/LF warning). The decisive clauses are quoted once from the variant Claude copy and referenced by anchor in the scenarios.
- A populated `## Behavioral Scenario Walk-Through` inside `implementation/plan.md` with two scenarios, each walked condition-by-condition against the ALL-of and ANY-of lists from the live skill text. Scenario A uses the live trigger from `D-merge-section-markdown-piping`.
- A populated `## Framework-Checkout Interaction` inside `implementation/plan.md` with five explicit assertions about non-touched surfaces, anchored to the framework vocabulary surfaces.
- A completed mandatory QA reviewer pass per `tamdoma-implement-issue` `## Mandatory QA Reviewer Pass`, with scope explicitly bounded to verification-of-verification.
- A renamed issue root `I-ready-merge-audit-remediation -> C-ready-merge-audit-remediation` in both the active worktree and the main checkout once the QA pass clears.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. The artifact is markdown; quote only the decisive clauses needed for the behavioral walks, not full sections. Identity assertion lives in the diff output, not in duplicated source text.

## Risks

Severity-ordered:

1. **High: live-state drift between planning-time text and implementation-time text.** The four global skill files are user-editable surfaces under `~/.claude/skills/` and `~/.codex/skills/`. Step 2 catches drift via pairwise diffs against the planning-time text quoted in `planning/plan.md` `## Verified State of the Skill Text (Live Surface)`. On drift: halt, record the drift under `implementation/plan.md` `## Doc/Code Tensions` with file path, heading anchor, line range, and the diff output, and set the implementation status to `Blocked` per the blocked-state convention. Do NOT auto-rewind to `P-draft`; the operator decides whether the drift requires reopening planning explicitly. The lifecycle does not encode silent planning rewind from an `I-*` prefix.
2. **Medium: QA reviewer scope creep into skill-text content.** Mitigation: the QA reviewer prompt carries the explicit scope statement verbatim (Step 7 below) and is given only the four target file paths plus heading anchors as bounded targets. The QA agent is structurally barred from style or coverage findings against the global skill text.
3. **Medium: scenario walk-through subjectivity.** Each scenario walks each ALL-of or ANY-of condition individually, with a one-sentence satisfaction rationale per condition. The QA reviewer re-evaluates each condition independently; a per-condition disagreement halts the pass and surfaces the disagreement rather than hiding inside a summary outcome.
4. **Low: merge-pass interaction.** The `tamdoma-merge-issue` pre-merge reference-index audit operates on framework-checkout file changes. This issue's changed-file set is the active issue root, which is not under the audit's scope. The audit will see an empty target set and produce no remediation activity. Recording this explicitly in Step 5 prevents a future reader from interpreting absent audit findings as a missed obligation.
5. **Low: slug-reuse archaeology.** Already recorded in `planning/plan.md` `## Doc/Code Tensions`. No new mitigation needed at the implementation layer.

## Ordered Execution Structure

`tamdoma-implement-issue` executes the following ordered steps against this brief once the issue advances from `I-synth` to `I-ready`:

**Step 1: Inherit the synthesized contract.** Confirm `implementation/plan.md` carries this synthesized content unchanged; populate the placeholder sections (`## Parity Evidence Pack`, `## Behavioral Scenario Walk-Through`, `## Framework-Checkout Interaction`) as each subsequent step completes. Do not edit other content sections during execution.

**Step 2: Implementation-time live-state re-verification.** Read all four global skill files. Identify the in-scope sections by heading anchor:

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` - `## Anchor Capture Format` (planning-time line 41) and `## Documentation and Index Maintenance` (planning-time line 134), including the inline-repair ALL-of list (planning-time line 140) and the route-back ANY-of list (planning-time line 147).
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` - same heading anchors at the same planning-time line ranges.
- `~/.claude/skills/merge-issue/SKILL.md` - `## Documentation and Index Maintenance` (planning-time line 97), including the same ALL-of and ANY-of lists.
- `~/.codex/skills/merge-issue/SKILL.md` - same heading anchor.

Run pairwise `git --no-pager diff --no-index --ignore-space-at-eol` for the three pairs in Step 3. Capture each command's exit status and output. On any non-empty content diff (beyond CRLF/LF line-ending warnings), halt: write the divergence under `implementation/plan.md` `## Doc/Code Tensions` with file path, heading anchor, planning-time line range, current-time line range, and the diff output. Set the implementation status to `Blocked`, `Blocked by: implementation-time drift from planning-time text`, `Unblocks when: operator routes the drift explicitly in the current implementation lane`. Do not proceed to Step 3 until the operator routes the drift.

**Step 3: Populate `## Parity Evidence Pack`.** Inside `implementation/plan.md`, populate the four sub-headings. For each pair, record the heading anchor, the current-time line range, the exact diff command run, and the command's output (typically empty plus a CRLF/LF warning). The diff output IS the identity assertion; do not duplicate the full source text in the artifact.

- `### Pair 1: variant Claude vs variant Codex.` Diff `~/.claude/skills/tamdoma-merge-issue/SKILL.md` against `~/.codex/skills/tamdoma-merge-issue/SKILL.md` (line-ending-tolerant).
- `### Pair 2: base Claude vs base Codex.` Diff `~/.claude/skills/merge-issue/SKILL.md` against `~/.codex/skills/merge-issue/SKILL.md` (line-ending-tolerant).
- `### Pair 3: variant vs base, shared three-trigger structure.` The diff is not expected to be empty (variant carries `## Anchor Capture Format`, base does not). Identify the trigger-clause shape (the three boldfaced trigger headers and the ALL-of / ANY-of lists) and assert structural identity on the shared per-trigger clauses. Assert that the variant additionally carries the audit-trigger clause anchored to `## Anchor Capture Format`, and base does not - this is structurally correct because base has no audit.
- `### Decisive clauses (quoted from variant Claude).` Quote, once: the polarity sentence inside `## Anchor Capture Format` (the "Remediation of any detected drift is governed by..." sentence), the four ALL-of inline-repair-eligibility conditions, and the four ANY-of route-back-required conditions. These are the only source-text quotations the artifact carries; Scenarios A and B reference them by anchor.

**Step 4: Populate `## Behavioral Scenario Walk-Through`.** Inside `implementation/plan.md`, populate two sub-headings, each walking conditions one at a time with one sentence of rationale per condition.

- `### Scenario A: precedent-following row addition resolves to inline repair (live trigger from D-merge-section-markdown-piping).` Concrete setup: a merge boundary detects that the directory `dev-build-astro/test/markdown-field-fixtures/` (the actual live trigger from the section-markdown-piping merge per `planning/plan.md` `## Judge Synthesis`) is in the changed-file set but missing from `.claude/docs/reference-index.md`, while two sibling rows already exist with established Purpose and Related Docs columns. Walk each of the four ALL-of inline-repair-eligibility conditions condition by condition: quote the condition (referencing the `### Decisive clauses` block in `## Parity Evidence Pack`), state in one sentence why the scenario satisfies it. Conclude: "All four ALL-of conditions satisfied. Resolves to inline repair under the audit-trigger clause. No operator intervention required."
- `### Scenario B: new Purpose / Related Docs judgment call resolves to route-back to C-fix.` Concrete setup: a merge boundary detects a new skill folder (e.g., `arch-novel-pattern-skill/`) in the changed-file set with no sibling-precedent row and requiring new Purpose prose. Walk each of the four ANY-of route-back-required conditions condition by condition: quote the condition, state in one sentence whether the scenario triggers it. Conclude: "ANY-of conditions triggered. Resolves to route-back to `C-fix-<slug>`. Re-enters the merge lifecycle once Purpose and Related Docs are written."

**Step 5: Populate `## Framework-Checkout Interaction`.** Inside `implementation/plan.md`, write five assertions:

(a) No files under the framework checkout's `.claude/` tree change during this issue.
(b) No global skill files under `~/.claude/skills/` or `~/.codex/skills/` change.
(c) The only files this issue writes are inside the active issue root at the time of execution (i.e., `issues/<active-state-prefix>-merge-audit-remediation/`), specifically `implementation/plan.md` and the consultant files.
(d) The merge-time reference-index audit defined by `tamdoma-merge-issue` operates only on framework-checkout files and therefore will not fire for this issue.
(e) The implementation phase will not vendor any global skill into the framework checkout under `.claude/skills/`.

Anchor (a), (b), (d), (e) with `.claude/docs/llm-context.md` (framework-engine vs global-user-skill boundary) and `.claude/docs/framework-overview.md` (framework-engine zone definition).

**Step 6: Honor the regression checklist.** No active execution work in this step. The QA reviewer pass (Step 7) verifies it by confirming the implementer touched none of the listed surfaces.

**Step 7: Spawn the mandatory QA reviewer agent** per `tamdoma-implement-issue` `## Mandatory QA Reviewer Pass`. The QA prompt MUST include the following scope statement verbatim:

> "This is verification-of-verification. The skill-text content judgment is locked at planning time and is out of scope. Your job is to re-read the four global skill files and the implementation artifact, confirm the recorded comparisons and scenario outcomes match live state, and confirm no files outside the active issue root changed during execution. Do NOT audit the global skill text for style or content issues."

The QA agent receives:

- The path to this `implementation/plan.md` after Steps 1-6 are populated.
- The four target global skill file paths and their heading anchors.
- The active issue root path at the time of execution.
- The `## Regression Checklist` below as the bounded non-touch surface.

The QA agent performs five tasks:

1. Re-read all four global skill files; compare against the diff output in `## Parity Evidence Pack`. Flag any divergence.
2. Independently walk Scenarios A and B against the live skill text. Confirm each per-condition rationale matches the implementer's. Halt and surface any per-condition disagreement.
3. Confirm no files outside the active issue root changed during execution.
4. Confirm the five `## Framework-Checkout Interaction` assertions are true.
5. (Negative) Do NOT audit the global skill text for style or content.

The QA agent updates `implementation/plan.md` checklist items per `tamdoma-implement-issue` step 10. Any halt by the QA agent blocks Step 8.

**Step 8: State transition.** Re-run the duplicate-state guard against the slug `merge-audit-remediation` per `tamdoma-implement-issue` `## Issue Root State`. Rename `I-ready-merge-audit-remediation` to `C-ready-merge-audit-remediation` via `git mv` in the active worktree, then apply the matching `git mv` in the main checkout per the Issue State Sync Rule. Verify exactly one prefixed root remains for the slug in each checkout after the rename.

## Parity Evidence Pack

Populated on 2026-05-25 during `tamdoma-implement-issue` execution.

### Pair 1: variant Claude vs variant Codex

Heading anchors:

- `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` - `## Anchor Capture Format` lines 41-45; `## Documentation and Index Maintenance` lines 134-188.
- `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` - `## Anchor Capture Format` lines 41-45; `## Documentation and Index Maintenance` lines 134-188.

Command:

```powershell
git --no-pager diff --no-index --ignore-space-at-eol C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md
```

Exit status: `0`.

Output:

```text
warning: in the working copy of 'C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md', LF will be replaced by CRLF the next time Git touches it
```

Conclusion: no content diff; the variant Claude and variant Codex copies are text-identical on the full file, with only line-ending warnings reported by Git.

### Pair 2: base Claude vs base Codex

Heading anchors:

- `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` - `## Documentation and Index Maintenance` lines 97-151.
- `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` - `## Documentation and Index Maintenance` lines 97-151.

Command:

```powershell
git --no-pager diff --no-index --ignore-space-at-eol C:\Users\ijura\.claude\skills\merge-issue\SKILL.md C:\Users\ijura\.codex\skills\merge-issue\SKILL.md
```

Exit status: `0`.

Output:

```text
warning: in the working copy of 'C:\Users\ijura\.claude\skills\merge-issue\SKILL.md', LF will be replaced by CRLF the next time Git touches it
warning: in the working copy of 'C:\Users\ijura\.codex\skills\merge-issue\SKILL.md', LF will be replaced by CRLF the next time Git touches it
```

Conclusion: no content diff; the base Claude and base Codex copies are text-identical on the full file, with only line-ending warnings reported by Git.

### Pair 3: variant vs base shared three-trigger structure

Heading anchors:

- Variant shared section: `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` - `## Documentation and Index Maintenance` lines 134-188.
- Base shared section: `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` - `## Documentation and Index Maintenance` lines 97-151.

Extraction and comparison command:

```powershell
$variantSection = Join-Path $env:TEMP 'merge-audit-variant-doc-section.txt'; $baseSection = Join-Path $env:TEMP 'merge-audit-base-doc-section.txt'; (Get-Content C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md)[133..187] | Set-Content -Path $variantSection; (Get-Content C:\Users\ijura\.claude\skills\merge-issue\SKILL.md)[96..150] | Set-Content -Path $baseSection; git --no-pager diff --no-index --ignore-space-at-eol $variantSection $baseSection; $code = $LASTEXITCODE; Remove-Item $variantSection,$baseSection; exit $code
```

Exit status: `0`.

Output:

```text

```

Conclusion: the shared `## Documentation and Index Maintenance` section is text-identical between the variant and base. The variant additionally carries `## Anchor Capture Format` at lines 41-45; the base intentionally does not because the base skill does not own the Tamdoma framework reference-index audit.

### Decisive clauses (quoted from variant Claude)

Anchor-capture polarity sentence, `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` line 43:

> Remediation of any detected drift is governed by `## Documentation and Index Maintenance` below, which carries explicit per-trigger clauses for pre-merge audit drift, post-merge enrichment, and the route-back fallback.

Inline-repair eligibility, lines 140-145:

- "the change is a row addition, row removal, or path correction in `.claude/docs/reference-index.md`,"
- "the new or corrected row can be derived from the changed-file set plus the existing index, by following at least one clear sibling-precedent row already in the index (same hierarchy level, same column shape, same Related Docs vocabulary),"
- "the repair adds no new framework-intent decisions about which other skills consume the changed file or which docs cross-reference it,"
- "the repair requires no new prose beyond what pattern-matching the sibling precedent produces."

Route-back requirement, lines 147-152:

- "the change introduces a new abstraction type, library, contract, or schema with no clear sibling precedent in the existing index,"
- "the Purpose column needs new prose describing the changed file's framework intent,"
- "the Related Docs column needs cross-references the existing index does not yet establish,"
- "the change involves removing or renaming a row whose downstream consumers are not unambiguously identified by the changed-file set alone."

## Behavioral Scenario Walk-Through

Populated on 2026-05-25 during `tamdoma-implement-issue` execution.

### Scenario A: precedent-following row addition resolves to inline repair (live trigger from D-merge-section-markdown-piping)

Concrete setup: a merge boundary detects that `.claude/skills/dev-build-astro/test/markdown-field-fixtures/` is in the changed-file set but missing from `.claude/docs/reference-index.md`. Sibling fixture rows already exist for `.claude/skills/dev-build-astro/test/canonical-data-source-fixtures/` and `.claude/skills/dev-build-astro/test/image-prop-wiring/`, establishing the same hierarchy level, table shape, and Related Docs vocabulary.

- Inline condition 1: "the change is a row addition, row removal, or path correction in `.claude/docs/reference-index.md`," is satisfied because the detected drift is one missing reference-index row for a changed fixture directory.
- Inline condition 2: "the new or corrected row can be derived from the changed-file set plus the existing index, by following at least one clear sibling-precedent row already in the index (same hierarchy level, same column shape, same Related Docs vocabulary)," is satisfied because the adjacent `dev-build-astro/test/*` fixture rows define the row shape and Related Docs vocabulary to copy.
- Inline condition 3: "the repair adds no new framework-intent decisions about which other skills consume the changed file or which docs cross-reference it," is satisfied because the sibling fixture rows already establish the consuming docs pattern for dev-build-astro fixture coverage.
- Inline condition 4: "the repair requires no new prose beyond what pattern-matching the sibling precedent produces." is satisfied because the Purpose and Related Docs cells can be derived from the sibling fixture-row pattern rather than authored as new framework prose.

All four ALL-of conditions satisfied. Resolves to inline repair under the audit-trigger clause. No operator intervention required.

### Scenario B: new Purpose / Related Docs judgment call resolves to route-back to C-fix

Concrete setup: a merge boundary detects a new skill folder such as `.claude/skills/arch-novel-pattern-skill/` in the changed-file set. No sibling-precedent row establishes the Purpose prose or Related Docs vocabulary for the new abstraction.

- Route-back condition 1: "the change introduces a new abstraction type, library, contract, or schema with no clear sibling precedent in the existing index," is triggered because the new skill folder presents a new framework surface without a clear sibling-precedent row.
- Route-back condition 2: "the Purpose column needs new prose describing the changed file's framework intent," is triggered because the new skill's purpose must be authored from framework intent rather than copied from a row pattern.
- Route-back condition 3: "the Related Docs column needs cross-references the existing index does not yet establish," is triggered when no existing row establishes which docs should govern the new skill.
- Route-back condition 4: "the change involves removing or renaming a row whose downstream consumers are not unambiguously identified by the changed-file set alone." is not triggered in this setup because the setup is an addition, not a removal or rename.

ANY-of conditions triggered. Resolves to route-back to `C-fix-<slug>`. Re-enters the merge lifecycle once Purpose and Related Docs are written.

## Framework-Checkout Interaction

Populated on 2026-05-25 during `tamdoma-implement-issue` execution. The assertions are anchored to `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`, which define the checkout `.claude/` tree as the framework engine zone and separate it from issue artifacts and global user-skill sources.

- No files under the framework checkout's `.claude/` tree change during this issue.
- No global skill files under `C:\Users\ijura\.claude\skills\` or `C:\Users\ijura\.codex\skills\` change during this issue.
- The only files this issue writes during implementation are inside the active issue root at execution time, `issues/I-ready-merge-audit-remediation/`, specifically the implementation artifact and consultant files already carried by the issue lifecycle.
- The merge-time reference-index audit defined by `tamdoma-merge-issue` operates on framework-checkout file changes, so it is not expected to fire for this issue's issue-artifact-only changed-file set.
- The implementation phase does not vendor any global skill into the framework checkout under `.claude/skills/`.

## Review Addendum

- Last review date: 2026-05-25
- Checked by agent: Claude (second-pass check after Codex's first check pass)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-merge-audit-remediation
- Summary: Independent second-pass contract review confirms no implementation findings. Replayed the two pairwise diffs (variant Claude vs variant Codex; base Claude vs base Codex) — exit 0, only CRLF/LF line-ending warnings emitted. Re-read the decisive clauses at variant `## Anchor Capture Format` line 43, the ALL-of inline-repair list at lines 142-145, and the ANY-of route-back list at lines 149-152, and confirmed text identity with the quotations in `## Parity Evidence Pack` `### Decisive clauses`. Independently re-walked Scenarios A and B condition-by-condition against the live ALL-of and ANY-of lists; per-condition outcomes match the implementer's. Worktree `git diff HEAD` shows changes confined to the active issue root `issues/D-merge-merge-audit-remediation/` and the HEAD-side `issues/P-draft-merge-audit-remediation/` rename sources; no files under the framework checkout's `.claude/` tree, `~/.claude/skills/`, or `~/.codex/skills/` are modified. One non-blocking cosmetic observation (see Fix Checklist sub-item). Issue stays at `D-merge-merge-audit-remediation`.

### Fix Checklist

- [x] No required fixes for merge readiness. Substantive verification re-runs all match the implementer's recorded results.
  - [x] Pair 1 diff (variant Claude vs variant Codex `tamdoma-merge-issue/SKILL.md`) re-run: exit 0, only CRLF/LF warnings. Identity confirmed.
  - [x] Pair 2 diff (base Claude vs base Codex `merge-issue/SKILL.md`) re-run: exit 0, only CRLF/LF warnings. Identity confirmed.
  - [x] Variant Claude `## Anchor Capture Format` line 43 polarity sentence re-read; matches the quotation in `### Decisive clauses` verbatim.
  - [x] Variant Claude ALL-of inline-repair conditions re-read at lines 142-145 (lead-in at line 140 "A drift kind is inline-repair eligible when ALL of:"); four conditions match the artifact's quotation.
  - [x] Variant Claude ANY-of route-back conditions re-read at lines 149-152 (lead-in at line 147 "A drift kind is route-back required when ANY of:"); four conditions match the artifact's quotation.
  - [x] Base Claude `## Documentation and Index Maintenance` re-read at lines 97-151; shared per-trigger clause structure matches the variant, base correctly has no `## Anchor Capture Format`.
  - [x] Scenario A re-walked against the live ALL-of list: all four conditions satisfied by the sibling-precedent `dev-build-astro/test/markdown-field-fixtures/` row-addition setup. Resolves to inline repair. Matches the implementer.
  - [x] Scenario B re-walked against the live ANY-of list: conditions 1, 2, 3 triggered (new abstraction without sibling precedent; Purpose prose required; new Related Docs cross-references). Condition 4 (removal/rename with ambiguous downstream consumers) not triggered because the setup is an addition. ANY-of clause holds; resolves to route-back. Matches the implementer.
  - [x] Framework-checkout boundary re-verified: `git diff --name-only HEAD` in the worktree shows changes only under `issues/D-merge-merge-audit-remediation/` and the HEAD-side `issues/P-draft-merge-audit-remediation/` rename sources; no files outside the active issue root touched.

### Non-blocking observations

- [ ] Cosmetic: `## Framework-Checkout Interaction` assertion (c) hardcodes the active issue root as `issues/I-ready-merge-audit-remediation/` instead of using the dynamic phrasing the synthesized contract recommended (`issues/<active-state-prefix>-merge-audit-remediation/`). The assertion's truth claim is preserved by the inline qualifier "at execution time" — the root was `I-ready-...` at execution time — but the hardcoded prefix will read as stale for a future reader inspecting the artifact post-merge. Clean-up is optional and does not block merge.

## Regression Checklist

- [x] No alteration to `## Anchor Capture Format` text in either `tamdoma-merge-issue/SKILL.md` copy; the audit's mandatoriness statement remains intact.
- [x] No alteration to the per-trigger clause structure in `## Documentation and Index Maintenance` of any of the four files.
- [x] No new lifecycle prefix; the `C-fix-...` route-back prefix stays.
- [x] No change to `.claude/docs/reference-index.md` (the audit's target surface) during this issue.
- [x] No edit to the inert base-skill forward reference at `~/.claude/skills/merge-issue/SKILL.md` and its Codex mirror; acknowledged doc-smell deferred to a future issue.
- [x] No file under the framework checkout's `.claude/` tree changes during this issue.
- [x] No file under `~/.claude/skills/` or `~/.codex/skills/` changes during this issue.
- [x] No vendoring of any global skill into the framework checkout under `.claude/skills/`.

## Rollout Notes

The implementation phase produces a written verification artifact inside `implementation/plan.md` and changes no files under `~/.claude/skills/`, `~/.codex/skills/`, or the framework checkout's `.claude/` tree. The merge-time reference-index audit defined by `tamdoma-merge-issue` operates on framework-checkout file changes and will see an empty target set for this issue's changed file set; the audit therefore will not trigger remediation for this issue and will not produce drift findings. The only durable surfaces this phase writes are inside the active issue root.

## Done Means

- All four global skill files re-read at implementation time and pairwise-compared via `git --no-pager diff --no-index --ignore-space-at-eol`. No content diff observed beyond CRLF/LF line-ending warnings, OR drift surfaced under `## Doc/Code Tensions` with `Status: Blocked`.
- `## Parity Evidence Pack` populated with heading anchors, current-time line ranges, diff commands, diff outputs, and the decisive-clause quotations.
- `## Behavioral Scenario Walk-Through` populated with both scenarios walked condition-by-condition; Scenario A concludes inline-repair; Scenario B concludes route-back to `C-fix`.
- `## Framework-Checkout Interaction` populated with all five assertions, each anchored to the framework vocabulary surfaces.
- Mandatory QA reviewer pass complete; all five QA tasks executed; checklist items updated; no halts surfaced.
- Issue root renamed `I-ready-merge-audit-remediation -> C-ready-merge-audit-remediation` in both active worktree and main checkout; duplicate-state guard re-run; exactly one prefixed root per checkout.

## Doc/Code Tensions

None observed during the implementation grounding pass. The planning-phase `## Doc/Code Tensions` entries (historical archaeology around slug reuse; the inert base-skill forward reference; the seed's already-remediated contradiction claim) are inherited; they do not introduce execution-time obligations.

## Addendum Log

- 2026-05-25 - Scaffold created. Awaits planning-phase decision lock before population.
- 2026-05-25 - Implementation synthesis complete. `plan.md` rewritten from scaffold into the executable bounded-verification contract for Fork A. The merged decision adopts Codex's heading + line-anchor identification, Codex's `git --no-pager diff --no-index --ignore-space-at-eol` comparison mechanism, Codex's live-trigger fixture framing for Scenario A, Codex's halt-and-record-under-blocked-status drift handling (no auto-rewind to `P-draft`), Codex's dynamic active-issue-root phrasing for QA scope, Codex's compact evidence-pack form (heading anchors + diff output + decisive-clause quotation only), Claude's per-condition walk-through structure for Scenarios A and B, Claude's mandatory QA reviewer pass with the explicit verification-of-verification scope statement, and Claude's state-transition rename step with duplicate-state-guard re-run. No operator-facing fork remained at synthesis time. Issue root advances from `I-draft` to `I-synth` pending operator approval; on approval, advances to `I-ready` and `tamdoma-implement-issue` executes.
- 2026-05-25 - QA pass complete. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Re-read the four global skill targets, replayed parity and scenario verification, confirmed changed-file and framework-checkout boundaries, and updated the verified regression checklist items.
- 2026-05-25 - State transition complete. Duplicate-state guard re-run after QA clearance; issue root renamed from `I-ready-merge-audit-remediation` to `C-ready-merge-audit-remediation` in both the active worktree and main checkout, with exactly one prefixed root remaining in each checkout.
- 2026-05-25 - Check pass complete. Checked by agent: Codex. Checker LLM: Codex (GPT-5). Addendum authored by: Codex. No findings; live parity diffs, scenario outcomes, framework anchors, regression checklist, and changed-state boundaries passed review. Issue advances to `D-merge-merge-audit-remediation`.
- 2026-05-25 - Second check pass complete. Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude. Independently replayed both pairwise diffs (exit 0, CRLF/LF warnings only), re-read decisive clauses at variant `## Anchor Capture Format` line 43 and the ALL-of / ANY-of lists at lines 140-152, re-walked Scenarios A and B condition-by-condition against the live skill text, and re-verified the changed-file boundary against the worktree's `git diff HEAD` output. No required fixes for merge readiness. One non-blocking cosmetic observation recorded (hardcoded `I-ready-...` path in `## Framework-Checkout Interaction` assertion (c) where the synthesized contract recommended dynamic phrasing). Issue stays at `D-merge-merge-audit-remediation`.

## Framework Anchors

### Skills

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (Claude's variant copy; the live verification target).
- `~/.claude/skills/merge-issue/SKILL.md` (Claude's base copy; the live verification target).
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` (Codex's variant copy; the live verification target).
- `~/.codex/skills/merge-issue/SKILL.md` (Codex's base copy; the live verification target).
- `tamdoma-implement-issue` `## Mandatory QA Reviewer Pass` and `## Issue Root State` (the execution-time contracts this brief inherits).
- `tamdoma-consult-issue` `## Substantive Consultant File Rule`, `## Active Worktree Rule`, `## Issue State Sync Rule`, and `## Duplicate-State Guard` (the consult-phase contracts this synthesis honors).

### Documentation

- `.claude/docs/reference-index.md` (the audit's target surface; not modified by this issue).
- `.claude/docs/llm-context.md` (the framework-engine vs global-user-skill boundary; anchors `## Framework-Checkout Interaction`).
- `.claude/docs/framework-overview.md` (the framework-engine zone definition; anchors `## Framework-Checkout Interaction`).
- `.claude/docs/validation.md` (the check-phase lenses applied by `tamdoma-check-issue` to the implementation artifact at `C-ready`).

### Workflow

- `.claude/workflow/orchestrator.md` (the lifecycle orchestrator).
- `.claude/workflow/skill-shape-contract.md` (anchors the keep-audit-and-remediation-in-separate-sections decision inherited from planning).

### Principles

- None applicable; the defect is in skill text, not in a framework principle.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation.md` (the seed report this issue was imported from).
- `planning/plan.md` (the locked planning brief this implementation contract inherits).
