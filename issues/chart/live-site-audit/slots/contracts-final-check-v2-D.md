# Contracts final-shape check v2, slot D

2026-11-21. Defects in the [v2] changes of `slots/contracts-final-shape-v2.md` only. No repository file edited, no paid call. Local checks ran with `bun -e`, `jq` and `grep` from the repo root and wrote nothing. Paths are relative to the framework repo root.

Tiers: T1 committed file read or run today. T5 my reasoning.

Four defects. Z1 breaks a step as written. Z2 to Z4 are gaps a one-line rule closes. None needs a new pick.

## Z1. Item 3 on-page reads: the route and the sitemap URL differ by a trailing slash

- T1: 0 of 83 routes in `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` end in a slash (`/bed-bugs/buffalo-ny`).
- T1: the built sitemap fixture `.claude/hooks/tests/fixtures/deferred-gates-enable/project/build/sitemap.xml` lists `https://example.com/about/` and `https://example.com/contact/`.

Consequence if the intersect compares strings as written: only `/` matches. Every other planned route prints "not live", every live URL prints "not planned", and the fetch list shown at approval holds one page.

What removes it: the intersect compares the URL pathname with one trailing slash removed on both sides, root kept. A done-criterion uses a sitemap with trailing slashes.

## Z2. Item 3 offices come from `phrases.yaml`, item 5 identities from `gbp-profiles.yaml`, and no rule covers a mismatch

- T1: pack reads loop `phrases.yaml` `offices[].office`. `business-info` reads loop `facts/gbp-profiles.yaml` `offices[].name`. In the buffalo fixtures both hold the same three names, so the fixtures cannot show the gap.
- T5: an office added to the records after the keyword run, or removed from them, appears in one file only.

Consequence: an office with pack reads and no `business-info` answer has no `cid`. Every pack read for it then reports "pack without the office", which is a false finding.

What removes it: preflight compares the two office lists and halts naming the office that is in one file only. It costs nothing and runs before approval.

## Z3. Item 3 last bullet and item 8: the rows the model must cite have no stated producer

- T1: item 8 keeps v1's L2 inputs: answers, saved pages, records. The model's link needs route `services`, `parent` and the (office, service) volume. Those live in `page-plan.yaml` and `phrases.yaml`, which L2 is not given.
- T1: item 6 now requires every source to be an evidence row id.
- T1, counted today: all 36 `SERVICE-LOCATION` routes reach exactly one office through `parent.route`, and all 36 `services` keys equal a `phrases.yaml` service key. The link has one right answer for those routes. Volumes differ per office (390, 40, 10 for the same head term).

Consequence: if L2 writes no row for the plan and volume facts, the model reads the two files itself and has no row id to cite, so a valid item fails the check. A wrong office also attaches a wrong volume, and no function check can see it.

What removes it: L1 copies into its plan file, inside the run folder, each route's `keyword`, `services` and the office reached through `parent.route`, plus each (office, service) `head_term` and `volume`. L2 writes them as evidence rows. The model then reads the link only for pages with no office or several (the 12 `SERVICE` routes and home).

## Z4. Item 6: "source is an evidence row id" needs one row per fetched page

This narrows what v1 took from my D3.

- T1 (v2 text): v1 accepted "an evidence row or a saved file in the run folder". v2 accepts a row id only.
- T1: a page can hold its phone or hours only as visible text. The parsed contact fixture has 1 JSON-LD block and 0 `tel:` links (my D3 check, 2026-11-21).

Consequence: when the model finds a fact in a saved page that no script extracted, it has no row to cite unless every fetched page has its own row.

What removes it: L2 writes one row per fetched page carrying the saved file path, status and final URL. A visible-text finding cites that row.

## Outside the [v2] marks, one line

Item 2 is restated from v1, so this is not a v2 defect. The committed `serp-live.json` pack for the Buffalo read holds both the Buffalo `cid` and the Sanborn `cid`. Each pack row must be compared with every office's `cid` and name the office that matched, or a sibling office is counted as a competitor.

## Checked and found sound

- Item 1: `max_cost_usd_per_call` exists in `arch-research-keywords/data/settings.yaml` with a `source` line.
- Item 3 pack reads: the fixture gives 39 distinct (term, location) tasks, about $0.08. No `head_term` or `volume` is null in its 36 rows.
- Item 5: all three `read_place` names resolve to one City code each in the committed `integrations/tests/fixtures/dataforseo/locations-us.json` (1022764, 1023197, 1023340). `keyword-research.ts` already resolves a place by `location_name` equality.
- Item 8: reuse is decided by the answer file existing at the fingerprint path (`fs.existsSync(filePath)` in `shared.ts`), so synthetic answers saved under L1's fingerprints are reused at $0. The three office recordings carry the same `place_id` values as the fixture `gbp-profiles.yaml`, so a replayed answer can be tied to its office.
