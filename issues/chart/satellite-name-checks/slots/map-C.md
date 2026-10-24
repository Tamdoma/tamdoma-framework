# Territory map C: satellite-name-checks

Evidence tiers: OP = operator (INTAKE.md), BT = better-than-training (live code read 2026-10-21), MK = model-knowledge. Paths under `.claude/skills/`.

## 1. Grouping and already-fixed check

F1. Keep all three in one chart. #318 and #328 are the same line: `runReviewPageChecks` calls `assertMethodologyNote(written, ctx.geography.ranking.criterion)` (BT: write-satellite-content/scripts/content-weaver-contract.ts, `runReviewPageChecks`). #319 is the same builder the other two pass through, `buildReviewProperNounAllowlist` (BT: same file). Splitting #318 from #328 would bake allowlist entries for a string #328 then stops requiring.

F2. Nothing is fixed on main. Live `buildReviewProperNounAllowlist` adds only Google, target city, author name, provider names, provider cities, persona credentials/affiliations. No facts, no criterion (BT: same file, `buildReviewProperNounAllowlist`). Live `assertMethodologyNote` still requires `/methodology/i` plus `body.includes(criterion)` verbatim (BT: same file, `assertMethodologyNote`). Recent commits touching that file are body-link work only (BT: `git log -- content-weaver-contract.ts`, 2026-10-21). The consumer commits cited in #318/#328 are not objects in this checkout, so the verdict rests on live code, which matches the reports exactly.

F3. `ranking.criterion` is a machine key in code, not prose. `build-providers.ts` emits `google_rating` by default, branches on `google_rating`/`google_review_count` in `expectedEvidenceProviders`, and copies an operator key unchanged in `rankWithOverride` (BT: arch-discover-providers/scripts/build-providers.ts). `generate-sitemap.ts` compares `criterion === 'google_rating'` (BT: arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts). `resolveBinding` accepts a claim-binding key equal to `ranking.criterion` (BT: content-weaver-contract.ts, `resolveBinding`). #318's prose criterion (`treatment_menu_breadth: number of ...`) is an operator override that stuffed key and description into one field (OP: INTAKE #318). One field holds three roles: evidence selector, binding key, required reader text. That overload is the root of #318 and #328.

F4. The proper-noun rule exists twice with identical regex and replace logic: `assertKnownProperNouns` (whole body) and `unknownProperNoun` in assemble-page.ts (per paragraph, against the brief's baked `proper_noun_allowlist`) (BT: write-satellite-content/scripts/assemble-page.ts, `unknownProperNoun`, `assemble`). Assembly runs `runReviewPageChecks` but skips its `unknown_proper_noun` leg, so the brief list is the only assembly gate (BT: same file, `assemble`). Verify rebuilds the list in `loadSite` and stamps rebuilt lists into repair briefs (BT: write-satellite-content/scripts/verify-network.ts, `loadSite`).

F5. Every brief already carries the full geography, facts and ranking included: `provider_context: inputs.geography` (BT: write-satellite-content/scripts/prepare-briefs.ts, brief builder in `siteInputs` flow). Facts are sourced by construction: the dossier schema requires `source_url` and `observed_at` on every fact (BT: arch-discover-providers/schemas/providers.schema.json, `$defs.fact`).

## 2. Material forks

D1. Where the reader form of the criterion comes from.
- O1 Stored label: new `ranking.criterion_label` written by arch-discover-providers next to `criterion`. Best wording, writer sees it free through `provider_context`. Costs a frozen-contract change (D6) and an `operator_ranking` input change.
- O2 Derived in code: one shared function, known-key map plus humanized snake_case. No dossier migration. But the writer cannot run code, so prepare-briefs must stamp the derived phrase into the brief (new brief field, page-brief.schema.json change) or writer and checker diverge. Wording ceiling is low for custom keys (`response_time_minutes` becomes "response time minutes").
- O3 Stored label when present, derived for label-less dossiers. New dossiers get good wording, built networks keep working. The derivation branch lives until the last pre-fix network retires.
- O4 No label, relax the check (see D2). Removes the proof the page describes the actual ranking basis.
Recommendation: O3, with the derivation shared by builder, checker, and brief stamping. One function, three callers.

D2. Whether the methodology check stays a verbatim match.
- Verbatim on the reader form keeps a mechanical proof and keeps writer behavior simple: print this phrase.
- Any-description acceptance (word "methodology" only, or token overlap) passes a note describing the wrong metric forever. The current check is already weak: `includes` matches anywhere, including inside link text, which is how #318 was worked around (OP: INTAKE #318; BT: `assertMethodologyNote` reads the raw body while `assertKnownProperNouns` strips links). Weakening it further removes the last tie between copy and dossier.
Recommendation: verbatim on the reader form. Do not tighten the link-text hole in this chart, since closing it re-breaks existing #318-workaround bodies (R6).

D3. How capitalized runs inside the required phrase pass the proper-noun check.
- Derive allowlist entries from the reader form using the checker's own run regex. Both proper-noun implementations inherit it through the list, no paragraph detection needed.
- Exempt the methodology sentence or paragraph. Assembly checks per paragraph without knowing which paragraph is the note, so both implementations need new paragraph classification, and any invented name parked in that paragraph passes.
Recommendation: derivation at the builder. Note the checker only flags runs of two or more capitalized tokens (BT: `assertKnownProperNouns`), so derivation must extract exactly that shape, the same pattern `extractPageSubjectEntities` already uses for titles (BT: same file).

D4. Which fact names enter the allowlist (#319).
- Whole claim text as entries: useless. Allowlist replacement matches whole entries on word boundaries, so a name inside a claim passes only when the writer copies the entire claim (BT: `assertKnownProperNouns` replace loop).
- Extracted capitalized runs from each `fact.claim`, same regex as D3. Bounded to sourced text the writer already receives in `provider_context`. Invites sentence-initial runs ("The Clinic") and incidental entities (a university, a brand) named anywhere in the geography's facts. It also widens every kind that uses this builder, not only provider_review: prepare-briefs uses the review builder for all briefs on a dossier geography (BT: prepare-briefs.ts, `siteInputs`).
- Declared names field on facts or providers: most precise, but touches observations schema, discovery instructions, build-providers pass-through, both dossier schemas, and gives existing dossiers nothing until re-research.
Recommendation: extraction. The check's job is anti-invention, and every fact carries a source by schema (F5). Attribution is already not what this gate proves, same as the sourced-number check (BT: learnings/LESSONS.md 2026-09-22, presence not attribution). Add a fixture probe: list what extraction yields on the test dossiers and eyeball it once (R5).

D5. Already-prepared briefs. Briefs bake `proper_noun_allowlist` at prep (BT: prepare-briefs.ts). Verify rebuilds, assembly does not (F4). Options:
- Operator re-preps the network. #319 shows this is network-wide and queues fresh create rounds for unfinished units (OP: INTAKE #319). That cost is what pushed the consumer to hand-copy brief files.
- Assembly unions fact and reader-form runs extracted from `brief.provider_context` into the brief list before checking. The data is already in every brief (F5), so pre-fix briefs pass under new code with no re-prep. The checker becomes a superset of the writer's printed list, which is the safe direction. It does bend the SKILL.md claim that the brief list is the evidence surface (BT: write-satellite-content/SKILL.md, proper-noun paragraph), so that text must move with it.
- A per-brief refresh script: new surface, out of scope here.
Recommendation: assembly union from `provider_context`, using the same extraction helper as the builder. Prep still bakes the full list for the writer.

D6. Existing providers.json files. The dossier is frozen at `_schema_version: "1.0.0"` with `additionalProperties: false` on ranking in two schema copies (BT: arch-discover-providers/schemas/providers.schema.json and arch-differentiate-satellite-anatomy/data/providers.schema.json), plus hand validators `validateDossierRanking` and `loadProvidersDossier` (BT: content-weaver-contract.ts). Options:
- Required label under a version bump: every built network fails dossier load until re-discovery. Rejected.
- Optional label inside 1.0.0, with D1/O3 derivation for its absence: key-only criteria (`google_review_count`, custom keys) derive from the map or humanization, prose criteria (`key: description`) can derive the description after the colon or the whole string. Already-published bodies printing the raw key then fail verify as `methodology_note_missing` and get repaired through the normal repair-brief path. That is the migration, no data rewrite.
- Re-running build-providers from stored provider-observations.json stamps labels without re-research, where observations survive (BT: arch-discover-providers/subroutines/finalize/build-providers-file.md). Worth naming as an operator step, not a requirement.
Recommendation: optional label in 1.0.0. Never repurpose `criterion` itself into prose, since F3's machine comparisons would silently change evidence selection.

## 3. Practitioner questions

Q1. What does the methodology check need to prove: that a specific phrase appears, or that the note describes the right metric? Verbatim proves only the first. If the second matters, that is an agent-judged review item, not this mechanical check.

Q2. Should fact-derived names be geography-wide or scoped to the page's subject provider? The builder is geography-wide today and topn pages name every provider, but a physician sourced for provider A passing on provider B's review page is a new opening extraction creates.

Q3. Is the two-capitalized-token regex an acceptable definition of proper noun? Single-token names (a surname alone, "Yelp") are never gated and never need allowlisting. Extraction parity with the checker keeps the definition consistent, but nobody should mistake it for named-entity recognition (MK).

Q4. Who writes the label for an operator ranking: the operator in the `operator_ranking` handoff, or the discovery session? Autopilot bars human approval inside a leaf, but `operator_ranking` is runtime operator input, so requiring a label there is legal. If it is absent, halt at build or derive?

Q5. Do consumer networks keep provider-observations.json so dossiers can be re-stamped cheaply, or is providers.json the only surviving artifact? This sets the real migration cost under D6.

## 4. Pitfalls and what removes each

R1. Writer text still teaches the key. topn_list and comparison templates say "name `ranking.criterion`", provider_review says "state `ranking.criterion`" even though that kind is exempt from the check, and repair subroutines repeat it (BT: write-satellite-content/subroutines/targeted/page-kind-topn_list.md, page-kind-comparison.md, page-kind-provider_review.md, repair-review.md). Removed by: leaf done-criterion greps all writer and repair text for the criterion instruction and moves every hit to the reader form in the same leaf. Otherwise repair loops re-add the key and provider_review keeps printing it unchecked.

R2. One of the two proper-noun implementations is fixed and the other is not (F4). Removed by: putting the change in the allowlist builder and extraction helper, never in either checker, per the shared writer/checker rule (BT: learnings/LESSONS.md 2026-09-29, share one function between writer and checker).

R3. Schema mirror drift. Two providers.schema.json copies, two hand validators, and `generate-sitemap.ts`'s own Ranking type must accept the label or a dossier passes one phase and fails a later one (BT: files in D6, generate-sitemap.ts). Removed by: done-criterion naming every ranking-shape definition, grepped, not from memory.

R4. Recorded fixtures pin the old behavior. Test bodies literally print "ranked by google_rating" and missing-methodology fixtures exist per kind (BT: write-satellite-content/test/review-page-contracts.test.ts, methodology and Phoenix tests). Removed by: re-recording those fixtures inside the leaf, with one fixture whose reader form contains a capitalized run proving #318's case as plain text outside any link.

R5. Allowlist grows toward a no-op as facts, criterion, title, and persona entries accumulate. Bounded because replacement needs whole-run boundary matches, but removed as a worry only by the D4 probe: print extracted entries for fixture dossiers in the leaf report.

R6. #318's link-text workaround bodies keep passing untouched after the fix, leaving ugly methodology links published. Accepted risk: forcing cleanup means tightening `assertMethodologyNote` against link text, which reopens those pages. Name the acceptance in the leaf so it is a decision, not a surprise.

R7. Renderer scope creep. `MarkdownIt({ html: false })` is why the key cannot be hidden (OP: INTAKE #328; BT: dev-render-satellite/scripts/render-page.ts, `createMarkdown`), but no leaf here should edit the renderer. Removing the requirement to print the key removes the problem.

## 5. Recommended leaves

L1. Reader-form criterion (#328 + #318). One shared reader-form function (stored label, else derivation per D1/O3, D6), `assertMethodologyNote` and `runReviewPageChecks` require it, allowlist builder adds its capitalized runs (D3), arch-discover-providers stamps labels for the default and accepts one on `operator_ranking`, both schemas and validators accept the optional label (R3), writer and repair text moves (R1), fixtures re-recorded (R4). Checkable alone: a key-only dossier passes with a plain-language note and no key in the body; a prose criterion with a capitalized run passes as plain text.

L2. Fact names in the review allowlist (#319). Builder extracts capitalized runs from every provider fact claim (D4); assembly unions runs from `brief.provider_context` so pre-fix briefs pass (D5); SKILL.md and page-kind allowlist descriptions updated. Checkable alone: a body naming a person from a sourced fact assembles and verifies; a name in no fact still fails.

Dependency: none logical. Both edit `buildReviewProperNounAllowlist`, so land sequentially, L1 first because it creates the run-extraction helper L2 reuses. Parallel worktrees would conflict in that one function.

Collision with open leaves: none found. No open leaf under issues/open/ names content-weaver-contract, assemble-page, or build-providers (BT: grep over issues/open/, 2026-10-21). satellite-page-fit and variant-spread touch the frozen renderer, placement-mix touches rendered review; this chart stays out of dev-render-satellite per R7.

## 6. Most important point

`ranking.criterion` must stop being reader text without stopping being a machine key. Add the reader form beside it, derive it for dossiers that lack it, and feed both checkers and the writer from that one function.
