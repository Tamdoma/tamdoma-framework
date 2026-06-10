# Position

Codex recommends implementing this as a narrow prompt-contract edit in the two global consult-issue skill copies, with no repository TypeScript changes. The implementation should make Create Flow generate the portable seed first, then hand that generated path to Portable Seed Report Import Flow step 1, because the current skill already treats seed reports as the canonical source for the series materializer and the lifecycle script already supports the needed seeded `createSeriesState` shape. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` `issues/.scripts/lifecycle.ts`

The key implementation constraint is sequencing: the new series decision gate must run before `issues/open/<slug>/` and standalone `state.yaml` creation. Today, Create Flow creates the standalone issue root at step 3; leaving that order in place would preserve the live failure shape, where a conversation-born complex issue first becomes the wrong artifact and then needs a seed detour. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The edit should not add a second materialization route. Create Flow should author a normal portable seed at `issues/open/<series-slug>.md`, write the same `<series-slug>` into the breakdown's `series_slug`, then re-enter the import flow at step 1 so import step 8 performs the schema and parallelization validation before any scaffold exists. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

# Recommended Direction

Use a three-part text patch.

First, update `## Start Gate` so the create path recognizes explicit complex/series intent and records the confirmation split: explicit complex requests proceed after the three-claim validation passes, while skill-proposed upgrades from ordinary issue requests require operator confirmation before a generated seed is written. This belongs in Start Gate because it defines what input the Create Flow is allowed to act on. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Second, update `## Create Flow` before the current folder-creation step. The new prose should: ensure `issues/` exists, normalize one slug, decide whether the work qualifies for a series using the same `files_disjoint`, `runtime_independent`, and `acceptance_independent` bar as import step 8, run both pre-write collision checks, author the generated seed, and hand it to Portable Seed Report Import Flow step 1. The standalone single-issue path should remain the fallback after that gate, not a separate rewrite. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Third, add only a narrow acknowledgement that skill-authored generated seeds enter the same Portable Seed Report Import Flow as user-referenced seeds. Do not define a new seed type and do not send Create Flow directly to the Complex Series Issue Materialization Sub-Flow. The import flow already reads, derives, validates, and materializes; the implementation should reuse that chain instead of restating it. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Apply the same patch to `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` with only role names and role file names swapped. Add one standing mirror-integrity sentence to both copies, because these are global skill twins and a one-sided edit would make the consultants follow different issue-creation law. `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

# Risks

The largest risk is accidental bypass of import step 8. If the patch says "hand off to materialization" without naming Portable Seed Report Import Flow step 1, a future agent may skip the locked breakdown validation and create scaffolds from unvalidated generated YAML. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The second risk is slug drift. The import flow derives the issue slug from the seed filename, while the materializer derives the series folder from `series_slug`; the implementation must require one settled slug written into both sinks. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The third risk is a mirror mismatch between the `.claude` and `.codex` global skill copies. This is not a repo-local tracked diff, so normal project git status will not prove the target files match; verification needs an explicit role-normalized comparison of the absolute paths. `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The fourth risk is over-editing the locked templates or lifecycle script. The planning decision intentionally avoids both: the locked schema/templates remain the materialization contract, and `issues/.scripts/lifecycle.ts` already handles optional `seed_path` plus seeded series state in self-tests. `issues/.scripts/lifecycle.ts`

# Simpler Alternative

The tempting simpler alternative is to add only one sentence to Create Flow saying that complex work should "use the existing series materialization sub-flow." Codex rejects that as too vague: it does not say when to make the single/series decision, does not create the parent seed record, does not add the seed-file collision check, and does not force the generated breakdown through import step 8 validation. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

A legitimately simpler safe version is to keep the patch prose compact but still include the five non-negotiables: pre-folder decision, generated seed, two collision checks, import step 1 handoff, and mirror verification. That is the smallest implementation that satisfies the synthesized planning decision. `issues/open/fix-series-create/implementation/plan.md`

# Checklist

- [ ] Patch `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` at `## Start Gate` to recognize explicit series intent and the skill-proposed confirmation split.
- [ ] Patch `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md` at `## Create Flow` so the series gate runs before standalone issue-root creation.
- [ ] Include the import step 8 qualification bar in the Create Flow series gate.
- [ ] Require a generated portable seed at `issues/open/<series-slug>.md` with a Locked-Breakdown-Schema-valid `### Issue Series Breakdown`.
- [ ] Require the same slug in the generated seed filename and `series_slug`.
- [ ] Add the generated seed-file collision check in addition to the existing series-folder collision guard.
- [ ] Route generated seeds to Portable Seed Report Import Flow step 1.
- [ ] Keep the Complex Series Issue Materialization Sub-Flow seed-based and structurally unchanged.
- [ ] Patch `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` with the role-mirrored wording.
- [ ] Add the standing mirror-integrity sentence to both skill copies.
- [ ] Verify role-normalized equality of both global skill copies.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test` as a no-regression check for lifecycle law.
- [ ] Dry-run generated-series, seed-import-series, and ordinary-single-create paths against the edited prose.

## Rebuttal Addendum

Claude's implementation position is directionally correct on the big pieces: put the series decision before standalone folder creation, preserve the import-to-materialization lane, verify mirror integrity explicitly, and grep for stale step-number references after any Create Flow renumbering. Codex accepts those as implementation constraints, especially the stale-reference grep, because the Planning Grill Gate currently names Create Flow step 9 and would become misleading if the list is renumbered without follow-through. `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`

The main disagreement is the proposed new `### Generated Seed Series Branch` sub-section. It can be safe only if synthesis frames it as a local seed-authoring helper under Create Flow that does exactly one thing: write `issues/open/<series-slug>.md` and route to Portable Seed Report Import Flow step 1. If the heading reads like a second series lane, it works against the implementation brief's single-lane constraint and increases the chance a future edit bypasses import step 8 validation. `issues/open/fix-series-create/implementation/plan.md` `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`

Codex therefore recommends a narrower synthesis rule: permit a named sub-section only when it is explicitly non-materializing, explicitly returns after calling the existing import flow, and contains no duplicate breakdown validation beyond the import-flow qualification bar reference. Otherwise, keep the generated-seed instructions inline in Create Flow as a compact decision-and-handoff step. The deciding test should be reader safety, not symmetry for its own sake: whichever wording makes "generated seed -> import step 1 -> import step 8 -> materialization" impossible to miss should win. `issues/open/fix-series-create/implementation/plan.md`

Codex also refines Claude's "edit one canonical copy, then mechanically role-swap the second" recommendation. The implementation should first confirm the two global skill copies are role mirrors, then apply equivalent hunks deliberately to both copies, then run the role-normalized comparison as the gate. A blind global token swap is too easy to over-apply to symmetric sentences that intentionally name both `.claude` and `.codex`, while an evidence-backed mirror patch preserves the same invariant with less accidental churn. `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md` `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Finally, Claude is right that prose has no compiler, but the lifecycle self-test should still stay in the verification list. It will not prove the skill text routes correctly, but it does prove the unchanged lifecycle law still preserves seeded issue and series state, which is part of the no-script-change contract this issue relies on. `issues/.scripts/lifecycle.ts`

## Addendum Log

- 2026-06-10: Placeholder file created during issue creation.
- 2026-06-10: Codex independent implementation position written from `implementation/plan.md` and inherited planning synthesis without reading the peer implementation file.
- 2026-06-10: Codex rebuttal addendum written against Claude's independent implementation position without reading any peer rebuttal addendum.
