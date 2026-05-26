# Planning Brief

Imported from portable seed report: `issues/P-draft-proper-noun-hallucination.md` (single-issue import; no `### Issue Series Breakdown` declared in the seed and acceptance is naturally coupled across all four resolved acceptance items).

## User Intent Snapshot

**Requested change.** Make the framework's "no invented data" contract enforceable for proper nouns (persons, credentials, affiliations) so that content-generation skills cannot fabricate them when business-data-discovery surfaces either contain the correct value or are silent.

**Outcome sought.** A consumer project running any of `write-content`, `write-pbn-content`, `write-draft-landing-copy`, or `write-draft-pitch-copy` against a populated `business_data_path` produces content where every person name, credential, and affiliation is either sourced verbatim from `team/overview.md` / `business/info.md` (or another in-scope business-data surface) or is a clearly-flagged placeholder. A deterministic post-write gate **HALTs** when a person/credential/affiliation appears in writer output but cannot be traced to those surfaces. A separate `test-verify` subroutine HALTs when design and writing deliverables resolve the same entity to different values.

**Why this matters now.** A real consumer-project run fabricated "Dr. Desiree Pardi" as the practice founder and propagated the name into 136 files (40+ service-page JSON, hub JSON, component defaults, spec deliverables, writing deliverables) before operator detection. The real founder "Dr. Hyun Joon Lee, MD" was correctly documented in two business-data surfaces and had already been correctly resolved by the design pipeline weeks earlier. The framework today relies on a soft `write-content` checklist line ("No invented data for missing inputs", `write-content/SKILL.md:458`) with no enforcement, and `write-content/SKILL.md:307-309` makes Business Data Discovery conditional on `business_data_path` being in handoff inputs.

**Constraints and exclusions.**
- Out of scope: remediation of the specific consumer-project files (already fixed in the consumer repo).
- Out of scope: changes to the design pipeline (design correctly resolved the founder identity).
- Out of scope: general hallucination prevention beyond proper nouns sourced from `business-data-discovery` surfaces.
- Out of scope: publication titles, media-appearance citations, brand/equipment names, and other non-person/non-affiliation proper nouns.
- Out of scope: `write-network-link-plan` (does not currently generate person-name content; adding contract surface would be inert).
- Out of scope: NER as a hard dependency (NER is an optional augmenter only; the primary detector is deterministic).

**Decision trigger.** The grill round resolved all six material forks. The planning phase now converges on writing two independent consultant positions against this sharpened brief, then a single rebuttal round and synthesis.

## Scope

This issue ships, in one merge:

1. **Writer-side enforcement** in `write-content`, `write-pbn-content`, `write-draft-landing-copy`, and `write-draft-pitch-copy` (the four content-generating write skills). Each receives:
   - Step 0.5 hardening: when the skill produces content that may reference persons/credentials/affiliations, Business Data Discovery for `team` and `business` categories becomes mandatory (no longer silently-skipped when `business_data_path` is absent — the handoff must HALT with `MISSING_BUSINESS_DATA` for in-scope content types).
   - `prep/extract-unit-specs` (and per-skill equivalents) hardening: discovered team and business-info data is embedded into unit specs so unit-writer subroutines see persons/credentials/affiliations through their declared `inputs.*` surface.
2. **A new principle** in `.claude/skills/_principles/principles-write.md` covering factual sourcing of proper nouns.
3. **A new deterministic validator** under `test-content-quality` that cross-references persons/credentials/affiliations in writer markdown against the discovered business-data allowlist. Detection is **hybrid**: title-prefix patterns (`Dr.`, `Prof.`, `Mr.`, `Ms.`, `Mrs.`) and credential-suffix patterns (`MD`, `DDS`, `PhD`, `JD`, `RN`) feed candidates; each candidate is cross-referenced against the allowlist; NER is an optional augmenter for unprefixed mentions. Posture: **HALT** on any miss. Suppression: inherits the existing `<!-- pv-skip: <reason> -->` inline pattern (`write-content/SKILL.md:447-448`).
4. **A new `test-verify` subroutine** that cross-references persons/credentials/affiliations between design deliverables and writing deliverables for the same project. HALTs when two phases resolve the same entity to different values.
5. **Reference-index drift updates** for every added or renamed framework file, per `tamdoma-implement-issue` contract.

## Non-Goals

- Does not cover general hallucination prevention (out-of-scope per seed).
- Does not modify the design pipeline.
- Does not change the consumer-project remediation pattern (already addressed).
- Does not cover publication titles, media-appearance citations, brand/equipment names.
- Does not extend the contract to `write-network-link-plan`.
- Does not require NER as a hard dependency; NER is an optional augmenter only.

## Deliverables

1. `.claude/skills/write-content/SKILL.md` — Step 0.5 hardened; in-scope content types listed; `MISSING_BUSINESS_DATA` HALT path defined.
2. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (and the corresponding script if it exists) — embeds discovered team/business data into unit specs; updates the advertised `inputs.*` surface for unit writer subroutines that may reference persons.
3. `.claude/skills/write-pbn-content/` — same Step 0.5 and unit-spec changes adapted to its prep surface.
4. `.claude/skills/write-draft-landing-copy/` — same Step 0.5 and unit-spec changes adapted to its prep surface.
5. `.claude/skills/write-draft-pitch-copy/` — same Step 0.5 and unit-spec changes adapted to its prep surface.
6. `.claude/skills/_principles/principles-write.md` — new factual-sourcing principle. Shape modeled on `principles-design.md`'s reference-to-shared-libraries pattern.
7. New validator: home is an **open implementation-phase question** (either a new rule pack under `.claude/skills/_shared/libraries/humanizer-validator/` or a new validator family under `.claude/skills/test-content-quality/subroutines/validation/`). Whichever home it gets, it ships with a fixture corpus under `.claude/skills/test-content-quality/test/fixtures/proper-noun-*/` (pass, fail-name, fail-credential, fail-affiliation, ambiguous-positive, missing-data, suppression-marker, NER-augmenter-hit).
8. New `test-verify` subroutine: `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md` plus fixture corpus.
9. `.claude/docs/reference-index.md` — Skills/Principles/Shared tables updated for every added or renamed file.
10. `framework:verify` wiring if the validator ships as a hard-fail rule and the cross-phase verifier ships as a verification phase output.

## Inputs Reviewed

- `issues/P-draft-proper-noun-hallucination.md` (portable seed report; consumed for translation into this brief).
- `.claude/skills/write-content/SKILL.md` (Step 0.5 conditionality on `business_data_path` confirmed; "no invented data" checklist line 458 confirmed; `pv-skip` suppression pattern at lines 447-448 confirmed).
- `.claude/skills/_shared/business-data-discovery.md` (discovery algorithm and structural paths confirmed; `team/overview.md`, `business/info.md` are the seed's named sources of truth).
- `.claude/skills/_principles/principles-write.md` (absence of any factual-sourcing principle confirmed).
- `.claude/skills/test-content-quality/SKILL.md` (deterministic gate shape confirmed; current rule packs are humanizer-validator + paragraph-structure + render-ready-fields; no proper-noun rule today).
- `.claude/docs/reference-index.md` (relevant Skills, Principles, Shared entries scanned; `test-verify` already has cross-artifact subroutines for image-coverage, nav-render, invariant-adherence, so adding `proper-noun-consistency` fits the existing shape).

## Findings

1. **Step 0.5 is conditional on `business_data_path`.** `write-content/SKILL.md:307-309` makes Business Data Discovery conditional. If a handoff omits `business_data_path`, Step 0.5 silently no-ops. The decided fix upgrades this to mandatory for in-scope content types via a `MISSING_BUSINESS_DATA` HALT path.

2. **Unit writers do not advertise team data as an input.** `units/core-about` declares `inputs.business.name`, `inputs.business.usps` — there is no `inputs.team`. Even when Step 0.5 discovers `team/overview.md` at the parent level, the unit writer subroutine cannot see it through its declared input contract. The decided fix updates `prep/extract-unit-specs` to embed team and business-info data into unit specs and updates the advertised `inputs.*` surface for affected unit writer subroutines.

3. **"No invented data" line 458 is a self-report contract.** It is in the Validation Checklist, executed after content is written. The decided fix replaces this self-report with the new deterministic HALT validator in `test-content-quality`.

4. **`test-content-quality` is purely deterministic with no business-data awareness today.** The new validator must ingest both the writer's emitted markdown AND the resolved business-data-discovery surfaces (the allowlist source). This is a net-new input dependency for `test-content-quality`. The validator must receive `business_data_path` through the handoff or compute the allowlist from the same prep surface the writer used.

5. **`test-verify` already has cross-artifact subroutines.** `image-coverage`, `nav-render-coverage`, `invariant-adherence`, `mockup-paragraph-coverage` are existing peers. The new `verify/proper-noun-consistency` subroutine fits the established shape and reuses the test-verify dispatch contract.

6. **Cross-phase verifier inputs need locating.** Design deliverables for proper nouns live at `.spec/workspaces/[workspace]/deliverables/design/*` (mockups, components, compositions). Writing deliverables live at `.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/*`. The cross-phase verifier must reconcile the two surfaces; implementation phase will own the exact input path resolution.

7. **Across-skill scope amplifies the build.** Applying the same Step 0.5 + unit-spec hardening to all four write skills means four parallel edits with per-skill prep surfaces that may not be identical. `write-pbn-content` has a satellite-network-shaped prep contract; `write-draft-landing-copy` and `write-draft-pitch-copy` have narrower input contracts. The implementation phase will need a per-skill pass.

## Decision Framing

All six grill-resolved forks:

1. **Detection heuristic.** RESOLVED → Hybrid: title-prefix patterns (`Dr.`, `Prof.`, `Mr.`, `Ms.`, `Mrs.`) and credential-suffix patterns (`MD`, `DDS`, `PhD`, `JD`, `RN`) feed candidates; cross-referenced against the allowlist; NER is an optional augmenter for unprefixed mentions.
2. **Validator posture.** RESOLVED → **HALT** (hard-fail) on any miss. Symmetric with humanizer-validator's `chatbot-artifacts` / `knowledge-cutoff` hard-fails.
3. **Cross-phase consistency in scope.** RESOLVED → **In scope, ship together** with the other three acceptance items.
4. **Authoring-side locus.** RESOLVED → **Both** Step 0.5 hardening AND `prep/extract-unit-specs` embedding (belt-and-braces; fixes the contract AND the data plumbing gap).
5. **Write-\* skill scope.** RESOLVED → All four content-generating skills: `write-content`, `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`. Excludes `write-network-link-plan`.
6. **Noun-category scope.** RESOLVED → Persons + credentials + affiliations (institution names: universities, hospitals, professional memberships). Excludes publication titles, media outlets, brand/equipment names.

Open implementation-phase question (not blocking planning):

- **Validator code home.** New rule pack under `.claude/skills/_shared/libraries/humanizer-validator/` vs new validator family under `.claude/skills/test-content-quality/subroutines/validation/`. Tradeoffs: the humanizer-validator home gives the rule visibility alongside existing deterministic rules; a new validator family gives it room to grow its allowlist-loading contract independently. Implementation consultants will recommend.

## Detailed Checklist

### Writer-side enforcement (per skill: write-content, write-pbn-content, write-draft-landing-copy, write-draft-pitch-copy)

- [ ] Step 0.5: declare the in-scope content types (homepage, about, service-page, location-page, solution-page, industry-page, case-study-page, resource-page, core-pages where founder/team may be referenced).
- [ ] Step 0.5: for in-scope content types, HALT with `MISSING_BUSINESS_DATA` when `business_data_path` is absent from the handoff. Discovery becomes mandatory, not conditional.
- [ ] Step 0.5: when discovery runs, mandatory categories for in-scope content types include `team` and `business`. Zero-hit-handling escalates to HALT (overrides the default `proceed without it` behavior for these categories).
- [ ] `prep/extract-unit-specs`: embed discovered team and business-info data into unit specs (new keys under `inputs.team`, augmenting `inputs.business`).
- [ ] Affected unit writer subroutines (`units/core-about`, `units/service-page`, etc.): advertise the new `inputs.team` surface in their SKILL.md table.
- [ ] Per-skill adaptation: `write-pbn-content` prep surface, `write-draft-landing-copy` prep surface, `write-draft-pitch-copy` prep surface each get the same hardening.

### Principle update

- [ ] Add factual-sourcing principle to `principles-write.md` (modeled on `principles-design.md`'s shared-libraries reference pattern).
- [ ] Cross-reference `_shared/business-data-discovery.md` and the new validator from the principle.

### Validator (test-content-quality)

- [ ] Decide validator home (humanizer-validator rule pack vs new test-content-quality validator family) during implementation consult.
- [ ] Define allowlist extraction contract: persons (full names, short-forms, possessive forms), credentials (suffix tokens from discovered records), affiliations (institution names from team and business surfaces).
- [ ] Hybrid detector: pattern-based primary (title-prefix + credential-suffix), optional NER augmenter.
- [ ] HALT semantics: emit grouped report per file with line numbers and excerpts; cite which business-data surface was consulted.
- [ ] Suppression: inherits `<!-- pv-skip: <reason> -->` inline marker.
- [ ] Fixture corpus under `test-content-quality/test/fixtures/proper-noun-*/`: `pass`, `fail-name`, `fail-credential`, `fail-affiliation`, `ambiguous-positive`, `missing-data`, `suppression-marker`, `ner-augmenter-hit`.
- [ ] Wire into `framework:verify`.

### Cross-phase verifier (test-verify)

- [ ] Create `test-verify/subroutines/verify/proper-noun-consistency.md`.
- [ ] Resolve design-deliverable input path (mockups, components, compositions under `.spec/workspaces/[workspace]/deliverables/design/*`).
- [ ] Resolve writing-deliverable input path (pages under `.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/*`).
- [ ] HALT when the same entity (person, credential, affiliation) resolves to different values across phases.
- [ ] Fixture corpus under `test-verify/kit/fixtures/proper-noun-consistency/`: `pass`, `fail-name-mismatch`, `fail-credential-mismatch`, `fail-affiliation-mismatch`, `pass-design-silent`, `pass-writing-silent`.

### Reference-index drift

- [ ] Update `.claude/docs/reference-index.md` Skills/Principles/Shared tables for every added or renamed file (per `tamdoma-implement-issue` contract).

## Acceptance Criteria

- [ ] All four content-generating write skills (`write-content`, `write-pbn-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`) HALT with `MISSING_BUSINESS_DATA` when the handoff for an in-scope content type omits `business_data_path`. When `business_data_path` is present, `team` and `business` categories become mandatory during discovery (zero-hit escalates to HALT for these categories).
- [ ] Each of the four skills embeds discovered team and business-info data into unit specs so unit writer subroutines see persons/credentials/affiliations through declared `inputs.team` / `inputs.business` surfaces.
- [ ] `test-content-quality` runs a deterministic validator that HALTs when any person, credential, or affiliation in writer markdown is not present in the discovered business-data allowlist. Detection uses the hybrid pattern + allowlist + optional-NER heuristic. The `<!-- pv-skip: <reason> -->` inline marker suppresses one paragraph at a time.
- [ ] `test-verify` runs a `verify/proper-noun-consistency` subroutine that HALTs when the same entity resolves to different values between design and writing deliverables.
- [ ] `.claude/skills/_principles/principles-write.md` contains an explicit factual-sourcing principle covering persons, credentials, and affiliations, with cross-references to `_shared/business-data-discovery.md` and the new validator.
- [ ] `.claude/docs/reference-index.md` is updated for every added or renamed framework file.
- [ ] Fixture corpora exist for both the validator and the cross-phase verifier; the corpora cover pass, fail, ambiguous-positive, missing-data, suppression, and cross-phase mismatch cases.

## Done Means

Both planning consultants converge on:

1. The four-skill writer-side enforcement design (Step 0.5 HALT contract + unit-spec embedding + per-skill prep adaptation).
2. The validator design (heuristic, allowlist extraction, HALT semantics, fixture surface, suppression inheritance, code home — one of two named candidates).
3. The cross-phase verifier design (input path resolution, HALT semantics, fixture surface).
4. The principle entry shape.

The implementation phase can then pick this up and ship a single coherent change set covering all four skills, the validator, the cross-phase verifier, the principle, and the reference-index drift updates.

## Addendum Log

- `2026-05-26` — Issue scaffold created from portable seed import. Grounded against `write-content/SKILL.md`, `_shared/business-data-discovery.md`, `_principles/principles-write.md`, `test-content-quality/SKILL.md`. Planning grill round initiated by operator signal "Grill me if needed." First independent planning positions deferred pending grill.
- `2026-05-26` — Planning grill round 1 complete. Six material forks resolved (validator posture: HALT; authoring locus: Step 0.5 + unit-spec embedding; skill scope: all four content-generating write skills; cross-phase consistency: in scope; detection: hybrid pattern + allowlist + optional NER; noun categories: persons + credentials + affiliations). Brief sharpened in place; no remaining material fuzz threatens any of the five consequence surfaces. Grill self-attested complete.

## Framework Anchors

### Skills

- `.claude/skills/write-content/` — Step 0.5 Business Data Discovery (conditional today, mandatory for in-scope content types after fix), "no invented data" checklist line 458, unit-writer input contracts.
- `.claude/skills/write-pbn-content/`, `.claude/skills/write-draft-landing-copy/`, `.claude/skills/write-draft-pitch-copy/` — peer content-generating write skills; receive the same Step 0.5 + unit-spec hardening.
- `.claude/skills/write-network-link-plan/` — explicitly out of scope (does not generate person-name content).
- `.claude/skills/test-content-quality/` — deterministic post-write gate; current rule packs are humanizer-validator + paragraph-structure + render-ready-fields; new proper-noun validator joins this surface.
- `.claude/skills/test-verify/` — existing cross-artifact verification (mockup content coverage, image-slot coverage, nav-render coverage, invariant adherence); new `verify/proper-noun-consistency` subroutine joins this surface.

### Documentation

- `.claude/docs/reference-index.md` — required first lookup; mandatory drift update during implementation.
- `.claude/docs/framework-overview.md` — vocabulary anchor (skills, subroutines, handoffs, validation gates, verification phases).
- `.claude/docs/llm-context.md` — vocabulary anchor.
- `.claude/docs/validation.md` — validation-layer documentation; the seed's "validation layer" claim is tested against this surface.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — required contract for the new validator and the new test-verify subroutine.

### Principles

- `.claude/skills/_principles/principles-write.md` — current writing principles (no factual-sourcing principle present today). Target for one acceptance item.
- `.claude/skills/_principles/principles-test.md` — referenced by `test-content-quality`; reviewed if the validator's behavior couples to test-domain standards.

### Root Artifacts

- `.claude/skills/_shared/business-data-discovery.md` — discovery algorithm and structural path patterns; `team/overview.md` and `business/info.md` are the seed's named sources of truth.
- `.claude/skills/_shared/libraries/humanizer-validator/` — current home of deterministic content rules; candidate validator location.
- `.claude/skills/_shared/constants/` — candidate home for shared proper-noun pattern constants (title prefixes, credential suffixes) if the rule reuses constants pattern.

## Doc/Code Tensions

1. **Step 0.5 conditionality vs the seed's claim.** `write-content/SKILL.md:307-309` makes Business Data Discovery conditional on `business_data_path` being in handoff inputs. The seed's framing ("the skill is required to discover business data per business-data-discovery.md before writing") elides this conditionality. Framework-true statement: *when* `business_data_path` is provided, discovery is required; if the handoff omits it, Step 0.5 is silently skipped. RESOLVED by the planning brief: for in-scope content types, Step 0.5 becomes mandatory and the handoff HALTs with `MISSING_BUSINESS_DATA` when `business_data_path` is absent.

2. **Validation-layer vocabulary.** The seed says "the validation layer has no proper-noun consistency check." The framework actually distinguishes two surfaces: (a) **content-quality gates** (`test-content-quality`, `test-audit-*`) which run deterministic rule packs on emitted artifacts, and (b) **verification phases** (`test-verify` subroutines) which verify cross-artifact handoff shape and coverage. The seed conflates these. RESOLVED framework-native wording in this brief: the per-page proper-noun check lives in `test-content-quality` as a deterministic validator; the cross-phase consistency check lives in `test-verify` as a new `verify/proper-noun-consistency` subroutine.

3. **"Validation hook" wording.** The seed uses "validation hook" once. The framework's literal hook surface is `.claude/hooks/{validation,pretool,infrastructure}/`. The proposed proper-noun gate is not a hook; it is a rule pack inside `test-content-quality` or a subroutine inside `test-verify`. RESOLVED: brief uses "validator rule" and "verification subroutine" throughout.

4. **Zero-hit handling vs mandatory-category requirement.** `_shared/business-data-discovery.md` line 36 says: *"If both return nothing, proceed without it. Do not HALT. The business folder may be sparse in Direct mode."* This conflicts with the brief's requirement that team and business categories become mandatory (zero-hit must HALT) for in-scope content types. RESOLVED: the brief's per-content-type mandatory rule overrides the default zero-hit behavior for those categories. The discovery doc may need an additive note (or the override may live entirely in `write-content/SKILL.md`); implementation consultants will recommend the cleanest placement.
