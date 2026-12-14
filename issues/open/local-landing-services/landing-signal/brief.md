# Brief: landing-signal

## What

`arch-create-ia` gains the mark class `landing` (a business offering the service whose ranking page is its home, town or location page, in a local city service read only). `ia-plan.ts` refuses `landing` on any other read (`MARKS_INVALID`), keeps `competitorIndexes` competitor-only, and adds `landingServices`, which bands each office service read's page-1 landing count with the existing merge settings. `plan-pages.ts` prints the rows as `landing_services`. The `gbp_landing_page` plan entry gains `landing_services: [service]`, and `check-page-plan` refuses `LANDING_SERVICES_MISMATCH`. `arch-create-wireframe/scripts/wireframe-evidence.ts` parses `landing` results with competitor results and indexes each with its real class.

## Why

When rivals rank their home or location page for a service, that service belongs on the location page, and today nothing records it (#936 item 2 bullets 3 and 5).

## Done-criteria

1. On the local route `plan-pages.ts` prints one `landing_services` row per office service read whose page-1 `landing` mark count is above `keep_max_shared`, with its count and its band (band `landing` at `merge_min_shared` or more, else band `model`; both settings in `arch-research-keywords/data/settings.yaml` `merge_bands`), and none on other routes. Merge pairs, thin reads and title suggestions come out the same as before for marks holding no `landing`. Proof: a step in the kept `ia-spine.test.ts` IA stage, red before.
2. A marks file with `landing` on a result of a read that is not a local city service read (a `city` read whose pages hold a `city/<city>/<service>` key; the office home read holds `home` or `city/<city>`) is refused `MARKS_INVALID` naming the mark. Proof: a step in the kept `ia-spine.test.ts` IA stage.
3. `check-page-plan` refuses `LANDING_SERVICES_MISMATCH` naming the route when a `gbp_landing_page` entry misses a landing-band service of its offices or lists a service outside the landing and model bands, and passes when it lists every landing-band service plus any model-band ones; the stamped plan read by `readStampedPlan` carries `landing_services`. Proof: steps in the kept `ia-spine.test.ts` page-plan stage.
4. The wireframe parse list includes page-1 and page-2 results marked `landing` beside `competitor` results, each index entry carrying its own mark. Proof: a step in the kept `ia-spine.test.ts` wireframe evidence stage.
5. `competitors.md` defines `landing`, says the office home read keeps `competitor`, and says a shared rival home page no longer counts toward merges; `local-pages.md` and `kit/contracts.md` state who writes `landing_services` and that its bands share the merge settings. Proof: the reviewing seat reads them against the decision.
