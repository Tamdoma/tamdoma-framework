# Position

Codex recommends fixing this as a Create Flow entry-path problem, not as a lifecycle-script problem. The local lifecycle module already accepts series state without a seed path, but the global `consult-issue` prose only exposes series materialization through the Portable Seed Report Import Flow; that mismatch is the actual bug. `issues/.scripts/lifecycle.ts`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The safest planning decision is to make Create Flow generate a portable parent seed report when it decides a conversation-born issue qualifies as a series, then immediately run the existing seed-import series lane against that generated report. This satisfies "no pre-existing seed file" for the operator while preserving the seed-import path as the single materialization lane. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

This approach keeps parent-level intent, operator-locked decisions, series-wide acceptance, and `seed_path` traceability in the same durable shape the existing materializer already understands. It also avoids inventing a second parent-record location inside `SERIES.md`, which the current template defines as a stateless locator table rather than a planning brief. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The change belongs in both global role copies, with the `.claude` and `.codex` files kept as exact role mirrors. The repository reference index confirms that global issue skills own prompt-native phase semantics and materialization templates, while `issues/.scripts/lifecycle.ts` owns executable parser and writer law. `.claude/docs/reference-index.md`, `issues/.scripts/lifecycle.ts`

# Recommended Direction

Choose fork 1(a), generate-the-seed.

Revise Create Flow so the series/single decision happens before it creates `issues/open/<slug>/` as a standalone issue root. The new order should be:

1. Gather the existing short issue name and user intent.
2. Run the same grounded series qualification used by Portable Seed Report Import Flow step 8.
3. If the work is merely large, sequential, or acceptance-coupled, continue with the current single-issue Create Flow unchanged.
4. If the work qualifies as a series, author a portable seed report at `issues/open/<slug>.md` from the conversation and grounded analysis.
5. Put a valid `### Issue Series Breakdown` block in that generated seed using the locked schema.
6. Run the existing series materialization sub-flow through the seed-import lane, passing the generated seed path as `<resolved-report-path>`.

The generated seed should be treated as skill-authored source material, not as an operator-authored precondition. It should carry the parent-level intent snapshot, observed gap, expected behavior, constraints, any operator-locked decisions already known from the conversation, the recommended direction, series-wide acceptance criteria, and the locked breakdown. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The `series_slug` should default to the same normalized three-word Create Flow slug unless the generated breakdown needs a shorter or clearer series slug. In either case, the series slug collision guard must run before materialization, and the generated seed path must be checked before writing so the skill does not overwrite an existing report. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The Portable Seed Report Import Flow should remain externally unchanged. It should still accept user-supplied seed reports, validate or author a breakdown, preserve `seed_path`, and halt on malformed explicit breakdowns before creating scaffolding. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The materialization sub-flow should not be generalized to a no-seed mode in this issue. Because Create Flow will always generate a seed before series materialization, the existing `<resolved-report-path>`, `Parent seed`, and "leave the parent seed untouched" language remains honest and does not need a parallel branch. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Mirror integrity should be an implementation verification requirement, not a new runtime feature. After editing both global copies, run a role-normalized diff that proves the only surviving differences are Claude/Codex role swaps. `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

# Risks

The main risk is accidentally turning generated-seed creation into a second, partially duplicated import flow. The implementation should avoid copying the whole import procedure into Create Flow; it should generate the seed, then explicitly hand off to the existing seed-import decision and materialization lane. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The second risk is writing the standalone issue folder too early. Current Create Flow creates `issues/open/<slug>/` at step 3, but a series path must not create that root before the series decision is made. The new decision gate has to move ahead of standalone root creation. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The third risk is silently overwriting an existing `issues/open/<slug>.md` generated-seed path. The current series collision guard protects series folders; the generated-seed path needs its own pre-write existence check because it is a different artifact. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The fourth risk is role drift between the Claude and Codex global copies. Because both consultants rely on their own global skill text, a one-sided edit would create asymmetric workflow behavior. `C:/Users/ijura/.claude/skills/consult-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

No lifecycle-script change is currently justified. `createSeriesState` already omits `seed_path` when no seed is supplied, preserves it when supplied, and has self-test assertions for both shapes; the recommended generated-seed path uses the already-supported seeded shape anyway. `issues/.scripts/lifecycle.ts`

# Simpler Alternative

The tempting alternative is direct materialization: let Create Flow author an in-memory breakdown and call the materialization sub-flow with no seed path. That is smaller at first glance, but it creates new prose for parent-source traceability, `SERIES.md` parent labeling, leaf template parent labeling, and `seed_path` semantics.

Codex rejects that alternative for this issue because the existing locked templates already model a parent seed as the durable source, and the live failure was not "the seed artifact is bad"; it was "the operator had to hand-author the seed before the skill could continue." Generating the seed removes the detour without splitting the materialization contract. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

# Checklist

- [ ] In both global skill copies, insert a Create Flow series decision gate before standalone issue root creation.
- [ ] Reuse the Portable Seed Report Import Flow step 8 qualification language: true `files_disjoint`, `runtime_independent`, and `acceptance_independent` claims, dependency barriers where needed, and single-issue fallback when the split does not qualify.
- [ ] Define generated seed creation for conversation-born series at `issues/open/<slug>.md`, with a hard pre-write existence check.
- [ ] Require the generated seed to include parent-level intent, observed symptom, expected behavior, constraints, recommended direction, series-wide acceptance, operator-locked decisions when present, and a locked-schema `### Issue Series Breakdown`.
- [ ] Route qualified conversation-born series through the existing seed-import materialization lane with the generated seed path as `<resolved-report-path>`.
- [ ] Leave the existing user-supplied Portable Seed Report Import Flow behavior unchanged.
- [ ] Keep the Complex Series Issue Materialization Sub-Flow seed-based; do not add a no-seed branch unless synthesis rejects the generated-seed decision.
- [ ] Preserve the locked breakdown schema and locked series/leaf templates as the single materialization contracts.
- [ ] Confirm Planning Grill Gate behavior: if a grill signal is present on a conversation-born series, the generated seed is materialized first and each leaf receives the same per-leaf grill handling already specified for series imports.
- [ ] Verify `issues/.scripts/lifecycle.ts --self-test` still passes if any lifecycle script text is touched; if no lifecycle script text is touched, record that no lifecycle test was required beyond confirming the existing seed_path support.
- [ ] Run a role-normalized diff on the two global skill files and confirm only Claude/Codex role swaps remain.
- [ ] Dry-run the prose path in both modes: conversation-only complex create, user-supplied seed import, and ordinary single-issue create.

## Rebuttal Addendum

Codex agrees with Claude's core recommendation: generate a portable seed, then reuse the existing Portable Seed Report Import Flow and Complex Series Issue Materialization Sub-Flow instead of adding a direct no-seed materialization branch. This matches the current prompt-native ownership split: the global skills own materialization prose and templates, while `issues/.scripts/lifecycle.ts` already owns the executable state writer law. `.claude/docs/reference-index.md`, `issues/.scripts/lifecycle.ts`

Claude's strongest addition is the double-collision point. Codex's independent position already called out the generated seed path check and the series folder guard separately, and Claude is right that both checks must happen before any write. A generated seed creates a new file surface at `issues/open/<series-slug>.md`, while the existing Series Slug Collision Guard protects `issues/open/<series-slug>/`; those are distinct collision surfaces. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Codex partially accepts Claude's operator-confirmation proposal, with one important boundary. If the operator explicitly invokes a complex or series create flow, that invocation should count as authorization to generate the seed once the skill has validated the split against the three independence claims. Adding a mandatory extra confirmation round in that case would preserve the very detour this issue is trying to remove. `issues/open/fix-series-create/planning/plan.md`

If the operator asked for an ordinary issue and the skill independently detects that the work should become a series, then Claude's confirmation gate is the right safety valve. In that case the skill should present the proposed phase/leaf split before writing the generated seed, because the operator did not explicitly choose a series artifact up front. This keeps generated seeds reviewed when they are surprising, without slowing the explicit "make this a complex/series issue" path. `issues/open/fix-series-create/planning/plan.md`

Codex also accepts Claude's slug warning, but would frame the implementation as one settled slug value, not two derived values. The Create Flow should normalize the operator's issue name into one `<series-slug>`, use that slug for the generated seed filename, and pass the generated report path into the import lane. The import lane can still derive from the filename because the filename was created from the settled slug. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Codex does not agree that the import flow needs even a small structural acknowledgement of skill-authored seeds unless synthesis finds a concrete wording gap. The cleaner implementation target is to change Create Flow so it writes a valid portable seed and then treats that path exactly like any other seed path. If one sentence is needed, it should live in Create Flow as the handoff rule, not in the import flow as a new seed subtype. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

The synthesized plan should therefore keep the shared agreement, add Claude's double-collision requirement, and refine the operator confirmation rule to two cases: explicit series request proceeds after validation; skill-proposed series from an ordinary create asks for confirmation before writing. That gives the implementation a low-complexity path while preserving the user's stated goal of no hand-authored seed detour. `issues/open/fix-series-create/planning/plan.md`

Operator-requested deeper loop: Codex accepts Claude's strongest rebuttal correction. The generated seed must re-enter at Portable Seed Report Import Flow step 1, not by jumping directly to the Complex Series Issue Materialization Sub-Flow. Codex's intended phrase was "through the seed-import lane," but the synthesis should spell out the exact entry point so the generated `### Issue Series Breakdown` is re-read, parsed against the Locked Breakdown Schema, and allowed to structured-halt before any scaffold exists. This preserves the existing validation contract instead of creating a privileged path for machine-authored breakdowns. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Codex also accepts tightening the slug rule. For conversation-born series, synthesis should settle one `<series-slug>` before any write, use it as the generated seed filename `issues/open/<series-slug>.md`, and put the same value in the breakdown's `series_slug`. Claude is right that Codex's earlier "shorter or clearer" exception leaves room for silent drift between the parent seed pointer and the series folder. If a future flow needs systemic slug and series slug to diverge, that should require explicit operator confirmation and is not necessary for this issue. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Codex now accepts one narrow import-flow acknowledgement sentence, with a boundary: it should say skill-authored generated seeds enter the same Portable Seed Report Import Flow as user-referenced seeds, not define a new seed subtype or alternate branch. That fixes the prose honesty gap Claude identified while keeping the import flow structurally unchanged. `C:/Users/ijura/.codex/skills/consult-issue/SKILL.md`

Codex still keeps its split on operator confirmation. If the operator explicitly asks for a complex or series issue, the skill should not insert a mandatory extra round trip before writing the generated seed; the validation gate and the durable generated seed are the reviewable record. If the skill is upgrading an ordinary create request into a series, Claude's confirmation requirement applies before writing because the artifact shape would be surprising. `issues/open/fix-series-create/planning/plan.md`

Net for synthesis after the deeper loop: generate the seed, run both seed-file and series-folder collision checks before any write, enter Portable Seed Report Import Flow at step 1, lock generated seed filename and breakdown `series_slug` to the same value, add one acknowledgement sentence for skill-authored seeds, and keep the materialization sub-flow seed-based with no lifecycle-script change. `issues/.scripts/lifecycle.ts`

## Addendum Log

- 2026-06-10: Placeholder file created during issue creation.
- 2026-06-10: Codex independent planning position written from the phase brief and grounded lifecycle/skill surfaces without reading `planning/claude.md`.
- 2026-06-10: Codex rebuttal addendum written against Claude's independent planning position only.
- 2026-06-10: Codex deeper rebuttal response written against Claude's rebuttal addendum after explicit operator request.
