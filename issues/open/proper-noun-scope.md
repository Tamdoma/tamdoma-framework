# Seeded Framework Issue

## User Intent Snapshot

An operator ran the framework-native `test-content-quality` skill at its blueprint checkpoint phase (`content-quality-check`) to clear the content gate before the design phases. The project's writer deliverables are a mix of newly authored units and a large body of verbatim-preserved client copy. The operator expected the deterministic gate to validate the authored copy; instead the `validation/proper-noun-source` check made the gate unsatisfiable for reasons unrelated to authored-content quality.

## Observed Symptom

The deterministic content-quality run emitted a large volume of `proper-noun-source` violations, none of which were authored-content defects. Two false-signal classes dominated:

1. **Product/brand proper nouns flagged as people.** Names of the form `Dr. <Capitalized>` belonging to a product line (a microneedling device brand) were reported as un-sourced persons, because the person-candidate regex treats any honorific + capitalized token as a clinician.
2. **Third-party people and institutions in preserved editorial.** Clinicians, researchers, and universities cited in the client's verbatim-preserved blog posts were reported as un-sourced, because they are not in the supplied evidence — even though that copy was not authored by the writer skill.

Every flagged unit lived under the subroutine's hardcoded in-scope directory list. The newly authored units lived under directories absent from that list and were therefore never inspected. The check thus adjudicated only non-authored copy and never examined the authored copy it exists to protect.

## Expected Behavior

The `validation/proper-noun-source` check should validate **authored writer deliverables** and:

1. Restrict person-candidate detection to the proper-noun classes its intent names — person, credential, affiliation — and not treat product/brand names as persons.
2. Scope itself to authored content, so verbatim-preserved (non-authored) copy is never adjudicated against authoring evidence.
3. Degrade gracefully — pass without an evidence surface when no authored person/credential/affiliation claim is present — rather than halting and forcing the operator to invent evidence or bypass the gate.

## Violated Framework Intent

The writing-domain principle "Source proper nouns from business data" (`_principles/principles-write.md`) states that person names, credentials, affiliations, and named proof "must come from the skill's declared evidence surface … never invent a proper noun to make copy feel complete," and names `proper-noun-source` as "the deterministic check for writer deliverables."

The intent is to stop the **writer skill** from inventing un-sourced identities in copy **it authors**. The live check inverts this:

- It adjudicates copy the writer did not author (verbatim-preserved client editorial).
- It never reaches the authored copy the principle targets, because that copy sits outside its directory scope.
- It cannot be satisfied for non-authored copy without registering product brands as persons and enumerating every third-party citation — which the principle never asked for.

## Why This Is Framework-Owned

The defect is entirely inside framework software (`/.claude/` skill scripts and the advertised subroutine contract). The framework can correct candidate classification and inspection scope without any consumer-app internals; the consumer project is evidence, not scope. The only app-local element — a per-unit manifest marker distinguishing authored from preserved copy — is **not** a framework contract today, and that absence is itself part of the gap: the framework offers no first-class authored-vs-preserved provenance signal for the gate to honor.

## Broken Systemic Contract

The gate's two scoping decisions — *which units to inspect* and *which tokens count as a person* — are made by heuristics that do not encode the check's stated intent:

- **Inspection scope is directory-based, not provenance-based.** The subroutine hardcodes an in-scope directory list. Authoring provenance (whether a unit was composed by the writer skill or preserved verbatim) is not represented in any framework contract, so the gate cannot express "judge only authored units."
- **Person detection ignores proper-noun class.** The candidate regex equates any honorific + capitalized token with a person, with no notion that the token may be a product or brand name outside the person/credential/affiliation classes the intent enumerates.

## Scope Of The Framework Problem

In scope:

- Person-candidate classification so product/brand proper nouns are not treated as persons.
- An authoring-provenance signal (or equivalent gate input) so the check inspects only authored writer deliverables.
- Halt/exit semantics so a missing evidence surface passes when no authored person/credential/affiliation claim exists.

Out of scope (app-local, excluded):

- Any consumer project's content remediation, evidence files, or per-project gate waivers.
- The verbatim-preserved editorial itself.

## Recommended Direction

1. Introduce a framework-level **authoring-provenance** signal the content-quality gate honors (a declared per-unit authored/preserved status carried through the handoff or a manifest contract), and scope `proper-noun-source` to authored units only. Treat the directory heuristic as a fallback, not the contract.
2. Add **person-vs-brand disambiguation** to candidate extraction: exclude honorific-prefixed tokens that resolve to a known product/brand (e.g. a brand registry derived from business/catalog data, kept distinct from person evidence), and/or require a stronger person signal than honorific + a single capitalized token.
3. Make the evidence requirement conditional on detected authored person-claims: pass without an evidence surface when none exist, instead of halting.

## Acceptance Criteria

- Running the gate on a project containing verbatim-preserved units emits no `proper-noun-source` violations for those non-authored units.
- A product/brand name shaped like `Dr. <Word>` is not reported as an un-sourced person.
- Authored units asserting a person, credential, or affiliation are still validated against the declared evidence surface and still fail when un-sourced.
- When authored content contains no person/credential/affiliation claim, the gate does not halt for a missing evidence surface.
- Existing `proper-noun-*` fixtures continue to pass.

## Constraints And Exclusions

- Do not weaken validation for authored writer deliverables: genuine un-sourced person/credential/affiliation claims must still fail.
- Do not regress the existing evidence formats (heading + bullet records, table rosters, frontmatter business/brand identity).
- No consumer-app remediation is part of this issue.

## Sanitized Evidence Summary

During a content-quality checkpoint on a project whose writer deliverables were mostly verbatim-preserved client copy, the `proper-noun-source` check adjudicated only the preserved units (the authored units fell outside its directory scope) and flagged (a) a product brand shaped like "Dr. <Word>" as an un-sourced person and (b) third-party people and institutions cited in the client's existing editorial. The gate could not be satisfied without registering a brand as a person or enumerating every third-party citation — inverting the writing principle that the check protects authored copy from invented proper nouns.

## Framework Context Anchors

### Skills
- `.claude/skills/test-content-quality/scripts/proper-noun-core.ts` — person/credential/affiliation candidate regexes plus `INSCOPE_PATH_PARTS` / `isInScope` directory scoping.
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` — `hasInScopeMarkdown` gate and `resolveProperNounEvidencePath` (HALT when in-scope content exists and no evidence path is supplied).
- `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md` — advertised evidence-input and HALT/FAIL contract.
- `.claude/skills/test-content-quality/subroutines/validation/run-content-quality.md` — gate procedure and HALT behavior.
- `.claude/skills/test-content-quality/SKILL.md` — skill contract and Step 0 handoff resolution.

### Documentation
- `.claude/docs/reference-index.md` — lookup map for the surfaces above.
- `.claude/docs/framework-overview.md` — skill / subroutine / gate vocabulary.
- `.claude/docs/llm-context.md` — execution-hierarchy vocabulary.
- `.claude/docs/architecture.md` — ownership model (`/.claude/` is framework software).
- `.claude/docs/validation.md` — validation-system layers and gate types.

### Workflow
- None consulted this turn.

### Principles
- `.claude/skills/_principles/principles-write.md` — "Source proper nouns from business data" (the violated framework intent).

### Root Artifacts
- None consulted this turn.

## Doc/Code Tensions

- **Linked contract doc does not carry the contract.** `reference-index.md` lists `.claude/docs/validation.md` as the Related Doc for `proper-noun-core.ts`, `run-content-quality.md`, and `proper-noun-source.md`, but `validation.md` documents only the validation *system* (main layers, handoff validation, gate types, post-skill verification, explicit verification phases, checkpoint behavior, hook areas). The proper-noun evidence contract and content-quality rule semantics live only in the subroutine `.md` files and `principles-write.md`, so the authoritative proper-noun contract is undocumented at its own linked doc surface.
- **Intent targets authored copy; code scopes by directory.** `principles-write.md` scopes the proper-noun check to "writer deliverables" the writer authors (intent: never invent a proper noun), but `proper-noun-core.ts` scopes by a hardcoded directory list with no authored-vs-preserved provenance, so it adjudicates verbatim-preserved copy the principle never targeted. This is the core defect.
- **`content_mode` is app-local, not framework vocabulary.** The originating bug statement referenced a `content_mode` manifest field as if it were framework-recorded provenance. Verified against live surfaces: `content_mode` appears in the consumer project's writer manifest but nowhere in the `write-content` skill or any framework contract. Resolved term: the framework has **no** authored-vs-preserved provenance contract today; any per-unit authored/preserved marker is currently an app-local convention. The recommended direction therefore introduces this as a framework signal rather than assuming it already exists.
