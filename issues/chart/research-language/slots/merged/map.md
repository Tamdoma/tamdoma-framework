# Merged map: research-language

Batch `map`, one consultant return, relabelling skipped: B, address t6jf, collected 2026-12-17. Tags: A, B. Evidence in this file marked "measured" is from the real API on 2026-12-17 (slots/language-probe, direct/).

## Facts

- Cause: one framework setting `language_code: en` stands for a fact each business has, and the planner sends record headings as they are. Both are wrong separately (A, B F2).
- Measured: Ads lists 46 languages, Google Search 129. Chinese is `zh_CN` in Ads and `zh-CN` in Search. Each refuses the other's spelling or an unlisted code with 40501 at $0.
- Measured, Croatia 2191, same three Croatian seeds: 58 ideas with `hr`, 12 without a language. Nine exact volumes were identical with and without it.
- Measured, no language sent: Macedonian terms at 2807 return volumes (40, 10, null). Japanese terms at 2392 with `ja` return volumes.
- Measured: accents come back exactly as sent, so the exact joins hold. "garages" returns 1,300 in Croatia, so an English word looks plausible.
- Measured: the mobile Google page for Munich with `hl=de` names "München", for Zagreb with `hl=hr` "Zagreb", and neither names a state.

## Decisions, with A's leaning

- M1 who decides (A F1, B D1). Both: the keyword session, from the business records, with the reason, before any paid call. Carried from B: one optional handoff input `language` so the operator can choose. The operator's choice wins, then what the records say. A split market with no stated primary is asked once.
- M2 the record (A F1, B D2). A's leaning: one file `<deliverable_dir>/language.yaml`: `language_code`, optional `ads_language_code`, `reason`, `words`. Written before the plan, kept on a rerun. `plan.yaml` and `phrases.yaml` carry `language_code`. The setting is deleted, so no default language exists.
- M3 where the words come from (A F2, B D3). A's leaning: `words` maps a text the plan would send to what people type, first one as the phrase, all as seeds. Texts already in the search language need no entry. The plan prints each text it sends unchanged. A key that matches no text refuses. B's position: a vocabulary is written for every offering in every language, English too.
- M4 English rules (A F2, B D4). A's leaning: the same lookup holds them. `near me: [u blizini, blizu mene]` and `zagreb: [zagreb, zagrebu]` give the word check every form, so nothing new is marked. The group rules T1 to T4 say "in the search language". B's position: the session marks eligible terms instead of a word check.
- M5 unlisted Ads language (A F3, B D5). Leave `ads_language_code` out. Ads then answers for the whole location. Say so in the log line.
- M6 later readers (A F4, B D8, D10). Competitor reads use `phrases.language_code` for `hl`, the audit for its Google tasks. The manifest scan is deleted. A `phrases.yaml` without it refuses with "rerun keyword research", as `main_keywords` does.
- M7 saved answers (B F4, D6). An ideas answer also has to match on language. Volumes are the same in every language (measured), so their key stays.
- M8 slugs (A F5, B D7). A's leaning: fold Latin accents and keep letters of other scripts. English keys stay the same. B's position: a digest, because plain replacement risks path length and punctuation collisions.
- M9 footer (A P7, B D8). The footer must name the office city in either form. The state is required only in the United States, since Google leaves it out elsewhere (measured).
- M10 city in keyword cells (A P8, B D9). `phrases.offices[].city` holds the search-language city, and IA appends that. B's position: the IA session composes cells.
- M11 country lists (B O2). The three website blueprints save and pass the list of the business's country in place of `us`. Without it a non-US client stops before the language matters.
- M12 README.md read as an offering (B O2). It is part of the same report. One line: a README is never an offering.

## Not carried

- A digest for read ids and derived keys (B D7, D8): readable ids are used in file names, commands and logs, and the Unicode slug keeps distinct words apart. Ids that differ only in punctuation already merge today.
- IA composing each place keyword (B D9): place after term is how the measured local searches look, and the record already holds local town names.
- A vocabulary for English projects (B D3): it changes every English plan and its saved paid answers, and nobody reported a fault there.
- Moving the GBP lookup language and satellite maps search (B O3): not keyword research.
- A separate measurement-scope field through the audit (B D5): the missing Ads code already says it.

## Off route

- Page copy, page addresses and interface text in other languages.
- Two languages in one keyword run.
- Live audit needs a Google Business Profile: its own mechanism, filed separately.

## Pitfalls

- An English word sent by mistake looks fine. Removed by printing every text sent as the record has it.
- A changed language mixed into a targeted run. Removed by refusing a merge between two languages.
- English plans changing. Removed by the byte comparison against the recorded fixtures.

## Rebuttal `map-rebuttal`, 2026-12-17, relabelling skipped: B, address t6jf, session 2026-12-17T00-11-45-392Z_f91db18b

- M7, defended by B: holds. Two saved ideas answers in different languages gave one term null and 210. Carried: the reader keeps only answers in the plan's Ads language, for ideas and volumes. B's form (open only the current task files) adds a fingerprint lookup for the same result.
- M1, M2, late refusal: holds. Carried: a run folder holds one language. The plan step refuses another one before it writes pins or any file, on full and office runs. Pins, groups, answers and reads of two languages can then never meet.
- M2, M5, M6, Ads code in phrases.yaml: dropped. Ground: it is in plan.yaml, which every later keyword step reads. No reader of phrases.yaml uses it (`test-audit-live-site/scripts/finalize-fix-list.ts` reads no language). B's wording "no Ads language filter" is carried.
- Facts, M6, evidence: holds, and the claim is narrowed. Both 40501 refusals are Ads refusals (mk, zh-TW). No Search refusal was observed. The business-info list and the Search list were both read in full, and every business-info code is also a Search code.
- M3, printing does not prevent buying: holds. Carried as one rule: in a run that maps any text, or is not English, every text the plan sends needs a `words` entry, else the plan refuses and lists the missing ones at no cost. It also catches typos, so the stale-key refusal is gone. B's "English must account too" is dropped: English plans and their saved answers stay as they are, and no fault was reported there. Two offerings that share one alias text share its words, as they share the text today.
- M4, words without spaces: holds. Carried: a name in a script without word spaces matches anywhere in the term. Checked: 近くのネズミ駆除 and 新宿のネズミ駆除 are kept out of the main keyword. Marking each term by hand is dropped: the words entry lists every form, so the same check works.
- M10, "deratizacija zagreb" beside "deratizacija u Zagrebu": dropped. Ground: term plus place is the form the plan measures, so the page gets the term that was measured. An inflected city can be listed first in `words`.
- M8, accents: holds. Carried: the id of a saved Google read keeps its accents (otirač and otirac are two reads). Fold accents only for names that reach a route. B's 264-byte name needs an 80-character term in one script, over any term seen. Stated limit.
- M9, London in two countries: kept as a stated limit. The check catches a read where Google ignored the requested place and used the operator's own. That needs an operator sitting in a city of the same name in another country. Measured: outside the United States the line holds a short region in the local form ("London, ON", "新宿区、東京都") or none ("London", "Zagreb"), so no shared region rule exists.
- M11, home country of the company: holds. Carried: the lists follow the country the research covers. The skill input has no United States default.

Found by A while testing: `countryCode` returns withdrawn codes for eight countries (Germany DD, Serbia CS, Vietnam VD, Curaçao, Myanmar, Vanuatu, Yemen, Zimbabwe), so a German read asks Google for `gl=DD`. In scope, since the first German run hits it.
