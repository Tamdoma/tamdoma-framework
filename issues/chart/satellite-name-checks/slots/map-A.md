# Opening map: satellite-name-checks, slot A

Written before reading map-B.md or map-C.md.

## M1 Grouping and state on main

One destination. #318, #319 and #328 all live in two rules of `write-satellite-content/scripts/content-weaver-contract.ts`: `assertMethodologyNote` (`body.includes(criterion)`) and `assertKnownProperNouns` with its allowlist from `buildReviewProperNounAllowlist`. Nothing is fixed on main: `buildReviewProperNounAllowlist` still adds only Google, target city, author, provider names, provider cities and persona credentials/affiliations, never `provider.facts` or the criterion; `assertMethodologyNote` still requires the raw criterion (better-than-training, content-weaver-contract.ts, 2026-10-21).

#328 is wider than reported: `rankGeography` in `arch-discover-providers/scripts/build-providers.ts` always emits `criterion: 'google_rating'`, so every default network prints the key `google_rating` on every ranked page (test fixtures say "ranked by google_rating"). `google_review_count` and #318's prose come only from `--operator-ranking`, whose criterion is any non-empty string (providers.schema.json).

## M2 Forks

### F1 Reader form of the criterion (#328, half of #318)

What text must the methodology note contain?
- O1a A framework function `criterionPhrase(criterion)` in content-weaver-contract.ts: known keys map to reader phrases ("Google rating", "number of Google reviews"), any other criterion is used as written. No schema or dossier change, existing providers.json files work unchanged, writer instructions and checker call the same function. Cost: an operator criterion written as a key (`treatment_menu_breadth: number of ...`) still prints its key prefix.
- O1b A required `label` on `ranking` written by build-providers (default path writes the phrase, override must supply one). Clean separation of id and text. Cost: schema change on a frozen dossier; every in-flight network fails to parse until build-providers reruns, or the parser needs a fallback (forbidden).
- O1c Drop the verbatim requirement (keep only the word "methodology"). Removes the problem but the check no longer proves the note names what ranks the list.
Lean: O1a. Later risk: a new key added to build-providers without a phrase prints raw; removed by making the map a typed record over the criterion keys build-providers emits, and by refusing (in build-providers) an operator criterion that is a bare snake_case identifier not in the map.

### F2 Which sourced names enter the allowlist (#319, other half of #318)

- O2a Extract capitalized runs from sourced free text (each provider fact `claim`, the criterion phrase) with the same run regex the checker uses, split at commas/semicolons, and add them per geography. Shares one rule between writer and checker (LESSONS line 120). Cost: a writer shortening "Dr. Vaidehi Patel" to "Dr. Patel" still fails; the check stays meaningful because only sourced runs pass.
- O2b Add each whole fact claim and the whole criterion as entries. Fixes #318 only when printed verbatim, does not fix #319 (the writer names the physician in its own sentence).
- O2c A declared `names` field on provider facts produced by research. Most precise, but needs a research change and re-research of existing networks.
- O2d Exempt the methodology sentence from the proper-noun check. Fixes #318 only, and invites unsourced names inside that sentence.
Lean: O2a.

### F3 How a fix reaches already-prepared briefs

`prepare-briefs.ts` bakes `proper_noun_allowlist` into each brief; `assemble-page.ts` checks against `brief.proper_noun_allowlist`; `verify-network.ts` rebuilds from the dossier. After the fix, assembly in an in-flight network still fails until a network-wide re-prep, which queues a new create round for every unfinished unit (#319 urgency).
- O3a Assemble rebuilds the allowlist from the same inputs verify uses (dossier, persona, supplied facts, page title) and stops reading the brief copy for checking; the brief copy stays as writer guidance. Removes the baked-vs-rebuilt drift class.
- O3b Add a per-brief refresh mode to prepare-briefs. Adds a mode (multi-mode function) and an operator step.
- O3c Nothing: operators re-prep. Leaves #319's reported cost.
Lean: O3a, if assemble can read the dossier inputs cheaply (Open: what assemble already loads).

### F4 Duplicate rule

`assemble-page.ts` `unknownProperNoun` is a hand copy of `assertKnownProperNouns` (comment says so). Any change to the regex or extraction must land in both or they drift. Lean: assemble calls one shared function from content-weaver-contract.ts; in scope only because F2 changes the rule.

## M3 Practitioner questions

- Named-entity gating usually checks against a gazetteer built from the sources the text is allowed to cite; this check is that gazetteer, so its source list must equal the writer's source list (model-knowledge, no search run).
- Should matching be case-sensitive? `body.includes(criterion)` is; a phrase like "Google rating" at sentence start vs mid-sentence. Lean case-insensitive for the phrase.
- What does a consumer with a deployed network do? Pages already show `google_rating`; fixing requires a content repair round, which is consumer work (Off route).

## M4 Pitfalls

- P1 Writer and checker diverge: writer text says "name `ranking.criterion`" (page-kind-topn_list.md, page-kind-comparison.md). Removed by changing that text to name the phrase the brief carries, generated from the same function.
- P2 Check becomes a no-op: adding whole fact claims or all capitalized words widens the allowlist. Removed by extracting only runs from sourced text of the page's own geography.
- P3 Frozen-dossier break: O1b. Removed by choosing O1a.
- P4 Rule copy drift: F4.
- P5 Verify and assemble disagree: F3.

## M5 Split

One issue, completion owner for #318, #319, #328. Two parallel leaves possible: `criterion-phrase` (F1, #328 and the methodology half of #318) and `sourced-name-allowlist` (F2-F4). Both edit content-weaver-contract.ts but have independent outcomes; no blocked-by. A single leaf is also defensible since total change is small.

## M6 Collisions

No open leaf brief mentions these checks (issues/open briefs grep, 2026-10-21).

## Evidence

- better-than-training · content-weaver-contract.ts `buildReviewProperNounAllowlist`, `assertKnownProperNouns`, `assertMethodologyNote`, `runReviewPageChecks` · 2026-10-21
- better-than-training · assemble-page.ts `unknownProperNoun` and its call on `brief.proper_noun_allowlist` · 2026-10-21
- better-than-training · build-providers.ts `rankGeography`, `rankWithOverride` · 2026-10-21
- better-than-training · write-satellite-content/subroutines/targeted/page-kind-topn_list.md, page-kind-comparison.md methodology-note lines · 2026-10-21
- better-than-training · learnings/LESSONS.md line on sharing one function between writer and checker · 2026-10-21
