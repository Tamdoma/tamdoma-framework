# Brief: recorded-pair-rederive

## What

On a network-plan rerun with no update-cycle history, network-plan derives each affected site's `04-content/link-plan.json` and `04-content/dilutors.json` through the ordinary fresh allocation path (config order, same peer anchor totals, same evolving cap tally, never seeded from the recorded pair). It compares the derived pair with the recorded pair, with `generated_at` and every `verified_at` masked and array order kept. On a match the recorded bytes stay. On a mismatch both files are replaced together inside the existing phase A/B stage boundary. An allocation refusal halts with its existing code and never falls back to the recorded pair. Update runs, appended pages, recorded append fits, swaps and checkDrift keep today's behavior. Written content is never touched by network-plan.

## Why

Tamdoma/tamdoma-framework#574: network-plan reloads the recorded pair whenever a plan is recorded and never compares it with the redrawn sitemap or any other input. After a provider change, review sites kept link plans naming removed pages, new pages got no dilutor links, and the run reported success. This leaf consumes replan-fit-selection's prospective fit binding (eligibility for the pages the rerun draws) to rebuild the pair; without it a redraw has no eligibility for new pages.

## Done-criteria

1. A cycle-free rerun on an unchanged recorded network, run with a different `--now`, leaves both files byte-identical on every site.
2. A cycle-free rerun after one site's provider_review page changes, with fit current for the prospective pages, rebuilds every semantically changed pair to cover its drawn sitemap pages in order and preserves the bytes of every pair whose independently derived content is unchanged. (A,B)
3. On a cycle-free recorded network whose config remains bound, a recorded pair containing an outdated client target is rebuilt to the current effective client_target_url, with page slugs unchanged. (A,B)
4. A cycle-free rerun whose fit lacks eligibility for a drawn page halts with the existing refusal before any final file is renamed, and records no completed network-plan entry.
5. After a provider change, the existing plan-selection dilutor-fit freeze followed by network-plan succeeds without an intermediate sitemap write or a second fit, and the final pairs cover the emitted review-site sitemaps. (A,B)
6. Update planning retains recorded dilutors on established pages, uses recorded append fits and applies recorded swaps as before. A forbidden change to a snapshot-covered page still halts PLAN_DRIFT before final paths change. (A,B)
