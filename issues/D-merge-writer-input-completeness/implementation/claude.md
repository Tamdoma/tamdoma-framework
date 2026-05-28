# Position

The planning decision is settled and execution-ready; the implementation job is to land it with the *type design and ordering* that keep the regression surface near zero. Two live facts shape every concrete choice below, both verified against the runner this pass:

1. **A depth finding cannot be a `Violation` even if we wanted it to be.** `Violation` is `{ file, line, paragraph_excerpt, rule, evidence }` with **no `severity` field**, and the only severities the validator knows are `'hard-fail' | 'density-capped'` (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts`). So the planning "separate `advisories` collection, never `violations[]`" rule is not a stylistic preference — it is the *only* representable shape. `runContentQuality` derives `status` from `violations.length` and the CLI does `process.exit(run.status === 'pass' ? 0 : 1)` (`content-quality-core.ts:68,72`; `run-test-content-quality.ts:12`), so any depth finding routed into `violations[]` flips the gate to FAIL/exit 1 — the exact regression to avoid (`.claude/docs/validation.md`).
2. **The host already has the build-index-once / validate-per-file shape I should copy.** `buildProperNounAllowlist(evidencePath)` builds an index once in `runContentQuality`, then `validateProperNounSources(file, contentRoot, allowlist)` runs per file inside the `fileReports.map` loop (`proper-noun-core.ts:101,115`; `content-quality-core.ts:61-65`). A spec index built once + a per-file depth check is the same pattern, so `content-depth-core.ts` slots in with no new abstraction type (`.claude/workflow/skill-shape-contract.md`).

Depth is a **file-level** finding (a whole-page word count), not a line-level one. That single fact drives the `Advisory` type to deliberately *not* mirror `Violation` (no `line`, no `paragraph_excerpt`) and the report render to *not* reuse the per-line violation loop.

# Recommended Direction

## Type design (the load-bearing decision)

Define a content-quality-local `Advisory` type in `content-quality-core.ts` (not in the shared `humanizer-validator/.../types.ts`, which is owned by the validator library and has no advisory concept):

```ts
interface Advisory {
  file: string;
  rule: 'content-depth';
  severity: 'advisory';
  actual_word_count: number;
  effective_floor: number;
  floor_source: 'target_word_count' | 'page_type_constant';
  floor_fallback_reason: 'n/a' | 'no_unit_specs_path' | 'no_spec_match' | 'null_target_word_count';
  unit_id: string | null;
  unit_type: string | null;
  evidence: string;
}
```

- `unit_id`/`unit_type` are `string | null` because on the `no_unit_specs_path` / `no_spec_match` paths there is no matched spec to read them from. Making them nullable is honest about the degraded states rather than inventing empty-string sentinels.
- `floor_source` + `floor_fallback_reason` are two single-fact fields (planning resolution 5), so a benign degradation (`no_unit_specs_path`, `null_target_word_count`) stays distinguishable from genuine mapping drift (`no_spec_match`).
- Widen the per-file report shape to `ValidationReport & { advisories: Advisory[] }` and add `advisories: Advisory[]` to `ContentQualityRun`. This ripples to exactly three sites in `content-quality-core.ts` — the `fileReports.map` return (`:62-70`), the `run` object literal (`:75`), and `renderMarkdownReport` (`:129`) — plus the log object (`:78`). No other file's types change.

## `content-depth-core.ts` (pure module)

Mirror `proper-noun-core.ts`: a loader that builds the spec index once, a per-file checker that returns this file's advisories.

```ts
// buildSpecIndex(unitSpecsPath): Map<string /*output_relpath*/, UnitSpec>
// validateContentDepth(filePath, contentRoot, specIndex, floorTable, unitSpecsPath): Advisory[]
```

- **Word count:** reuse `extractMarkdownBody(source)` (already imported by both sibling cores) to strip frontmatter, then count whitespace-delimited tokens of the body. Counting the raw file would count YAML frontmatter as words — `extractMarkdownBody` is the established way the other cores avoid that.
- **Mapping:** key the spec index on `output_relpath` (e.g. `service-pages/foo.md`). For each deliverable, compute `relative(contentRoot, filePath)` (normalized to `/`, the same normalization `proper-noun-core.ts:266` and `content-quality-core.ts:84` already use) and look it up. Specs live one-per-file as `[unit_id].yaml` (`extract-unit-specs.md:44,597`); load them with `js-yaml`'s `load`, the parser already used in `render-ready-core.ts:4`.
- **Effective floor:** matched spec with numeric `target_word_count` → `ceil(0.6 * target_word_count)`, `floor_source: 'target_word_count'`, `floor_fallback_reason: 'n/a'`. Otherwise the page-type constant keyed by `unit_type`, with `floor_fallback_reason` set to the precise cause. `0.6` is one named module constant (`BELOW_TARGET_FRACTION`).
- **Emit an advisory only when `actual_word_count < effective_floor`.** A page over its floor produces nothing — advisories are signal, not per-file telemetry.

## Floor table format

A typed skill-local constant in `content-depth-core.ts` (a `Record<string, number>` keyed by `unit_type`), not a `kit/` JSON file. The plan leaves format to the implementer provided it stays fixture-backed and reference-indexed (`.claude/workflow/skill-shape-contract.md`); a typed constant is type-checked by `hooks:typecheck`, needs no `readFileSync`/parse/path-resolution boilerplate, and a JSON file buys runtime editability nobody asked for (YAGNI). It still gets a reference-index row.

## Handoff input

Add optional `unit_specs_path?: string` to `ContentQualityHandoff.inputs`, matching the existing all-optional inputs shape (`content_root?`, `output_path?`, `proper_noun_evidence_path?`) (`content-quality-core.ts:8-21`). When absent: skip the loader, every file takes the constant floor with `floor_fallback_reason: 'no_unit_specs_path'`. This keeps Direct Mode, every existing handoff, and every existing fixture valid with zero edits (`.claude/workflow/skill-shape-contract.md`).

## Report + log surfaces

- `report.json`: carried automatically once `advisories` is on `run` and each `file_report` (it is `JSON.stringify(run)` at `:76`).
- `report.md`: a **new** render branch. The renderer currently walks only `violations`/`skipped` (`:150-167`). Add a run-level `- Total advisories: N` summary line and, per file, an `#### Advisories (N)` block that mirrors the existing `#### Skipped paragraphs (N)` block shape (`:160-166`) — the closest established pattern. Do **not** touch the existing `## Summary` / `Violations by rule` / `## Files` / `Methodology:` strings; the fixture harness asserts on them (`run-fixtures.ts:41-44`).
- log: add `advisory_count: advisories.length` alongside the existing `violation_count` (`:78`).
- Keep `status` and exit driven **solely** by `violations.length` (`:68,72`).

## Workstream A (prep doc edits)

Pure documentation: add a depth-gap scan step before the Step 7 Return Summary (`extract-unit-specs.md:613`), keyed by `unit_type` over the incident-set fields, classifying `null` → `info` and `[]`/empty/blank → `warning`, appending a structured `DATA GAPS` block to the existing summary. Document the `null`-vs-empty distinction inline in the three spec-template comment blocks (`:269,359,468`). No TS, no fixtures, no value mutation, no writer-subroutine edits.

## Ordered execution

1. Workstream B pure module first: `content-depth-core.ts` + `Advisory`/`UnitSpec` types + floor table, with a unit-level fixture exercising calibrated floor, constant fallback, each `floor_fallback_reason`, and the over-floor no-emit case. Self-contained and testable before any wiring.
2. Wire into `content-quality-core.ts`: handoff input, spec index built once, per-file composition into `fileReports.map`, `advisories` on `run`/`file_report`, the new render branch, `advisory_count` in the log.
3. Integration fixtures, including one **CLI-spawn** fixture asserting `result.exitCode === 0` on an advisory-bearing run (the in-process `expectRun` only checks `run.status`, not `process.exit`).
4. Run the full existing fixture suite unchanged.
5. Workstream A doc edits.
6. `.claude/docs/reference-index.md` rows.

Code-and-regression-heavy half goes first under test; doc-only half last.

# Risks

- **Type ripple under-counted.** Widening `file_reports` from `ValidationReport[]` touches `renderMarkdownReport`'s parameter and `report.json`. Bounded to the four sites listed above; `hooks:typecheck` catches any miss.
- **External YAML at the loader boundary.** `js-yaml` `load` returns untyped data. The host precedent (`render-ready-core.ts:52`) casts JSON with `as`; I'll mirror that for host-fit but read `target_word_count` defensively as "numeric → calibrated, else fall back," which is the graceful-degradation the plan already mandates — so a malformed/`null` target degrades to the constant rather than throwing. (Tension noted below: this is looser than my usual boundary-parse preference, but it matches the host pattern the Standard Review Sequence tells me to reuse.)
- **Mapping drift hidden as a clean constant.** If `output_relpath` and on-disk relpath diverge, the file silently takes the constant. Mitigated by `floor_fallback_reason: 'no_spec_match'` plus surfacing the unmatched relpath in the report, so drift is visible, not masked.
- **Fixture turns advisory into a blocker.** A new advisory fixture that asserts on `run.status === 'fail'` by mistake would re-couple depth to blocking. Mitigated by the dedicated exit-0 CLI fixture and by asserting advisories off `run.advisories`, never off `run.violations`.
- **Word-count definition drift.** Counting tokens differently from how an operator eyeballs "100–200 words" could mis-flag. Mitigated by anchoring on `extractMarkdownBody` (body only, frontmatter excluded) and documenting the rule in the fixture comments so the count is reproducible.

# Simpler Alternative

**Land Workstream B in two commits to isolate the riskiest plumbing.** Commit 1: constant-floor-only — `content-depth-core.ts`, floor table, the `advisories` collection, report/log surfaces, fixtures — with **no** `unit_specs_path`, no loader, no mapping (every file takes the constant floor). Commit 2: add the optional `unit_specs_path`, the spec loader, and the calibrated `ceil(0.6 * target)` path on top. This delivers a visible depth advisory immediately, quarantines the spec-ingestion plumbing (the one part that can drift) into a separately revertible change, and still reaches the operator-chosen Hybrid floor. It is a *sequencing* simplification, not a scope cut — both commits ship for "done." Only if commit 2's plumbing proves heavier than expected does this double as the emergency de-scope lever the planning brief records (constant-floor-only B), which I do not recommend as the end state because it contradicts the resolved Hybrid decision.

# Checklist

## Workstream B — code

- [ ] Add `Advisory` (content-quality-local) and `UnitSpec` types; widen per-file report to `ValidationReport & { advisories: Advisory[] }` and add `advisories: Advisory[]` to `ContentQualityRun`.
- [ ] New `content-depth-core.ts`: `buildSpecIndex(unitSpecsPath)` (parse `[unit_id].yaml` via `js-yaml`, index by `output_relpath`) + `validateContentDepth(file, contentRoot, specIndex, floorTable, unitSpecsPath): Advisory[]`.
- [ ] Word count via `extractMarkdownBody` (frontmatter excluded), whitespace-token count.
- [ ] Effective floor: `ceil(BELOW_TARGET_FRACTION * target_word_count)` when a spec maps with numeric target, else page-type constant; set `floor_source` + `floor_fallback_reason` per case; emit only when `actual < floor`.
- [ ] Typed skill-local floor table keyed by `unit_type`.
- [ ] Add optional `unit_specs_path?: string` to `ContentQualityHandoff.inputs` + its doc/schema mention.
- [ ] Compose `validateContentDepth` into the `content-quality-core.ts` per-file loop alongside render-ready/proper-noun; route output into `advisories`, never `violations[]`.
- [ ] `advisories` on `run` and each `file_report`; new advisory render branch in `renderMarkdownReport` (run-level total + per-file `#### Advisories (N)` block) leaving existing strings intact; `advisory_count` in the log.
- [ ] Keep `status`/exit driven solely by `violations.length`.

## Workstream B — fixtures & regression

- [ ] Unit-level `content-depth-core` fixtures: below-calibrated-floor, below-constant-floor, above-floor no-emit, each `floor_fallback_reason` (`no_unit_specs_path`, `no_spec_match`, `null_target_word_count`).
- [ ] Integration fixtures via `run-fixtures.ts`: advisory-bearing run still `status: pass`; missing-spec graceful fallback surfaces unmatched `output_relpath`; intentionally-thin page-type (low/absent constant) does not flag.
- [ ] One CLI-spawn fixture asserting `result.exitCode === 0` on an advisory-bearing run (mirror `expectCliInvalidHandoffExit`).
- [ ] All existing fixtures pass unchanged.
- [ ] `bun run hooks:typecheck` and the relevant `framework:verify` lane pass.

## Workstream A — prep doc

- [ ] Add depth-gap scan step before Step 7 Return Summary in `extract-unit-specs.md`, keyed by `unit_type` over incident-set fields; `null` → info, `[]`/empty/blank → warning; append `DATA GAPS` block. No halt, no artifact, no value mutation.
- [ ] Document the `null`-vs-empty distinction inline in all three spec-template comment blocks.
- [ ] Confirm no writer-subroutine edits.

## Cross-cutting

- [ ] `.claude/docs/reference-index.md` rows for `content-depth-core.ts`, the floor table, new fixtures, and the changed skill/subroutine docs.
- [ ] Preserve binary PASS/FAIL/HALT for real violations, manifest schema, `init-manifest`, and writer unit subroutines.

## Rebuttal Addendum

Responding to Codex's independent implementation position (its `# Position` through `# Checklist`), not its rebuttal addendum.

**Where we converge.** Codex's independent position reached the same load-bearing execution shape I argued, independently and against the same live runner: depth findings in a separate `advisories` collection and never in `violations[]` (because `content-quality-core.ts:68,72` derives `status` from `violations.length` and the CLI maps status to exit 0/1), a pure `content-depth-core.ts` composed into the per-file loop, optional `unit_specs_path?` on the all-optional handoff inputs, `ceil(0.6 * target_word_count)` with a page-type fallback, and body-only word counts via the existing markdown-body helper. These are settled, not contested (`.claude/docs/validation.md`).

**Highest-severity item — Codex is right and I withdraw my looser wording: a supplied-but-broken `unit_specs_path` is a HALT, not a degrade.** Codex's independent position says a supplied unreadable path or invalid YAML should HALT with context rather than silently degrade. Measured against the live runner, that is the correct host-fit. Every *supplied* path input that fails to resolve already throws: `resolveContentRoot` throws `ValidatorHalt('MISSING_INPUT', 'Content root not found: …')` for a supplied root that is absent (`content-quality-core.ts:49`), `resolveProperNounEvidencePath` throws `ValidatorHalt('MISSING_INPUT', …)` when evidence is required but the supplied path is absent (`content-quality-core.ts:93`), and `readHandoff` throws `ValidatorHalt('INVALID_HANDOFF', …)` on a malformed handoff (`content-quality-core.ts:38-41`). Graceful degradation in this runner is reserved for *typed absence* (the `content_root ?? output_path ?? …` chain), never for a supplied path that fails at the boundary. My Risk note conflated two distinct states; they must split cleanly (`.claude/docs/validation.md`):

- *Authorized degrade → constant floor:* `unit_specs_path` omitted (`floor_fallback_reason: 'no_unit_specs_path'`); a matched spec with `target_word_count: null` (`null_target_word_count`); no deliverable→spec match (`no_spec_match`). These three are the only fallback paths the planning decision authorized (planning resolutions 2 and 5).
- *HALT with path + parse context:* a *supplied* `unit_specs_path` that is unreadable or non-parseable YAML. My earlier "cast YAML and treat a malformed target as ordinary constant-floor fallback" wrongly extended degradation to this boundary failure; only a matched-spec `null` target degrades. The HALT also re-aligns the change with validate-once-at-the-boundary rather than swallowing a real input-contract failure (`.claude/docs/validation.md`).

**Where I hold — typed skill-local constant over `kit/` JSON, but this is a synthesis-decidable knob, not a fork.** Codex's independent position prefers `kit/content-depth-floors.json` with a typed loader "because no other skill currently consumes this constant." That single-consumer fact cuts the other way: the host's one JSON-file-constant precedent, `render-ready-prohibitions.json`, is file-based precisely because it is *shared* by two skills enforcing the same field contract — the exact condition the planning decision records as not holding here (planning resolution 1; `.claude/workflow/skill-shape-contract.md`). With a single consumer, a typed `Record<string, number>` in `content-depth-core.ts` is type-checked by `hooks:typecheck`, needs no `readFileSync`/parse/path-resolution, and adds no runtime-editability surface nobody asked for — the lower-net-complexity option the planning posture prefers. Planning resolution 1 nonetheless left JSON-vs-constant to the implementer provided it stays fixture-backed and reference-indexed, so both are plan-conformant; synthesis can settle this either way without an operator fork.

**Two smaller notes on Codex's independent position.**

- *Floor-table scope.* Codex's risk that the table must not become a cross-framework policy surface, and should emit no advisory rather than manufacture a floor for an out-of-scope page type, is correct and already matches my "emit only when `actual < effective_floor`" plus nullable `unit_id`/`unit_type` on the degraded paths. Agreed, no change.
- *Ordering.* Codex sequences Workstream A (doc) first; I keep Workstream B's pure module first under unit test, then wiring, then the doc edit last, so the risk-bearing code lands under test before the trivially reversible doc change. Low-stakes sequencing preference; the end state is identical — both surfaces ship (planning resolution 8, which Codex's Simpler Alternative also affirms).

**Net for synthesis.** Adopt Codex's HALT-on-supplied-bad-path boundary rule (I withdraw the degrade wording); keep the file-level `Advisory`, build-once spec index, and exit-0 CLI fixture both independent positions share; treat the floor-table format (typed constant vs `kit/` JSON) as the one remaining implementer's-choice knob. No unresolved fork needs an operator call.

## Addendum Log

- 2026-05-28 — Scaffold created during seed import.
- 2026-05-28 — Independent implementation position written from the approved `planning/plan.md` (inherited decision) and live host code. Did not read `implementation/codex.md` (peer scaffold). Grounded the type design against `humanizer-validator/.../types.ts` (no `severity` on `Violation`), the build-once/per-file pattern against `proper-noun-core.ts`, the exit contract against `run-test-content-quality.ts:12`, the spec shape against `extract-unit-specs.md`, and the fixture harness against `run-fixtures.ts`. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`.
- 2026-05-28 — Rebuttal addendum written against Codex's independent implementation position (its `# Position`–`# Checklist`); did not read or answer Codex's `## Rebuttal Addendum`. Conceded HALT-on-supplied-bad-`unit_specs_path` after grounding the supplied-path failure pattern against `content-quality-core.ts:38-41,49,93` (all `ValidatorHalt`), and withdrew the earlier degrade-on-malformed wording; held the typed skill-local floor-table constant as a synthesis-decidable knob given planning resolution 1. Grounding: `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`.
