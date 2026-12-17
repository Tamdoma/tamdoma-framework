# Language

## Purpose

Decide the search language and write `<run>/language.yaml` before the plan step, on the local, national and e-commerce routes. The targeted office route writes none: it reads the full run's `language.yaml` beside `phrases.yaml` and `overrides.yaml`.

## Procedure

1. When `<run>/language.yaml` already exists, it is the folder's language. When the optional input `language` names another language, stop before writing anything: the answer is a new run folder.
2. Otherwise read the business records: offering records, market facts, any locale or i18n record, Google Business Profile categories and office places, market regions and geo areas. The optional input `language` is the operator's choice and wins over the records.
3. Decide the one language searchers in the market this research covers type in. Ask the operator only when the records name two main languages and neither is first, or when Google Search does not list the language. No default language exists.
4. Write `<run>/language.yaml`:

```yaml
language_code: <code Google Search lists>
ads_language_code: <code Google Ads names it with; omit when Ads does not list the language>
reason: <one line naming the record evidence>
words:
  <record text, lower case>: [<what a searcher types, best first>, ...]
```

   Google Ads names five languages differently from Google Search: Hebrew `iw` (Search `he`), Portuguese `pt` (Search `pt-BR`), Norwegian `no` (Search `nb`), Chinese simplified `zh_CN` (Search `zh-CN`) and traditional `zh_TW` (Search `zh-TW`). Ads refuses an unlisted code at no cost, so omit `ads_language_code` rather than guess one.
5. `words` maps every text the plan would send to what a searcher types, best first: offering names, whole combined texts such as "<solution> for <industry>", aliases, profile categories, the main term, cities, local areas, market regions and, on the local route, "near me". For a city, list every form searchers type and the spelling Google writes when it differs (people type 台北, Google writes 臺北市). Only offering names, combined texts, aliases and profile categories become keyword-idea seeds, with all their entries; every phrase is built from first entries, and for a city or "near me" the other entries serve only the word and location checks. An English run whose records already hold the searcher's words may omit `words`; any other run has an entry for every such text.
6. The plan step refuses at no cost with `WORDS_INVALID`, naming every text with no entry or an empty one, and also names two offerings that end up with the same key or the same first phrase. Fill in or fix `language.yaml` and rerun the plan step; never write a business record or a plan file yourself.

## Output

`<run>/language.yaml`.
