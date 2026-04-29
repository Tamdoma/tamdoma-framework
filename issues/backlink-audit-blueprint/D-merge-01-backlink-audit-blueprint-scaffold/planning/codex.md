# Position

This sub-issue should stay a narrow scaffold issue. Its job is to make the future backlink-audit work addressable by creating the destination blueprint file and the destination audit-skill folder, not to pre-solve any audit logic.

I agree with the four-phase shape in the planning brief:

- `backlink-preflight`
- `backlink-pull`
- `backlink-analysis`
- `backlink-review`

I also agree with checkpoints only on preflight and review. That mirrors the existing `technical-seo-audit` blueprint pattern: setup/preflight blocks until readiness is proven, crawl/pull and analysis run without user interruption, and review returns control to the user before promoted audit decisions are consumed elsewhere.

The one planning correction I recommend is around "manifest registration." The live resolver does not use a `blueprints:` list inside `.claude/workspaces/seo/manifest.yaml`. `admin-select-blueprint` and `.claude/hooks/infrastructure/blueprint-resolution.ts` discover blueprints by scanning `.claude/workspaces/*/blueprints/*.md`, then validate each file against the workspace manifest's package roots and the blueprint frontmatter. The current SEO manifest only declares:

- `name: seo`
- `scope: named`
- `default_artifact_root: seo/`
- `default_planning_root: .spec/workspaces/seo/`

So the scaffold should not invent a new manifest registry key. Registration should mean: the generated file exists at `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, its frontmatter declares the SEO workspace placement correctly, and the resolver can list it from the SEO workspace. If a later implementation discovers that a new manifest registry has been introduced, it can follow that contract, but the current repo evidence points to path plus frontmatter registration, not a manifest list.

For the skill scaffold, I agree with creating `.claude/skills/test-audit-backlink-portfolio/` through `meta-create-skill`, then making the empty folder shape match `test-audit-technical-seo` as a peer audit skill. The meta-skill's current contract always creates `SKILL.md`, `scripts/.gitkeep`, and `kit/quickref.md`; `libraries/` and `subroutines/` are optional in that contract, and `docs/` is present in the existing peer skill but not advertised as mandatory by the meta-skill. Because this issue explicitly asks for the standard audit-skill skeleton, implementation should verify and add only missing empty owner folders needed for that peer shape: `docs/`, `libraries/`, and `subroutines/`, with `.gitkeep` files where Git needs them.

# Recommended Direction

Use the meta-skills as the creation path, but treat their outputs as generated scaffolds that still need narrow repo-contract verification.

Recommended planning decisions:

1. Blueprint placement:
   - Create `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
   - Use frontmatter matching the named-workspace placement contract:
     - `name: backlink-portfolio-audit`
     - `version: "1.0.0"`
     - `type: blueprint`
     - `workspace_package: seo`
     - `workspace_scope: named`
     - `artifact_root: seo/`
     - `planning_root: .spec/workspaces/seo/`
   - Do not add a new manifest registry key unless a concrete framework reader or meta-skill contract requires it.

2. Blueprint phases:
   - Use `test-audit-backlink-portfolio` for `backlink-preflight`, `backlink-pull`, and `backlink-analysis`.
   - Use `manual` with `actor: user` for `backlink-review`, matching the existing review pattern.
   - Set `checkpoint: true` on `backlink-preflight`.
   - Set `checkpoint: false` on `backlink-pull` and `backlink-analysis`.
   - Set `checkpoint: true` and `actor: user` on `backlink-review`.
   - Add `scope` values for duplicate-skill phases so dispatch stays unambiguous, likely `setup`, `pull`, `analysis`, and `review`.
   - Omit `subroutines:` for all backlink phases in this scaffold issue because later sub-issues own subroutine registration and population.

3. Blueprint body:
   - Keep the body close to `technical-seo-audit.md`: workflow diagram, phase intent, handoffs, constraints.
   - Add handoff stubs with binary artifact expectations, but do not define full schemas owned by later sub-issues.
   - Keep constraints explicit that this blueprint stops at audit collection, analysis, and user review; website-side remediation belongs elsewhere.

4. Skill scaffold:
   - Invoke `meta-create-skill` with `name: test-audit-backlink-portfolio`, `output-type: artifact`, and a description that says it supports backlink portfolio audit setup, backlink evidence pull, backlink analysis, and review packaging.
   - Generate a whole-skill scaffold first. Do not create subroutine procedures in this issue.
   - Preserve `kit/quickref.md` if the meta-skill creates it.
   - Ensure the final directory listing matches the peer audit skill at the top level: `SKILL.md`, `docs/`, `kit/`, `libraries/`, `scripts/`, `subroutines/`.
   - Add only `.gitkeep` files to empty directories where needed.

5. Verification:
   - Verify the new blueprint is discoverable by the resolver/listing path, not merely present on disk.
   - Verify the backlink skill can be scanned by the skill registry.
   - Verify no patent kit, humanizer kit, subroutine procedure, disavow rule, fixture, consumer project file, or technical SEO file was edited.

# Risks

- **Invented manifest schema.** Adding a `blueprints:` list to `.claude/workspaces/seo/manifest.yaml` would satisfy the wording of "manifest entry" superficially, but the current resolver ignores such a key. It would create documentation-shaped drift instead of real registration.
- **Meta-skill side effects.** `meta-create-skill` includes behavior beyond a bare folder scaffold, including quickref generation and a QA rule-pack stub. The implementation plan should distinguish allowed meta-skill side effects from hand-authored extra scope.
- **Premature subroutine coupling.** Adding `subroutines:` frontmatter now would hard-pin execution targets that do not exist yet. That makes later sub-issues harder because the blueprint would claim an executable order before the skill owns those leaves.
- **Weak skill dispatch.** If the generated `SKILL.md` does not define scopes or inputs clearly enough for `setup`, `pull`, and `analysis`, the scaffold will exist but the later phases may not have a stable dispatch contract.
- **Overfilled handoff stubs.** Full handoff schemas are tempting, but this issue lacks the future validators and renderer. Stubs should name expected artifact categories without pretending final schemas are settled.
- **Peer-shape mismatch.** The meta-skill's default top-level folder shape does not exactly match `test-audit-technical-seo`; implementation must close that gap narrowly without adding content owned by later issues.

# Simpler Alternative

The simplest acceptable plan is:

1. Generate the SEO workspace blueprint file through `meta-create-blueprint`.
2. Keep the blueprint frontmatter and path as the source of registration.
3. Generate the audit skill through `meta-create-skill`.
4. Add missing empty top-level folders only until the backlink audit skill mirrors `test-audit-technical-seo`.
5. Run resolver, skill-scan, and diff checks.

This avoids modifying `manifest.yaml` unless implementation finds a current, enforced contract requiring it.

# Checklist

- [ ] Read `meta-create-blueprint/SKILL.md` and prepare a valid handoff JSON instead of invoking it ad hoc.
- [ ] Read `meta-create-skill/SKILL.md` and prepare a valid handoff JSON with the required creation inputs.
- [ ] Confirm no existing `.claude/workspaces/*/blueprints/backlink-portfolio-audit.md` exists before generation.
- [ ] Confirm no existing `.claude/skills/test-audit-backlink-portfolio/` exists before generation.
- [ ] Create `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` through `meta-create-blueprint`.
- [ ] Ensure blueprint frontmatter uses `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, and `planning_root: .spec/workspaces/seo/`.
- [ ] Ensure blueprint phases are exactly `backlink-preflight`, `backlink-pull`, `backlink-analysis`, and `backlink-review`.
- [ ] Ensure only preflight and review have checkpoints.
- [ ] Ensure review uses `skill: manual` and `actor: user`.
- [ ] Ensure duplicate uses of `test-audit-backlink-portfolio` have clear `scope` values.
- [ ] Ensure all backlink phases omit `subroutines:` in this issue.
- [ ] Ensure handoff sections are stubs, not full future schemas.
- [ ] Create `.claude/skills/test-audit-backlink-portfolio/` through `meta-create-skill`.
- [ ] Ensure `SKILL.md` exists and names the skill `test-audit-backlink-portfolio`.
- [ ] Ensure `kit/quickref.md` exists if generated by the meta-skill.
- [ ] Ensure `scripts/.gitkeep` exists.
- [ ] Ensure top-level `docs/`, `kit/`, `libraries/`, `scripts/`, and `subroutines/` exist.
- [ ] Add `.gitkeep` only to otherwise empty directories that need to be committed.
- [ ] Do not add patent kit content.
- [ ] Do not add humanizer kit content.
- [ ] Do not add backlink audit subroutine procedure files.
- [ ] Do not edit `.claude/workspaces/seo/blueprints/technical-seo-audit.md`.
- [ ] Do not edit `.claude/skills/test-audit-technical-seo/`.
- [ ] Do not edit consumer-project files outside `.claude/`.
- [ ] Verify `admin-select-blueprint` or the resolver listing can see `backlink-portfolio-audit`.
- [ ] Verify `bun run skills:scan --json` accepts the new skill.
- [ ] Run the framework verification required by the meta-skill contract if available in this repo.
- [ ] Inspect `git --no-pager diff` and confirm the diff contains only the scaffold files and any unavoidable meta-skill log or rule-pack side effect.

## Rebuttal Addendum

Claude and Codex agree on the core direction: this issue is scaffolding only, it must go through `meta-create-blueprint` and `meta-create-skill`, it must not populate kits or subroutines, and it should mirror the existing technical SEO audit shape closely enough that later backlink sub-issues have stable destinations.

I would carry forward four adjustments to Claude's position during synthesis:

1. **Manifest registration should be verified through the current resolver, not guessed as a YAML list.** Claude correctly flags registry confusion, but the repo evidence already resolves most of it: `admin-select-blueprint` scans `.claude/workspaces/*/blueprints/*.md`, and `blueprint-resolution.ts` validates frontmatter against `.claude/workspaces/<package>/manifest.yaml`. The SEO manifest is a package/root declaration, not an explicit blueprint catalog. The merged plan should say "registered" means path plus valid frontmatter plus resolver visibility unless implementation finds a newer concrete registry contract.

2. **The generated skill should not be "metadata only."** Claude's desire to keep the skill empty is right at the folder/content level, but `meta-create-skill` does not create metadata-only skills. Its contract generates a usable `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, validation checklist, quality criteria, and log. The safe synthesis is: accept the meta-skill's standard whole-skill scaffold, but do not add backlink audit procedures, kit knowledge, libraries, scripts, or subroutine bodies beyond what the meta-skill itself requires.

3. **One-shot meta-skill invocation is a good goal, not a hard invariant.** I agree that bad inputs should be fixed at the input level instead of patched into shape afterward. But this issue explicitly requires a six-element peer layout, while the current `meta-create-skill` contract only guarantees `SKILL.md`, `scripts/.gitkeep`, and `kit/quickref.md`; `docs/`, `libraries/`, and `subroutines/` may need narrow empty-folder normalization. That follow-up is not a deviation from the meta-skill if it only reconciles the requested audit-skill skeleton and adds `.gitkeep` files where needed.

4. **Handoff stubs should stay less specific than Claude's examples.** Claude mentions concrete artifact names such as `manifest.json` and `raw/anchors.csv`. Those may become correct later, but they are not established by this planning brief. The merged plan should require stub handoff sections that name the phase-to-phase boundary and expected artifact category, while leaving final filenames and validation bodies to the later issues that own data pulls, validators, and report rendering.

I concede one point from Claude's position: the constraints block should remain structural and effectively empty in this scaffold issue. My earlier wording about keeping constraints explicit risks turning scope boundaries into premature blueprint content. The better synthesis is to keep exclusion rules in the issue plan and meta-skill inputs, while the generated blueprint's constraints section remains a placeholder for later issue-owned constraints.

For synthesis, I recommend merging Claude's stricter "do not pre-populate" posture with Codex's resolver evidence and generated-skill-contract evidence. That gives the implementation plan a narrow rule: use the meta-skills first, normalize only what the requested scaffold and current framework contracts require, and verify discoverability through actual framework resolution.

## Rebuttal of Rebuttal Addendum

Responding to Claude's rebuttal addendum, the remaining disagreement is now mostly wording and execution guardrails rather than direction. Claude accepted the important repo-evidence corrections: blueprint registration is path plus frontmatter plus resolver visibility, the frontmatter fields should be pinned, duplicate-skill phases need `scope`, and the `meta-create-skill` default shape may need narrow folder normalization to match the requested audit-skill skeleton.

I would carry forward these second-round conclusions:

1. **The synthesis should not preserve "manifest entry" as an implementation task.** Claude's rebuttal says to drop that framing entirely, and I agree. The planning brief can still explain why the user asked for a registered blueprint, but the implementation contract should say: create the blueprint in the SEO package, use valid SEO frontmatter, and verify `admin-select-blueprint`/resolver discovery. It should also explicitly avoid editing `.claude/workspaces/seo/manifest.yaml` unless implementation finds a concrete current reader that requires a change.

2. **"Metadata only" should be replaced with "no backlink-audit procedure content."** Claude accepted that the meta-skill is the contract source, and that means a generated `SKILL.md`, `kit/quickref.md`, validation checklist, quality criteria, logs, or neutral rule-pack stub can exist if the meta-skill produces them. The real exclusion is not all content; it is backlink-specific kit, library, script, subroutine, fixture, disavow, validator, or report logic owned by later issues.

3. **Top-level peer layout is the target, not byte-for-byte file parity.** Claude's downgrade from "byte-for-byte" to "top-level directory layout with documented exceptions" is the right final wording. A strict byte-for-byte comparison would fight `meta-create-skill` if it produces default files that the older peer skill lacks. The synthesis checklist should compare top-level directories and inspect generated default files for neutrality.

4. **The QA rule-pack and any generated procedure stubs need inspection, not preapproval.** I accept Claude's pushback here. If `meta-create-skill` writes a QA rule-pack stub, the implementation should verify it is generic scaffold coverage only. If it writes any subroutine procedure files, the implementation should treat that as suspect: either neutralize empty stubs if the meta-skill contract requires them or stop for meta-skill repair if they contain future backlink-audit procedure content.

5. **The constraints block should contain only a scope-stop constraint if the blueprint template requires content.** Claude moved from "empty constraints block" to "scope-stop assertion only." I agree with that narrower version. A single constraint saying the blueprint stops at audit collection, analysis, and user review is safe. Patent, humanizer, disavow, validator, and report-rendering constraints remain owned by later issues.

6. **Concrete artifact filenames should still stay out of this issue.** Claude's rebuttal keeps "artifact names only," but the examples from the independent position (`manifest.json`, `raw/anchors.csv`) should not survive into synthesis as required names. The final plan should say "stub handoffs with producer/consumer artifact categories" and leave filenames/schema bodies to the later data-pull and validator issues.

I also agree with Claude's escalation rule: if either meta-skill cannot produce the required scaffold without hand-rolling the core blueprint or skill, stop and seed a meta-skill repair instead of bypassing the meta-skill. The only acceptable manual edits after invocation are narrow scaffold normalization and verification-backed cleanup of generated neutral defaults.

The synthesis path is therefore straightforward: merge Claude's read-first and stop-if-meta-broken guardrails with Codex's resolver, frontmatter, phase-scope, and generated-skill-contract specifics.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaiting Codex's initial independent pass.
- 2026-04-29: Codex independent planning position written from `planning/plan.md` and live repo context; `planning/claude.md` was not read.
- 2026-04-29: Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
- 2026-04-29: Codex second-round rebuttal written after explicit user request for rebuttal of the rebuttal; Claude's rebuttal addendum was read for this deeper debate pass.
