# Territory map C: dossier-row-repeat

## System in one view
- Stocks: the shared provider dossier and ranking, the ranked window on each topn_list page, the written page bodies, and each page's exempt set.
- Flows: `rawPageSentences` turns list-item text into sentences, `collectPageCopy` marks exact exempt matches, `repeatFindings` flags any non-exempt normalized sentence on two sites, and repair rounds rewrite the flagged rows.
- Broken loop: repair can only change words. The provider and town stay the same, so the next round flags the new wording. The goal (no repeat) cannot be reached by writing, only by fixing what counts as data.
- Locks held: records decide (3a), framework code and fixtures only (4a), an existing network passes on its next verify run (7a), and authored prose must not pass more easily than today.

## Forks
### Q1. Where is the data/authored line drawn?
- O1a: At collection in verify. Each collected sentence knows if it sits in the one ranked list and which provider slot it belongs to. Pick: yes. Reason: `collectPageCopy` already sets an `exempt` flag per sentence and `repeatFindings` already skips exempt copies, so no new pass is needed. Cost: `rawPageSentences(body)` and `collectCopyEvidence` today get no dossier, page kind, or slot data, so those inputs must be threaded in for affected sites and peers.
- O1b: Add dossier name and town forms to the page-level `exemptNorms` set. Reject: that set works by normalized text for the whole page, so the same words written as prose outside the list would also pass. It also grows into a list of wordings ("based in", "located in") that someone must keep adding to forever.
- O1c: Add a short-sentence length floor. Reject: it would also free short authored repeats. The #428 test expects "Write the answers down." in a numbered list to flag, and writers could later hide copied copy by making it short.
- Later risk of O1a: if the rule is "anything in the ranked list is data", copied blurbs inside list items pass unseen. The line must stay per-sentence, not per-list.

### Q2. What makes one ranked-row sentence data-only?
- O2a: The sentence sits in that provider's ranked item, starts with the provider name from the dossier record, and ends with the name or with that provider's dossier city, with no words after the city. Pick: yes, as the working definition. Reason: it covers "Name (City)" and "Name, based in City" with no connector word list, because punctuation is already folded by `normalizeSentence`. Cost: "Name leads in City" would wrongly count as data, and a row that puts the city before the name would still flag.
- O2b: The sentence's words are only the name and city words. Reject as too narrow: "based in" is already in the reported rows, so some existing networks would still flag and 7a fails.
- O2c: Any sentence in an identified ranked item is data. Reject: template duties put one useful blurb per entry and fixture rows carry verbs ("Beta Hydro leads."), so authored text does live in items. This widens what passes, against 3a.
- Later risk: any rule based on word order invites new row shapes that break it. That risk is smaller for O2a than for a wording list, but row shapes in real bodies must confirm the start and end test (P1).

### Q3. Which lists and pages qualify?
- O3a: Only `topn_list` pages, and only the one list that `rankedListItems` finds against that geography's `ranking.order`. Pick: yes. Reason: verify and assembly already trust this one finder (`checkRankedList`), so the repeat check reuses the same list and item-to-provider mapping instead of deriving a second one. Cost: a page whose ranked list is not findable gets no data treatment, but it already fails `ranked_list_section_missing`, so nothing passes wrongly.
- O3b: Any ordered list on any page. Reject: article lists hold authored steps, and #428 pins that they flag. Later, copied prose could hide in any list.
- Client slot: `itemProvider` can return no provider for the client item when the name is replaced by the branded link, while `checkRankedList` handles that slot by position and link. The collector needs the same slot handling, or the client row keeps flagging.

### Q4. Marked exempt, or not collected at all?
- O4a: Keep the sentence, set `exempt` on that one occurrence. Pick: yes. Reason: `client_mentions` is built from all collected sentences, and `exempt_sentences` is written to `copy-evidence.json` for the copy judgment step, so the row stays visible with its reason instead of vanishing. Cost: `exempt_sentences` is a set of normalized texts, so evidence cannot show that the same text in prose was still checked. That display gap may need a note, not a new field, unless the judgment step needs it.
- O4b: Drop ranked-row sentences inside `rawPageSentences`. Reject: the function has no context today, the drop would also remove client mentions in rows, and nothing in the evidence file would show rows were ever there.
- Later risk either way: changing `exempt_sentences` changes `evidence_sha256` even when bodies do not change, so the first rerun may stale a bound copy verdict. Whether that counts against 7a, or is just a fresh judgment step, needs a ruling (P3).

### Q5. Where do name and town come from?
- O5a: From the dossier verify already loads in `loadInputs`, via the site geography that `checkPage` already uses. Provider name and `city.value` come from that provider's own record. Pick: yes. Reason: `validateDossierGeography` proves `ranking.order` is exactly the provider names, so order names are not a second derivation. The town must be the provider's city (Gulf Breeze), not `geography.target_city` (Pensacola), or rows for out-of-town providers still flag.
- O5b: Supply the forms through page evidence marks like quotations. Reject: every ranked page on every site would need hand-kept marks for data the dossier already holds, and peers' old evidence would not have them.
- Peer cost: `collectPeerCopy` has no dossier or geography today. Peers only supply the "also on" side, and a repeat needs two non-exempt carriers, but peers should classify rows the same way or a peer plus one unclassified affected site can still produce a false flag. Sites with no matching geography exist in `loadSite` (geography can be null) and must fall back to today's behavior, checked prose.

### Q6. Does this depend on ranked-window-assignment (#558)?
- No. Pick: build independently. Reason: in this tree its code already exists (`assignRankedWindows`, `rankedInventory`, `checkRankedList`) and its design file sits under `issues/closed/`, though the brief said `issues/open/`. Even where windows differ, they overlap by design when the order is short ("honest repetition is allowed"), so shared providers and shared rows remain possible forever. Window assignment reduces how often rows collide. It cannot fix a row being counted as authored.
- Cost of independence: none in logic. The two changes only meet in `verify-network.ts`, so sequence edits to avoid rebase pain, nothing more.

## Practitioner questions and pitfalls
- P1: What row shapes exist in written bodies now: name-first and city-last always? Where does the per-entry blurb live, inside the list item or in prose after it? O2a stands or falls on this, and no fixture answers it.
- P2: Are comparison pages in scope? The ranked-window design notes comparison tables print the same run with no ranked check behind them. Table cells may never become paragraph sentences, but nobody has shown that for this floor.
- P3: On the first rerun after the fix, is a stale copy verdict (new `evidence_sha256`, same bodies) an accepted judgment step, or does 7a require a clean end-to-end pass with no halt?
- P4: A provider name that is a prefix of another ("Beta Hydro" inside "Beta Hydro West") is already resolved by longest match in `itemProvider`. Any new name matching must reuse that result, not re-scan.
- P5: Sentences that mix data and writing in one line, such as a rating after the city, must stay checked. Template rules already bar numbers from rank-item lines, so a mixed line is written copy, not a row label.
- No external operation: the fix calls nothing outside the verify process. The proof call is a fixture run of `verify-network.ts` through the existing test harness, showing the defect failing first, then passing, with authored repeats around the list still flagging.

## Evidence
- E1 (practitioner, unverified intake, INTAKE.md sections Observation and Suspected cause, read 2026-11-05): three verify rounds on dr-v-wellness-2026-11 moved the collision between "Name (City)" and "Name, based in City" forms, and one repair round was spent on street qualifiers.
- E2 (operator-locks, signposts.md section Taken, read 2026-11-05): 1a, 3a, 4a, 7a as carried into the brief. Note the file states the Taken picks are slot A's under autopilot, not operator words.
- E3 (better-than-training, inspected code, 2026-11-05): `verify-network.ts` functions `rawPageSentences`, `collectPageCopy`, `repeatFindings`, `collectCopyEvidence`, `loadInputs`, `rankedInventory`, and the `checkPage` ranked block. The collector gets no dossier or list structure today. Exempt is per-sentence, and the cross-site floor comment confirms list-item paragraphs are collected on purpose.
- E4 (better-than-training, inspected code, 2026-11-05): `content-weaver-contract.ts` types `DossierProvider` and `ProvidersDossier`, functions `loadProvidersDossier` and `validateDossierGeography`. City is a per-provider sourced value. Order is a proven permutation of provider names.
- E5 (better-than-training, inspected code, 2026-11-05): `_shared/libraries/ranked-list.ts` `rankedListItems` and `itemProvider`, and `ranked-window.ts` `assignRankedWindows`, `printedRankedWindow`, `checkRankedList`. One shared finder maps each item to a provider, with client-slot handling by position and link.
- E6 (better-than-training, inspected code, 2026-11-05): `_shared/libraries/sentence-normalize.ts` `normalizeSentence` folds case and punctuation only. It is shared with site-design, so changing it has a wider blast radius than this defect.
- E7 (better-than-training, inspected tests and rules, 2026-11-05): `verify-network.test.ts` #428 case (list markers, decimals, domains compare whole, authored list sentence flags), `subroutines/shared/cross-site-copy-rule.md` section Exempt matches ("never exempt only because it names a provider"), and `page-kind-topn_list.md` sections Rank-item link rule and Duties (no numbers on rank lines, one blurb per entry).
- E8 (better-than-training, inspected design, 2026-11-05): `issues/closed/ranked-opening-run/ranked-window-assignment/design.md` sections Binding decisions and Leaf architecture. Windows spread openings but allow honest repetition, and comparison tables are off route.

## Fog
- G1: I cannot yet state which part of a real ranked item is label and which part is blurb, because framework fixtures show one-line items with verbs while the intake shows name and town only. If blurbs live inside items as second paragraphs, the start and end test in O2a needs a per-paragraph position rule I cannot define from current evidence.
- G2: I cannot yet state whether the copy judgment step, which reads `copy-evidence.json`, treats a row listed in `exempt_sentences` as fully cleared for near-duplicate framing review too. The mechanical floor and the judgment step may not share one meaning of "data" today.

## Bottom line
Fix the definition at collection: a sentence in the one ranked item for its provider slot, holding only that provider's dossier name and town, is data and never reaches the repeat floor as authored copy. Everything else, including prose around the list and any sentence with words past the town, stays checked. This stands alone from #558 and needs P1 answered from real row shapes before the start and end test is trusted.
