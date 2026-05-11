# Planning Plan — framework-bound-issue-skills

## User Intent Snapshot

- **Requested change**: Create Tamdoma-specific global issue skill variants (`tamdoma-seed-issue`, `tamdoma-consult-issue`, `tamdoma-implement-issue`, `tamdoma-check-issue`, `tamdoma-merge-issue`, `tamdoma-explain-issue`) under both `C:/Users/ijura/.codex/skills/` and `C:/Users/ijura/.claude/skills/` as copy-and-augment forks of the existing base issue skills, binding them to the Tamdoma framework's docs index and live surfaces.
- **Outcome sought**: When an agent works a Tamdoma framework issue, its language and decisions are grounded first in `.claude/docs/reference-index.md`, the linked framework docs, and the relevant live files under `.claude/skills`, `.claude/workflow`, `.claude/hooks`, `.claude/schemas`, etc., with the resolved framework vocabulary and any unresolved doc/code tensions durably captured inside the issue's own artifacts.
- **Why this matters now**: The base issue skills enforce a procedural lifecycle but not a language-anchor contract; a Tamdoma issue can be procedurally valid while drifting from the framework's own concepts, naming, contracts, and documentation map. Without per-stage anchor surfaces the drift compounds across seed → consult → implement → check → merge → explain.
- **Constraints and exclusions**: Copy the base skills verbatim and add only the context-anchor methodology drawn from the published `grill-with-docs` pattern at <https://www.aihero.dev/grill-with-docs> and <https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/SKILL.md> (cite by URL, not by author name). Use only the docs-first grounding / terminology challenge / live-surface verification / durable-capture concepts; explicitly exclude `AskUserQuestion`, `request_user_input`, and any forced user-interview loop. Do not edit `.claude/docs/` from seed / plan / consultant / check stages. Do not normalize the existing Codex-vs-Claude divergence points in the base skills, and do not introduce any new divergence beyond what already exists in each corresponding base skill. Do not run the methodology in non-Tamdoma repos — defer to the generic original when activation markers are absent.
- **Decision trigger**: Both planning consultant files must contain substantive independent positions plus substantive rebuttal addendums before the issue advances to `P-synth`. Implementation does not start until the synthesized planning `plan.md` is approved and the implementation plan is synthesized to `I-ready`.

## Scope

- Define exactly which sections inside each base `SKILL.md` receive insertions and in what shape.
- Define the shared anchor rule block and the per-skill anchor map mapping.
- Define the activation-marker detection contract and the out-of-Tamdoma fallback handoff to the generic original.
- Define the artifact-format contract (`## Framework Anchors`, `## Doc/Code Tensions`, inline citations in `claude.md` / `codex.md`).
- Define the reference-index update ownership split across `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue`.
- Define the terminal-footer extension (`Grounding: ...` line under `My last operation:` / `Next step:`).
- Define the validation strategy (which `quick_validate.py` invocations, required term scans, forbidden term scans, Codex-vs-Claude byte-identity scans).
- Plan the copy mechanics so the two assistant-specific divergence points (`consult-issue` SKILL.md delta + empty `scripts/`; `check-issue` SKILL.md delta; `merge-issue` `kits/quickref.md` delta + two Claude-only scripts) are carried verbatim.
- Plan a sanity pass that confirms every produced `tamdoma-*` is recognizable as its source skill plus a localized augmentation diff.

## Non-Goals

- Do not implement the new skills during the planning phase; planning produces `plan.md` only.
- Do not modify the existing base issue skills.
- Do not create framework-native `.claude/skills/admin-*` or `.claude/skills/meta-*` skills.
- Do not edit `.claude/docs/` directly as part of the anchoring behavior.
- Do not add `AskUserQuestion`, `request_user_input`, or any forced question loop.
- Do not redesign the issue lifecycle prefixes, the dual-consult workflow, or the worktree sync rules.
- Do not reopen local-vs-global placement; the variants remain global user skills only.

## Deliverables

- A complete, approved planning `plan.md` (this file) that names every augmentation surface, the activation rule, the artifact format, the reference-index update ownership map, the validation contract, and the per-skill anchor map.
- A complete, approved implementation `plan.md` produced in the subsequent `I-draft` / `I-synth` phases.
- One reconciled execution checklist that a separate `implement-issue` run can drive.

## Inputs Reviewed

- `issues/P-draft-framework-bound-issue-skills.md` — portable seed report imported into this folder; the source artifact for this issue.
- `.claude/docs/reference-index.md` — the framework documentation map and the required first lookup surface for the variants.
- `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/docs/concepts.md`, `.claude/docs/architecture.md`, `.claude/docs/semantic-routing.md`, `.claude/docs/creating-components.md`, `.claude/docs/naming-convention.md`, `.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md` — anchor surfaces named in the seed's per-skill anchor map.
- `.claude/workflow/skill-shape-contract.md` — the durable framework skill contract referenced by the seed.
- `C:/Users/ijura/.claude/skills/{seed,consult,implement,check,merge,explain}-issue/` and the matching `C:/Users/ijura/.codex/skills/` copies — the base skills to be cloned.
- Verified existing divergence points between Codex and Claude copies of the base skills (see Findings, Existing Base-Skill Divergence Map).

## Inherited Agreements

None — this is a new issue.

## Findings

### Why The Augmentation Must Be Layered, Not A Rewrite

The base issue skills already encode a non-trivial, dual-consult workflow with worktree synchronization, duplicate-state guards, rebuttal-then-synthesis structure, walkthrough rules, and assistant-specific consultant ownership. Rewriting any of that for "clarity" would silently lose contract that the framework relies on. The augmentation must be a surgical insertion: a shared rule block, a per-skill anchor map reference, and a terminal-footer extension, plus stage-specific artifact-format clauses for seed / consult / implement / check / merge / explain. The base sections must remain intact.

### Existing Base-Skill Divergence Map

The seed mandates that the `tamdoma-*` copies be byte-identical between Codex and Claude except where a verified, named base-skill divergence point already exists. The actual divergence points (verified by directory diff) are:

| Skill | Divergence |
|---|---|
| `seed-issue` | None — identical between Codex and Claude. |
| `consult-issue` | `SKILL.md` files differ; Codex carries an empty `scripts/` folder Claude does not. |
| `implement-issue` | None — identical. |
| `check-issue` | `SKILL.md` files differ. |
| `merge-issue` | `kits/quickref.md` differs; Claude has two additional scripts (`scripts/clean-temp-done.ts`, `scripts/rename-temp-done.ts`). |
| `explain-issue` | None — identical. |

The implementation must preserve each of these deltas verbatim in the corresponding `tamdoma-*` copy and introduce no new ones.

### The Augmentation Surface Has Five Distinct Pieces

The seed implies, but does not enumerate as a single list, that each `tamdoma-*` SKILL.md must carry exactly five augmentation pieces beyond the base content:

1. A frontmatter `name:` set to the `tamdoma-*` value and a frontmatter description that mentions Tamdoma framework issues and the docs / reference-index anchor.
2. A shared `Framework Context Anchor` rule block that names `.claude/docs/reference-index.md` as the required first lookup surface, names `llm-context.md` and `framework-overview.md` as vocabulary surfaces, and forbids the deferred user-interview behavior.
3. A `Per-Skill Anchor Map` reference (either inline or as a fixed sub-section) that names the primary anchor surface for this particular variant.
4. An activation-marker contract (presence of both `.claude/docs/reference-index.md` AND `.claude/workflow/orchestrator.md` in the target checkout) and an explicit fallback rule that defers to the base skill when markers are absent.
5. Stage-specific artifact-format clauses (what the variant writes into the seed report, `planning/plan.md`, `implementation/plan.md`, `claude.md`, `codex.md`, or the merge audit log).

Item 5 is the only piece whose content materially differs across the six variants. Items 2 through 4 should be defined once and reused verbatim.

### The Per-Skill Anchor Map Is The Backbone

The seed gives a concrete primary-anchor mapping per variant. The plan should treat this mapping as a non-negotiable backbone and ensure every variant's augmentation references it identically. The mapping is:

- `tamdoma-seed-issue` → `framework-overview.md`, `architecture.md`.
- `tamdoma-consult-issue` → `reference-index.md` across all eleven top-level sections; plus `llm-context.md` and `framework-overview.md` for vocabulary anchoring.
- `tamdoma-implement-issue` → the `Related Docs` column of `reference-index.md` for every touched file, plus `naming-convention.md` and `skill-shape-contract.md` when skills, subroutines, or schema fields are added.
- `tamdoma-check-issue` → `validation.md`, `naming-convention.md`, `skill-shape-contract.md`, and the relevant `_principles/principles-*.md`.
- `tamdoma-merge-issue` → `reference-index.md` (mandatory pre-merge audit) and `system-diagrams.md` when flow diagrams may have drifted.
- `tamdoma-explain-issue` → `concepts.md`, `framework-overview.md`, `llm-context.md`.

### Reference-Index Update Ownership Is A Three-Step Chain

The seed names exactly one owner per stage for the `.claude/docs/reference-index.md` row update:

- `tamdoma-implement-issue` writes the row update inside the same edit pass that adds, renames, or removes the framework file. Implementation is incomplete without it.
- `tamdoma-check-issue` flags missing or stale rows as a severity-ordered finding and routes the issue back to `C-fix` until the row exists.
- `tamdoma-merge-issue` performs a final pre-merge audit and halts merge if any added, renamed, or removed file lacks a matching row update.

This three-step chain must be visible in the augmentation language of each of the three variants, not paraphrased into a generic "keep docs in sync" instruction.

### Activation Markers Prevent Cross-Project Leakage

Both markers (`.claude/docs/reference-index.md` AND `.claude/workflow/orchestrator.md`) must be present for a variant to invoke its anchoring methodology. The `tamdoma-seed-issue` activation rule is special: the seed by design runs inside a consumer project, so the activation check targets the *framework checkout the seed report binds to*, not the consumer project itself. If no Tamdoma framework checkout is reachable, the seed variant defers to generic `seed-issue`. The other five variants check the current repo root (or the active worktree's main checkout).

### Validation Surface Is Already Provided

The `quick_validate.py` tool referenced by the seed lives in the skill-creator skill kit and is the documented validator for skill folders. The implementation phase will run it against all twelve produced folders (six Codex + six Claude) and additionally text-scan for the required terms (`reference-index.md`, `Framework Context Anchor`, `Framework Anchors`, `Doc/Code Tensions`, `Grounding:`) and the forbidden terms (`AskUserQuestion`, `request_user_input`, and any "interview" or "question loop" phrasing imported from the source pattern).

## Decision Framing

The planning brief must lock the following decisions before implementation begins. Each is a fork that the two consultant positions are expected to take a stance on.

1. **Augmentation insertion shape**: one shared block appended to every base `SKILL.md` vs. one shared block plus stage-specific insertions threaded into the existing section structure. Lock the answer here.
2. **Per-skill anchor map placement**: inline reference inside the shared block vs. a separate `## Per-Skill Anchor Map` section vs. embedded into the variant-specific artifact clauses.
3. **Activation-marker detection mechanism**: prose instruction the agent must follow vs. a shared helper script (e.g., `scripts/detect-tamdoma-context.ts`) reused by all six variants vs. embedded directly into the SKILL.md prose without a script.
4. **Terminal-footer extension exact wording**: where in the existing footer the `Grounding:` line appears, and exactly how the variants assemble its content.
5. **Validation contract**: which `quick_validate.py` invocations, which exact required / forbidden text scans, and which Codex-vs-Claude byte-equality check produces a pass / fail signal.
6. **Reference-index update mechanism inside `tamdoma-implement-issue`**: pure prose instruction vs. a small helper that locates the right reference-index section by file path vs. delegate to the agent's editing tools without any helper.
7. **Treatment of the existing `consult-issue` empty `scripts/` folder under Codex**: preserve as empty vs. populate with the activation detector (folds into decision 3).

## Detailed Checklist

### Phase A — Lock Augmentation Shape

- [ ] Decide whether augmentation is a single appended block or threaded insertions.
- [ ] Decide exact section heading names (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Out-Of-Tamdoma Fallback`, etc.) and lock them once for all six variants.
- [ ] Define the canonical shared anchor block text verbatim in the planning brief so the implementation phase can paste it without re-deciding wording.
- [ ] Define the canonical activation rule text verbatim.
- [ ] Define the canonical terminal-footer extension wording verbatim, including how `Grounding: none` is produced when no docs were consulted in the turn.

### Phase B — Lock Per-Variant Artifact Clauses

- [ ] For `tamdoma-seed-issue`: lock the wording that requires `## Framework Context Anchors` and `## Doc/Code Tensions` in seeded reports, and lock the consumer-project activation special case.
- [ ] For `tamdoma-consult-issue`: lock the wording that requires `## Framework Anchors` and `## Doc/Code Tensions` in `planning/plan.md` and `implementation/plan.md`, plus the inline citations rule for `claude.md` and `codex.md`.
- [ ] For `tamdoma-implement-issue`: lock the wording that requires the `reference-index.md` row update inside the same edit pass when framework files are added, renamed, or removed.
- [ ] For `tamdoma-check-issue`: lock the wording that flags missing or stale `reference-index.md` rows as a severity-ordered finding and routes back to `C-fix`.
- [ ] For `tamdoma-merge-issue`: lock the wording that performs the mandatory pre-merge `reference-index.md` audit and halts on mismatch.
- [ ] For `tamdoma-explain-issue`: lock the wording that pulls canonical definitions from `concepts.md`, `framework-overview.md`, and `llm-context.md` instead of paraphrasing.

### Phase C — Lock Copy Mechanics

- [ ] Confirm exact source paths for each Codex base skill (`C:/Users/ijura/.codex/skills/<base>/`) and each Claude base skill (`C:/Users/ijura/.claude/skills/<base>/`).
- [ ] Confirm exact destination paths (`C:/Users/ijura/.codex/skills/tamdoma-<base>/`, `C:/Users/ijura/.claude/skills/tamdoma-<base>/`).
- [ ] Record the verified existing divergence points (see Findings, Existing Base-Skill Divergence Map) so the implementation phase carries each delta verbatim and introduces no new ones.
- [ ] Decide how the empty `scripts/` folder under Codex `consult-issue` is preserved (empty placeholder vs. populated by activation helper; resolved by decision 3 / 7).
- [ ] Decide whether `merge-issue` Claude-only scripts (`clean-temp-done.ts`, `rename-temp-done.ts`) are referenced by anything new — they should not be, and the augmentation must not touch them.

### Phase D — Lock Validation Contract

- [ ] Name the exact `quick_validate.py` invocation for each of the twelve produced folders.
- [ ] Define the exact list of required terms the validator must find in every `tamdoma-*` SKILL.md.
- [ ] Define the exact list of forbidden terms the validator must not find.
- [ ] Define the Codex-vs-Claude byte-equality assertion (diff against the source pair of base skills to confirm the only deltas are the carried-over base divergences plus the identical augmentation).
- [ ] Define the activation-marker behavior smoke check (manual or scripted): a sanity scenario where markers are absent and the variant defers to the generic original.

### Phase E — Lock Acceptance And Handoff

- [ ] Translate the seed's Acceptance Criteria into a single contiguous acceptance list inside the implementation plan.
- [ ] Record the explicit list of files that must not be touched (the six existing base issue skill folders, `.claude/docs/*`, the framework `.claude/skills/*` repo).
- [ ] Record the planning addendum trail in `## Addendum Log` if any decision is revisited.

## Acceptance Criteria

(Carried forward verbatim from the seed; the implementation plan must satisfy each one.)

- New global Codex skill folders exist for all six `tamdoma-*` issue skills.
- New global Claude skill folders exist for all six `tamdoma-*` issue skills.
- Existing base issue skills remain unchanged.
- Each `tamdoma-*` skill is recognizably a copy of its source skill with only framework context-anchor additions plus the required `name:` and description updates.
- Every new `SKILL.md` has `name:` set to its `tamdoma-*` name.
- Every new `SKILL.md` description mentions Tamdoma framework issues and the docs / reference-index anchor.
- Every new `SKILL.md` includes a framework context-anchor rule that starts from `.claude/docs/reference-index.md`.
- The Tamdoma seed skill requires a `Framework Context Anchors` section in seeded reports.
- The Tamdoma consult skill requires framework anchors in planning and implementation `plan.md` briefs.
- The Tamdoma implement skill requires implementation work to read and honor the plan's framework anchors.
- The Tamdoma check skill reviews framework-language drift and unrecorded doc/code tension as part of contract compliance.
- The Tamdoma merge skill keeps documentation/index maintenance anchored in `.claude/docs/reference-index.md`.
- The Tamdoma explain skill explains issues using framework docs plus live repo evidence.
- No new skill imports the deferred question-loop behavior.
- Each Tamdoma variant's terminal-facing response keeps the original `My last operation:` / `Next step:` footer pattern unchanged and adds exactly one new line: `Grounding: <comma-separated framework doc paths consulted this turn>`. The Grounding line lists `none` when no framework docs were consulted that turn.
- Each Tamdoma variant carries a `## Per-Skill Anchor Map` reference (or equivalent inline guidance) that names its primary anchor surface from `.claude/docs/`.
- Each Tamdoma variant detects Tamdoma context via the activation markers (`.claude/docs/reference-index.md` AND `.claude/workflow/orchestrator.md`) and defers to the generic original when markers are absent.
- The Codex copy and the Claude copy of every Tamdoma variant are byte-identical except where a verified, named divergence point exists in the corresponding base skill; the copy operation preserves that divergence verbatim and introduces no new divergence.
- Issue artifacts produced by the Tamdoma variants conform to the `## Anchor Capture Format` section structure.
- `tamdoma-implement-issue` updates `.claude/docs/reference-index.md` whenever an issue adds, renames, or removes a framework file; `tamdoma-check-issue` flags missing or stale rows; `tamdoma-merge-issue` halts merge if the index is out of sync.
- Validation includes `quick_validate.py` against all new skill folders plus scans for required and forbidden terms.

## Done Means

This planning phase is done when the synthesized planning `plan.md` locks every fork named in `## Decision Framing`, the implementation phase has its own synthesized `plan.md` to drive execution, and both consultant files for both phases carry substantive independent positions plus substantive rebuttal addendums.

## Framework Anchors

(Per the seed's `## Anchor Capture Format`. These are the framework docs consulted while building this planning brief.)

### Skills
- `C:/Users/ijura/.claude/skills/seed-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/seed-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/implement-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/check-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`
- `C:/Users/ijura/.claude/skills/explain-issue/SKILL.md`
- `C:/Users/ijura/.codex/skills/explain-issue/SKILL.md`

### Documentation
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/concepts.md`
- `.claude/docs/architecture.md`
- `.claude/docs/semantic-routing.md`
- `.claude/docs/creating-components.md`
- `.claude/docs/naming-convention.md`
- `.claude/docs/validation.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/system-diagrams.md`

### Workflow
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator.md`

### Principles
- `.claude/skills/_principles/principles-*.md`

### Root Artifacts
- `issues/P-draft-framework-bound-issue-skills.md` (imported seed report)

## Doc/Code Tensions

None observed during the planning grounding pass. The seed's anchor list aligns with what is currently present under `.claude/docs/` and `.claude/workflow/`; no doc claims a framework contract that the live surface contradicts.

## Addendum Log

- Initial creation: seeded from `issues/P-draft-framework-bound-issue-skills.md` during consult-issue import on 2026-05-11.
