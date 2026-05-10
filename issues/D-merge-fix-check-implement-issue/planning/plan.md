# Planning Plan — fix-check-implement-issue

## User Intent Snapshot

- **Requested change:** Add a single, low-overhead "host codebase scan and stay-inside" rule to `implement-issue` and `check-issue` (both Claude and Codex copies) so every execution pass and every review pass actively scans the host codebase's naming conventions, existing abstraction types, and established placement patterns for documents/scripts/code, and then keeps its work inside those patterns.
- **Outcome sought:** Implementations land using the host codebase's own naming, abstraction types, and placement patterns instead of inventing parallel ones. Reviews actively flag any drift. New names, new abstraction types, and new file/doc/script locations are still allowed, but only when the host codebase does not already provide a primitive that fits — and the reason must be visible in the implementation summary so the QA reviewer pass and `check-issue` can judge it.
- **Why this matters now:** Without an explicit scan, both skills already produce technically correct work that quietly drifts from host-codebase conventions (off-pattern helper names, fresh wrapper layers, freshly invented folders for docs/scripts/code), and the reviewer signs the work off because the review contract never required that check. Across many issues, this is silent net complexity growth that compounds.
- **Constraints and exclusions:** No new mental models, phases, file roles, state prefixes, or extra ceremony. The rule is an in-line expectation on existing passes — start gate, execution workflow, editing standard, mandatory QA reviewer pass, review contract, review standard — not a new dedicated pass, gate, lens, or artifact. Wording must not name any specific framework or stack so it applies to any host codebase, but the behavior it mandates is context-specific to whichever codebase the skills are running inside. Do not touch `consult-issue`, `seed-issue`, or `merge-issue`. Do not refactor surrounding rules beyond the minimal insertion. Preserve existing wording differences between the Claude and Codex copies (the Codex `check-issue` Review Addendum already records reviewer identity fields the Claude copy does not — that asymmetry is preexisting and out of scope here).
- **User clarification (binding):** The new rule does not forbid creating new code, new helpers, new modules, new scripts, new documents, or new folders. It forbids inventing them when the host codebase already provides a primitive (a name, an abstraction type, a placement convention) that fits. New names, abstraction types, or placement locations are allowed only when no existing primitive in the host codebase can carry the requirement, and the reason for introducing them must be made visible to the QA reviewer pass and to `check-issue`.
- **Decision trigger:** Approve the synthesized planning decision when the user accepts: (a) which exact sections of `implement-issue` and `check-issue` carry the new wording, (b) the chosen anchor pattern, (c) the carve-out phrasing and the anti-loophole hook, and (d) where implementer-side reasons for deviation are surfaced. All four are now resolved below in `## Decision`.

## Scope

In scope:

- `implement-issue` skill definition in the Claude global skill folder (`C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`) and the Codex global skill folder (`C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`).
- `check-issue` skill definition in the Claude global skill folder (`C:\Users\ijura\.claude\skills\check-issue\SKILL.md`) and the Codex global skill folder (`C:\Users\ijura\.codex\skills\check-issue\SKILL.md`).
- The wording governing how every execution pass in `implement-issue` and every review pass in `check-issue` treats the host codebase's existing infrastructure, naming conventions, abstraction types, and placement patterns for documents, scripts, and code.
- The mandatory QA reviewer pass in `implement-issue` — its check list must explicitly include drift from host-codebase naming, abstraction types, and placement patterns.

Out of scope:

- New phases, state prefixes, file roles, mental models, or required artifacts.
- Refactoring or rewriting the existing `## Execution Workflow`, `## Editing Standard`, `## Mandatory QA Reviewer Pass`, `## Verification Standard`, `## Review Contract`, or `## Review Standard` beyond the minimal insertion needed.
- Changes to `consult-issue`, `seed-issue`, or `merge-issue` (the `consult-issue` counterpart is tracked under a separate seed report).
- Synchronizing the preexisting Codex-only reviewer identity fields in the Codex `check-issue` Review Addendum template into the Claude copy (preexisting asymmetry, separate question).
- Any host-codebase-specific cleanup, naming convention work, or placement convention work in any consumer repo.

## Non-Goals

- Naming or recommending any specific framework, stack, language, or directory layout in the rule's wording.
- Adding a new "infrastructure review lens" alongside the existing six review lenses.
- Adding a new mandatory section to the implementation plan or the `## Review Addendum`.
- Mandating a procedural template the implementer must produce when a deviation is justified — only that the surfaced reason is specific enough to evidence the scan.

## Deliverables

1. Updated `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md` with the merged canonical paragraph at the top of `## Editing Standard`, the substantive scan mirror in `## Execution Workflow` step 3, and one new bullet in `## Mandatory QA Reviewer Pass` step 3.
2. Updated `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md` with the equivalent three insertions.
3. Updated `C:\Users\ijura\.claude\skills\check-issue\SKILL.md` with the new severity-anchored bullet in `## Review Contract` and the anti-loophole mirror sentence in `## Review Standard`.
4. Updated `C:\Users\ijura\.codex\skills\check-issue\SKILL.md` with the equivalent two insertions, preserving the preexisting reviewer identity fields in `## Review Addendum Format`.
5. Equivalent wording across the Claude and Codex copies of each skill so the contract stays symmetric across consultants and across phases.

## Inputs Reviewed

- Imported portable seed report: `issues/P-draft-fix-check-implement-issue.md`.
- Live skill source: `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`, `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`, `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`, `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`.
- Repo-level context: `D:\Code\Tamdoma\tamdoma-framework\CLAUDE.md` and `C:\Users\ijura\.claude\CLAUDE.md`.
- Consultant positions and rebuttals: `planning/claude.md` (independent position + rebuttal addendum + second response) and `planning/codex.md` (independent position + rebuttal addendum + second response).

## Findings

1. The four skill files already encode a complexity-minimal posture (`implement-issue` `## Editing Standard` rule 3: "Implement organically: prefer extending or reshaping existing code over bolting on parallel codepaths, duplicate helpers, or shadow abstractions") and a net-complexity priority on review (`check-issue` `## Review Contract` lists "unnecessary net complexity growth" as a prioritized lens). These intents implicitly require host-codebase awareness but never name naming conventions, existing abstraction types, or placement patterns as things the implementer must scan and follow or the reviewer must judge against.
2. `implement-issue` `## Execution Workflow` step 4 already says "Prefer integrating with existing seams over adding parallel paths." That covers code seams only. It does not extend to where docs go, where scripts go, what helpers are named, or which abstraction style the codebase already uses.
3. `implement-issue` `## Mandatory QA Reviewer Pass` step 3 enumerates QA checks (contract compliance, missed files, regressions, overscoped changes, verification gaps, unnecessary duplication) and does not include drift from host-codebase naming, abstraction types, or placement patterns.
4. `check-issue` `## Review Contract` and `## Review Standard` enumerate review priorities (missed contract items, regressions, overscoped work, unnecessary net complexity growth, weak or missing verification, behavior mismatches) and do not require judging the implementation against the host codebase's existing naming conventions, abstraction types, or placement patterns.
5. The two copies of each skill are nearly word-for-word identical for the affected sections of `implement-issue`. The Codex `check-issue` `## Review Addendum Format` adds reviewer identity fields the Claude copy does not — preexisting asymmetry, out of scope here.
6. Both consultants converged on three anchors for `implement-issue` (Editing Standard, Execution Workflow, Mandatory QA Reviewer Pass) and two for `check-issue` (Review Contract, Review Standard); on the carve-out phrase "when the host codebase does not already provide a primitive that fits"; on the QA reviewer bullet being added rather than reshaped; on stack-neutral wording; and on leaving the preexisting Codex-only reviewer identity fields untouched.
7. After two rounds of rebuttal the four real forks all resolved (see `## Judge Synthesis`). Two went to Claude (anchor home in `## Editing Standard`; severity discipline embedded inside the `## Review Contract` bullet wording). One went to Codex (durability of the deviation reason triggered by "material to later review" rather than "creates a durable repo artifact"). One landed as a true merge (the anti-loophole hook in `## Review Standard` accepts evidence in either of two forms — a specific candidate primitive considered and rejected, or the relevant pattern space scanned and confirmed empty).

## Judge Synthesis

Both consultants converged after two rounds of rebuttal. Authorship is not evidence; each fork below is judged on the merits.

### Fork 1 — Where the canonical paragraph lives

Claude's position: the canonical paragraph belongs at the top of `## Editing Standard` because that section is *normative* — it is where readers and reviewers go to learn the behavioral rules of the skill. `## Execution Workflow` is *procedural*. The full rule (including the carve-out and the visibility requirement) belongs in the normative section; the procedural section gets a substantive scan-instruction mirror.

Codex's position (initial): discovery-first sequencing puts the rule primary in `## Execution Workflow` step 3, because the failure mode happens at discovery time before an edit shape is chosen. After Claude's rebuttal, Codex conceded that the normative-vs-procedural distinction is fair and that the canonical paragraph can land in `## Editing Standard` as long as the `## Execution Workflow` mirror is substantive (not a one-line pointer back).

**Resolution: Claude wins.** The canonical paragraph lands in `## Editing Standard` (both `implement-issue` copies), with a substantive mirror in `## Execution Workflow` step 3 that names what to scan, and one new bullet in `## Mandatory QA Reviewer Pass` step 3. Both consultants explicitly aligned on this shape after the deeper-debate round.

### Fork 2 — How strict the anti-loophole hook should be

Claude's position (initial): require the implementer's surfaced reason to *name a specific existing primitive considered and why it does not fit*, and tell reviewers in `## Review Standard` to flag deviation reasons that do not name a specific candidate primitive. Closes the "generic excuse" loophole.

Codex's position (initial and rebuttal): the universal "name a specific candidate primitive" requirement is too narrow and turns a posture into a procedural recipe. For genuinely new artifact types where the codebase has no existing pattern at all, the honest answer is "I scanned the relevant pattern space and it is empty" — also evidence of the scan, also defensible. Forcing every deviation into the named-rejected-primitive template would push implementers to invent near-misses to satisfy the rule. Softened framing: a defensible reason that demonstrates the scan, with the review wording calling out reasons that fail to identify the existing primitive *or relevant absence* that justifies the deviation.

After Codex's rebuttal, Claude conceded the universal version was too narrow. The user clarification ("doesn't already have a primitive for it") reads symmetrically across both shapes — a primitive considered and rejected, or no primitive in the relevant pattern space. Claude argued, however, that Codex's softened wording was one notch too soft on its own and risked degrading into "I scanned" as a magic word; Codex's own follow-up sentence ("identifies the existing primitive *or relevant absence*") supplies the right tightening.

**Resolution: Merged.** The carve-out in `## Editing Standard` stays at the posture level: "Introduce new names, new abstraction types, or new placement locations only when the host codebase does not already provide a primitive that fits, and name the reason in the implementation summary so the QA reviewer pass and `check-issue` can judge it." The anti-loophole hook lands in `check-issue` `## Review Standard`: a deviation reason is weak — and therefore a finding under the same severity discipline used for regressions and net complexity growth — when it identifies neither a specific existing primitive considered and the reason it does not fit, nor the relevant pattern space scanned and the reason it is empty for the artifact type. Either form proves the scan happened; neither form lets a generic excuse stand.

### Fork 3 — How to anchor severity discipline

Claude's position: embed the severity-discipline phrase ("the same severity discipline already used for regressions and net complexity growth") *inside* the `## Review Contract` bullet wording. The seed report's acceptance criteria explicitly require the severity equivalence; if it is not in the wording it is not binding.

Codex's position (initial): name the priority but leave the severity equivalence in framing. After Claude's rebuttal, Codex conceded — agreed the acceptance criteria require the severity anchor to be in the wording.

**Resolution: Claude wins.** The new `## Review Contract` bullet carries "the same severity discipline already used for regressions and net complexity growth" inside the wording. This is binding, not interpretive.

### Fork 4 — When the deviation reason needs durable recording

Claude's position (initial): the implementer's deviation reason goes in the implementation summary always; when the deviation creates a durable repo artifact (a new helper name, a new module, a new folder, a new doc location), the rule additionally asks for one short sentence inside the existing implementation `plan.md`. The trigger is artifact permanence.

Codex's position (initial): the trigger should be "material to later review", not artifact permanence. A new helper name can be durable but obvious and low-risk; a temporary script or placement choice can be review-material even if it is not meant to live long-term. Durability should track reviewer need, not artifact permanence.

**Resolution: Codex wins.** Claude conceded in the second response. The right axis is reviewer need: deviation reasons go in the implementation summary by default, and into the existing implementation `plan.md` when the deviation is material to QA or to later `check-issue`. This uses an existing surface (no new section, no new artifact) and ties durability to the right axis.

## Decision

The merged plan, ready for the implementation consult phase to execute. Wording shown is intent, not literal copy — the implementation phase owns the final phrasing.

### `implement-issue` (both Claude and Codex copies)

1. **Top of `## Editing Standard`, before the existing numbered list.** Insert a canonical paragraph (intent):

   > Before editing, scan the host codebase enough to understand its naming conventions, the abstraction types it already uses, and the established patterns for where documents, scripts, and code are placed. Implement using those same conventions, abstraction types, and placement patterns where the host codebase already provides a primitive that fits. Introduce new names, new abstraction types, or new placement locations only when the host codebase does not already provide a primitive that fits, and name the reason in the implementation summary so the QA reviewer pass and `check-issue` can judge it. When the deviation is material to later review, also record one short sentence inside the existing implementation `plan.md`. Wording is independent of any specific stack or framework.

2. **`## Execution Workflow` step 3.** Extend the existing live-surface inspection so it includes the host-codebase scan as a substantive instruction (not a one-line pointer):

   > Inspect the live repo surfaces the work will touch, including host-codebase naming conventions, existing abstraction types, and established patterns for where documents, scripts, and code are placed.

3. **`## Mandatory QA Reviewer Pass` step 3.** Add one new bullet to the QA check list:

   > drift from host-codebase naming conventions, abstraction types, or placement patterns for documents, scripts, and code, unless the implementer surfaced an explicit and defensible reason in the implementation summary or the implementation `plan.md`.

### `check-issue` (both Claude and Codex copies)

1. **`## Review Contract`, end of the prioritized list.** Add one new bullet (intent):

   > drift from the host codebase's existing naming conventions, existing abstraction types, and established placement patterns for documents, scripts, and code, when the implementer did not surface a defensible reason for introducing new ones — judged with the same severity discipline already used for regressions and net complexity growth.

2. **`## Review Standard` step 2.** Add a mirror sentence after "the relevant plan requirement" (intent):

   > Treat the host codebase's existing naming conventions, abstraction types, and placement patterns as relevant requirements when implicit. Treat a deviation reason as weak when it identifies neither a specific existing primitive considered and the reason it does not fit, nor the relevant pattern space scanned and the reason it is empty for the artifact type.

3. **Preserve as-is.** Do not modify the preexisting Codex-only reviewer identity fields in the Codex `check-issue` `## Review Addendum Format` section.

### Cross-cutting

- Wording is stack-neutral: no specific framework, stack, repo, or directory layout is named.
- Surrounding numbered rules in the affected sections are not renumbered or rewritten; insertions are pure additions.
- The Claude and Codex copies of each skill carry equivalent rule wording, with the preexisting Codex-only reviewer identity fields in `check-issue` left untouched.
- No new section, heading, state prefix, file role, or required artifact is introduced.

## Detailed Checklist

### Workstream A — Authorship for `implement-issue`

- [ ] Draft the canonical paragraph for `## Editing Standard` per the decision above.
  - [ ] Wording requires an active scan of host-codebase naming conventions, existing abstraction types, and placement patterns for documents, scripts, and code.
  - [ ] Wording requires implementing using those same conventions, abstraction types, and placement patterns when the host codebase already provides a primitive that fits.
  - [ ] Carve-out uses "when the host codebase does not already provide a primitive that fits".
  - [ ] Visibility clause requires the deviation reason in the implementation summary, and in the implementation `plan.md` when material to later review.
  - [ ] Wording is stack-neutral.
- [ ] Draft the substantive scan instruction extension for `## Execution Workflow` step 3.
- [ ] Draft the new bullet for `## Mandatory QA Reviewer Pass` step 3.

### Workstream B — Authorship for `check-issue`

- [ ] Draft the new bullet for `## Review Contract`'s prioritized list.
  - [ ] Wording covers invented naming, invented abstraction types, and off-pattern document/script/code placement.
  - [ ] Severity discipline phrase ("the same severity discipline already used for regressions and net complexity growth") is inside the bullet wording.
- [ ] Draft the mirror sentence for `## Review Standard` step 2 with the two-form anti-loophole hook (named candidate primitive considered OR pattern space scanned and confirmed empty).

### Workstream C — Application across the four files

- [ ] Apply the Workstream A wording to `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`.
- [ ] Apply equivalent wording to `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`.
- [ ] Apply the Workstream B wording to `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`.
- [ ] Apply equivalent wording to `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`, preserving the preexisting reviewer identity fields in `## Review Addendum Format`.
- [ ] Diff each pair of copies and confirm rule wording is equivalent across Claude and Codex.

### Workstream D — Symmetry, minimality, verification

- [ ] Verify no new section, heading, state prefix, or required artifact has been introduced.
- [ ] Verify surrounding numbered rules in `## Execution Workflow`, `## Editing Standard`, `## Mandatory QA Reviewer Pass`, `## Verification Standard`, `## Review Contract`, and `## Review Standard` are not renumbered or rewritten beyond the insertion.
- [ ] Verify the rule's wording does not name any specific framework, stack, repo, or directory layout.
- [ ] Read each updated skill file end-to-end and confirm the new wording reads as a natural extension of the existing complexity-minimal posture, not as new ceremony.
- [ ] Confirm in `implement-issue` that the canonical paragraph plus the two mirrors together make the rule visible at the start gate, execution workflow, editing, and mandatory QA reviewer pass.
- [ ] Confirm in `check-issue` that the new bullet plus the mirror sentence make the rule visible in both the review contract and the review standard.
- [ ] Confirm legitimate new work (where no host-codebase primitive fits) is not blocked or framed as a finding by default — a careful read should make it clear that new work plus a defensible reason is normal, not an exception.

## Acceptance Criteria

- `implement-issue`, in both the Claude global and Codex global copies, contains an explicit rule stating that every execution pass — start gate, execution workflow, editing, the mandatory QA reviewer pass — must first scan how the host codebase currently works (its naming conventions, existing abstraction types, and established patterns for where documents/scripts/code are placed) and then implement using those same conventions, abstraction types, and locations, only deviating when no existing primitive fits and naming the reason in the implementation summary (and, when material to later review, in the implementation `plan.md`).
- `check-issue`, in both the Claude global and Codex global copies, contains an explicit rule stating that every review pass must judge the implementation against the host codebase's existing naming conventions, existing abstraction types, and established placement patterns, and must treat invented naming, invented abstraction types, and misplaced documents/scripts/code as findings unless the implementer has surfaced a defensible reason — where "defensible" means the reason identifies either a specific existing primitive considered and why it does not fit, or the relevant pattern space scanned and confirmed empty for the artifact type.
- The new `## Review Contract` bullet carries the severity-discipline anchor "the same severity discipline already used for regressions and net complexity growth" inside the wording itself.
- The mandatory QA reviewer pass in `implement-issue` is explicitly told to check for drift from the host codebase's existing naming conventions, abstraction types, and placement patterns, alongside its existing checks.
- In both skills, the rule visibly applies across all phases of the workflow, not just one. A reader of either skill can see that the same scan-and-stay-inside expectation governs every pass.
- The rule's wording does not name any specific framework, stack, or repo, so it applies uniformly to any codebase the skills are run inside.
- The rule explicitly allows new names, new abstraction types, and new placement locations when the host codebase does not already provide a primitive that fits, and requires the reason to be visible to the QA reviewer pass and to `check-issue`.
- The rules live inside existing sections of each skill (`## Editing Standard`, `## Execution Workflow`, `## Mandatory QA Reviewer Pass` for `implement-issue`; `## Review Contract`, `## Review Standard` for `check-issue`), not in new sections.
- No new mental models, file roles, phases, prefixes, or required artifacts are added.
- The change is a small textual addition; surrounding rules are not rewritten.
- Both the Claude and Codex versions of each skill carry equivalent rule wording, with the preexisting Codex-only reviewer identity fields in the Codex `check-issue` Review Addendum format unchanged.

## Done Means

- This `planning/plan.md` carries one merged decision; both consultant files (`planning/claude.md`, `planning/codex.md`) carry substantive independent positions plus substantive rebuttal addendums and matching second responses; planning synthesis is complete and awaiting user approval.
- On approval, the issue root advances `P-synth-fix-check-implement-issue → I-draft-fix-check-implement-issue` and the implementation consult phase begins.
- The implementation phase will own the actual edits to the four `SKILL.md` files using the wording in `## Decision`. This planning phase only owns the decision.

## Addendum Log

- 2026-05-09 — Issue created from imported portable seed report `issues/P-draft-fix-check-implement-issue.md`. User clarification recorded: the rule is not a prohibition on creating new code, helpers, modules, scripts, documents, or folders. It is a prohibition on inventing them when the host codebase already provides a primitive that fits. New work is allowed when no existing primitive fits, with the reason made visible to the QA reviewer pass and to `check-issue`.
- 2026-05-09 — Both consultants wrote independent planning positions and one rebuttal round each.
- 2026-05-09 — User explicitly requested a deeper-debate round; both consultants wrote `### Second Response` sections answering the peer's rebuttal addendum directly.
- 2026-05-09 — Planning synthesis pass written. All four real forks resolved on the merits: anchor home in `## Editing Standard` (Claude wins, Codex conceded); two-form anti-loophole hook in `## Review Standard` (merged); severity discipline embedded inside the `## Review Contract` bullet (Claude wins, Codex conceded); deviation-reason durability triggered by "material to later review" (Codex wins, Claude conceded). `## Decision` finalized; awaiting user approval before advancing to the implementation phase.
