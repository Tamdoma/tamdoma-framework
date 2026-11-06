# Merged map: dossier-row-repeat (#561)

Sources: A's reading, slots/map-B.md, map-C.md, map-D.md. Read 2026-11-05.

## Stock, flows, loop (A,B,C,D)

- Stocks: the provider dossier (`providers.json`: providers with `name` and `city.value`, `ranking.order`, `geographies[].target_city`), per-page ranked windows, page bodies, per-page exempt set, copy evidence and judgment state.
- Flows: `rawPageSentences` collects every inline token inside a paragraph, list items included, then splits sentences; `collectPageCopy` normalizes and marks `exempt`; `repeatFindings` flags a non-exempt form on two sites; repairs rewrite rows until `VERIFY_COPY_BOUND`.
- Loop (A,B,C,D): shared factual rows are counted as authored prose. Rank-item lines may hold no links, numbers or credentials (`page-kind-topn_list.md`, D), so a compliant row is only identity plus place; repair can only reword it, and the next round flags the new form. A goal-seeking loop with an unreachable goal.
- (B,C,D) no dependency on #558: ranked-window-assignment is merged (D: 6f4a47a215) and its design allows honest overlap, so shared rows remain possible.

## Q1 where the line is drawn (agree on place)

- (B,C,D) at collection in verify, per sentence, using the dossier verify already loads (`loadInputs`); peers classified the same way, or a peer row plus an affected row still flags (C,D). One geography lookup shared by `loadSite` and peer collection (D).
- Rejected by all: provider forms added to `exemptNorms` (page-wide text match frees the same words in prose, C,D); a length floor (frees short authored repeats, #428 pins "Write the answers down." flagging; D: the reported 7-word row survives it); exempting every list item (writers put blurbs in items: fixtures, `verify-network.test.ts`, B,C,D).

## Q2 what makes a row data (differ)

- (C) inside that provider's ranked item, the sentence starts with the provider's dossier name and ends with the name or that provider's dossier city, with nothing after the city. No connector list. Cost: "Name leads in City" counts as data.
- (D) the normalized item text equals the name alone, or name plus an optional connector from a closed set (`in`, `at`, `of`, `from`, `based in`, `located in`) plus the provider's city or the geography's target city. Cost: a connector list.
- (B) only the name and dossier city content; the boundary with authored language must be defined and proven.
- (C) the city is the provider's own (`city.value`, e.g. Gulf Breeze), not the target city. (D) allows either.
- (D, proven with `bun -e`) the splitter cuts "Ward Dean, M.D. (Pensacola)" into "Ward Dean, M.D" and "(Pensacola)", so the test must run on the whole item text before the split, and per sentence when the item has several.

## Q3 which lists (differ slightly)

- (B,C) only the one list `rankedListItems` finds against the geography's `ranking.order` on `topn_list` pages, reusing its item-to-provider mapping (longest-name match, client slot by position and link, C). (D) any ordered list on a site with a geography. (C) a page whose ranked list is not findable already fails `ranked_list_section_missing`.

## Q4 exempt mark versus excluded (differ)

- (C) keep the sentence and mark it exempt, so the row stays visible in `exempt_sentences`. Cost: `evidence_sha256` changes and a bound copy verdict goes stale on the first rerun (C P3).
- (D) leave `client_mentions`, `exempt_sentences` and the evidence file unchanged; exclude data rows only from the sentences fed to `repeatFindings` (read by nothing else), so a stored verdict and accepts stay valid on the next run (7a).

## Where slots differ

- Q2 predicate: C (prefix and suffix) versus D (exact forms with a connector set) versus B (define first). City source.
- Q3: the one ranked list (B,C) versus any ordered list (D).
- Q4: exempt mark (C) versus excluded from the repeat input only (D).
