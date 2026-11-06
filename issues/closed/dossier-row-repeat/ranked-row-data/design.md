# Design: ranked-row-data

## Binding decisions, verbatim

From issues/chart/dossier-row-repeat/forks/dossier-row-data.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. Inside an item of the identified ranked list, text is dossier data when its `normalizeSentence` form equals exactly one of: the item provider's name; the name followed by that provider's `city.value`; the name followed by "based in" and that city. Any other word keeps it authored and checked. The test runs on the whole item text before sentence splitting, and on each split sentence when the item holds several. The city is the provider's own, never the geography's target city. Reason: signposts 1a and 3a, the records decide, only the observed forms pass, and "Name leads in City" stays checked. B, C and D converged (C dropped prefix-and-suffix; D dropped the connector set and the target city). Accepted cost: a new row form flags once and is repaired to a data form, so the loop now ends.
- 2a. Only the one list `rankedListItems` finds against the geography's `ranking.order` on a `topn_list` page, with `itemProvider`'s mapping. A missing or ambiguous list gets no exclusion. Sites with no geography keep today's behavior. Affected sites and read-only peers classify alike, through one geography lookup shared with `loadSite`. Reason: one finder already trusted by `checkRankedList`, no second list derivation (B, C, D).
- 3a. Data rows are left out only of the sentences `repeatFindings` reads (`CollectedPage.sentences`). `exempt_sentences`, `client_mentions` and the copy evidence stay as today, so a stored verdict and accepts survive the next run. Reason: 7a (B, D; C none). Rejected 3b (stales verdicts).

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md; D: none), A's, 2026-11-05, restating 1a, 2a and 3a with no new mechanism:
- 1a forms (C): the normalized item text equals exactly one of `normalizeSentence(name)`, `normalizeSentence(name + ' ' + city.value)` or `normalizeSentence(name + ' based in ' + city.value)`, using `normalizeSentence` from `_shared/libraries/sentence-normalize.ts`.
- 1a join (B, C): the exclusion attaches to each sentence occurrence collected from that ranked item, mapped by structural position (nested and loose lists included), never by normalized text alone. When the whole item matches, every split fragment from it is excluded. An identical sentence collected outside that item stays checked. An item that cannot be mapped unambiguously keeps its sentences checked.
- 2a (C): an item whose provider is null (`itemProvider`) gets no exclusion.
- 3a (B, C): `collectPageCopy` first derives `client_mentions` and `exempt_sentences` from the full collected sentence list exactly as today, then stores only the non-data occurrences in `CollectedPage.sentences` for `repeatFindings`. `rawPageSentences` is unchanged. `main` passes the loaded dossier to `collectCopyEvidence` (B).

Signposts carried (issues/chart/dossier-row-repeat/forks/signposts.md, Taken): 1a one definition from the records, no new list; 3a never widen what passes; 4a framework code and fixtures only, no client `.spec`; 7a an existing network passes its next verify.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the defect is shown failing on the base first with a local fixture of two sites sharing a ranking; proofs run the real `verify-network.ts` collection and repeat check over local fixtures; no external operation.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`collectPageCopy` data-row exclusion after `client_mentions` and `exempt_sentences` are derived, `rawPageSentences` unchanged; `main` passes the loaded dossier to `collectCopyEvidence`; `collectAffectedCopy` and `collectPeerCopy` use a geography lookup shared with `loadSite`);
- the existing verify-network tests and fixtures where proof cases land.

Consumers of the changed state: `repeatFindings` and the repair buckets it feeds; copy evidence (`copy-evidence.json`, unchanged by design); the copy judgment step.

Exclusions: `normalizeSentence` (shared with site-design); `ranked-list.ts` and `ranked-window.ts` behavior; `subroutines/shared/cross-site-copy-rule.md` and its lockstep copies; window assignment; client `.spec`.
