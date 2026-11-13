# Three-theme test network

A small test network that is never live. It is the input of the one paid topic-ownership recording and of `../three-theme-network.test.ts` (theme-owned-research-plan done-criterion 4).

It has three `info_or_blog` sites on competing narrow plumbing themes:

| Site | Theme | City |
| --- | --- | --- |
| site-1 | water heaters (tank, tankless, replacement) | Tucson, AZ |
| site-2 | drains and sewer (clogs, sewer lines, vents) | Albuquerque, NM |
| site-3 | leak detection | Tucson, AZ |

Client, geography, infrastructure, providers, citations and the pools that hold no records come from `../fixture-network/`. The page records in `00-network/pool-observations.json` are planted by hand. Each one reuses a source URL already accepted in the fixture observations.

## Short theme

site-3 (leak detection) is planted short. Its draw needs 2 topic hubs and 9 articles. The stock holds one leak-detection hub, and no other hub reads as leak detection. So site-3 cannot fill its draw even when it owns every record the map allows it. The owned build halts with `POOL_DRAWS_FAILED` on `site-3:`. The paid session has to find more leak-detection records for it.

The draw counts depend on the config hash. If you edit `control/satellite-network-config.json`, check the counts again.

## Record-to-theme map

The test author wrote `theme-map.json` (design B13) by hand. It does not depend on the recording. Each planted record has one class:

- `core`: plainly in one theme.
- `sibling`: inside one other site's broad area only. Examples are hot water delivery for site-1 and garbage disposals for site-2.
- `either`: inside two sites' areas. Examples are a leaking water heater tank and a leak in a sewer line.
- `none`: inside no site's area. Examples are water-saving fixtures and toilet choices. `choosing-a-low-flow-showerhead` is the filler candidate. It is the closest record to leak detection (water use and water bills), but it is still outside that theme.

## Recording

`recording/` is written by `.claude/workflow/scripts/record-topic-ownership.ts` in the paid session. Nobody edits it by hand.
