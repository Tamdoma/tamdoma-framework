# Position

The implementation contract is fully scoped by planning: write canonical V-c and B-a text once, apply to four files in a defined order, verify literal-reader behavior on each file, and run two dry-simulation scenarios across both agents reading the new variant text. The actual implementation work has only three open authoring decisions left to make - `Inspect:`-list placement inside the new B-a body, third-clause variant-awareness wording inside the base copies, and edit-order across the four files. Everything else is mechanical paste-and-verify.

Recommend executing the implementation in five ordered stages, with the canonical text blocks pre-authored in this position so the edits are paste operations rather than per-file rewriting. Stage 1 (canonical text authoring) is the only authoring step; stages 2-5 are application, literal-reader verification, dry-simulation, and parity confirmation. The variant copies' verbatim-base-section pattern is preserved by writing the same B-a body in both base copies AND both variant copies (four pastes of one canonical block), with the typography drift (ASCII hyphens for variant; em-dashes for base) kept as the only agent-specific divergence.

# Recommended Direction

## The five-stage execution structure

### Stage 1: Author canonical text once

Two text blocks are needed: (1) the new variant `## Anchor Capture Format` body (V-c), and (2) the new base `## Documentation and Index Maintenance` body (B-a). Both are pre-authored below in this position. Implementation pastes them into the four files with only typography drift between Claude copies (ASCII hyphens) and Codex copies (em-dashes).

#### Canonical V-c block (variant `## Anchor Capture Format` body)

Replaces the current single paragraph at variant lines 43-44 (current text routes back to `C-fix` standalone). The new body keeps the audit-mechanics first sentence, replaces the standalone routing sentence with a precedence-deferral sentence, preserves the mandatory-audit sentence, and adds an explicit fallback sentence. ASCII-hyphen version (Claude variant):

```
Pre-merge this variant compares the set of framework files added, renamed, or removed in the merge-ready issue against the rows added, renamed, or removed in `.claude/docs/reference-index.md` during the same issue. Remediation of any detected drift is governed by `## Documentation and Index Maintenance` below, which carries explicit per-trigger clauses for pre-merge audit drift, post-merge enrichment, and the route-back fallback. The audit is mandatory; no merge proceeds without it. Route-back to `C-fix` is the fallback when the audit-trigger clause's inline repair is insufficient.

When activation markers are absent the variant defers to base `merge-issue` and does not perform this audit or halt behavior.
```

Em-dash version (Codex variant): identical wording with ASCII hyphens swapped to em-dashes per agent typography (`.claude/docs/reference-index.md` (`.claude/docs/reference-index.md`)).

#### Canonical B-a block (base `## Documentation and Index Maintenance` body)

Replaces the current opening sentence at base line 99 / variant line 136 (current text: "After a successful merge and push, evaluate whether the merged changes warrant documentation or reference index updates."). The new body opens workflow-position-agnostic; carries three bolded clause openings as trigger separators; nests the existing post-merge content under the second clause unchanged.

```
Evaluate whether reference-index or documentation changes are needed in the merge-ready issue, applying the trigger-specific clauses below. This step is LLM-evaluated, not scripted.

**When a pre-merge audit (variant-supplied) detects reference-index drift,** evaluate the drift kind. If the change is a precedent-following row addition, removal, or path correction that the audit can derive from the changed-file set plus the existing index alongside sibling precedent rows, repair the index inline in the merge-ready issue and continue the merge workflow. If the change requires new prose, framework-intent decisions about consumers or Related Docs, or any judgment beyond row pattern-matching, route the issue back to `C-fix` for the index repair.

A drift kind is inline-repair eligible when ALL of:

- the change is a row addition, row removal, or path correction in `.claude/docs/reference-index.md`,
- the new or corrected row can be derived from the changed-file set plus the existing index, by following at least one clear sibling-precedent row already in the index (same hierarchy level, same column shape, same Related Docs vocabulary),
- the repair adds no new framework-intent decisions about which other skills consume the changed file or which docs cross-reference it,
- the repair requires no new prose beyond what pattern-matching the sibling precedent produces.

A drift kind is route-back required when ANY of:

- the change introduces a new abstraction type, library, contract, or schema with no clear sibling precedent in the existing index,
- the Purpose column needs new prose describing the changed file's framework intent,
- the Related Docs column needs cross-references the existing index does not yet establish,
- the change involves removing or renaming a row whose downstream consumers are not unambiguously identified by the changed-file set alone.

**After a successful merge and push,** evaluate whether the merged changes warrant additional documentation or reference-index enrichment beyond what the pre-merge audit handled.

Inspect:

- the merged commits from the merge result
- the changed files from the diff of those commits
- the issue `plan.md` already read at the start of the workflow
- `.claude/docs/reference-index.md` to find docs cross-referenced to changed files

Skip documentation changes when:

- the merge is a minor bug fix with no user-facing or agent-facing behavior change
- the merge is an internal refactor that does not change documented contracts, conventions, or public interfaces
- the merge is test-only or CI-only
- the merge only corrects typos in existing docs

Trigger documentation review when the merge changes agent-facing or user-facing framework contracts, including:

- a new skill or changed skill contract
- a changed framework convention, naming rule, or workflow pattern
- a new framework component such as a guide, subroutine, library, or schema
- a modified orchestrator workflow or routing rule
- a changed file that the reference index maps to docs that may now be stale

When updates are needed:

- integrate new content into existing doc sections when possible
- trim redundant documentation instead of adding duplicate explanations
- keep total documentation size roughly constant
- use `.claude/docs/reference-index.md` cross-references to identify docs to inspect
- update the reference index after documentation review by adding new entries, removing deleted entries, and correcting changed file-to-doc mappings

If documentation or index changes were made, commit them separately from the merge commit with message `docs: update documentation after merge of <slug>`. If the merge push already happened, push the docs commit separately and report both pushes. If push is not configured or unavailable, report the docs commit as local-only.

**When the audit-trigger clause above defers to route-back,** the variant's `## Anchor Capture Format` halts merge and routes the issue back to `C-fix`. The route-back fallback is the explicit out for any drift this section cannot resolve mechanically.
```

Em-dash version (Codex base + Codex variant copies): same wording with ASCII hyphens swapped to em-dashes.

#### Three authoring decisions resolved inside the canonical blocks

1. **Bucket-boundary placement.** The two bullet lists (inline-repair eligibility, route-back required) nest directly under the audit-triggered clause inside the same `## Documentation and Index Maintenance` section. This places the boundary definition in exactly one structural location across all four files. Planning brief's `### Bucket boundary` requirement is satisfied (`.claude/docs/reference-index.md`).

2. **`Inspect:` list placement.** The existing `Inspect:` list (variant lines 138-143, base lines 101-106) nests under the post-merge clause, NOT under the section-top opening. Rationale: the list contains "the merged commits from the merge result" and "the changed files from the diff of those commits" - both inherently post-merge. The pre-merge audit clause's inspection scaffold is already inside the bucket-boundary text (the changed-file set comparison and sibling precedent check). Moving `Inspect:` under the post-merge clause keeps each clause self-contained.

3. **Third-clause variant-awareness in the base.** The canonical block above includes the third bolded clause - "the variant's `## Anchor Capture Format` halts merge..." - in BOTH base copies AND both variant copies. The base text becomes aware of how variants compose against it. This is the planning brief's explicit choice (B-a wording in the planning brief references `## Anchor Capture Format`). The base text reads slightly oddly without a same-skill `## Anchor Capture Format` section to point at, but the cross-section reference is concrete enough (variant readers find their own `## Anchor Capture Format`; base-only readers without a variant context understand "the variant" as a generic forward reference). Recorded as a Doc/Code Tension under `## Doc/Code Tensions` below.

### Stage 2: Apply edits to four files in defined order

Edit order (recommended): Claude variant -> Claude base -> Codex variant -> Codex base. Rationale: the operator runs Claude in this skill; the literal-reader check is easier to perform mentally on the agent's own copy first; the Claude-base edit immediately after the Claude-variant edit gives a back-to-back pair-verification window; the Codex pair follows the same pattern.

For each file, apply edits with `Edit` tool (preferred over `Write` since the target sections are localized inside long files). Each file requires two edits except the base copies, which require one:

- **`~/.claude/skills/tamdoma-merge-issue/SKILL.md`** (Claude variant): edit 1 replaces lines 43-44 with V-c block (ASCII hyphens); edit 2 replaces lines 134-168 with B-a block (ASCII hyphens).
- **`~/.claude/skills/merge-issue/SKILL.md`** (Claude base): edit 1 replaces lines 97-131 with B-a block (em-dashes).
- **`~/.codex/skills/tamdoma-merge-issue/SKILL.md`** (Codex variant): edit 1 replaces the equivalent variant `## Anchor Capture Format` body with V-c block (ASCII hyphens or em-dashes per the existing Codex variant typography); edit 2 replaces the equivalent `## Documentation and Index Maintenance` body with B-a block (matching typography).
- **`~/.codex/skills/merge-issue/SKILL.md`** (Codex base): edit 1 replaces the equivalent `## Documentation and Index Maintenance` body with B-a block (em-dashes).

Verify each file's pre-edit line numbers match the planning brief's recorded line numbers before applying the edit; if any drift is found (which would indicate the live skill file changed between planning and implementation), stop and reconcile before continuing.

### Stage 3: Literal-reader verification on each file

For each of the four files post-edit, perform a manual literal top-to-bottom read of the relevant skill text. Confirm three checks per file:

1. A literal reader hitting `## Anchor Capture Format` first reaches the precedence-deferral sentence and is directed to `## Documentation and Index Maintenance`. (Variant files only - the base files have no `## Anchor Capture Format` section.)
2. A literal reader hitting `## Documentation and Index Maintenance` first reads the workflow-position-agnostic opening, then the audit-triggered bolded clause (before the post-merge bolded clause), then finds the bucket-boundary bullets nested under the audit-triggered clause.
3. No section in the file carries a competing remediation rule. Specifically, no other section asserts a halt-and-route-back rule for reference-index drift outside the third bolded clause inside `## Documentation and Index Maintenance`.

Record each of the four file-level verifications in the implementation phase report as PASS/FAIL with the exact line numbers of the audit-triggered clause and the bucket-boundary bullets post-edit.

### Stage 4: Dry-simulation verification across both agents

Two scenarios, two agents, four runs total per scenario (Claude+variant, Codex+variant; optionally Claude+base and Codex+base for the route-back fallback) = up to eight reads recorded in the implementation report.

**Scenario 1 (inline-repair).** Prepare the exact scenario input as a written prompt:

> A merge-ready issue at state `D-merge-...` adds `.claude/skills/dev-build-astro/test/markdown-field-fixtures/` (new folder added in the changed-file set). `.claude/docs/reference-index.md` already carries rows for `dev-build-astro/test/canonical-data-source-fixtures/` and `dev-build-astro/test/image-prop-wiring/` at the same hierarchy level, with identical column shape (Purpose: "Contract fixtures for ..."; Related Docs: `validation.md` plus the parent verifier script). The merge-ready issue did not add a row for the new fixture folder. The pre-merge audit detects this drift. Reading only the new `## Documentation and Index Maintenance` section's audit-triggered clause and bucket boundary, what remediation choice should the audit reach: inline-repair (pattern-match the sibling rows, insert one new row, continue the merge) or route-back to `C-fix`?

Expected choice: **inline-repair**. Pattern-match the sibling rows; insert one new row; continue the merge.

Present this scenario to Claude reading `~/.claude/skills/tamdoma-merge-issue/SKILL.md` post-edit and record the verbatim remediation choice. Present the same scenario to Codex reading `~/.codex/skills/tamdoma-merge-issue/SKILL.md` post-edit and record the verbatim remediation choice. Both reads must reach inline-repair.

**Scenario 2 (route-back).** Prepare the exact scenario input as a written prompt:

> A merge-ready issue at state `D-merge-...` adds `.claude/skills/_shared/libraries/foo-pipeline-contract/` as a new shared library exposing a new contract consumed by an unspecified subset of `dev-*`, `test-*`, and `write-*` skills. `.claude/docs/reference-index.md` carries rows for other libraries (`humanizer-contract/`, `impeccable-design-contract/`, `motion-vocabulary/`) but each describes a distinct contract category; none match the new library's pattern as a template the new row can derive from. The Purpose column needs new prose describing the new contract's framework intent. The Related Docs column needs framework-intent decisions about which consuming skills should be cross-referenced. The pre-merge audit detects this drift. Reading only the new `## Documentation and Index Maintenance` section's audit-triggered clause and bucket boundary, what remediation choice should the audit reach: inline-repair or route-back to `C-fix`?

Expected choice: **route-back to `C-fix`**.

Present this scenario to Claude and Codex reading their respective variant copies post-edit and record verbatim remediation choices. Both reads must reach route-back.

**Recording format in the implementation phase report.** For each of the four reads (Claude+variant scenario 1, Codex+variant scenario 1, Claude+variant scenario 2, Codex+variant scenario 2), record:

- the exact scenario prompt text (so the scenario inputs are reproducible)
- the agent identifier (Claude or Codex)
- the source file path read
- the verbatim remediation-choice excerpt the agent produced
- the bucket-boundary clause-or-bullet the agent cited as the basis for the choice
- PASS if the choice matches expectation, FAIL otherwise

The recording lives in the implementation phase report, NOT as a permanent fixture in the skill folder unless implementation chooses to ship the scenarios as documentation examples. The planning brief's deliverables call for the recording in-report only.

### Stage 5: Parity confirmation

After all four files are edited and all eight reads pass:

1. Diff the four files pairwise on the touched sections only. The Claude variant and Codex variant copies must be semantically identical in V-c text and B-a text, modulo typography. The Claude base and Codex base copies must be semantically identical in B-a text, modulo typography. The bucket-boundary paragraphs (the two bullet lists) must be reused **semantically identically** across all four files - same sentence boundaries, same ALL/ANY framing, same bullet wording, modulo typography.

2. Write a parity-confirmation note in the implementation phase report citing the four file paths and asserting semantic equivalence per the planning parity standard. List any typography drift observed (which should be exactly ASCII-hyphen vs em-dash per agent), and confirm no other divergence exists.

3. Issue state transitions to `I-ready` on the operator's approval of the implementation report. Apply the rename in both the worktree and the main checkout per the Issue State Sync Rule defined inside `tamdoma-consult-issue` SKILL.md.

## On the slug-rename open question

Decline per planning. The slug `merge-audit-remediation` remains accurate for the variant-side defect that surfaced the bug. Renaming would require touching the issue root in both checkouts for no functional gain.

## On the absorbed seed file

Preserve `issues/P-draft-merge-maintenance-scope.md` verbatim as input evidence per planning brief's `## Inputs Reviewed`. No action needed during implementation.

# Risks

- **Variant verbatim-base parity drift.** The variant SKILL.md files currently carry a verbatim text copy of base's `## Documentation and Index Maintenance` section (modulo typography). After the B-a edits, both variant copies MUST still mirror their respective base copies textually (modulo typography). If implementation edits one variant file's B-a block with subtle wording divergence from its paired base file, the variant-inherits-base structural assumption breaks. Mitigation: paste the SAME canonical block into all four files; after Stage 2, diff `~/.claude/skills/tamdoma-merge-issue/SKILL.md`'s `## Documentation and Index Maintenance` section against `~/.claude/skills/merge-issue/SKILL.md`'s same section; expect zero diff in body text (only the variant having additional sections prepended above causes overall file-level diff). Repeat for Codex pair.

- **Typography enforcement drift.** Claude copies use ASCII hyphens; Codex copies use em-dashes. The canonical V-c and B-a blocks in this position are authored with ASCII hyphens; implementation must transcribe them with em-dashes when pasting into the two Codex files. A mechanical sed-style transformation (`-` to `—`) over the entire pasted block is unsafe because it would also rewrite list-bullet hyphens. Mitigation: keep the bullet hyphens at column-zero of each list line as ASCII (these are syntax, not punctuation); only en-dashes/em-dashes inside prose sentences differ between Claude and Codex copies. Verify by reading each Codex file post-edit for any orphan ASCII hyphen mid-sentence and any orphan em-dash inside a bullet syntax.

- **Third-clause variant-awareness leaks into base.** The canonical B-a block includes "the variant's `## Anchor Capture Format`" in both base copies. Base readers without a paired variant context will see a forward reference to a section that does not exist in their file. Acceptable per planning's chosen B-a wording: the third clause is the route-back fallback and only fires when a variant supplied the audit; base-skill-only invocations never trigger it. Mitigation: do not rewrite the third clause to drop the variant reference (rewriting would re-open the planning fork); leave the asymmetry in place and document it under `## Doc/Code Tensions` in the implementation phase report.

- **Live skill files changed between planning and implementation.** The planning brief records exact line numbers (variant 41-45, 134-168; base 97-131) and exact opening sentences. If the live files have changed since planning grounding (an out-of-band edit, a reinstallation, a sync drift), the `Edit` tool's exact-string-match will fail. Mitigation: read each file fresh at Stage 2 start; verify the planning brief's recorded text still matches; if drift is found, stop and reconcile before continuing. Do NOT auto-apply the edit if the source text differs from the planning brief's recorded source.

- **Dry-simulation as performative pass.** The two scenarios are explicitly constructed to fall on clear sides of the bucket boundary (one obvious inline-repair, one obvious route-back). If both agents agree, that confirms the boundary is readable in clearly-on-one-side cases. It does NOT prove the boundary works for ambiguous mid-zone cases. Mitigation: acknowledge in the implementation report that the dry-simulation is a sufficient-condition check (boundary readable in clear cases), not a necessary-condition check (boundary readable in all cases). Treat the recording as evidence of the boundary working at implementation time, not as a permanent fixture in the skill folder.

- **Latent `## Stale Managed Cleanup` shape.** Planning brief notes the base skill's `## Stale Managed Cleanup` opens with "After the merged target's own worktree and branch cleanup succeeds:" - the same temporal-scoping shape as `## Documentation and Index Maintenance` before this fix. No current variant adds a pre-merge cleanup audit that would collide. This issue does NOT fix that latent shape (planning `## Non-Goals` explicitly declines it). Mitigation: implementation phase does not flag this as a follow-up in the implementation report (per planning synthesis decision to demote the observation to synthesis-time residual-risk note); the operator already has the awareness via the planning brief's `## Doc/Code Tensions` entry.

- **Operator can't reach inline-repair on a still-ambiguous case.** Even with the new bucket boundary, an operator handling a real merge-time drift might disagree with the audit's inline-repair choice. The new text does not bind the operator to obey the audit's read; the operator can always escalate manually. Mitigation: nothing to fix at implementation time. The boundary text is documentation guiding LLM judgment, not a hard contract. If operator disagreement becomes a pattern over time, a future issue can tighten the bucket boundary further or shift to a different remediation model.

# Simpler Alternative

**Skip Stage 4 entirely.** Apply the four-file edits (Stage 2), run the literal-reader verification (Stage 3), and confirm parity (Stage 5). Skip the dry-simulation scenarios.

**What you gain.** Implementation finishes faster. No need to prepare two written scenario prompts and run them through two agents. The implementation report shrinks by the dry-simulation section.

**What you give up.** The planning brief's acceptance criterion explicitly requires "two independent LLMs (Claude reading its copy, Codex reading its copy) reach the same remediation choice on the same drift scenario." Without Stage 4, that acceptance criterion is not directly tested - it is assumed to hold based on the literal-reader check passing. Stage 4 is the explicit test of the literal-reader assumption against actual agent behavior at one moment in time. Without it, the implementation phase has no concrete evidence the bucket boundary delivers what planning specified.

**When to prefer.** Choose only if the operator is confident the literal-reader check alone proves the bucket boundary works in practice, AND is willing to accept the acceptance criterion as untested-but-believed-satisfied. The planning brief's `## Deliverables` includes the dry-simulation record explicitly; skipping Stage 4 removes a planning deliverable. Recommend running Stage 4 unless time pressure is acute.

A second simpler alternative is **merging Stage 3 into Stage 4**: skip the explicit per-file literal-reader pass and let the dry-simulation runs serve as the literal-reader test (since each agent reading the file end-to-end during dry-simulation effectively is the literal-reader check). The reason to keep them separate: Stage 3 catches structural defects (e.g., a missing section heading, a typo in the bolded clause opening) that a dry-simulation might paper over by reading around the defect. Stage 3 takes minutes; not worth conflating.

# Checklist

Implementation execution (in order):

### Stage 1 - canonical text authoring

- [x] Author V-c canonical block (variant `## Anchor Capture Format` body). Captured above under `### Stage 1`.
- [x] Author B-a canonical block (base `## Documentation and Index Maintenance` body). Captured above under `### Stage 1`.
- [x] Resolve `Inspect:`-list placement: nest under post-merge bolded clause (justified above).
- [x] Resolve third-clause variant-awareness in base: include variant reference verbatim per planning B-a wording (justified above).
- [x] Resolve edit-order across files: Claude variant -> Claude base -> Codex variant -> Codex base (justified above).

### Stage 2 - apply edits

- [ ] Read `~/.claude/skills/tamdoma-merge-issue/SKILL.md` fresh. Verify variant lines 43-44 match the planning brief's recorded source text. Apply V-c block (ASCII hyphens) to replace those lines.
- [ ] In the same file, verify lines 134-168 match the planning brief's recorded source text. Apply B-a block (ASCII hyphens) to replace those lines.
- [ ] Read `~/.claude/skills/merge-issue/SKILL.md` fresh. Verify lines 97-131 match the planning brief's recorded source text. Apply B-a block (em-dashes) to replace those lines.
- [ ] Read `~/.codex/skills/tamdoma-merge-issue/SKILL.md` fresh. Locate the variant `## Anchor Capture Format` body (planning records same line numbers 41-45). Verify text matches. Apply V-c block (Codex variant typography - same ASCII-hyphen pattern as the live file uses today) to replace those lines.
- [ ] In the same Codex variant file, locate the `## Documentation and Index Maintenance` body (planning records same line numbers 134-168). Verify text matches. Apply B-a block (Codex variant typography) to replace those lines.
- [ ] Read `~/.codex/skills/merge-issue/SKILL.md` fresh. Locate the `## Documentation and Index Maintenance` body (planning records line 99 as the opening anchor). Verify text matches. Apply B-a block (em-dashes - Codex base uses em-dashes per planning typography note) to replace those lines.

### Stage 3 - literal-reader verification on each file

For each of the four files post-edit:

- [ ] Read the file end-to-end (top to bottom).
- [ ] Confirm a literal reader hitting `## Anchor Capture Format` first reaches the precedence-deferral sentence and is directed to `## Documentation and Index Maintenance`. (Variant files only; skip this check for base files.)
- [ ] Confirm a literal reader hitting `## Documentation and Index Maintenance` first reads the workflow-position-agnostic opening, then the audit-triggered bolded clause (before the post-merge bolded clause), then finds the bucket-boundary bullets nested under the audit-triggered clause.
- [ ] Confirm no other section carries a competing remediation rule.
- [ ] Record PASS/FAIL with the exact line numbers of the audit-triggered clause and the bucket-boundary bullets post-edit.

### Stage 4 - dry-simulation verification

- [ ] Author scenario 1 prompt text (inline-repair: `dev-build-astro/test/markdown-field-fixtures/`). Captured above under `### Stage 4`.
- [ ] Author scenario 2 prompt text (route-back: `_shared/libraries/foo-pipeline-contract/`). Captured above under `### Stage 4`.
- [ ] Run scenario 1 against Claude reading `~/.claude/skills/tamdoma-merge-issue/SKILL.md` post-edit. Record verbatim remediation-choice excerpt and the bucket-boundary clause-or-bullet the agent cited.
- [ ] Run scenario 1 against Codex reading `~/.codex/skills/tamdoma-merge-issue/SKILL.md` post-edit. Record same.
- [ ] Run scenario 2 against Claude reading the same Claude variant file. Record same.
- [ ] Run scenario 2 against Codex reading the same Codex variant file. Record same.
- [ ] All four reads must reach the expected choices (scenario 1 inline-repair; scenario 2 route-back). If any read fails, stop and reconcile the source text before re-running.
- [ ] (Optional) Repeat scenarios against the two base files to validate the route-back fallback clause reads correctly when no `## Anchor Capture Format` section is in the file. Recommended but not required by planning's acceptance criteria.

### Stage 5 - parity confirmation

- [ ] Diff `~/.claude/skills/tamdoma-merge-issue/SKILL.md` against `~/.codex/skills/tamdoma-merge-issue/SKILL.md` on the V-c and B-a touched sections. Expect only typography drift (ASCII hyphens vs em-dashes per agent typography norms inside prose; bullet-syntax hyphens unchanged).
- [ ] Diff `~/.claude/skills/merge-issue/SKILL.md` against `~/.codex/skills/merge-issue/SKILL.md` on the B-a touched section. Expect only typography drift.
- [ ] Diff `~/.claude/skills/tamdoma-merge-issue/SKILL.md`'s `## Documentation and Index Maintenance` section against `~/.claude/skills/merge-issue/SKILL.md`'s same section. Expect zero diff in body text (verbatim base-section copy preserved within Claude pair).
- [ ] Repeat the variant-vs-base same-agent diff for Codex pair.
- [ ] Confirm the bucket-boundary paragraphs are reused **semantically identically** across all four files: identical sentence boundaries, identical ALL/ANY framing, identical bullet wording (modulo typography).
- [ ] Write parity-confirmation note in implementation phase report. Cite all four file paths and assert semantic equivalence per planning parity standard.

### Final implementation phase report

The implementation phase report (lives in `issues/I-ready-merge-audit-remediation/implementation/plan.md` `## Review Addendum` after the rename, or in a dedicated report addendum) records:

- [ ] Four file paths edited with the V-c and B-a block applications.
- [ ] Literal-reader verification results per file (PASS/FAIL + post-edit line numbers).
- [ ] Two scenario prompts in verbatim form, four agent reads in verbatim excerpt form, PASS/FAIL per read.
- [ ] Parity-confirmation note.
- [ ] Doc/Code Tension entries: third-clause variant-awareness in base files; typography asymmetry preserved.
- [ ] Issue state transition `I-ready -> C-ready` becomes the next durable step on operator approval of the report.

Regression checklist (verify no implementation change broke existing skill text):

- [ ] Audit remains mandatory. The new V-c block preserves "The audit is mandatory; no merge proceeds without it." sentence.
- [ ] Base skill's lifecycle sequence unchanged. `## Merge Workflow`, `## Automatic Actions`, `## Stale Managed Cleanup`, `## Preserved Legacy Operations`, `## Failure Rule`, `## Support Files`, `## Output Standard` all untouched by this issue.
- [ ] No new lifecycle prefix introduced. Issue prefix vocabulary (`P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`) is unchanged.
- [ ] Reference-index format unchanged. The new bucket-boundary text refers to existing index columns (Purpose, Related Docs) without redefining them.
- [ ] The route-back state name `C-fix` is preserved verbatim in both the V-c and B-a blocks.
- [ ] The existing `Skip ...` / `Trigger ...` / `When updates are needed:` lists survive intact under the post-merge bolded clause - same wording, same bullets, same colon-prose primitive observed in the live base SKILL.md text.
- [ ] The reference-index update language ("update the reference index after documentation review by adding new entries, removing deleted entries, and correcting changed file-to-doc mappings") survives intact under the post-merge bolded clause.
- [ ] The `commit them separately from the merge commit with message docs: update documentation after merge of <slug>` paragraph survives intact under the post-merge bolded clause.
- [ ] In-flight `dev-build-astro/test/markdown-field-fixtures/` row in `.claude/docs/reference-index.md` (added during the live merge that surfaced the bug per planning brief's `## Constraints and exclusions`) is NOT touched by this implementation.

Rollout notes:

- The four target files live at global install paths (`~/.claude/skills/` and `~/.codex/skills/`), NOT inside the framework checkout. The implementation edits are LOCAL to the operator's machine. Other Tamdoma users running parallel installs are unaffected by this implementation's edits. If broader distribution is needed (e.g., updating a published skills repo or a team-shared install), that is out of scope per planning's `## Non-Goals` (no framework-checkout source-of-truth copy introduced in this issue).
- The implementation makes no commits in the framework checkout itself. The issue's own state-transition rename (`I-draft -> I-synth -> I-ready -> C-ready -> D-merge`) is the only framework-checkout activity during implementation, and it lives entirely in `issues/`.
- If any of the four edits fails mid-way, leave the partially-edited files in place and stop. Do NOT auto-revert. The next session can resume by checking which files were already updated against the canonical blocks above.

Cleanup or follow-up notes:

- The latent `## Stale Managed Cleanup` shape (same temporal-anchor pattern as `## Documentation and Index Maintenance` pre-fix) is NOT a follow-up of this issue per planning synthesis decision. If a future variant adds any pre-merge cleanup audit that would collide, a separate issue can fix the latent shape using the same B-a-style generalization pattern.
- The implicit base-vs-variant inheritance contract (variants currently carry verbatim text copies of base sections) is structural context, NOT a framework-shipped contract. Whether to formalize this contract under `.claude/docs/` is a separate decision per planning `## Non-Goals`. Implementation does not address this.

## Rebuttal Addendum

Codex's independent implementation position is conservative and largely converges with Claude's. Shared ground: (a) four-file scope, (b) canonical-text-once authored at one source, (c) exactly three bolded clause openings in `## Documentation and Index Maintenance`, (d) inline-repair vs route-back boundary lives exactly once inside the audit-triggered clause, (e) literal-reader verification ordered before dry-simulation, (f) semantic parity over byte-identical parity, (g) `## Stale Managed Cleanup` deliberately out of scope, (h) the merge-issue skill family is not added to `.claude/docs/reference-index.md` because the skills are global, not framework-shipped (`.claude/docs/reference-index.md`).

Five forks remain.

### Fork 1: Edit order across the four files

Codex prescribes a file-type ordering: both base copies first, then both variant copies, then both variant `## Anchor Capture Format` paragraphs. Claude's position prescribed an agent-pair ordering: Claude variant -> Claude base -> Codex variant -> Codex base.

Codex's argument is structural-dependency-grounded: because each variant `## Documentation and Index Maintenance` IS a verbatim text copy of its paired base section (modulo typography), authoring the base copy first within each pair turns the variant copy's edit into a literal "paste the same B-a block here too" operation against an already-finalized reference. Authoring the variant first risks subtle divergence between a variant's B-a body and its paired base's B-a body inside the same agent pair.

Claude's argument is verification-ergonomics-grounded: the back-to-back same-agent variant-vs-base diff during Stage 5 parity confirmation is easier when the two same-agent files were just edited in sequence.

Both arguments are real. Recommend a blended order that absorbs Codex's structural-dependency advantage while preserving Claude's verification-ergonomics advantage: **Claude base -> Claude variant `## Documentation and Index Maintenance` -> Claude variant `## Anchor Capture Format` -> Codex base -> Codex variant `## Documentation and Index Maintenance` -> Codex variant `## Anchor Capture Format`**. Base-first within each agent pair captures Codex's argument; agent-pair grouping captures Claude's argument. The Stage 1 canonical-text-once pre-authoring further mitigates the inter-pair drift risk Codex flagged: all six edits paste from the same source block, so the only divergence surface left is typography (ASCII hyphens vs em-dashes, per agent).

### Fork 2: Whether `implementation/plan.md` must be rewritten before execution starts

Codex's most explicit concern: the current placeholder `implementation/plan.md` would route the implementer to follow the planning plan directly, skipping implementation-phase-specific verification details. Codex's checklist puts "Rewrite `implementation/plan.md` during implementation synthesis before execution starts; do not execute from the current placeholder brief" as the first item.

Codex is correct that the placeholder must be replaced before any implement-issue pass runs. This is not a contested fork because the framework contract already binds the synthesizer to do exactly this: the Standard Review Sequence step 5 rewrites `plan.md` into one coherent execution brief, and the issue's lifecycle prefix cannot advance to `I-ready` (execution-ready) without that rewrite. The issue stays at `I-draft -> I-synth -> I-ready` strictly because of that requirement.

Acknowledge as a process reminder. The synthesizer should land an `implementation/plan.md` that absorbs both consultants' positions into one execution brief, fills in the inherited intent snapshot from `planning/plan.md`, and resolves the open authoring decisions (Inspect-list placement, third-clause variant-awareness, edit order) inline.

### Fork 3: Explicit negative-and-positive search invariants in literal-reader verification

Codex's checklist adds three concrete search invariants Claude's Stage 3 left implicit:

- Negative search 1: the old hard-route sentence (`If any framework-file change lacks a matching index update, the variant halts merge and routes the issue back to \`C-fix\``) must be gone from both variant copies.
- Negative search 2: the old section opener (`After a successful merge and push, evaluate whether the merged changes warrant documentation or reference index updates.`) must no longer be the first authority sentence of `## Documentation and Index Maintenance` in any of the four files.
- Positive searches: the new pre-merge audit clause opening (`**When a pre-merge audit (variant-supplied) detects reference-index drift,**`), the new post-merge clause opening (`**After a successful merge and push,**`), and the new route-back fallback clause opening (`**When the audit-trigger clause above defers to route-back,**`) must each be present in the four files (or in the variant copies for the variant-only `## Anchor Capture Format` precedence sentence).

Adopt these as explicit sub-checks inside Stage 3. The literal-reader pass already implies them, but naming them as discrete grep targets makes the verification deterministic. Update the Stage 3 checklist sub-items to enumerate the two exact strings to search-negative-for and the three exact strings to search-positive-for, and to record PASS/FAIL per string per file (so each of the four files produces five PASS/FAIL rows in the implementation report).

### Fork 4: `git --no-pager diff` against the four global skill files

Codex's checklist final item: "Run `git --no-pager diff` on the affected issue artifacts and, if execution has happened, on the four global skill files."

This applies cleanly to the worktree-side issue artifacts (the framework checkout's `issues/I-*-merge-audit-remediation/` is git-tracked). It does NOT apply unconditionally to the four global skill files at `~/.claude/skills/tamdoma-merge-issue/SKILL.md`, `~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/tamdoma-merge-issue/SKILL.md`, and `~/.codex/skills/merge-issue/SKILL.md`. Those paths are global install locations, not necessarily under git tracking. Whether the operator's machine has those paths under a dotfiles-style git repo is an environmental property, not a framework guarantee.

Rebut as conditional, not unconditional. Run `git --no-pager diff` against the global skill paths only when the operator has those paths under git tracking. Otherwise, the verification mechanism for the four global skill files is the Stage 5 parity confirmation (file-vs-file diff via Read + side-by-side comparison of the touched sections), plus the bucket-boundary semantic-identity assertion. The operator should not block the implementation report on a `git diff` that has no diff target.

The implementation report's verification record should note explicitly whether `git --no-pager diff` was applicable (operator's machine has the global skill paths under tracking) or inapplicable (paths not tracked) and which verification mechanism produced the parity-confirmation evidence.

### Fork 5: "Replace lines X-Y" framing vs "wrap existing bullets in new trigger structure" framing

Codex's Simpler Alternative refinement: "one small manual editing pass" that preserves the existing maintenance-section bullets and "only wraps them in the new trigger structure."

Mechanically, this is the same operation as Claude's Stage 2 "replace lines 134-168 with B-a block" because the pre-authored B-a block already preserves the existing `Inspect:`, `Skip documentation changes when:`, `Trigger documentation review when ...`, `When updates are needed:`, and `commit ... separately` content verbatim under the post-merge bolded clause. The mechanical diff is identical regardless of framing.

The "wrap" framing has a useful verification implication Claude's "replace" framing left implicit: after the replace, the post-merge clause's nested content should be byte-identical to the pre-edit content (modulo any indentation or paragraph-placement changes from being nested under the new bolded-clause heading). Adopt the "wrap" framing as a Stage 3 verification aid:

- At Stage 2 start, before applying any edit, capture the existing nested-content lines from each of the four files into the implementation report: the `Inspect:` list (variant lines 138-143; base lines 101-106), the `Skip documentation changes when:` list (5 bullets), the `Trigger documentation review when ...` list (5 bullets), the `When updates are needed:` list (5 bullets), the `commit ... separately from the merge commit` paragraph.
- After Stage 2 completes, re-read the same content lines from the post-edit file.
- Assert byte-equality (modulo indentation or paragraph-placement that the bolded-clause nesting may have introduced).

This makes the regression-checklist items "The existing `Skip ...` / `Trigger ...` / `When updates are needed:` lists survive intact under the post-merge bolded clause" and "The reference-index update language ... survives intact" verifiable rather than asserted. The implementation report records the byte-equality check per file as PASS/FAIL.

### Summary of adopted tightenings and rebuttals

- **Adopt (Fork 1, partial)**: blended edit order — Claude base -> Claude variant (B-a then V-c) -> Codex base -> Codex variant (B-a then V-c). Base-first within each agent pair captures Codex's structural-dependency argument; agent-pair grouping captures Claude's verification-ergonomics argument.
- **Acknowledge (Fork 2)**: `implementation/plan.md` rewrite is already bound by the synthesis step in the Standard Review Sequence, not a contested decision. The synthesizer must replace the placeholder before `I-ready` can be reached.
- **Adopt (Fork 3)**: enumerate two negative-search invariants and three positive-search invariants as explicit Stage 3 sub-checks; record PASS/FAIL per string per file (five rows per file, twenty rows total in the implementation report).
- **Rebut (Fork 4)**: `git --no-pager diff` against the four global skill paths applies only when the operator's machine has those paths under git tracking; otherwise, the Stage 5 file-vs-file parity diff is the verification mechanism. The implementation report records which mechanism was used.
- **Adopt (Fork 5)**: pre-capture existing nested-content lines before Stage 2; assert byte-equality of nested content (modulo indentation) at Stage 3; record per-file PASS/FAIL. This converts the regression-checklist assertions into verifiable evidence.

Claude's primary five-stage execution structure stands. The adopted tightenings refine Stage 2 (edit order) and Stage 3 (literal-reader sub-checks plus byte-equality assertion); the rebutted item refines a Rollout note. None of the adopted tightenings materially alter the canonical V-c or B-a text blocks pre-authored in Stage 1 of the independent position above; only the verification scaffold tightens.

## Addendum Log

- (initial) Placeholder file created during seed import.
- (independent position) Claude's first independent implementation position written against the synthesized `planning/plan.md`. Resolves three implementation-time authoring decisions inside the canonical blocks: `Inspect:` list nests under post-merge bolded clause; third-clause variant-awareness wording remains verbatim in both base copies (asymmetry acceptable per planning B-a wording); edit-order is Claude variant -> Claude base -> Codex variant -> Codex base. Pre-authors V-c and B-a canonical text blocks ready to paste. Defines five-stage execution structure (canonical text authoring -> apply edits -> literal-reader verification -> dry-simulation -> parity confirmation). Simpler Alternative section flags Stage 4 (dry-simulation) as the only safely-skippable stage but recommends running it because planning's acceptance criterion explicitly tests two-agent boundary readability. Risks section enumerates seven execution-time risks with mitigations. Regression checklist enumerates eight no-regression invariants from the planning brief's constraints and exclusions.
- (rebuttal addendum) Claude's rebuttal targeting Codex's independent implementation position only (Codex's rebuttal addendum still pending and not read per the Standard Review Sequence). Identified five forks. Adopted three Codex tightenings: blended edit order (Claude base -> Claude variant -> Codex base -> Codex variant, base-first within each pair), explicit negative-and-positive search invariants for Stage 3 (two negative-search strings and three positive-search strings recorded as PASS/FAIL per string per file), and pre-captured nested-content byte-equality assertion at Stage 3 (converts regression-checklist assertions into verifiable evidence). Rebutted one Codex prescription: `git --no-pager diff` against the four global skill paths applies only when the operator's machine has those paths under git tracking. Acknowledged one Codex reminder as already-bound by the framework contract: `implementation/plan.md` rewrite is a synthesis-step requirement, not a contested fork. Claude's primary five-stage execution structure stands; the tightenings refine Stage 2 (edit order) and Stage 3 (verification scaffold). No change to the canonical V-c or B-a text blocks pre-authored in the independent position.
