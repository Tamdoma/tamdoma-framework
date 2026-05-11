# Position

Codex's implementation position is that this should be executed as a narrow framework-contract repair with one important ordering constraint: the implementation synthesis must first replace the placeholder `implementation/plan.md` sections with an execution-grade contract inherited from `planning/plan.md`. The current implementation brief is not yet sufficient to hand to `tamdoma-implement-issue`, because its scope, deliverables, regression checklist, and grounding sections still say `Pending`.

Once the implementation brief is synthesized, I would implement the planning decision without adding a new runtime abstraction, hook detector, or e-commerce skill. The framework vocabulary says this work belongs in the existing `design-create-components` skill, its subroutines, and the canonical orchestrator invoke runbooks; skills, subroutines, handoffs, and Task invocation are already the framework's intended execution hierarchy (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

For Bug 1, the smallest safe patch is: update `kit/contracts.md` first, then update `phases/whole-skill-default`, then update `analysis/gap-analysis`, then add the tiny prep naming hint. The live surfaces match the synthesized planning decision: `content-shape-extraction` is extract-only, `shape-merge` deduplicates only by manifest type string, and `gap-analysis` already owns requirement-to-gap-table enforcement for navigation. That makes gap-analysis the correct owner for page-type-derived e-commerce coverage, while preserving subroutine ownership boundaries (`.claude/workflow/skill-shape-contract.md`).

For Bug 2, the implementation should remain documentation/runbook-only. The hook rule can block native `Skill` calls, and the Task pretool hook can validate Task spawns, but ordinary `Read`/`Write`/`Bash` inline execution is not a reliable intent signal. The correct repair is to make the orchestrator runbooks explicitly say that after a registered framework skill is rejected by the native `Skill` lane, the only valid continuation is handoff resolver, canonical handoff write, and Task spawn (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`).

I would not change `analysis/shape-merge.md`, `_principles/principles-design.md`, the hook engine, or skill frontmatter. Those edits would either violate the synthesized non-goals or add surface area without fixing the two observed failures.

# Recommended Direction

1. **Promote the implementation brief before execution.** The implementation synthesis should turn `implementation/plan.md` into the operative contract: concrete targets, exact verification commands, fixture contents, reference-index obligations, and explicit non-goals. This is required because `plan.md` is the phase judge file in this workflow.

2. **Make the contract table the source of truth.** Add the E-commerce Coverage Contract to `.claude/skills/design-create-components/kit/contracts.md` immediately after Navigation Coverage. Include the page-type trigger, required shape type, required component ID, taxonomy category, page-token classifier, and halt code in one place so the downstream subroutine prose cannot drift.

3. **Derive `ecommerce_page_types` at whole-skill startup.** Update `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` before Step 5 so it classifies `handoff.inputs.pages[]` using the contract table and passes the derived array into `analysis/gap-analysis`. This matches the framework rule that the handoff encodes controller intent and the skill dispatches within that bounded execution surface (`.claude/workflow/skill-shape-contract.md`).

4. **Inject and enforce in gap-analysis.** Add Step 0 to `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` to ensure required e-commerce shapes exist in the working section inventory before mapping, categorization, and prioritization. Add Step 3.6 to verify every required component ID survives into the gap table, with `HALT: ECOMMERCE_COVERAGE_FAILED: [missing types]` when coverage is incomplete.

5. **Keep prep and merge nearly untouched.** In `prep/content-shape-extraction.md`, add only the planned naming-preference sentence. Leave `analysis/shape-merge.md` unchanged. This protects the extract-only rule and the exact-string deduplication contract while still letting shop page intent enter the later coverage stage.

6. **Add a deterministic verifier, but keep its promise honest.** Because `design-create-components` is a prompt-native markdown skill, the new `verify-ecommerce-coverage.ts` should not pretend it can execute the whole skill pipeline. It should be a contract fixture verifier: parse or inspect the fixture, expected contract rows, gap-analysis instructions, and whole-skill derivation instructions to prove the required shop-present and shop-absent cases are represented. The framework validation docs already distinguish deterministic verification scripts from broader skill-level checklists (`.claude/docs/validation.md`).

7. **Patch the three orchestrator runbooks.** Update `orchestrator.md`, `orchestrator/invoke-contract.md`, and `orchestrator/delegation.md` with the inline-execution prohibition. Use the existing Task-lane wording and do not add a new detector. The canonical skill envelope is Task plus handoff path, with PreToolUse prompt injection and authority checks on that Task call (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`).

8. **Update reference index only where needed.** If the fixture folder or verifier script is added, update `.claude/docs/reference-index.md` so the design-create-components row remains useful for future grounding. Do not add broad documentation elsewhere unless a touched file's related-docs relationship changes.

# Risks

1. **The implementation brief is still placeholder text.** If implementation starts from the current `implementation/plan.md`, the implementer may miss acceptance details that only exist in the planning plan. The synthesis pass must rewrite it before execution.

2. **A verifier can create false confidence.** There is no existing executable `design-create-components` runtime in `scripts/`; the skill is markdown-driven. A new verifier should validate the static contract and fixture expectations, not claim full end-to-end skill execution unless implementation also creates a real executable pipeline.

3. **Classifier ambiguity can reintroduce the original bug.** The page-token field and accepted values must be explicit. If the implementation says "shop-related" without naming `page_type`/`template` handling and the accepted tokens, future runs can miss product/category/cart/checkout pages again.

4. **Injected shapes need stable provenance.** The Step 0 entries should be visibly page-type-derived, use `source: content` per the synthesis, and carry notes pointing back to the contract row. Otherwise later readers may treat them as arbitrary invented components.

5. **Bug 2 remains behavior-by-runbook.** That is acceptable for this issue because the hook stream cannot reliably detect inline execution intent, but the implementation should be blunt in all three runbook surfaces so future orchestrator behavior has no ambiguous lane.

# Simpler Alternative

The simpler but weaker implementation would be doc-only: add the contract table, gap-analysis Step 0/3.6 prose, prep hint, `SKILL.md` note, and orchestrator prohibitions, then verify with `rg` plus `skills:scan`/`framework:verify`. I do not recommend stopping there because the planning synthesis explicitly calls for an acceptance fixture and verifier, and a small static verifier gives future reviewers a deterministic check without adding runtime machinery.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it no longer contains pending scope, deliverable, risk, checklist, grounding, or doc/code tension sections.
- [ ] Add the E-commerce Coverage Contract to `.claude/skills/design-create-components/kit/contracts.md` after Navigation Coverage.
- [ ] Include exact trigger tokens, required shape types, required component IDs, taxonomy categories, and halt wording in that contract.
- [ ] Update `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` to derive `ecommerce_page_types` from `pages[]` before gap-analysis.
- [ ] Update `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` with Step 0 inventory injection and Step 3.6 coverage verification.
- [ ] Add the `HALT: ECOMMERCE_COVERAGE_FAILED` validation row.
- [ ] Add only the planned naming-preference sentence to `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md`.
- [ ] Confirm `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md` is unchanged.
- [ ] Update the Content shape coverage universal-rule row in `.claude/skills/design-create-components/SKILL.md`.
- [ ] Add `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/` with shop-present and shop-absent expectations.
- [ ] Add `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` as a deterministic static contract/fixture verifier.
- [ ] Patch `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/invoke-contract.md`, and `.claude/workflow/orchestrator/delegation.md` with the inline-execution prohibition.
- [ ] Confirm `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` and `.claude/hooks/pretool/pretool-task.ts` are unchanged.
- [ ] Confirm `_principles/principles-design.md` is unchanged.
- [ ] Update `.claude/docs/reference-index.md` if new fixture or script surfaces need to be discoverable.
- [ ] Run `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is directionally strong on execution detail. I agree with four pieces outright:

1. `phases/whole-skill-default.md` is correctly resolved to `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`.
2. The e-commerce classifier should sit after the existing IA navigation pass as a new Step 4f, because Step 4e is already the local pattern for deriving requirement arrays before `analysis/gap-analysis`.
3. The verifier should not pretend to spawn the prompt-native skill end to end. It should be a deterministic contract/fixture verifier, which matches the framework's layered validation model and skill-specific verification gate pattern (`.claude/docs/validation.md`).
4. Bug 2 remains a three-runbook documentation repair, with no hook engine change. The canonical framework skill envelope is Task plus handoff path, and native `Skill` rejection must not turn into manual inline execution (`.claude/workflow/orchestrator/invoke-contract.md`).

The main disagreement is Claude's proposed classifier fallback. Claude found an important contract gap: `arch-create-ia` documents template and pageType concepts, but the design-component handoff does not clearly guarantee `pages[].page_type` today. That finding belongs in the implementation synthesis. I do not think the answer should be Claude's full Option C as written: project-declared `shop_page_types` plus broad slug regex fallback plus a deferred IA emission change. That creates a new IA-side override shape inside an issue whose planning non-goals explicitly avoid expanding the work into upstream skill/schema changes, and it makes URL text a behavioral trigger for component coverage.

The safer synthesis should be narrower:

- The E-commerce Coverage Contract should name the existing IA template vocabulary as the conceptual source: `PRODUCT`, `CATEGORY`, `COLLECTION`, and `FUNCTIONAL`, with lower-case normalized tokens inside `design-create-components`.
- `whole-skill-default` Step 4f should read only fields already present in the active `pages[]` handoff objects or content manifest scope: prefer explicit `page_type`/`pageType`, then `template`/`unit_type`-style template values, and normalize known e-commerce template tokens.
- Slug matching should be fixture-only or last-resort diagnostic prose unless the implementation synthesis can point to a current framework contract that makes `slug` a safe classifier field. The framework already treats handoff/input contracts as the authoritative execution surface; deriving shop behavior from URL text risks accidental triggers on non-shop projects (`.claude/workflow/skill-shape-contract.md`).
- If the current handoff does not carry enough typed information to detect product/category/functional pages, the implementation plan should record a doc/code tension and require explicit template tokens in the fixture handoff, not invent a new `shop_page_types` IA deliverable shape in this issue.

Claude's recommendation to wire a new `package.json` script also needs tightening. Adding `design-components:verify-ecommerce` is reasonable, but wiring it into `framework:verify` in this same issue should be a synthesis decision, not an automatic implementation step. The planning deliverable requires the verifier; it does not clearly require changing the global verification pipeline. Given the issue is already touching a prompt-native design skill and orchestrator runbooks, I would keep the new verifier directly runnable and only add it to `framework:verify` if the synthesis explicitly accepts the extra global gate.

I also disagree with Claude's proposed "shop-negative fixture byte-identical to equivalent run without the new code path" requirement. Because this skill is prompt-native and the verifier is static, byte identity is not a realistic or meaningful assertion unless implementation builds an executable pipeline it otherwise does not need. The correct additivity assertion is narrower and testable: non-shop inputs derive an empty `ecommerce_page_types` array, Step 0 performs no inventory injection, Step 3.6 performs no halt check, and no e-commerce component IDs appear in expected output.

Where Claude improves my independent position is the execution ordering. I would adopt Claude's strict order through `contracts.md`, `gap-analysis`, Step 4f, prep hint, `SKILL.md`, fixture, verifier, reference index, then runbooks. That order reduces drift because the prose that cites the contract lands after the contract exists. The only adjustment is to treat reference-index updates as part of the same pass as new fixture/script creation, while still auditing at the end.

For synthesis, my recommendation is: adopt Claude's detailed insertion points and verifier honesty, reject broad slug heuristics as default behavior, reject a new IA allowlist shape for this issue, and make the implementation plan explicitly resolve the current `pages[]` token contract before execution. If that token contract cannot be resolved from existing handoff/content-manifest fields, the plan should stop at a required fixture/handoff shape and leave upstream IA emission as a follow-up, not smuggle it into the design-component patch.

## Addendum Log

- 2026-05-11: Placeholder file created during issue-creation pass.
- 2026-05-11: Initial independent Codex implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework docs, and live target surfaces; Claude's implementation consultant file was not read.
- 2026-05-11: Added Codex rebuttal addendum after reading Claude's independent implementation position only; Claude's rebuttal addendum was not read or answered.
