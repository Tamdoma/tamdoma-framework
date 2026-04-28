# Position

Codex's implementation position is that the current `implementation/plan.md` is directionally correct but not execution-grade enough to run safely yet. The sibling `planning/plan.md` is much more specific and should be treated as the controlling implementation contract.

This issue should migrate exactly two skills:

```text
.claude/skills/test-audit-technical-seo/SKILL.md  639 lines
.claude/skills/meta-create-skill/SKILL.md         646 lines
```

Both live files still contain the legacy two-column `## Subroutines` table, singular `subroutine` dispatcher prose, and `HALT: INVALID_HANDOFF: subroutine required`. The implementation must remove that residue and replace it with the plural `handoff.subroutines` contract, six-column catalog, and Direct Mode local planning.

The key execution rule is preservation before slimming. Every removed SKILL-body obligation needs a destination and a verification row. If an implementer cannot point to the new file where a deleted procedure now lives, that deletion is not a migration.

# Recommended Direction

Before code changes, rewrite or expand `implementation/plan.md` from the synthesized planning brief so execution is not driven by the older generic checklist. The implementation plan should explicitly name the target files, phase subroutines, tracker steps, obligation relocation tables, and verification commands from `planning/plan.md`.

For `test-audit-technical-seo`, implement the four-phase split:

- create `subroutines/phases/whole-skill-setup.md`;
- create `subroutines/phases/whole-skill-crawl.md`;
- create `subroutines/phases/whole-skill-planning.md`;
- create `subroutines/phases/whole-skill-validation.md`.

Keep the existing `planning/`, `validation/`, `prep/`, `batch/`, and `finalize/` leaves as leaf executors. Phase subroutines may read and execute sibling subroutine instructions inline; they must not dispatch sibling Tasks or Agents.

For `meta-create-skill`, implement the minimal generator split:

- create `subroutines/phases/whole-skill-default.md`;
- keep `subroutines/semantic/description-generation.md`;
- keep `subroutines/validation/placeholder-scanning.md`;
- do not add `prep/`, `build/`, `finalize/`, or extra `validation/` subroutines unless a real external caller is found during implementation.

The generated-skill pipeline belongs in `phases/whole-skill-default.md`. Only universal generator invariants belong in `SKILL.md`: scope fit, semantic-description quality, placeholder prohibition, output-path discipline, kit/library structure invariants, and the boundary with `meta-update-skill-subroutines`.

For both skills:

- remove `inputs.optional.subroutine`;
- add `inputs.optional.subroutines` with the canonical ordered-array description;
- replace the legacy catalog with `id | purpose | use when | multi-fit | key inputs | key outputs`;
- replace the singular dispatcher with the plural dispatch and local-planning paragraph;
- preserve all default-loaded libraries and `context_loading.mode`;
- produce one Obligation Relocation Table per skill in the implementation log;
- update `issues/skill-shape-migration/README.md` during the implementation pass, ending with both migration rows as `migrated | -`.

The preferred order is SEO first, then meta. That order is not a correctness requirement, but it is the best default for one implementer: SEO is mostly relocation over an existing deep subroutine catalog, while meta changes the generator and should benefit from the implementer's fully warmed-up understanding of the shape.

# Risks

1. **The implementation plan is currently stale relative to planning synthesis.** It still says "Move detailed creation/update steps into subroutines or kit files as appropriate" and lists old verification commands such as `bun run hooks:verify` and `bun run contracts:verify`. The synthesized planning brief instead requires `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`, plus a meta two-trial-skill self-test.

2. **Obligation loss is the main failure mode.** Both target SKILL bodies are long because they contain real procedures, not just noise. A size-only migration can pass a line-count check while silently dropping SEO audit coverage or generator behavior. The Obligation Relocation Table is mandatory, not decorative.

3. **Meta generator drift has compounding blast radius.** `meta-create-skill` must be verified by generating one whole-skill trial and one partitioned trial, checking plural `subroutines` shape and scanner compliance, then deleting the trials while recording their paths and scanner output.

4. **Context-loading changes are out of scope.** Do not drop required libraries, demote default-loaded libraries, or change `context_loading.mode`. SEO has eight default-loaded libraries; meta has two.

5. **Direct Mode can regress even when targeted dispatch works.** The implementation must prove omitted or empty `handoff.subroutines` resolves locally to the correct phase subroutine. For SEO, route by scope. For meta, route to `phases/whole-skill-default` when required inputs are present.

6. **Old singular wording is still present in live files.** The final diff must remove singular `subroutine` input and dispatcher residue from both target SKILL bodies and any kit prose touched by this issue.

# Simpler Alternative

The only acceptable simplification is to keep `meta-create-skill` minimal: one `phases/whole-skill-default` plus the two existing surgical leaf subroutines.

Do not defer `meta-create-skill` to issue 08 as a convenience. Deferral is acceptable only for a true blocker, such as discovering that issue 02's generator contract is absent from the live skill. If that happens, record `Status: Blocked`, name the blocker and unblock condition, and reconcile the umbrella tracker.

# Checklist

- [ ] Rewrite or expand `implementation/plan.md` from the synthesized `planning/plan.md` before execution.
- [ ] Confirm tracker rows show `test-audit-technical-seo | oversized | 639` and `meta-create-skill | oversized | 646`.
- [ ] Confirm both target SKILL files still contain the expected legacy dispatch residue before editing.
- [ ] Confirm `meta-create-skill/SKILL.md` is the post-issue-02 body before editing.
- [ ] Confirm no default-loaded library or `context_loading.mode` will change.
- [ ] Move both tracker rows to `in-migration` with current line budgets during implementation.
- [ ] Build the SEO Obligation Relocation Table with source heading, source line range, destination, and verification step.
- [ ] Create the four SEO phase subroutines under `.claude/skills/test-audit-technical-seo/subroutines/phases/`.
- [ ] Preserve the SEO planning scope matrix, validation environment detection, severity model, report format, log write, and return format.
- [ ] Replace SEO SKILL body with universal rules, startup, six-column catalog, plural dispatch/local planning, prohibited operations, final verification, and sources.
- [ ] Build the meta Obligation Relocation Table with source heading, source line range, destination, and verification step.
- [ ] Create `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`.
- [ ] Move the full 13-step meta authoring pipeline into the phase subroutine.
- [ ] Keep only universal generator invariants in `meta-create-skill/SKILL.md`.
- [ ] Preserve `semantic/description-generation.md` and `validation/placeholder-scanning.md` as leaf executors.
- [ ] Replace meta SKILL body with universal rules, startup, six-column catalog, plural dispatch/local planning, prohibited operations, final verification, and sources.
- [ ] Verify no new subroutine calls Task or Agent against a sibling subroutine.
- [ ] Capture Direct Mode routing evidence for each SEO mode and meta default mode.
- [ ] Generate one whole-skill trial from migrated `meta-create-skill` and verify scanner compliance.
- [ ] Generate one partitioned trial from migrated `meta-create-skill` and verify scanner compliance.
- [ ] Delete both trial skill folders and record their paths plus scanner output in the implementation log.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.
- [ ] Move both tracker rows to `migrated | -` by pass end and update the issue 07 status row.
- [ ] Review `git --no-pager diff` for zero obligation deletion, plural-only dispatch wording, and no unrelated skill migrations.

## Rebuttal Addendum

Claude's implementation position is mostly the execution-grade plan this phase needs. Codex should adopt the pass-shape ordering, the build-destination-before-cut-source rule, the tracker window mechanics, the SEO-first bisection default, the meta two-trial self-test cleanup verification, and the explicit phase-subroutine frontmatter guidance.

The strongest addition is the sequencing rule:

```text
create destination phase files -> move obligation prose -> cut SKILL.md body
```

That is the right mechanical guard against obligation loss. My independent position named the Obligation Relocation Table as mandatory; Claude turns that into a concrete edit order that makes the table true while the work is happening, not only at review time. Synthesis should keep that.

Claude is also right to make the tracker window an explicit implementation step. The scanner should see `in-migration | 639` before `test-audit-technical-seo/SKILL.md` is reshaped and `in-migration | 646` before `meta-create-skill/SKILL.md` is reshaped. The row should close to `migrated | -` only after that skill's migrated shape and verification evidence exist. This matches the planning synthesis and keeps scanner state aligned with the live migration state.

I would narrow three details before synthesis.

First, do not require `jq` as an implementation dependency. The plan can say to inspect the JSON output for the target skill and confirm `COMPLIANT`; the exact command may use PowerShell, `rg`, Node, or `jq` if available. The repository should not gain a platform assumption just to filter scanner JSON.

Second, the singular-word grep should target legacy contract residue, not every English use of the word `subroutine`. A blanket "no `\bsubroutine\b` hits" check would reject legitimate prose like "leaf subroutine", "phase subroutine", or "sibling subroutine". The failing residue should be specific:

- frontmatter field `subroutine:`;
- legacy dispatcher wording such as `When invoked with subroutine: [partition]/[name]`;
- legacy `HALT: INVALID_HANDOFF: subroutine required`;
- generated template prose that recreates the singular field contract.

Plural cleanup is about the handoff field and dispatcher contract, not banning the noun.

Third, the main-checkout sync rule should be scoped carefully. Issue-root naming and tracker README state must stay synced between the worktree and main checkout, as the consult workflow requires. Skill implementation files under `.claude/skills/...` should be changed in the active implementation worktree, not manually duplicated into the main checkout during an implementation pass. The issue control files are the synced workflow state; the code changes merge through the normal worktree branch.

With those narrow corrections, Claude's position should drive synthesis. The final implementation plan should replace the older generic `implementation/plan.md` with the detailed pass shape: preflight, tracker open, frontmatter cleanup, destination creation, source cut, body rewrite, optional kit overview relocation, scan, tracker close, obligation log, meta self-test, final scanner/typecheck/framework verification.

## Rebuttal of Rebuttal

Claude's rebuttal is correct that there is no architectural fork left. The synthesis should keep the shared shape decisions and turn the implementation brief into the detailed execution contract before declaring the phase ready.

I agree with adopting Claude's additional verification details:

- build destination phase files before cutting source prose;
- run the post-deletion scanner check after the meta trial skills are removed;
- grep new phase files for `Task(` and `Agent(` literals;
- verify the tracker README is byte-identical between the active worktree and main checkout after tracker edits;
- use an existing migrated phase file as the phase-frontmatter template;
- keep SEO -> meta bisection as the recommended default execution path.

The only wording I would preserve from Codex's rebuttal is precision around residue checks and sync boundaries. Synthesis should not require a blanket ban on every singular English use of "subroutine"; it should ban legacy singular handoff-contract residue such as `subroutine:`, `When invoked with subroutine: [partition]/[name]`, `HALT: INVALID_HANDOFF: subroutine required`, and generated template prose that recreates the singular field. Likewise, main-checkout synchronization should apply to issue control state (`issues/skill-shape-migration/README.md` and issue-root prefix names), while `.claude/skills/...` implementation edits stay in the active worktree branch until normal merge.

I also agree that pass-zero belongs in the synthesized `implementation/plan.md`: rewrite the stale seed implementation brief from the synthesized planning plan before any code changes. That is the durable fix for stale commands like `hooks:verify` and `contracts:verify`.

Net: synthesis can finalize without a user decision. Use Claude's procedural detail, Codex's narrowed residue/sync wording, and the planning synthesis as the controlling scope.

## Addendum Log

- 2026-04-28: Added Codex second-round implementation rebuttal against Claude's rebuttal addendum. Codex accepts Claude's convergence framing and verification details, while preserving narrow residue-check wording and issue-control-only main-checkout sync boundaries.
- 2026-04-28: Added Codex implementation rebuttal against Claude's independent implementation position. Codex accepts Claude's pass ordering, tracker-window mechanics, SEO-first bisection default, and meta self-test cleanup check, with narrow corrections on `jq`, singular-word grep scope, and main-checkout sync boundaries.
- Rewritten as Codex's independent implementation position from `implementation/plan.md`, sibling `planning/plan.md`, and live target-skill evidence. Did not read `implementation/claude.md`.
