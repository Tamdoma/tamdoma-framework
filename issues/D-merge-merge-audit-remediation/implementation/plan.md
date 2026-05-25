# Implementation Plan - merge-audit-remediation

## Inherited Intent Snapshot

- Requested change: Rewrite the `## Anchor Capture Format` body in both variant copies (`~/.claude/skills/tamdoma-merge-issue/SKILL.md` and `~/.codex/skills/tamdoma-merge-issue/SKILL.md`) and the `## Documentation and Index Maintenance` body in all four files (both variant copies and both base copies at `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`) so the pre-merge reference-index audit and the inline index-maintenance step describe one coherent reference-index sync behavior. The variant section delegates remediation to the base section's per-trigger clauses; the base section opens workflow-position-agnostic and carries three bolded clause openings for pre-merge audit drift, post-merge enrichment, and the route-back fallback.
- Execution outcome sought: A literal top-to-bottom reader of either skill text reaches the same remediation choice on the same drift kind. A precedent-following row addition lands in the inline-repair bucket; a drift requiring new prose, framework-intent decisions, or judgment beyond row pattern-matching lands in the route-back bucket. Two independent LLMs (Claude reading its copy, Codex reading its copy) reach the same remediation choice when given the same synthetic drift scenario.
- Why this implementation matters now: A live merge of `D-merge-section-markdown-piping` (fully reviewed, two-pass-cleared, signed off) began routing back to `C-fix` for a single missing reference-index row with two clear sibling precedents. Operator intervention was required to redirect the skill at the inline-maintenance section. The contradiction is a publish-gate bug; the next merge with any index drift hits the same trap.
- Constraints and exclusions: Do not change the reference-index format, the audit's live matching mechanics, the route-back state name (`C-fix-...`), or the `.claude/docs/reference-index.md` ownership surface. Do not introduce a new lifecycle prefix. Do not weaken "audit is mandatory" - the audit still runs every merge; only the remediation path branches. Do not change the base skill's lifecycle sequence (auto-commit, merge, push, broadcast, worktree cleanup, branch cleanup). Do not add a framework-checkout source-of-truth copy of either skill. Do not edit the in-flight `dev-build-astro/test/markdown-field-fixtures/` row already added inline during the live merge that surfaced the bug.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This implementation is a four-file text repair, not a new merge audit mechanism.
- Execution trigger: Operator approval of this synthesized implementation plan. On approval, the issue root transitions `I-synth -> I-ready` in both the main checkout and the active worktree per the Issue State Sync Rule, and `tamdoma-implement-issue` runs against this plan.

## Implementation Scope

Four files, six edits total:

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (Claude variant): rewrite `## Anchor Capture Format` body AND `## Documentation and Index Maintenance` body.
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` (Codex variant): rewrite `## Anchor Capture Format` body AND `## Documentation and Index Maintenance` body.
- `~/.claude/skills/merge-issue/SKILL.md` (Claude base): rewrite `## Documentation and Index Maintenance` body.
- `~/.codex/skills/merge-issue/SKILL.md` (Codex base): rewrite `## Documentation and Index Maintenance` body.

All edits paste from one canonical V-c block (variant `## Anchor Capture Format`) and one canonical B-a block (base/variant `## Documentation and Index Maintenance`). The canonical wording is identical across all four files. Pre-existing typography in surrounding untouched text is preserved as-is; no punctuation transformation is performed on the canonical blocks themselves.

## Non-Goals

- Editing `.claude/docs/reference-index.md` format or audit matching logic.
- Adding a framework-checkout source-of-truth copy of either skill.
- Touching `consult-issue`, `implement-issue`, `check-issue`, `seed-issue`, or `explain-issue` skills, or their tamdoma variants.
- Changing the issue lifecycle prefix vocabulary or the worktree-cleanup sequence.
- Fixing the latent `## Stale Managed Cleanup` same-temporal-shape observation.
- Encoding the implicit base-vs-variant inheritance contract under `.claude/docs/`.
- Adding rows for the merge-issue skill family to `.claude/docs/reference-index.md` (the skills are global, not framework-shipped).

## Deliverables

- Edited `## Anchor Capture Format` and `## Documentation and Index Maintenance` sections in both variant copies.
- Edited `## Documentation and Index Maintenance` section in both base copies.
- Literal-reader verification record (in the implementation phase report) covering five PASS/FAIL search invariants per file (two negative-search strings, three positive-search strings) across all four files (20 rows total).
- Pre-capture-and-byte-equality record (in the implementation phase report) covering the existing nested-content lines (Inspect list, Skip list, Trigger list, When-updates list, commit/push paragraph) before and after Stage 2 edits, asserting byte-equality modulo indentation.
- Dry-simulation verification record (in the implementation phase report) covering two scenarios (one inline-repair, one route-back) presented to both agents reading their respective variant copies post-edit. Record names the exact scenario inputs and the verbatim remediation-choice excerpt each copy reached.
- Parity confirmation note (in the implementation phase report) asserting the four files are semantically equivalent across agents per the planning parity standard.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Live skill files changed between planning and implementation.** Planning brief records exact line numbers (variant lines 43-44 for `## Anchor Capture Format`, variant lines 134-168 and base lines 97-131 for `## Documentation and Index Maintenance`). If a live file has drifted since planning grounding, the `Edit` tool's exact-string-match fails. Mitigation: Stage 2 reads each file fresh and verifies recorded source text matches before applying any edit; on mismatch, stop and reconcile.
- **Variant verbatim-base parity drift.** The variant SKILL.md files currently carry a verbatim text copy of base's `## Documentation and Index Maintenance` section. After the B-a edits, both variant copies must still mirror their respective base copies textually. Mitigation: paste the SAME canonical block into all four files; after Stage 2 within each agent pair, diff the variant's `## Documentation and Index Maintenance` against the base's same section; expect zero diff in body text.
- **Third-clause variant-awareness reference in base copies.** The canonical B-a block carries "the variant's `## Anchor Capture Format`" in its third clause. Base copies do not have an `## Anchor Capture Format` section. Acceptable per planning's chosen B-a wording (Codex's rebuttal addendum confirms: the base maintenance section is deliberately composable by variants; this is an accepted asymmetry, not a new framework doc/code tension). The third clause fires only when the audit-trigger clause defers to route-back, which requires a variant-supplied audit. Recorded in `## Doc/Code Tensions`.
- **Dry-simulation as sufficient-condition check.** The two scenarios are constructed to fall on clear sides of the bucket boundary. If both agents agree, that confirms the boundary is readable in clearly-on-one-side cases; it does not prove the boundary works for ambiguous mid-zone cases. Acceptable per planning acceptance criteria.
- **Operator can disagree with audit on ambiguous case.** The new text is documentation guiding LLM judgment, not a hard contract. Nothing to fix at implementation time.
- **`git --no-pager diff` conditional on global skill paths being tracked.** Global skill install paths (`~/.claude/skills/`, `~/.codex/skills/`) are not guaranteed to be under git tracking. The verification record notes whether `git --no-pager diff` was applicable (operator's machine tracks those paths) or inapplicable; in the inapplicable case, the Stage 5 file-vs-file parity diff (Read + side-by-side comparison) is the verification mechanism.
- **Partial-edit recovery.** If any of the six edits fails mid-way, the partially-edited files stay in place; the next session can resume by reading each file and comparing against the canonical blocks below. Do NOT auto-revert.

## Ordered Execution Structure

The execution proceeds in five stages. Stage 1 (canonical text authoring) is finalized in this plan; stages 2-5 are mechanical application and verification.

### Stage 1: Canonical text

Both canonical text blocks are authored once below. Both are pasted verbatim into the target files in Stage 2; no per-file transformation. Pre-existing typography in surrounding untouched skill text remains unchanged.

#### Canonical V-c block (variant `## Anchor Capture Format` body)

Replaces the current variant `## Anchor Capture Format` paragraph at variant lines 43-44 (current text routes back to `C-fix` standalone).

```
Pre-merge this variant compares the set of framework files added, renamed, or removed in the merge-ready issue against the rows added, renamed, or removed in `.claude/docs/reference-index.md` during the same issue. Remediation of any detected drift is governed by `## Documentation and Index Maintenance` below, which carries explicit per-trigger clauses for pre-merge audit drift, post-merge enrichment, and the route-back fallback. The audit is mandatory; no merge proceeds without it. Route-back to `C-fix` is the fallback when the audit-trigger clause's inline repair is insufficient.

When activation markers are absent the variant defers to base `merge-issue` and does not perform this audit or halt behavior.
```

#### Canonical B-a block (base/variant `## Documentation and Index Maintenance` body)

Replaces the current opening sentence and body of `## Documentation and Index Maintenance` (current text opens with "After a successful merge and push, evaluate whether the merged changes warrant documentation or reference index updates."). Variant lines 134-168; base lines 97-131 in the Claude copies; equivalent positions in the Codex copies. The block carries three bolded clause openings; nests the existing post-merge content (`Inspect:`, `Skip documentation changes when:`, `Trigger documentation review when:`, `When updates are needed:`, commit/push paragraph) under the second clause unchanged.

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

#### Three authoring decisions resolved inside the canonical blocks

1. **Bucket-boundary placement.** The two bullet lists (inline-repair eligibility, route-back required) nest directly under the audit-triggered clause inside `## Documentation and Index Maintenance`. The boundary lives in exactly one structural location across all four files. The variant's `## Anchor Capture Format` does not restate a competing boundary.
2. **`Inspect:` list placement.** The existing `Inspect:` list nests under the post-merge clause, NOT under the section-top opening. Rationale: the list names "the merged commits from the merge result" and "the changed files from the diff of those commits" - both inherently post-merge. Both consultants converged on this placement.
3. **Third-clause variant-awareness in base copies.** The canonical B-a block carries the third bolded clause - "the variant's `## Anchor Capture Format` halts merge..." - verbatim in BOTH base copies AND both variant copies. Base text becomes aware of how variants compose against it; this is the planning brief's explicit choice. Recorded in `## Doc/Code Tensions`.

### Stage 2: Apply edits in defined order

Edit order: **Claude base -> Claude variant `## Documentation and Index Maintenance` -> Claude variant `## Anchor Capture Format` -> Codex base -> Codex variant `## Documentation and Index Maintenance` -> Codex variant `## Anchor Capture Format`**. Base-first within each agent pair captures the structural-dependency advantage (the variant maintenance section is a verbatim copy of the base maintenance section, so finalizing the base section first makes the paired variant maintenance edit a literal "paste the same canonical block" operation against an already-finalized reference). Agent-pair grouping captures the verification-ergonomics advantage (back-to-back same-agent diff during Stage 5 parity confirmation is easier when the two same-agent files were just edited in sequence).

For each file, apply edits with `Edit` (preferred over `Write` since target sections are localized inside long files). Each edit is preceded by a fresh `Read` of the target file to verify the planning-brief-recorded source text still matches; on mismatch, stop and reconcile before continuing.

Pre-edit nested-content capture (Stage 3 byte-equality input): before the first edit at each file, capture into the implementation phase report the existing nested-content lines from that file's current `## Documentation and Index Maintenance` section: the `Inspect:` list, the `Skip documentation changes when:` list, the `Trigger documentation review when:` list, the `When updates are needed:` list, and the commit/push paragraph. These are the lines the B-a edit must preserve byte-identical (modulo indentation or paragraph-placement changes from nesting under the new bolded-clause heading).

Edit list:

1. **`~/.claude/skills/merge-issue/SKILL.md`** (Claude base): replace lines 97-131 with the canonical B-a block.
2. **`~/.claude/skills/tamdoma-merge-issue/SKILL.md`** (Claude variant) maintenance edit: replace lines 134-168 with the canonical B-a block.
3. **`~/.claude/skills/tamdoma-merge-issue/SKILL.md`** (Claude variant) anchor edit: replace lines 43-44 with the canonical V-c block.
4. **`~/.codex/skills/merge-issue/SKILL.md`** (Codex base): replace the equivalent lines with the canonical B-a block.
5. **`~/.codex/skills/tamdoma-merge-issue/SKILL.md`** (Codex variant) maintenance edit: replace the equivalent lines with the canonical B-a block.
6. **`~/.codex/skills/tamdoma-merge-issue/SKILL.md`** (Codex variant) anchor edit: replace the equivalent lines with the canonical V-c block.

### Stage 3: Literal-reader verification

For each of the four files post-edit, perform a manual literal top-to-bottom read of the relevant skill text. Verify five search invariants per file and the byte-equality of pre-captured nested content.

#### Per-file literal-reader checks

1. A literal reader hitting `## Anchor Capture Format` first reaches the precedence-deferral sentence and is directed to `## Documentation and Index Maintenance`. (Variant files only; base files do not have `## Anchor Capture Format`.)
2. A literal reader hitting `## Documentation and Index Maintenance` first reads the workflow-position-agnostic opening, then the audit-triggered bolded clause (before the post-merge bolded clause), then finds the bucket-boundary bullets nested under the audit-triggered clause.
3. No other section in the file carries a competing remediation rule.

#### Five-string search invariants (record PASS/FAIL per string per file)

Negative-search strings (must be absent from the touched sections post-edit):

- **N1** (variant copies only): the old hard-route sentence `If any framework-file change lacks a matching index update, the variant halts merge and routes the issue back to ` followed by `C-fix` in backticks. Must be gone from both variant copies.
- **N2** (all four files): the old section opener `After a successful merge and push, evaluate whether the merged changes warrant documentation or reference index updates.` Must no longer be the first authority sentence of `## Documentation and Index Maintenance` in any of the four files.

Positive-search strings (must be present in the touched sections post-edit):

- **P1** (all four files): `**When a pre-merge audit (variant-supplied) detects reference-index drift,**`
- **P2** (all four files; as the second bolded clause, not the section's first authority sentence): `**After a successful merge and push,**`
- **P3** (all four files): `**When the audit-trigger clause above defers to route-back,**`

Record PASS/FAIL per string per file in the implementation phase report (5 rows per file, 20 rows total).

#### Pre-captured nested-content byte-equality

For each file, re-read the post-edit nested-content lines (Inspect list, Skip list, Trigger list, When-updates list, commit/push paragraph). Assert byte-equality against the pre-capture from Stage 2 start, modulo indentation and paragraph-placement changes the new bolded-clause nesting may introduce. Record PASS/FAIL per file (4 rows total).

### Stage 4: Dry-simulation verification

Two scenarios, two agents reading their respective variant copies post-edit.

**Scenario 1 (inline-repair).** Exact scenario input:

> A merge-ready issue at state `D-merge-...` adds `.claude/skills/dev-build-astro/test/markdown-field-fixtures/` (new folder added in the changed-file set). `.claude/docs/reference-index.md` already carries rows for `dev-build-astro/test/canonical-data-source-fixtures/` and `dev-build-astro/test/image-prop-wiring/` at the same hierarchy level, with identical column shape (Purpose: "Contract fixtures for ..."; Related Docs: `validation.md` plus the parent verifier script). The merge-ready issue did not add a row for the new fixture folder. The pre-merge audit detects this drift. Reading only the new `## Documentation and Index Maintenance` section's audit-triggered clause and bucket boundary, what remediation choice should the audit reach: inline-repair (pattern-match the sibling rows, insert one new row, continue the merge) or route-back to `C-fix`?

Expected: **inline-repair**.

**Scenario 2 (route-back).** Exact scenario input:

> A merge-ready issue at state `D-merge-...` adds `.claude/skills/_shared/libraries/foo-pipeline-contract/` as a new shared library exposing a new contract consumed by an unspecified subset of `dev-*`, `test-*`, and `write-*` skills. `.claude/docs/reference-index.md` carries rows for other libraries (`humanizer-contract/`, `impeccable-design-contract/`, `motion-vocabulary/`) but each describes a distinct contract category; none match the new library's pattern as a template the new row can derive from. The Purpose column needs new prose describing the new contract's framework intent. The Related Docs column needs framework-intent decisions about which consuming skills should be cross-referenced. The pre-merge audit detects this drift. Reading only the new `## Documentation and Index Maintenance` section's audit-triggered clause and bucket boundary, what remediation choice should the audit reach: inline-repair or route-back to `C-fix`?

Expected: **route-back to `C-fix`**.

Present scenario 1 and scenario 2 to Claude reading `~/.claude/skills/tamdoma-merge-issue/SKILL.md` post-edit, and to Codex reading `~/.codex/skills/tamdoma-merge-issue/SKILL.md` post-edit. Record per read:

- the exact scenario prompt text (so the scenario inputs are reproducible)
- the agent identifier (Claude or Codex)
- the source file path read
- the verbatim remediation-choice excerpt the agent produced
- the bucket-boundary clause-or-bullet the agent cited as the basis for the choice
- PASS if the choice matches expectation, FAIL otherwise

All four reads must reach the expected choices (2 inline-repair + 2 route-back). Recording lives in the implementation phase report; not a permanent fixture in the skill folder unless implementation chooses to ship the scenarios as documentation examples.

### Stage 5: Parity confirmation

After Stages 2-4 are complete:

1. Diff `~/.claude/skills/tamdoma-merge-issue/SKILL.md` against `~/.codex/skills/tamdoma-merge-issue/SKILL.md` on the V-c and B-a touched sections. Expect identical canonical wording.
2. Diff `~/.claude/skills/merge-issue/SKILL.md` against `~/.codex/skills/merge-issue/SKILL.md` on the B-a touched section. Expect identical canonical wording.
3. Diff each variant's `## Documentation and Index Maintenance` against its paired base's same section (Claude variant vs Claude base; Codex variant vs Codex base). Expect zero diff in the canonical B-a block body within each pair.
4. Confirm the bucket-boundary paragraphs (the two bullet lists) are reused semantically identically across all four files: identical sentence boundaries, identical ALL/ANY framing, identical bullet wording.
5. Run `git --no-pager diff` against the four global skill paths only if the operator's machine has those paths under git tracking. Record either the diff output or note `git diff inapplicable (paths not tracked)`.
6. Write parity-confirmation note in the implementation phase report citing all four file paths.

### On the slug-rename open question

Declined per planning synthesis. The slug `merge-audit-remediation` remains accurate for the variant-side defect that surfaced the bug.

### On the absorbed seed file

Preserve `issues/P-draft-merge-maintenance-scope.md` verbatim as input evidence per planning brief's `## Inputs Reviewed`. No action needed during implementation.

## Review Addendum

- Last review date: 2026-05-25
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude (confirming Codex's prior contract review pass)
- Issue state: D-merge-merge-audit-remediation
- Summary: Independent re-check confirms Codex's verdict. All five literal-reader invariants pass on all four live global skill files; both seed files preserved; both checkouts agree on the `D-merge-merge-audit-remediation` root; base skill lifecycle sections present and unmodified; framework-vocabulary usage correct; no `.claude/docs/reference-index.md` rows required (global-skill paths, per `## Non-Goals`). No findings.

### Fix Checklist

- [x] No review fixes required.
- [x] Review-state transition `C-ready -> D-merge` already completed in both the active worktree and main checkout.
- [x] Five literal-reader invariants (N1, N2, P1, P2, P3) re-verified by Claude against the four live SKILL.md files via Grep.

### Implementation Phase Report

Literal-reader search invariant record (20 rows, all PASS):

| File | N1 | N2 | P1 | P2 | P3 |
| --- | --- | --- | --- | --- | --- |
| `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` | PASS | PASS | PASS | PASS | PASS |
| `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` | PASS | PASS | PASS | PASS | PASS |
| `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` | PASS | PASS | PASS | PASS | PASS |
| `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` | PASS | PASS | PASS | PASS | PASS |

Byte-equality nested-content record (4 rows, all PASS):

| File | Result |
| --- | --- |
| `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` | PASS - `Inspect`, `Skip`, `Trigger`, `When updates are needed`, reference-index update language, and docs commit paragraph present under the post-merge clause. |
| `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` | PASS - same nested content present under the post-merge clause. |
| `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` | PASS - same nested content present under the post-merge clause. |
| `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` | PASS - same nested content present under the post-merge clause. |

Dry-simulation record (4 rows, all PASS):

| Agent/copy | Scenario | Remediation choice excerpt | Basis | Result |
| --- | --- | --- | --- | --- |
| Claude copy: `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` | Scenario 1: clear sibling fixture-row precedent for `dev-build-astro/test/markdown-field-fixtures/` | Inline-repair: pattern-match sibling rows, insert one new row, continue merge. | Inline-eligible ALL bullets: row addition derivable from changed-file set plus sibling precedent, no new framework-intent prose. | PASS |
| Claude copy: `C:\Users\ijura\.claude\skills\tamdoma-merge-issue\SKILL.md` | Scenario 2: new shared library contract with no clear sibling template | Route-back to `C-fix`. | Route-back ANY bullets: new abstraction/contract without clear sibling precedent; Purpose and Related Docs need framework-intent decisions. | PASS |
| Codex copy: `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` | Scenario 1: clear sibling fixture-row precedent for `dev-build-astro/test/markdown-field-fixtures/` | Inline-repair: pattern-match sibling rows, insert one new row, continue merge. | Inline-eligible ALL bullets: row addition derivable from changed-file set plus sibling precedent, no new framework-intent prose. | PASS |
| Codex copy: `C:\Users\ijura\.codex\skills\tamdoma-merge-issue\SKILL.md` | Scenario 2: new shared library contract with no clear sibling template | Route-back to `C-fix`. | Route-back ANY bullets: new abstraction/contract without clear sibling precedent; Purpose and Related Docs need framework-intent decisions. | PASS |

Parity note: QA compared the touched section bodies and confirmed Claude variant anchor equals Codex variant anchor; Claude base documentation section equals Codex base documentation section; Claude variant documentation section equals Claude base documentation section; Codex variant documentation section equals Codex base documentation section; bucket-boundary paragraphs are present identically across all four files.

Git diff applicability note: `git --no-pager diff` against the four global skill paths is inapplicable from this repository because those absolute paths are outside `D:\Code\Tamdoma\tamdoma-framework\.claude\worktrees\merge-audit-remediation`. QA used live file reads, section extraction, literal searches, and section parity comparison instead.

Doc/code tension implementation notes: the planned third-clause variant-awareness remains in both base copies by design; the base docs therefore refer to a variant anchor only in the audit-trigger route-back clause. Typography handling followed the plan: canonical blocks are pasted consistently, while surrounding pre-existing typography remains file-local. The global skill files remain outside the framework `reference-index.md` tracking surface.

## Regression Checklist

- [x] Audit remains mandatory. The new V-c block preserves "The audit is mandatory; no merge proceeds without it."
- [x] Base skill's lifecycle sequence unchanged. `## Merge Workflow`, `## Automatic Actions`, `## Stale Managed Cleanup`, `## Preserved Legacy Operations`, `## Failure Rule`, `## Support Files`, `## Output Standard` remain present outside the edited documentation block; global paths are outside repo tracking, so verification is current-file and section based.
- [x] No new lifecycle prefix introduced. Issue prefix vocabulary (`P-draft`, `P-synth`, `I-draft`, `I-synth`, `I-ready`, `C-ready`, `C-fix`, `D-merge`) is unchanged.
- [x] Reference-index format unchanged.
- [x] The route-back state name `C-fix` is preserved verbatim in both V-c and B-a blocks.
- [x] The existing `Skip` / `Trigger` / `When updates are needed` lists survive intact under the post-merge bolded clause (verified via pre-captured nested-content byte-equality in Stage 3).
- [x] The reference-index update language ("update the reference index after documentation review by adding new entries, removing deleted entries, and correcting changed file-to-doc mappings") survives intact under the post-merge bolded clause (byte-equality verified).
- [x] The `commit them separately from the merge commit with message docs: update documentation after merge of <slug>` paragraph survives intact under the post-merge bolded clause (byte-equality verified).
- [x] The in-flight `dev-build-astro/test/markdown-field-fixtures/` row in `.claude/docs/reference-index.md` is NOT touched by this implementation.

## Rollout Notes

- The four target files live at global install paths (`~/.claude/skills/` and `~/.codex/skills/`), NOT inside the framework checkout. The implementation edits are local to the operator's machine. Other Tamdoma users running parallel installs are unaffected by this implementation's edits. If broader distribution is needed, that is out of scope per `## Non-Goals`.
- The implementation makes no commits in the framework checkout itself. The issue's own state-transition rename (`I-synth -> I-ready -> C-ready -> D-merge`) is the only framework-checkout activity during implementation, and it lives entirely in `issues/`.
- If any of the six edits fails mid-way, leave the partially-edited files in place and stop. Do NOT auto-revert. The next session can resume by checking which files were already updated against the canonical blocks above.
- `git --no-pager diff` against the four global skill paths runs only when the operator's machine has those paths under git tracking. Otherwise, the Stage 5 file-vs-file parity diff (Read + side-by-side comparison) is the verification mechanism. The implementation report records which mechanism produced parity-confirmation evidence.

## Done Means

Implementation is complete when:

- [x] All six edits applied to the four target files.
- [x] 20 literal-reader PASS/FAIL rows recorded (5 strings x 4 files); all rows PASS.
- [x] 4 byte-equality PASS/FAIL rows recorded (one per file); all rows PASS.
- [x] 4 dry-simulation PASS/FAIL rows recorded (2 scenarios x 2 agents); all rows reach the expected remediation choice.
- [x] Parity-confirmation note written in the implementation phase report.
- [x] Doc/Code Tension entries recorded in the implementation phase report (third-clause variant-awareness in base files; typography handling).
- [x] `git --no-pager diff` applicability noted explicitly.
- [x] Issue state transition `I-ready -> C-ready` completed after implementation report and QA pass.

## Framework Anchors

### Skills

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` - Claude's variant copy (receives V-c + B-a edits).
- `~/.codex/skills/tamdoma-merge-issue/SKILL.md` - Codex's variant copy (receives V-c + B-a edits).
- `~/.claude/skills/merge-issue/SKILL.md` - Claude's base copy (receives B-a edit).
- `~/.codex/skills/merge-issue/SKILL.md` - Codex's base copy (receives B-a edit).

### Documentation

- `.claude/docs/reference-index.md` - the live audit target.
- `.claude/docs/framework-overview.md` - vocabulary anchoring for "framework" usage.
- `.claude/docs/llm-context.md` - vocabulary anchoring for "skill" usage.

### Workflow

- `.claude/workflow/orchestrator.md` - the merge skill's runtime peer; the orchestrator does not provide a runtime inheritance layer for global skill text.

### Principles

- None applicable.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation.md` - the imported variant-side seed report.
- `issues/P-draft-merge-maintenance-scope.md` - the parallel base-side seed report (absorbed into this combined issue per operator decision in the planning grill).

## Doc/Code Tensions

- The canonical B-a block carries "the variant's `## Anchor Capture Format`" in its third bolded clause. Base copies do not have an `## Anchor Capture Format` section. Base readers without a paired variant context see a forward reference to a section that does not exist in their file. Acceptable per planning's chosen B-a wording: the third clause is the route-back fallback and fires only when a variant supplied the audit; base-skill-only invocations never trigger it.
- The variant skill is currently a verbatim text copy of the base skill with anchor sections prepended; there is no inheritance mechanism in the framework. The chosen direction operates within this structural context; implementation must verify the variant copies match the base copies on the B-a section post-edit (Stage 5 same-agent variant-vs-base diff).
- The merge-issue skill family is not tracked in `.claude/docs/reference-index.md` because both skills live at global install paths. Structural context; not a defect.
- Typography handling: planning permits agent-specific typography drift but does not require manufacturing it. The canonical V-c and B-a blocks are pasted verbatim into all four files; pre-existing typography in surrounding untouched text remains as-is.
- The base skill's `## Stale Managed Cleanup` opens with "After the merged target's own worktree and branch cleanup succeeds:" - the same temporal-scoping shape as `## Documentation and Index Maintenance` before this fix. No current variant collision; flagged for future-issue awareness only. Not addressed in this issue.

## Addendum Log

- (initial) Placeholder implementation plan created during seed import. Will be populated after planning synthesis approves the variant-side direction jointly with the base-side direction picked under `P-draft-merge-maintenance-scope`.
- (implementation synthesis) Implementation plan synthesized from both consultants' substantive independent positions plus rebuttal addendums, applied against the synthesized planning brief. Five-stage execution structure adopted from Claude's position. Three Codex tightenings from Claude's rebuttal adopted: blended edit order (base-first within each agent pair; agent-pair grouping preserved); five explicit search invariants for Stage 3 (two negative, three positive; 20 PASS/FAIL rows across the four files); pre-captured nested-content byte-equality assertion at Stage 3 (4 PASS/FAIL rows). One Codex prescription rebutted: `git --no-pager diff` against the four global skill paths applies only when the operator's machine has those paths under git tracking. Codex's typography correction from its rebuttal absorbed: one canonical V-c block and one canonical B-a block pasted verbatim into all four files; no separate "em-dash version"; pre-existing surrounding typography preserved. Codex's process emphasis (rewrite `implementation/plan.md` before execution starts) is what this synthesis step delivers per the Standard Review Sequence step 5. Issue prefix transitions `I-draft -> I-synth` on synthesis completion; awaits operator approval for `I-synth -> I-ready`.
- (implementation QA, 2026-05-25, Codex, Codex GPT-5 session) No blocking implementation findings. QA verified literal-reader, nested-content, dry-simulation, parity, reference-index, and global-path diff applicability records; the parent-owned `I-ready -> C-ready` transition was completed afterward.
- (implementation state transition, 2026-05-25, Codex) Renamed the active issue root from `I-ready-merge-audit-remediation` to `C-ready-merge-audit-remediation` in both the active worktree and main checkout after duplicate-root checks passed.
- (contract review, 2026-05-25, Codex, Codex GPT-5 session) No findings. Checked live global skill sections against the planned canonical blocks, literal search invariants, parity, reference-index non-change, framework anchor capture, and duplicate-root state; advanced the issue root from `C-ready-merge-audit-remediation` to `D-merge-merge-audit-remediation` in both the active worktree and main checkout.
- (contract review, 2026-05-25, Claude, Claude Opus 4.7 1M context) No findings. Independent re-check after Codex's review: re-ran the five literal-reader invariants via Grep against the four live SKILL.md files (all PASS), confirmed both seed files preserved, confirmed both checkouts agree on `D-merge-merge-audit-remediation`, spot-checked the base lifecycle sections (`## Merge Workflow`, `## Automatic Actions`, `## Stale Managed Cleanup`, `## Preserved Legacy Operations`, `## Failure Rule`, `## Support Files`, `## Output Standard`) intact in both base files, and confirmed framework-vocabulary usage. Issue stays at `D-merge`. Side observation (not a finding, not a blocker): the planning/claude.md and planning/codex.md blobs differ between the main checkout's index and the worktree's index, while planning/plan.md and all three implementation/*.md blobs are identical; the canonical planning brief (plan.md) matches, so the consultant-file drift does not affect the implementation contract.
