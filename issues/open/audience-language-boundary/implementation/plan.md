# Implementation Brief

Seed: `issues/open/audience-language-boundary.md`
Issue root: `issues/open/audience-language-boundary/`
Status: Synthesized — awaiting operator approval to become execution-ready.

## Inherited Intent Snapshot

- **Requested change:** Audience-translation rule at `prep/extract-unit-specs` plus a framework-owned deterministic `meta-jargon` blocking rule composed into the existing `test-content-quality` gate, backed by a data-only `_shared/constants` blocklist and an extended strict unit-spec parse boundary.
- **Execution outcome sought:** Blocklisted methodology vocabulary (SEO, AEO, E-E-A-T, CRO, SERP, conversion funnel) in renderable body prose, SEO title, or meta description fails the quality gate deterministically; prep restates USPs into customer-visible language before specs are written; declared `voice.vocabulary.use` terms are the sole exemption.
- **Why this implementation matters now:** Internal methodology vocabulary shipped to a live consumer site ("built transparent and SEO/AEO-first" on an About page) and was first detected by the end client; the leak is probabilistic per writer, so it ships intermittently and silently.
- **Constraints and exclusions:** No app-local consumer cleanup; no general write-content rewrite; no vocabulary changes to business-analysis skills; `voice.vocabulary.avoid` behavior byte-identical; no advisory mode, no origin-based exemption, no `pv-skip` suppression.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Operator approves this synthesis (`I-synth` → `I-ready`), then `implement-issue` runs the ordered slices below.

## Implementation Scope

- `.claude/skills/test-content-quality/scripts/content-depth-core.ts` — extend `UnitSpec`/`readUnitSpec` once: required `inputs.seo.title`, nullable `inputs.voice.vocabulary.use`.
- `.claude/skills/test-content-quality/test/run-fixtures.ts` and both checked-in `unit-specs/profile.yaml` fixtures — atomic title migration plus new fixture lanes.
- `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` — new data-only versioned blocklist.
- `.claude/skills/test-content-quality/scripts/meta-jargon-core.ts` — new pure validator, structural sibling of `meta-description-core.ts`.
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — one composition call plus one `checked_rules` entry.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Steps 2/3/6.5 audience-translation and untranslatable-USP rules.
- `.claude/skills/write-content/kit/contracts.md` — new `## Audience Language Contract` section (owning contract cited in violation evidence).
- Docs: `test-content-quality/SKILL.md`, `test-content-quality/kit/quickref.md` (including the pre-existing required-handoff divergence repair), `subroutines/validation/run-content-quality.md`, `write-content/SKILL.md`, `.claude/docs/reference-index.md` rows.

## Non-Goals

- App-local cleanup in the reporting consumer project; already-corrected live copy stays untouched.
- Any general tone or quality rewrite of `write-content`; no vocabulary changes to business-analysis skills.
- No writer-side deterministic runner, no duplicate `dev-build-astro` jargon gate, no advisory mode, no origin-based or `pv-skip` exemption.
- No second YAML parser, no optional/fallback `inputs.seo.title`, no `usps` field added to the ecommerce template.
- No stemming, synonyms, or fuzzy matching; the blocklist carries no behavior fields.

## Deliverables

1. Extended strict parse boundary in `content-depth-core.ts` with atomic fixture-generator and checked-in-fixture migration.
2. `.claude/skills/_shared/constants/meta-jargon-prohibitions.json` (`$schema: meta-jargon-prohibitions-v1`, `prohibited_terms` array with the six initial terms).
3. `meta-jargon-core.ts` exporting `validateMetaJargon(filePath, contentRoot, specIndex): Violation[]`, composed into `runContentQuality` with `'meta-jargon'` in `checked_rules`.
4. Prep audience-translation rule in `extract-unit-specs.md` Steps 2/3/6.5 with DATA GAPS warnings for untranslatable USPs.
5. `## Audience Language Contract` in `kit/contracts.md` plus SKILL/quickref/subroutine/reference-index updates, including the quickref required-handoff repair.
6. Fixture suite: fixture-dir `expectRun` cases for body-surface behavior plus programmatic spec-surface/override cases plus parser-halt cases.

## Risks

- **Required `inputs.seo.title` halts legacy spec directories at parse.** The gate exits 2 (`INVALID_UNIT_SPECS`) on the first title-less spec, before any jargon scan. This enforces the existing producer contract (`kit/contracts.md`, Required Unit Spec Fields) but lands louder than the rule itself; see Rollout Notes.
- **Link-destination projection is a small hand-rolled scanner.** A first-`)` or greedy regex misreports destinations containing balanced parentheses or exposes URL text as visible copy; the fixture matrix pins multi-link lines, balanced-paren destinations, and angle-bracket destinations.
- **Report methodology string is asserted byte-exact by the fixture harness** (`run-fixtures.ts`, `expectRun`); the report edit is limited to the `checked_rules` addition.
- **Preserved legacy content can newly fail.** Accepted planning tradeoff (decision 7); mitigated by `voice.vocabulary.use` overrides and checkpoint approval, never by validator modes.
- **Prep rule is LLM-enforced.** The deterministic validator is the safety net; prep improves inputs but cannot guarantee them.

## Ordered Execution Structure

Execute as four slices, each leaving `bun run test:content-quality` green.

### Slice 1 — Parse boundary and fixture migration

- [x] `content-depth-core.ts`: add `title: string` (required) to `UnitSpec.inputs.seo`; halt `INVALID_UNIT_SPECS` with the same message pattern as the existing description check.
- [x] `content-depth-core.ts`: add `voice: { vocabulary: { use: string[] } } | null` to `UnitSpec.inputs`; absent or null `inputs.voice` parses to `null`; malformed present voice data (non-array or non-string entries in `vocabulary.use`) halts `INVALID_UNIT_SPECS`.
- [x] `test/run-fixtures.ts`: `writeUnitSpec`/`writeUnitSpecWithOrigin` gain a deterministic default `title`; `voice` is omitted by default so every existing generated fixture exercises the absent-key path, with an opt-in parameter emitting voice data only for override cases.
- [x] Add `title:` to both checked-in fixture specs (`proper-noun-authored-scope-fail/unit-specs/profile.yaml`, `proper-noun-preserved-scope-pass/unit-specs/profile.yaml`) in the same change.
- [x] Add focused parser-halt cases: missing `title`; present-but-malformed `voice.vocabulary.use`.

### Slice 2 — Blocklist constant and validator core

- [x] Add `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`: `{"$schema": "meta-jargon-prohibitions-v1", "prohibited_terms": ["SEO", "AEO", "E-E-A-T", "CRO", "SERP", "conversion funnel"]}`. Policy data only.
- [x] Add `meta-jargon-core.ts` following the `meta-description-core.ts` structural template: signature `(filePath, contentRoot, specIndex)`, matched spec via `resolveMatchedUnitSpec`, spec-surface violations at `line: 0`, runs unconditionally per matched file (no route gate).
- [x] Constants load: `constantsPath` + `fileURLToPath` pattern, plain per-call read matching the `readRenderReadyProhibitions` precedent, plus strict shape validation — exact `$schema` marker; non-empty string array; no empty terms; no normalization-duplicate terms — halting `ValidatorHalt('INVALID_CONSTANTS', …)` naming the path and expected shape.
- [x] Exemptions: whole-entry normalized equality between `spec.inputs.voice?.vocabulary.use ?? []` and blocklist terms; one override never exempts a different term.
- [x] Matching: normalization (trim, Unicode case, whitespace collapse); one compiled regex per non-exempt term — escaped literal, in-term whitespace generalized to `\s+`, wrapped in Unicode boundaries `(?<![\p{L}\p{N}])` / `(?![\p{L}\p{N}])`, `iu` flags. No stemming or fuzzy matching.
- [x] Surfaces: visible body via `extractMarkdownBody` scanned line by line; `spec.inputs.seo.title`; `spec.inputs.seo.description`. One violation per (term, surface); evidence names term, surface (`body` / `inputs.seo.title` / `inputs.seo.description`), `unit_id`, `output_relpath`, and the Audience Language Contract section.
- [x] Link handling: a small line-preserving destination scanner (not a greedy or first-`)` regex) removes destinations while retaining label text, handling multiple links per line, balanced-parenthesis destinations, and angle-bracket destinations. Matching runs on the projected line; `paragraph_excerpt` quotes the original source line.
- [x] No `content_origin` read and no skip-marker code anywhere in the file — origin-blindness and `pv-skip` non-suppression hold by construction.

### Slice 3 — Composition and rule fixtures

- [x] `content-quality-core.ts`: add the `validateMetaJargon` call beside the meta-description call, spread its violations into the combined array, append `'meta-jargon'` to the `checked_rules` literal. Report shape, violation sorting, methodology string, advisory channel, quarantine, and exit semantics unchanged.
- [x] Fixture-dir `expectRun` cases: `meta-jargon-clean` (pass); `meta-jargon-body-fail` (per-term hits across paragraph, heading, list, table, anchor text; case variants; `E-E-A-T`; `conversion funnel`); `meta-jargon-containing-word-pass` (`SEOs`, accented-letter adjacency, two links on one line, balanced-paren and angle-bracket destinations containing terms); `meta-jargon-metadata-boundary-pass` (term only after `<!-- METADATA -->`); `meta-jargon-pv-skip-fail`; `meta-jargon-preserved-fail` (`content_origin: preserved` still blocks).
- [x] Programmatic spec-surface cases in the style of `expectMetaDescriptionFixtures`: title-only fail; description-only fail; exact override pass (`use: ["SEO"]`); near-match override fail (`use: ["SEO services"]` does not exempt `SEO`); one override not exempting another term.

### Slice 4 — Prep rule, contracts, and index

- [x] `extract-unit-specs.md` Step 2: USPs entering renderable spec fields are restated as evidence-faithful customer-visible benefit statements; blocklisted methodology vocabulary never passes through verbatim; no invented claims.
- [x] `extract-unit-specs.md` Step 3: annotate the local `inputs.business.usps` and national `inputs.brand.usps` template fields; ecommerce template untouched (operator-locked cover-if-present).
- [x] `extract-unit-specs.md` Step 6.5: untranslatable USPs ("cannot state a faithful customer benefit from available source evidence") are omitted from renderable arrays and appended as `warning` entries in the existing Step 7 DATA GAPS block format; no new HALT; depth-field scan untouched.
- [x] `kit/contracts.md`: add `## Audience Language Contract` after `## Brand Voice Application Rules` — framework blocklist beneath unchanged `voice.vocabulary.avoid`; `voice.vocabulary.use` as the sole exact-term override; prep translation obligation; `meta-jargon` rule as enforcement and evidence target.
- [x] `test-content-quality/SKILL.md`: rule-family description sentence and validation checklist bullets, including matched specs providing `inputs.seo.title` and `description`.
- [x] `kit/quickref.md`: add the `meta-jargon` rule; repair the pre-existing divergence by adding `inputs.unit_specs_path` to Required handoff values (verified: `readHandoff` halts `MISSING_INPUT` without it while quickref omits it).
- [x] `validation/run-content-quality.md`: inputs table, procedure step, halt/fail list gains the missing-title parse halt and the `INVALID_CONSTANTS` halt.
- [x] `write-content/SKILL.md`: validation contract names the deterministic audience-language check.
- [x] `.claude/docs/reference-index.md`: new rows for `meta-jargon-prohibitions.json` and `meta-jargon-core.ts`; touched rows for the runner, subroutine, quickref, contracts, and `extract-unit-specs.md`.

## Review Addendum

QA reviewer pass completed 2026-07-11.

- [x] Contract scope, target files, naming, placement, and composition seam match the implementation brief.
- [x] Required SEO-title migration, strict optional voice parsing, Unicode matching, exact exemptions, origin blindness, and `pv-skip` non-suppression verified against code and fixtures.
- [x] Link-destination projection verified for multiple links, balanced parentheses, and angle-bracket destinations; generated body violations retain original source lines and evidence.
- [x] Documentation and reference-index rows match the live implementation; the quickref handoff divergence is repaired.
- [x] `bun run test:content-quality` passes, and generated `report.json`/`report.md` preserve the methodology string while adding `meta-jargon` evidence and `checked_rules` output.
- [x] Strengthened `meta-jargon-body-fail` assertions to pin all six expected terms, positive source lines, exact original excerpts, and body-surface evidence; the focused suite remains green.
- [ ] `bun run framework:verify` remains blocked by the pre-existing `design-create-mockup` refine-fixture hash mismatch reproduced in the untouched control checkout; leave the framework verification item open until the baseline is repaired or explicitly accepted by review.

## Regression Checklist

- [x] `voice.vocabulary.avoid` behavior byte-for-byte unchanged (grep the diff; no writes near voice rule 4).
- [x] Existing prep HALT codes and the Step 6.5 depth-field DATA GAPS scan unchanged for non-USP fields.
- [x] Existing content-quality rules, report output (including the byte-exact methodology string), and exit semantics unchanged for jargon-free content — all pre-existing fixtures pass unmodified except the two migrated spec files.
- [x] `pv-skip` behavior for existing paragraph rules unchanged; `meta-jargon` ignores it by construction.
- [x] Proper-noun origin branching (`isAuthoredInScope`) untouched; `meta-jargon` reads no origin.
- [x] `render-ready-core.ts` untouched.
- [x] Ecommerce template shape unchanged (no `usps` field added).
- [x] Spot-check local, national, and ecommerce blueprint handoffs so `unit_specs_path`, SEO fields, and voice overrides arrive at the quality gate unchanged.

## Verification

- [x] `bun run test:content-quality` green including all new fixture-dir, programmatic, and parser-halt cases.
- [ ] `bun run framework:verify` green (chains `hooks:verify`, typecheck, and the registered suite).
- [x] Inspect a generated `report.json`/`report.md` for `meta-jargon` evidence shape and unchanged existing rule output.

## Rollout Notes

- **Legacy unit-spec directories halt at parse.** Any spec directory generated before this change whose specs lack `inputs.seo.title` halts the whole gate with `INVALID_UNIT_SPECS` (exit 2) on the first title-less spec — before any jargon scan. Remedy: regenerate specs through the current prep, or backfill one `title:` line per spec. Operators of legacy projects hit this before they ever see a `meta-jargon` violation.
- **Preserved jargon-bearing content now blocks.** Legitimate terms are exempted by declaring them in `voice.vocabulary.use`; deliberate one-off acceptance stays at the existing checkpoint-approval surface. No validator escape hatch exists or should be added.
- **Blocklist extension** = one term in the constants JSON plus one fixture; no validator edits.

## Done Means

Internal methodology vocabulary can no longer travel from business-analysis USPs into deployed customer prose: prep restates it at the boundary, and the blocking `meta-jargon` rule deterministically rejects any leak reaching writer output or SEO metadata, while brand-voice behavior, declared legitimate uses, and every existing gate behavior are preserved.

## Grounding Anchors

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` - `runContentQuality` composition seam, `checked_rules` literal, `readHandoff` required inputs.
- `.claude/skills/test-content-quality/scripts/content-depth-core.ts` - `UnitSpec`, private `readUnitSpec`, `buildSpecIndex`, `resolveMatchedUnitSpec`.
- `.claude/skills/test-content-quality/scripts/meta-description-core.ts` - structural template: unconditional matched-spec validation, line-0 spec-surface violations.
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` - route-gated early return (disqualifying it as the rule's home); `constantsPath`/`readRenderReadyProhibitions` per-call load precedent.
- `.claude/skills/test-content-quality/test/run-fixtures.ts` - `writeUnitSpec`/`writeUnitSpecWithOrigin`, `expectRun` byte-exact report assertions, `expectMetaDescriptionFixtures` programmatic-case precedent.
- `.claude/skills/test-content-quality/kit/quickref.md` - required-handoff divergence repaired by this issue.
- `.claude/skills/_shared/constants/render-ready-prohibitions.json` - data-only versioned constants precedent.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/markdown-body.ts` - `extractMarkdownBody` METADATA-boundary primitive.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` - `Violation` shape, `ValidatorHalt` open string codes.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` - Steps 2/3/6.5/7, templates, DATA GAPS format.
- `.claude/skills/write-content/kit/contracts.md` - Required Unit Spec Fields, Brand Voice Application Rules, new contract placement.
- `package.json` - `scripts.test:content-quality` and `scripts.framework:verify` registered verification targets.
- `.claude/docs/reference-index.md` - index rows for the touched owners.

## Doc/Code Tensions

- `test-content-quality/kit/quickref.md` lists only `outputs.log_path` and a content root under Required handoff values, while `readHandoff` halts `MISSING_INPUT` when `inputs.unit_specs_path` is absent (`content-quality-core.ts`, `readHandoff`). Verified live during the implementation synthesis pass; repaired by Slice 4.
- Codex's "parse once per validation run" constants-caching option has no seam in the validator signature; the live precedent is an uncached per-call load (`render-ready-core.ts`, `readRenderReadyProhibitions`). Resolved: per-call load plus strict validation.
- All planning-phase tensions (ecommerce template shape, SEO-title fixture divergence, kebab rule identity, meta-mapping authority, preserved-origin conventions) remain as recorded in `planning/plan.md` and are honored by the slices above.

## Addendum Log

- 2026-07-11: Scaffold created at issue import; content pending planning approval.
- 2026-07-11: Implementation synthesis — merged both independent positions and both rebuttal addendums into four execution slices: Claude's meta-description-core sibling model, fixture lanes, per-call constants load, source-line evidence rule, and omit-by-default voice helpers; Codex's slice ordering, Unicode boundaries, registered verification commands, strengthened link-destination scanner, empty/duplicate constants validation, and quickref divergence repair (verified live this pass). Awaiting operator approval for `I-ready`.
