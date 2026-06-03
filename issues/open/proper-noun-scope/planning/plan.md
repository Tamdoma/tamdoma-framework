# Planning Brief

Seed: `issues/open/proper-noun-scope.md`

## User Intent Snapshot

- **Requested change**: Make the `proper-noun-source` content-quality check adjudicate only authored writer deliverables and stop misclassifying product/brand proper nouns as people.
- **Outcome sought**: An operator can clear the `content-quality-check` checkpoint on a project whose deliverables mix newly authored units with verbatim-preserved client copy, without inventing evidence, registering a brand as a person, or bypassing the gate.
- **Why this matters now**: The gate is currently unsatisfiable for this real project shape: it flags `Dr. <Brand>` product names and third-party citations in preserved editorial, while never inspecting the authored copy the check exists to protect.
- **Constraints and exclusions**: Do not weaken validation for genuinely authored copy; do not regress existing evidence formats or `proper-noun-*` fixtures; no consumer-app remediation is part of this issue.
- **Decision trigger**: Planning is approved once the team picks the authoring-provenance mechanism (gate input vs. manifest contract vs. directory-fallback-only) and the person-vs-brand disambiguation approach, and confirms the conditional-evidence relaxation does not open a bypass.

## Scope

In scope (framework software under `/.claude/`):

1. **Person-candidate classification** so product/brand proper nouns shaped like `Dr. <Word>` are not treated as persons (`proper-noun-core.ts` `TITLE_PATTERN`, `extractCandidatesFromMarkdown`).
2. **An authoring-provenance signal** the content-quality gate honors, so `proper-noun-source` inspects only authored writer deliverables rather than every unit under a hardcoded directory list (`proper-noun-core.ts` `INSCOPE_PATH_PARTS` / `isInScope`; `content-quality-core.ts` handoff inputs).
3. **Conditional evidence requirement / halt semantics** so a missing evidence surface passes when no authored person/credential/affiliation claim exists, instead of HALTing (`content-quality-core.ts` `hasInScopeMarkdown` + `resolveProperNounEvidencePath`).

## Non-Goals

- Any consumer project's content remediation, evidence files, or per-project gate waivers.
- Rewriting or re-classifying the verbatim-preserved editorial itself.
- Changing the non-proper-noun content-quality rules (humanizer-contract pass-1, paragraph-structure, render-ready leak, content-depth advisories).

## Deliverables

- Updated `proper-noun-core.ts` candidate extraction that distinguishes person/credential/affiliation proper nouns from product/brand proper nouns.
- An authoring-provenance input carried through the `content-quality` handoff contract (or an equivalent first-class gate input), with the directory heuristic demoted to fallback.
- Updated halt/exit semantics so the gate passes without an evidence surface when no authored person-claim is detected.
- New and preserved fixtures under `test/fixtures/proper-noun-*` proving each acceptance criterion.
- Doc-surface alignment so the proper-noun contract is documented where `reference-index.md` points (see Doc/Code Tensions).

## Inputs Reviewed

- Seed report: `issues/open/proper-noun-scope.md` (observed symptom, expected behavior, violated framework intent, recommended direction).
- Live framework surfaces enumerated in `## Framework Anchors`.

## Findings

- **Inspection scope is directory-based, not provenance-based.** `proper-noun-core.ts:14` hardcodes `INSCOPE_PATH_PARTS`; `isInScope` (`proper-noun-core.ts:360`) and `hasInScopeMarkdown` (`proper-noun-core.ts:140`) decide what gets adjudicated purely by path. The framework has no authored-vs-preserved provenance contract: the `content-quality` handoff (`content-quality-core.ts:10-24`) carries `content_root`, `proper_noun_evidence_path`, and `unit_specs_path`, but no per-unit authored/preserved status. The consumer project's `content_mode` manifest field is app-local, not framework vocabulary (see Doc/Code Tensions).
- **Person detection ignores proper-noun class.** `TITLE_PATTERN` (`proper-noun-core.ts:11`) matches any honorific (`Dr.|Prof.|Mr.|Ms.|Mrs.`) plus one-to-four capitalized tokens and emits a `person` candidate (`proper-noun-core.ts:97-116`). A microneedling-device brand named `Dr. <Word>` is therefore reported as an un-sourced person, because nothing distinguishes a product/brand proper noun from a clinician.
- **Missing evidence HALTs unconditionally for in-scope content.** `resolveProperNounEvidencePath` (`content-quality-core.ts:103-107`) throws `MISSING_INPUT` whenever `hasInScopeMarkdown` is true and no `proper_noun_evidence_path` is supplied — even when the in-scope copy contains no person/credential/affiliation claim at all.
- **The defect is framework-owned.** All three failure points live inside `/.claude/` skill scripts and the advertised subroutine contract. The consumer project is evidence, not scope; the only app-local element (a per-unit authored/preserved marker) is an absence the framework must supply, not a contract to honor.

## Decision Framing

Three coupled decisions gate planning approval:

1. **Provenance mechanism.** How does the gate learn which units are authored? Options span: (a) a new per-unit provenance input on the `content-quality` handoff, populated upstream by `write-content`; (b) a manifest contract the gate reads; (c) directory-fallback-only with no new provenance signal. The seed's recommended direction prefers a first-class signal with directory as fallback; the fork is where the signal originates and how it threads through `Step 0: Load Handoff`.
2. **Person-vs-brand disambiguation.** Either exclude honorific-prefixed tokens that resolve against a known brand/product registry (kept distinct from person evidence), or require a stronger person signal than `honorific + single capitalized token`, or both. The fork is registry-driven exclusion vs. stricter pattern vs. combined.
3. **Conditional-evidence relaxation.** Pass without an evidence surface when no authored person/credential/affiliation candidate is detected. The fork is whether "no candidates" is measured before or after scope filtering, and whether that relaxation can mask a genuinely un-sourced authored claim.

These three are acceptance-coupled around one gate and one pair of files, which is why this imports as a single issue rather than a series.

## Detailed Checklist

### Workstream A — Person-vs-brand candidate classification
- [ ] Decide the disambiguation mechanism (brand registry exclusion, stronger person signal, or both).
- [ ] If registry-based: define where the brand/product surface set comes from (business/catalog data) and keep it distinct from person evidence records.
- [ ] Update `extractCandidatesFromMarkdown` (`proper-noun-core.ts:97-116`) and/or `TITLE_PATTERN` (`proper-noun-core.ts:11`) so `Dr. <Brand>` is not emitted as a `person` candidate.
- [ ] Preserve credential and affiliation candidate behavior (`CREDENTIAL_PATTERN`, `AFFILIATION_PATTERN`).
- [ ] Add fixtures: brand `Dr. <Word>` not flagged; real `Dr. <Person>` still validated against evidence.

### Workstream B — Authoring-provenance scope
- [ ] Decide provenance mechanism and where the signal originates (handoff input vs. manifest contract).
- [ ] Extend the `content-quality` handoff contract (`ContentQualityHandoff`, `content-quality-core.ts:10-24`) and `Step 0: Load Handoff` to carry per-unit authored/preserved status when present.
- [ ] Scope `validateProperNounSources` (`proper-noun-core.ts:118-130`) and `hasInScopeMarkdown` (`proper-noun-core.ts:140-142`) to authored units; demote `INSCOPE_PATH_PARTS` / `isInScope` to fallback when no provenance signal is supplied.
- [ ] Update the subroutine contracts (`proper-noun-source.md`, `run-content-quality.md`) to advertise the provenance input.
- [ ] Add fixtures: preserved units emit no `proper-noun-source` violations; authored units still adjudicated.

### Workstream C — Conditional evidence requirement
- [ ] Make `resolveProperNounEvidencePath` (`content-quality-core.ts:103-107`) pass without an evidence surface when no authored person/credential/affiliation candidate is detected.
- [ ] Ensure the relaxation cannot mask a genuinely un-sourced authored claim (candidate present but evidence absent must still HALT/FAIL per contract).
- [ ] Update `proper-noun-source.md` Halt/Fail behavior section to match.
- [ ] Add fixtures: authored copy with no person-claim passes with no evidence path; authored copy with an un-sourced person-claim still fails.

### Workstream D — Documentation alignment
- [ ] Resolve the doc tension so the proper-noun evidence contract is documented at the surface `reference-index.md` links (`validation.md`) or correct the link.
- [ ] Confirm `principles-write.md` "Source proper nouns from business data" still reads true after the scope change.

### Verification & regression
- [ ] All existing `proper-noun-*` fixtures continue to pass.
- [ ] `bun run hooks:typecheck` and the content-quality fixture harness (`test/run-fixtures.ts`) pass.
- [ ] No regression to evidence formats: heading + bullet records, table rosters, frontmatter business/brand identity.

## Acceptance Criteria

- Running the gate on a project containing verbatim-preserved units emits no `proper-noun-source` violations for those non-authored units.
- A product/brand name shaped like `Dr. <Word>` is not reported as an un-sourced person.
- Authored units asserting a person, credential, or affiliation are still validated against the declared evidence surface and still fail when un-sourced.
- When authored content contains no person/credential/affiliation claim, the gate does not halt for a missing evidence surface.
- Existing `proper-noun-*` fixtures continue to pass.

## Done Means

The content-quality gate validates authored writer deliverables for invented proper nouns — and only those — classifying product/brand names correctly, scoping by authoring provenance with directory as fallback, and degrading gracefully when no authored person-claim exists, with fixtures proving each acceptance criterion and no regression to existing evidence formats.

## Addendum Log

- Imported from seed `issues/open/proper-noun-scope.md` and translated into the canonical planning brief. Single-issue import (no `### Issue Series Breakdown`; the three recommended changes are acceptance-coupled around one gate). Claude's first independent planning position written; Codex pending.

## Framework Anchors

### Skills
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` — person/credential/affiliation candidate regexes (`TITLE_PATTERN`, `CREDENTIAL_PATTERN`, `AFFILIATION_PATTERN`), `INSCOPE_PATH_PARTS` / `isInScope` directory scoping, `hasInScopeMarkdown`, `validateProperNounSources`.
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — `ContentQualityHandoff` contract, `hasInScopeMarkdown` gate, and `resolveProperNounEvidencePath` HALT when in-scope content exists with no evidence path.
- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md` — advertised evidence-input and HALT/FAIL contract.
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` — gate procedure and HALT behavior.

### Documentation
- `.claude/docs/reference-index.md` — grounding index / lookup map for the surfaces above.
- `.claude/docs/framework-overview.md` — skill / subroutine / handoff / `Step 0: Load Handoff` vocabulary.
- `.claude/docs/llm-context.md` — execution-hierarchy and handoff-input vocabulary.

### Workflow
- None consulted this turn.

### Principles
- `.claude/skills/_principles/principles-write.md` — "Source proper nouns from business data" (the violated framework intent).

### Root Artifacts
- None consulted this turn.

## Doc/Code Tensions

- **Linked contract doc does not carry the contract.** `reference-index.md` lists `.claude/docs/validation.md` as the Related Doc for `proper-noun-core.ts`, `run-content-quality.md`, and `proper-noun-source.md`, but `validation.md` documents only the validation *system*. The authoritative proper-noun evidence contract lives only in the subroutine `.md` files and `principles-write.md`, so it is undocumented at its own linked doc surface. Workstream D must resolve this when the contract changes.
- **Intent targets authored copy; code scopes by directory.** `principles-write.md:20-21` scopes the check to writer-authored deliverables ("never invent a proper noun"), but `proper-noun-core.ts:14,360` scopes by a hardcoded directory list with no authored-vs-preserved provenance, so it adjudicates verbatim-preserved copy the principle never targeted. This is the core defect.
- **`content_mode` is app-local, not framework vocabulary.** The originating bug referenced a `content_mode` manifest field as framework-recorded provenance. Verified against live surfaces: it appears in the consumer project's writer manifest but in no `write-content` or `content-quality` framework contract. Resolved term: the framework has **no** authored-vs-preserved provenance contract today; the recommended direction introduces one rather than assuming it exists.
