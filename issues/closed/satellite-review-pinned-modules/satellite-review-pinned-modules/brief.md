# Brief: satellite-review-pinned-modules

## What

Rendered-review prep hands each reviewed site's pinned module ids (header_nav, hero, columns, footer) to the reviewer. `rendered-satellite-review.md` directs assignment proposals to that per-site list instead of hard-coding module names. `verify-rendered-review.ts` halts a failed site review whose assignment finding proposes a module outside the site's pinned table, so it never reaches `08-review/repairs.json`.

## Why

Tamdoma/tamdoma-framework#360: a network pinned to renderer 1.8.7 received 1.9.x proposals (`hero-band`, `two-col-left`, `cards`, `centered`, `cta`), the verify gate accepted them, and every `apply-review-repair.ts` call halted `VARIANT_ASSIGNMENT_INVALID`, so `network-review-verify` could not close.

## Done-criteria

1. For a network whose sites are pinned to renderer 1.8.7, the review handoff prep writes names, per site, exactly that site's pinned module ids for header_nav, hero, columns and footer from the 1.8.7 frozen table, and a site pinned to another version gets its own version's ids.
2. The verify gate halts with a typed code naming site, slot, module and pinned renderer version when an assignment finding proposes a module absent from that site's pinned table (for example `hero-band` on a 1.8.7 site), the message names `renderer_upgrade` as the route when the pinned table cannot serve, and no repairs entry is written; a proposal inside the pinned table passes as today.
3. `rendered-satellite-review.md` enumerates no module ids and directs every module proposal to the handed per-site list, and no check requires the doc to name the newest renderer's modules.
4. A review request completed before the pinned-module handoff exists does not reuse its completed outcomes under the new handoff, and an unchanged request created under the new handoff still resumes without redispatching completed units. (A,B)
