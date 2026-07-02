# Position

The implementation phase is correctly open as `I-draft`, but the current implementation brief is still a scaffold and must not be used for code execution yet. Codex's position is to synthesize it into a freeze-first execution plan that inherits the planning decision, records the five freeze artifacts before any edits, and treats every file change as behavior-preserving polish with a parity note and a named gate. `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/implementation/plan.md`, `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/planning/plan.md`, `.claude/docs/quality-standards.md`

The execution plan should preserve the planning synthesis exactly: no library API changes, no subroutine ID changes, no `common-boilerplate.md` anchor changes, no scanner-matched string changes, no `_principles` policy changes, and no consuming-skill edits. The live scanner and shared surfaces make these real contracts: `scan-skill-shape.ts` hard-codes the 500-line threshold, migration statuses, `## Subroutines`, and `handoff.subroutines`; `section-shape-contract.ts` exports the public section-shape vocabulary; `common-boilerplate.md` exposes the anchor IDs consumed across skills. `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/_shared/common-boilerplate.md`

The implementation plan should resolve one path vocabulary mismatch before execution: the structural candidate called `digital-pr-angle-library.md` lives under `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`, and the reference index names the containing library as `digital-pr-angles`. The candidate can stay in scope, but the executable plan should use the live path and require a consumer-reference check before any split. `.claude/docs/reference-index.md`, `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`

# Recommended Direction

Rewrite `implementation/plan.md` around four execution workstreams.

First, create the freeze artifacts before touching `.claude/skills/{_shared,_principles,_template}`: export/import map, subroutine ID map, template placeholder inventory, scanner-matched string list, and `common-boilerplate.md` anchor inventory. These artifacts should be recorded in the implementation plan and reused as the diff audit at the end. `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/planning/plan.md`, `.claude/skills/_shared/common-boilerplate.md`, `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/skills/_template/SKILL.md`

Second, run code polish library-by-library instead of sweeping the whole shared tree at once. The safest order is the planning order: `secret-env`, `image-slot-coverage`, `mockup-paragraph-coverage`, `humanizer-validator`, then the two CommonJS libraries only for format/comment-level polish unless the freeze maps prove a Locked-Decision-10 restructuring case. The package scripts expose the targeted gates needed for this lane. `package.json`, `.claude/docs/quality-standards.md`

Third, run prose polish by blast radius: `_principles`, subroutines, library docs and INDEX files, `common-boilerplate.md`, then `_template`. `humanizer-contract/INDEX.md` is both prose and a machine-parsed contract, so its rule table and YAML resolver block should be byte-frozen while prose around it is edited cautiously. `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`, `.claude/docs/quality-standards.md`

Fourth, allow only the closed structural candidate list from planning, each with its specific evidence gate: OAuth refresh extraction across the three Google connector subroutines, frontmatter normalization and cookbook type correction, `verify-secret-env-index.ts` self-test split, the resolved `digital-pr-angles/digital-pr-angle-library.md` split, and `_template` dispatch-summary trimming. The connector files duplicate OAuth refresh and HALT semantics, `verify-secret-env-index.ts` keeps exported helpers plus an inline `runSelfTest`, and `_template/SKILL.md` points twice at the dispatch contract, so each candidate has a real target but still needs parity evidence. `.claude/skills/_shared/subroutines/connectors/gsc-api.md`, `.claude/skills/_shared/subroutines/connectors/ga4-admin-api.md`, `.claude/skills/_shared/subroutines/connectors/gtm-api.md`, `.claude/skills/_shared/subroutines/connectors/gsc-api-cookbook.md`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`, `.claude/skills/_template/SKILL.md`

# Risks

- The highest risk is executing from the current scaffold. It says I-draft has not begun and leaves scope, deliverables, risks, execution structure, regression checklist, and rollout notes unsynthesized, so it does not yet protect the implementation. `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/implementation/plan.md`
- Anchor or scanner-string drift would silently break consumers before tests make the cause obvious. The implementation plan should require grep-verified pre/post inventories for `common-boilerplate.md` anchors and scanner-matched strings before approving any related edit. `.claude/skills/_shared/common-boilerplate.md`, `.claude/hooks/scripts/scan-skill-shape.ts`
- Structural candidates can become scope creep if the plan treats them as approved outcomes instead of gated candidates. The implementation plan should say "attempt only if the precondition passes; otherwise record as deferred or rejected" for each candidate. `.claude/docs/quality-standards.md`, `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/planning/plan.md`
- The `patterns/index.md` requirement tension should stay deferred rather than be fixed inside this leaf, because adding tests or relaxing the stated requirement changes policy beyond the planning non-goals. `.claude/skills/_shared/patterns/index.md`, `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/planning/plan.md`

# Simpler Alternative

If implementation synthesis needs to reduce risk further, skip every structural candidate except `verify-secret-env-index.ts` self-test extraction and frontmatter normalization. That would still satisfy the core polish goal through freeze maps, prose cleanup, code clarity edits, parity notes, and targeted gates while leaving OAuth extraction, `digital-pr-angles` splitting, and `_template` trimming in the deferred-findings ledger. `.claude/docs/quality-standards.md`, `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`

# Checklist

- [ ] Rewrite `implementation/plan.md` before any code or prose edit; include `## Grounding Anchors` and `## Doc/Code Tensions`.
- [ ] Record the resolved `digital-pr-angles/digital-pr-angle-library.md` path in implementation Doc/Code Tensions.
- [ ] Add the five freeze artifacts to the implementation plan and make them the pre/post diff audit.
- [ ] Baseline the targeted gates from `package.json`: `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `validators:rule-consistency`, `sections:scan`, `skills:scan`, `test:migrate-deploy-workers:typecheck`, and `framework:verify`.
- [ ] For each changed code file, record exported API parity, consumer runner, and observable-behavior note.
- [ ] For each changed prose file, record the Part II rule applied and the frozen tokens preserved.
- [ ] Execute structural candidates only when their named precondition passes; otherwise write a deferred/rejected entry.
- [ ] Keep `patterns/index.md` policy tension deferred unless the operator explicitly changes scope.
- [ ] Finish with frozen-map grep-diffs, targeted gates, `framework:verify`, and a deferred-findings ledger.

## Rebuttal Addendum

Claude's implementation position is largely additive to Codex's freeze-first recommendation, and its three live-surface corrections should be adopted into synthesis. The subroutine freeze map must cover all thirteen live `_shared/subroutines/` partitions, not only the illustrative partitions named in the planning symptom section; the libraries inventory must include loose root-level `.md` library files as consumer-visible path surfaces; and the `_template` placeholder/scaffold inventory must include `SKILL.md`, `kit/`, `libraries/`, `scripts/`, and `subroutines/`, not only the main template file. These are not scope expansions; they close holes in the freeze artifacts needed to prove behavior preservation. `.claude/skills/_shared/subroutines/`, `.claude/skills/_shared/libraries/`, `.claude/skills/_template/`

Claude is also right that the implementation plan needs operational mechanics, especially baseline recording, failure handling, and atomic candidate treatment. The ten targeted gates and `framework:verify` resolve to live package scripts, so the synthesis should require a recorded clean baseline before edits and should mark pre-existing red gates as blocked rather than absorbing unrelated fixes into this leaf. `package.json`, `.claude/docs/quality-standards.md`

The main adjustment I would make to Claude's mechanics is to avoid turning commit granularity into a brittle requirement if implementation tooling or review batching needs a slightly different shape. The implementation plan should require checkpoint boundaries and reversible candidate steps, but it should express them as auditable execution checkpoints: each candidate lands only with its evidence gate, or is skipped with failure evidence in the deferred-findings ledger. That preserves Claude's rollback intent without making the consult synthesis depend on one exact commit choreography. `.claude/docs/framework-overview.md`, `.claude/docs/quality-standards.md`

Synthesis should therefore merge the two positions this way: keep Codex's strict scope guard, resolved `digital-pr-angles/digital-pr-angle-library.md` path tension, and structural-candidate-as-gated language; add Claude's exhaustive inventory corrections, baseline/blocker rule, generation-command requirement for freeze artifacts, and parity/deferred ledger mechanics. This produces an executable implementation brief without changing the planning decision. `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/planning/plan.md`, `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/implementation/plan.md`

## Addendum Log

- Codex initial independent implementation position written from the implementation scaffold, synthesized planning brief, and live codebase grounding (2026-07-02).
- Codex rebuttal addendum written against Claude's independent implementation position; adopted exhaustive freeze-inventory corrections with checkpoint-granularity adjustment (2026-07-02).
