# Position

Codex recommends treating the current `implementation/plan.md` as a stale placeholder, not as an executable contract. It still names the now-rejected canonical author-time source, install/materialization script, parity verifier, generated-runtime header, and install-time Tamdoma anchor bake. The synthesized planning brief explicitly locks the opposite posture: four independently authored runtime SKILL.md files, no install script, no parity check, no generated header, and manual four-way skill maintenance by operator choice.

That drift must be corrected during implementation synthesis before any implementation agent edits the installed runtime skills. The execution contract should become a four-runtime skill-text refactor plus narrowly scoped deterministic helper scripts, fixtures, and support-file cleanup. It should not resurrect Workstreams A/B under different names.

The four edited SKILL.md files live in home-directory global user-skill installs, outside the framework-native `.claude/skills/` registry. That means the existing `skills:scan` lane cannot be assumed to verify them automatically; per-file acceptance checks need to be explicit in the implementation plan, while any repo-owned helper scripts and fixtures can use normal framework verification lanes (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

I did not read `implementation/claude.md` for this pass.

# Recommended Direction

1. **Rewrite the implementation brief before execution.**
   - Remove inherited canonical-source/install/parity/generated-header language from `implementation/plan.md`.
   - Restate the actual implementation scope from `planning/plan.md`: four installed SKILL.md files, four installed support trees, optional repo-owned helper scripts and fixtures, no merge outcome change.
   - Keep the operator override visible so a later implementer does not accidentally rebuild the rejected DRY stack.

2. **Hold skill-body edits behind the remediation dependency.**
   - Confirm `merge-audit-remediation` has landed or has an operator-signed deferral before Workstream C reshapes the merge skill body.
   - Until then, implementation planning may design scripts and fixtures, but it should not rewrite the sections that overlap cleanup-commit ordering, reference-index remediation wording, or conflict-handling phrasing.

3. **Place new deterministic docs helpers in the framework repo, not inside four runtime copies.**
   - Add `.claude/workflow/scripts/audit-reference-index-drift.ts`.
   - Add `.claude/workflow/scripts/classify-merge-for-docs-review.ts`.
   - Add small fixtures under `.claude/workflow/fixtures/merge-issue/`.
   - Wire the repo-owned helper verification into `framework:verify` if these scripts are added. Framework verification fixtures should live under tracked framework surfaces rather than under mutable `issues/` artifacts (`.claude/docs/framework-overview.md`, `.claude/docs/validation.md`).

4. **Keep existing operational merge helpers only when the SKILL.md body invokes them by name.**
   - Remove `clean-temp-done.ts` and `rename-temp-done.ts` from all four runtime trees.
   - Remove `kits/quickref.md` from all four runtime trees unless implementation converts it into a named, consumed reference artifact. I recommend removal because it currently duplicates command flow and can drift silently.
   - Keep `resolve-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`, `list-stale-worktrees.ts`, and `delete-branch.ts` only after each receives an explicit invocation clause, explicit inputs, and deterministic output expectations.
   - Tighten kept scripts where needed: `resolve-worktree.ts` should not rely on no-argument listing behavior for the merge flow; `auto-commit-if-dirty.ts` must use the pinned finalize message; `merge-branch.ts` must use pre-merge ancestry probing rather than post-hoc FF inference.

5. **Refactor the runtime SKILL.md files as text contracts, not generated artifacts.**
   - Apply the same accepted rule set to all four files by hand: `.claude` base, `.codex` base, `.claude` Tamdoma variant, `.codex` Tamdoma variant.
   - Collapse push, broadcast, no-prompt, and final-report pins to one authoritative location per file.
   - Put the happy path first and move edge recipes, docs/index review, stale cleanup, support resources, and failure detail into a labelled tail.
   - Remove base-skill phrasing that assumes the Tamdoma variant is loaded into it at runtime.
   - Remove the Tamdoma variant's broken `## Locked Text Fragments` / forbidden-term pointer.
   - Keep the Tamdoma framework-anchor behavior in the variant files, with inline framework grounding language preserved because the variant's role is framework-specific (`.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

6. **Make acceptance mechanical where the operator override still allows it.**
   - Verify each runtime SKILL.md independently for happy-path budget, one-pin-per-rule counts, dead-reference removal, edge-recipe presence, and clean final-output shape.
   - Do not use byte-identical parity as an acceptance criterion. The operator explicitly accepted manual four-file sync instead of a parity gate.
   - Use deterministic script fixtures for the repo-owned helpers and keep LLM judgement limited to script-reported ambiguous rows. The framework's verification posture favors deterministic gates over soft guidance (`.claude/docs/validation.md`, `.claude/skills/_principles/principles-meta.md`).

# Risks

1. **High - stale implementation brief could reintroduce rejected scope.** The placeholder still describes canonical source/install/parity work. If implementation starts there, it will violate the planning synthesis.

2. **High - sibling remediation can invalidate skill-text edits.** Workstream C touches the same merge-skill clauses that `merge-audit-remediation` is expected to correct first. Rebase after remediation or get an explicit deferral.

3. **Medium - repo-owned helper scripts can accidentally become a global-skill dependency.** Keep them scoped to framework docs/index review clauses and name their repo-root precondition. Do not make the base merge path depend on framework-only scripts unless the current repo surface is explicitly a Tamdoma framework checkout.

4. **Medium - manual four-file editing drift is now an accepted maintenance cost.** Mitigate with an implementation checklist matrix and per-file mechanical checks, not a hidden parity system.

5. **Medium - support-script retention can preserve stale behavior.** The five surviving scripts should be rewritten or removed according to their real invocation sites, not kept merely because `kits/quickref.md` lists them.

# Simpler Alternative

The simplest acceptable alternative is a text-only implementation: reshape the four SKILL.md files, remove the dead scripts and quickref, add the eight recipes, and skip the two new deterministic helper scripts plus repo fixtures.

I do not recommend that path because the planning synthesis kept the deterministic helper/script boundary as a core decision. It would leave the docs/index review and merge-classification judgements in prose, exactly where the issue says the previous skill burned operator time.

# Checklist

- Implementation synthesis first:
  - [ ] Rewrite `implementation/plan.md` so it matches the operator-overridden planning synthesis.
  - [ ] Remove canonical-source, install-script, parity, generated-header, and install-time anchor-bake deliverables from implementation scope.
  - [ ] Preserve the open implementation decisions that still matter: helper-script placement, fixture placement, support-script triage, remediation ordering.

- Dependency and preflight:
  - [ ] Confirm `merge-audit-remediation` has landed or record an explicit operator deferral before skill-body Workstream C begins.
  - [ ] Snapshot current line counts, byte counts, and key rule occurrences for all four runtime SKILL.md files.
  - [ ] Snapshot current support-file inventories for all four runtime trees.

- Repo-owned deterministic helpers:
  - [ ] Add `.claude/workflow/scripts/audit-reference-index-drift.ts` with deterministic JSON output and fixture coverage.
  - [ ] Add `.claude/workflow/scripts/classify-merge-for-docs-review.ts` with deterministic JSON output and fixture coverage.
  - [ ] Add `.claude/workflow/fixtures/merge-issue/spawn-lane-mandate.transcript.md`.
  - [ ] Add bounded synthetic fixtures for clean FF, reference-index ambiguity, and conflict/stop behavior.
  - [ ] Wire the helper fixture checks into `framework:verify` if the scripts land under `.claude/workflow/scripts/`.

- Runtime support cleanup:
  - [ ] Delete `clean-temp-done.ts` from all four runtime trees.
  - [ ] Delete `rename-temp-done.ts` from all four runtime trees.
  - [ ] Delete `kits/quickref.md` from all four runtime trees unless a named workflow clause consumes it.
  - [ ] Keep or rewrite each of the five surviving scripts only with a named SKILL.md invocation, explicit inputs, and deterministic output.

- Runtime SKILL.md reshape:
  - [ ] Rewrite the base happy path fast-path-first.
  - [ ] Collapse push policy to one pin.
  - [ ] Collapse broadcast policy to one pin.
  - [ ] Collapse no-prompt policy to one pin.
  - [ ] Collapse final-output guidance to a short happy-path report plus fuller failure report.
  - [ ] Add the D1-D8 edge-case tail recipes, with D6 as stderr filtering and D5 deferred to remediation semantics.
  - [ ] Remove the base file's variant-only `Anchor Capture Format` dependency.
  - [ ] Repair the Tamdoma variant's broken forbidden-term cross-reference.
  - [ ] Update the Tamdoma variant frontmatter so inherited push, broadcast, and cleanup behavior is visible to a reader of that file alone.

- Verification:
  - [ ] Run the new helper fixture checks.
  - [ ] Run `bun run framework:verify` if package wiring changes.
  - [ ] Verify every runtime SKILL.md file independently satisfies the happy-path line/byte budget.
  - [ ] Verify every runtime SKILL.md file has exactly one push pin, one broadcast pin, one no-prompt pin, and one final-report pin.
  - [ ] Verify removed support files are absent from all four trees.
  - [ ] Verify no runtime SKILL.md references removed files or broken headings.

## Rebuttal Addendum

I agree with Claude on the core implementation posture: the placeholder `implementation/plan.md` must be rewritten before execution; helper-script and fixture placement should be closed during synthesis; the operator override still forbids canonical source, install/materialization, generated headers, and parity gates; and `merge-audit-remediation` remains the hard ordering dependency before the skill-body reshape.

I also agree that the two new deterministic helpers fit better under the framework repo than under four duplicated global user-skill folders. `.claude/workflow/scripts/` is the existing workflow-helper surface, while the four runtime skill folders are outside the framework-native `.claude/skills/` registry and cannot be treated as normal `framework:verify` inputs (`.claude/docs/framework-overview.md`, `.claude/docs/validation.md`). A new `.claude/workflow/fixtures/merge-issue/` folder is acceptable if synthesis records the absence of an existing workflow-fixture primitive; it is still a smaller new surface than 4-way duplicated transcript fixtures in `kits/`.

My pushback is on scope and failure semantics:

1. **Do not encode an eight-PR policy into the execution contract.** The implementation plan should describe ordered workstreams, dependencies, target files, and verification. It should not require one PR per phase unless the operator explicitly asks for PR choreography. That process choice is heavier than the issue requires and can be collapsed without weakening the contract.

2. **Do not add a silent no-op guard for framework-only scripts.** Claude's proposed `test -f .claude/workflow/scripts/<name>.ts` no-op pattern is too success-shaped. The Tamdoma variant already has an activation/fallback model: when framework markers are absent, it defers; when markers are present, framework grounding and reference-index audit are mandatory. In a framework checkout, a missing helper script should fail the verification path or route the issue back; it should not exit 0 and let the merge continue as if the audit ran (`.claude/docs/reference-index.md`, `.claude/docs/validation.md`). For non-framework contexts, keep framework-helper invocation out of the base path instead of teaching the base skill a framework-specific no-op.

3. **Do not promote the transcript fixture into a broad replay harness by default.** Planning accepted a transcript fixture, bounded synthetic fixtures, and a replay contract. It also says no broad replay harness. A new `.claude/workflow/scripts/replay-merge-fixtures.ts` plus package lanes plus `framework:verify` wiring is a third script and a new long-lived verifier, not merely fixture placement. Synthesis should keep the fixture contract data-first and add only narrowly targeted verification if implementation can prove the checker is small, deterministic, and limited to the named acceptance claims (`.claude/docs/validation.md`, `.claude/skills/_principles/principles-meta.md`).

4. **Do not accept Claude's draft D-recipes as literal implementation text.** Several examples need hardening before they belong in a merge skill: `grep -v ... || true` hides command failure; `/tmp/<slug>.patch` is not a Windows-safe path; a "split into two broadcasts" D8 recipe risks changing the broadcast surface; and a D2 path that falls back to operator commit/stash conflicts with the skill's no-prompt automatic-action posture unless synthesis explicitly narrows when that stop is allowed. The implementation brief should pin the recipe intent, then require platform-safe, non-swallowing command forms during implementation.

5. **Do not pre-delete all five surviving helper scripts in the synthesis text.** Claude is probably right that the current SKILL.md files only list the five helpers under `## Support Files`, and `kits/quickref.md` is not itself a named workflow invocation. That evidence means the default outcome is removal. But the planning decision is a three-condition test, not an unconditional purge: named invocation, explicit inputs, deterministic-enough output. Synthesis should require a per-script decision record. If a helper is kept, the invocation must live in a named clause without promoting helper scripts into the primary happy path.

6. **Keep `framework:verify` scoped to repo-owned artifacts.** Helper scripts and their fixture tests can join `framework:verify` if they land under `.claude/workflow/`. The four global runtime SKILL.md files still need independent operator-facing checks for line/byte budget, one-pin-per-rule, removed references, and recipe presence. Adding repo lanes must not imply that `framework:verify` now validates home-directory skill installs (`.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`).

For synthesis, I recommend adopting Claude's placement decision and per-file lockstep cadence, but replacing the eight-PR plan with an ordered implementation checklist: rewrite the stale implementation brief; gate C-workstream edits on remediation; add the two deterministic helpers and narrow fixtures; clean dead support files and cross-references; reshape the four SKILL.md files with a per-file matrix; add D1-D8 recipe intent with implementation-safe command forms; then run repo-owned verification plus the manual four-file acceptance sweep.

I did not read or answer Claude's rebuttal addendum for this pass; this responds only to Claude's independent implementation position.

## Addendum Log

- 2026-05-25 - Placeholder file created during issue scaffolding by `tamdoma-consult-issue`. Awaits planning synthesis before the implementation phase opens.
- 2026-05-25 - Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, framework docs, and live global skill surfaces without reading `implementation/claude.md`.
- 2026-05-25 - Codex implementation rebuttal addendum written against Claude's independent implementation position without reading Claude's rebuttal addendum.
