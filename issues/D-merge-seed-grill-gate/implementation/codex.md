# Position

The implementation should be a narrow prose edit to four user-global `SKILL.md` files, not a framework-code change. The inherited planning decision is already specific enough to execute; the current `implementation/plan.md` is still scaffolded, so implementation synthesis should lift the concrete execution contract from `planning/plan.md` rather than treating the scaffold's `Pending` sections as open design space. The target files are user-global skill definitions outside the framework checkout, so `.claude/docs/reference-index.md` is useful for Tamdoma grounding but not as a Related Docs coverage map for those four paths (`.claude/docs/reference-index.md`).

The live surfaces confirm the edit can be identical in shape across all four files. The base variants have `## Workflow` immediately followed by `## Report Structure`; the Tamdoma variants have framework-grounding sections above `## What This Skill Does`, then the same base `## Workflow` and `## Report Structure` sequence. That means the safest implementation is to insert one new workflow step and one adjacent `## Seed Grill Gate` section without touching any surrounding base or Tamdoma-only sections. `SKILL.md` is the right place because it owns skill-wide startup and workflow guidance, while no subroutine or runtime contract is being added (`.claude/workflow/skill-shape-contract.md`).

I would implement from a single canonical gate block and apply it to all four files byte-for-byte. The uniform phrase "after any variant-specific pre-write grounding has completed" handles both base and Tamdoma variants without divergent prose, which preserves the planning decision's single-hash verification target and avoids making the Tamdoma docs-first behavior look like a separate workflow. This also matches the framework vocabulary distinction that skills produce deliverables through ordered phases or direct invocation while docs-grounding is a variant-specific pre-write obligation, not a new phase or subroutine (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

# Recommended Direction

Use an implementation sequence with three explicit checkpoints:

1. Snapshot the four target files before editing.
2. Apply the same structural edit to each file:
   - Insert workflow step 3: `Run the seed grill pass. See ## Seed Grill Gate below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard.`
   - Renumber existing workflow steps 3-6 to 4-7 without changing their text.
   - Insert `## Seed Grill Gate` immediately after `## Workflow` and before `## Report Structure`.
   - Populate that section with the five synthesized subsections from `planning/plan.md`: `### Gate scope`, `### Gate behavior`, `### Auto Mode interaction`, `### Capture format`, and `### Forbidden-pattern guard`.
3. Verify by diff and extraction, not by broad framework tests:
   - Confirm the four extracted `## Seed Grill Gate` blocks have one identical hash.
   - Confirm only the workflow block plus new gate block changed in each file.
   - Confirm all excluded sections remain byte-identical against the snapshot.
   - Confirm no `consult-issue` skill files and no `issue-series-structure.md` changed.

The implementation plan should make the "single canonical block" the operative mechanism. That keeps the issue small enough to verify deterministically and prevents later implementers from hand-tuning the four files into slightly different contracts.

# Risks

1. The scaffolded `implementation/plan.md` could mislead execution if read without `planning/plan.md`; it still says multiple sections are pending even though planning synthesis has resolved the key edit shape. Implementation synthesis should rewrite it before execution.
2. The first-batch six-facet annotation is the densest part of the new gate. The execution text should copy the planning decision exactly instead of paraphrasing it, because small wording drift could reintroduce a forced interview loop or accidentally weaken Auto Mode behavior.
3. The two Tamdoma variants contain a pre-existing dangling `## Locked Text Fragments` reference. The edit must preserve that text verbatim and verification should treat it as an out-of-scope pre-existing doc/code tension, not an implementation defect.
4. User-global paths are outside this checkout's normal git tracking. Verification needs direct file snapshots or hashes of the four absolute paths, because repo-local `git diff` will not show those edits.
5. The phrase "Auto Mode" is not otherwise defined inside the base seed files. That is acceptable because the planning decision deliberately scopes this as seed-skill operator behavior, but the implementation should avoid adding a separate explanatory section that expands scope.

# Simpler Alternative

A smaller implementation could add only one workflow sentence telling the seed writer to ask clarifying questions before drafting. I would reject that path for execution because it would not lock scope, capture behavior, Auto Mode interaction, or the forbidden-pattern exclusions. The extra `## Seed Grill Gate` section is still low-complexity prose, and it is the minimum durable contract that lets review verify the gate without inferring intent.

# Checklist

## Preparation

- [ ] Treat `issues/I-draft-seed-grill-gate/planning/plan.md` as inherited decision authority for exact wording.
- [ ] Rewrite `issues/I-draft-seed-grill-gate/implementation/plan.md` during implementation synthesis so it no longer contains `Pending` placeholders.
- [ ] Confirm the four live target paths exist:
  - [ ] `$HOME/.claude/skills/seed-issue/SKILL.md`
  - [ ] `$HOME/.claude/skills/tamdoma-seed-issue/SKILL.md`
  - [ ] `$HOME/.codex/skills/seed-issue/SKILL.md`
  - [ ] `$HOME/.codex/skills/tamdoma-seed-issue/SKILL.md`
- [ ] Capture pre-edit snapshots or hashes for the excluded sections in each file.

## Edit

- [ ] Build one canonical `## Seed Grill Gate` block from the synthesized planning decision.
- [ ] Apply the same workflow step insertion to all four files.
- [ ] Apply the canonical gate block byte-identically to all four files.
- [ ] Do not edit `## Report Structure`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, or `## Handoff To Consult Issue`.
- [ ] In the Tamdoma variants, do not edit `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format`.
- [ ] Do not repair the dangling `## Locked Text Fragments` reference.

## Verification

- [ ] Extract `## Seed Grill Gate` through the line before `## Report Structure` from all four files and verify one identical hash.
- [ ] Compare each post-edit workflow block against expected numbering: steps 1, 2, new 3, old 3-6 renumbered to 4-7.
- [ ] Compare excluded sections against pre-edit snapshots.
- [ ] Confirm the companion consult-issue surface is untouched.
- [ ] Confirm `issue-series-structure.md` is untouched.
- [ ] Record verification commands and results in the synthesized implementation plan before marking execution ready.

## Rebuttal Addendum

Claude's independent implementation position is directionally right and stronger than my first pass on mechanical execution detail. I agree with its core claims: the four live `## Workflow` blocks are identical, `## Report Structure` is a stable unique insertion landmark, no existing target file appears to reference the old workflow step numbers, and the implementation should carry one canonical gate block into all four user-global `SKILL.md` files. That fits the planning decision, the live target surfaces, and the `SKILL.md` ownership model: this is skill-wide workflow guidance, not a subroutine, hook, schema, or orchestrator change (`.claude/workflow/skill-shape-contract.md`).

My main correction is to avoid making Claude's "one Edit call per file" wording the implementation contract. The durable requirement is one canonical replacement payload per file, not one specific editor tool. In Claude Code, a single exact-string `Edit` per file is a good implementation tactic. In Codex, the same outcome may be cleaner as one `apply_patch` touching all four absolute user-global paths, or as another deterministic file-edit mechanism that preserves the same old/new affected range. The synthesized plan should therefore say "apply one canonical replacement per target file" and keep the single-Edit tactic as an acceptable method, not the only valid method. The framework contract is about skill file shape and deterministic verification, not the editor primitive used to modify prose (`.claude/docs/framework-overview.md`, `.claude/workflow/skill-shape-contract.md`).

I also partially object to the phrase "four parallel Edit calls" as execution language. The four file changes are parallel-safe because the paths are disjoint and do not depend on each other's outputs, but implementation tooling may need to apply them sequentially or in one patch. The synthesis should preserve Claude's parallel-batch conclusion as a conflict-safety finding, while phrasing execution as "no inter-file dependency; apply the same canonical payload to each target." That avoids turning issue-series parallelism into a tool-concurrency mandate.

On verification, I agree with Claude's three-leg model and would adopt it almost wholesale. The only adjustment I want is to make the untouched-section check section-based rather than line-range-only. Hashing or diffing named excluded sections is less brittle than computing ranges around the newly inserted block after line numbers move. The plan can still keep line-range diffing as an implementation convenience, but acceptance should be framed around named-section preservation: base excluded sections unchanged; Tamdoma-only anchor sections unchanged; YAML frontmatter unchanged; the known dangling `## Locked Text Fragments` reference preserved as an out-of-scope doc/code tension.

I accept Claude's canonical gate text as a good synthesis input, with one caution for final implementation synthesis: the canonical text must be checked against `planning/plan.md` as the authority before being locked into `implementation/plan.md`. Claude's prose appears faithful to the planning decision, but the implementation phase should not let a consultant file silently become the source of truth for gate wording. The final plan should lift the wording from the synthesized planning decision, compare it to Claude's canonical block, and then store the final canonical payload once in `implementation/plan.md`.

Net recommendation: adopt Claude's concrete anchors, canonical-payload idea, single-hash gate verification, workflow grep targets, and explicit CRLF/LF risk. Merge in Codex's guardrails that the execution plan must be editor-tool-neutral, preserve parallel-safe as a dependency claim rather than a tool-concurrency command, and verify untouched named sections rather than relying only on post-insertion line ranges.

### Second Rebuttal Addendum

Claude's rebuttal lands almost entirely in the right place: the remaining disagreement is no longer about the target file shape, gate wording, verification intent, or scope boundaries. It is about how much tool-specific procedure belongs in the synthesized implementation plan.

I accept Claude's conceded additions: verification must use direct snapshots or hashes for the four user-global paths, the scaffolded `implementation/plan.md` must be rewritten before execution, and the final plan should explicitly forbid adding an Auto Mode definition or glossary expansion. Those are all low-cost constraints that reduce drift without changing the implementation surface.

I also accept the substance behind Claude's three sharpenings, but not the exact way Claude phrases the first two. The final plan should require one atomic affected-range replacement per target file, with the workflow renumber and `## Seed Grill Gate` insertion applied together. That captures Claude's half-edit prevention point. It should not require "one `Edit` call per file" as the normative mechanic, because this issue is not about Claude Code's editor API. Codex may apply the same result with one multi-file `apply_patch`, another agent may use a different deterministic editor, and the acceptance criteria should remain about saved file state plus verification, not the brand name of the editing primitive.

The same adjustment applies to "parallel `Edit` batch" and "per-Edit return status." The real invariant is: the four paths are conflict-independent; apply the same canonical payload to each target; inspect each target's edit result individually; fail closed on any partial application. If the implementation tool supports parallel application safely, that is fine. If it applies a single multi-file patch or a short sequential series, that is also fine as long as no half-edited target is allowed through verification. This keeps `issue-series-structure.md`'s parallel-batch meaning as a dependency and conflict-safety claim, not a mandate to use concurrent tool calls.

Claude's CRLF/LF risk should stay, but the mitigation should be phrased as "derive the current affected range from live file content immediately before editing" rather than "copy exact bytes from the Read tool into `old_string`." The latter is tool-lane language. The former is the durable implementation requirement and works whether the executor uses exact-string edit, patch hunks, or a small verified rewrite.

So the synthesis wording I would choose is: "Construct one canonical desired replacement block from `planning/plan.md`; for each target, live-read the current `## Workflow` through pre-`## Report Structure` range; replace that whole range in one operation for that target; verify each target independently; then hash the four inserted gate blocks and compare named excluded sections to pre-edit snapshots." That adopts Claude's precision while keeping the plan portable across the actual agents that may execute it.

No unresolved implementation fork remains. Synthesis should merge Claude's anchors and verification detail with Codex's editor-tool-neutral wording, then advance the implementation phase based on file-state acceptance criteria.

## Addendum Log

- Placeholder file created during planning import.
- 2026-05-21 - Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework grounding docs, and the four live target `SKILL.md` surfaces. Claude's implementation consultant file was not used as an input.
- 2026-05-21 - Implementation rebuttal addendum written against Claude's independent implementation position only. Claude's rebuttal addendum was not used as an input.
- 2026-05-21 - Second implementation rebuttal addendum written at explicit operator request after reading Claude's rebuttal addendum.
