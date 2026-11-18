# Brief: business-facts-records

## What

The business folder gains the facts every later phase reads, written once during `info-gathering`:

- `facts/gbp-profiles.yaml` (local): one entry per GBP office with `place_id`, primary category, secondary categories (as in the `business-info` response), `office_type` (`plb` or `sab`, from whether the address is shown) and `read_place` (operator-confirmed DataForSEO canonical place name, default the office city). (A,B)
- `facts/services.yaml`, optional: operator "always a page" / "never a page" exceptions and service aliases. Missing file means none.
- `facts/market.yaml`, optional (national and e-commerce): `read_place` (operator override of the inferred widest area), `business_model`, `ecommerce_model`. (A,B,C,D)

`info-gathering` is a user phase where no skill runs, so the three website blueprints' info-gathering section gains the steps the main session follows: propose each office from the existing DataForSEO `business-info` command ("<brand> <city>" first, `place_id` later), check identity by phone, warn about categories that look like nonsense for the business (never blocks the save), have the operator confirm, write the files, then run `admin-add-business-records/scripts/check-business-facts.ts`. A `read_place` missing from either saved DataForSEO locations list (SERP and Google Ads) is refused. A project already past `info-gathering` gets the same files through `admin-add-business-records` after a `MISSING_BUSINESS_DATA` halt, and the skill runs the same check. (A,B,C,D)

Fixtures: a Buffalo Exterminators fixture holding only public facts (committed `business-info` recordings of its three offices, its record service names and office towns) plus a hand-written confirmation input for Buffalo and Sanborn, which share one phone; two marked synthetic business folders (one national, one e-commerce). (A,C,D)

## Why

IA and wireframing guessed GBP categories, office type and places from prose. Every later phase (keyword research, Google reads, IA, wireframing) needs these facts in one place, confirmed once (signposts S4, S13).

## Done-criteria

1. From the committed Buffalo `business-info` recordings and the confirmation input, the record steps write `facts/gbp-profiles.yaml` with three offices, Sanborn as `sab`, each with its place id, categories as in the response and a `read_place` present in both saved locations lists, and the check passes. (A,B,C,D)
2. The check refuses a missing `place_id` or primary category, an `office_type` outside `plb`/`sab`, and a `read_place` absent from either locations list, each with the office and field named. (A,B,D)
3. Without the confirmation input, the shared Buffalo and Sanborn phone stops the write for operator confirmation of the place id instead of saving. (A,C)
4. A category that looks like nonsense is warned about at confirmation and still saved as in the response.
5. Without `facts/services.yaml`, readers get no exceptions and no aliases; with a valid one, its exceptions and aliases are read; an invalid one is refused with the field named.
6. `facts/market.yaml` is checked the same way: its `read_place` against both lists, and a model value outside the allowed set refused with the field named. (A,B,C,D)
7. A project past `info-gathering` without `facts/gbp-profiles.yaml` halts with `MISSING_BUSINESS_DATA` naming the file, and `admin-add-business-records` creates it, running the same check. (A,B,C,D)
8. The two synthetic fixtures are marked synthetic in their records and pass the check: the national one serves several states of one country, the e-commerce one ships to one country.
9. The IA spine exists and its records stage passes on Buffalo and both synthetic fixtures. (A,B)
