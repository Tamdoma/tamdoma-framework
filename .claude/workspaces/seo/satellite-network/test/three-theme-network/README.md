# Three-theme test network

A small test network that is never live. It is the input of the one paid topic-ownership recording, replayed by `.claude/workflow/scripts/record-topic-ownership.ts` and checked by `.claude/hooks/tests/record-topic-ownership.test.ts`.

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

## Recording

`recording/` is written by `.claude/workflow/scripts/record-topic-ownership.ts` in the paid session. Nobody edits it by hand.
