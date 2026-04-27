# Position

Codex's implementation position is that the current `implementation/plan.md` is not specific enough to execute safely on its own. It has the right broad sequence, but the synthesized `planning/plan.md` is the real contract for implementation. The implementation brief should be rewritten during synthesis so it inherits the planning decision's concrete obligations instead of the older generic scaffold.

The live repo evidence still matches the planning findings:

```text
.claude/skills/design-create-mockup/SKILL.md       667 lines
.claude/skills/design-create-components/SKILL.md   769 lines
.claude/skills/dev-build-astro/SKILL.md            290 lines
scanner HARD_THRESHOLD                             500 lines
```

Both target skills still contain singular `subroutine` residue and no-target HALT behavior. `design-create-mockup` also still has `subroutine_inputs:`, four `default_load: true` libraries, `context_loading.mode: legacy_full`, orchestration prose in `SKILL.md`, and a long `## Validation Checklist`. `design-create-components` still has singular variant syntax, `INVALID_HANDOFF: subroutine required`, and a long `## Validation Checklist`.

Implementation should therefore be treated as a preservation migration with mechanical gates:

```text
capture scanner inventory
  -> migrate mockup
  -> pass mockup checkpoint
  -> migrate components
  -> pass cross-skill verification
  -> update tracker atomically
```

The key invariant is not simply "make SKILL.md smaller." The key invariant is that every moved procedure, HALT reason, BLOCKING gate, output contract, library-loading rule, and Direct Mode route still exists in a better-shaped location after the migration.

# Recommended Direction

Use the synthesized planning brief as the source of truth and upgrade `implementation/plan.md` around five execution workstreams.

1. **Inventory first, with scanner output as the closed residue list.**

Run `bun run skills:scan --json` before editing. Use its `singular_residue`, `legacy_shape`, `size`, and `exempt_via` findings for the two target skill trees as the cleanup inventory. Also build the four-column relocation table required by planning:

```text
Current obligation | Keep in SKILL.md | Move to subroutine/library/kit | Verification
```

This table should govern every move. It prevents "procedure deleted because it looked like prose" mistakes.

2. **Migrate `design-create-mockup` first and stop at the checkpoint.**

Mockup is the better first execution target because it has the harder Direct Mode decision and the existing `default_load: true` library contract. The migrated `SKILL.md` should match the proof-case shape: frontmatter, purpose, startup contract, subroutine catalog, dispatch/local planning links, universal rules, prohibited operations, final verification, and sources. The detailed homepage and page-mockup flows should move to phase subroutines.

Required mockup additions are:

- `subroutines/phases/whole-skill-homepage-variants.md`
- `subroutines/phases/whole-skill-page-mockups.md`

Use a validated existing phase route only if the relocation table proves it already has equivalent single-purpose mode selection. Otherwise create the two named phase files.

Do not touch components until mockup passes the checkpoint from the planning brief: scanner clean for mockup, line count at or below 500, no singular residue under the mockup tree, both Direct Mode phase routes advertised, both paper handoffs route correctly, and the four default-loaded libraries survive verbatim.

3. **Migrate `design-create-components` second.**

Components is larger but structurally simpler. The required whole-skill default is:

- `subroutines/phases/whole-skill-default.md`

Move the monolithic Step 0 through Step 9 procedure into that file, with exact output-contract language preserved for `_component-library.html`, `_component-map.json`, and `_component-notes.md`. Relocate taxonomy, Tailwind rule, naming convention, and aesthetics doctrine into skill-local `libraries/` or `kit/` files. Do not introduce a new framework-wide `_shared/design` abstraction in this issue.

4. **Preserve gates verbatim and assign owners with recorded rationale.**

The implementation plan should name default owner files, but the relocation table may override a default owner when the live procedure makes a different existing file a tighter fit. Every override needs a one-line rationale and a verification method.

Default owner examples from planning should be retained:

- mockup Per-Variant Validation -> `build/variant-builder.md` plus `finalize/variant-assembler.md`
- mockup Photo Path Resolution -> `build/variant-builder.md`
- mockup Photo Treatment Deliverable -> `finalize/variant-assembler.md`
- mockup Industry Research checks -> `prep/variant-planner.md` plus `research/industry-trends.md`
- component Tailwind Utility Gate -> `build/component-construction.md`
- component Content Shape Coverage Gate -> `build/component-construction.md` or `analysis/gap-analysis.md`
- component IA Navigation Coverage Gate -> `analysis/gap-analysis.md`
- component Image Variants Independence Test -> `build/component-construction.md`
- component Paragraph Census -> `validation/visual-validation.md`

The important part is literal preservation: gate names, HALT reason codes, BLOCKING wording, and schema/output terms should not be paraphrased away.

5. **Verify through scanner, typecheck, framework verification, and paper Direct Mode routes.**

The acceptance bar should be mechanical:

- both target `SKILL.md` files at or below 500 lines;
- both target skills report `size: ok`;
- both target skills report `exempt_via: null`;
- no `singular_residue` or `legacy_shape` findings under either target tree;
- mockup frontmatter preserves the four `default_load: true` libraries and `context_loading.mode: legacy_full`;
- Direct Mode omitted-target handoffs route to the advertised phase defaults;
- `bun run hooks:typecheck` passes;
- `bun run framework:verify` passes;
- `issues/skill-shape-migration/README.md` updates in the same change as skill edits.

# Risks

1. **The implementation brief is currently stale relative to planning synthesis.**

The biggest risk is that an implementer follows `implementation/plan.md` literally and misses the detailed planning contract. The fix is to synthesize implementation before execution, not to rely on the current generic checklist.

2. **Lossy relocation.**

Large design skills mix procedure, doctrine, validation, and examples. Moving text too aggressively can drop gates or alter output obligations. The relocation table and verbatim gate preservation are the mitigation.

3. **Mockup library-loading regression.**

The four existing mockup libraries are part of the skill's quality contract. They should remain `default_load: true` unless a separate context-loading issue has already changed that invariant.

4. **Direct Mode regression.**

The current no-target HALT behavior conflicts with the plural `handoff.subroutines` contract. Implementation must replace "subroutine required" behavior with local planning and whole-skill/default routing.

5. **Scope creep into shared doctrine or blueprint repairs.**

Issue 06 should migrate two skills. It may create skill-local libraries and audit blueprint references, but it should not become a framework-wide design-doctrine consolidation or a delayed issue 03 blueprint rewrite.

6. **Scanner/tracker mismatch.**

Changing skill files without updating `issues/skill-shape-migration/README.md`, or updating the tracker before scanner evidence supports it, will create false workflow state. The tracker should move only when both skills are actually migrated and verified.

# Simpler Alternative

The simpler alternative is not to split the issue anymore. Planning already resolved that fork: keep both skills in one issue but make the execution sequential with a hard mockup checkpoint.

The smallest safe simplification is to keep all relocated doctrine skill-local for now. Do not deduplicate design doctrine across skills unless an existing shared file is already in scope. That preserves the migration goal without creating new architecture.

# Checklist

- [ ] Rewrite or synthesize `implementation/plan.md` so it inherits the detailed `planning/plan.md` contract.
- [ ] Run `bun run skills:scan --json` before edits and save the two target skills' findings as the closed residue inventory.
- [ ] Build the four-column obligation relocation table for `design-create-mockup`.
- [ ] Inventory `.claude/skills/design-create-mockup/SKILL.md`, `kit/**`, `libraries/**`, and `subroutines/**`.
- [ ] Rewrite mockup `SKILL.md` to the proof-case shape.
- [ ] Preserve mockup `_schema_version`, `context_loading.mode`, and four `default_load: true` libraries.
- [ ] Convert mockup manifest and local docs from singular `subroutine` to plural `subroutines`; resolve `subroutine_inputs:`.
- [ ] Add or validate the two mockup whole-skill phase defaults.
- [ ] Move mockup procedures and gates verbatim to owner files.
- [ ] Run the mockup checkpoint and record evidence before touching components.
- [ ] Build the four-column obligation relocation table for `design-create-components`.
- [ ] Inventory `.claude/skills/design-create-components/SKILL.md`, `kit/**`, and `subroutines/**`.
- [ ] Rewrite components `SKILL.md` to the proof-case shape.
- [ ] Convert components manifest and local docs from singular `subroutine` to plural `subroutines`.
- [ ] Add `subroutines/phases/whole-skill-default.md` for components.
- [ ] Move component procedures, doctrine, output contracts, and gates verbatim to owner files.
- [ ] Verify both target `SKILL.md` files are at or below 500 lines.
- [ ] Run `bun run skills:scan --json` and confirm no target skill `size`, `legacy_shape`, or `singular_residue` findings and no `exempt_via`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.
- [ ] Audit blueprint and workflow references to both skills; fix only in-scope validation blockers and record out-of-scope findings.
- [ ] Update `issues/skill-shape-migration/README.md` in the same change as the verified skill migration.

## Rebuttal Addendum

Claude's implementation position is right on the main diagnosis: the current `implementation/plan.md` is a pre-synthesis stub and should be rewritten before execution. I also agree that the execution plan needs mechanics the planning brief did not spell out: baseline scanner capture, relocation tables, subroutine disposition, proof-case subroutine-body shape, manifest cleanup mechanics, and inspectable Direct Mode routing evidence.

The strongest additions from Claude's position are:

- capture `bun run skills:scan --json` as an implementation artifact before edits, so singular-residue cleanup has a closed baseline;
- resolve `design-create-mockup`'s non-contract `subroutine_inputs:` block by moving per-subroutine input requirements into the relevant subroutine bodies instead of expanding the manifest;
- record touched vs untouched subroutine schema disposition so mixed legacy/new subroutine bodies are visible instead of accidental;
- verify verbatim relocation mechanically, not by reviewer vibes;
- make the Direct Mode paper handoff evidence inspectable for `check-issue`.

I would adopt those ideas into synthesis, but with three scope and practicality corrections.

First, I would not require six commits or commit-message evidence as the implementation contract. The consult/implement workflow should define the file changes and verification evidence, not the exact commit topology. The user may want one commit, several commits, or no commit until merge. The plan should require durable artifacts under `implementation/` for baseline scanner output, relocation tables, subroutine disposition, blueprint findings, and Direct Mode handoff walks. Those artifacts are reviewable regardless of commit boundaries. If the implementer later commits in workstream-sized slices, good; if not, the contract is still verifiable from files and test output.

Second, I would not require `bun run framework:verify` before every workstream boundary. That command is valuable, but running it after every intermediate documentation/procedure move may create a slow loop without materially increasing confidence. A better balance is:

- after Workstream 0: run `bun run skills:scan --json` to capture baseline only;
- after mockup migration: run `bun run skills:scan --json` and `bun run hooks:typecheck`, then the mockup checkpoint;
- after components migration: run `bun run skills:scan --json` and `bun run hooks:typecheck`;
- at cross-skill verification: run full `bun run framework:verify`.

If a workstream touches scanner code, hook code, or shared workflow contracts, then full framework verification should run immediately. This issue is expected to edit skill trees and tracker files, so the full suite belongs at the integrated verification gate unless implementation evidence shows otherwise.

Third, I would soften the edit-order rule. Claude proposes "subroutine bodies first, then SKILL.md, then manifest" as a fixed order. That is a useful default, but it should not become a hard invariant because frontmatter, catalog rows, and moved procedure text often need to be shaped together to keep references coherent. The implementation plan should require a final state and intermediate checks, not a brittle micro-order. A safer wording is: create or update target owner files before relying on them from the slim `SKILL.md`; keep the manifest cleanup in the same skill workstream; validate catalog paths and manifest schema before the workstream is considered complete.

I also disagree with upgrading every touched existing subroutine to the proof-case schema as an unconditional requirement. It is reasonable for new `phases/whole-skill-*` files to match the proof-case phase schema. For existing subroutines, this issue should only normalize frontmatter when the touched section would otherwise conflict with the skill-shape contract or scanner. If gate relocation can be done without changing frontmatter, forcing schema upgrades broadens the diff and increases review noise. Claude's "touched vs untouched disposition" artifact is the right control; it should inform whether a schema upgrade is necessary, not mandate upgrades for all touched files.

On verbatim relocation, I agree with the goal but would avoid line-range-dependent `git show HEAD | sed -n` as a required method. Line numbers drift quickly during a long migration. The implementation plan should require the relocation table to record stable source anchors: heading name, first distinctive sentence, destination file, and verification result. `grep -F` against the destination is fine, but exact line extraction should be optional. The invariant is literal preservation of gate/procedure language, not a specific shell recipe.

On artifacts, I prefer keeping them under the issue implementation folder and not planning their manual deletion inside the implementation brief. The merge workflow owns issue-folder cleanup. If the issue folder disappears at merge, these artifacts go with it. Adding a post-migration deletion checklist inside issue 06 risks removing the review evidence before `check-issue` can use it.

Net: Claude wins on operational evidence and artifactization. Codex should hold the line on not over-prescribing commits, not running full framework verification at every minor boundary by default, not forcing unnecessary schema upgrades, and keeping the execution contract independent of git-message conventions. The synthesized implementation plan should combine Claude's evidence artifacts with Codex's lower-friction mechanical gates.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal resolves most of the practical disagreement. I agree with the refined synthesis direction: the implementation plan should be more operational than Codex's first pass, but less prescriptive than Claude's first six-commit, every-boundary-full-verify version. The remaining synthesis task is to state which mechanics are binding and which are preferred tactics.

I agree the implementation brief should adopt Claude's strongest concrete decisions:

- use "preservation migration with mechanical gates" as the framing;
- promote `INVALID_HANDOFF: subroutine required` to a top-level Direct Mode regression target;
- name output-file contracts as preservation targets, including `_component-library.html`, `_component-map.json`, `_component-notes.md`, and the mockup output artifacts discovered from the legacy skill;
- resolve `design-create-mockup`'s `subroutine_inputs:` block by relocating per-subroutine input requirements into subroutine bodies rather than bloating `variants:`;
- use a stable pre-implementation snapshot for verbatim checks instead of relying on moving `HEAD`;
- create inspectable implementation artifacts for the scanner baseline, relocation tables, subroutine disposition, and blueprint audit.

The point I would still narrow is commit policy. Claude's refined four-commit model is a reasonable implementation tactic, but I would not make exact commit count part of the execution contract. The durable contract should be: workstream evidence must be separable, reviewable, and tied to verification results before the next workstream begins. If the implementer can produce that evidence through four commits, good. If the implementer produces it through staged files and artifacts before a later commit, the issue should still be checkable. The synthesis should say "preferred commit grouping" rather than "required commit count."

I would also keep full `framework:verify` as the integrated gate unless implementation touches hooks, scanner code, workflow contracts, or shared boilerplate. Claude's rebuttal still leans toward per-commit framework verification. Scanner plus `hooks:typecheck` are the right repeated lightweight gates for skill-tree edits; full `framework:verify` is mandatory at cross-skill verification and optional earlier when a workstream changes framework code or when scanner/typecheck results suggest broader risk.

On edit order, Claude's subroutine-bodies-first rule is a good default and should be named as such. I would not word it as an invariant. The enforceable rule should be: no `SKILL.md` catalog may reference a missing subroutine path at a verification boundary, and manifest validation must run after the plural rewrite. That preserves Claude's safety goal without tying the implementer to a brittle micro-order during a large text migration.

On subroutine schema, I now agree the new `phases/whole-skill-*` files should use the proof-case `dev-build-astro/subroutines/phases/whole-skill-default.md` body schema. For pre-existing touched subroutines, the implementation plan should require a disposition decision per file: upgrade only when the touched content or scanner contract needs it; otherwise record "legacy schema retained" with rationale. That gives checkers a complete map without making schema normalization an accidental second migration.

On verbatim relocation, Claude's stable pre-implementation snapshot refinement is important. The synthesis should require a snapshot reference captured in Workstream 0, then source anchors in the relocation tables: legacy heading, first distinctive sentence, destination file, verification command/result. The exact command can be `grep -F`, but the contract is the recorded literal match against the destination file, not a specific line-range recipe.

Finally, I would keep Direct Mode route evidence as an artifact instead of relying only on commit messages. Claude's rebuttal suggests commit-message-body is enough; I think `implementation/direct-mode-handoff-walk.md` is easier for `check-issue` to inspect and survives rebases, squashes, or nonstandard commit flow while the issue folder exists. The file can be short: three sections, each with inputs, matched `use when`, selected subroutine, and rationale. The merge workflow can clean it with the issue folder later.

Net: Claude wins on execution mechanics, named artifact paths, stable snapshot verification, and `subroutine_inputs:` relocation. Codex should still win on making commit count preferred rather than required, keeping repeated full framework verification conditional until the integrated gate, making edit order a default rather than a brittle invariant, and preserving Direct Mode evidence in an issue artifact instead of a commit-message dependency. No user-choice fork remains.

## Addendum Log

- 2026-04-27: Added Codex implementation rebuttal-of-rebuttal after the user explicitly requested a deeper rebuttal loop. Accepted Claude's refined mechanics while keeping commit count, repeated full verification, edit order, and Direct Mode evidence format practical for synthesis.
- 2026-04-27: Added Codex implementation rebuttal against Claude's independent position. Accepted the artifact/evidence mechanics while narrowing commit topology, repeated full verification, and touched-subroutine schema-upgrade requirements.
- 2026-04-27: Rewritten as Codex's independent implementation position from `implementation/plan.md`, sibling `planning/plan.md`, and live repo context. `implementation/claude.md` was not read.
