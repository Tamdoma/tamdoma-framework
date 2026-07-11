# Position

Claude's independent implementation position for `audience-language-boundary`, written against `implementation/plan.md` (pending scaffold) and the inherited `planning/plan.md` synthesis. All seven planning decisions are treated as settled; this position converts them into concrete execution mechanics, verified against the live surfaces in this pass.

The strongest implementation model already exists in the codebase: `meta-description-core.ts` is a pure validator with the exact signature shape the new rule needs — `(filePath, contentRoot, specIndex)` resolving its matched spec via `resolveMatchedUnitSpec` and returning `Violation[]` with spec-surface violations at `line: 0` (`.claude/skills/test-content-quality/scripts/meta-description-core.ts`). `meta-jargon-core.ts` should be its structural sibling, not a variation on `render-ready-core.ts` — the render-ready validator is route-gated and returns `[]` for any file whose frontmatter lacks `route` (`.claude/skills/test-content-quality/scripts/render-ready-core.ts`, `validateRenderReadyFields`), which would silently exempt routeless deliverables from the jargon guard. The meta-jargon rule must run unconditionally per matched file.

Key mechanics verified live this pass:

- Composition point: `runContentQuality` builds each file report from validator calls at one site and appends rule names to a literal `checked_rules` array (`.claude/skills/test-content-quality/scripts/content-quality-core.ts`, `runContentQuality`). Adding one call plus one `'meta-jargon'` entry preserves report shape, sorting (`line` then `rule`), and exit semantics untouched.
- `readUnitSpec` is module-private inside `content-depth-core.ts` and only reached through `buildSpecIndex`, so extending it cannot leak beyond `test-content-quality` (`.claude/skills/test-content-quality/scripts/content-depth-core.ts`, `readUnitSpec`).
- The fixture harness's `writeUnitSpec`/`writeUnitSpecWithOrigin` emit specs without `inputs.seo.title`, and exactly two checked-in spec fixtures exist (`proper-noun-authored-scope-fail/unit-specs/profile.yaml`, `proper-noun-preserved-scope-pass/unit-specs/profile.yaml`) (`.claude/skills/test-content-quality/test/run-fixtures.ts`, `writeUnitSpec`). The required-title migration is therefore three small edits plus the parser change, all in one commit.
- The fixture harness asserts an exact methodology string in `report.md` (`run-fixtures.ts`, `expectRun`); the report's methodology line must not be reworded, only the rule added to `checked_rules`.
- `extractMarkdownBody` already yields `{ body, line_offset }` with the `<!-- METADATA -->` cut and frontmatter offset, so body-surface violations get real file line numbers for free (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts`, `extractMarkdownBody`).
- `pv-skip` suppression lives entirely inside the shared validator core's paragraph pipeline; a validator that never consults skip markers cannot be suppressed by them, so decision 6's `pv-skip` non-suppression holds by construction — no skip-marker code in the new core.

# Recommended Direction

Execute in this order, each step leaving the suite green:

**Step 1 — Constants file.** Add `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`:

```json
{
  "$schema": "meta-jargon-prohibitions-v1",
  "prohibited_terms": ["SEO", "AEO", "E-E-A-T", "CRO", "SERP", "conversion funnel"]
}
```

Data only, mirroring `render-ready-prohibitions.json` (`.claude/skills/_shared/constants/render-ready-prohibitions.json`).

**Step 2 — Parse boundary + atomic fixture migration.** In `content-depth-core.ts`: add `title: string` to `UnitSpec.inputs.seo` (required, halt `INVALID_UNIT_SPECS` with the same message pattern as the description check) and `voice: { vocabulary: { use: string[] } } | null` to `UnitSpec.inputs` (absent or null `inputs.voice` → `null`; when present, `vocabulary.use` must be an array of strings — anything else halts `INVALID_UNIT_SPECS`). Same change set: add a `title` parameter with a fixture default to `writeUnitSpec`/`writeUnitSpecWithOrigin` in `test/run-fixtures.ts`, and add `title:` lines to both checked-in `profile.yaml` fixtures. No optional field, no fallback, per planning decision 5.

**Step 3 — Validator core.** `meta-jargon-core.ts` exporting `validateMetaJargon(filePath: string, contentRoot: string, specIndex: Map<string, UnitSpec>): Violation[]`:

- Load constants via the `constantsPath` + `fileURLToPath` pattern from `render-ready-core.ts`; validate shape once at load (exact `$schema` marker, non-empty string array) and halt with a specific `ValidatorHalt('INVALID_CONSTANTS', …)` naming the path and the expected shape — `ValidatorHalt` codes are open strings and the CLI already maps any halt to exit 2 (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts`, `ValidatorHalt`).
- Resolve the matched spec with `resolveMatchedUnitSpec`; compute the exemption set as normalized whole-entry equality between `spec.inputs.voice?.vocabulary.use ?? []` and blocklist terms.
- Normalization: trim, Unicode-aware lowercase, collapse internal whitespace. Matching: one compiled regex per non-exempt term — escaped literal with internal whitespace generalized to `\s+`, wrapped in `(?<![A-Za-z0-9])` / `(?![A-Za-z0-9])` boundaries, `iu` flags. This makes `SEOs` and `AERODYNAMICS` non-matches while `SEO/AEO-first`, `SEO.` and `conversion  funnel` (line-internal double space) match; `E-E-A-T` keeps its hyphens as literal characters.
- Surfaces: (a) visible body via `extractMarkdownBody`, scanned line by line for stable `line`/excerpt evidence, with link destinations masked first (replace `](…)` payloads before scanning so anchor text is scanned but URLs are not); (b) `spec.inputs.seo.title`; (c) `spec.inputs.seo.description` — both spec surfaces at `line: 0` following the `meta-description-length` precedent.
- One violation per (term, surface), deduplicated within surface; `rule: 'meta-jargon'`; evidence names the matched term, the surface (`body` / `inputs.seo.title` / `inputs.seo.description`), `unit_id`, `output_relpath`, and the audience-language section of `write-content/kit/contracts.md` as owning contract.
- No `content_origin` read anywhere in the file — origin-blind by omission, matching decision 7.

**Step 4 — Composition.** In `runContentQuality`: add `const metaJargonViolations = validateMetaJargon(file, contentRoot, specIndex);` beside the meta-description call, spread it into the violations array, and append `'meta-jargon'` to the `checked_rules` literal (`content-quality-core.ts`, `runContentQuality`). Nothing else in the runner changes.

**Step 5 — Fixtures.** Two lanes, following the harness's existing split:

- Fixture-dir cases through `expectRun` for body-surface behavior: `meta-jargon-clean` (pass), `meta-jargon-body-fail` (per-term hits across paragraph, heading, list, table, anchor text; case variants; `E-E-A-T`; `conversion funnel`), `meta-jargon-containing-word-pass` (`SEOs`, link-destination URL containing `seo`), `meta-jargon-metadata-boundary-pass` (term only after `<!-- METADATA -->`), `meta-jargon-pv-skip-fail` (marker present, still fails), `meta-jargon-preserved-fail` (checked-in spec with `content_origin: preserved`, still fails).
- One programmatic `expectMetaJargonSpecSurfaces()` in the style of `expectMetaDescriptionFixtures` for spec-driven cases: SEO-title-only fail, meta-description-only fail, exact override pass (`use: ["SEO"]`), near-match override fail (`use: ["SEO services"]` does not exempt `SEO`), one override not exempting another term (`run-fixtures.ts`, `expectMetaDescriptionFixtures` precedent).

**Step 6 — Prep rule.** In `extract-unit-specs.md`: extend Step 2's USP extraction with the audience-translation obligation (USPs entering renderable spec fields are restated as evidence-faithful customer-visible benefit statements; blocklisted methodology vocabulary never passes through verbatim; no invented claims); annotate the `usps` fields in the local and national Step 3 templates; add an untranslatable-USP paragraph to Step 6.5 that appends `warning` entries to the existing Step 7 `DATA GAPS` block without touching the depth-field table or any HALT path (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, Steps 2/3/6.5/7). The ecommerce template gains nothing — its `brand` block carries no `usps` field (operator-locked cover-if-present).

**Step 7 — Contracts and docs.** New `## Audience Language Contract` section in `write-content/kit/contracts.md` placed after `## Brand Voice Application Rules` (it layers directly on voice rule 4): framework blocklist beneath unchanged `voice.vocabulary.avoid`, `voice.vocabulary.use` as the sole exact-term override, prep translation obligation, and the `meta-jargon` rule as enforcement — this section is the evidence target the validator cites. Update `test-content-quality/SKILL.md` (description sentence, validation checklist bullets — including extending the matched-spec bullet so specs provide `inputs.seo.title` and `description`), `kit/quickref.md`, `validation/run-content-quality.md` (inputs table `unit_specs_path` sentence, procedure step, halt list gains missing-title parse halt), `write-content/SKILL.md` validation contract, and `reference-index.md` rows (new rows for the constants file and `meta-jargon-core.ts`; touched rows for the runner, subroutine contract, and `extract-unit-specs.md`).

**Step 8 — Verification.** `bun .claude/skills/test-content-quality/test/run-fixtures.ts` green including all new cases; `bun run hooks:typecheck` and `bun run hooks:verify` green; grep the diff to confirm zero behavior change to `voice.vocabulary.avoid`, prep HALT codes, and the existing methodology string in `renderMarkdownReport`.

# Risks

- **Required `inputs.seo.title` is the sharpest edge of the change.** Any real project's existing unit-spec directory generated before this change will halt the whole gate with `INVALID_UNIT_SPECS` on the first title-less spec — a run-level halt (exit 2), louder than a `meta-jargon` violation (exit 1). The producer contract has required `inputs.seo.title` all along (`write-content/kit/contracts.md`, Required Unit Spec Fields), so this enforces an existing contract, but rollout notes must state it plainly: legacy spec directories need regeneration or a one-line title backfill before re-running the gate. This lands before the plan's preserved-content residual risk — the parse halt will be hit before any jargon scan on stale spec sets.
- **Regex boundary classes are ASCII.** `(?<![A-Za-z0-9])` treats accented letters as boundaries, so `SEO` inside a hypothetical `SEOéval` would match. Acceptable for this blocklist (all-ASCII terms, English prose) and deterministic; noted so the rebuttal round can contest it rather than discover it.
- **Link-destination masking is a new micro-parser.** The masking regex must not eat multi-link lines greedily; the containing-word pass fixture must include two links on one line to pin this.
- **Report noise on jargon-heavy legacy pages.** One violation per (term, surface) keeps reports bounded, but a preserved About page can still emit several violations at once; that is the designed behavior per decision 7, mitigated by checkpoint approval, not by the validator.

# Simpler Alternative

Fold the matching into `render-ready-core.ts` (it already loads a `_shared/constants` prohibitions file) and skip the new core. Rejected on live evidence: `validateRenderReadyFields` short-circuits to `[]` when frontmatter has no `route`, gating the entire file on a field the jargon rule must not depend on, and it has no access to the spec index its callers already hold — wiring `specIndex` through it would entangle two unrelated failure classes in one file (`render-ready-core.ts`, `validateRenderReadyFields`). The one-core-per-failure-class pattern (`render-ready`, `proper-noun`, `content-depth`, `meta-description`) is the host convention; a fifth sibling is the low-complexity path, not the extra one.

A genuinely simpler cut inside the chosen shape: skip `INVALID_CONSTANTS` and let malformed JSON throw raw. Rejected — the plan requires a specific configuration error, and the raw `JSON.parse` error would surface without the file's contract; the halt is four lines.

# Checklist

- [ ] `meta-jargon-prohibitions.json` added with `$schema: meta-jargon-prohibitions-v1` and the six initial terms; no behavior fields.
- [ ] `UnitSpec`/`readUnitSpec` extended: required `inputs.seo.title`, nullable `inputs.voice.vocabulary.use`; halts use existing `INVALID_UNIT_SPECS` message pattern.
- [ ] `writeUnitSpec`/`writeUnitSpecWithOrigin` emit titles; both checked-in `profile.yaml` fixtures migrated in the same change.
- [ ] `meta-jargon-core.ts` added: constants load validated once (`INVALID_CONSTANTS`), normalized whole-entry override equality, ASCII-alphanumeric boundary regex per term with `iu` flags and `\s+` for in-term whitespace, body via `extractMarkdownBody` with link destinations masked, spec title/description surfaces at line 0, one violation per (term, surface), no origin or skip-marker reads.
- [ ] `runContentQuality` composes the call and adds `'meta-jargon'` to `checked_rules`; report shape, sorting, methodology string, and exit semantics unchanged.
- [ ] Fixture-dir cases: clean pass, body fail matrix, containing-word/link-destination pass (multi-link line), METADATA-boundary pass, `pv-skip` still-fails, preserved-unit still-fails.
- [ ] Programmatic spec-surface cases: title-only fail, description-only fail, exact override pass, near-match override fail, cross-term override fail.
- [ ] `extract-unit-specs.md` Steps 2/3/6.5 amended; ecommerce template untouched; no new HALT; DATA GAPS entries use the existing Step 7 block format.
- [ ] `## Audience Language Contract` added to `kit/contracts.md` after Brand Voice Application Rules; named as the validator's evidence target.
- [ ] `test-content-quality/SKILL.md`, `kit/quickref.md`, `validation/run-content-quality.md`, `write-content/SKILL.md`, and `reference-index.md` rows updated.
- [ ] Rollout note written: legacy unit-spec directories without `inputs.seo.title` halt the gate at parse; regenerate specs or backfill titles before re-running.
- [ ] `bun .claude/skills/test-content-quality/test/run-fixtures.ts`, `bun run hooks:typecheck`, `bun run hooks:verify` all green.

## Rebuttal Addendum

Written against Codex's independent implementation position only. The two positions agree on every planning-decision translation: same composition seam, same atomic parser migration, same data-only constants file with a strict local loader, same three scan surfaces, same singular-exemption stance, same docs-last ordering. The disagreements below are execution-mechanics refinements, with live-surface verification performed in this pass.

**Concession 1 — verification commands.** Codex's checklist runs `bun run test:content-quality` then `bun run framework:verify`; both exist as registered scripts, and `framework:verify` already chains `hooks:verify` (which chains `hooks:typecheck`) plus `test:content-quality` (`package.json`, `scripts.framework:verify`). My Step 8 invoked the fixture runner by raw path and the hooks scripts individually — Codex's registered-command form is the host-idiomatic one and matches the planning checklist's "repository's registered framework verification command". Adopted.

**Concession 2 — Unicode boundary classes.** Codex proposes Unicode letter/number boundaries where I proposed ASCII `[A-Za-z0-9]` and flagged the accented-adjacency false positive myself as a risk. `(?<![\p{L}\p{N}])` / `(?![\p{L}\p{N}])` with the `u` flag is equally deterministic, strictly reduces false positives, and costs nothing. Adopted; my body-fail fixtures still pin `SEOs` and case variants, unchanged.

**Concession 3 — explicit parser-halt fixture cases.** Codex's slice 2 adds focused parser failure cases for missing `title` and malformed present `voice.vocabulary.use`. My checklist specified the halts but not fixtures proving them; the halt paths need pinning as much as the rule paths. Adopted into the fixture lane.

**Challenge 1 — "parse once per validation run" has no seam.** Codex's step 3 offers "once per validation run or module lifetime" for constants loading. There is no run handle in the validator signature to hang per-run caching on, and the host precedent is a plain per-call `readFileSync` + `JSON.parse` with no cache and no shape validation (`.claude/skills/test-content-quality/scripts/render-ready-core.ts`, `readRenderReadyProhibitions`). The new core should keep the per-call load for precedent fidelity and add only the plan-required shape validation; if load cost ever matters, a module-level lazy memo is the fallback — "per validation run" should be dropped as unimplementable in the current shape.

**Challenge 2 — evidence excerpts must quote the source line, not the projection.** Codex's step 5 says "replace markdown links with their visible labels before matching." If matching runs on a label-substituted line and that same string feeds the violation excerpt, the report quotes text that does not exist in the file, and match columns drift from source columns. The projection (destination masking or label substitution) must be a matching-only view; `paragraph_excerpt` must carry the original source line, consistent with how existing rules quote real file content (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts`, `Violation.paragraph_excerpt`). My position's masking framing has the same trap; naming it here so the synthesis pins it: match on the projected line, report the original.

**Challenge 3 — fixture helpers should omit absent voice, not emit `voice: null`.** Codex's slice 2 has the fixture writer helpers emit `voice: null` by default. If every generated fixture spec carries an explicit `voice:` key, the absent-key parse path — the shape every legacy real-world spec actually has — is exercised by zero generated fixtures. The helpers should omit `voice` by default (covering absence for free in every existing case) and take an opt-in parameter for present voice data used only by the override cases (`.claude/skills/test-content-quality/test/run-fixtures.ts`, `writeUnitSpec`).

**Gap 1 — the report methodology string is load-bearing.** The fixture harness asserts an exact methodology sentence in the rendered `report.md`; adding `meta-jargon` to `checked_rules` while leaving that sentence byte-identical is a real constraint Codex's "leave the report schema unchanged" does not surface (`.claude/skills/test-content-quality/test/run-fixtures.ts`, `expectRun`). The implementer needs this named or the first fixture run fails on a reworded report line.

**Gap 2 — the parse-halt rollout note.** Codex's risk list covers preserved-content rollout prose but not the sharper edge: required `inputs.seo.title` halts the entire gate at exit 2 on the first legacy title-less spec, before any `meta-jargon` scan runs. Legacy projects hit this halt first, not the jargon rule. The rollout notes in the synthesized execution plan must state the regenerate-or-backfill remedy explicitly (`.claude/skills/test-content-quality/scripts/content-depth-core.ts`, `readUnitSpec` INVALID_UNIT_SPECS halts).

**Gap 3 — multi-link line negative fixture.** Whichever link projection wins Challenge 2, the containing-word pass fixture must include two links on one line so a greedy projection regex cannot pass by accident. Carrying this from my independent position into the shared fixture matrix.

Net: no fork requires operator input. Synthesis should take Codex's slice ordering and verification commands, my per-call constants load and source-line evidence rule, Unicode boundaries, omit-by-default voice in fixture helpers, and the three gap items above.

## Addendum Log

- 2026-07-11: Scaffold created at issue import.
- 2026-07-11: Independent implementation position written from `implementation/plan.md` scaffold and inherited `planning/plan.md` synthesis; grounded against `content-quality-core.ts`, `content-depth-core.ts`, `meta-description-core.ts`, `render-ready-core.ts`, `run-fixtures.ts`, `markdown-body.ts`, `types.ts`, `render-ready-prohibitions.json`, `extract-unit-specs.md`, `kit/contracts.md`, `test-content-quality/SKILL.md`, `run-content-quality.md`, and `reference-index.md` rows.
- 2026-07-11: Rebuttal addendum written against Codex's independent implementation position; verified `package.json` registered scripts and the per-call uncached `readRenderReadyProhibitions` load in this pass.
