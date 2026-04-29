# Position

The implementation plan is directionally correct: this issue should produce only an inert backlink-audit blueprint and an inert backlink audit skill scaffold, using the two meta-skills as the creation path and keeping all later backlink content out of scope. The main implementation correction is execution order. `meta-create-blueprint` performs skill sufficiency analysis while generating the blueprint, so creating `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` before `.claude/skills/test-audit-backlink-portfolio/` risks baking a stale "missing skill" assessment into the new blueprint. The safer order is: read contracts, verify absence, create the skill scaffold first, normalize its top-level folders, then create the blueprint against an already-present skill.

The second correction is that both meta-skills are handoff-driven. Their `SKILL.md` files require `$ARGUMENTS` to point at a `handoff-v1` JSON file and extract creation inputs plus `handoff.outputs.log_path` and either `deliverable_path` or `deliverable_dir`. The execution plan should not treat invocation as a loose natural-language call. The implementer should prepare exact handoff payloads with the required inputs, run each meta-skill once, and inspect the resulting log and deliverables.

The third correction is diff accounting. `meta-create-skill` has a documented QA rule-pack side effect: it appends or creates a category rule pack section under `.claude/skills/test-audit-deliverable/libraries/rules/[category].md`. For this target skill, the category is testing. That means the final diff may legitimately include `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` in addition to the new skill folder, unless the meta-skill contract has changed at runtime. The implementation plan's regression checklist should not simultaneously allow "meta-skill default-contract output" and forbid all files outside the new skill folder. The implementation stance should be: preserve a generated generic QA rule-pack stub if and only if it is the documented meta-skill side effect and it contains no backlink-specific procedure, disavow, fixture, or data-study logic.

# Recommended Direction

Run the issue in this order:

1. Read-only verification first.
   - Read `.claude/skills/meta-create-skill/SKILL.md`, `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`, and the relevant templates enough to confirm required inputs and side effects.
   - Read `.claude/skills/meta-create-blueprint/SKILL.md`, `.claude/workspaces/global/blueprints/_template.md`, and `.claude/schemas/blueprint.schema.yaml`.
   - Read `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `.claude/skills/test-audit-technical-seo/SKILL.md`, `.claude/workspaces/seo/manifest.yaml`, `.claude/hooks/infrastructure/blueprint-resolution.ts`, and `.claude/skills/admin-select-blueprint/SKILL.md`.
   - Confirm no existing `backlink-portfolio-audit.md` blueprint and no existing `test-audit-backlink-portfolio` skill folder.

2. Create the skill before the blueprint.
   - Build a handoff JSON for `meta-create-skill` with:
     - `name: test-audit-backlink-portfolio`
     - `description`: neutral scaffold wording for setup, pull, analysis, and review, explicitly stopping short of backlink-specific procedures.
     - `output-type: artifact`
     - `process-steps`: five to ten neutral scaffold steps, such as load handoff, validate scope, record that backlink-specific procedures are not yet installed, write only the requested log or artifact placeholder, and halt rather than inventing missing kits.
     - `validation-checks`: at least three checks that are structural, not backlink-procedural, such as scope recognized, no backlink kit content authored, log exists, and no placeholders remain.
     - `outputs.log_path`: a meta log path under `.spec/meta/logs/create-skill/`.
     - `outputs.deliverable_dir`: `.claude/skills/test-audit-backlink-portfolio/`.
   - Invoke `meta-create-skill` exactly once.
   - Inspect every produced file for backlink-specific leakage. Preserve neutral default files and the generated QA rule-pack stub; neutralize only small, specific leakage if it pre-empts later issues. Escalate if leakage requires broad rewriting.
   - Add only the three normalization files: `docs/.gitkeep`, `libraries/.gitkeep`, and `subroutines/.gitkeep`.

3. Create the blueprint after the skill exists.
   - Build a handoff JSON for `meta-create-blueprint` with the pinned frontmatter intent, all four phases, all handoffs, checkpoint list, and prerequisites.
   - Include phase entries with `scope` values: `setup`, `pull`, `analysis`, `review`.
   - Omit `subroutines:` on every phase.
   - Use handoff category labels only, not concrete filenames or schemas.
   - Invoke `meta-create-blueprint` exactly once.
   - Inspect the generated file and make no broad hand edits. If the output fails the pinned frontmatter, phase, checkpoint, or no-subroutine contract, stop and escalate instead of hand-rolling around the meta-skill.

4. Verify using the live repo surfaces.
   - Run `bun run skills:scan --json`.
   - Run a resolver-backed blueprint listing or a minimal Bun call into `.claude/hooks/infrastructure/blueprint-resolution.ts` to confirm `backlink-portfolio-audit` is listed.
   - Confirm `.claude/workspaces/seo/manifest.yaml`, `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, and `.claude/skills/test-audit-technical-seo/` are unmodified.
   - Inspect `git --no-pager diff` and account for every changed path.

# Risks

1. **Stale blueprint sufficiency analysis if blueprint is generated first.** `meta-create-blueprint` checks whether referenced skills exist. If the skill is missing during generation, the output can record a gap that is no longer true after the skill is created. Create the skill first.

2. **Incomplete meta-skill invocation inputs.** `meta-create-skill` requires `process-steps` and `validation-checks`; `meta-create-blueprint` requires detailed phases, handoffs, checkpoints, prerequisites, and a handoff JSON path. A vague invocation risks a malformed scaffold or a halt. Prepare explicit handoff JSON files before each invocation.

3. **QA rule-pack side effect conflicts with the stated diff boundary.** The documented `meta-create-skill` process updates `.claude/skills/test-audit-deliverable/libraries/rules/testing.md`. This can be acceptable as meta-skill default output, but it must be explicitly inspected and included in diff accounting.

4. **Workspace field mismatch on generated skill.** The peer skill uses `workspace: testing`, while the meta-skill template names `test` as the prefix/workspace category. Do not guess this manually before generation. Let the meta-skill create its default, then let `bun run skills:scan --json` be the authority. If scan rejects the generated value, escalate as a meta-skill contract issue rather than silently hand-editing the scaffold into a different local convention.

5. **Generated content may be too useful.** A neutral generated `SKILL.md` can still contain operational process, validation checklist, and quality criteria. That is allowed when it is scaffold-level. It becomes overreach only if it introduces backlink-specific kits, disavow rules, fixtures, data-study logic, subroutine bodies, or concrete artifact schemas owned by later sub-issues.

6. **Meta-skill logs may touch `.spec/`.** The meta-skills require execution logs. These should be treated as generated evidence for the meta operation, not consumer-project audit content. The final diff check should account for them if they are tracked or left in the worktree.

# Simpler Alternative

The simplest safe alternative is not to fight the meta-skills for perfect final prose. Generate the skill first, generate the blueprint second, and accept the meta-skill default scaffolds if they pass the hard structural gates. The implementer should only add the three `.gitkeep` files and only neutralize backlink-specific leakage. Anything larger should become a separate meta-skill repair issue.

# Checklist

## Preflight

- [ ] Confirm `implementation/plan.md` and `../planning/plan.md` are the only issue briefs used for this independent implementation position.
- [ ] Do not read `implementation/claude.md` during the independent pass.
- [ ] Read `.claude/skills/meta-create-skill/SKILL.md`.
- [ ] Read `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`.
- [ ] Read `.claude/skills/meta-create-blueprint/SKILL.md`.
- [ ] Read `.claude/workspaces/global/blueprints/_template.md`.
- [ ] Read `.claude/schemas/blueprint.schema.yaml`.
- [ ] Read `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.
- [ ] Read `.claude/skills/test-audit-technical-seo/SKILL.md`.
- [ ] Read `.claude/workspaces/seo/manifest.yaml`.
- [ ] Read `.claude/hooks/infrastructure/blueprint-resolution.ts`.
- [ ] Confirm no existing `.claude/skills/test-audit-backlink-portfolio/`.
- [ ] Confirm no existing `.claude/workspaces/*/blueprints/backlink-portfolio-audit.md`.

## Skill Scaffold

- [ ] Prepare a complete `handoff-v1` JSON file for `meta-create-skill`.
- [ ] Include required `name`, `description`, `output-type`, `process-steps`, and `validation-checks` inputs.
- [ ] Keep all process steps and validation checks structural and scope-stopping; do not encode backlink audit logic.
- [ ] Set `outputs.log_path` for the meta-skill execution log.
- [ ] Set `outputs.deliverable_dir` to `.claude/skills/test-audit-backlink-portfolio/`.
- [ ] Invoke `meta-create-skill` exactly once.
- [ ] Verify `SKILL.md`, `kit/quickref.md`, and `scripts/.gitkeep` exist.
- [ ] Inspect all generated files for backlink-specific leakage.
- [ ] Preserve a generated generic QA rule-pack stub only if it is the documented meta-skill default side effect and remains generic.
- [ ] Add `docs/.gitkeep`, `libraries/.gitkeep`, and `subroutines/.gitkeep`.
- [ ] Confirm top-level skill layout matches the peer shape: `SKILL.md`, `docs/`, `kit/`, `libraries/`, `scripts/`, `subroutines/`.

## Blueprint Scaffold

- [ ] Prepare a complete `handoff-v1` JSON file for `meta-create-blueprint`.
- [ ] Include `name: backlink-portfolio-audit`.
- [ ] Include a neutral description for an inert backlink portfolio audit scaffold.
- [ ] Include four phases: `backlink-preflight`, `backlink-pull`, `backlink-analysis`, `backlink-review`.
- [ ] Set skill dispatch to `test-audit-backlink-portfolio` for preflight, pull, and analysis.
- [ ] Set review phase skill to `manual` with `actor: user`.
- [ ] Set phase scopes to `setup`, `pull`, `analysis`, and `review`.
- [ ] Set checkpoints true only on preflight and review.
- [ ] Omit `subroutines:` on every phase.
- [ ] Include handoffs as boundary plus category label only.
- [ ] Include prerequisites that name the new scaffold skill and later backlink content as not-yet-installed, without adding content.
- [ ] Invoke `meta-create-blueprint` exactly once after the skill exists.
- [ ] Verify frontmatter exactly matches the pinned SEO workspace contract.
- [ ] Verify `constraints:` remains a structural placeholder.

## Verification

- [ ] Run `bun run skills:scan --json`.
- [ ] Verify the blueprint is discoverable through the resolver listing that backs `admin-select-blueprint`.
- [ ] Verify `.claude/workspaces/seo/manifest.yaml` is unchanged.
- [ ] Verify `.claude/workspaces/seo/blueprints/technical-seo-audit.md` is unchanged.
- [ ] Verify `.claude/skills/test-audit-technical-seo/` is unchanged.
- [ ] Run `git --no-pager diff`.
- [ ] Confirm the diff contains only the new backlink blueprint, the new backlink audit skill scaffold, the three normalization `.gitkeep` files, generated meta-skill log evidence if present, and the documented generic testing QA rule-pack stub if generated.
- [ ] Escalate rather than hand-roll if either meta-skill cannot produce the required shape with one invocation.

## Rebuttal Addendum

Claude's implementation position catches the same three hard execution realities I raised: both meta-skills are handoff-JSON driven, `meta-create-skill` needs `process-steps` and `validation-checks`, and `meta-create-blueprint` should run after the scaffold skill exists so its sufficiency analysis does not freeze a stale missing-skill result. I agree those should be merged into the synthesized implementation plan.

My pushback is on how much of Claude's proposed mechanics should become mandatory acceptance criteria.

First, the handoff JSON files are invocation scaffolding, not durable deliverables. The synthesis should require exact `handoff-v1` payloads before invoking the meta-skills, but should keep them in a temp or ignored scratch location and require them to be absent from the final tracked diff. Naming canonical files like `handoff-skill.json` and `handoff-blueprint.json` is fine as an example, not as a repo artifact contract.

Second, Claude's proposed skill `process-steps` are a little too executable-sounding for an intentionally empty skill. "Execute setup phase", "Execute pull phase", and "Execute analysis phase" can invite the generated `SKILL.md` and `kit/quickref.md` to describe behavior that later issues own. I would phrase the required inputs even more structurally: load handoff, validate the requested `scope`, record that the requested phase has no installed backlink procedure yet, preserve the output/log contract, and stop rather than inventing audit data. That still satisfies `meta-create-skill` while making the scaffold's emptiness explicit.

Third, the leakage-token list is useful as a review heuristic but too brittle as the contract. Some words such as "referring domain" or "anchor" may be acceptable as artifact-category labels or plain phase vocabulary, while concrete vendor/tool/scoring/rule logic is not. The synthesis should state the principle: preserve meta-skill defaults unless they introduce backlink-specific procedures, vendor/API workflows, scoring rules, disavow logic, fixtures, or data-study content. A token scan can support inspection, but it should not replace judgment.

Fourth, I would not require `Skill Gap Analysis` to report exactly `Status: Exists, Confidence: High`. Creating the skill first should prevent a stale "Missing" entry; however, confidence scoring may depend on generated description wording and meta-skill internals. The hard gate should be: the blueprint must not report `test-audit-backlink-portfolio` as missing, must reference the existing skill in all three automated phases, and must remain resolver-discoverable. Exact confidence level is diagnostic, not acceptance.

Fifth, Claude's blueprint handoff input sketch uses concrete `deliverable-path` examples with `<artifact-id>` placeholders and phase-specific directories. Because `meta-create-blueprint` has a placeholder gate, the implementation plan should avoid literal placeholder tokens in any generated output. If the meta-skill requires `deliverable-path`, use the least-specific non-placeholder category path that satisfies the input schema, then verify the generated blueprint does not introduce filenames, extensions, schema bodies, or later-owned directory contracts.

Sixth, the final "single atomic commit" belongs to the implementation workflow only if `implement-issue` is expected to commit in this repo. It should not be an acceptance criterion for the scaffold itself. The objective is a verified diff that `check-issue` can review; commit behavior is governed by the surrounding issue workflow.

Net: merge Claude's order swap, handoff-JSON requirement, required-input design step, all-package slug check, and auto-`test-verify` phase guard. Downgrade the exact scratch filenames, token list, confidence score, concrete deliverable paths, and commit instruction from hard contract to implementation guidance.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal usefully separates settled convergence from remaining implementation-contract choices. I agree with the concessions and several of the holds, but the synthesis should still be careful about turning helpful examples into brittle gates.

Accepted into synthesis:

1. **QA rule-pack side effect must be explicit.** Claude now accepts the Codex correction: `.claude/skills/test-audit-deliverable/libraries/rules/testing.md` is a legitimate possible `meta-create-skill` side effect. The implementation plan should name this path in the allowed diff, and require the appended rule-pack section to stay generic.

2. **Pre-work reads should include the deeper contract files.** Add `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`, `.claude/workspaces/global/blueprints/_template.md`, and `.claude/schemas/blueprint.schema.yaml` to the synthesized execution plan.

3. **Create skill before blueprint.** Both sides independently reached this. It should become the execution order.

4. **Check for unauthorized auto-added phases.** Claude is right that `meta-create-blueprint` may insert `test-verify` phases. The synthesis should require the final blueprint to have exactly the four planned phases and escalate if the meta-skill adds a fifth.

5. **All-package slug check and Bun precheck are cheap, useful gates.** Keep both.

6. **Do not hand-edit generated `workspace:` metadata.** Let the meta-skill output stand, run `bun run skills:scan --json`, and escalate if the generated scaffold fails the scan.

Remaining pushback:

1. **The leakage token list should remain a support tool, not the contract.** Claude's list catches obvious overreach, but it also includes words that are already allowed by the planning synthesis as artifact categories or plain scaffold vocabulary, especially `anchor`, `domain graph`, and related backlink nouns. The contract should be semantic: no vendor/API workflows, scoring rules, disavow logic, fixtures, data-study content, subroutine bodies, or backlink procedure instructions. A token scan can flag lines for inspection, but it should not force line deletion by itself.

2. **The default `process-steps` should make emptiness explicit.** Claude's invocation-ready steps still say "Execute setup phase", "Execute pull phase", and "Execute analysis phase." For a scaffold whose later issues install the real procedures, that wording risks teaching the generated skill to pretend those phases exist. Prefer Codex's stricter shape: load handoff, validate `scope`, record that no backlink procedure is installed for the requested scope yet, preserve the log/output contract, and stop rather than inventing audit data. This is still invocation-ready if written as five concrete steps; it just names the absence instead of implying execution.

3. **Do not require exact `Status: Exists, Confidence: High`.** The hard failure is a stale `Missing` result for `test-audit-backlink-portfolio`. Confidence is generated judgment from the meta-skill and may vary with neutral wording. The synthesis should require "not missing, references the existing skill, resolver-discoverable" rather than exact confidence text.

4. **Avoid literal placeholder paths in blueprint handoff inputs.** Claude's `seo/<artifact-id>/...` examples conflict with the meta-skill placeholder gate if they leak into generated content. The implementation plan should either use a real non-placeholder category path accepted by the schema or keep `deliverable-path` wording at the handoff-input guidance level and verify that the produced blueprint does not encode later-owned filenames, schema bodies, or directory contracts.

5. **Folder normalization should target peer-shape parity, not redundant markers.** Planning says three `.gitkeep` files because the expected default gap is `docs/`, `libraries/`, and `subroutines/`. If `meta-create-skill` unexpectedly creates a non-empty `libraries/` folder, adding `libraries/.gitkeep` is unnecessary churn. The synthesized rule should be: ensure those three top-level folders exist and are tracked; use `.gitkeep` only for folders that are otherwise empty. In the expected default case, that still means three `.gitkeep` files.

6. **Commit behavior should stay outside the implementation contract.** The issue's implementation plan should end at a verified diff ready for `check-issue`; any atomic commit requirement belongs to the surrounding runner/workflow, not this scaffold's acceptance criteria.

Net second-round position: synthesize the execution plan as skill-first, handoff-JSON-driven, and verification-heavy. Make the hard gates structural and observable: exact four phases, no stale missing-skill gap, no backlink procedure content, allowed QA rule-pack append accounted for, resolver discovery works, skill scan passes, and diff scope is explained. Keep Claude's token list, scratch filenames, confidence string, placeholder paths, and commit language as implementation aids rather than acceptance rules.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-04-29: Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, and live repo evidence. `implementation/claude.md` was not read.
- 2026-04-29: Codex rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
- 2026-04-29: Codex second-round implementation rebuttal written after explicit user request for rebuttal of the rebuttal; Claude's rebuttal addendum was read for this deeper debate pass.
