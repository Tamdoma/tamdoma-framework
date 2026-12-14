# Subroutine: mapping/local-pages

## Purpose

Plan the office landing pages, city service pages, service hubs, geo pages and geo service pages of a local business from its offices, its phrases and the page plan selection.

## When to Use

On the `default` route, after `mapping/title-suggestions`.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `facts/gbp-profiles.yaml` | path | Yes | Offices: `name`, `office_type` (`plb` or `sab`), `secondary_categories`, `read_place` |
| `locations/<office>/info.md` | path | No | Live location page URLs |
| `phrases_path` | path | Yes | Services, `main_keywords`, page keys, homepage term, `geo_areas` |
| selection | YAML | Yes | `plan-pages.ts` stdout: `pairs`, `unread`, `geo_pages`, `geo_refused`, `main_keywords`, `cells`, `geo_cells`, `landing_services` |

## Process

### Office Landing Pages

Group offices by city. A hidden-address office whose `read_place` is a city joins that city.

- **One office city.** The homepage is the GBP landing page: `/` holds `home` and `city/<city>`, `page_role: gbp_landing_page`, TYPE HOME. The menu service pages are the city service pages.
- **Several offices in one city** share one landing page that lists them all: one `gbp_landing_page` entry whose `offices` holds each office.
- **Offices in different towns.** Each town gets a full city set: a landing page (`city/<city>`), one city service page per `city/<city>/<service>` key in `phrases.yaml`, plus one `/<service>` hub per service (`service/<service>`).

Set each office landing route using the [Local URL rule](../../kit/contracts.md#patterns-per-scope), including its homepage exception for an operator record.

Each `gbp_landing_page` entry carries `offices: [{office, office_type}]` with `office_type` copied from `facts/gbp-profiles.yaml`, and `locks`: the offices' secondary categories in record order. IA writes no sections. Wireframing owns them.

Each `gbp_landing_page` entry also carries `landing_services`, written by the IA model from the printed `landing_services` rows: every `landing`-band service of the entry's offices, plus any `model`-band service the model accepts, with the reason for each accepted model-band service under Handoff Notes **Decisions**. The bands share the merge settings (`merge_min_shared`, `keep_max_shared` in `arch-research-keywords/data/settings.yaml` `merge_bands`). `check-page-plan` refuses `LANDING_SERVICES_MISMATCH` for entries missing a landing-band service or listing a service outside the landing and model bands.

### Service Pages and Merges

Every service page key gets a route. A pair the selection marks `merge` shares one route at every level: both city service pages in each city, and both `service/` hubs. A `keep` pair never shares a route. A `model` pair is your decision: write it and its reason under Handoff Notes **Decisions**. Every merge goes there with its reason. A page in `unread` keeps its own route and goes under **Open** with its reason.

Category hubs follow `category_hub_pages` (default false) and the URL Rule in `kit/contracts.md`.

### Geo Pages

Each `geo_pages` row of the selection, in its order, becomes one geo page:

- route per the Geo Pages rule in `kit/contracts.md` (the URL Rule's geo exception),
- TYPE and pageType `SERVICE-AREA`, `page_role: geo_area`,
- `office` and `area` set from the row, `parent.route` the office landing route.

Every geo page goes under Handoff Notes **Open** with its area, parent office and fact count. Geo pages have no search volume. Geo entries carry no `reads`; the stamp drops a `reads` key on them and the check refuses it. Every `geo_refused` row goes under **Open** with its area, office and reason.

### Geo Service Pages

Plan a geo service page only when a business record asks for that service in that geo area. Without such a record, plan none. A `geo_service` page still needs a `city_service` page for that service at that office: the page plan check refuses a geo service whose service has no `city_service` entry at the office, so a geo service page for a service absent from `office_pages` cannot be planned. Each asked service and area becomes one page:

- a route following the [Local URL rule](../../kit/contracts.md#patterns-per-scope), with the row nested under its geo page in the IA tree,
- TYPE and pageType `SERVICE-AREA-COMBO`, `page_role: geo_service`,
- `office` and `area` of a planned geo page, `services: [<service>]`, `parent.route` the office landing route.

Name every geo service page under Handoff Notes **Decisions** with its route and the path of the record that asks for it. Geo service pages have no search volume. Geo entries carry no `reads`; the stamp drops a `reads` key on them and the check refuses it.

### Template Types

| Type | Description | Example route | TYPE |
|------|-------------|---------------|------|
| LOCATION | Office landing page | /locations/buffalo | LOCATION |
| SERVICE-LOCATION | Service in one office city | /bed-bugs/amherst-ny | SERVICE-LOCATION |
| SERVICE-AREA | Geo area page (one office city, landing at `/`) | /locations/buffalo-ny/kenmore | SERVICE-AREA |

A one-city landing page at `/` is TYPE HOME. A `/<service>` hub is TYPE SERVICE.

Keywords follow Keyword Cells in `kit/contracts.md`: copy each printed cell, and compose geo service cells from `main_keywords` and the `geo_cells` areas.

## Output

Returns:
- Landing, city service, service hub, geo and geo service page rows with their page plan entries
- Decisions and Open lines for merges, unread pages, geo pages, geo service pages and refused areas

## Validation

- [ ] One `gbp_landing_page` entry per office city, each office with its record `office_type`
- [ ] Every `gbp_landing_page` entry lists its offices' landing-band services in `landing_services`, with a reason under **Decisions** for each model-band service listed
- [ ] Every service page key on exactly one route; merges follow the selection
- [ ] Geo pages match `geo_pages` in order, each linked to its office landing page with its URL per `kit/contracts.md`
- [ ] Geo service pages only where a business record asks for them, each under a planned geo page and named in Handoff Notes **Decisions** with its record path
- [ ] Every merge, unread page, geo page and refused area named in Handoff Notes
