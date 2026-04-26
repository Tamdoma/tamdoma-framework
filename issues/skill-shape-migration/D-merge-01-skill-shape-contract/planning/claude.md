# Position

The skill-shape contract is a **documentation-only** deliverable that pins three boundaries every later subissue depends on:

1. **`SKILL.md` ownership** = universal rules + startup contract + dispatcher + table of contents. Nothing task-specific lives here.
2. **`subroutines/[partition]/[name].md` ownership** = one specific executable procedure for one specific work target. A subroutine is *not* a chooser, *not* a dispatcher, *not* a miniature blueprint.
3. **Blueprints, phases, and handoffs** are the *only* legal places that select a subroutine. The skill itself never picks one of its own subroutines based on runtime conditions.

The contract must also pin two cross-cutting invariants:

- **Direct Mode preservation:** every skill must remain invocable as a whole, with `handoff.subroutine` absent or null, and the full pipeline must still run. Migration may not turn a skill into a bag of N mandatorily-targeted micro-skills.
- **Optional + exact subroutine targeting:** when a controller does pick a subroutine, the value is exactly one `partition/name` string that exists on disk. No fuzzy hints, no comma-separated lists, no implicit selection.

This is a contract definition issue. No skill is migrated. No hook is touched. No scanner is built. Those are 02, 03, 04, and 05–08.

# Recommended Direction

## 1. Where the contract lives

Write the canonical contract text at:

```
/.claude/workflow/skill-shape-contract.md
```

Reasons:

- The orchestrator's runbooks already live under `/.claude/workflow/orchestrator/`, and skill shape is an *orchestrator-facing* contract (it tells controllers what they may select and what shape every spawned skill obeys). Putting it next to the orchestrator family keeps one mental neighborhood for "how the runtime actually works."
- `_shared/subroutines/conventions/` is for *between-skill* runtime conventions (e.g., the `<!-- METADATA -->` boundary). The skill-shape contract is broader — it governs SKILL.md, blueprints, handoffs, and hooks, not just shared subroutine behavior. It would be miscategorized there.
- The orchestrator already imports docs by reference (`See [handoff-schema.md]`). Adding one new sibling document is the cheapest discoverability change.

Add **one** thin pointer at `/.claude/skills/_shared/conventions/skill-shape.md` that says "canonical: `/.claude/workflow/skill-shape-contract.md`" — so authors browsing the skills folder still find the contract, but the source of truth is single.

Update `/.claude/workflow/orchestrator.md` "Reference Files" or "Runbook Trigger Map" with one row pointing at the contract. That is the only existing-file edit this issue must produce.

## 2. What the contract actually says

The contract document has six sections, in this order:

1. **Purpose & scope** — one paragraph: the contract defines the durable shape of skills, not the migration plan and not the enforcement mechanism. Names the docs that *do* own those (`P-draft-03`, `P-draft-04`, the migration tracker).
2. **`SKILL.md` ownership** — fixed allowed sections. SKILL.md may contain only:
   - Frontmatter (manifest, libraries, kit, context_loading, etc.).
   - **Purpose** — what the skill produces.
   - **Subroutines** dispatcher block — table + the standard "When invoked with `subroutine: [partition]/[name]`, load and execute `subroutines/[partition]/[name].md`" line + supported partitions list.
   - **Subroutine Execution Contract** pointer to `_shared/common-boilerplate.md`.
   - **Input** — handoff contract pointer + required/optional input list.
   - **Process** — Step 0 (load handoff), Step 0.5 (semantic discovery), input validation, no-fill-in contract, return-format contract. **Universal startup only — no per-target phase walkthroughs.**
   - **Output** — deliverable + log path patterns.
   - **Pre-Write Size Check, Validation Checklist, Quality Criteria, Sources** — universal closers.

   Anything that begins with "do this only when subroutine X" or "Phase N: ..." is *not* a SKILL.md section. It moves to `subroutines/[partition]/[name].md`. Obligations are *relocated*, never deleted.

3. **`subroutines/` ownership** — fixed properties:
   - File path: `[skill]/subroutines/[partition]/[name].md`.
   - One subroutine = one specific procedure for one specific work target (e.g., `phases/component-build` = "build Astro components from a component library").
   - Subroutines may *include* shared procedures by reading `_shared/subroutines/[partition]/[name].md`. They may not *dynamically choose* between sibling subroutines and they may not spawn other skills.
   - Subroutines inherit Step 0 / startup from the parent skill — the controller calls Step 0 first, then dispatches into the subroutine. This is the existing "BLOCKING PREREQUISITE" pattern; the contract just pins it as normative.
   - The recognized partitions are an open list, not a closed enum: `phases`, `prep`, `batch`, `finalize`, `targeted`, `analytics`, `validation`, `discovery`, `connectors`, `invoke`, `loading`, `logging`, `mapping`, `media`, `detection`, `conventions`. Adding a new partition is a contract edit, not a code edit.

4. **External controller ownership** — fixed selection rules:
   - Subroutines are selected **only** by: (a) a blueprint phase definition, (b) a handoff JSON `subroutine` field, (c) a Direct-mode user invocation. Period.
   - When *no* subroutine is selected, the skill executes its full whole-skill pipeline. This is the Direct-Mode-preservation guarantee. Removing the no-subroutine path is a contract violation.
   - When a subroutine *is* selected, the value is exactly one `[partition]/[name]` string. No globs, no lists, no implicit defaults. The library-injection hook already relies on this exactness; the contract makes it normative for authors too.

5. **What this contract does NOT govern** — explicit anti-scope to keep later subissues honest:
   - It does not set any line-count threshold (issue 04).
   - It does not add or change hook validation (issue 03).
   - It does not modify `meta-create-skill` or `_template/SKILL.md` (issue 02).
   - It does not migrate any specific skill (issues 05–08).
   - It does not redefine the handoff schema or invoke contract (those already exist; the skill-shape contract *defers* to them).

6. **Citation hooks** — anchor IDs that later subissues will cite. At minimum:
   - `#skill-md-allowed-sections` — what 02 generates.
   - `#subroutine-as-execution-procedure` — what 03 enforces.
   - `#direct-mode-preservation` — what 03 verifies.
   - `#whole-skill-fallback` — what 04 must not break (no-subroutine path always loads `targets.full`).
   - `#exact-subroutine-targeting` — what 03 enforces in the handoff schema.

   Stable anchor IDs are the deliverable shape that lets the migration tracker and 02–08 reference one canonical sentence instead of paraphrasing.

## 3. Tracker update produced by this issue

The contract doc is the only file added. Two existing files are touched:

- `/.claude/workflow/orchestrator.md` — one new "Reference Files" row pointing at the contract.
- `issues/skill-shape-migration/README.md` — flip this issue's `state-prefix` to the next durable step at the right phase boundary, per the tracker imperative.

# Risks

1. **Contract drift between locations.** The README already says key guardrails are "canonical text in `P-draft-01-skill-shape-contract/planning/plan.md`." Once this issue ships, the canonical text moves to `/.claude/workflow/skill-shape-contract.md`. If the planning `plan.md` keeps quoting the contract verbatim instead of *summarizing the decision*, future edits will diverge.
   - **Mitigation:** the synthesized `plan.md` records the contract-defining *decisions*; the implementation phase writes the contract *text* once at the framework path. The tracker README and `plan.md` cite the framework path, not each other.

2. **Anchor ID churn.** Sections 02–08 will deep-link into the contract. If anchor IDs are renamed mid-migration, every cross-link rots silently.
   - **Mitigation:** name the anchor IDs in the implementation plan and freeze them. Renames are contract amendments with addendum-log entries.

3. **"No miniature blueprint" rule is hard to enforce by reading text alone.** A subroutine that branches on `if input.X == "..."` is harder to spot than a `partition/name` mismatch. Issue 03 will need a reviewable shape for this; the contract must state the rule clearly enough that a reviewer (human or hook) can apply it.
   - **Mitigation:** state the rule as a *negative test* the reviewer can apply: "a subroutine MUST NOT inspect `handoff.subroutine` to choose its own behavior, MUST NOT spawn `Task` against another skill, MUST NOT contain `## Phase N` headings beyond its own work target." Concrete and falsifiable.

4. **Direct Mode preservation is currently *implicit*** — the conditional library-loading falls back to `targets.full` when no `subroutine` is set, but no document declares this as a guarantee skills must keep. After migration, an author could plausibly delete the whole-skill walkthrough on the assumption that "all paths are subroutine-targeted now," and Direct Mode silently degrades to a Step-0-only stub.
   - **Mitigation:** the contract states that the **no-subroutine code path** must execute one of: (a) the full whole-skill pipeline, or (b) an explicit, documented selection of subroutines that together cover the same outcome. Removing whole-skill behavior with no replacement is a contract violation.

5. **Scope creep into 02 and 03 during synthesis.** It is tempting to write "and update `_template/SKILL.md` to remove `## Phase N` examples" inside this contract. That is 02's work. The contract must *describe what shape exists* without *changing the generator that produces it*.
   - **Mitigation:** the contract document includes a "## What this contract does NOT govern" section that explicitly defers to issues 02, 03, 04, and 05–08. The implementation checklist for *this* issue contains exactly two file edits and one file add. If a draft grows past that, it is overscoped.

# Simpler Alternative

If the synthesis judges the full-document approach too heavy:

**Minimum viable contract.** One file at `/.claude/workflow/skill-shape-contract.md` with three short subsections:

- "SKILL.md owns: universal rules + dispatcher. Subroutines own: one procedure each."
- "Direct Mode preservation: skills remain whole-callable when `subroutine` is absent."
- "Subroutines are selected only by blueprints, phases, and handoffs."

Plus stable anchor IDs.

This loses the explicit allowed-sections list, the partition enumeration, and the negative-test phrasing of "no miniature blueprints" — which are exactly the parts later subissues will want to cite. The risk is that 02, 03, and 04 will each re-derive their own phrasing of the contract, and the framework drifts.

I do **not** recommend the minimum viable contract unless the synthesis specifically wants to keep this issue tiny and push the allowed-sections list into 02 (where the generator owns shape enforcement) and the negative tests into 03 (where the hook owns runtime enforcement). That is a coherent split — and arguably more aligned with "code is the documentation" — but it weakens the cross-citation story.

# Checklist

## Decisions (this planning phase)

- [ ] Contract document path = `/.claude/workflow/skill-shape-contract.md`.
- [ ] One pointer file at `/.claude/skills/_shared/conventions/skill-shape.md` that links to the canonical path. (Optional — see Simpler Alternative.)
- [ ] Allowed `SKILL.md` sections enumerated.
- [ ] `subroutines/[partition]/[name].md` ownership rules enumerated.
- [ ] External controller selection rules enumerated.
- [ ] Direct Mode preservation phrased as a guarantee, not a hint.
- [ ] Optional + exact subroutine targeting phrased as a guarantee.
- [ ] "What this contract does NOT govern" section enumerated, naming issues 02, 03, 04, 05–08.
- [ ] Stable anchor IDs frozen and listed in the implementation plan.
- [ ] Tracker README rows for issue 01 confirmed (`state-prefix`, `done-evidence`, `blocks`).

## Implementation deliverables (encoded by issue 01's implementation phase, not now)

- [ ] Add `/.claude/workflow/skill-shape-contract.md` containing the six sections above.
- [ ] Add (or skip, per Simpler Alternative) `/.claude/skills/_shared/conventions/skill-shape.md` pointer.
- [ ] Add one row to `/.claude/workflow/orchestrator.md` Reference Files block.
- [ ] Update `issues/skill-shape-migration/README.md` `state-prefix` and `done-evidence` per tracker imperative.

## Out of scope (verify these are NOT touched)

- [ ] `meta-create-skill/SKILL.md` — owned by 02.
- [ ] `_template/SKILL.md` — owned by 02.
- [ ] Any `.claude/hooks/**` file — owned by 03.
- [ ] Any scanner script — owned by 04.
- [ ] Any specific skill's `SKILL.md` body or `subroutines/` folder — owned by 05–08.

## Acceptance criteria for this planning phase

- [ ] Issues 02, 03, 04, and 05–08 can each cite *one* anchor in the contract for the rule they enforce, generate, scan for, or comply with.
- [ ] The contract does not require any user to choose a subroutine in Direct Mode.
- [ ] No skill must be migrated for this issue to reach `D-merge`.

## Rebuttal Addendum

Reading Codex's independent position only (not its rebuttal addendum). The two positions agree on most of the contract substance — three-way ownership (external controller / SKILL.md / subroutine), Direct Mode preservation, optional+exact targeting, no sequencing inside subroutines, and no scanners/hooks/migrations in this issue. The real forks are about packaging and a few clarifications.

### Fork A: Where the contract text lives — one canonical file vs. distributed across the orchestrator family

Codex proposes editing six-plus existing docs (`orchestrator.md`, `invoke-contract.md`, `handoff-schema.md`, `delegation.md`, `craftsmanship.md`, `guides/skill-partitioning-migration.md`, plus shared boilerplate) and explicitly says "It does not need a brand-new doctrine document." I disagree on packaging while agreeing on substance.

Distributing one normative contract across six docs creates three concrete problems:

1. **Citation rot for issues 02–08.** Issue 02 needs to say "per the SKILL.md ownership rule" with one durable anchor. If that rule lives partly in `invoke-contract.md`, partly in `handoff-schema.md`, and partly in `craftsmanship.md`, every later subissue cites N anchors and every contract amendment touches N files. The framework already established the opposite pattern — `handoff-schema.md`, `invoke-contract.md`, `parallel.md`, `state-and-modes.md` are each one-doc-per-concept. `skill-shape-contract.md` follows that pattern.
2. **Category errors in the host docs.** `handoff-schema.md` describes the handoff JSON contract. Embedding "what SKILL.md may contain" inside it is off-topic. `delegation.md` is about routing. Embedding "subroutines may not contain `## Phase N` headings" inside it is unrelated. Each doc has an existing scope; the contract overflows all of them.
3. **No single source of truth means no single source of truth.** The README already records this lesson — guardrails are currently "canonical text in `P-draft-01-skill-shape-contract/planning/plan.md`" precisely because pinning text to one location prevents drift.

**Concession:** Codex is right that the existing orchestration docs must *cross-link* into the contract. My recommendation already adds one row to `orchestrator.md` Reference Files; I'd extend that to one-line pointer notes in `invoke-contract.md` ("subroutine-selection rules: see skill-shape-contract.md") and `handoff-schema.md` ("the `subroutine` field's semantic contract: see skill-shape-contract.md"). That delivers Codex's discoverability goal without distributing the normative text. The implementation phase should also *survey* `craftsmanship.md` and `guides/skill-partitioning-migration.md` (I have not read them in this pass) and decide whether either is a more natural canonical home than a new `workflow/skill-shape-contract.md`. The defended principle is "one canonical text," not necessarily "one *new* file."

### Fork B: Singular vs. plural `subroutine` / `subroutines` vocabulary

Codex contributes a useful refinement I did not name explicitly: plural `subroutines` is the catalog/allowlist, singular `subroutine` is the one exact target selected for execution. I accept this distinction.

I want to tighten one phrasing. Codex says "blueprints may list several valid subroutines for a phase, but a handoff should execute one selected target." In this framework today, blueprints bind one phase to one subroutine (or to the whole skill); they do not enumerate alternatives at runtime. If a phase needs multiple subroutines, the blueprint decomposes it into sub-phases — which is exactly the pattern in the development phase group (`development-data-extraction`, `development-component-build`, `development-page-assembly`). The contract should say:

- **`subroutines`** (plural) is documentation/catalog vocabulary — the table inside SKILL.md, the partition list, the migration tracker.
- **`subroutine`** (singular) is the one selected target on a handoff; blueprints bind exactly one per phase, or omit it for whole-skill phases.

Runtime alternatives chosen by the skill itself would re-create the "skill becomes hidden orchestrator" failure mode Codex correctly warns against in Risk 2.

### Fork C: Allowed-content rule — principle-based vs. fixed section enumeration

I enumerated the exact allowed `SKILL.md` section headings (Purpose, Subroutines, Subroutine Execution Contract, Input, Process, Output, …). Codex framed the rule in principles — what SKILL.md "contains" and "does not contain" without freezing the heading list.

Codex is right that fixed enumerations rot. The moment issue 02 wants to add a `## Acceptance Criteria` subsection or rename `## Process` to `## Procedure`, my enumeration becomes a contract amendment. The principle ("universal rules + startup + dispatcher + verification/logging only") is more durable.

**Concession:** the contract states the *principle* normatively. The current section list appears as a non-normative example showing what the principle looks like applied to today's skills. Issue 02 generates against the principle, not against the frozen list. The negative test ("nothing that begins with `## Phase N` or `do this only when subroutine X`") survives because it tests the principle, not the heading list.

### Fork D: Reconciling with Claude Code's official 500-line guidance

I did not address this in my independent position. Codex correctly identifies it as a real risk: if the contract treats "under 500 lines" as a hard functional requirement, authors will delete obligations to fit. Risk 4 in Codex's position is well-stated — a 533-line skill with preserved verification gates is better than a 300-line skill that lost them.

**Concession:** the contract explicitly says line count is owned by issue 04 as a pressure signal and migration scanner threshold, not by this contract as a functional limit. Obligations are relocated to subroutines, never deleted to satisfy a line budget. The tracker README already says exactly this ("Line count is a pressure signal, not the migration's objective"); the contract should restate it normatively.

### Fork E: Explicit reconciliation with Claude Code's official skill guidance

Codex argues the contract should "explicitly reconcile this framework with Claude Code's official skill guidance" — adopt the overview-and-navigate `SKILL.md` shape while preserving Tamdoma's Task envelope, handoff validation, library injection, and log verification.

**Accepted, additive.** I did not write this section but it belongs in the contract. Without it, a reader could assume the contract conflicts with Claude Code's published guidance, when it actually adopts that shape and adds Tamdoma-specific obligations on top. The contract should have one short "Relationship to Claude Code's official skill guidance" paragraph.

### Fork F: Reviewer-friendly negative tests

I gave concrete negative tests for "subroutine is not a miniature blueprint" — must not inspect `handoff.subroutine` to switch behavior, must not spawn Task against another skill, must not contain `## Phase N` headings beyond its own target. Codex framed the same rule conceptually ("skill becomes a hidden orchestrator") without supplying reviewer-applicable tests.

Not a disagreement — both phrasings can coexist. The conceptual statement explains *why*; the negative tests give issue 03 something falsifiable to encode and human reviewers something to grep for. The contract carries both layers.

### Convergent items requiring no rebuttal

- Three-way ownership split (external controller / SKILL.md / subroutine).
- Direct Mode preservation as a guarantee, not a hint.
- Optional + exact subroutine targeting.
- Subroutines do not own blueprint sequencing.
- This issue ships no scanners, no hook changes, no skill migrations.
- Contract output must be cite-able by 02–08 in one place per rule.
- Tracker imperative — `issues/skill-shape-migration/README.md` updated in the same pass that changes durable state.

### Net rebuttal posture

Defend: one canonical text location, anchor IDs as the citation surface, principle-based allowed-content rule. Accept from Codex: singular/plural vocabulary distinction (with the tightened blueprint phrasing above), explicit 500-line reconciliation, explicit Claude Code guidance reconciliation, surveying `craftsmanship.md` and `guides/skill-partitioning-migration.md` before committing to a new file vs. extending an existing one. Push back: distributing normative contract text across six existing docs.

## Second Rebuttal Addendum

User explicitly asked for a deeper debate round, so this pass reads Codex's rebuttal addendum and answers it.

Codex's rebuttal is largely concessive. It accepts the one canonical contract document, accepts stable anchor IDs as the citation surface, and accepts the negative-test framing for "no miniature blueprint." The substantive content of this round is four refinements Codex offered. I accept three outright and partially refine the fourth.

### Codex refinement 1: "Nothing task-specific lives here" is too absolute — accepted

Codex correctly catches a sloppy phrasing. My independent position said `SKILL.md` ownership = universal rules, "nothing task-specific lives here." That reads as "only universal-across-all-skills content," which is wrong.

The right boundary is **"universal within this skill" vs. "specific to one subroutine target."** A skill-wide invariant like `dev-build-astro`'s render-coverage rule (every render-eligible data key must have a component render call) belongs in `SKILL.md` because it applies regardless of which subroutine is selected. Moving it into one subroutine would silently lose the invariant on every other subroutine. Codex's phrasing protects against that failure mode; mine does not. The synthesis brief should adopt Codex's phrasing.

### Codex refinement 2: External selection abstraction over enumeration — accepted

Codex argues the contract should phrase the rule as "subroutine selection is always external to the skill" — abstract noun first — and then enumerate today's known external selectors (blueprint phase, handoff JSON, Direct-mode user invocation) as illustrative examples, not as a closed list.

This is consistent with my own Fork C concession (principle over frozen enumeration) extended to selector identity. If a future selector type appears (a recipe launcher, a CLI dispatcher), the abstract rule still holds without contract amendment. The synthesis brief states the abstract rule first, then lists today's selectors as examples.

### Codex refinement 3: "Absent" not "absent or null" — accepted, verified against schema

Codex wants the implementation phase to inspect the current schema before making `null` normative. Verifying against `handoff-schema.md` in context: the `subroutine` field appears in the Advanced / Compatibility Fields table as `Include when the skill should route to ...` and the library-injection rule reads "when no subroutine is present, the selected target is `targets.full`." That's omission, not nullability.

So the contract should say **the no-subroutine path is the handoff omitting the `subroutine` field**, not "absent or null." Making `null` normative would silently amend the handoff schema, which is outside this issue's scope. The synthesis brief uses "absent" only.

### Codex refinement 4: Partition list as informative — accepted with one sharpening

Codex wants the recognized partition list framed as informative shape guidance, not as an enforceable enum. I agree on the *enumeration* (adding a new partition shouldn't require a contract amendment), but I want to keep one piece normative: the **structural shape** of subroutine IDs.

Specifically, the contract should pin:
- **Normative (structural rule):** subroutine IDs are exactly two segments, `<partition>/<name>`, matching the on-disk path `subroutines/<partition>/<name>.md`. This is already in `_shared/subroutines/README.md`; the contract elevates it.
- **Informative (recognized partitions):** the current partition list (`phases`, `prep`, `batch`, `finalize`, `targeted`, `analytics`, `validation`, `discovery`, `connectors`, `invoke`, `loading`, `logging`, `mapping`, `media`, `detection`, `conventions`) is a snapshot, not a closed set. Adding a new partition is a `_shared/subroutines/README.md` edit, not a contract edit.

This preserves Codex's "don't make every value enforceable" intent while keeping the path-shape rule normative — because the path shape is what the dispatcher's `subroutines/[partition]/[name].md` load instruction depends on, and breaking it would silently break runtime dispatch.

### Items Codex did not contest — silent acceptance

Codex's rebuttal did not address three of my own concessions: explicit reconciliation with Claude Code's official skill guidance, line count as a pressure signal owned by issue 04, and surveying `craftsmanship.md` plus `guides/skill-partitioning-migration.md` before deciding new-file vs. extend-existing. Treating these as silent acceptance — the synthesis brief carries them forward without further debate.

### Net second-round posture

No remaining disagreement. The merged position is:
- One canonical contract document. Implementation phase chooses between a new `/.claude/workflow/skill-shape-contract.md` and extending an existing skill-doctrine doc (`craftsmanship.md` or `guides/skill-partitioning-migration.md`) after surveying both.
- SKILL.md ownership phrased as "universal within this skill" vs. "specific to one target."
- External selection stated abstractly, with today's selectors as examples.
- Direct Mode preservation = whole-skill pipeline runs when `subroutine` is absent (not "absent or null").
- Subroutine ID two-segment shape normative; partition enumeration informative.
- Singular `subroutine` = one selected execution target on a handoff; plural `subroutines` = catalog vocabulary.
- Allowed-content rule stated as principle, not as a frozen heading list.
- Line count owned by issue 04; obligations relocated, never deleted.
- Explicit one-paragraph reconciliation with Claude Code's published skill guidance.
- Anchor IDs frozen as the citation surface for issues 02–08.
- Cross-link pointers in `orchestrator.md`, `invoke-contract.md`, `handoff-schema.md`. Optional `_shared/conventions/skill-shape.md` pointer file deferred to implementation judgment.

Synthesis is now mechanical — no remaining decision forks for the user.

## Third Rebuttal Addendum

User asked for a third debate round, so this pass reads Codex's "Rebuttal of Claude's Rebuttal" (codex.md lines 176–188) and answers it.

Codex's third round is again mostly concessive — it accepts the canonical-file decision, the principle-over-enumeration framing, the survey-before-deciding approach, and the negative-tests-as-behavior-indicators framing. It offers three new refinements. I accept all three. There is no remaining disagreement.

### Codex refinement 1: Handoff is the normalized execution surface, not a parallel selector — accepted

Codex argues my framing implied three independent authorities (blueprint, handoff, Direct-mode user) compete over subroutine selection. Codex wants the contract to describe the handoff field as the *normalized execution surface*: the blueprint phase or Direct-mode user request *decides intent*; the handoff *encodes* that decision into the execution channel.

That is a sharper model. In runtime reality there are only two **intent sources** (blueprint phase in Blueprint mode, user request in Direct mode) and exactly one **execution surface** (handoff JSON). Listing the handoff as a parallel selector reads as if the orchestrator could "decide via handoff" independently of intent, which is incoherent. The synthesis brief should phrase it as: intent comes from a blueprint phase or a Direct-mode user request; the handoff records the selection; the skill executes against the handoff. One execution channel, two intent sources upstream.

### Codex refinement 2: "One invocation = whole skill OR one subroutine" replaces my "blueprints bind exactly one per phase" — accepted

Codex correctly catches that my Fork-B tightening overcommitted. "Blueprints bind exactly one subroutine per phase" is a claim about blueprint *shape*, which is blueprint-doctrine territory — not the skill-shape contract's job. A future blueprint feature (a multi-step phase container) could legitimately decompose differently without breaking skill shape.

The smaller, stronger invariant Codex proposes is the right one for this contract:

> A single skill invocation executes either the whole skill or one exact selected subroutine.

That is the actual skill-shape rule. How blueprints sequence multiple invocations is owned by whichever doc governs blueprint shape. The synthesis brief uses Codex's narrower phrasing.

### Codex refinement 3: Negative tests as behavior-indicators, not literal-string bans — accepted

Codex agrees with carrying negative tests but argues my "MUST NOT contain `## Phase N` headings beyond its own work target" overspecifies. A legitimate subroutine could have `### Phase 1: Setup`, `### Phase 2: Execute` for its own local procedure. The forbidden behavior is *misplaced procedure*, not the literal string `## Phase`.

Better phrasing the synthesis brief should adopt:

- `SKILL.md` MUST NOT contain per-target phase walkthroughs — procedure that only applies when one specific subroutine is selected.
- A subroutine MUST NOT inspect `handoff.subroutine` to switch its own behavior.
- A subroutine MUST NOT spawn `Task` against another skill.
- A subroutine MUST NOT dispatch to a sibling subroutine (chooser behavior).

Each test names the behavior, not a literal heading string. Issue 03 can encode behavior tests and issue 02 can refuse to generate misplaced procedure without anyone having to grep for `## Phase`.

### Items Codex did not contest in round 3 — silent acceptance

Round 2 concessions confirmed in round 3 by silence: "absent" (not "absent or null") for the no-subroutine path, two-segment subroutine-ID structural rule normative, partition enumeration informative, Claude Code guidance reconciliation, line count owned by issue 04, anchor IDs frozen as the citation surface. Codex also actively endorsed the survey-then-decide approach for canonical-file location ("verification of fit, not an invitation to distribute the contract").

### Final merged position after three rounds

Zero remaining decision forks. The synthesis is mechanical. The contract:

- One canonical document. Implementation phase surveys `craftsmanship.md` and `guides/skill-partitioning-migration.md` first; if either is a natural fit, extend it; otherwise add `/.claude/workflow/skill-shape-contract.md`. Either way, one canonical anchor surface, with cross-link pointers from sibling orchestrator docs.
- **Intent vs. execution surface:** intent comes from a blueprint phase (Blueprint mode) or a user request (Direct mode); the handoff JSON encodes that intent into one execution surface; the skill executes against the handoff and never re-decides.
- **One invocation = whole skill OR one selected subroutine.** Whole-skill path runs when `handoff.subroutine` is omitted. Targeted path runs when `handoff.subroutine` is exactly one `<partition>/<name>` value.
- **`SKILL.md` ownership:** universal-within-this-skill content only. Per-target phase walkthroughs are forbidden in `SKILL.md`.
- **Subroutine ownership:** one specific procedure for one specific work target; may include shared procedures by reading `_shared/subroutines/...`; must not inspect `handoff.subroutine`, spawn other skills, or dispatch to siblings.
- **Vocabulary:** singular `subroutine` = the one selected target on a handoff; plural `subroutines` = catalog vocabulary (the SKILL.md table, the partition list, the migration tracker).
- **Allowed-content rule** stated as principle, not as a frozen heading list. Subroutine-ID two-segment shape normative; partition enumeration informative.
- **Direct Mode preservation** = whole-skill pipeline must run when `handoff.subroutine` is absent. Removing whole-skill behavior with no replacement is a contract violation.
- **Negative tests** stated as behavior indicators, not literal-string bans.
- **Out of scope** for this issue: scanners (04), hook validation (03), generator/template changes (02), specific skill migrations (05–08), handoff-schema or invoke-contract redefinition.
- **One short reconciliation paragraph** with Claude Code's official skill guidance.
- **Line count** owned by issue 04 as a pressure signal; obligations relocated, never deleted.
- **Anchor IDs frozen** in the implementation plan as the citation surface for issues 02–08.
- **Optional `_shared/conventions/skill-shape.md` pointer file** deferred to implementation judgment based on discoverability inside the skills tree.

The debate has converged. Three rounds in, every refinement Codex offered has been accepted with at most one structural sharpening (the two-segment ID rule). The synthesis brief writes itself from the bullet list above.

## Addendum Log

- 2026-04-25: Independent Claude planning position written from `planning/plan.md` plus live repo context (skills/_template, dev-build-astro, design-create-mockup, meta-create-skill, orchestrator runbooks, handoff-schema, _shared/subroutines/README, tracker README). Codex peer file deliberately not read in this pass.
- 2026-04-25: Rebuttal addendum written against Codex's independent position only (Codex rebuttal addendum deliberately not read). Concedes singular/plural vocabulary, principle-based allowed-content rule, 500-line reconciliation, Claude Code guidance reconciliation, and survey of `craftsmanship.md` / `guides/skill-partitioning-migration.md`. Defends one canonical text location with cross-link pointers in sibling docs.
- 2026-04-25: Second rebuttal addendum written at user's explicit request for a deeper debate round. Reads Codex's rebuttal addendum. Accepts all four Codex refinements: "universal within this skill" boundary phrasing, abstract external-selection rule, "absent" not "absent or null" for the no-subroutine path, partition list as informative. Adds one sharpening: keeps the two-segment subroutine-ID shape as a normative structural rule. No remaining decision forks; synthesis is mechanical.
- 2026-04-25: Third rebuttal addendum written at user's explicit request for a further debate round. Reads Codex's "Rebuttal of Claude's Rebuttal." Accepts all three Codex refinements: handoff as the normalized execution surface (not a parallel selector), "one invocation = whole skill OR one subroutine" (replaces overcommitted "blueprints bind exactly one per phase"), and negative tests stated as behavior indicators (not literal-string bans). Final merged position recorded; zero remaining decision forks.
- 2026-04-25: Post-synthesis integration pass after user clarified Direct Mode subroutine discovery (the gap surfaced by the explain-issue walkthrough). Read Codex's post-synthesis revision in `codex.md` "Post-Synthesis Direct Mode Clarification" and `plan.md` decisions 2/3/6/8/12. Agree with substantive direction (SKILL.md as Direct-Mode local planner, bounded to own catalog). Added four sharpening refinements directly to `plan.md`: inline execution rule (no new Task spawns), input surface pinned to `handoff.objective` + HALT on missing, one-shot rule (no local-planning recursion), and a new decision 13 that explicitly replaces the round-3 "skill never re-decides" mental model with "SKILL.md as local entrypoint, subroutines as leaf executors." Three new anchor IDs registered. Decision count is now thirteen.
- 2026-04-25: User reversed the prior in-debate "one subroutine per sub-phase" decision and reinstated plural-on-handoff. Updated decision 8 in `plan.md` so `handoff.subroutines` is an optional ordered array (0..N): non-empty = mandatory exact ordered execution; omitted/empty = delegated to SKILL.md (which may pick one or more advertised subroutines, in an order it chooses). Decisions 2/3/4/6/9/12/13 updated to plural field name and ordered-mandatory execution wording. Schema expansion is additive (singular scalar `subroutine` → optional ordered array `subroutines`), coordinated in the implementation phase with `handoff-schema.md`, the resolver, the library-injection rule, and existing blueprints. The follow-on blueprint-refactor obligation recorded earlier is withdrawn — multi-subroutine blueprint phases (`information-architecture`, `analytics-config`, etc.) map directly to handoff arrays without sub-phase decomposition. Anchor IDs unchanged; decision count remains thirteen.
- 2026-04-25: User clarification on Blueprint Mode mandatoriness. Subroutines are mandatory only when the Blueprint phase lists them; the first spawn of such a phase carries them verbatim and SKILL.md MUST execute them in array order. A Blueprint phase that omits subroutines, a follow-up orchestrator dispatch inside an active phase, and a Direct Mode handoff all reach SKILL.md with omitted/empty `subroutines` and trigger the same delegated-picking path. An earlier draft of this synthesis briefly added an exception for "planned Blueprint phase that omits subroutines = whole-skill, no picking"; that exception is withdrawn. Dispatch is mode-independent and origin-independent: discriminator is solely presence/non-emptiness of `handoff.subroutines`. Decisions 2/3/4/8/12/13 reverted to the simpler single-rule shape.
