# Parity Notes — polish-write-skills

Subordinate to `implementation/plan.md`. One entry per changed file plus per-skill no-change justifications. All entries verified against the frozen-surface ledger (no frozen literal, threshold numeral, halt code, frontmatter key, template span, or dual-frozen token appears in any diff).

## Stage 2

### write-draft-pitch-copy (checkpoint 4a4ae11c)

- `SKILL.md` — Process step 4 now names where PAS / Rule of One / Seven Sweeps are defined (the bound shared Wiebe methodology library). One sentence extended; frontmatter, HALT token `MISSING_PITCH_SOURCE_EVIDENCE`, `DONE`/`Log:` return format, and `markdownFields` contract untouched. Behavior identical: the library was already default_load-bound; the pointer removes ambiguity, not content. Gates: skills:scan green, test:content-quality green.

### write-network-link-plan (checkpoint eff807b0)

- `subroutines/connectors/browser-core-verify.md` — removed a stray blank line splitting the numbered procedure between steps 2 and 3. Whitespace-only.
- `subroutines/validation/preflight.md` — same defect, same fix. Whitespace-only; `BROWSER_CORE_UNAVAILABLE` line byte-unchanged.
- No other file changed. `_schema_version: "0.1.0"` outlier untouched (deferred finding 3). Gates: fixture.ts green, skills:scan green.

### write-pbn-drip-cadence (checkpoint after eff807b0)

- `data/cadence-defaults.sources.md` — deduplicated the three Google Search Central case-study citations repeated verbatim in all eight per-key sections into one "Core case studies (all keys)" section; per-key sections now list only their additional sources. URL set byte-identical (verified by comparison); the file is explicitly never runtime-read (its own header + classification evidence). The 20 subroutine stubs, 5 prompt templates (`# version: 1.0.0` headers), SKILL.md, and quickref untouched. Gates: run-fixture.ts failure signature identical to baseline (pre-existing `STALE_PAGE_INVENTORY` time-rot, see `baseline-runners.md`), verify-prompts/verify-shape/validate-schemas green, skills:scan green, dual-frozen leaf-06 tokens absent from the diff.

### write-pbn-content (no changes)

Reviewed: SKILL.md, kit/quickref.md, all 24 subroutine files. No safe Part II edit exists: the SKILL.md subroutine table is regex-parsed by `content-weaver-contract.test.ts`, the 14 page-kind templates are string-matched by the test suite, `phases/per-site.md` is string-checked by `per-site-dispatch.ts` (all per file-classification evidence), and the remaining free prose (Startup, Contracts, Outputs, Verification, quickref) is already within Part II standards — no duplication, clear structure, correct instruction patterns. Gates run for the record: weaver contract test green, skills:scan green.

### write-draft-landing-copy (no changes)

Reviewed: SKILL.md, kit/quickref.md, kit/landing-page-copy.template.md (frozen template), all 12 subroutine files. The one duplication candidate — SKILL.md's `## Input` handoff table/steps restating the frontmatter input manifest and Step 0 — is the CC2.x house pattern shared with `write-content` (deliberate load-bearing repetition for runtime handoff compliance), not a Part II defect; removing it would change runtime instruction delivery, which is behavior. Subroutine prose is already Part II-conformant. Gates run for the record: test:content-quality green, skills:scan green.

## Stage 3 — write-content

### Sub-group 1: SKILL.md (checkpoint after eff807b0)

- `SKILL.md` — three stale local-only wordings corrected: H1 `# Local Business Content` → `# Write Content`; `## Purpose` rewritten to name all supported scopes (local/national/e-commerce); `## When This Skill Is Used` first bullet generalized. No consumer of the H1 string exists outside the kit files (grep-verified). Frontmatter untouched (including `description` — already accurate and scope-complete). The two escalations are filed in `deferred-findings.md` items 1–2 with live line anchors. Gates: test:content-quality, skills:scan, test-library-injection (17/17) all green.

### Sub-group 2: kit/ (checkpoint 79d5012a)

- `kit/quickref.md` — H1 aligned to `# Write Content Quick Reference` (framing heading only).
- `kit/templates.md` — H1 aligned to `# Write Content Templates` (framing heading only; all template spans byte-untouched).
- `kit/contracts.md` — no changes (frozen contract per classification).
Gates: test:content-quality, skills:scan, test-library-injection all green.

### Sub-group 3: libraries/ (no changes)

`test-library-injection.ts` snapshot fixture (`legacy-full-snapshots/write-content.txt`) embeds all three library files byte-for-byte; any prose edit breaks byte-equivalence or forces a test-fixture mutation. Combined with "no content-rule changes", libraries are no-edit. Version-pin line untouched (deferred finding 2).

### Sub-group 4: subroutines/ non-unit (checkpoint 855fb95b)

- `prep/extract-unit-specs.md` — prose Required-input list gained the missing `wireframes_path` line (frontmatter requires it; Step 2.6 halts without it); `## Output` gained the missing `_batch-assignments.yaml` line (declared in frontmatter outputs and Step 8.5). Doc-internal desync fixes; spec templates and summary formats byte-untouched. NOT split: Stage-1 verdict shows multi-file subroutine dispatch is blocked for this skill, so the file stays in place (deferred split note — revisit if the injection collision is ever resolved).
- `research/competitor-analysis.md` — fixed wrong script path `bun .claude/write-content/scripts/...` → `bun .claude/skills/write-content/scripts/...` (live script location; sole instance repo-wide).
- `structure/paragraph-validation.md` — no changes (validator pattern source, frozen per ledger).
- Terminology forks left in place and recorded as tensions: `Citation Nugget` (kit/units/subroutines) vs `Definition Nugget` (library §8, SKILL.md); `Vector Space & Semantic Embeddings` (kit/units/subroutines) vs `Semantic Clustering` (library §2, SKILL.md). Both variants span frozen surfaces; renaming is cross-frozen-surface work, out of scope.
Gates: test:content-quality, skills:scan green.

### Sub-group 5: subroutines/units/ (checkpoint 7714178a)

- `units/location-page.md` — added the missing `kit/contracts.md` pre-load line to the "From Kit (pre-loaded)" list. The file references `kit/contracts.md` in four process steps and every peer unit lists it; the kit is loaded by skill startup regardless, so the line documents existing behavior. Edit is framing prose outside all hashed spans; post-edit re-hash of all 32 humanizer instances and the file's Spec-First section: zero drift.
- Five further sweep findings deferred as behavior-adjacent, recorded here, not fixed:
  1. `units/service-page.md:51` Failure Mode hardcodes `reason: "Missing inputs.seo.title"` where the other 15 units use the `"Missing [field]"` placeholder — fixing changes the runtime manifest `reason` value.
  2. `units/service-page.md` Step-1 required-check YAML omits `inputs.seo.keywords` though the input list marks it required — adding it changes which specs fail validation.
  3. `units/case-study-page.md` — same required-check omission of `inputs.seo.keywords`.
  4. `units/core-pricing.md` — same required-check omission of `inputs.seo.keywords`.
  5. `units/comparison-page.md:329` "Minimum 4 internal links (N products + 1 category or guide)" is internally contradictory at the allowed minimum N=2 (formula yields 3) — either correction changes a link-count constraint, which is behavior.
- All other unit files: no defects found by the full-file sweep; no edits.
Gates: test:content-quality, skills:scan green; hash guard clean.

## Stage 4 — scripts (no changes)

- `write-pbn-content/scripts/content-weaver-contract.ts` — read in full; already conforms to Part I (strict types, pure functions, discriminated unions, typed halt codes). No polish warranted; exports byte-untouched.
- `write-pbn-drip-cadence/scripts/run-drip-cadence.ts` — fully typed (zero `any`), functional const-arrow style, typed `DripCadenceError` codes. No polish warranted. `main()` no-catch stays deferred (finding 5).
- `write-content/scripts/competitor-content-metrics.js` — consistently formatted; stays `.js`; no format/comment change needed. Broad catch stays deferred (finding 6).
