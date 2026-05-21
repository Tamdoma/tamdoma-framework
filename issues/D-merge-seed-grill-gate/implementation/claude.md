# Position

The planning synthesis already locks the decision shape: one inserted `## Workflow` step at position 3, one new `## Seed Grill Gate` top-level section between `## Workflow` and `## Report Structure`, byte-identical across all four target SKILL.md files. The implementation phase's job is purely mechanical: translate that decision into four deterministic edits, lock the canonical text strings, and define the verification procedure that proves byte-identical parity and zero collateral drift.

Live grounding pass confirmed three things that affect execution shape:

1. **The four `## Workflow` blocks are byte-identical** (steps 1–6 line up verbatim across `~/.claude/skills/seed-issue/SKILL.md`, `~/.claude/skills/tamdoma-seed-issue/SKILL.md`, and the two `~/.codex/` counterparts). The same `old_string` → `new_string` Edit operation applies to all four files.
2. **The local anchor "Do not spawn subagents for this workflow." line is the immediate post-workflow line in all four files.** It is the deterministic insertion landmark for the new section: insert `## Seed Grill Gate` between this line and the existing `## Report Structure` heading.
3. **No section anywhere in the four files cross-references current `## Workflow` step numbers (3–6) by number.** Renumbering 3→4, 4→5, 5→6, 6→7 has no downstream callers to break (`.claude/docs/reference-index.md` does not index user-global skill folders, so no framework doc references "step 3" of `seed-issue` either).

The minimum viable execution is four parallel `Edit` calls — one per target file — each carrying the same multi-line `old_string` (the existing workflow steps 2–3 boundary plus the `## Report Structure` boundary) and the same multi-line `new_string` (the renumbered steps plus the inserted `## Seed Grill Gate` section). One single-hash verification across the four newly-inserted sections, plus four pre/post diffs scoped to the touched range, complete the verification surface.

# Recommended Direction

## Direction 1 — One canonical insertion landmark per file: the `## Report Structure` heading line

Use `## Report Structure\n` as the anchor for the new section insertion. The new `## Seed Grill Gate` block is written immediately above it. This anchor is byte-identical across all four files and unambiguous (there is exactly one `## Report Structure` heading per file). It is also stable against the workflow renumber (which precedes it textually).

The workflow step insertion uses a different but equally stable anchor: the existing line `2. Inspect only the local context needed to understand the symptom, affected workflow, and likely framework boundary.` followed by `3. Identify the smallest framework contract, invariant, lifecycle step, or command behavior that failed.`. The new step 3 slots in between, and the existing step 3 becomes step 4. Doing both edits to the workflow block via a single contiguous `old_string` → `new_string` keeps the operation atomic.

## Direction 2 — One Edit call per file, carrying both the workflow amendment and the new section as a single multi-line replacement

Because the workflow block and the `## Report Structure` heading are separated by only one blank line and the line "Do not spawn subagents for this workflow.", the entire affected range — from the start of the workflow numbered list to the `## Report Structure` heading — is small enough to capture in one `old_string`. A single multi-line Edit per file is preferable to two sequential Edits because:

- Atomicity: either both the workflow renumber and the section insertion succeed, or neither does. No half-edited file state.
- Anchor stability: the second Edit would otherwise need to re-anchor against a file the first Edit just changed, multiplying the chance of an off-by-one match failure.
- Verification: a single Edit produces a single diff per file, which the verification step can hash directly.

The canonical multi-line replacement per file is laid out under `# Checklist` below.

## Direction 3 — Canonical text strings (locked verbatim)

### New workflow step 3 (insertion text)

```
3. Run the seed grill pass. See `## Seed Grill Gate` below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard.
```

### Renumbered workflow steps (final state of the workflow numbered list)

```
1. Read the user's bug statement first.
2. Inspect only the local context needed to understand the symptom, affected workflow, and likely framework boundary.
3. Run the seed grill pass. See `## Seed Grill Gate` below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard.
4. Identify the smallest framework contract, invariant, lifecycle step, or command behavior that failed.
5. Reframe the issue at the framework level.
6. Strip out consumer-project implementation scope.
7. Write the portable report to `issues/P-draft-<systemic-slug>.md`.
```

### New `## Seed Grill Gate` section (full canonical text, byte-identical across all four files)

```
## Seed Grill Gate

### Gate scope

The gate fires at the head of the seed-write pass, after any variant-specific pre-write grounding has completed. It operates exclusively against the report's upstream problem-definition sections: `## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, and `## Broken Systemic Contract`. It never enters `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, or `## Sanitized Evidence Summary`. The gate skips when the operator declares a fast-path exit.

### Gate behavior

The seed-writer scans the bug statement plus any docs-grounding context for material fuzz across six upstream facets: ambiguous symptom, vague expected behavior, under-specified violated framework intent, conflated framework-vs-app ownership signal, unclear broken systemic contract, and imprecise framework terminology. When material fuzz exists, the gate emits batched-by-facet questions in one turn; the first batch enumerates the six facets with a per-facet fuzz/no-fuzz annotation, and subsequent batches address material fuzz only. When the internal scan finds zero material fuzz across all six facets, the seed-writer issues one compact self-declaration ("no material fuzz across upstream facets") in lieu of a question batch and proceeds to drafting. Termination is self-declared by the seed-writer; the operator can short-circuit at any time. The gate is bounded by intent, not by a fixed round count.

### Auto Mode interaction

The gate fires under Auto Mode because mutual understanding of the problem is the seed-issue skill's core deliverable. Auto Mode still applies to post-grill drafting. The batched-by-facet question shape and the per-facet annotation in the first batch are intentionally Auto-Mode-friendly so the operator can scan all six facets in one read and short-circuit on any false-clean annotation before drafting begins.

### Capture format

Capture is transient by design. No new section is added to the seed report. The existing upstream problem-definition sections are the durable capture surface. The seed-writer must not write a separate `## Mutual Understanding` block and must not echo the raw question-answer transcript into the report.

### Forbidden-pattern guard

The gate locks the following exclusion list itself: no forced sequential single-question API, no per-question gating loop, no design-tree walking, and no fixed minimum round count. This guard mirrors the exclusion list recorded in `issues/P-draft-planning-grill-gate/planning/plan.md`; the two issues share the same `grill-with-docs` source-pattern lineage and must drift in lockstep or not at all.
```

These three text blocks are the canonical execution-grade strings. Implementation must paste them verbatim into all four files. The byte-identical claim is then verifiable by hashing the inserted block in each file post-edit (single SHA-256 across the four extracted sections — all four hashes must match).

## Direction 4 — Execute the four files as one parallel batch with one identical Edit payload per file

The four files are disjoint in path. The Edit operations have no inter-file dependency. Run all four `Edit` calls in a single tool batch. The `old_string` and `new_string` are identical across the four calls; only `file_path` differs. This matches `issue-series-structure.md`'s parallel-batch shape and minimizes total round-trip latency.

The four absolute target paths (with the user-global expansion already resolved on this host):

- `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md`
- `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md`
- `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md`
- `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md`

## Direction 5 — Verification as a three-leg check, not a one-leg check

Three independent verification legs prove the implementation is correct:

**Leg 1 — Byte-identical-gate hash check.** Extract the new `## Seed Grill Gate` section from each of the four files (heading-inclusive, ending immediately before `## Report Structure`). Compute SHA-256 of each extracted block. All four hashes must match. One hash mismatch is a fail-stop.

**Leg 2 — Workflow renumber correctness.** Confirm in each file that the `## Workflow` numbered list now reads 1–7 with the canonical step text from Direction 3 above. The grep target is the literal step-7 line `7. Write the portable report to `issues/P-draft-<systemic-slug>.md`.` — present in all four files post-edit, absent in all four files pre-edit.

**Leg 3 — Untouched-sections preservation check.** Pre-edit, snapshot each of the four target files. Post-edit, diff each file against its snapshot, restricted to the line ranges before the `## Workflow` heading and after the new `## Seed Grill Gate` block. The diff must be empty for every section except the workflow renumber and the inserted section. Specifically:

- Base variants (`seed-issue`): `## What This Skill Does`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Report Structure`, `## Sanitization Rules`, `## Handoff To Consult Issue` are unchanged.
- Tamdoma variants (`tamdoma-seed-issue`): additionally `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format` are unchanged.
- All variants: the YAML frontmatter (`name`, `description`) is unchanged.

The pre-existing dangling `## Locked Text Fragments` reference in the two tamdoma variants' `## Framework Context Anchor` block (line 18 in both) is preserved verbatim per planning `## Doc/Code Tensions`.

# Risks

## Risk 1 — Edit anchor mismatch from CRLF/LF line-ending drift across host platforms

**Severity**: Medium. **Likelihood**: Medium on Windows.

The four target files live on a Windows host (`C:\Users\ijura\...`). PowerShell / cmd / git on Windows can rewrite line endings under `core.autocrlf` settings. If the snapshot file the implementation reads carries LF line endings but the file on disk carries CRLF (or vice versa), the `Edit` tool's exact-string match will fail silently — the operation returns an error rather than corrupting state, but the implementing agent could waste cycles diagnosing a phantom anchor mismatch.

**Mitigation**: Before constructing the Edit `old_string`, the implementing agent should read the live file via the `Read` tool and copy the exact bytes of the affected range (workflow list through `## Report Structure` heading) from the Read output. Do not reconstruct the `old_string` from memory or from the planning brief. If an Edit fails to match, re-Read the file and reconstruct from the live bytes; do not retry with the same `old_string`.

## Risk 2 — One of the four files silently drifts during the parallel batch

**Severity**: Medium. **Likelihood**: Low.

The four files are claimed byte-identical for the workflow block by planning grounding. If one of the four has a single-character drift (extra trailing space, different case on a word, different number of blank lines around the workflow heading), the identical `old_string` won't match in that file, and the parallel batch produces three successes and one failure. The implementing agent could miss the failure if it only checks the aggregate count.

**Mitigation**: The implementation phase must check each Edit's return status individually, not in aggregate. The verification Leg 2 (workflow renumber correctness) catches this too — a failed file will lack the step-7 line — but the per-file Edit return status is the cheaper first check.

## Risk 3 — Verification Leg 1 hash check is fooled by trailing-whitespace drift

**Severity**: Low. **Likelihood**: Low.

If the `new_string` payload in any one of the four Edit calls is constructed with even a single trailing whitespace character on any line that the other three calls do not have, the SHA-256 hash for that file's section will diverge. Since the `new_string` is identical across the four calls by construction, this should not happen — but if the implementing agent copy-pastes from a markdown source with markdown-rendering whitespace normalization, hash drift becomes possible.

**Mitigation**: The implementation phase should derive the `new_string` from one canonical raw-text source (the synthesized `implementation/plan.md` once written, or this `claude.md` file's `# Recommended Direction` Direction 3 block). Construct the `new_string` once, then reuse the exact same string variable across all four `Edit` calls.

## Risk 4 — `## Locked Text Fragments` dangling reference is "fixed" by an over-eager implementer

**Severity**: Low. **Likelihood**: Medium on first pass.

Both tamdoma variants' `## Framework Context Anchor` block ends with a reference to `## Locked Text Fragments`, a section neither file contains. Planning `## Non-Goals` and `## Doc/Code Tensions` explicitly mark this as out of scope. An implementing agent reading the file for the first time may notice the dangling reference and try to repair it — adding a `## Locked Text Fragments` section, removing the reference, or rewording the sentence — all of which are out of scope for this issue.

**Mitigation**: The verification Leg 3 (untouched-sections preservation) catches this. The check-issue phase should also explicitly state that the dangling reference is pre-existing and not a regression caused by this edit. The implementing agent should read planning `## Doc/Code Tensions` before opening either tamdoma SKILL.md file.

## Risk 5 — Operator's muscle-memory references to old "step 3" semantics drift

**Severity**: Low. **Likelihood**: Low.

After the renumber, "step 3 of the seed-issue workflow" means the seed-grill pass, not "identify the smallest framework contract." Any documentation or conversation that references the old "step 3" by number is now misaligned. Since the workflow lives in a user-global skill file and is consumed primarily by the LLM (not the operator), this is mostly cosmetic.

**Mitigation**: Not worth mitigating in this issue. The check-issue phase can confirm no framework doc references "step 3" of `seed-issue` by number.

# Simpler Alternative

**Two sequential Edit calls per file (workflow first, section second) instead of one combined Edit.** The combined Edit captures both the workflow renumber and the section insertion in a single multi-line `old_string` → `new_string` per file. The simpler alternative splits this into two passes per file:

- Pass 1 (per file): Edit the workflow numbered list — `old_string` is the current steps 1–6, `new_string` is the renumbered steps 1–7.
- Pass 2 (per file): Edit just before `## Report Structure` — `old_string` is `## Report Structure\n`, `new_string` is `## Seed Grill Gate\n\n[full gate body]\n\n## Report Structure\n`.

**Why I do not recommend it**: It doubles the number of Edit calls (4 → 8), doubles the verification surface (each Edit produces a diff to verify), and weakens atomicity. If pass 1 succeeds in all four files but pass 2 fails in one file, the workflow now points to a `## Seed Grill Gate` section that does not exist in that file — a worse half-edit state than either "both succeed" or "both fail." The single-Edit-per-file shape rules this out.

**Where the simpler alternative wins**: If the implementing agent has tooling limitations that cap `old_string` size (Edit tool exact-match against very long strings), the split-Edit shape is the fallback. The single-Edit `old_string` is roughly 8 lines; well under any plausible cap. The fallback is documented here only so the implementation synthesis can name it explicitly as not-needed.

# Checklist

## A. Pre-edit grounding (one-time, before any Edit call)

- [ ] Read planning/plan.md `## Decision` section to confirm the locked canonical text strings.
- [ ] Read planning/plan.md `## Doc/Code Tensions` to confirm the dangling `## Locked Text Fragments` reference is recorded out-of-scope.
- [ ] Read all four target files in full and snapshot their byte content for verification Leg 3:
  - [ ] `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md`
  - [ ] `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md`
  - [ ] `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md`
  - [ ] `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md`
- [ ] Confirm the workflow block byte-identity across the four files by sampling step 6 verbatim from each.

## B. Construct the canonical Edit payload (one-time, before any Edit call)

- [ ] Build the `old_string` from the live bytes of one target file's workflow-list-through-`## Report Structure`-heading range. Re-read from disk; do not reconstruct from memory.
- [ ] Build the `new_string` containing:
  - the renumbered 7-step workflow list (verbatim from Direction 3 above)
  - the existing line `Do not spawn subagents for this workflow.`
  - a blank line
  - the new `## Seed Grill Gate` section heading
  - the five canonical subsections (verbatim from Direction 3 above)
  - a blank line
  - the existing `## Report Structure` heading
- [ ] Confirm the `new_string` is constructed once and reused across all four `Edit` calls (no per-file regeneration).

## C. Per-file structural edit (apply to all four target files in one parallel batch)

For each of the four target files, in one parallel `Edit` batch:

- [ ] `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md` — apply the canonical Edit payload.
- [ ] `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md` — apply the canonical Edit payload.
- [ ] `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md` — apply the canonical Edit payload.
- [ ] `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md` — apply the canonical Edit payload.
- [ ] Inspect each Edit's individual return status. Any failure halts the batch and triggers a re-Read and re-construct of the `old_string` from the failing file's live bytes.

## D. Verification Leg 1 — Byte-identical-gate hash check

- [ ] Extract the new `## Seed Grill Gate` section from each of the four files (start of heading line through the line immediately preceding `## Report Structure`).
- [ ] Compute SHA-256 of each extracted block.
- [ ] Confirm all four hashes match. Mismatch is fail-stop.

## E. Verification Leg 2 — Workflow renumber correctness

- [ ] Grep each of the four files for the canonical step-7 line: `` 7. Write the portable report to `issues/P-draft-<systemic-slug>.md`. ``. Confirm exactly one match per file.
- [ ] Grep each of the four files for the canonical step-3 line: `` 3. Run the seed grill pass. See `## Seed Grill Gate` below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard. ``. Confirm exactly one match per file.
- [ ] Grep each of the four files for the canonical step-4 line: `4. Identify the smallest framework contract, invariant, lifecycle step, or command behavior that failed.`. Confirm exactly one match per file (the formerly-step-3 text, now at step 4).

## F. Verification Leg 3 — Untouched-sections preservation check

- [ ] Diff each post-edit file against its pre-edit snapshot, restricted to the line range before the `## Workflow` heading. Diff must be empty.
- [ ] Diff each post-edit file against its pre-edit snapshot, restricted to the line range from `## Report Structure` to end-of-file. Diff must be empty.
- [ ] Confirm in the two tamdoma variants that the `## Framework Context Anchor` block ending with the dangling `## Locked Text Fragments` reference is preserved verbatim (the reference is a known doc/code tension, not a regression introduced by this edit).
- [ ] Confirm no consult-issue SKILL.md file (`~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/tamdoma-consult-issue/SKILL.md`, and the two `~/.codex/` counterparts) is touched.
- [ ] Confirm `issue-series-structure.md` is not touched.

## G. Implementation-plan synthesis follow-ups (for the synthesis pass to fold in)

- [ ] Lock the canonical Edit payload (Section B output) into `implementation/plan.md` `## Ordered Execution Structure`.
- [ ] Carry the three verification legs into `implementation/plan.md` `## Regression Checklist`.
- [ ] Record the Windows-host CRLF/LF risk (Risk 1 above) in `implementation/plan.md` `## Risks` and the mitigation in `## Rollout Notes`.
- [ ] Add explicit acceptance criteria: the four-file hash match, the per-file post-edit grep targets, and the empty pre/post diffs outside the touched range.

## Rebuttal Addendum

This addendum answers Codex's independent implementation position only. Codex's rebuttal addendum (if any) was not read.

### Convergence

Codex's independent implementation position converges with my independent position on every substantive execution decision:

1. **Per-file edit shape**: workflow step 3 inserted with the canonical thin-pointer text, existing steps 3–6 renumbered to 4–7, new `## Seed Grill Gate` section inserted between `## Workflow` and `## Report Structure`. Agreed.
2. **Byte-identical gate block across all four files**, derived from one canonical source and applied byte-for-byte. Codex's "single canonical block" operative mechanism is the same payload-reuse I lock under Direction 4 (one `new_string` variable reused across the four parallel `Edit` calls). Agreed.
3. **Verification by extraction-hash + workflow-renumber grep + excluded-section byte preservation**. Codex's four verification bullets map onto my Legs 1, 2, and 3 with no semantic gap. Agreed.
4. **The `implementation/plan.md` scaffold needs a synthesis-pass rewrite before execution.** Codex calls this out explicitly; my Section G covers the same surface as a synthesis hand-off. Agreed.
5. **Dangling `## Locked Text Fragments` reference preserved verbatim and treated as a pre-existing doc/code tension, not a regression.** Agreed.
6. **No edits to `## Report Structure`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, `## Handoff To Consult Issue`, or — in the tamdoma variants — `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`. No consult-issue file or `issue-series-structure.md` touched.** Agreed.

The execution shape Codex and I converge on is identical: same wire-in shape, same canonical block, same payload reuse, same verification surface, same preservation constraints. Synthesis has a very small remaining footprint.

### Where Codex sharpens the brief and I concede

**C1. User-global target paths are outside this checkout's normal git tracking.**

Codex's Risk 4 surfaces a real verification-surface point my independent position did not name: `git diff` inside `D:\Code\Tamdoma\tamdoma-framework\` will not show edits to `C:\Users\ijura\.claude\skills\...\SKILL.md` or `C:\Users\ijura\.codex\skills\...\SKILL.md` because those paths are outside any checkout the framework's git knows about. The verification surface therefore cannot rely on framework `git diff` output, framework `git status`, or any framework-checkout-scoped review tooling.

My Verification Leg 3 (untouched-sections preservation check) implicitly assumed pre/post file snapshots as the diff source — which is the right approach — but I did not explicitly rule out `git diff` as a verification surface. Codex's risk closes that ambiguity.

Recommendation for synthesis: lock the verification surface to "direct file snapshots or SHA-256 hashes of the four absolute paths, computed before and after the parallel `Edit` batch." Explicitly note that framework-checkout `git diff` is not a valid verification channel for these four edits.

**C2. The scaffolded `implementation/plan.md` could mislead execution if read without `planning/plan.md`.**

Codex's Risk 1 sharpens my Section G (synthesis follow-ups) into an explicit execution risk: if an implementing agent opens `implementation/plan.md` and sees `## Ordered Execution Structure: Pending implementation synthesis.`, the agent could either (a) treat the scaffold as authoritative and refuse to execute, or (b) try to design the execution from scratch and produce a non-canonical edit shape.

My Section G described this as a synthesis-fold-in task; Codex correctly frames it as a precondition risk that must be cleared before any Edit fires. Concede the framing.

Recommendation for synthesis: include in `implementation/plan.md` `## Risks` the explicit risk that the scaffold must be rewritten before execution, and in `## Ordered Execution Structure` a leading prerequisite step: "Confirm `implementation/plan.md` has been synthesized (no `Pending` placeholders) before constructing the Edit payload."

**C3. "Auto Mode" is not defined inside the base seed-issue files; do not expand scope to add a gloss.**

Codex's Risk 5 is a real observation I did not raise. The new `### Auto Mode interaction` subsection references "Auto Mode" as an operator-mode concept, but neither base SKILL.md file defines it elsewhere; only the tamdoma variants reference Auto-Mode-adjacent concepts indirectly through their docs-grounding anchor methodology. An implementing or checking agent could conclude the gate text is under-specified and add a `### Auto Mode definition` mini-section, a footnote, or a glossary expansion.

Codex's conclusion — "the implementation should avoid adding a separate explanatory section that expands scope" — is correct. The Auto Mode term is operator-mode-level context the seed-issue skill inherits from the operator's runtime; it is not the seed-issue skill's job to define it. Adding a gloss would balloon the gate scope.

Recommendation for synthesis: record under `implementation/plan.md` `## Non-Goals` an explicit "Do not add a definition, gloss, footnote, or glossary expansion for the term 'Auto Mode' in the base SKILL.md files." This converts Codex's risk into a hard exclusion.

### Where my position sharpens Codex's

**S1. Atomicity: one combined `Edit` call per file, not two split `Edit` calls per file.**

Codex's Recommended Direction describes three logical operations per file (insert workflow step, renumber existing steps, insert section) but does not specify whether they are executed as one Edit, two Edits, or three Edits per file. My Direction 2 locks this to one combined multi-line `Edit` per file, with three reasons:

- Atomicity: half-edited state is impossible. Either the workflow renumber and the section insertion both succeed, or neither does.
- Anchor stability: a second Edit would re-anchor against a file the first Edit just changed, multiplying the chance of an off-by-one match failure.
- Verification: one diff per file is hash-friendly; two diffs per file double the verification surface.

This is not a disagreement with Codex's position — it is a precision Codex's position leaves open. The synthesizer should fold the one-Edit-per-file shape into `implementation/plan.md` `## Ordered Execution Structure` as the explicit execution mechanic.

**S2. Per-Edit return-status inspection in the parallel batch.**

My Risk 2 names a specific failure mode the parallel-batch shape introduces: if one of the four files has a single-character drift that the planning grounding missed, the identical `old_string` won't match in that file, and the parallel batch produces three successes and one failure. Codex's position does not address per-Edit failure handling explicitly.

The mitigation I lock — "check each Edit's return status individually, not in aggregate" — is cheap and prevents a silent partial-success state. Synthesis should fold this into `## Ordered Execution Structure` as a per-step status check.

**S3. CRLF/LF anchor drift on Windows hosts.**

My Risk 1 names the Windows-host line-ending risk explicitly. Codex's position does not address it. This is a host-specific risk that does not affect the canonical text decisions, but it does affect Edit anchor matching. The mitigation — "Read the live file via the `Read` tool and copy the exact bytes of the affected range; do not reconstruct from memory" — is cheap to fold into `## Ordered Execution Structure` as a precondition to building the canonical `old_string`.

### Net synthesis position

Convergence is strong. Six of six substantive decisions are agreed. The remaining footprint is:

- Three Codex-originated sharpenings I concede (C1 user-global git-tracking, C2 scaffold-misread risk, C3 Auto Mode no-gloss exclusion).
- Three Claude-originated sharpenings Codex's position does not address (S1 one-Edit-per-file atomicity, S2 per-Edit return-status inspection, S3 Windows CRLF/LF anchor drift).

All six sharpenings are additive: none contradicts either consultant's recommendation. Synthesis should fold all six into the canonical `implementation/plan.md` rewrite. No real fork survives this round; synthesis can proceed directly to `## Decision` without operator escalation.

### Second-round rebuttal (response to Codex's rebuttal addendum)

Written at the operator's explicit request for a deeper debate round. The workflow's default forbids rebuttal-of-rebuttal loops; this round exists only because the operator asked for it.

**Convergence after Codex's first rebuttal**

Codex's rebuttal addendum explicitly accepts five of the Claude-originated execution mechanics: concrete anchor selection (the `## Report Structure` heading and the workflow step-2 / step-3 boundary), the canonical-payload reuse pattern, single-hash gate verification, workflow grep targets, and the explicit CRLF/LF risk. Codex's net recommendation in its rebuttal — "adopt Claude's concrete anchors, canonical-payload idea, single-hash gate verification, workflow grep targets, and explicit CRLF/LF risk" — collapses much of the residual footprint from my first rebuttal's `### Net synthesis position`. Two of my Claude-originated sharpenings (S1 atomicity, S2 per-Edit return-status) survive in generalized form once Codex's editor-tool-neutrality reframe is applied; S3 (CRLF/LF) is accepted verbatim.

**Where Codex's rebuttal sharpens further and I concede**

**R1. Editor-tool-neutrality: replace "one Edit call per file" with "one canonical replacement per file."**

Codex is right. The `Edit` tool is a Claude Code-specific exact-string-match primitive; the durable execution requirement is the payload (one canonical old/new range per file), not the tool name. The implementing agent may use `Edit`, `apply_patch`, `str_replace_based_edit_tool`, or another deterministic file-mutation primitive, depending on which environment runs the implement-issue pass.

My atomicity / anchor-stability / verification-surface reasoning generalizes cleanly: one combined replacement per file is preferred over a split-replacement-per-file shape regardless of the editor primitive used, because the atomicity, anchor stability, and single-diff verification properties all flow from the "single replacement per file" shape, not from the `Edit` tool specifically.

Recommendation for synthesis: rewrite "one combined `Edit` per file" as "one combined replacement per file (`Edit`, `apply_patch`, or any deterministic exact-replacement primitive)." The atomicity / anchor / verification reasoning carries forward without modification.

**R2. Parallelism semantics: "no inter-file dependency" is a conflict-safety finding, not a tool-concurrency mandate.**

Codex is right. My Direction 4 wording ("Run all four `Edit` calls in a single tool batch") reads as a tool-concurrency directive. The durable finding is the path-independence claim: no race condition on shared file state, no ordering constraint, no inter-file fixup. The scheduling decision (one parallel batch in one tool call, four sequential single-file calls, or one multi-file `apply_patch`) is the implementer's to make based on the runtime tool surface.

Recommendation for synthesis: reframe "four parallel Edit calls" as "the four file changes are independent (disjoint paths, no inter-file dependency, no shared state); the implementing agent applies the canonical payload to each target using whatever batching the host editor primitive supports." Preserve my parallel-safe conclusion as a conflict-safety property of the issue, not as an execution mechanic.

**R3. Verification by named-section hashing, not line-range diffing.**

Codex is right. My Verification Leg 3 is already heading-anchored (it uses the `## Workflow` heading and `## Report Structure` heading as the boundary markers for the "before workflow" and "from report structure to end-of-file" ranges), but the line-range framing is brittle: any trailing-whitespace drift on a heading line, any pre-existing blank-line count drift between heading and section body, or any post-insertion line-number shift inside the unchanged ranges could cause a spurious diff or mask a real one.

The cleaner shape Codex proposes — extract each named excluded section by its heading boundaries, hash it, compare pre/post hash equality — is more robust because it does not depend on absolute line numbers and treats each section as an atomic unit of preservation. The named sections to hash are:

- Base variants: `## What This Skill Does`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Report Structure`, `## Sanitization Rules`, `## Handoff To Consult Issue`, plus the YAML frontmatter block.
- Tamdoma variants (additionally): `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`.

The dangling `## Locked Text Fragments` reference inside `## Framework Context Anchor` is preserved by the named-section hash check on `## Framework Context Anchor` itself — no separate check needed.

Recommendation for synthesis: replace my Leg 3 line-range diffing with named-section hashing. Keep line-range diffing as a debugging convenience for the implementer if a named-section hash mismatch needs to be localized to a specific line, but the acceptance criterion is hash equality of the named excluded sections.

**R4. Canonical gate text must be cross-checked against `planning/plan.md` as the authority — with one operational refinement.**

Codex's epistemic point is correct: the consultant file (this `claude.md`) is not the source of truth for the gate wording. The planning brief's `## Decision` `### Internal layout of ## Seed Grill Gate` is the authority. Implementation synthesis must verify that the canonical block it locks into `implementation/plan.md` faithfully reflects the planning decision, rather than letting my consultant-file Direction 3 silently become the source of truth.

The operational refinement: the planning brief's `### Internal layout of ## Seed Grill Gate` describes each of the five subsections by its content and bounds (scope facets, behavior rule, Auto-Mode firing condition, transient capture rule, forbidden-pattern list), not as a literal multi-line markdown block. My Direction 3 performed a translation step from "subsection description in planning brief" to "literal markdown body of the subsection." The implementation synthesis cannot literally lift markdown from `planning/plan.md` because the literal markdown does not exist there. The synthesis must (a) re-read the planning decision, (b) compare the planning decision's subsection content to my Direction 3 literal text on a subsection-by-subsection basis, (c) reconcile any divergence in favor of the planning decision, and (d) lock the reconciled literal text once in `implementation/plan.md`.

Recommendation for synthesis: add a synthesis-pass step before locking the canonical block — "verify that each of the five subsection bodies in Direction 3 faithfully renders the corresponding subsection description in `planning/plan.md` `### Internal layout of ## Seed Grill Gate`; any divergence is resolved in favor of the planning brief." This converts Codex's epistemic caution into a concrete synthesis-pass action.

**Net position after this round**

Codex's rebuttal converges with my independent position on every substantive decision and improves my framing on four execution-mechanic points. None of Codex's four sharpenings (R1–R4) introduces a real fork; all four are additive refinements that strengthen the synthesis without changing the wire-in shape, the canonical text content, the verification leg structure, or the preservation constraints.

Two of my Claude-originated points survive in modified form: S1 (one combined replacement per file) survives the editor-tool-neutrality reframe with full atomicity / anchor-stability / verification-surface reasoning intact; S2 (per-file post-edit status inspection) survives in generalized form as a check against partial-success states regardless of editor primitive. S3 (CRLF/LF) Codex explicitly accepted.

No real fork remains. Synthesis can finalize `## Decision` directly:

- Locked: wire-in shape, canonical text content, named-section hash verification, parallel-safe-as-conflict-safety finding, editor-tool-neutral replacement payload, planning-brief-as-authority cross-check.
- Carry-forward as `implementation/plan.md` `## Risks`: CRLF/LF anchor drift on Windows hosts, scaffold-misread precondition risk, dangling `## Locked Text Fragments` over-eager-fix risk, parallel-batch partial-success status check.
- Carry-forward as `implementation/plan.md` `## Non-Goals`: no Auto Mode gloss, no consult-issue file touched, no `issue-series-structure.md` touched, no repair of the dangling reference.

## Addendum Log

- 2026-05-21 — Initial independent implementation position written from `implementation/plan.md` (scaffold), inherited `planning/plan.md` (synthesized decision), and direct live-bytes grounding against `~/.claude/skills/seed-issue/SKILL.md` and `~/.claude/skills/tamdoma-seed-issue/SKILL.md`. Codex independent implementation position not read. The two `~/.codex/` target files were not re-read directly; the planning brief's byte-identity claim across the four workflow blocks is the basis for treating them as carrying the same workflow text. The implementation phase will re-Read all four files in full as part of Section A.
- 2026-05-21 — Rebuttal addendum written against Codex's independent implementation position only. Codex's rebuttal addendum not read. Recorded six convergence points, conceded three Codex-originated sharpenings (user-global git-tracking exclusion, scaffold-misread precondition risk, Auto Mode no-gloss hard exclusion), and defended three Claude-originated sharpenings Codex's position did not address (one-Edit-per-file atomicity, per-Edit return-status inspection, Windows CRLF/LF anchor drift mitigation). Net position: no real fork remains; synthesis can finalize `## Decision` directly.
- 2026-05-21 — Second-round rebuttal written against Codex's rebuttal addendum, at the operator's explicit request for a deeper debate round. Read Codex's rebuttal addendum. Recorded Codex's acceptance of five Claude-originated execution mechanics (concrete anchors, canonical-payload reuse, single-hash gate verification, workflow grep targets, CRLF/LF risk). Conceded four Codex-originated sharpenings (R1 editor-tool-neutrality, R2 parallelism semantics, R3 named-section preservation, R4 canonical-text cross-check against planning brief) with one operational refinement to R4 (planning brief describes subsections by content, not by literal markdown; synthesis must perform a content-faithfulness check, not a literal-lift). Net position: no real fork survives this round; synthesis can finalize `## Decision`.
