# Slot B: skill-model-rewrite territory map

Blind map, read and researched 2026-10-05. No other `map-*.md` was opened. Only this map and `ledger-audit-B.md` are written. Recommendations below are proposed choices, not operator answers.

The decision that reshapes the most others is **D1: what counts as preserving information, and what evidence establishes it**. The prototype's saving is reproducible, but its no-loss claim fails independent audit. Compression rules, dedupe location, examples, checklists, acceptance tests and the reduction denominator all depend on settling D1 first.

## Locks, evidence tiers and baseline

`operator` means named intake/prototype material. `practitioner` means a named first-hand team with relevant experience. `better-than-training` means inspected source, primary documentation or a reproducible measurement. Recommendations derived from these sources are identified as B's inference. No claim here relies only on `model-knowledge`.

I1. **Keep both operator locks.** Target 20–30% smaller without information loss, modernized for Opus 5.5 and Sonnet 5.5, skill by skill, passing existing tests. Fix each contradiction by choosing the correct side. Research: `operator`, `CHART.md:4-8`, `INTAKE.md:10-20`, `slots/map-request.md:13-16`, read 2026-10-05. No option below waives these requirements or makes rewriting a prerequisite for the already-handed-off #122.

I2. **The live revision differs from the request.** The request names `89714d0ae`; inspected HEAD is `debdc6494c03d745c040ae63c22228400b524bb5`. Existing unrelated work is present. Research: `better-than-training`, read-only `git rev-parse HEAD` and `git status --short`, 2026-10-05. File:line citations below refer to the inspected working tree, and the prototype audit uses the patch's own old/new Git blob identities. Each future skill baseline must be refreshed after its relevant #122 changes land.

I3. **Actual inventory:** 92 non-underscore top-level skill entrypoints, plus `_template/SKILL.md`; 1,517 Markdown files under `.claude/skills`, totaling 5,312,339 UTF-8 bytes. `_shared` contributes 1,024,307 Markdown bytes, `_principles` 16,702, `_template` 23,025, meta-create-skill 83,717 and meta-update-skill-subroutines 73,993. Research: `better-than-training`, 2026-10-05 read-only enumeration of `Path('.claude/skills').glob('*/SKILL.md')` and `rglob('*.md')`, summing `stat().st_size`. These are filesystem measurements, not a claim that all bytes are injected on each route. The injector's selection is at `.claude/skills/_shared/scripts/inject-context.ts:162-221`.

I4. **Prototype units and limits:** 173,591 → 135,049 JavaScript-length characters, 22.2% for the whole skill. Rendered default drops 19.7%, ecommerce 27.2%, national-brand 25.5%, targeted 29.5%; only default falls below 30,000. Several individual files are unchanged, SKILL.md drops 7.8%, content-hub-guide 44.2%. Research: `operator`, `slots/proto-arch-create-ia/tables.md:1-45`; `better-than-training`, in-memory patch reconstruction independently reproduces the whole-skill totals. The intake's “20–30% per route” summary (`INTAKE.md:23`) overstates default's result. Reduction is feasible, but the accepted unit is not yet defined.

## Practitioner and primary research

All sources below were opened 2026-10-05. These summaries are the source claims. Their application to this framework is B's inference.

S1. **Barry Zhang, Keith Lazuka and Mahesh Murag, Anthropic's Agent Skills authors**, [Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills), published 2025-10-16. Tier `practitioner`. They built the mechanism being used here. Their guidance favors observing representative tasks, separating mutually exclusive context and distinguishing executable scripts from reading material. This informs D4 and D7.

S2. **Prithvi Rajasekaran, Ethan Dixon, Carly Ryan and Jeremy Hadfield, Anthropic Applied AI**, [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), published 2025-09-29. Tier `practitioner`. Their first-hand work concerns context assembly and long-running Claude agents. They favor direct instructions at the appropriate specificity and preserving relevant information before eliminating redundancy. This supports validating recall before compression, not treating familiar facts as automatically expendable.

S3. **Mikaela Grace, Jeremy Hadfield, Rodrigo Olivares and Jiri De Jonghe, Anthropic eval practitioners**, [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), published 2026-01-09. Tier `practitioner`. They describe agent evaluation work with deployed teams including Claude Code and customers. Repeated trials, outcome checks and transcript review address different failure modes. This informs D7's proposed behavioral evidence.

S4. **Anthropic**, [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices). Tier `better-than-training`. Concision, task-dependent specificity, direct references, examples, workflow feedback and testing across intended models are guidance, not an instruction to delete every checklist. The page recommends SKILL.md bodies under 500 lines. This informs D2, D4, D6 and Q3. Its general permission to omit familiar explanations is subordinate to this operator's explicit no-loss lock.

S5. **Anthropic**, [Prompting Claude Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5). Tier `better-than-training`. Existing Opus 5 prompts remain a reasonable starting point. Effort and harness settings need their own evaluations. This provides no evidence for removing ordered procedure from this repository or changing model pins during a prose rewrite.

S6. **Anthropic**, [Prompting Claude Sonnet 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5). Tier `better-than-training`. Initiative varies by effort and task. The guide describes premature check-ins, unrequested additions, and verification omissions at low effort. Explicit completion, scope and verification instructions remain useful. This informs D6 and Q4.

The teams agree on lean context tested against real work. Their emphasis differs: Skills authors favor selective loading; eval practitioners require evidence that the resulting agent still succeeds. Here, deterministic injection, exact-text consumers, the no-loss lock and ordered-route contracts limit how far those general recommendations transfer. More model capability does not remove local prerequisites or process rules. No outside source examined establishes semantic equivalence for a rewrite of this particular 92-skill library.

## Inventory needed before taking forks

I5. **The context graph is larger than SKILL.md.** The builder parses its frontmatter, selects explicit/direct/blueprint routes, handles parent/worker batch maps, and emits handoff → principles → quickref/contracts → selected libraries → docs declarations for batch → unit briefs → subroutines. Research: `better-than-training`, `inject-context.ts:97-154,156-221,235-237`. It does not recursively inline every linked shared Markdown file. For example, `_shared/common-boilerplate.md:3-4` explicitly defines references, and IA SKILL.md has such links. Inventory both directly injected files and execution-time reads. The builder returns no skill body; normal Skill invocation reads SKILL.md separately, while `--render` uses the worker body (`inject-context.ts:248-260`).

I6. **Frontmatter is executable configuration.** Routes, input manifests, produced artifacts, docs declarations, batch reads and model/effort are parsed by `.claude/hooks/infrastructure/skill-registry.ts:255-263,270-300,447-453`; subroutine `outputs_written` is consumed at `.claude/hooks/infrastructure/subroutine-registry.ts:107-145`. Array order controls selection at `inject-context.ts:149-153,219-221`. These require value/shape preservation unless an explicit contradiction resolution changes them. Rewording YAML descriptions is not equivalent to renaming keys, routes, enums, paths or altering order.

I7. **Human-looking Markdown has machine consumers.** This is the concrete starting inventory, not an exhaustive parser audit of all 92 skills.

| Finding | Consumer and file:line | What must remain compatible |
|---|---|---|
| I7a Classification table | `.claude/skills/test-content-quality/scripts/render-ready-core.ts:56-75` | Literal `**Classification rules:**`, following pipe table, condition/pageType columns and condition text used to derive standard slugs. Missing marker silently returns an empty set. Preserve behavior and the resulting slug set, not just a similar-looking table. |
| I7b Catalog | `.claude/hooks/scripts/scan-skill-shape.ts:357-404`; `meta-update-skill-subroutines/subroutines/updater/skill-table.md:76-104` | `## Subroutines`, pipe table with `id`, valid IDs and catalog/file correspondence. The updater expects six named columns and refuses an absent section. |
| I7c Cross-skill prose | `.claude/hooks/scripts/scan-skill-shape.ts:155,585-608` | A literal canonical-lane sentence within the recognized directive's adjacent block/cell. A meaning-preserving paraphrase can fail `skills:scan`. This conflicts with the operator's function-over-wording principle and needs an explicit treatment under D2. |
| I7d Blueprint coverage | `.claude/hooks/infrastructure/phase-contracts-coverage.ts:98-108,163-205,276-278` | `## Phase Contracts`, named subheadings, exact ordered column names and populated references/IDs/evidence paths. These are data tables, not disposable narration. |
| I7e Section upkeep text | `.claude/hooks/scripts/scan-section-shape-alignment.ts:320-328` | Literal `section-shape-alignment`, script path and `meta-create-blueprint; meta-update-skill-subroutines` in blueprint text. Renaming or paraphrasing can fail an existing check. |
| I7f Injector call | `.claude/skills/_shared/scripts/inject-context.ts:251-259`; #122 `paged-injection/brief.md:10-17` | Live code currently recognizes exactly one injector line for slot rendering. #122 owns the replacement by ten ordered page lines. Freeze the final shipped mechanism, not the prototype's obsolete single-line form. |
| I7g Model pins | `.claude/workflow/scripts/contracts-verify.ts:352,473-481,521-531`; `.claude/skills/_template/SKILL.md:25-26` | Oracle model/effort and template pins. Relevant skills already name the 5.5 family. “Modernization” is not authorization to retune efforts or switch assigned models. |
| I7h Hash-bound prompt bytes | `.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts:14-20,46-52,74-84` | Cadence prompt templates determine SHA-256 fixture filenames and the stored prompt hash. Even semantically equal prose changes these identities. Canned model results cannot be silently relabeled as results from a new prompt. |
| I7i Runtime/checksum text identities | `.claude/hooks/infrastructure/hash-canonical.ts:42-59`; `.claude/hooks/infrastructure/checksum-utils.ts:60-61,214-223` | Markdown hashes normalize whitespace in one path; registry checks use content identities. Inspect the actual owner and updating rules for each affected file rather than assuming every Markdown file is byte-frozen. |

Every row is tier `better-than-training`, read 2026-10-05. Exact syntax/data needs mechanical checks. Prose equivalence needs agent judgment. Keeping a table byte-stable in the prototype (`report.md:36`) was a conservative experiment choice, not proof that all output templates must remain byte-identical forever.

I8. **Existing tests establish different things.** Research: `better-than-training`, `package.json:8-13,149-162`; `.claude/hooks/tests/inject-context.test.ts:87-105`; `.claude/hooks/tests/scan-context-loading.ts:112-168,198-240`; `.claude/skills/test-content-quality/test/run-fixtures.ts:17-18`.

| Existing check | What inspected code proves | What it does not prove |
|---|---|---|
| hooks:selftest / hooks:parity | Hook and enforcement behavior for covered fixtures | Opus/Sonnet interpretation of newly compressed prose |
| hooks:verify-libraries | Library existence, declared targets, complete conditional-load coverage | Library meaning, all downstream shared reads, or fact visibility to the final model |
| contracts:verify | Config/model pins and contract/reference conformance checked by its code | Equal generated deliverables or no semantic loss |
| skills:scan | Catalog/shape/size/static-dispatch and canonical-lane checks | Consistent instructions or preserved numeric/optional conditions |
| sections:scan | Declared section-shape vocabulary, fixtures and blueprint upkeep references | General prompt quality or all skill behavior |
| test:* fixture suites | Concrete script/validator results on their input corpus | A model rerun, unless the suite actually invokes that model |
| Hash-named canned prompt fixtures | Existing canned artifacts bind to existing template bytes | Behavior of a changed prompt without fresh evidence |

There are 181 package scripts, 142 named `test:*`, measured from current package.json. `framework:verify` is materially broader than `hooks:verify`; the prototype only records the latter plus selected checks (`report.md:17-18`). “All existing tests” needs an exact command/coverage inventory. Some checks write reports, such as `scan-context-loading.ts:240`, and content fixtures use `.temp`. None were run during this two-output-only map.

I9. **Prototype audit finding:** [ledger-audit-B.md](ledger-audit-B.md) records 30 confirmed losses/meaning changes, deletion of 14 subroutine validation reviews, five additional interpretations needing decisions, and reachability/method limits. Examples include optional addon account pages becoming unspecified in optionality, a tree-child filter losing `p !== hub`, root-relative URL examples changing, and deleted schema example values. Research: `operator` patch evidence and `better-than-training` in-memory reconstruction, 2026-10-05. This disproves accepting the ledger itself as sufficient evidence. It does not demonstrate actual model regressions.

## Material forks and options

### D1 Conservation contract and proof

**Question:** Does no-loss mean every authored fact, condition, example and reason remains explicitly represented, or only task behavior appears equivalent even when text relies on model knowledge?

Research: `operator`, `INTAKE.md:15,20`; prototype `report.md:6,21`; audit F1–F25. `practitioner`, S2–S3. This is the fork with the widest effect.

- **O1 recommended:** Preserve every distinct source proposition, including its force, predicate, scope, units, exceptions, examples and rationale, except an explicitly chosen contradiction correction. Allow concise rewording and verified duplicate removal. A source-first fact inventory plus independent semantic audit establishes textual conservation; representative outcomes establish behavioral confidence. Cost: detailed review.
- **O2:** Judge conservation only through behavior on a selected corpus and let model knowledge substitute for familiar explanations/examples. Cost: omissions outside the corpus remain unproven. This interpretation requires explicit operator reconciliation with the current no-loss wording. It is not authorized by the prototype.

Pitfalls removed by O1: F1 optionality, F24 algorithm selector and F3–F5 rationale/example losses must have visible after-locations. Exact word matching is used only where a literal command/data consumer needs it. Contradiction resolutions carry explicit approved deltas rather than silently discarding one side.

### D2 Executable text boundary

**Question:** Must the rewrite preserve all existing Markdown interfaces, or can a named text consumer be changed to permit a meaning-preserving rewrite?

Research: `better-than-training`, I7a–I7i; `operator`, function-over-format instructions. B infers two valid implementation envelopes, both retaining existing-test requirements.

- **O1 recommended:** Inventory each consumer first. Preserve parsed keys/IDs/shapes and expected outputs, keep exact checked prose where currently necessary, and rewrite surrounding prose. If a frozen island prevents a correct contradiction repair, expose that specific collision as its own fork before implementation.
- **O2:** Permit narrowly scoped producer/consumer changes for an identified literal-prose coupling, using structural/semantic-function checks and preserving every existing test's meaningful requirement. Cost: code changes and broader verification beyond prose. This is a separately charted outcome, not automatic scanner cleanup.

Pitfalls removed: changing Classification marker cannot silently disable slug protection; changing hash-bound templates cannot launder old canned results as new ones. An existing test that literally pins a wrong fact is a material collision requiring an operator decision, never a reason to weaken the test or retain a known contradiction unnoticed.

### D3 Correct side of each contradiction

**Question:** Which authority and intended behavior resolves each conflict, including mismatches between examples, process text and machine consumers?

Research: `operator`, `CHART.md:13-23`; `better-than-training`, file evidence below. Fixing all contradictions is taken. The correct answers remain open. B recommends independent per-skill decisions backed by downstream consequences, not “contracts always wins” or majority-of-copies voting.

| Existing reference | Options that change behavior | Evidence and trap to remove |
|---|---|---|
| C1 Policy-page type | Shipping/returns use SECONDARY prose wrapper, or FUNCTIONAL commerce template | `kit/process-ecommerce.md:70-71`, `mapping/commerce-pages.md:49-50`, `kit/contracts.md:46-47`. Choose type, pageType, emoji, indexing and template composition together; type alone does not decide indexability. |
| C2 Pillar length | 2,000–4,000, 2,000–5,000, or a documented scoped distinction | `libraries/content-hub-guide.md:36`, `mapping/content-hub.md:26`. Choose one meaning and apply it in both runtime locations. |
| C3 About type/icon | CUSTOM About everywhere, SECONDARY by intended scope/content, or explicit scoped classification | `SKILL.md:297`, architecture-template-b2b `:51`, b2c `:48`, ecommerce `:58`, physical-location `:41`. The live examples use 📄 **SECONDARY/SECONDARY**, not CUSTOM with a wrong icon as the chart shorthand suggests. Set TYPE and pageType separately and align emoji to TYPE. |
| C4 Home TYPE versus pageType | HOME TYPE with CUSTOM pageType, or a deliberate alternative representation supported downstream | `kit/process-local.md:35,143`, `architecture-template-physical-location-business.md:35`, `SKILL.md:296`. Two columns encode different concepts. Check that distinction before treating every CUSTOM mention as the same conflict. |
| C5 Business-type step | Keep detection in Step 2 and correct the Step 1 pointer, or deliberately move detection earlier | `detection/business-type.md:9`, `SKILL.md:252-276`. Check startup/validation order before a numeric-reference repair. |
| C6 Catalog depth | Three size bands, five bands, or separate taxonomy depth and URL depth tables with explicit counting | `mapping/product-catalog.md:25-29`, `libraries/ecommerce-ia-guide.md:26-32`. Resolve inclusive 500 boundaries and whether nodes or edges are counted. Do not flatten different concepts simply because both say depth. |
| C7 Ecommerce maximum | Default three segments with specific four/five exceptions, or all catalog URLs may use five | `structure/url-design.md:34-38`, `kit/contracts.md:70-74`, `kit/process-ecommerce.md:127`. A standard and a maximum may coexist; name permitted exceptions rather than infer contradictory numbers. |
| C8 B2C final nav action | Contact/Sign Up, Sign Up/Get Started, or a scoped rule | `kit/contracts.md:88`, `kit/process-national.md:121`. Choose conversion intent and applicability, then consistent output examples. |
| C9 Analytics identical routes | Document intentional aliases, differentiate advertised outcomes, or retire an alias with callers migrated | `arch-create-analytics-config/SKILL.md:157-168`. Identical target arrays do not by themselves prove a contradiction. First inspect callers and the post-#122 route contract. Required-route enforcement and analytics install already have owners in #122. |

All skill paths in C1–C8 are relative to `.claude/skills/arch-create-ia/`. All rows are `better-than-training`, read 2026-10-05. B's inference is that C3/C4/C6/C7/C9 need more precise definitions before side selection. This does not cancel the fix-all lock.

Audit F14/F23/F29/F30 expose further source tensions about description openings, allowed solution overlap, recommendation strength and cadence. Detection ordering also differs: quickref tests ecommerce first (`kit/quickref.md:20-31`), whereas business-scope checks local first (`detection/business-scope.md:74-80`). Determine whether that is merely an inspection order or a conflicting routing priority before classifying it as another contradiction. The request's C1–C9 list is not a complete contradiction inventory. Each skill needs its own search for such conflicts before a rewrite is accepted.

### D4 Canonical rule location and route availability

**Question:** Should duplicate rules be consolidated only inside their skill, or shared across skills when consumers can all reach the canonical definition?

Research: `operator`, `report.md:38`; `better-than-training`, `inject-context.ts:100,165-179,248-260`; `practitioner`, S1. B infers availability is the controlling condition.

- **O1 recommended:** Consolidate exact semantic duplicates to an already-loaded owner per skill/route. Keep a pointer where the procedure needs it, and verify normal, targeted, parent/worker and resumed invocations receive or read that owner.
- **O2:** Consolidate cross-skill rules into `_shared` with explicit consumers and validated reads/loading. Cost: shared fan-out and coordinated consumer changes. “It exists somewhere” cannot establish that it is available during execution.

Pitfalls removed: a targeted route cannot lose a validation rule when its whole-skill checklist is skipped; a worker-body render cannot assume its parent SKILL.md body is included. Whole-library dedupe by string equality can merge facts with different scope, qualifiers or execution timing and must be rejected.

### D5 Reduction denominator and baseline

**Question:** What object must be 20–30% smaller: each complete skill, each injected route, or the complete authored corpus including shared material?

Research: `operator`, `CHART.md:7`, prototype `tables.md:1-45`; `better-than-training`, I3–I4 and #122 `paged-injection/brief.md:10-12`.

- **O1 recommended:** Set a reproducible before/after aggregate for each skill's owned Markdown, with shared documents counted once in their own work unit. Also record each rendered route and batch envelope in JavaScript length. Choose explicitly whether the 20–30% band applies to each skill or total corpus, and how unchanged executable islands count.
- **O2:** Require the band on every route. Cost: repeated shared text changes affect many routes differently, and an already-minimal route may have no safe 20% saving. If adopted, expose those cases before promising a per-route target.
- **O3:** Use a corpus aggregate plus per-skill size reporting. Cost: large savings can hide unreduced individual skills, so skill-by-skill completion still requires separate semantic and test evidence.

Pitfalls removed: no counting moving text as deletion, charging the same shared saving 92 times, comparing UTF-8 bytes with UTF-16 page limits, or using line count as a token proxy. After repairing the prototype's losses, remeasure rather than carry forward its 22.2% result as accepted.

### D6 Model-specific modernization envelope

**Question:** Should one body serve both named models, or should content/instructions diverge by model?

Research: `better-than-training`, S5–S6; local pin consumers I7g; `operator`, `INTAKE.md:15`. General prompting advice is not proof that this skill's process should change.

- **O1 recommended:** One concise, explicit process for both models. Preserve dispatch limits, startup, ordering, halts, output definitions, uncertainty behavior and completion verification. Reword repetition/emphasis only when semantics remain. Keep existing pins/effort assignments. Test observed differences before adding model-specific instructions.
- **O2:** Model-specific variants or conditional instruction blocks. Cost: two contracts can drift, route/context assembly changes and both branches need continuing evaluation. Only choose this for an observed incompatibility a shared formulation cannot solve.

Pitfalls removed: broad “use judgment” does not replace a required ordered route; removal of shouting does not erase a hard prohibition; “general knowledge” does not waive D1. Effort retuning, API migration and host progress-message rendering are outside a prose-only rewrite unless separately requested and charted.

### D7 Acceptance beyond unchanged tests

**Question:** What behavioral evidence accompanies each skill's existing deterministic checks?

Research: `operator`, `INTAKE.md:12,20`; `better-than-training`, I8; `practitioner`, S3; model docs S5–S6.

- **O1 recommended:** First enumerate every existing suite and its consumers. Require source-fact audit, parser/output/shape checks, and before/after representative trials on both intended models for each rewritten skill, covering the routes/branches it actually advertises. Record model ID, effort, host, context, seed inputs, transcripts, outputs, failures and repeated-trial count. Exact trial count and acceptable outcome variance are a fork, not an invented constant.
- **O2:** Source audit plus all existing deterministic tests, with model trials only on a selected canary subset. Cost: cheaper evidence but less support for “relevant for both models” on untried skills. State that limit explicitly.

Pitfalls removed: tests must retain meaningful assertions; no test-file edits that merely match new prose. A benign normal case does not cover ambiguity, failure paths, optional flags, targeted dispatch, resume and late-context rules. Use semantic graders for instruction following and outcome validity, not exact output wording. Separate an existing baseline failure from a new rewrite regression without claiming the skill passes until the required checks do.

### D8 Authored instruction versus runtime data

**Question:** What does “everything inject-context injects” mean for handoffs, unit briefs and external documentation?

Research: `operator`, `INTAKE.md:4`; `better-than-training`, `inject-context.ts:181-206,235`; `_template/SKILL.md:62-67`.

- **O1 recommended:** Rewrite repository-owned instruction sources and generating templates. Treat actual handoff values, customer data, generated unit artifacts and third-party source documents as input evidence whose fidelity must remain. Inventory their templates/schema/descriptions separately from their runtime contents.
- **O2:** Include a redesign of generated handoff/brief representations. Cost: producer/consumer migrations and potential data loss beyond a skill prose rewrite. Chart those outcomes explicitly before touching them.

Pitfalls removed: a factual customer record cannot be “optimized” into changed input; a docs declaration is not the retrieved provider text. Version_source values and lookup boundaries remain accurate. References read at execution must be counted even when the builder does not inline them.

### D9 Authoring and regeneration

**Question:** Should authoring tools/templates be rewritten before consumer skills or after a representative pattern has passed acceptance?

Research: `better-than-training`, `meta-create-skill/SKILL.md:111-145`, `_template/SKILL.md:10-24,68-72`, `meta-update-skill-subroutines/subroutines/updater/skill-table.md:76-96`. The creator prescribes new skill shape, descriptions and final checks. The template still documents implicit default routes, which #122 owns correcting.

- **O1 recommended:** Set conservation/interface rules, validate a corrected representative skill, then update creator/updater/templates to generate that accepted pattern before rolling through the rest of the library.
- **O2:** Rewrite all consumers first and reconcile authoring machinery last. Cost: new/updated skills can recreate removed repetitions or older instructions during the migration.

Pitfalls removed: authoring examples, placeholders and catalog conventions remain compatible with their scanners. Do not treat template placeholders as unfinished implementation. No global formatting doctrine is imposed solely to make generated text match one rewrite.

### D10 Shared ownership, delivery size and lifetime

**Question:** How are shared instruction files and their consumers divided into independently checkable outcomes while maintaining skill-by-skill charting?

Research: `better-than-training`, I3/I5; `operator`, `INTAKE.md:12`. B infers shared fan-out is a real dependency, whereas touching neighboring files is not necessarily one.

- **O1 recommended:** Shared-file changes get an explicit owner, consuming skills and acceptance evidence. Each skill retains its own inventory, contradictions, rewrite, tests and verdict. A consumer depends on a shared change only when it uses the new rule/location.
- **O2:** Broad family/corpus batches with individual skill acceptance records. Cost: larger failure diagnosis/rollback surface. Atomic delivery is required when a consumer and its changed shared interface cannot function separately.

Pitfalls removed: no multiple incompatible rewrites of `_shared`; no shared saving counted repeatedly; no freezing an entire 92-skill rollout behind unrelated leaf timing. Require inspection/rebaseline after upstream changes rather than asserting evidence from an older blob applies to new content.

### D11 Freshness and correctness of external claims

**Question:** Is modernization limited to model-facing expression, or does it include updating dated domain/provider guidance when that changes a skill's procedure?

Research: `operator`, `INTAKE.md:15`; `better-than-training`, prototype `rewrite.patch:1757` retains pagination `rel=next/prev` search-engine guidance and `:2442` retains a duplicate-content-penalty rationale. These examples establish that the skill contains externally checkable claims, not that those claims are correct or incorrect. S4–S6 are model guidance, not domain authority.

- **O1 recommended:** Preserve correct process and research suspected conflicts or stale facts individually, using the primary provider/domain source and date. Explicitly decide any behavior-changing correction before the skill rewrite. Keep lookup/version declarations current without inventing retrieved evidence.
- **O2:** Restrict this pass to expression plus internal contradictions, and chart any independently confirmed stale domain behavior separately. Cost: “modernized” then means model relevance, not certified current domain advice. This boundary must be explicit.

Pitfalls removed: choosing a contradiction side by current model intuition; silently “correcting” SEO/provider instructions during compression; deleting a questionable rationale to avoid deciding whether it is true. No outside operation/procedure is committed to implementation without the chart door's required proof where applicable.

## Practitioner questions to use when researching rounds

Q1. **What is a fact, and where can an omission hide?** Count predicates, force, values/units, exceptions, timing, examples and reasons. Test whether “only if” preserved “if, then create.” Research: `operator` prototype patch and audit F1/F21; `practitioner` S2. This decides D1's audit unit.

Q2. **What does the model actually receive for each invocation mode?** Compare normal skill, direct route, targeted subroutine, batch child and resumed run. Research: `better-than-training`, `inject-context.ts:97-237,248-260`; `practitioner` S1. This decides safe canonical homes under D4.

Q3. **Which procedure is fragile enough to retain exact execution detail?** A missing selector can create a hub self-child even when prose sounds equivalent. Research: `operator`, audit F24, `rewrite.patch:4255`; `better-than-training`, S4. This refines D2/D6 and challenges blanket pseudocode-to-prose conversion.

Q4. **Does either named model skip prerequisites, expand scope or stop before verification?** Record outcomes and traces at the intended effort instead of assuming model capability eliminates guards. Research: `better-than-training`, S5–S6; `practitioner`, S3. This settles D6/D7's model trials.

Q5. **What happens when tests pass but the rule vanished?** The Classification parser can return an empty set without an error. Research: `better-than-training`, render-ready-core `:56-59`, I8. Grading needs positive coverage and valid final outcomes, not only an exit-zero report.

Q6. **Are contradictions different scopes or actually incompatible commands?** Distinguish TYPE/pageType, taxonomy depth/URL depth, optional/recommended/required, and aliases/outcomes before choosing authority. Research: `better-than-training`, C3–C9 citations; `operator`, audit F26–F30. This avoids destructive “fixes” based on overloaded terms.

Q7. **Will new skills and later edits regenerate the old problem?** Compare accepted rewrite patterns with creator/updater/templates and consumers' parsing rules. Research: `better-than-training`, D9 citations; `practitioner`, S1. This settles migration order and continuing ownership.

Q8. **How much saving is real after repairs and upstream merges?** Measure corpus once and every route separately, preserving UTF-16 page-limit units and distinguishing token cost. Research: `operator`, tables `:1-45`; `better-than-training`, #122 paged brief `:10-12`. This settles D5 without implying compression replaces paging.

## Pitfalls over the lifetime of the rewrite

These are B's inferences from the cited mechanisms. Every removal mechanism must be carried into the relevant leaf, not left as a caution.

| Risk | Now and later | Removal mechanism and research |
|---|---|---|
| R1 Clause-level loss | Missing optionality/selector today; later rewriters learn an unsafe compression rule | Source-first facts, independent changed-clause audit, named dispositions for additions/corrections. `operator`: patch/audit F1/F24. |
| R2 Stranded canonical facts | Full route succeeds while targeted or batch consumers miss the rule | Verify reachability for all actual consuming modes. `better-than-training`: inject-context `:165-179,248-260`. |
| R3 False behavioral confidence | Validator fixtures pass while a model drops steps or broadens scope | Existing suites plus semantic outcome/trace trials on both models. `practitioner`: S3; `better-than-training`: I8/S6. |
| R4 Frozen wrong interface | Literal checks preserve a known contradiction, or prose change bypasses a silent parser | D2 producer/consumer inventory and explicit collision fork, preserving test function. `better-than-training`: I7a/I7c/I7h. |
| R5 Example drift | Correct instructions coexist with incorrect shortened examples that models copy | Resolve type/icon/path/example values with the rule in the same accepted outcome. `operator`: audit F22; `better-than-training`: C3 sources. |
| R6 Removed final review | Repeated checks disappear from targeted paths | Keep a reachable completion-verification instruction without duplicate prose. `operator`: audit F25; `better-than-training`: IA dispatch contract. |
| R7 Shared blast radius | One rewrite changes many skills; later edits disagree with local copies | One owner, consumer inventory and tests for changed shared facts; dedupe only equal scoped rules. `better-than-training`: I3/I5. |
| R8 Measurement incentives | Move text elsewhere, compress lines, or delete reasons to hit a percentage | D5 denominator and owned-file accounting, audit before celebrating saving. `operator`: tables `:10-45`; audit F3–F10. |
| R9 Concurrent baseline drift | #122 moves/splits/routes source while a rewrite works on older text | Rebaseline only affected skill/shared consumers after relevant merges; rerun changed evidence. `operator`: handed-off issue; `better-than-training`: overlap table below. |
| R10 Recurrence through authoring | New skills restore old repetition, single-line injector wording or incompatible tables | D9 accepted pattern propagated through creator/updater/templates after #122's mechanism changes. `better-than-training`: meta-create `:111-145`, template `:68-72`. |
| R11 Dated model doctrine | Aggressive global prompting edits become wrong on a later model | Keep short sourced recommendations distinct from invariant process; re-evaluate observed model differences. `better-than-training`: S5–S6. |
| R12 Data/provenance corruption | Runtime business data or canned model results get rewritten/relabelled | D8 owned instruction boundary, record actual prompt identity and fresh result evidence. `better-than-training`: inject-context `:192-206,235`, fixture hash test `:46-84`. |

## Boundary with fork-context-size

All rows below are tier `better-than-training`, read 2026-10-05 from the already-handed-off briefs. Ownership stays there. This chart consumes the resulting mechanisms and rewrites their authoritative instructional text only after it is stable.

| Related leaf | Owned outcome and overlap |
|---|---|
| paged-injection | Ten ordered ≤28,000-character pages, fingerprints, loud size failures, injector lines/settings/static checks. `issues/open/fork-context-size/paged-injection/brief.md:4,10-18`. Rewrite must not restore a one-line injection pattern or merge enormous prose into a line beyond page payload. |
| host-version-floor | Refusal below Claude Code 2.1.280. `host-version-floor/brief.md:4,10-11`. No alternate host-floor design here. |
| extension-routes | Contribution/inserted-phase contracts and named extension routes. `extension-routes/brief.md:4,10-13`. Preserve final declarations and downstream references. |
| substrate-verify-route | Real substrate verifier route and blueprint binding. `substrate-verify-route/brief.md:4,12`. Do not invent another verifier route during prose modernization. |
| component-build-split | Whole-build jobs moved without rewording into job subroutines, route/phase ownership and verification split. `component-build-split/brief.md:4,10-15`. Rewrite the post-split job files rather than duplicating the old monolith. |
| delivery-live-check | Transcript/page fingerprint completeness and slot release on page failure. `delivery-live-check/brief.md:4,6,13`. Prose shortening cannot replace runtime delivery verification. |
| batch-size-fit | Regroup runtime unit briefs against actual fit. `batch-size-fit/brief.md:4,6,9`. Rewriting a static skill is not proof every runtime batch fits. |
| analytics-early-install | Analytics installation from supplied IDs at page-assembly-prep and execute-phase GTM decision logging. `analytics-early-install/brief.md:4`. This owns install sequencing. C9 semantic alias review must respect it. |
| route-required | Explicit phase/direct routes, caller changes, removal of silent default fallback and contract verification integration. `route-required/brief.md:4,12-17`. This owns route configuration fixes, including authoring references. |
| context-acceptance | Live host/run evidence for paging, refusal, slot release and split routes. `context-acceptance/brief.md:8,14-17`. Those proofs establish delivery properties, not semantic equivalence of this rewrite. |

There is no need to serialize all rewritten skills behind all ten leaves. A skill that consumes a changing mechanism or moved file waits for that actual dependency. Independent skills can be charted and rewritten against a stable baseline. Research: `operator`, `INTAKE.md:24-25`; B inference from the distinct owned outcomes above.

## Proposed order of forks and work

A1. **Take D1 first.** Set the conservation/contradiction exception contract and repair the prototype audit evidence before declaring its rewriting rules accepted.

A2. **Take D2, D8 and D5 next.** Establish the authored surface, executable islands and size denominator before promising savings or authorizing broader code changes.

A3. **Take D6 and D7.** Select common/model-specific instruction policy and exact acceptance evidence, including existing-test inventory and model-run coverage/cost.

A4. **Take D4 and D10.** Choose safe canonical locations and shared-file ownership. Then establish real dependencies on the final #122 surfaces. These determine independent delivery units.

A5. **Run D3 and D11 per skill.** Start with IA because it has concrete prototype evidence. Settle C1–C8, clarify C9's route semantics after its related changes, and search for additional contradictory scopes/conditions in each skill. Every contradiction has a correct side and a recorded downstream effect before its rewrite proceeds.

A6. **Validate a corrected representative outcome, then take D9.** Use that proven pattern for creator/updater/templates before continuing skill-by-skill. Shared rules get their own owner and consumer checks, with compatible outcomes delivered together when needed.

A7. **Repeat the skill acceptance cycle.** Inventory → resolve contradictions → rewrite → independent semantic audit → existing tests → chosen behavior trials → source/route size measurement → accepted verdict. Preserve current source identities and recheck only evidence invalidated by later changes. Final corpus acceptance confirms all 92 skills, owned shared/injected instruction sources, authoring surfaces and their consumers were covered.

These are proposed next rounds, not permission to begin implementation or widen this two-file task. The remaining decisions are material enough that an implementer should not be left to guess.
