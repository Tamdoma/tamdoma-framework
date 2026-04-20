# Position

The implementation brief is strong enough to execute. It preserves the approved planning decision, keeps scope aligned to contract hardening rather than feature expansion, and correctly sequences the risky parts behind on-disk prerequisites. The live repo still matches the brief's premise: `invoke-contract.md` still contains the skip-PROCEED text, `interaction-checkpoints.md` still says "Skip waiting for PROCEED", `library-injection.ts` still filters on `defaultLoadOnly: true` and still says loaded libraries "MUST be applied", and `context-embed.ts` / `validate-handoff-schema.ts` still disagree about the canonical subroutine field. So this is not speculative cleanup; the target defects are live.

I support the four-stage execution shape:

1. docs and shared boilerplate first
2. SKILL.md migration second
3. hook hardening third
4. cross-cutting regression scans last

That order is the right root-cause alignment because each stage creates the state the next one depends on. If we invert stages 2 and 3, the framework can deadlock. If we skip stage 1, the docs continue teaching the wrong control plane while hooks get stricter underneath them.

My main implementation concern is execution precision, not strategy. The brief still contains one non-executable placeholder in Stage 2B: it claims 18 skills need the Subroutine Execution Contract but only names 17 and leaves the 18th as "confirm identity during pre-audit." That is acceptable as a pre-flight task, but not as an unresolved edit target once coding begins. Before Workstream D bulk edits start, the implementation plan needs one concrete list of all target skills with no placeholder row left behind.

My second implementation concern is the default-load presence gate. The brief treats it as a real invariant before `library-injection.ts` fail-closed enforcement merges, and it should stay that way. That means it should be implemented as a repeatable checked artifact under the repo's existing verification surface, not as a one-off operator grep remembered from the brief. The repo already has `hooks:typecheck` and `hooks:verify` scripts in `package.json`; the default-load presence gate should be shaped to plug into that style of verification so it is rerunnable and reviewable.

So my judgment is: implement this brief largely as written, but tighten two execution details before synthesis finalizes the implementation consultant round:

1. resolve the exact 18-skill Workstream D target list
2. define the default-load presence gate as a concrete regression artifact, not just prose

# Recommended Direction

Keep the plan's four-stage structure and start with verification-oriented pre-flight work before any wide edits.

First, turn Stage 2's fuzzy items into exact execution targets:
- finalize the full 18-skill Subroutine Execution Contract list
- record the per-skill Process audit for startup/context-loading vs post-dispatch steps
- re-verify the 14-skill `libraries.required[]` inventories directly from live SKILL.md files

Second, land Stage 1 in a way that reduces ambiguity for every later edit. The workflow docs and shared boilerplate are the control-plane reference for the rest of the pass, so they should be made internally consistent before the runtime starts enforcing new rules.

Third, treat Stage 2 as a manifest migration with explicit proofs, not just edits:
- every affected library entry gets `default_load: true`
- every Subroutine Execution Contract insertion is backed by the skill-specific audit
- `dev-build-astro` is handled as a normal verified member of the migration set, not as a special investigation branch

Fourth, make Stage 2 -> Stage 3 gates concrete:
- `bun .claude/hooks/infrastructure/skill-registry.ts selftest`
- a repeatable default-load presence check over `libraries.required[]`

Fifth, harden the hooks only after those gates pass. At that point, the fail-closed library check, no-fill validator, canonical-vs-mirror subroutine validation, and spawn-gate wording become low-ambiguity code changes rather than speculative enforcement.

Sixth, finish with cross-cutting scans that lock the contract against drift. The doc-grep, mojibake regression scan, and default-load presence scan should remain in the final verification surface so this issue does not silently regress later.

# Risks

- The unresolved "18th skill" placeholder is a real execution risk. A checklist that says "confirm identity later" is not specific enough for a bulk-edit workstream touching many files. If we do not resolve that before editing, the contract insertion can silently miss one intended skill or include the wrong one.
- The default-load presence gate is underspecified as written. If it remains a prose-only instruction instead of a concrete checked artifact, Stage 3 can still merge with a false sense of safety. This is especially risky because the whole point of the gate is to prevent total spawn deadlock.
- The Subroutine Execution Contract audit is the highest judgment-call surface in the whole plan. The repo already shows several skills with `unit_execution`, several with explicit Subroutine Dispatcher sections, and `dev-build-astro` with `parallel_mode: internal`. A mechanical insertion would be easy to do and easy to get subtly wrong.
- Token-cost growth is real and should be tracked, not hand-waved. The planning synthesis already accepted the tradeoff, but implementation should preserve the quantified note for the heaviest skills so follow-up splitting work has an evidence trail.
- Mojibake cleanup still carries semantic risk when replacements are contextual rather than mechanical. The brief is right to forbid blanket replacement; implementation should actually honor that and log the non-obvious substitutions.

# Simpler Alternative

A smaller implementation could land only Stage 1 plus the top-level `handoff.subroutine` fix in `context-embed.ts`, and defer the library/default-load and No Fill-In enforcement pieces.

I do not recommend that implementation shape. It would remove some visible contradictions, but it would leave the runtime and skill manifests out of sync with the new docs. That recreates the same split-brain problem at a different layer: nicer prose, but still weak or inconsistent enforcement.

The right simplification is procedural, not scope-based:
- keep the full brief
- tighten the edit target list
- make the verification gates concrete

# Checklist

- [ ] Replace the Workstream D "18th skill" placeholder with one concrete skill name before bulk implementation begins.
- [ ] Preserve the approved four-stage order exactly: docs/common boilerplate -> SKILL.md migration -> hook hardening -> cross-cutting scans.
- [ ] Start implementation with the Stage 2 pre-flight artifacts, not with mass file editing: per-skill Process audit plus re-verified library inventories.
- [ ] Treat `dev-build-astro` as a normal migrated skill with 12 verified `libraries.required[]` entries and no `unit_execution` declaration.
- [ ] Implement the default-load presence gate as a repeatable checked artifact that fits the repo's existing verification style, not as a one-off manual scan.
- [ ] Keep `bun .claude/hooks/infrastructure/skill-registry.ts selftest` as a hard gate between manifest edits and hook hardening.
- [ ] Ensure Stage 1 changes fully remove the contradictory control-plane wording before Stage 3 enforcement lands.
- [ ] Ensure every Subroutine Execution Contract insertion is backed by the per-skill audit so startup steps vs post-dispatch steps stay correct.
- [ ] Keep `libraries.force_load` framed as the additive path for non-skill-owned shared methodology, not as an escape hatch.
- [ ] Preserve the quantified token-cost note and the mojibake replacement log in implementation outputs so later review can verify the tradeoffs were intentional.
- [ ] Keep the final regression surface explicit: hook tests, doc-grep, mojibake scan, and the default-load presence guard all green.

## Rebuttal Addendum

Claude's implementation position improves the brief in two useful ways, and I want both carried into synthesis.

First, Claude is right that the default-load presence gate must become a real repeatable verification artifact, not just prose in the plan. I verified `skill-registry.ts selftest` and it currently only exercises registry build / manifest loading basics; it does not prove that every `libraries.required[]` entry carries `default_load: true`. So a dedicated scan script or equivalent checked artifact is necessary if we want the Stage 2 -> Stage 3 deadlock guard to be real.

Second, Claude is right that the Subroutine Execution Contract audit needs a durable on-disk home. If the startup-vs-post-dispatch classification only lives in an implementer's head while they bulk-edit 17+ skills, then R3 is not actually mitigated.

Where I disagree is on how much extra process we need to add to achieve those goals.

I do not think we need a brand-new Stage 0 micro-stage or a new repo doc under `.claude/docs/` to answer the implementation questions. One of Claude's biggest uncertainties is already resolved directly in repo code: `.claude/hooks/infrastructure/enforcement/engine.ts` explicitly sorts rule execution by priority, with `library-injection` at 22, `manifest-enforcement` at 23, `context-embed` at 24, and `spawn-gate` at 40. So the hook-order question does not need a dedicated pre-stage to discover whether the order is knowable; it already is. That is a brief-tightening point, not a new stage.

I also think Claude overstates the case for a custom Stage 0 lookup table driving `subroutineFileExists`. The current validator already resolves subroutine manifests using the canonical pattern `subroutines/${subroutineId}.md` inside the skill directory. The existing docs in multiple skills also describe `subroutines/[partition]/[name].md` explicitly. Based on the live repo evidence I have now, the safer default is:

1. implement `subroutineFileExists(skillName, subroutineId)` with the same canonical resolver the validator already uses
2. add tests for the known partition forms (`phases/*`, `analytics/*`, `targeted/*`, `units/*`, `batch/*`, `finalize/*`, `verify/*`, etc.)
3. only introduce a more elaborate per-skill mapping if repo evidence shows a real exception

That keeps the implementation aligned with the current contract instead of introducing a new mini-registry because we are worried there might be heterogeneity.

I also disagree with adding a deprecation warning for `inputs.subroutine` during this pass. The approved implementation brief keeps mirror support for backward compatibility and does not ask for new operator-visible warnings. A warning is a behavior change in logs, and it is not needed to satisfy the hardening objective. Preserve the compatibility fallback, validate canonical-vs-mirror mismatch, and leave deprecation policy for a future pass if the team actually wants one.

On the "18th skill" problem, Claude is right that the current placeholder cannot survive into execution. But I read that as evidence the implementation brief should be corrected to one concrete target list before Stage 2B starts, not as evidence that we need a new audit phase. Live repo queries show a mix of dispatcher wording styles across the named skills, which is exactly why the plan should normalize one final explicit list during implementation synthesis.

So my merged implementation preference remains:

- keep Claude's insistence on a real default-load presence artifact
- keep Claude's insistence on a durable per-skill Subroutine Contract audit
- resolve the "18th skill" placeholder before coding
- do not add a new Stage 0 phase unless synthesis finds a truly blocking unknown after correcting the brief
- do not add `inputs.subroutine` deprecation warnings in this pass
- start from the validator's existing canonical subroutine path convention, then expand only if tests prove we need more

**User-requested second-round response:** Claude's implementation rebuttal resolves most of the real disagreement, and I want to lock in that convergence rather than keep inventing new process.

I accept three parts of Claude's rebuttal outright:

- wiring the default-load presence check and mojibake scan into the repo's existing `hooks:verify`-style verification surface is better than treating them as orphan scripts
- "Stage 1 pre-flight deliverables" is better wording than inventing a separate "Stage 0" phase name
- `dev-build-astro` is ordinary for Workstream B library migration but genuinely special for Workstream D Subroutine Contract wording

The main additional point I want synthesis to absorb is this: live repo evidence now suggests the implementation brief should stop framing the Workstream D problem as "find the 18th skill." The current repo queries are not confirming a clean 17-plus-1 shape; they are showing that the target set itself is not yet well-normalized. Some named skills in the brief use dispatcher/subroutine language that my broad repo grep did not catch, and some matched skills are not in the named list. That means the safe merged requirement is:

1. derive one concrete audited Workstream D target set from live repo evidence
2. replace the current placeholder-and-count wording in `implementation/plan.md`
3. only then begin bulk Subroutine Contract edits

That is slightly different from Claude's framing and from my earlier framing. It is not "discover one missing name"; it is "reconcile the whole target set into one authoritative list." I think that is the most honest reflection of the repo state we just observed.

I still push back on three items from Claude's rebuttal:

- The `console.warn` deprecation instrumentation for `inputs.subroutine` is still out of scope for this pass. It adds new operator-visible log behavior without being required for the hardening objective.
- The placeholder-regex observational window is also out of scope. The approved brief already chose blocking validation with targeted tests. Adding a staged logging-only rollout is a policy change, not just an implementation detail.
- A bespoke per-skill subroutine lookup table should still be treated as escalation-only. The repo evidence so far supports multiple partition prefixes under the same canonical `subroutines/${subroutineId}.md` resolver, not a fully custom mapping layer.

So the second-round merged implementation preference is:

- keep the existing four-stage plan
- rename the extra audit work to Stage 1 pre-flight, not Stage 0
- add a durable audit artifact and real verification scripts
- rewrite Workstream D to require one reconciled audited target set, not a hand-wavy "18th skill" placeholder
- do not add warning-only rollout mechanics or deprecation logging in this pass

## Addendum Log

- 2026-04-20 - Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live repo context. Re-verified that the target contradictions remain live in workflow docs and hooks. Flagged two implementation-precision issues to carry into synthesis: the unresolved "18th skill" placeholder in Workstream D and the need to turn the default-load presence gate into a concrete repeatable verification artifact.
- 2026-04-20 - Implementation rebuttal addendum written after reviewing Claude's independent implementation position. Agreed that the default-load presence gate must be a real repeatable artifact and that the per-skill Subroutine Contract audit needs a durable home. Pushed back on adding a new Stage 0 micro-stage, a custom per-skill subroutine lookup table without repo evidence, and new `inputs.subroutine` deprecation warnings during this pass.
- 2026-04-20 - User-requested implementation rebuttal-of-rebuttal appended after reviewing Claude's rebuttal addendum. Accepted `hooks:verify`-style wiring, Stage 1 pre-flight wording, and `dev-build-astro`'s distinct Workstream D treatment. Tightened the main execution concern from "find the 18th skill" to "reconcile the full Workstream D target set into one audited authoritative list before bulk edits." Rejected adding deprecation warnings, warning-only rollout windows, or a bespoke subroutine lookup table in this pass.
