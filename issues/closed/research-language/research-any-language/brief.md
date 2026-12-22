# Brief: research-any-language

## What

Keyword research works for any language. The model reads the business records, decides the language and writes what searchers type for each offering, city and "near me". The operator can name the language instead. Competitor reads, the IA and the live audit use the same language.

## Why

Tamdoma/tamdoma-framework#1076. A fixed setting sends English to every client. A Croatian store's English headings went to Google as Croatian searches and came back with numbers that look right.

## Done-criteria

1. On the local, national and e-commerce routes the keyword skill, before its plan step, reads the business records and writes `language.yaml` in the run folder: the language, its reason, and the searchers' words when they are needed. The model decides and gives the reason there. The optional input `language` wins. When the folder already holds another language the skill stops and changes nothing. The setting `language_code` no longer exists.
2. A store with English records, a Croatian `language.yaml` and the recorded Croatian answer gets Croatian seeds in `plan.yaml` and `ideas-tasks.json`, Croatian terms in `candidates.yaml`, and Croatian head terms and homepage term in `phrases.yaml`. Its planned Google reads carry `hl=hr` and `gl=HR`.
3. A run that is not English, or that has `words`, stops before any paid task file is written when a text it would send has no entry or an empty one, and names every such text. Two offerings with the same key or the same first phrase also stop it, and both are named.
4. For a language Google Ads does not list, the ideas and volume tasks carry no language. The log says there is no Ads language filter.
5. For a local business in Germany and one in Japan, both with English records, the main keyword holds neither the local "near me" words nor any listed city form. Keywords for city pages and local area pages use the listed local names. The location check accepts "München - …" and "新宿区、東京都 - …" for the right city and refuses another city's line. For a United States place it still needs the state. A read in Germany asks for `gl=DE`.
6. Planning a second language in a folder that holds phrases or Google reads of the first one stops, and the saved plan, pins, phrases and reads stay as they were. Saved answers in another language are not counted.
7. For a local business the live audit sends the language from `phrases.yaml`. The competitor reads, the live audit and an office run stop on a `phrases.yaml` without a language and say to rerun full keyword research.
8. The recorded English cases send the same paid tasks, and get the same terms, volumes, pages and Google read addresses as before.
9. The three website blueprints save and pass the location lists of the country the research covers, and pass the operator's language when one is given. The keyword skill has no United States default.
10. A `README.md` in a records folder is not read as an offering.
