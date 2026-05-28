# Position

Codex recommends implementing the synthesized planning decision as a two-surface, advisory-only change: add the pre-batch DATA GAPS warning to `write-content` prep instructions, and add a separate content-depth advisory lane to `test-content-quality`. The current `implementation/plan.md` is still scaffold text, so implementation synthesis must rewrite it before execution; however, the approved `planning/plan.md` is specific enough to ground this independent implementation position.

The key implementation invariant is that content-depth findings must never enter `violations[]`. The live runner derives both per-file status and run status from `violations.length`, and the CLI maps run status to exit code 0 or 1, so advisory data belongs in a distinct `advisories` collection with its own report/log rendering (`.claude/docs/validation.md`). This fits the framework's layered validation model: the new signal adds visibility without creating a new blocking gate or checkpoint (`.claude/docs/phase-lifecycle.md`).

The implementation should reuse the skill-local shapes already present in the codebase. `content-quality-core.ts` composes small pure validators (`render-ready-core.ts`, `proper-noun-core.ts`) inside the file loop, so a new `content-depth-core.ts` is the right placement. `ContentQualityHandoff.inputs` is already all-optional and resolved by the runner, so `unit_specs_path?: string` can be added without breaking existing Direct Mode or blueprint handoffs (`.claude/workflow/skill-shape-contract.md`). The floor table should stay skill-local under `test-content-quality`, preferably as `kit/content-depth-floors.json` with a typed loader, because no other skill currently consumes this constant.

# Recommended Direction

Implement Workstream A first as a documentation/procedure edit in `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`. Add a post-spec-generation, pre-Step-7 scan over the incident-set depth fields from the planning decision; append a structured `DATA GAPS` block to the Step 7 return summary; and update the three YAML spec-template comment blocks so `null` means no source was available while empty arrays, empty objects, and blank strings mean the source path was consulted but produced no depth material. This is a visible prep return, not a persisted artifact, which matches the resolved planning interpretation.

Then implement Workstream B in `test-content-quality` as a typed advisory lane:

- Add `ContentDepthAdvisory`, `ContentDepthFloorSource`, and `ContentDepthFallbackReason` types.
- Add `advisories` to `ContentQualityRun` and to each file report shape without changing `Violation` or the humanizer validator contracts.
- Parse optional unit specs with structured YAML parsing, keyed by normalized `output_relpath`.
- Use `ceil(0.6 * target_word_count)` when a matched spec supplies a target; otherwise use the page-type floor table.
- Report `floor_source` as the floor actually used and `floor_fallback_reason` as the reason calibrated data was unavailable.
- Treat omitted `unit_specs_path` and unmatched specs as advisory fallback cases, but treat a supplied unreadable path or invalid YAML as a real HALT with context rather than silently degrading.
- Render advisory totals in `report.json`, `report.md`, and the execution log while preserving `status` and exit behavior from `violations.length` only.

For word counts, reuse the existing markdown-body helpers rather than counting frontmatter or metadata. Count body prose deterministically, keep the function pure, and avoid adding placeholder-text detection because that is explicitly out of scope.

# Risks

The main regression risk is accidentally making an advisory behave like a failure. Any implementation that appends content-depth findings to `violations[]`, changes `run.status` calculation, or updates the CLI exit rule would violate the issue's advisory-only constraint.

The second risk is overly broad fallback behavior. Missing optional specs are part of the accepted advisory contract, but a path explicitly supplied by a handoff is an input contract. If that path is unreadable or contains invalid YAML, the runner should halt with enough path/error context to debug instead of pretending no specs were provided.

The third risk is overfitting the floor table. It should cover known writer page types needed by the issue and test fixtures, not become a new cross-framework policy surface. If a page type is intentionally out of scope, the core should return no advisory rather than manufacture a floor.

# Simpler Alternative

The only credible de-scope is Workstream A alone: add DATA GAPS to `extract-unit-specs` and leave `test-content-quality` unchanged. Codex does not recommend treating that as complete, because it leaves the original failure mode intact: a thin page can still pass the quality gate with no post-write signal. It is acceptable only as an emergency partial ship, not as `I-ready` completion.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis before execution, because it is still a scaffold while `planning/plan.md` contains the actual execution contract.
- [ ] In `extract-unit-specs.md`, add the DATA GAPS scan and Step 7 return-summary block without changing unit writer subroutines.
- [ ] Document `null` versus empty collection/string semantics beside the depth-bearing spec-template fields.
- [ ] Add `content-depth-core.ts` as a pure skill-local module composed by `content-quality-core.ts`.
- [ ] Add a skill-local floor table under `test-content-quality` and keep it reference-indexed.
- [ ] Add `unit_specs_path?: string` to the handoff input shape and documentation.
- [ ] Add run-level and per-file `advisories` while keeping `violations[]`, status, quarantine, and CLI exit semantics unchanged.
- [ ] Extend markdown and JSON reports plus the log object with advisory counts/details.
- [ ] Add fixtures for constant-floor advisory, target-fraction advisory, above-floor pass, missing/unmatched spec fallback, intentionally out-of-scope page type, and CLI advisory-only exit 0.
- [ ] Update `.claude/docs/reference-index.md` for changed and added framework files during implementation, as required by the Tamdoma implementation workflow.

## Rebuttal Addendum

Claude's independent implementation position lands on the same core execution shape: separate `advisories`, a build-once spec index, per-file depth validation, body-only word counts, advisory report rendering, and a dedicated CLI exit-0 fixture. Codex agrees with those refinements. In particular, Claude's point that a depth advisory is file-level rather than line-level is a useful implementation constraint: the advisory type should not mimic `Violation` with `line` or `paragraph_excerpt`, because doing so would make the new shape look like a hidden violation lane instead of an advisory lane (`.claude/docs/validation.md`).

Codex also accepts Claude's recommendation to build the spec index once and validate per file, matching `buildProperNounAllowlist` plus `validateProperNounSources`. That is better host-codebase fit than reparsing specs inside every file check, and it keeps the new module aligned with the existing pure `*-core.ts` pattern (`.claude/workflow/skill-shape-contract.md`).

There are two places where Codex would keep the implementation plan stricter than Claude's position.

First, the floor table should remain a skill-local resource unless synthesis deliberately chooses the code-constant variant. Claude is right that the planning decision leaves JSON versus typed constant to the implementer, but a `kit/content-depth-floors.json` file keeps the page-type policy visible as data while still staying local to `test-content-quality`. That matches the planning constraint to avoid `_shared` promotion, gives `reference-index.md` a concrete resource row, and prevents `content-depth-core.ts` from becoming both policy table and algorithm. A typed loader is enough to keep the boundary honest; runtime editability is not the reason for JSON. The reason is separation of the policy data from the validator logic while staying inside the same skill.

Second, graceful fallback must be limited to the fallback cases the planning decision actually authorized: omitted `unit_specs_path`, no spec match, or a matched spec with `target_word_count: null`. A supplied unreadable path, invalid YAML, or structurally unusable spec collection is not the same state as "no calibrated target available." It is an explicit external input that failed at the boundary. The framework's validation model allows HALT for invalid handoffs and missing required inputs, and this repo's current runner already uses `ValidatorHalt` for invalid handoff and missing evidence paths (`.claude/docs/validation.md`). So the implementation plan should not follow Claude's looser suggestion to cast YAML and treat malformed target shapes as ordinary constant-floor fallback. `target_word_count: null` should fallback; invalid YAML or a supplied path that cannot produce parseable unit specs should HALT with path and parse context.

Codex agrees with Claude's sequencing improvement in spirit but would phrase it as testable work slices rather than a scope alternative. Implementing `content-depth-core.ts` before wiring is a good way to keep the riskiest code isolated. However, a constant-floor-only intermediate should not be described as a valid partial deliverable unless the final synthesized plan still requires the hybrid spec-ingestion commit before done. The planning decision explicitly says both surfaces and the hybrid target/fallback behavior are part of completion.

For synthesis, Codex recommends merging these points:

- Keep Claude's file-level `Advisory` shape and CLI exit-0 fixture requirement.
- Keep Claude's build-index-once / validate-per-file architecture.
- Keep Codex's stricter boundary rule: optional absence may fallback; supplied invalid specs HALT.
- Prefer `kit/content-depth-floors.json` plus a typed loader as the floor-table home; accept a code constant only if it is isolated, fixture-backed, and reference-indexed without burying policy inside unrelated logic.
- Make the implementation plan explicit that `implementation/plan.md` must be rewritten from the synthesized planning plan before execution, because it is still scaffold text.

## Addendum Log

- 2026-05-28 - Scaffold created during seed import.
- 2026-05-28 - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework docs, and live `write-content` / `test-content-quality` surfaces. Claude's implementation position was not read.
- 2026-05-28 - Codex rebuttal addendum written against Claude's independent implementation position. Accepted Claude's file-level advisory type, build-once spec index, and CLI exit-0 fixture refinements; preserved stricter invalid-spec HALT behavior and preference for a skill-local floor-table resource.
