# Brief: dataforseo-commands

## What

Add the integration `integrations/dataforseo/` on the existing integration contract (integrations/docs/add-integration.md): `config.yaml`, `README.md`, `index.ts`, one `commands/<command>.ts` per command, and tests under `integrations/tests/`. Commands: `doctor`, `serp` (`serp/google/organic/live/advanced`), `content-parsing` (`on_page/content_parsing/live`), `business-info` (`business_data/google/my_business_info/live`), `locations` (free `serp/google/locations/<country>`). Paid commands read a task list from `--input`, write each raw answer and its cost into an existing `--out` folder as it arrives, reuse matching answers at $0, and stop on `--max-cost` and account-wide errors. In the same change, add the DataForSEO block to the root `.env.example` (the drift check fails on a name no config declares, and on a declared name the file lacks).

## Why

The IA and wireframing charts (ia-revamp, serp-wireframing) need real Google search data for client sites. No framework code calls DataForSEO today. One integration gives every skill one checked, cost-recorded way to call it.

## Done-criteria

1. With both credential names set, `bun run integration dataforseo doctor` reports the account balance and the daily money limit from free `appendix/user_data`, and its output holds neither the login nor the raw response. With either name unset it reports the missing name as a finding and makes no network call.
2. `serp`, `content-parsing` and `business-info`, each run once for real through the command against the live host with a one-task `--input`, write that task's raw answer under a fingerprint name and a manifest whose cost for the task is the response's non-zero `cost`. Those answers are kept as committed recordings with date and capture command, and tests replay them through the commands via the test-only host override.
3. Before any network call, a paid command refuses and names the problem for: a task field outside that endpoint's allowed list, the same task twice in one list, a missing or non-existent `--out`, a missing `--max-cost`, and a missing credential name.
4. A second run into the same `--out` reuses every answer whose fingerprint file exists at $0, marks it `reused`, writes a new manifest under a new unique name, and changes no existing file.
5. Network errors, HTTP 5xx and task 5xxxx are retried up to 3 times; 401, 402, 40100, 40200, 40203, 40210 and 40501 are never retried; 401, 402, 40200, 40203 and 40210, or every task failing the same way, stop the batch; the command exits non-zero naming failed tasks. An attempt with no answer is recorded with `cost: null`, the total is marked a lower bound, and the attempt counts against `--max-cost` at the highest single cost seen.
6. When spent plus the highest single cost seen would pass `--max-cost`, the command writes the manifest, sends no further request, and raises a typed error.
7. The `serp` allowed-field list accepts `resolve_goto_urls`, and one request may run longer than 260 s without the command aborting it.
8. `locations <country>` writes the location list for that country to a file in `--out` at no cost.
9. No error, manifest, saved answer or printed output contains the Authorization header or the login.
10. The root `.env.example` holds the DataForSEO block exactly as in the design, and `bun run validators:verify-secret-env-index` passes.
