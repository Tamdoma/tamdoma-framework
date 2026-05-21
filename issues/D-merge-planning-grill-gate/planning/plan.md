# Planning Plan — Planning Grill Gate

## User Intent Snapshot

- **Requested change**: Add a bounded "planning grill" gate to all four global consult-issue variants — `consult-issue` and `tamdoma-consult-issue` in both `.claude/skills/` and `.codex/skills/` — fired once per planning phase as an explicit operator-invoked mode, before any independent planning position is written. The operator's actual workflow most commonly runs the two independent consultations in parallel (both started at the same time), so the gate cannot live as a head-of-pass step inside `## Standard Review Sequence`; it must run as a single pre-consultation pass against the operator that sharpens `plan.md` for both consultants to read.
- **Outcome sought**: Independent planning positions are written against a clarified, grilled-out understanding of the brief rather than against the raw seed text, so synthesis rounds spend energy resolving real tradeoffs rather than reverse-engineering operator intent. The grill is shaping behavior, not record-leaving behavior: it reshapes the planning brief in place and leaves no extra subheading behind.
- **Why this matters now**: The current planning flow lets independent positions commit interpretations from fuzzy or under-specified briefs. The two consultants then diverge on hidden assumptions, multiplying synthesis rework. The framework already grounds its documentation reading (in the two `tamdoma-*` variants), but lacks the matching operator-intent grounding the source pattern also provides.
- **Constraints and exclusions**: Do most with least lines, least complexity, least mental-model burden. The grill applies only before initial planning positions are written — not to rebuttal addendums, not to synthesis, not to any implementation-phase pass. Existing doc-grounding methodology in the two `tamdoma-*` variants is not to be touched. `issue-series-structure.md` is not in scope. `## Plan Editing Rule` is not modified; no cross-reference is added.
- **Decision trigger**: Operator approval of this synthesized planning decision promotes this issue into `I-draft` for the implementation-planning round.

## Scope

In scope:

- Edit all four global `consult-issue` skill files to add one new normative `## Planning Grill Gate` section, plus minimal wire-in edits to the existing `## Standard Review Sequence`, `## Output Standard`, `## Create Flow` (step 9), and `## Portable Seed Report Import Flow` (step 15) sections of each file.
- Lock the gate's scope, behavior, shaping format, wire-in points, question-batching parallelism rules, forbidden-pattern guard, lane authorization, termination contract, natural-language invocation and short-circuit behavior, and skill-shape parity contract.
- Honor structural parity between the four files modulo each file's runner ownership and Tamdoma framework-anchor wrapping.

Out of scope:

- Any edit to `issue-series-structure.md`.
- Any change to the existing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format` sections of the two Tamdoma variants.
- Any edit to `## Plan Editing Rule` in any of the four target files (no cross-reference added).
- Any rebuttal-phase, synthesis-phase, attach-flow-non-initial, or implementation-phase grill behavior.
- Any cross-agent grill coordination, parallel sub-topic grills, separate grill files, or design-tree walking.
- Any change to the consultant file template (`# Position` / `# Recommended Direction` / `# Risks` / `# Simpler Alternative` / `# Checklist` / `## Rebuttal Addendum` / `## Addendum Log`).
- Any change to the seed-issue file at `issues/P-draft-<slug>.md`; it stays a transient pre-planning source artifact.

## Non-Goals

- Do not introduce a new file, new subheading, separate `grill.md`, or `## Mutual Understanding` block. The grill's only durable artifact is the sharpened brief itself.
- Do not introduce a fixed round count, sequential single-question API, per-question gating loop, or design-tree walking.
- Do not force the gate to fire on clean briefs; zero-question-batch termination is a valid run.
- Do not extend the gate to rebuttal addendums, synthesis passes, attach-flow non-initial passes, or any implementation-phase pass.
- Do not add a cross-reference inside `## Plan Editing Rule`; the gate text is the sole authorization surface for the initial-pass `plan.md` edit lane.

## Deliverables

- One new `## Planning Grill Gate` section added to each of the four target SKILL.md files.
- One amended `## Standard Review Sequence` section per file, adding a single cross-reference sentence that points to `## Planning Grill Gate` and states the operator may invoke `planning grill pass` mode before any initial planning position is written.
- One amended `## Output Standard` per file, listing the new `planning grill pass` operation label.
- One amended `## Create Flow` step 9 per file, making the existing "Write or update `planning/<consultant>.md`" step conditional on grill mode: when grill mode is active in the invocation, run the grill (per `## Planning Grill Gate`) in place of writing the first independent position and exit; otherwise, write or update the consultant file as today.
- One amended `## Portable Seed Report Import Flow` step 15 per file, applying the same conditional.
- No other file content touched. No new section, no new subheading, no cross-reference inside `## Plan Editing Rule`.

## Inputs Reviewed

- Imported seed: `issues/P-draft-planning-grill-gate.md` (full report). Source material for this brief.
- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` (Claude-runner base variant, target file 1 of 4).
- `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md` (Claude-runner Tamdoma variant, target file 2 of 4).
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` (Codex-runner base variant, target file 3 of 4).
- `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md` (Codex-runner Tamdoma variant, target file 4 of 4).
- `.claude/docs/reference-index.md` — framework reference map; confirmed the four target SKILL.md files are not indexed under the framework checkout's `.claude/skills/` table (they live in user-global skill folders).
- `.claude/workflow/orchestrator.md` — confirmed the framework checkout has activation markers for the Tamdoma variant of this skill.
- `issue-series-structure.md` — confirmed the four parallel structurally-identical file edits qualify as one parallel batch under the existing parallelization rules; confirmed no structural-reference edits are needed.
- `planning/codex.md` — Codex's independent planning position, Codex's rebuttal addendum (against Claude's initial position), and Codex's second-round addendum (against Claude's rebuttal addendum, operator-requested deeper-debate round).
- `planning/claude.md` — Claude's independent planning position, Claude's rebuttal addendum (against Codex's initial position), and Claude's `## Response to Codex's Rebuttal` subsection (against Codex's rebuttal addendum, operator-requested deeper-debate round).

## Findings

### F1. Doc-grounding "already implemented" only in the two Tamdoma variants

The seed report claims (line 7) that the four consult-issue variants already encode "the existing `grill-with-docs`-derived doc-grounding pass already implemented in the four skills." On inspection, only the two `tamdoma-*` variants carry an explicit `## Framework Context Anchor` block citing `grill-with-docs`. The two base variants (`.claude/skills/consult-issue/SKILL.md` and `.codex/skills/consult-issue/SKILL.md`) only carry the generic host-codebase-grounding paragraph at the top of `## Standard Review Sequence`. This is a real divergence between the seed's claim and the live surfaces, resolved at synthesis as T1 (see `## Doc/Code Tensions`) and reflected in D3.

### F2. The four target files live outside the framework checkout

Per `reference-index.md`, the framework's owned skills table covers `.claude/skills/admin-*` through `.claude/skills/_template/`. The four target SKILL.md files (user-global `.claude/skills/consult-issue/`, `.claude/skills/tamdoma-consult-issue/`, `.codex/skills/consult-issue/`, `.codex/skills/tamdoma-consult-issue/`) are not listed in the framework's index. The implementation phase must touch user-global paths outside the framework checkout, and the standard `tamdoma-implement-issue` `Related Docs` discipline cannot apply because these files have no `Related Docs` row. Verification stance resolved at synthesis: implementation verifies by direct file-content read of each target file (see Workstream E).

### F3. The seed asserts in-place mutation of `planning/plan.md` by the consultant during the grill

The seed says (line 24) "Answers integrate directly into the planning brief in place — sharpening scope, decision triggers, acceptance criteria, and non-goals inside the brief's existing sections." Today's consult-issue contract reserves `plan.md` mutation for the synthesis pass; the initial Codex and Claude passes write only to `codex.md` and `claude.md`. The grill thus opens a new edit lane: consultants edit `plan.md` during initial passes. Resolved at synthesis as T2 (see `## Doc/Code Tensions`) and D2: the gate text inside `## Planning Grill Gate` is the sole authorization surface for this lane, and it carries three explicit constraints. No cross-reference is added to `## Plan Editing Rule`; the existing rule continues to govern how edits inside the authorized lane are made.

### F4. The operator's actual workflow runs the two consultations in parallel; the grill cannot live as a head-of-pass step

The seed says (line 19) "At the head of each consultant's initial planning position pass, the consultant runs a bounded grill round against the operator." The seed's wording implicitly assumes serial consultation. The operator's actual consult-issue workflow most commonly runs the two parallel consultations simultaneously: both consultants start at the same time, both read the raw `plan.md` before either has written to it, and neither sees the other's edits before writing its independent position. The earlier dual-grill-with-self-limiting-termination design is therefore invalid — two simultaneous grills would race on the same fuzzy brief without either consultant seeing the other's edits in time to "self-limit." Resolved at synthesis as D1 (then refined to Option A): the grill becomes a single-consultant operator-invoked **grill mode** that runs once per planning phase as a separate pre-consultation pass, executed by the issue-creating agent during the same invocation that runs `## Create Flow` or `## Portable Seed Report Import Flow`. The consultant in grill mode sharpens `plan.md` and exits without writing its first independent position; the operator then launches separate `consult-issue` invocations (serially or in parallel — both work cleanly because `plan.md` is already sharpened) to obtain both consultants' first independent positions against the sharpened brief.

### F5. Termination is self-attested by the consultant

The seed says (line 22) "Terminates when the consultant self-declares no remaining material fuzz; operator can short-circuit at any time." Resolved at synthesis as D4: termination is anchored against a single five-surface list (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture) that serves as both the scanning prompt and the termination test. No minimum-batch floor; zero-question-batch termination is a valid run; operator can short-circuit at any time.

### F6. Fast-path skip mechanism is named but not specified

The seed says (line 65) "Does not fire when the operator explicitly asks for a fast-path skip (e.g., trivial issues, doc-only edits)." Resolved at synthesis as D5: operator skips via natural language with example phrases ("skip the grill," "fast path," "go straight to position," "this is trivial"). No command grammar is introduced.

### F7. Locked Text Fragments / Forbidden-term scan list referenced but not yet read

The Tamdoma variant references `## Locked Text Fragments`, `### Forbidden-term scan list` for the full forbidden-term enforcement. Resolved at synthesis: the gate's forbidden-pattern paragraph is self-contained and does not require a cross-reference to a fragment list. Implementation must not paste a `Locked Text Fragments` cross-reference into any of the four target files unless that same edit also creates the fragment list inside the same SKILL.md surface.

## Decision

The synthesis judged both consultant positions plus the full two-round rebuttal exchange on each side. Both consultants converged on the gate's shape at first pass; the rebuttal rounds tightened the gate's specific contracts. The merged decisions below are the locked planning contract that implementation must execute.

### D1. Single-consultant grill mode, explicitly invoked, runs once per planning phase before any independent position is written; executed by the issue-creating agent (Option A)

**Decision**: Revised after operator-revealed workflow fact (parallel consultations are the common case), then refined post-synthesis to Option A (grill executed by the issue-creating agent; grill replaces the creating consultant's first-independent-position write).

The operator's actual consult-issue workflow most commonly runs the two parallel consultations simultaneously — both consultants start at the same time and neither sees the other's edits until after both have written their independent positions. The earlier dual-grill-with-self-limiting-termination design assumed serial consultation (Codex grills first → writes position → Claude grills against the sharpened brief → terminates with zero questions when fuzz is already resolved) and is therefore invalid in the operator's actual workflow.

The revised gate fires as an explicit operator-invoked **grill mode** of the consult-issue skill, not as a head-of-pass prerequisite step inside `## Standard Review Sequence`. The mode runs **once per planning phase**, executed by **the issue-creating agent**: whichever runner the operator invokes to run `## Create Flow` or `## Portable Seed Report Import Flow`. The grill consultant:

1. Reads `plan.md` (and the applicable grounding surfaces per D3 — the variant-specific grounding contract already defined in each skill version).
2. Scans for material fuzz against the five-surface list (D4).
3. Asks batched questions only when material fuzz remains.
4. Integrates the operator's answers into `plan.md` sections in place, scoped by the three lane constraints from D2.
5. Writes one neutral one-line addendum-log entry recording the grill pass.
6. **Replaces the first-independent-position write step** in `## Create Flow` (step 9) and `## Portable Seed Report Import Flow` (step 15): when grill mode is active, the creating consultant exits after the grill without writing its first independent position to `claude.md` or `codex.md`.

After the grill pass completes, the operator launches separate `consult-issue` invocations — serially, in parallel, or one at a time — to obtain both consultants' first independent positions against the now-sharpened `plan.md`. No consultant has committed an interpretation before the grill is integrated; both first independent positions are written against the same sharpened input, with no information asymmetry from the live grilling exchange (only the durable written sharpening crosses from the grill to the subsequent passes).

**Reason**: Parallel consultation breaks the self-limiting-termination assumption (two consultants reading the raw `plan.md` at the same time would both decide to grill, both ask overlapping batched questions, both attempt to write back to `plan.md`, and would never see each other's edits in time for either to "self-limit"). Single-consultant explicit-trigger grill mode tied to the issue-creating agent (a) eliminates the race condition entirely, (b) decouples the grill from the consultant-position-writing pass so the operator's parallel-consultation workflow is preserved, (c) keeps operator burden at one explicit invocation per planning phase, (d) preserves the independent-positions invariant — both consultant positions are written independently against the same (sharpened) `plan.md` — and (e) avoids the information asymmetry that would arise if the grill-running consultant also wrote its first position in the same invocation (Option B): the grill-running consultant would have access to both the durable written sharpening and the ephemeral live grilling exchange in chat tone or qualifiers, while the other consultant would only have the former.

This decision deviates from the seed's literal wording ("At the head of each consultant's initial planning position pass, the consultant runs a bounded grill round against the operator") on the firing-trigger point only. The seed's wording was written under an implicit assumption of serial consultation; with the operator's actual workflow revealed and Option A locked, the wording resolves to "once per planning phase, executed by the issue-creating agent during the create or seed-import invocation, before any independent position is written; the grill replaces the creating consultant's first-position write." All other gate contracts (lane authorization, termination test, skip behavior, forbidden-pattern guard) are preserved.

### D2. Authorize a narrow `plan.md` edit lane, scoped by three explicit constraints, with no cross-reference

**Decision**: Merged (Codex won the cross-reference fork; Claude conceded in rebuttal-of-rebuttal).

`## Planning Grill Gate` authorizes a narrow `plan.md` edit lane during the grill turn, scoped by three explicit constraints stated inside the gate text:

1. Edits are limited to the brief's existing content sections (scope, decision triggers, acceptance criteria, non-goals, constraints).
2. Writes to the existing `## Addendum Log` section are allowed — one neutral one-line entry per grill round.
3. No new subheading is introduced anywhere — not in `plan.md`, not in `claude.md`, not in `codex.md`, not in the seed file.

The existing `## Plan Editing Rule` continues to govern how edits inside the authorized lane are made (integrate, rewrite affected sections, remove stale material, keep `plan.md` authoritative). **No cross-reference is added inside `## Plan Editing Rule`.**

**Reason**: A cross-reference would silently expand the deliverables to "three amended sections per file" and break the "at most one new section plus two small amendments per file" acceptance criterion. The three explicit lane constraints stated inside the gate text are sufficient to keep the lane narrow without the cross-reference; the existing `## Plan Editing Rule` already governs how edits are made once the lane is open. Bidirectional discoverability is preserved by keeping the gate text emphatic about the lane.

### D3. Variant-specific trigger wording

**Decision**: Codex (Claude conceded in rebuttal-of-rebuttal).

- Tamdoma variants (`.claude/skills/tamdoma-consult-issue/SKILL.md`, `.codex/skills/tamdoma-consult-issue/SKILL.md`): "after framework grounding, phase-brief reading, and relevant host-codebase context."
- Base variants (`.claude/skills/consult-issue/SKILL.md`, `.codex/skills/consult-issue/SKILL.md`): "after phase-brief reading and relevant host-codebase context."

**Reason**: Doc-grounding parity wording in the base variants would be fiction; the base variants only carry the generic host-codebase-grounding paragraph at the top of `## Standard Review Sequence`. The Tamdoma wording explicitly preserves phase-brief reading and host-codebase grounding as prerequisites alongside framework grounding, which the existing Tamdoma flow already requires. Claude's earlier reduction to "after doc-grounding completes" silently dropped phase-brief reading and host-codebase grounding from the Tamdoma prerequisites.

### D4. Self-attested termination, anchored by a single five-surface list

**Decision**: Merged (Claude's collapse opportunity from the rebuttal-of-rebuttal round, folded with Codex's consequence-surface framing).

Termination is self-attested: the consultant declares the grill complete when no remaining material fuzz threatens any of the five planning-brief consequence surfaces. The same five-surface list serves as both the scanning prompt ("is there ambiguity in any of these surfaces?") and the termination test ("does any remaining fuzz still threaten one of these surfaces?"). No minimum-batch floor; zero-question-batch termination is a valid run; operator can short-circuit at any time.

The five consequence surfaces are: **scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture.**

**Reason**: A minimum-batch floor would force grilling on briefs the consultant judges clean, which the seed forbids. The collapsed five-surface list serves both scanning and termination jobs at once and matches the seed's minimum-complexity intent. The surfaces map directly to the planning brief's own sections, so the consultant can scan and terminate against the same anchor without maintaining two parallel lists.

### D5. Natural-language grill-mode invocation; natural-language mid-grill short-circuit

**Decision**: Revised to track D1's revised firing semantics; further refined under Option A to tie the invocation to `## Create Flow` and `## Portable Seed Report Import Flow`.

The gate **does not fire by default**. The operator invokes grill mode by including a grill-mode signal in the `consult-issue` invocation that runs `## Create Flow` or `## Portable Seed Report Import Flow` — examples: "grill the brief first," "do a planning grill pass," "grill the planning phase," "sharpen the brief." When the consultant detects a grill-mode signal during create or seed-import, it enters grill mode (per D1), runs the grill in place of writing its first independent position, and exits. When no grill-mode signal is present, the create or seed-import flow runs as today — no grill, the creating consultant writes its own first independent position to `claude.md` or `codex.md` in the same invocation.

Mid-grill, the operator can short-circuit at any time with natural language — examples: "that's enough," "fast path from here," "skip the rest." The consultant honors the short-circuit, writes whatever sharpening it has gathered so far (if any), records the addendum-log entry, and exits.

The gate text inside `## Planning Grill Gate` documents both the invocation signal and the mid-grill short-circuit in one paragraph each. No new command grammar is introduced; the dispatch is purely natural-language.

**Reason**: Every fixed grammar adds mental-model burden the seed asks to minimize. Operator natural-language costs zero new vocabulary and matches how the rest of the consult-issue surfaces handle operator instructions. The default-off semantics (grill fires only on explicit operator request) is the cleanest way to keep the parallel-consultation workflow uncoupled from the gate — if the operator does not invoke grill mode, the consult-issue skill behaves exactly as today.

### Sub-fork P1. Parity-description labels normalized; implementation inspects live `## Standard Review Sequence`

**Decision**: Merged (Claude's option-a rename, plus Codex's live-file-inspection verification stance).

The four target files are referenced in implementation-facing documentation as:

- `.claude/skills/consult-issue/SKILL.md` — Claude-runner base variant; no framework-anchor wrapping.
- `.claude/skills/tamdoma-consult-issue/SKILL.md` — Claude-runner Tamdoma variant; gate placed after the existing framework-anchor sections; no edit to those sections.
- `.codex/skills/consult-issue/SKILL.md` — Codex-runner base variant; no framework-anchor wrapping.
- `.codex/skills/tamdoma-consult-issue/SKILL.md` — Codex-runner Tamdoma variant; gate placed after the existing framework-anchor sections; no edit to those sections.

The runner-variant labels describe which agent owns each skill folder, not consultant pass order. Implementation inspects each target file's actual structure to (a) place the new `## Planning Grill Gate` section per the per-runner authoring conventions in Workstream C and (b) add the single cross-reference sentence to `## Standard Review Sequence` in a location that fits each file's existing prose flow.

**Reason**: The earlier "Claude-first ordering" / "Codex-first ordering" labels conflated runner ownership with consultant pass order. With D1 revised so the grill is no longer a head-of-pass prerequisite step but an operator-invoked mode, the pass-order distinction no longer affects wire-in placement. The runner-variant labels preserve the useful file-ownership distinction (each runner has its own authoring conventions for the new section); the live-file-inspection rule keeps the section placement tied to durable skill surfaces rather than to potentially stale shorthand.

### Sub-fork P2. Simpler-alternative options closed as rejected

**Decision**: Codex.

Both the one-line sequence-only alternative and the three-bullet no-section alternative are closed as rejected. The seed's deliverables explicitly require a new `## Planning Grill Gate` section in each target file. Keeping a no-section alternative live would force synthesis to rewrite the issue's core deliverable, not merely choose a smaller implementation spelling. The minimum-viable implementation contract is one new section plus two small amendments per file.

**Reason**: The one-line alternative cannot carry the lane authorization, termination contract, skip grammar, or forbidden-pattern exclusions. The three-bullet alternative would require deleting the new-section deliverable, which is a seed-level change outside synthesis authority. Discoverability of the gate in each file's table of contents also matters: the new section is the durable surface a future implementing or checking agent encounters when they read the SKILL.md top-down.

## Detailed Checklist

The synthesized checklist below carries forward to the implementation phase. The planning-phase fork-resolution items are now locked above and removed from the active checklist.

### Workstream A — Gate text contract

- [ ] Each target file's new `## Planning Grill Gate` section defines: when the gate fires (single-consultant grill mode, explicitly invoked by the operator during `## Create Flow` or `## Portable Seed Report Import Flow`; fires once per planning phase); what it does (batched-question grilling of material fuzz, scoped to the five consequence surfaces, by the issue-creating agent in place of writing its first independent position); how operator answers integrate (in-place into existing `plan.md` content sections plus one-line addendum-log entry per grill pass); how it terminates (self-attested when no remaining material fuzz threatens any of the five surfaces); how the grill-mode consultant exits (without writing its first independent position to `claude.md` or `codex.md`; the grill replaces step 9 of `## Create Flow` and step 15 of `## Portable Seed Report Import Flow`); what is explicitly excluded (rebuttal pass, synthesis pass, attach-flow non-initial pass, all implementation-phase passes, automatic firing at the head of any consultant pass).
- [ ] Each gate's "after grounding" trigger uses variant-specific wording per D3: "after framework grounding, phase-brief reading, and relevant host-codebase context" in the two Tamdoma variants; "after phase-brief reading and relevant host-codebase context" in the two base variants.
- [ ] Each gate's lane-authorization paragraph carries the three explicit constraints from D2: edits limited to the brief's existing content sections (scope, decision triggers, acceptance criteria, non-goals, constraints); writes to the existing `## Addendum Log` section allowed (one neutral one-line entry per grill pass); no new subheading anywhere.
- [ ] Each gate's termination paragraph anchors against the single five-surface list (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture), with no minimum-batch floor; states that zero-question-batch termination is a valid run; states that the operator can short-circuit at any time.
- [ ] Each gate's invocation-and-skip paragraph documents (a) the natural-language grill-mode invocation signal with example phrases ("grill the brief first," "do a planning grill pass," "grill the planning phase," "sharpen the brief"); (b) the default-off semantics (no grill-mode signal in the invocation message = no grill, run standard initial pass); (c) the mid-grill natural-language short-circuit with example phrases ("that's enough," "fast path from here," "skip the rest"); and states that no new command grammar is introduced.
- [ ] Each gate's forbidden-pattern paragraph excludes sequential single-question API behavior, per-question gating loops, and design-tree walking; states that the only in-grill parallelism is question batching by category within a single turn.

### Workstream B — Wire-in points

- [ ] In each target file's `## Standard Review Sequence`, add a single cross-reference sentence (placed in a location that fits each file's existing prose flow — inspect the live file) stating that the operator may invoke `planning grill pass` mode before any initial planning position pass, and pointing to `## Planning Grill Gate` for the gate's full contract. The cross-reference does not modify any of the existing pass steps and does not insert a prerequisite step ahead of them.
- [ ] In each target file's `## Output Standard`, add the operation label `planning grill pass` to the labels list.
- [ ] In each target file's `## Create Flow` step 9, make the existing "Write or update `planning/<consultant>.md`" step conditional on grill mode: when grill mode is active, run the grill (per `## Planning Grill Gate`) in place of writing the first independent position and exit; otherwise, write or update the consultant file as today. Use the runner-appropriate consultant file name (`planning/claude.md` for Claude-runner variants, `planning/codex.md` for Codex-runner variants).
- [ ] In each target file's `## Portable Seed Report Import Flow` step 15, apply the same conditional with the same runner-appropriate consultant file name.
- [ ] Verify no other section requires structural edits in any of the four files.

### Workstream C — Per-runner authoring conventions

- [ ] `.claude/skills/consult-issue/SKILL.md` (Claude-runner base): no framework-anchor wrapping; gate placed between `## Standard Review Sequence` and the next existing section.
- [ ] `.claude/skills/tamdoma-consult-issue/SKILL.md` (Claude-runner Tamdoma): place the gate after the existing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` sections; do not edit any of those sections.
- [ ] `.codex/skills/consult-issue/SKILL.md` (Codex-runner base): no framework-anchor wrapping; gate placed between `## Standard Review Sequence` and the next existing section.
- [ ] `.codex/skills/tamdoma-consult-issue/SKILL.md` (Codex-runner Tamdoma): place the gate after the existing framework-anchor sections; do not edit those sections.

### Workstream D — Preservation and forbidden-pattern guard

- [ ] Do not modify any line of the existing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format` sections in either Tamdoma variant.
- [ ] Do not introduce sequential single-question API behavior, per-question gating, or design-tree walking.
- [ ] Do not introduce a new file, new subheading, separate `grill.md`, or `## Mutual Understanding` block.
- [ ] Do not modify `issue-series-structure.md`.
- [ ] Do not add a cross-reference inside `## Plan Editing Rule` in any of the four target files.
- [ ] Do not paste a `Locked Text Fragments` cross-reference into any target file unless that same edit also creates the fragment list inside the same SKILL.md surface.

### Workstream E — Verification

- [ ] Verify each of the four target SKILL.md files contains the new `## Planning Grill Gate` section with all six gate-text contracts (Workstream A items).
- [ ] Verify each file's `## Standard Review Sequence` carries the single cross-reference sentence (placed via live-file inspection) and that no prerequisite step has been inserted ahead of any existing pass step.
- [ ] Verify each file's `## Output Standard` lists `planning grill pass`.
- [ ] Verify the four edits are structurally identical modulo runner ordering and Tamdoma framework-anchor wrapping.
- [ ] Verify the consultant file template is unchanged in any of the four files.
- [ ] Verify the seed-issue file at `issues/P-draft-planning-grill-gate.md` is unmodified.
- [ ] Verify framework-side reference-index coverage is not used as proxy verification: implementation checks the four target SKILL.md files directly by file-content read.
- [ ] Verify the absolute paths under `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\` are the only write targets; no write goes into the framework checkout for the four target files.

## Acceptance Criteria

- Each of the four target SKILL.md files contains a new `## Planning Grill Gate` section that defines: when the gate fires (single-consultant grill mode, operator-invoked, once per planning phase, before any independent position is written, by the issue-creating agent during `## Create Flow` or `## Portable Seed Report Import Flow`); what it does (batched-question grilling by the issue-creating agent in place of writing its first independent position); how operator answers integrate into the brief in place (against the three explicit lane constraints); how the grill-mode consultant exits (without writing its first independent position; the grill replaces step 9 of `## Create Flow` and step 15 of `## Portable Seed Report Import Flow`); how it terminates (against the five-surface list); the natural-language invocation-and-skip behavior; and the forbidden-pattern guard.
- Each file's `## Standard Review Sequence` carries a single cross-reference sentence pointing to `## Planning Grill Gate`; no prerequisite step is inserted ahead of any existing initial-pass step; the existing pass steps are unmodified.
- Each file's `## Output Standard` lists the new operation label `planning grill pass`.
- The consultant file template is unchanged.
- No new subheading is introduced anywhere — not in `planning/plan.md`, not in either consultant file, not in the seed file.
- The gate fires only when the operator explicitly invokes grill mode in the `consult-issue` invocation that runs `## Create Flow` or `## Portable Seed Report Import Flow`; it does not auto-fire at the head of any consultant pass; rebuttal, synthesis, attach-flow non-initial, and all implementation-phase passes are untouched.
- The existing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` sections of the two Tamdoma variants are not modified.
- `## Plan Editing Rule` is not modified in any of the four target files; no cross-reference is added.
- `issue-series-structure.md` is not modified.
- The four edits are structurally identical in shape and qualify as a single parallel batch under `issue-series-structure.md`'s parallelization rules.
- Aggregate edit cost stays minimal: exactly one new section plus four small amendments per file (the `## Standard Review Sequence` cross-reference, the `## Output Standard` label, and the conditionals in `## Create Flow` step 9 and `## Portable Seed Report Import Flow` step 15).
- Verification is performed by direct file-content reads of the four target SKILL.md files, not by framework reference-index coverage.

## Done Means

The planning phase is done. Both consultant files contain substantive independent positions plus substantive rebuttal addendums; the operator-requested deeper-debate round is closed (Codex's `### Second-Round Addendum` against Claude's rebuttal; Claude's `## Response to Codex's Rebuttal` against Codex's rebuttal). Synthesis has resolved D1 (revised after operator-revealed parallel-consultation workflow fact), D2, D3, D4, D5 (revised to track D1's revised firing semantics), parity-description label sub-fork P1, and simpler-alternative sub-fork P2 with reasoned merged decisions. The planning brief is locked. Doc/Code tensions T1 and T2 are ratified. Operator approval of this synthesis advances the issue root to `I-draft-planning-grill-gate` for the implementation-planning round.

## Framework Anchors

### Skills

- None consulted from the framework checkout's own `.claude/skills/` tree; the four target SKILL.md files live in user-global skill folders and were read as evidence rather than as framework anchors.

### Documentation

- `.claude/docs/reference-index.md` — confirmed the four consult-issue variants are user-global and not indexed under the framework's `.claude/skills/` table. Confirmed the docs index governs how this seed is promoted via `consult-issue`. Re-consulted at synthesis to confirm verification stance (direct file-content read for the four target files).
- `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` — vocabulary anchoring for the consult-issue terms used throughout the brief.

### Workflow

- `.claude/workflow/orchestrator.md` — confirmed the dual-consult lifecycle prefix model and that planning-phase grounding is owned by the consultant skills, not the orchestrator. Confirmed activation markers are present in the framework checkout. Re-consulted at synthesis to ratify the issue-root advance from `P-draft` to `P-synth` on synthesis completion.

### Principles

- None directly consulted. Grill behavior is methodology, not category-principle.

### Root Artifacts

- `issue-series-structure.md` — confirmed the four parallel structurally-identical edits across four disjoint files qualify as one parallel batch under the existing parallelization rules. Confirmed no structural-reference edits are needed for the grill itself.

## Doc/Code Tensions

- **T1. Seed claimed doc-grounding "already implemented in the four skills"; live surfaces show it only in two — RATIFIED**: The seed report (line 7) stated "the framework already grounds its documentation reading (per the existing `grill-with-docs`-derived doc-grounding pass already implemented in the four skills)." Inspection of the four target SKILL.md files showed the `## Framework Context Anchor` block (the doc-grounding surface) is present only in the two `tamdoma-*` variants, not in the two base variants. **Resolution**: D3 locks the variant-specific trigger wording. Tamdoma variants use "after framework grounding, phase-brief reading, and relevant host-codebase context"; base variants use "after phase-brief reading and relevant host-codebase context." The gate text does not paper over the doc-grounding asymmetry.
- **T2. Seed asserted in-place `plan.md` mutation during initial passes; current `## Plan Editing Rule` and `## Synthesis Rule` reserved `plan.md` mutation for synthesis — RATIFIED**: The seed (line 24, line 78) wanted the grill to sharpen `plan.md` in place during the initial pass. The four target SKILL.md files today route `plan.md` mutation through the synthesis pass; the initial Codex and Claude passes write only to their owned consultant files. **Resolution**: D2 locks a narrow `plan.md` edit lane authorized solely inside `## Planning Grill Gate`, scoped by three explicit constraints (existing content sections only, addendum-log writes allowed, no new subheading anywhere). The existing `## Plan Editing Rule` continues to govern how edits inside the authorized lane are made. No cross-reference is added to `## Plan Editing Rule`; expanding the deliverables surface was rejected as a deliverables-breach.

## Addendum Log

- 2026-05-20 — Imported seed `issues/P-draft-planning-grill-gate.md` into this planning brief via `tamdoma-consult-issue` portable seed import flow. Carried forward the seed's user intent, observed symptom, expected behavior, violated framework intent, broken systemic contract, recommended direction, acceptance criteria, and constraints. Added Tamdoma framework anchors and doc/code tensions T1 and T2. Identified five decision forks D1–D5 for synthesis to resolve.
- 2026-05-21 — Wrote independent planning positions (Codex and Claude). Wrote first rebuttal round (Codex against Claude initial; Claude against Codex initial). Wrote operator-requested deeper-debate round (Claude's `## Response to Codex's Rebuttal`; Codex's `### Second-Round Addendum`). Initial synthesis before the operator-revealed parallel-consultation workflow fact selected D1 dual-grill with non-overwrite second-consultant pass; D2 narrow `plan.md` edit lane with three explicit constraints inside the gate text and no cross-reference inside `## Plan Editing Rule`; D3 variant-specific trigger wording; D4 single five-surface list; and D5 natural-language skip. This D1/D5 synthesis was superseded by the next addendum entry. T1 and T2 were ratified. Issue root advanced from `P-draft-planning-grill-gate` to `P-synth-planning-grill-gate` on synthesis completion.
- 2026-05-21 — Operator-revealed workflow fact: the two independent consultations most commonly run in parallel (both consultants started at the same time, neither sees the other's edits before writing its independent position). The earlier D1 dual-grill-with-self-limiting-termination decision silently assumed serial consultation and is therefore invalid in the operator's actual workflow. Revised D1 to single-consultant operator-invoked **grill mode** that runs once per planning phase as a separate pre-consultation pass; the consultant in grill mode sharpens `plan.md` and exits without writing a consultant position; the operator then launches the two independent consultations (serial or parallel) against the now-sharpened brief. Cascading revisions: D5 firing semantics changed from "fires by default; skip via natural language" to "default-off; operator invokes grill mode via natural-language signal in the consult-issue invocation message; mid-grill short-circuit via natural language." Workstream A gate-text contracts reduced from seven to six (the second-consultant non-overwrite contract is no longer applicable). Workstream B wire-in pattern changed from "prerequisite step ahead of each initial pass" to "single cross-reference sentence pointing to `## Planning Grill Gate`." F4 finding rewritten to reflect the parallel-consultation reality. Acceptance Criteria updated. Sub-fork P1's wire-in rationale updated to match the cross-reference pattern. Deliverables, scope, non-goals, and the "one new section plus two small amendments per file" budget remain unchanged.
- 2026-05-21 — Refined D1 post-synthesis at operator request (Option A): the grill is now executed by the issue-creating agent — whichever runner the operator invokes to run `## Create Flow` or `## Portable Seed Report Import Flow`. The grill replaces step 9 of `## Create Flow` and step 15 of `## Portable Seed Report Import Flow` for the invocation that triggered it; the consultant exits without writing its first independent position. The operator launches separate `consult-issue` invocations afterward to obtain both consultants' first independent positions against the sharpened brief — both written against the same sharpened input, with no information asymmetry from the live grilling exchange. D5 wording refined to tie the grill-mode signal to `## Create Flow` / `## Portable Seed Report Import Flow` invocations specifically. F4 wording updated to match. Scope expanded to list the two new wire-in surfaces (`## Create Flow`, `## Portable Seed Report Import Flow`). Deliverables grew from "one new section plus two small amendments per file" to "one new section plus four small amendments per file" (the two added amendments are the conditional wire-ins in `## Create Flow` step 9 and `## Portable Seed Report Import Flow` step 15). Acceptance Criteria edit-cost line updated; gate-firing line tied to the create / seed-import invocation surface. Workstream A item rewritten to reference the new wire-in pattern. Workstream B expanded with the two new wire-in points. D2, D3, D4, P1, P2, T1, T2 unchanged. D3 variant-specific trigger wording is preserved — the existing grounding contracts in each skill variant (framework grounding in the two Tamdoma variants, host-codebase grounding in the two base variants) are honored by the gate as written, with no new grounding requirements added. Implementation plan re-synthesis required to fold this refinement.
