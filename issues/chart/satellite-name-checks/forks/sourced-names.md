# Sourced names

## Question

Q1. Which sourced names pass the proper-noun check: capitalized runs extracted from provider fact claims and the ranking label, whole claims, or a declared names field? Do shorter forms inside a run pass, and is scope geography-wide or per page subject?

Q2. How does the fix reach briefs already prepared: assembly allows runs extracted from the brief's own `provider_context`, or a per-brief refresh script?

### Carries

- [criterion-label](criterion-label.md): the reader label is what pages print; its capitalized runs must pass.
- Checker flags only runs of two or more capitalized tokens (content-weaver-contract.ts `assertKnownProperNouns`, assemble-page.ts `unknownProperNoun`).

## Findings

- better-than-training · content-weaver-contract.ts `buildReviewProperNounAllowlist` adds Google, target city, author, provider names and cities, persona credentials/affiliations, never facts or criterion; allowlist entries match whole entries at word boundaries; read 2026-10-21. B probe: `Vaidehi Patel.` and `GLP-1, IV` rejected.
- better-than-training · prepare-briefs.ts bakes `proper_noun_allowlist` and `provider_context`; assemble-page.ts checks the baked list; verify-network.ts `loadSite` rebuilds; `repairBrief` returns `{ ...prep }` (C rebuttal T1), so repair briefs carry the same `provider_context`. Assembly's inputs are only brief and body (C X7), so rebuilding from network inputs in assembly needs a new lookup.
- Positions: extraction (A,B,C); shorter forms must pass (B); geography-wide versus page-subject (C Q2). Old briefs: union from `provider_context` (C), rebuild in assembly (A, withdrawn per C X7), refresh script third leaf (B, held unless writer access is proven, B rebuttal F3).
- Not unified: the two checker copies stay (C X11: one throws per body, the other names the paragraph); the change sits in the allowlist inputs and one shared extraction helper both checkers inherit.

## Taken

A's pick (autopilot, 2026-10-21): Q1 extraction with shorter forms, geography-wide; Q2 assembly union from `provider_context`.

- Q1: one shared helper in content-weaver-contract.ts extracts the checker's run shape from sourced text: each provider fact `claim` of the geography and the ranking label. Shorter contiguous forms of two or more tokens inside a run pass ("Dr. Vaidehi Patel" and "Vaidehi Patel" from "Dr. Vaidehi Patel, MD"); punctuation handling is the plan's, proven by the done-criteria. Scope is the geography, as the builder already is. `buildReviewProperNounAllowlist` adds the helper's output, so prep and verify agree. Reason: one rule, only sourced text, works on existing dossiers. Rejected: whole claims (fail #319), declared names field (research and schema change plus re-research), methodology-paragraph exemption (lets invented names in), per-page-subject scope (narrower than today's builder for no reported failure).
- Q2: assembly allows the helper's output over `brief.provider_context` in addition to `brief.proper_noun_allowlist`; writer text (write-satellite-content/SKILL.md proper-noun paragraph, kit/quickref.md, page-kind templates that limit names to the allowlist) states that names in the brief's provider facts and ranking label are allowed. Reason: prep and repair briefs already carry `provider_context`, so in-flight networks pass without re-prep or an operator-run script, and the writer is told the same rule. Rejected: refresh script and third leaf (new surface, networks stay broken until someone runs it); assembly rebuilding from network inputs (new lookup contract).
- Binding proof: an unrelated two-token name still fails in both checkers; a pre-fix brief (no label, old baked list) naming a fact person assembles.
- Standing dissent: B keeps that a passing old-body assembly is not proof the writer was allowed to write the name; answered by the writer-text change, not by a refresh.
