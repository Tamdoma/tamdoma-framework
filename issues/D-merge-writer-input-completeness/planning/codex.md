# Position

The planning brief is sound and should advance with a narrow two-surface repair: make `prep/extract-unit-specs` visibly report missing depth inputs before bounded writer dispatch, and make `test-content-quality` report post-write depth advisories without changing its blocking PASS/FAIL/HALT behavior. This fits Tamdoma's phase model: `write-content` owns the writing deliverables, while `test-content-quality` is the deterministic quality gate after writing rather than a rewriting skill (`.claude/docs/framework-overview.md`, `.claude/docs/validation.md`).

The important constraint is to keep the new signal advisory by data shape, not just by prose. In the current runner, `violations.length` determines `status: 'pass' | 'fail'`, and the CLI exits 0 only for `pass`. A content-depth finding therefore must not be appended to `violations`; it needs a separate `advisories` collection in `report.json`, `report.md`, and the execution log. That preserves the existing gate semantics while making the thin-content state visible to the operator (`.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md`).

I would keep the page-type floor table skill-local to `test-content-quality`, not under `_shared/constants/`, for the first implementation. The existing shared `render-ready-prohibitions.json` is shared because both `write-content` and `test-content-quality` enforce the same render-ready field contract. The proposed word-count floor table is consumed only by the content-quality runner; moving it to shared now would create a broader contract before there is a second consumer (`.claude/workflow/skill-shape-contract.md`).

# Recommended Direction

Implement the plan with these resolved planning decisions:

1. Prep warning surface: add a depth-gap scan inside `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` after unit specs are generated and before Step 7 returns. The scan should be keyed by `unit_type`, limited to the incident-set fields named in the brief, and appended to the existing Step 7 summary as a structured `DATA GAPS` block. `null` should report as `info` because no source was available; `[]`, `{}`, or blank strings should report as `warning` because the source path existed but yielded no depth material.
2. Template documentation: update the three spec-template comment blocks in `extract-unit-specs.md` to state the `null` versus empty collection distinction next to depth-bearing fields. Do not mutate emitted values just to normalize them.
3. Content-depth runner: add a skill-local content-depth module and fixture-backed floor table under `.claude/skills/test-content-quality/`. A JSON floor table in `kit/` plus a typed loader/core under `scripts/` is the cleanest fit with the current `render-ready-core.ts` pattern.
4. Optional unit-spec input: extend `ContentQualityHandoff.inputs` with `unit_specs_path?: string`. When it is present, map deliverable markdown to a unit spec using `output_relpath`; when no spec or `target_word_count` is available, fall back to the page-type constant floor. This keeps Direct Mode and existing fixtures working because omitted subroutine inputs are delegated through skill-local planning, while explicit inputs remain typed and visible (`.claude/workflow/skill-shape-contract.md`).
5. Target threshold: use `ceil(target_word_count * 0.6)` as the target-derived effective floor when `target_word_count` is present. This treats the target as an ambition, not an exact minimum, and avoids noisy advisories when a page lands slightly under target. When `target_word_count` is `null`, use the page-type constant directly.
6. Advisory report shape: add `advisories` at the run level and per-file report level, with fields such as `file`, `rule: 'content-depth'`, `severity: 'advisory'`, `actual_word_count`, `effective_floor`, `floor_source`, `unit_id`, `unit_type`, and `evidence`. Include advisory counts in the log, but leave `status` and CLI exit behavior driven only by blocking violations.
7. Fixture coverage: add fixtures for below constant floor, below target-derived floor, above floor, missing spec fallback, and a page type intentionally below any configured floor. Existing content-quality fixtures should pass unchanged, proving the advisory lane did not recategorize blocking failures.
8. Reference index: update `.claude/docs/reference-index.md` for any new skill-local content-depth module, fixture folder, and changed skill/subroutine documentation. The Tamdoma implementation variant requires touched framework surfaces to remain discoverable through the reference index.

# Risks

- If advisory findings are mixed into `violations`, the issue will accidentally convert a warning into a blocking gate. The implementation plan must require a separate `advisories` data path and an explicit CLI exit-code regression.
- Deliverable-to-spec mapping can become brittle if it tries to infer too much from routes or filenames. The primary key should be `output_relpath`; only the absence of a matched spec should trigger the constant-floor fallback.
- A shared constant file would look DRY but would overstate the contract. Until `write-content` consumes the same floor table, skill-local ownership is lower complexity.
- A straight `actual < target_word_count` comparison will create advisory noise. The target-derived fraction is the safer minimum signal while still catching the 100-200 word failure class.
- The prep-side incident-field list could grow into a second schema if it expands beyond this bug class. Keep it targeted to the fields listed in the brief and revisit only with new evidence.

# Simpler Alternative

The simplest acceptable version is prep logging plus a skill-local page-type constant floor in `test-content-quality`, with no `unit_specs_path` ingestion. That would catch the original 100-200 word category-page failure class, but it would not honor the operator's resolved hybrid decision and would leave existing `target_word_count` data unused. I do not recommend that shortcut unless implementation discovers that spec mapping is materially riskier than it appears.

# Checklist

- [ ] Keep `prep/extract-unit-specs` advisory-only: structured Step 7 `DATA GAPS`, no HALT, no spec value mutation.
- [ ] Document `null` as no source available and empty collections as source consulted but no depth material returned.
- [ ] Add `unit_specs_path?: string` to the content-quality handoff type and docs.
- [ ] Map markdown files to specs by `output_relpath` before using any fallback.
- [ ] Add skill-local content-depth floors and typed validation logic under `test-content-quality`.
- [ ] Add `advisories` to JSON, markdown, and log output without adding advisory rows to `violations`.
- [ ] Preserve exit code 0 for advisory-only runs.
- [ ] Cover below-floor, below-target-derived-floor, above-floor, missing-spec fallback, and intentionally-thin cases.
- [ ] Re-run the existing `test-content-quality` fixture harness plus the relevant framework verification lane.
- [ ] Update `.claude/docs/reference-index.md` for new or changed framework files.

## Rebuttal Addendum

Claude's position is directionally aligned with mine: both sides keep the repair additive, keep `extract-unit-specs` as the pre-batch signal, keep `test-content-quality` as the post-write deterministic gate, use a skill-local floor table, add optional `unit_specs_path`, derive the calibrated floor from 60% of `target_word_count`, and keep depth findings non-blocking. That convergence is important because Tamdoma's validation model is layered rather than a single semantic gate, so this issue should add visibility without turning content depth into a new halt path (`.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md`).

My main refinement is that "advisory severity" is not enough by itself. The live runner derives FAIL from `violations.length`, so implementation should create a separate `advisories` lane at the run and per-file levels, then render that lane in JSON, markdown, and the log. If the advisory is only a `severity` value inside the existing violations collection, the implementation can satisfy the prose while still changing exit behavior. The planning synthesis should state this as a data-shape requirement, not only a reporting preference (`.claude/docs/validation.md`).

I agree with Claude that fallback should be visible when spec mapping misses. I would frame that as advisory evidence, not a new warning class: `floor_source` should say `target_word_count`, `page_type_constant`, or `page_type_constant_spec_missing`, and the report should include the unmatched `output_relpath` when a markdown file cannot be matched to a spec. That preserves the optional handoff contract while making the degraded path inspectable (`.claude/workflow/skill-shape-contract.md`).

I would not make "prep-only first" part of the recommended implementation path. It is a valid emergency fallback, but the operator already resolved the hybrid floor decision and the current brief's acceptance criteria require the post-write advisory check. Shipping only Workstream A would leave the original "gate passed a thin page" failure mode intact. The synthesis can keep prep-only as a contingency note, but the execution checklist should require both surfaces before this issue is done.

The only small threshold difference is `round(0.6 * target_word_count)` versus `ceil(0.6 * target_word_count)`. I still prefer `ceil` because it makes the floor a true minimum after applying the fraction and avoids an off-by-one softening at fractional boundaries. This is minor, but the synthesized plan should pick one exact expression so fixtures can assert deterministic results.

## Rebuttal Of Rebuttal Addendum

This second-round response reads Claude's rebuttal because the operator explicitly requested a deeper debate. Claude's rebuttal mostly strengthens the same merged path, so I would not reopen the main design: full hybrid plan, separate `advisories` collection, pure `content-depth-core.ts`, optional `unit_specs_path`, `ceil(0.6 * target_word_count)`, and advisory-only exit behavior remain the recommendation. That matches Tamdoma's layered validation model: deterministic quality checks can report evidence after a writing phase without becoming the writing phase or a new checkpoint gate (`.claude/docs/validation.md`, `.claude/docs/phase-lifecycle.md`).

I accept Claude's `floor_fallback_reason` refinement with one shape correction. `floor_source` should describe the floor value actually used (`target_word_count` or `page_type_constant`), while `floor_fallback_reason` should explain why the calibrated path was unavailable (`n/a`, `no_unit_specs_path`, `no_spec_match`, `null_target_word_count`). That keeps the advisory object normalized instead of encoding multiple facts into `floor_source`, and it makes mapping drift visible without promoting an optional handoff input into a halt condition (`.claude/workflow/skill-shape-contract.md`).

I agree with Claude's `content-depth-core.ts` placement, but synthesis should keep the plan about contract shape rather than overfitting every file name beyond the necessary new core. The implementation contract should require a pure skill-local content-depth core composed by `content-quality-core.ts`, with report rendering in `report.json`, `report.md`, and the log; whether the floor table is a JSON file under `kit/` or a typed skill-local constant can be decided by the implementer if the plan still mandates fixture-backed validation and reference-index coverage. The important host-fit constraint is the pure `*-core.ts` pattern and typed handoff/report shape, not a new shared constant (`.claude/workflow/skill-shape-contract.md`).

On de-scoping, I still want sharper synthesis language than "A-first." If time pressure forces prep-only work, that is a blocked or split-scope contingency, not a done version of this issue. The brief's acceptance criteria require both pre-batch and post-write signals, and the original failure includes a content-quality gate that passed a thin page. So the synthesis can record A-first as the least risky emergency cut, but it should also say the issue is not complete until Workstream B lands.

Net: accept Claude's concessions, adopt `floor_fallback_reason`, keep `ceil`, keep the separate `advisories` lane, and do not ask the operator for a choice. This is now ready for planning synthesis.

## Addendum Log

- 2026-05-28 - Codex independent planning position written from `planning/plan.md`, framework reference docs, and live `write-content` / `test-content-quality` surfaces. Peer consultant file was not read.
- 2026-05-28 - Codex rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
- 2026-05-28 - Codex second-round rebuttal addendum written after the operator explicitly requested a rebuttal of the rebuttal; Claude's rebuttal addendum was read for this deeper-debate pass.
