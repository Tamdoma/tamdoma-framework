# Implementation Brief — meta-description-length

Planning brief: `issues/open/meta-description-length/planning/plan.md` (inherited decision contract)

## Inherited Intent Snapshot

- **Requested change:** Implement the planning-approved blocking `meta-description-length` check in `test-content-quality`: read `inputs.seo.description` from the matched unit spec for each deliverable and emit a blocking violation when it exceeds 160 code points, with `unit_specs_path` promoted to a required input and the three website blueprints wired to supply it.
- **Execution outcome sought:** A unit spec whose `inputs.seo.description` exceeds 160 code points produces a blocking `meta-description-length` violation before the content phase completes — no post-build SEO crawl, no silent pass.
- **Why this implementation matters now:** After a content-writing phase reset, 10 of 26 service-page descriptions drifted from planning-approved (≤157) to 161–193 chars and shipped to production undetected. The gate closes that hole at the content boundary.
- **Constraints and exclusions:** Framework-only. No changes to `test-audit-technical-seo` or `dev-build-astro`. No title-tag enforcement. No prep-side rewrite guard. No consumer-project content changes. No parallel test harness — extend `test/run-fixtures.ts`. The `contracts.md` verbatim-preservation note stays deferred. No success-shaped fallback: missing input and missing spec match both halt.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The spec value is parsed once on the shared `UnitSpec` model; the new rule is one host-convention `*-core.ts` module; fixture fallout is absorbed by reshaping shared builders, not per-fixture edits.
- **Execution trigger:** Implementation plan approved and issue marked execution-ready (`I-synth -> I-ready`).

## Implementation Scope

A single vertical change inside `test-content-quality`, plus the blueprint wiring and fixture migration that make it reachable and green:

1. Extend the shared `UnitSpec` model to carry `inputs.seo.description`, parsed once at the `readUnitSpec` boundary.
2. Promote `unit_specs_path` from optional to required at the `readHandoff` boundary; remove the run-site empty-`Map` fallback.
3. Add one blocking validator module (`meta-description-core.ts`) composed into the per-file `violations` spread.
4. Add a shared matched-spec resolver (halt-mode) used only by the new rule; export `normalizeRelpath`.
5. Wire `unit_specs_path` into the three website blueprints' `content-quality-check` phase.
6. Migrate the fixture harness via shared-builder reshape and add the new cases.
7. Update docs.

`content-depth`'s advisory path and its tolerant page-type fallback are untouched at the code level.

## Non-Goals

- No change to `test-audit-technical-seo` or `dev-build-astro`.
- No title-tag length enforcement.
- No prep-side (`extract-unit-specs`) rewrite guard — enforcement is the downstream validation only.
- No edit to `resolveDepthFloor` or `validateContentDepth` behavior; the new resolver is *added*, not wired into the advisory path.
- No non-indexable exemption lane in the matched-spec resolver (see Settled decisions — the guard is unconditional).
- No fix to the pre-existing `keywords` shape drift in `extract-unit-specs.md` (parse only `description`).
- No new test runner.

## Deliverables

- `test-content-quality/scripts/content-depth-core.ts`: `seo: { description: string }` added to `UnitSpec.inputs` (non-optional) and `seo?: { description?: unknown }` to `UnitSpecCandidate.inputs`; `readUnitSpec` validates `inputs.seo.description` is a string (unconditional) and halts `ValidatorHalt('INVALID_UNIT_SPECS', …)` naming the file on miss; `target_word_count` behavior unchanged; `normalizeRelpath` exported; new pure matched-spec resolver returning `{ outputRelpath, spec }` or raising a coverage halt naming the unmatched `output_relpath`.
- `test-content-quality/scripts/meta-description-core.ts` (new): `validateMetaDescription(filePath, contentRoot, specIndex): Violation[]` — resolves the matched spec via the shared resolver, counts code points with `[...spec.inputs.seo.description].length`, emits a blocking `Violation` (`rule: 'meta-description-length'`, `line: 0`, bounded `paragraph_excerpt`, `evidence` = count + `unit_id` + `output_relpath`) when `> 160`, none at `≤ 160`.
- `test-content-quality/scripts/content-quality-core.ts`: `unit_specs_path` required in `ContentQualityHandoff.inputs` + `MISSING_INPUT` halt in `readHandoff`; run-site `… ? … : new Map()` removed; `…metaDescriptionViolations` added to the per-file `violations` spread; `'meta-description-length'` added to `checked_rules`.
- `test-content-quality/test/run-fixtures.ts`: shared-builder reshape (see Workstream E) + new cases.
- Blueprints: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` — `unit_specs_path` wired into the `content-quality-check` phase prose and the Phase Contracts handoff row.
- Docs: `test-content-quality/SKILL.md`, `subroutines/validation/run-content-quality.md`, `.claude/docs/validation.md`, `.claude/docs/reference-index.md`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifics this issue locks: parse the spec value once on the shared `UnitSpec`; one `*-core.ts` module matching the host's per-check convention; the matched-spec resolver is shared in code but used in halt-mode only by the new rule; the fixture migration reshapes shared builders rather than editing ~30 cases by hand.

## Risks

1. **Fixture blast radius is the dominant workstream (highest).** Two waves, and the larger one is easy to under-count:
   - **`MISSING_INPUT` wave (larger):** every full `runContentQuality` fixture that today omits `unit_specs_path` (the inline-handoff runs — `expectReportLocation`, `expectOutOfScopeThinNoAdvisory`, the proper-noun and render-ready runs, ~30 `expectRun(...)` cases) throws at `readHandoff` *before* the new parser runs. Patching on-disk fixture YAMLs does not green these — the `handoff(name)` builder itself must synthesize covering specs.
   - **`INVALID_UNIT_SPECS` wave:** every spec-building helper (`writeUnitSpec`, `writeUnitSpecWithOrigin`) and on-disk fixture spec omits `seo` and throws once `readUnitSpec` requires it.
   - **Mitigation:** reshape the two shared builders first (default short `seo.description` + per-deliverable covering spec), run the suite, fix residue. Do not edit cases by hand.
2. **Intentional negative tests must survive the helper reshape.** The helper-generated coverage must NOT erase the `MISSING_INPUT` and missing-spec-match tests: the missing-input case constructs a handoff without `unit_specs_path`; the missing-match case provides a valid spec directory that does not match the deliverable. Both halt contracts must stay observable.
3. **Content-depth branch reachability narrows (not behavior).** With `unit_specs_path` always required and missing-match halting earlier in the same per-file pass, `content-depth`'s `no_unit_specs_path` / `no_spec_match` fallback *reasons* can no longer fire through `runContentQuality`. The code in `resolveDepthFloor` is untouched and stays covered by the direct-call fixtures (`expectContentDepthCoreFixtures`, `expectContentDepthDirectoryInference`) that pass `new Map()` straight to `validateContentDepth`. Do **not** delete the now-unreachable-via-run branches — that would regress the direct-call tests and is out of scope.
4. **Counting contract is untestable without an astral case.** `String.length` and `[...].length` agree for all BMP text, so a 160/161 ASCII boundary fixture proves the ceiling but NOT the code-point contract. A surrogate-pair description fixture is required so a regression to UTF-16 `.length` fails.
5. **`paragraph_excerpt` of a long description** could bloat the report row; bound it to a prefix so `renderMarkdownReport` stays readable.

## Settled Decisions (carried from planning, closed in implementation)

| Decision point | Resolution |
|---|---|
| Enforcement target | `test-content-quality`, reading `inputs.seo.description` from the matched unit spec |
| Validator placement | New `meta-description-core.ts`, composed into the per-file blocking `violations` spread (inline-in-orchestrator rejected by both consultants) |
| Spec parsing | Required string under `inputs.seo`, parsed once on the shared `UnitSpec` at `readUnitSpec` |
| **Open planning item (SEO-indexable scoping)** | **CLOSED in favor of an unconditional guard.** `extract-unit-specs.md` lists `inputs.seo` under "Common fields (all unit types)" — Required, sourced from `meta-mapping.md`, with `legal-page` and `commerce-functional` in the same spec system, no carve-out — and `contracts.md` marks `description` non-optional. Universal indexability holds, so the required-string guard applies unconditionally at `readUnitSpec`. **No non-indexable exemption lane is pre-built** (YAGNI; it would reintroduce the silent-skip surface this issue removes). A future non-indexable unit type is a deliberate contract change re-surfaced through planning, not a silent skip. |
| `unit_specs_path` | Required; `MISSING_INPUT` halt in `readHandoff`; run-site empty-`Map` fallback removed |
| Missing spec match | Mandatory-coverage halt naming the unmatched `output_relpath` |
| Ceiling | Hard fail at `> 160`, no floor |
| Counting | Code points (`[...description].length`), locked by a 160/161 boundary fixture **and** a surrogate-pair fixture |
| `Violation.line` | `0`, with count + `unit_id` + `output_relpath` in `evidence` |
| Matched-spec resolver | Shared pure helper, halt-mode, used by the new rule only; **never** wired into `content-depth`'s tolerant fallback |
| Test surface | Reshape `test/run-fixtures.ts` shared builders; no parallel harness |
| `dev-build-astro` | Untouched |

## Ordered Execution Structure

Land in this order so each step keeps the suite reasoning-about-able; the fixture reshape (E) must precede running the full suite.

### A. Spec model + boundary parse (`content-depth-core.ts`)
- [x] Add `seo: { description: string }` to `UnitSpec.inputs` (non-optional) and `seo?: { description?: unknown }` to `UnitSpecCandidate.inputs`.
- [x] In `readUnitSpec`, beside the existing `target_word_count` guard: validate `inputs.seo` is an object and `inputs.seo.description` is a string; on miss raise `ValidatorHalt('INVALID_UNIT_SPECS', …)` naming the file. Unconditional (Settled decisions).
- [x] Leave `target_word_count` parsing and `resolveDepthFloor` untouched.

### B. Shared resolver + export (`content-depth-core.ts`)
- [x] Change `normalizeRelpath` from module-private to exported.
- [x] Add a pure matched-spec resolver `(filePath, contentRoot, specIndex)` → `{ outputRelpath, spec }` or `ValidatorHalt` naming the unmatched `output_relpath`.
- [x] Do not call the resolver from `validateContentDepth` — its tolerant `specIndex.get(outputRelpath) ?? null` line stays.

### C. New blocking validator (`meta-description-core.ts`)
- [x] `validateMetaDescription(filePath, contentRoot, specIndex): Violation[]`, mirroring `validateRenderReadyFields`' signature shape.
- [x] Resolve the matched spec via the shared resolver; count `[...spec.inputs.seo.description].length`.
- [x] On `> 160`: one `Violation` `{ file, line: 0, paragraph_excerpt: <bounded prefix>, rule: 'meta-description-length', evidence: 'length N > 160; unit_id <id>; output_relpath <relpath>' }`. At `≤ 160`: `[]`.

### D. Required input + compose + wire (`content-quality-core.ts` + blueprints)
- [x] Make `ContentQualityHandoff.inputs.unit_specs_path` required; raise `ValidatorHalt('MISSING_INPUT', …)` in `readHandoff` beside the existing `proper_noun_evidence_path` / `log_path` checks.
- [x] Remove the `handoff.inputs.unit_specs_path ? … : new Map()` run-site branch so `buildSpecIndex(resolveRepoPathField(handoff.inputs.unit_specs_path))` is the only path.
- [x] Add `…metaDescriptionViolations` to the per-file `violations` spread and `'meta-description-length'` to `checked_rules`.
- [x] Wire `unit_specs_path` into the `content-quality-check` phase prose and the Phase Contracts handoff row of `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`.

### E. Fixture migration (`test/run-fixtures.ts`) — the heavy part
- [x] Extend `writeUnitSpec` / `writeUnitSpecWithOrigin` to always emit an `inputs.seo.description` line (short default) so existing spec-building cases pass `readUnitSpec`.
- [x] Reshape the `handoff(name)` builder (and inline `runContentQuality({…})` cases) so each run gets a synthesized covering spec per markdown deliverable under its content root, default short description.
- [x] Preserve the intentional negatives: the missing-input case builds a handoff WITHOUT `unit_specs_path`; the missing-match case supplies a valid-but-non-matching spec directory (Risk 2).
- [x] Add cases: `> 160` fail, `= 160` pass, `< 160` pass (no floor), missing `unit_specs_path` → `MISSING_INPUT`, missing-spec-match → coverage halt, 160/161 boundary, surrogate-pair code-point.
- [x] Keep direct-call `validateContentDepth(…, new Map())` fixtures exercising the advisory fallback branches (Risk 3).

### F. Docs
- [x] `test-content-quality/SKILL.md` validation checklist; `subroutines/validation/run-content-quality.md`; `.claude/docs/validation.md`; `.claude/docs/reference-index.md` — new blocking rule, now-required `unit_specs_path`, code-point counting contract, content-depth still advisory.

## Review Addendum

No live forks remain after the rebuttal round. Both consultants converged on the full vertical change; the rebuttals contributed three refinements now folded into this brief: (1) the open planning item is closed in favor of an unconditional `readUnitSpec` guard with no pre-built exemption lane; (2) the fixture cost is dominated by the `MISSING_INPUT` wave at the `handoff()` builder, so the migration is a shared-builder reshape, with intentional negatives preserved; (3) the surrogate-pair fixture is mandatory to actually lock the code-point counting contract. The stale-scaffold risk Codex raised is resolved by this rewrite.

## Regression Checklist

- [x] `bun run test:content-quality` green after the fixture reshape.
- [x] `bun run hooks:typecheck` clean.
- [x] Humanizer/paragraph, render-ready, proper-noun violation behavior unchanged.
- [x] Advisory-vs-violation split preserved: run `status = violations.length === 0 ? 'pass' : 'fail'`, advisories still excluded.
- [x] `validateContentDepth` and `resolveDepthFloor` behavior unchanged; direct-call fixtures still green.
- [x] Descriptions 150–160 still pass; `< 150` pass (no floor); 160 pass, 161 fail.
- [x] Surrogate-pair description that is `≤ 160` code points does not false-fail.

## Rollout Notes

The required-`unit_specs_path` change and the blueprint wiring must ship together: the moment `readHandoff` requires the path, any blueprint or invocation not supplying it halts with `MISSING_INPUT`. There is no staged middle state where the input is required but blueprints are unwired. The fixture reshape (E) must land in the same change for the suite to stay green.

## Done Means

`test-content-quality` deterministically blocks an over-length meta description by reading `inputs.seo.description` (required string) from the now-required unit-spec index through a new blocking `meta-description-core.ts` validator: code-point counting locked by 160/161 boundary and surrogate-pair fixtures, mandatory spec coverage, `MISSING_INPUT` on absent `unit_specs_path`, the three website blueprints wired to supply specs, `content-depth`'s advisory path and tolerant fallback untouched at the code level, and docs updated — with `bun run test:content-quality` and `bun run hooks:typecheck` clean.

## Grounding Anchors

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts`
- `.claude/skills/test-content-quality/scripts/content-depth-core.ts`
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`
- `.claude/skills/test-content-quality/test/run-fixtures.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

## Doc/Code Tensions

- **Open planning item resolved (universal indexability holds):** `extract-unit-specs.md` "Common fields (all unit types)" makes `inputs.seo.description` Required for every unit type, and `contracts.md` marks it non-optional, so the required-string guard applies unconditionally at `readUnitSpec`; no non-indexable exemption is built. A future unit type that legitimately omits `inputs.seo` is a deliberate contract change re-surfaced through planning, not a silent skip.
- **content-depth fallback reachability (accepted consequence):** promoting `unit_specs_path` to required and halting on missing-match makes `content-depth`'s `no_unit_specs_path` / `no_spec_match` advisory reasons unreachable through `runContentQuality`; `resolveDepthFloor` is left untouched and stays covered by direct-call fixtures.
- **Keywords shape drift (pre-existing, out of scope):** `extract-unit-specs.md` shows both `keywords: [string]` (common-fields block) and `keywords: { primary, secondary }` (per-type examples). This issue parses only `description`; the drift is noted, not fixed here.
- **`contracts.md` verbatim-preservation silence (deferred):** the contract sources `inputs.seo.description` "from meta-mapping" but is silent on verbatim preservation or length; deferred to a separate issue per planning.

## Addendum Log

- 2026-06-25: Scaffold created during consult-issue import.
- 2026-06-25: Implementation synthesis — merged both independent implementation positions plus both rebuttal addendums into this execution brief. Both consultants converged with zero live forks; rewrote the stale scaffold into an ordered execution contract. Closed the inherited open planning item in favor of an unconditional `readUnitSpec` guard (no exemption lane). Centered the fixture migration on the `MISSING_INPUT` wave via a shared-builder reshape with intentional negatives preserved, and locked the code-point counting contract with a mandatory surrogate-pair fixture. Awaiting operator approval to mark execution-ready (I-ready).
