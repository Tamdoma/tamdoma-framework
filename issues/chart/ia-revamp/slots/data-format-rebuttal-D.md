# Data format rebuttal: slot D

2026-11-16. Short forms as in my map: `KR`, `CR`, `BF`, `WFK`, `KW`, `isr`, `kig`, `wsr`, `we`.

## Cite check
- G3 tags D on `{term, volume, provider}` and "null and 0 differ". I wrote `{term, volume}` only (my D3 O2).
- G5 tags D on client-side prohibitions and operator-required sections in `facts/services.yaml`. I named that file for pins only. For sections I wrote "belongs in a record".
- Every other D tag matches what I wrote.

## Disagreements
- B1 G2, `page`. One name for two keys. The phrases key is `city/buffalo/ants` (`KR:553`), saved in every read's `pages` (`CR:180`). The IA key is a route. They are not one to one: a merged page has two phrases keys (`isr b:8`). `results[].page` in a read is the Google page number (`CR:75`). Pick: `page` stays the phrases key, the IA key is `route` (`isr d:11` already says "expanded route"). Breaks later: a reader joins on equal names and finds nothing.
- B2 G2, singular fields. A merged page has two services and two reads per office (`isr b:8`). The home page has no service. Page plan entries need `services` and `reads` as lists. This corrects my own D2.
- B3 G3, `provider`. `kig` keeps provider-seeking marks in `groups.yaml` (`kig d:321`). The same G3 line says "provider record" for DataForSEO. One word, two meanings. If a per-term flag is wanted, give it another name and let the script copy it from `groups.yaml`.
- B4 G4 naming. I hold `required` and `prohibited`. `must_include` and `banned_topics` have zero hits in `arch-create-wireframe`, `arch-create-ia`, `write-content` and `test-audit-technical-seo` (Haiku grep, not rechecked). `wsr` and `we` are at `plan.synthesis`. The rename costs contract text only. Keeping the old names breaks later: the operator's word finds nothing in any file, and each fix request needs a translation. `prohibited` without "sections" stays true to M4.
- B5 G5, sections in `facts/services.yaml`. That file is keyed by service: `always_page`, `never_page`, `aliases` (`BF:58`). The section scope key is the template (`WFK:75`). Home, location and geo pages have no service key. Pick: a record under `facts/` keyed by stem, with the same check pattern. Pins stay in `facts/services.yaml`, keyed by service, then office.
- B6 G5 wording, my own error. "Fixes go into ... raw answers, saved reads" is wrong. Those are captured and never hand edited (`KW/SKILL.md:113-114`). Fixes go into operator records and model answers only.
- B7 G6. I hold no version field.
  - G8 already refuses an old shape. The integer is a second check that someone must bump by hand.
  - "The migration name" needs migration scripts. None exist. Derived files rebuild at $0.
  - A bare `version` is a third convention. State files use `_schema_version`. Skill frontmatter has both (`KW/SKILL.md:4-5`).
  - A version key in `plan.yaml` or `candidates.yaml` breaks the replay equality (`ia-spine.test.ts:465`, `:468`) and forces a paid re-record of all three runs.
  - If it is taken anyway: only on files that cost money to recreate (reads, `groups.yaml`, marks, cards), with the key `_schema_version`. Then `kig` waits for G6 too (G10).
- B8 G7, `built` date in `phrases.yaml`. The file is derived. A date makes the same inputs give a different file on each rebuild. Reads already carry `read_at` (`CR:86`). Keep the date in `report.yaml` only.
