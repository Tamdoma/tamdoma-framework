# Dossier row data

## Question

1. What is a data row? 1a (rec) a ranked item whose normalized text is exactly the provider's dossier name, name plus that provider's dossier city, or name plus "based in" plus that city; 1b name prefix and city suffix with anything between; 1c a connector set.
2. Which list? 2a (rec) the one ranked list `rankedListItems` finds on a `topn_list` page; 2b any ordered list.
3. How is a data row kept out? 3a (rec) excluded only from the sentences `repeatFindings` reads; evidence unchanged; 3b marked exempt.

### Carries

- Signposts (forks/signposts.md, Taken): 1a one definition from the records, no new list; 3a never widen what passes; 4a framework code and fixtures only; 7a an existing network passes its next verify.
- Intake #561 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (A,B,C,D) `rawPageSentences` (verify-network.ts) collects list-item paragraphs as sentences, `repeatFindings` flags any non-exempt normalized form on two sites, and rank-item lines may carry only identity and place (`page-kind-topn_list.md`, D), so repairs only reword and the next round flags again.
- (B,C,D) the dossier verify loads holds each provider's `name` and `city.value`; `validateDossierGeography` proves `ranking.order` is exactly the provider names (C). `rankedListItems` and `itemProvider` (ranked-list.ts) already map each item of the one ranked list to its provider, with longest-name match and the client slot by position and link (C).
- (D, proven with `bun -e`) the splitter cuts "Ward Dean, M.D. (Pensacola)" into "Ward Dean, M.D" and "(Pensacola)".
- (B,D) `exempt_sentences` and `client_mentions` feed `evidence_sha256` and `judgedEntryOf`; changing them stales a bound copy verdict (`COPY_VERDICT_STALE`) and voids consumed accepts. `CollectedPage.sentences` is read only by `repeatFindings` (D).
- (B,C,D) no dependency on #558: ranked-window-assignment is merged and allows honest overlap.

## Taken

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. Inside an item of the identified ranked list, text is dossier data when its `normalizeSentence` form equals exactly one of: the item provider's name; the name followed by that provider's `city.value`; the name followed by "based in" and that city. Any other word keeps it authored and checked. The test runs on the whole item text before sentence splitting, and on each split sentence when the item holds several. The city is the provider's own, never the geography's target city. Reason: signposts 1a and 3a, the records decide, only the observed forms pass, and "Name leads in City" stays checked. B, C and D converged (C dropped prefix-and-suffix; D dropped the connector set and the target city). Accepted cost: a new row form flags once and is repaired to a data form, so the loop now ends.
- 2a. Only the one list `rankedListItems` finds against the geography's `ranking.order` on a `topn_list` page, with `itemProvider`'s mapping. A missing or ambiguous list gets no exclusion. Sites with no geography keep today's behavior. Affected sites and read-only peers classify alike, through one geography lookup shared with `loadSite`. Reason: one finder already trusted by `checkRankedList`, no second list derivation (B, C, D).
- 3a. Data rows are left out only of the sentences `repeatFindings` reads (`CollectedPage.sentences`). `exempt_sentences`, `client_mentions` and the copy evidence stay as today, so a stored verdict and accepts survive the next run. Reason: 7a (B, D; C none). Rejected 3b (stales verdicts).

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md; D: none), A's, 2026-11-05, restating 1a, 2a and 3a with no new mechanism:
- 1a forms (C): the normalized item text equals exactly one of `normalizeSentence(name)`, `normalizeSentence(name + ' ' + city.value)` or `normalizeSentence(name + ' based in ' + city.value)`, using `normalizeSentence` from `_shared/libraries/sentence-normalize.ts`.
- 1a join (B, C): the exclusion attaches to each sentence occurrence collected from that ranked item, mapped by structural position (nested and loose lists included), never by normalized text alone. When the whole item matches, every split fragment from it is excluded. An identical sentence collected outside that item stays checked. An item that cannot be mapped unambiguously keeps its sentences checked.
- 2a (C): an item whose provider is null (`itemProvider`) gets no exclusion.
- 3a (B, C): `collectPageCopy` first derives `client_mentions` and `exempt_sentences` from the full collected sentence list exactly as today, then stores only the non-data occurrences in `CollectedPage.sentences` for `repeatFindings`. `rawPageSentences` is unchanged. `main` passes the loaded dossier to `collectCopyEvidence` (B).
