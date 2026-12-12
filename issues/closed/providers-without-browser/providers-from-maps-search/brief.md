# Brief: providers-from-maps-search

## What

`arch-discover-providers` finds a review city's businesses, with their Google rating, review count and profile link, through DataForSEO's Maps search. It no longer uses a browser. The browser instructions every skill shares stop telling agents to open a visible window.

## Why

Parallel sessions share one blepsis browser, so a window another session left open stops provider research for hours (#959). When the browser is free, the worker may not run a command that reads the page (#1020). And Google now hides the review count from a signed-out hidden browser on two of three places measured. The Maps search returns all of it in one call for $0.002.

## Done-criteria

1. `bun run integration dataforseo maps --input <questions> --out <dir> --max-cost <usd>` asks DataForSEO's `serp/google/maps/live/advanced`, and saves answers, records cost, reuses and refuses the way the other paid commands do. A question without a location is refused before any call.
2. For a network whose client is Zingerman's Delicatessen in Ann Arbor, Michigan, over the two recorded answers and with no paid call, `maps-search.ts` prints each business with the values an observation needs: name, website, city, rating, review count, profile link, and the answer's date. Zingerman's shows 4.5 and 7065, a link carrying its place ID, and 2026-12-10. An observations file made of those values passes `build-providers.ts` unchanged.
3. `maps-search.ts` refuses, before any call, a path outside the project and a network outside the United States. When DataForSEO has no result for a business asked by name, it exits 0 and says so with the search link and the date. Any other failure prints `HALT: PROVIDER_MAPS_READ_FAILED: <what failed>` and exits 1, a missing key by its name.
4. The command hook lets a worker of `arch-discover-providers` run `maps-search.ts`, and refuses every `blepsis` command.
5. Nothing in `.claude/skills/arch-discover-providers` sends a worker to a browser or to WebSearch for a business's Google values, and its halt text names what can fail now.
6. `browser-automation.md` lists `close_tab` and `quit`, its examples open the agent's own tab and close it, and it says a visible `launch` and `quit` are the operator's.
