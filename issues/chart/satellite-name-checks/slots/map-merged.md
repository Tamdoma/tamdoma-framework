# Merged opening map: satellite-name-checks

Sources: [map-A.md](map-A.md), [map-B.md](map-B.md), [map-C.md](map-C.md). Tags name the slots whose own map states the point.

## Agreed facts

- One chart for #318, #319, #328; nothing fixed on main (HEAD 152ea7a23): `buildReviewProperNounAllowlist` ignores `provider.facts` and the criterion, `assertMethodologyNote` requires `body.includes(criterion)` (A,B,C). B's read-only probes reproduce `Vaidehi Patel.`, `GLP-1, IV` and `METHODOLOGY_NOTE_MISSING: google_review_count` (B).
- `ranking.criterion` is a machine key with three roles: evidence selector (`expectedEvidenceProviders`, `generate-sitemap.ts`), binding key (`resolveBinding`), required reader text. Default `rankGeography` always emits `google_rating`, so every default network prints `google_rating` today; `google_review_count` and prose come only from `--operator-ranking` (A,B,C). Never repurpose `criterion` into prose (B,C).
- The checker flags only runs of two or more capitalized tokens; single tokens never fail (A,B,C).
- Briefs bake `proper_noun_allowlist`; assembly checks the baked copy with its own copy of the rule (`assemble-page.ts` `unknownProperNoun`); verify rebuilds from the dossier; `repairBrief` spreads the old brief without refreshing (A,B,C). Every brief already carries `provider_context` = the geography, facts and ranking included (C, A confirmed `prepare-briefs.ts` `provider_context: inputs.geography`).
- `page-brief.schema.json` has `additionalProperties: false`, and assembly fails `BRIEF_SCHEMA_INVALID` on schema mismatch (A, read 2026-10-21).
- Writer and repair text teach the key: page-kind-topn_list.md and page-kind-comparison.md "name `ranking.criterion`", page-kind-provider_review.md verdict "state `ranking.criterion`", repair-{links,paragraphs,review}.md "naming the ranking criterion" (A,B,C).
- Renderer stays untouched (`html: false`); no leaf edits dev-render-satellite (B,C).
- No open leaf collides (A,B,C).

## Forks with positions

### D1 Reader form of the criterion
- Derived framework function, known keys map to phrases, existing prose used as written, no dossier change (A,B).
- Optional stored `criterion_label` in providers.json 1.0.0 plus derivation when absent (C). Cost: two schema copies, hand validators, generate-sitemap Ranking type, a derivation branch that lives as long as label-less dossiers (C's own R3).
- Required label (A O1b, C): rejected by all; breaks every built network.
- Unknown bare snake_case key: refuse with an actionable message rather than fabricate prose (B); humanize underscores (C); refuse at build-providers for operator overrides (A).
- Key-prefixed prose (#318 `treatment_menu_breadth: number of ...`): print as written (A), needs a deliberate rule, not a heuristic (B), derive text after the colon (C, optional).

### D2 Methodology check
- Verbatim match on the reader phrase (A,B,C). Case-insensitive (A). Visible prose only, close the link-text hole (B); leave the link hole open so #318 workaround bodies do not re-break (C).

### D3 Capitalized runs inside the criterion
- Allowlist entries extracted from the criterion text with the checker's run regex (A,B,C). Not a paragraph exemption (A,B,C).

### D4 Names in provider facts
- Extract capitalized runs from each `fact.claim` with the same regex (A,B,C). Shorter forms such as `Vaidehi Patel` from `Dr. Vaidehi Patel, MD` must pass (B); split at commas (A). Geography-wide scope, same as today's builder, versus page-subject scope (C raises as Q2).

### D5 How the fix reaches already-prepared briefs
- Assembly rebuilds from the inputs verify uses (A).
- Assembly unions runs extracted from `brief.provider_context` with the brief list, using the builder's helper (C).
- Narrow per-brief refresh script plus repair-brief refresh, as a third leaf (B).

### D6 How the writer learns the reader phrase
- Prep stamps the phrase into the brief (C). Cost: brief schema change; old briefs lack the field.
- Writer instruction states the known-key map with an agreement test against the code map (standing-design rule for a kept second copy) (A, new after merge).

### D7 Duplicate proper-noun rule in assemble-page.ts
- Unify to one function (A); put the change only in the allowlist builder and helper, never in either checker (C).

## Pitfalls and removers
- Writer/repair text keeps teaching the key: every hit moves in the same leaf (A,B,C).
- Extraction over-admits or loses names at punctuation: shorter-name positive and an unrelated two-token name negative (B,C).
- Old briefs fail after a nominal fix: replay an old-format brief through assembly (B,C).
- Fixtures pin `ranked by google_rating`: re-record in the leaf (B,C).
- B's R4: `test/fixtures/providers.json` halts `PROVIDERS_GBP_INVALID`; do not use it as producer-contract proof (B).
- Published bodies printing a raw known key fail verify after the fix and go through the normal repair path; that is the migration (C).

## Split
- Two leaves: criterion reader form (#328 plus criterion half of #318) and sourced fact names (#319) (A,B,C). A third, existing-brief refresh leaf (B). Sequential L1 then L2 because both edit `buildReviewProperNounAllowlist` (C); parallel (A).

## Where slots differ
D1 stored label (C) vs derived (A,B); D5 three options; D6 brief stamp (C) vs instruction copy (A); D2 link-text hole; split into 2 or 3 leaves and their order.
