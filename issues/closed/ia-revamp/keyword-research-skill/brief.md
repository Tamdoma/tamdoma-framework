# Brief: keyword-research-skill

## What

New skill `arch-research-keywords` (framework skill shape, model pinned to `claude-opus-5-5`, routes `default`, `national-brand`, `ecommerce`, `targeted`) and a new `keyword-research` phase in all three website blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`), after `info-gathering-research` and before the competition phase. It consumes `facts/gbp-profiles.yaml`, `facts/services.yaml` and `facts/market.yaml` from business-facts-records, `locations/<office>/geo-areas.md`, and the `keyword-ideas` / `search-volume` commands from dataforseo-keyword-commands. (A,B,C,D)

- Scripts: seeds are one cluster per record offering (local: services, with matched GBP categories and aliases; national: services, solutions and industries; e-commerce: categories); one `keyword-ideas` call per office area (local: each office's `read_place` Ads location; national and e-commerce: one location, the widest served area: `facts/market.yaml` `read_place` if set, one state -> that state, several states or nationwide -> the country, several countries -> `MISSING_BUSINESS_DATA` naming `facts/market.yaml`); ideas cut to a settings cap before the model sees them; `search-volume` only for record phrases the ideas response omits. (A,B,C)
- Model: assigns each kept term to one record offering, never merges offerings; a term fitting none is logged and never becomes a page. (A,B)
- Scripts: head term per offering and place = highest reported volume; all null or within one Ads bucket -> the record name, labelled unknown-volume; multi-city hub head term = volume summed over office areas. Homepage region: candidate region names from the records, "<main service> <region>" volume, highest wins, none -> bare main service term; a region containing an office city name is refused. Town phrases: the homepage head term at each town in the office's `geo-areas.md`. (A,D)
- Output in the phase's `outputs.deliverable_dir`: `phrases.yaml` `{area: {name, ads_location_code, location_honored}, offices: [{office, read_place, uule, services: [{service, head_term, volume, unknown_volume, terms}]}], homepage: {term, region}, towns: [{office, town, read_place, uule, term}], pages: [{page, queries}]}`. City reads carry the place name (DataForSEO SERP canonical name) and the built place-name `uule`; national and e-commerce reads carry `location_honored: false` and no `uule`. The chosen area is written before any read. `pages` maps each planned page to its queries for the competition run report. (A,B)
- One settings file in the skill with every named default and its source: ideas cap, per-office service-search limit 50 (page 1 and page 2 count separately), town-search limit 25, merge bands (3+ shared real competitors merge, 0-1 keep, 2 model, thin inconclusive), list-heavy shares for national and e-commerce. Later phases read it.

## Why

The records give offerings, not search terms. Search terms are found by volume and grouped to offerings by a smart model, and Google is read once per cluster at its highest-volume term (operator P1, K1-K3).

## Done-criteria

1. On the Buffalo fixture, from recorded `keyword-ideas` responses and one recorded skill run, `phrases.yaml` holds one head term per record service per office city, each with its place name and `uule`, and no phrase outside a record service; unfit terms appear in the log.
2. A service whose candidates all have null volume gets its record name as head term, labelled unknown-volume.
3. The Buffalo homepage gets the bare main service term when every region candidate's volume is null, using the `search-volume` recording committed by dataforseo-keyword-commands. (A,D)
4. Each Buffalo office town in `geo-areas.md` gets one town phrase: the homepage head term at that town, with its place name and `uule`. (A,D)
5. On the synthetic national fixture the single location is the country, every phrase has `location_honored: false` and no `uule`, and seeds include its solutions and industries; a records set naming several countries halts with `MISSING_BUSINESS_DATA`; a `facts/market.yaml` `read_place` wins over inference. (A,B,C)
6. On the synthetic e-commerce fixture, from one recorded run, phrases are seeded from its categories, use its one-country location and carry `location_honored: false`. (A,D)
7. The `keyword-research` phase is present in all three website blueprints in the stated position, and blueprint validation passes.
8. The `targeted` route re-reads one named office; its merge script, given that office's new entries, replaces only that office's entries in `phrases.yaml` (checked without a model run). (A,D)
9. The phrases stage of the IA spine passes on the recorded Buffalo, national and e-commerce outputs. (A,B)
