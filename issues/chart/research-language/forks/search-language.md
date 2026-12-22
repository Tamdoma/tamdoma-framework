# Search language

## Question

Q1. Who decides the search language, and where is it kept?
Research: operator, INTAKE.md `## Source: operator door message 2026-12-17 (changed list)`, read 2026-12-17: the operator wants to choose it, or better, have the model work it out from the shared business folder. It ruled out a setting or a required question.

- O1. The model writes it to one file in the run folder from the business records, and an operator choice in the handoff wins. Cost: one small file.
- O2. A `language` field in the business facts. Cost: every client's facts need it, although the records already say it.
- O3. Keep the setting and let a project override it. Cost: a default language that is silently wrong.

Q2. How do English records become the words people type?
Research: better-than-training, real calls on 2026-12-17 (`## Charting proofs`): "garages" returns 1,300 searches a month in Croatia, so a wrong word looks right. It moved the check in front of the paid call.

- O4. The model lists, per text the plan would send, what people type. The plan refuses while a text has no entry. Cost: a German or Croatian run writes one line per offering, also for words that are already right.
- O5. O4, but missing texts are only printed. Cost: nothing stops the paid call (B).
- O6. Translate the business records. Cost: changes the client's files for one reader.

Q3. What else assumes English or the United States on the way?
Research: better-than-training, the code paths in slots/merged/map.md, five live Google pages and the prototype, 2026-12-17.

- O7. Fix each one the first foreign run hits: Google page language, live audit, saved file names, "near me" and city checks, footer check, country code, country lists. Cost: touches five skills and three blueprints in small places.
- O8. Keyword calls only. Cost: the next step would search Google in English again, or stop.

### Carries

- Signposts 3a (remove before guarding), 4a (new runs only), 5a (proof by small recorded runs).
- Operator: "We need to be able to do kw research for any language."

## Findings

- Merged notes, rebuttal and grounds: slots/merged/map.md. Points by A and B.
- Final check: slots/search-language-final-check-1-B.md (B, t6jf). F1, F2, F3, F4, F5, F6, F7 and F10 changed the shape. F8: the IA does not need the language, and the wording now says so. F9, a volume from an older task of the same run counts: kept, since it is a real number for the same term, place and language, and it works this way today.
- Leaf review 1 (slots/merged/leaf-review-1.md) made points 1, 2, 4 and 5 exact and added local area names.
- Standing dissent, B (map-rebuttal): the Ads code also in phrases.yaml; a word list for English runs too; the country in the footer check; region keywords written as whole phrases. Grounds in the rebuttal section.

## Charting proofs

All on 2026-12-17, framework main 9296001e44, with the framework's own DataForSEO login from its environment. Raw answers: slots/language-probe. Logs: direct/.

- Budget: about $1 in total, for six small calls that each settle one question. Spent about $0.65.
- Keyword ideas, Croatia 2191, three Croatian seeds, $0.18: 58 ideas with `hr`, 12 without a language.
- Search volume, $0.36: the same nine volumes with and without `hr`. Macedonia 2807 without a language returns volumes. Japan 2392 with `ja` returns volumes. Ads refuses `mk` and `zh-TW` with 40501 at no cost. `zh_CN` and `zh_TW` are the listed forms.
- Language lists, free: Ads 46, Search 129, business info 127, all of them also in Search (Search alone has Welsh and Tagalog).
- The real Croatian store (its records are English) through the prototype, $0.09: 14 Croatian seeds, 84 candidates, homepage "otirači za vrata" at 390 a month, reads with `hl=hr&gl=HR`.
- Google mobile pages, seven places at first, $0.002 each, some twice: the location line uses the page's language and names a full state only in the United States ("Buffalo, New York", "London, ON", "London", "Ville de Montréal, Montréal, QC", "新宿区、東京都").
- Prototype slots/charting-diff.patch on a scratch clone, free: Munich and Shinjuku businesses with English records plan German and Japanese searches, "near me" and the city stay out of the main keyword, and the footer check accepts 新宿区 and Montréal. A missing word entry and a second language in one folder are refused. 160 of 161 kept keyword and IA tests pass once the English fixtures carry the language. The last one compares a recorded reads plan, which differs only by the new `city` line. The nine live audit tests pass.
- Four more Google pages: Kyoto "京都市、京都府", Taipei "臺北市", Kaohsiung "高雄市", Chiang Mai "เทศบาลนครเชียงใหม่ อำเภอเมืองเชียงใหม่ เชียงใหม่". They set the city rule in point 8 and the spelling rule in point 2.
- Cleanup: scratch only, nothing is created at the provider. Limits: the subroutine text, the blueprint text and the model's own language choice were not run.

## Taken

A's pick under Full autopilot, 2026-12-17, not operator words: O1, O4 and O7, decided by the operator's words quoted above and signpost 3a.

1. The keyword skill decides the language before its plan step, on the local, national and e-commerce routes. It reads the business records and writes `<deliverable_dir>/language.yaml`: `language_code` (one of the codes Google Search lists), `ads_language_code` (as Google Ads names it, left out when Ads does not list the language), `reason`, and `words`. An optional handoff input `language` is the operator's choice and wins. An existing file is the folder's language. An input that names another language stops the skill before it writes anything, and the answer is a new run folder. The model asks the operator only when the records name two main languages and no first one, or when Google Search does not list the language. No default language exists: the setting `language_code` is removed.
2. `words` maps each text the plan would send, in lower case, to what a searcher types, best first: offering names, whole combined texts such as "<solution> for <industry>", aliases, profile categories, the main term, cities, local areas, market regions, "near me". The refusal prints the exact texts. Only offering names, combined texts, aliases and profile categories are seeds for keyword ideas, with all their entries. Every phrase is built from first entries. For a city or "near me" the other entries only serve the word checks and the location check. For a city the list also holds the spelling Google writes when it differs (people type 台北, Google writes 臺北市). In a run that is not English, or that has `words`, a text with no entry or an empty one stops the plan with the list, before any paid call. So do two offerings that end up with the same key or the same first phrase, in any run. An English run without `words` behaves as today, with the same paid tasks.
3. Google Ads calls carry `ads_language_code`, or no language when it is absent. Saved answers count only when they are in the plan's Ads language.
4. `phrases.yaml` carries `language_code` and each office's `city_names`, all forms, best first. Competitor reads take Google's page language and the accepted city forms from it, the IA takes the first city form and a local area's `name` where it differs from the record, and the live audit takes its Google language from it. Its scan of old answers is removed. A phrases file without a language stops the competitor reads, the live audit and an office run with "rerun full keyword research". That rerun costs nothing only for tasks whose saved answer matches. A changed language or keyword list is paid again, under the usual cost cap. The IA needs no language, so it still works from such a file.
5. One run folder holds one language, for keywords and for competitor reads. Planning another one in a folder that has phrases, or Google reads in another language, stops before any plan, pin, phrases or read changes. An office run uses the full run's `language.yaml`.
6. Names keep the letters of every script. Accents are folded only in names that reach a route. A saved Google read keeps accents in its id. English names do not change.
7. A place name in a script without word spaces (Chinese, Japanese, Thai, Lao, Khmer, Burmese) matches anywhere in a term.
8. The Google location check accepts the English city or any listed form, accents ignored, and asks for the state only in the United States. A name in Chinese characters must start a part of the line, so 東京都 does not count as 京都. Country codes skip withdrawn ones, so Germany is DE.
9. The three website blueprints and the skill inputs use the location lists of the country the research covers, with no United States default.
10. A `README.md` in a records folder is never an offering.

Accepted limits: two languages need two runs in two folders. For a language Ads does not list, the numbers carry no language filter at the planned place. Outside the United States, a city of the same name in another country passes the location check. A read id over the file system's 255 bytes fails. Google's profile lookup does not list Welsh and Tagalog, so the live audit cannot run in those two.

Rejected: O2, O3, O5, O6, O8 for the costs above.
