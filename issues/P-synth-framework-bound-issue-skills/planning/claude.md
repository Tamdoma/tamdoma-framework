# Position

Claude recommends the planning brief lock the augmentation as a **single shared block inserted near the top of each base `SKILL.md` plus a small number of stage-specific artifact clauses inserted at the existing outputs section of each base skill**, with a dedicated `## Per-Skill Anchor Map` section, **prose-only activation-marker detection (no helper script)**, the existing Codex `consult-issue` empty `scripts/` folder preserved verbatim, and a validation contract built from `quick_validate.py` plus three deterministic text scans (required-term, forbidden-term, paired-byte-equality). The execution path that the implementation phase should follow is: locate-verify-anchor-text-author-once-paste-twelve-times-validate-twelve. The work should look like a careful copy job, not a refactor.

The planning brief, as currently drafted, captures the right scope. The forks in `## Decision Framing` are real and worth resolving inside this phase. The seed's per-skill anchor map and three-step `reference-index.md` ownership chain are the right backbone; my position commits to keeping them visible as dedicated sections rather than dissolved into prose.

# Recommended Direction

## 1. Augmentation shape: shared block near the top, stage-specific clauses at existing output sections

The base `SKILL.md` files are not uniform in section ordering — `seed-issue` opens with a workflow lifecycle, `consult-issue` opens with the canonical file model, `check-issue` opens with the review contract. Threading the augmentation throughout each base would produce six different insertion blueprints and force the implementation phase to make local style choices six times. That is exactly the surface for accidental rewrites the seed warns against.

Instead, the augmentation should be:

- **Block A — shared, identical across all six variants.** Inserted near the top of each `SKILL.md`, immediately after the existing intro paragraph and before the first deep workflow section. It carries: the `## Framework Context Anchor` rule (start from `.claude/docs/reference-index.md`, then read only the linked docs and live files relevant to the issue, names `llm-context.md` and `framework-overview.md` as vocabulary surfaces), the `## Activation And Out-Of-Tamdoma Fallback` rule (markers + defer-to-original), the methodology citation (the two `grill-with-docs` URLs, cited as the source of the context-anchoring concepts only; no author attribution by name), and the forbidden-behavior list (no `AskUserQuestion`, no `request_user_input`, no forced interview loop).
- **Block B — variant-specific.** A short `## Per-Skill Anchor Map` section naming only the primary anchor surface for this variant from the seed's per-skill mapping. Five lines maximum.
- **Block C — variant-specific artifact clause.** A small insertion (one paragraph plus a section-header list) at the existing point in each base `SKILL.md` where that base discusses its own outputs. For `tamdoma-seed-issue` this lives next to the seed report structure section; for `tamdoma-consult-issue` next to the canonical file model section; for `tamdoma-implement-issue` next to the implementation execution section; for `tamdoma-check-issue` next to the findings format section; for `tamdoma-merge-issue` next to the merge audit section; for `tamdoma-explain-issue` next to the walkthrough structure section.

Block A is identical for all twelve folders. Block B is identical for the Codex / Claude pair within a variant. Block C is identical for the Codex / Claude pair within a variant. The implementation phase authors each block exactly once and pastes.

## 2. Per-skill anchor map: dedicated `## Per-Skill Anchor Map` section, not inline

The seed allows "equivalent inline guidance" but a dedicated section has three concrete advantages:

- Validation simplicity. The required-term scan can assert presence of the literal string `## Per-Skill Anchor Map`. Inline guidance requires a heuristic match.
- Visual differentiation. When an operator inspects a `tamdoma-*` SKILL.md, the variant-specific anchor surface is immediately findable at a fixed heading rather than buried in prose.
- Single-source-of-truth pairing. The planning brief can hand the implementation phase six pre-written sections, one per variant, to paste verbatim. No re-derivation at copy time.

## 3. Activation-marker detection: prose-only, no helper script

The activation check is "do these two files exist at the active checkout root?" — a check the LLM does correctly without tooling. Adding a shared `scripts/detect-tamdoma-context.ts` would:

- Introduce a new shared dependency that lives in twelve folders (or worse, one folder referenced by eleven others).
- Require deciding where the script lives (under the variant? under one variant that the others reference?), which is exactly the parallel-path failure mode the framework's `## Standard Review Sequence` warns against.
- Add an install-time decision (the script must be present and executable in both global roots).

Prose is sufficient. The augmentation says: "Before invoking the framework context-anchor methodology, confirm both `.claude/docs/reference-index.md` and `.claude/workflow/orchestrator.md` are present in the active checkout root (or, for `tamdoma-seed-issue`, in the framework checkout the seed report binds to). When either marker is absent, defer to the base skill (`seed-issue`, `consult-issue`, etc.) and produce no Tamdoma-specific anchor capture in this turn."

## 4. Terminal-footer extension: third line after `Next step:`, derived from in-turn reads

The exact wording is:

```
My last operation: <operation label>
Next step: <short issue-phase instruction>
Grounding: <comma-separated framework doc paths consulted this turn>
```

When no framework docs were consulted in the turn the third line reads `Grounding: none`. When the variant deferred to the base skill (markers absent), no `Grounding:` line is emitted (because the base skill never emits it; preserving the base footer verbatim is the whole point of the deferral). The agent assembles the list from the framework doc paths it read in this turn — relative paths under `.claude/docs/`, `.claude/workflow/`, or other framework-doc surfaces. Skill files, plan.md edits, and issue-folder reads do not count as framework-doc consultations and are not listed.

## 5. Validation contract: `quick_validate.py` plus three deterministic text scans

The implementation phase must run, against each of the twelve produced folders:

1. `quick_validate.py <folder>` from the skill-creator skill. Pass / fail signal.
2. **Required-term scan.** Each `SKILL.md` contains every one of these literal strings: `.claude/docs/reference-index.md`, `.claude/workflow/orchestrator.md`, `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Out-Of-Tamdoma Fallback`, `Framework Anchors`, `Doc/Code Tensions`, `Grounding:`, `https://www.aihero.dev/grill-with-docs`, `https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/SKILL.md`.
3. **Forbidden-term scan.** Each `SKILL.md` contains none of: `AskUserQuestion`, `request_user_input`, `interview loop`, `question loop`, `forced question`. Author-name attribution from the `grill-with-docs` source is also forbidden (cite by URL, not by author name).
4. **Paired-byte-equality scan.** For each variant, `git diff --no-index --text` between the Codex copy and the Claude copy yields only the deltas that already exist between the corresponding base skills (`consult-issue` SKILL.md delta + empty `scripts/`; `check-issue` SKILL.md delta; `merge-issue` `kits/quickref.md` delta + the two Claude-only scripts). No additional deltas.
5. **Base-untouched scan.** `git diff` against `HEAD` for the six base issue skill folders is empty after the implementation completes.

The implementation phase additionally runs one smoke scenario per assistant in a non-Tamdoma directory (one that lacks the markers) to confirm the deferral behavior, and one in this framework checkout to confirm activation behavior.

## 6. Reference-index update mechanism: pure prose in `tamdoma-implement-issue`

No helper script. The `reference-index.md` table is plain markdown; the agent's standard Edit tool is sufficient to add, rename, or remove a row in the appropriate section. The augmentation in `tamdoma-implement-issue` includes a paragraph:

> When this issue adds a new framework file (under `.claude/skills/`, `.claude/workflow/`, `.claude/hooks/`, `.claude/schemas/`, `.claude/shared/`, or another root the reference index already covers), add a row to the corresponding section of `.claude/docs/reference-index.md` in the same edit pass. When this issue renames or removes such a file, update or remove the corresponding row in the same edit pass. Implementation is incomplete until the row update is in.

`tamdoma-check-issue` carries the matching review clause; `tamdoma-merge-issue` carries the matching halt-merge clause. Each of the three variants describes the same three-step chain from its own role's perspective.

## 7. Preserve the existing Codex `consult-issue` empty `scripts/` folder verbatim

Carry the empty folder forward into `C:/Users/ijura/.codex/skills/tamdoma-consult-issue/scripts/`. Do not populate it. The seed's byte-identity rule explicitly preserves verified existing divergence points; an empty folder is one of those points.

# Risks

- **R1 — Augmentation block placement disrupts assistant routing.** Inserting Block A near the top could shift the description text that semantic routing uses to pick a skill. The frontmatter `description:` is what matters for routing; as long as that line is updated to mention Tamdoma framework issues and the docs / reference-index anchor (an explicit acceptance criterion), the in-body placement of Block A has negligible routing impact. **Mitigation**: lock the exact frontmatter description wording in the planning brief verbatim, and validate it as a required-term presence check.
- **R2 — Stage-specific artifact clause (Block C) needs six different insertion points.** Each base `SKILL.md` is a long structured document and the "natural" insertion point for the artifact clause is not always obvious. **Mitigation**: the planning brief lists, for each of the six variants, the exact section heading after which Block C is inserted, locked in writing so the implementation phase does not re-decide.
- **R3 — Required-term scan false negatives across line-wrapping or markdown reflow.** Heredoc-pasted blocks can pick up incidental whitespace. **Mitigation**: the planning brief defines each scan term as a contiguous string that survives reasonable reflow; the implementation phase pastes each block verbatim from the planning brief's locked text.
- **R4 — `tamdoma-seed-issue` activation rule is asymmetric.** The seed runs inside consumer projects, so its activation check targets the *referenced framework checkout*, not the consumer working directory. Treating this case the same as the other five would produce a permanent deferral and make `tamdoma-seed-issue` indistinguishable from base `seed-issue`. **Mitigation**: Block A's activation paragraph carries a single conditional sentence for the seed variant; the other five variants check the active checkout root. The planning brief locks both wordings.
- **R5 — `Grounding:` line shape encourages over-listing.** An agent could list every file read this turn rather than only framework docs. **Mitigation**: Block A's footer extension defines "framework doc" precisely (paths under `.claude/docs/`, `.claude/workflow/`, and `.claude/skills/_principles/`). Skill source files, plan.md edits, schema files, and live skill code do not count. The grounding line names the docs that anchored the agent's vocabulary this turn, not every file touched.
- **R6 — Reference-index ownership chain depends on three variants behaving consistently.** If `tamdoma-implement-issue` writes the row, `tamdoma-check-issue` does not also write it (only flags missing); if `tamdoma-merge-issue` halts on mismatch but the variant is not the one running, the chain breaks. **Mitigation**: the three role descriptions are written from each variant's own perspective and never delegate to "the workflow." Each variant is fully responsible for its own step in the chain.
- **R7 — `quick_validate.py` may not accept the augmentation block.** The validator could enforce SKILL.md structure rules the augmentation does not anticipate (e.g., a maximum number of H2 sections). **Mitigation**: the implementation phase runs `quick_validate.py` against one trial copy (`tamdoma-explain-issue`) before authoring the remaining five, and adjusts Block A / Block B placement once if needed.

# Simpler Alternative

Skip Block B entirely and inline the primary anchor surface as one sentence inside Block A's anchor paragraph for each variant. This costs three things — validation simplicity (no fixed heading to grep for), visual differentiation (the primary surface is buried), and copy mechanics (six per-variant Block A versions instead of one shared Block A + six tiny Block B sections). Total LOC saved is roughly thirty lines across twelve folders, which is not a meaningful saving against the ergonomic and validation cost.

A second simpler alternative is to skip the activation-marker contract entirely and rely on the variant's frontmatter description to keep it from being routed to non-Tamdoma repos. This trusts semantic routing more than the seed allows; the seed explicitly says "Without an explicit activation rule, the LLM may pick a Tamdoma variant inside a consumer project because the description matches the user's wording." Reject.

A third simpler alternative is to skip `tamdoma-explain-issue` and have explain-issue continue to serve both Tamdoma and non-Tamdoma issues. The seed explicitly lists `tamdoma-explain-issue` in the required variant set; reject.

# Checklist

## Planning lock items the brief still owes itself

- [ ] Lock Block A's exact text verbatim, including the activation rule sentences for the five non-seed variants and the seed-specific framework-checkout fallback sentence.
- [ ] Lock Block B's per-variant text verbatim (six small sections, each naming the primary anchor surface from the seed's per-skill mapping).
- [ ] Lock Block C's per-variant text verbatim (six artifact clauses, each with its base-SKILL.md insertion-point heading).
- [ ] Lock the frontmatter description template (one sentence shape that mentions Tamdoma framework issues and the docs / reference-index anchor; substitute the variant role).
- [ ] Lock the terminal-footer extension wording verbatim, including the `Grounding: none` case and the deferral case (no `Grounding:` line emitted).
- [ ] Lock the required-term scan list and the forbidden-term scan list verbatim.
- [ ] Lock the paired-byte-equality scan command line for each variant.
- [ ] Lock the base-untouched scan command line for the six base issue skill folders.

## Implementation phase preconditions

- [ ] Both planning consultant files contain substantive independent positions plus substantive rebuttal addendums.
- [ ] The synthesized planning `plan.md` is approved.
- [ ] The implementation `plan.md` is synthesized from both implementation consultant positions and approved.

## Implementation execution shape (for the future `I-ready` phase)

- [ ] Author Block A once, in the implementation plan, as a single canonical text fragment.
- [ ] Author Block B six times in the implementation plan, one per variant, all referencing the seed's per-skill anchor map.
- [ ] Author Block C six times in the implementation plan, one per variant, each with its locked insertion-point heading.
- [ ] Copy each base skill folder to its `tamdoma-*` destination with the assistant's standard copy mechanism in both global roots.
- [ ] Edit each `SKILL.md` frontmatter to set `name:` to the `tamdoma-*` value and replace the description with the locked template.
- [ ] Paste Block A into each `SKILL.md` near the top.
- [ ] Paste each Block B into its variant's `SKILL.md` as a `## Per-Skill Anchor Map` section.
- [ ] Paste each Block C into its variant's `SKILL.md` at the locked insertion-point heading.
- [ ] Preserve the existing Codex `consult-issue` empty `scripts/` folder verbatim.
- [ ] Preserve the `merge-issue` Claude-only scripts (`clean-temp-done.ts`, `rename-temp-done.ts`) verbatim in the `tamdoma-merge-issue` Claude copy and confirm they are absent in the Codex copy.
- [ ] Preserve the `merge-issue` `kits/quickref.md` Codex / Claude delta verbatim in the `tamdoma-merge-issue` copies.
- [ ] Run `quick_validate.py` against each of the twelve folders. All must pass.
- [ ] Run the required-term scan against each of the twelve `SKILL.md` files. All must pass.
- [ ] Run the forbidden-term scan against each of the twelve `SKILL.md` files. All must pass.
- [ ] Run the paired-byte-equality scan for each variant. All must show only the carried-over base divergences.
- [ ] Run the base-untouched scan. The six base issue skill folders show no diff.
- [ ] Run one smoke scenario per assistant in a non-Tamdoma directory; the Tamdoma variant defers to the base.
- [ ] Run one smoke scenario per assistant inside this framework checkout; the Tamdoma variant activates and produces a `Grounding:` footer line listing the docs consulted that turn.

## Rebuttal Addendum

Pending — Claude writes this after reading Codex's independent position in `planning/codex.md` (but not Codex's rebuttal addendum). The issue remains in `P-draft` until both planning consultant files carry substantive independent positions plus substantive rebuttal addendums.

## Addendum Log

- 2026-05-11: Initial substantive independent planning position. Grounded in the imported seed (`issues/P-draft-framework-bound-issue-skills.md`), the framework reference index at `.claude/docs/reference-index.md`, and a directory-diff of the existing Codex and Claude base issue skill folders to verify the divergence points the seed promises must be preserved verbatim.
