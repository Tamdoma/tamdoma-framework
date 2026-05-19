# Position

Codex's implementation position is that the implementation phase should treat the synthesized planning brief as the real contract and the current `implementation/plan.md` as placeholder scaffolding. The first synthesis job is to rewrite `implementation/plan.md` into an executable plan before any `tamdoma-implement-issue` pass runs, because framework phases and checkpoints are authoritative only when the phase brief names concrete surfaces, order, and verification expectations (`.claude/docs/phase-lifecycle.md`).

The work should be implemented as one narrow framework extension: a deterministic shared validator, a thin `test-content-quality` skill wrapper, three blueprint insertions, and the minimum documentation/index updates needed to make the new phase discoverable and verifiable. This matches the framework hierarchy of workspace, blueprint, phase, skill, and subroutine, where blueprints sequence phases and skills produce one class of deliverable (`.claude/docs/llm-context.md`). It also matches the validation model: broad hook checks stay infrastructure-level, while deeper content-quality verification belongs in an explicit verification phase after risky output is produced (`.claude/docs/validation.md`).

The implementation should not try to make `write-content` smarter in this issue. Keep the existing paragraph-validation restructuring pass inside `write-content`, add only a validation-contract block to `write-content/SKILL.md`, and let the new phase be the production blocker. That keeps the writer skill's artifact-producing role separate from the testing skill's report-and-gate role, which fits the framework's skill-scope guidance (`.claude/docs/framework-overview.md`).

# Recommended Direction

Implement the shared library first, then the skill wrapper, then blueprint/docs wiring. The validator is the dependency every other surface names, so it should be the first stable surface in the implementation. The shared library should live at `.claude/skills/_shared/libraries/humanizer-validator/` exactly as the planning synthesis chose, headed "Humanizer + Paragraph Structure Validator" in its doc surfaces. The code should be TypeScript run by Bun because the repo already uses Bun for framework verification scripts and skill fixture harnesses through `package.json`.

For the validator, keep a small pure core under the library's `scripts/` tree and a CLI entrypoint at `scripts/run-validator.ts`. The CLI should read markdown from a file path or `--stdin`, strip YAML frontmatter and everything after `<!-- METADATA -->`, ignore fenced code blocks, split paragraphs on blank lines, and produce stable JSON/YAML with `result`, `file`, `violations[]`, and `skipped[]`. That body-only parse is required because `write-content` declares the metadata delimiter as a hard downstream boundary (`.claude/docs/framework-overview.md`).

Use adapter YAML files under `.claude/skills/_shared/libraries/humanizer-validator/kit/rules/` for the validator's runtime patterns and citations. Each adapter should cite one `humanizer-contract` rule id and copy the threshold it enforces, but `scripts/verify-rule-consistency.ts` must prove that copied threshold still matches the individual rule-file frontmatter. Individual rule files are the threshold authority; `humanizer-contract/INDEX.md` is inventory and routing metadata, and the drift verifier is what keeps those surfaces honest.

For paragraph structure, implement only the count-expressible rules from `write-content/subroutines/structure/paragraph-validation.md`: max 45 words per paragraph, no paragraph with two or more 21-plus-word sentences, and the existing sentence-count shape where it is deterministic. Do not encode topic-shift, emotional-pivot, or "visual rhythm" prose as runtime logic. That preserves the planning boundary: no LLM judgment in the validator.

For safe skips, support exactly `<!-- pv-skip: <reason> -->` on the line immediately above the next paragraph. Trim the reason; if it is empty, return a structured config/input failure and exit code 2. If a skip marker has no following paragraph, report it as a structured violation rather than silently accepting it. Do not add minimum-length, placeholder, or quality heuristics for skip reasons in v1.

For `test-content-quality`, scaffold a normal `test-*` skill under `.claude/skills/test-content-quality/` with a handoff-first `SKILL.md`, `subroutines/validation/run-content-quality.md`, `subroutines/phases/whole-skill-default.md`, and a `scripts/run-test-content-quality.ts` CLI for fixtures and smoke tests. Blueprint phases with `subroutines: [validation/run-content-quality]` must be executed exactly as selected because blueprint `subroutines:` is an ordered author-time target list (`.claude/workflow/skill-shape-contract.md`).

The skill wrapper should enumerate `**/*.md` below the writer deliverable directory, exclude manifest and non-page bookkeeping files, run the shared validator for each page, aggregate results into `report.json` and `report.md`, and write the normal execution log at `handoff.outputs.log_path`. It should report, not fix, because testing skills exist to produce specific, verifiable findings and remediation evidence rather than mutate deliverables (`.claude/skills/_principles/principles-test.md`).

For blueprint updates, hand-edit only:

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

In each file, insert `content-quality-check` immediately after `content-writing-verify` and before `design-system`, set it to `checkpoint: true`, set `skill: test-content-quality`, and set `subroutines: [validation/run-content-quality]`. In the same edit, flip `content-writing-execution` to `checkpoint: false`, then update the frontmatter phase list, phase index, diagrams, checkpoint list, and skill assignments so the prose and executable YAML do not drift. Checkpoints are the manual approval surface in the framework, so the only content-review checkpoint between writing and design should be the new quality phase (`.claude/docs/validation.md`).

Finally, update the durable lookup surfaces in the same implementation pass: `write-content/SKILL.md` gets a short `## Validation Contract`, `.claude/workflow/patterns.md` gets the "Writing Quality Check" convention, `.claude/docs/reference-index.md` registers the new skill and shared library, and `package.json` gets `test:content-quality` plus a `framework:verify` hook-in. The reference index is the framework lookup map and must stay current when framework files are added (`.claude/docs/reference-index.md`).

# Risks

The largest implementation risk is accidentally turning an agent prose contract into a brittle detector. The paragraph-validation subroutine contains qualitative advice, but this issue only authorizes countable checks. The implementation should keep adapter rules explicit and fixture-backed instead of trying to infer broad writing quality from ambiguous prose.

The second risk is threshold drift. Copying thresholds into adapter YAML is acceptable only if `verify-rule-consistency.ts` fails when an adapter diverges from the rule-file frontmatter or when the humanizer index contradicts the rule file. Without that verifier, the new library would create a second source of truth.

The third risk is checkpoint duplication. Today the three website blueprints mark `content-writing-execution` as a checkpoint. If the implementation only adds `content-quality-check` without flipping the writer execution checkpoint, the operator gets two review gates for one content-review decision.

The fourth risk is path and mode confusion in the wrapper skill. The `test-content-quality` skill should validate paths from its handoff, write only to its declared output/log paths, and avoid searching the project for content directories. Handoff-first execution is the existing skill contract and protects the framework from accidental cross-workspace scans (`.claude/workflow/orchestrator.md`).

The fifth risk is over-wiring future surfaces. Landing-page and pitch-copy blueprints are out of scope. The implementation may document the future writing-quality pattern, but it should not edit `write-draft-landing-copy`, `write-draft-pitch-copy`, or their blueprints in this issue.

# Simpler Alternative

The simplest acceptable implementation is a single shared validator script plus a very thin `test-content-quality` wrapper that shells out to it, with fixtures proving the required cases. Avoid building a generalized rule engine, UI, or remediation workflow. The v1 goal is not a complete writing-quality platform; it is a deterministic catch-net after `write-content`.

If implementation time gets tight, keep the core contract intact and reduce only secondary polish: fewer helper modules, minimal but valid report formatting, and one representative blueprint dry-run. Do not cut the rule consistency verifier, safe-skip fixtures, metadata-boundary handling, or the three blueprint checkpoint updates; those are acceptance-critical.

# Checklist

- [ ] Rewrite `issues/I-draft-missing-quality-phase/implementation/plan.md` from placeholder scaffolding into an executable implementation plan before running implementation.
- [ ] Scaffold `.claude/skills/_shared/libraries/humanizer-validator/` with `SKILL.md`, `INDEX.md`, `scripts/run-validator.ts`, `scripts/verify-validator-fixtures.ts`, `scripts/verify-rule-consistency.ts`, `kit/rules/`, and `kit/fixtures/`.
- [ ] Implement a typed adapter loader for the 9 pass-1 humanizer rules and one paragraph-structure adapter.
- [ ] Parse only markdown body content: after YAML frontmatter, before `<!-- METADATA -->`, outside fenced code blocks.
- [ ] Implement hard-fail rules, density-capped rules, threshold preflight, paragraph count checks, deterministic sorting, and stable exit codes 0, 1, and 2.
- [ ] Implement `<!-- pv-skip: <reason> -->` as next-paragraph-only; fail empty reasons and skip markers with no following paragraph.
- [ ] Add known-pass, known-fail, safe-skip, empty-skip, skip-without-paragraph, metadata-boundary, and drift fixtures.
- [ ] Scaffold `.claude/skills/test-content-quality/` with `SKILL.md`, `subroutines/validation/run-content-quality.md`, `subroutines/phases/whole-skill-default.md`, `scripts/run-test-content-quality.ts`, and fixture tests.
- [ ] Make the skill wrapper validate handoff inputs, enumerate page markdown files, aggregate validator results, write `report.json`, write `report.md`, and write the execution log.
- [ ] Keep the wrapper read/report-only; no deliverable mutation and no automatic repair.
- [ ] Update the three website blueprints so `content-quality-check` sits after `content-writing-verify`, before `design-system`, and owns the single content-review checkpoint.
- [ ] Update `write-content/SKILL.md` with a short validation contract naming the validator, new phase, safe-skip syntax, empty-reason failure, and targeted repair route.
- [ ] Update `.claude/workflow/patterns.md` with the "Writing Quality Check" blueprint convention.
- [ ] Update `.claude/docs/reference-index.md` for the new shared validator and new `test-content-quality` skill.
- [ ] Add `test:content-quality` to `package.json` and include it in `framework:verify`.
- [ ] Verify with the validator fixture suite, the skill wrapper fixture suite, `bun run framework:verify`, and one representative blueprint dry-run or dry-run-equivalent proving exactly one checkpoint between content writing and design.

## Rebuttal Addendum

Claude's implementation position is strong on dependency order, fixture discipline, and the need to reconcile the stale `humanizer-contract/INDEX.md` metadata before the new drift verifier can pass. I agree with its core build order: validator first, skill wrapper second, docs/package wiring next, blueprints last. That order fits the framework's phase model, where blueprints should point at live skill and subroutine surfaces rather than future placeholders (`.claude/docs/phase-lifecycle.md`).

My first pushback is that Claude over-specifies git commit choreography inside the implementation contract. "One commit per blueprint" is a useful human working habit, but the issue artifact should require atomic file-state outcomes, not commit granularity. The important invariant is that each blueprint never lands with two content-review checkpoints: `content-writing-execution` flips to `checkpoint: false` in the same file edit that adds `content-quality-check checkpoint: true`. The framework contract is expressed through blueprint phase entries and checkpoint gates, not through how many commits the implementer makes (`.claude/docs/validation.md`).

Second, Claude's synthetic dry-run path should not become the contract. It proposes `.spec/workspaces/website/deliverables/content-writing/test-fixture/`, but the live `write-content` output pattern is under `.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/...` and the existing blueprint handoffs point downstream consumers at writing deliverables. The implementation plan should require a synthetic writer output that matches the live writer deliverable layout, otherwise the dry-run can pass against a path shape the real orchestrator never uses.

Third, I would not encode "skip marker without a following paragraph" as `EMPTY_SKIP_REASON`. Empty reason and missing target are different failures. The planning synthesis only names empty reasons as the hard user requirement; the no-following-paragraph case should either be a blocking validator input error with its own evidence or a structured violation under the validator's generic runtime/config failure lane. Reusing `EMPTY_SKIP_REASON` makes future operator reports misleading and weakens the line-level repair story.

Fourth, the `phases/whole-skill-default.md` plan needs care. Claude says it should have an identical body to `validation/run-content-quality.md`; that creates duplicated procedure inside the same skill. The skill-shape contract allows `SKILL.md` to local-plan to advertised subroutines when `handoff.subroutines` is omitted, and selected blueprint subroutines must run exactly when present (`.claude/workflow/skill-shape-contract.md`). If the synthesized implementation keeps both required subroutines, the default route should be the thinnest possible whole-skill wrapper and the executable procedure should have one source of truth. Do not maintain two full copies of the same seven-step process.

Fifth, Claude is right that `sentence-splitter` and `js-yaml` are already declared dependencies, so no new dependency is needed. But the final plan should still keep deterministic handling for list items and fenced code blocks inside our own parser instead of trusting sentence tokenization blindly. This is the explicit parser contract the planning synthesis already chose.

Sixth, Claude's proposal to reconcile `humanizer-contract/INDEX.md` is acceptable, but only as metadata synchronization. The implementation plan should say plainly that no rule prose, threshold values, or paragraph-validation rule definitions change. The live tension is that `INDEX.md` says density-capped rules require calibration while the individual rule files already carry seeded thresholds; syncing the index to the rule files is a doc/code consistency repair, not a rule-definition change.

Finally, I would keep package wiring simple. The new scripts are fine, but the implementation plan should not treat script names like `validators:*` as settled until synthesis chooses them. What matters is that `framework:verify` runs the rule-consistency verifier, validator fixtures, and `test-content-quality` fixtures before the issue is complete. The reference index must also be updated in the same implementation pass because it is the framework lookup map for newly added framework surfaces (`.claude/docs/reference-index.md`).

Net: Claude's implementation mechanics are mostly usable, but synthesis should trim commit-level instructions, correct the dry-run deliverable path, avoid misleading skip-error naming, prevent duplicated subroutine procedure, and explicitly limit `humanizer-contract/INDEX.md` edits to metadata synchronization.

## Addendum Log

- Placeholder file created during initial issue scaffolding from the imported portable seed report.
- Codex independent implementation pass written from `implementation/plan.md`, inherited `planning/plan.md`, framework docs, and live target surfaces. Did not read Claude's implementation position.
- Codex implementation rebuttal pass written against Claude's independent implementation position only. Did not read or answer Claude's rebuttal addendum.
