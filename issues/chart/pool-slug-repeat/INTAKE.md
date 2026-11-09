# Intake: pool-slug-repeat

## Scope

Satellite sites in one network draw page URL slugs from shared pools without network-wide exclusion, so about pages (and any pool-drawn kind) repeat slugs across sites (#564).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#564
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#564

# After #537, satellite about pages still share URL slugs: a 2-slug about pool gives 10 sites only /our-mission/ and /description-and-history/

Source: Tamdoma/tamdoma-framework#564
URL: https://github.com/Tamdoma/tamdoma-framework/issues/564

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

After #537, the about page titles in a 10-site network are distinct, but the about URL slugs still repeat. In `dr-v-wellness-2026-11` (blueprint `satellite-network-v2`, release 081f484a):

- `/description-and-history/`: sites 1, 3, 6, 9 and 10
- `/our-mission/`: sites 2, 4, 5, 7 and 8

`00-network/pools/slug-pools/about/default.json` holds only `["our-mission", "description-and-history"]`, sourced from `https://medlineplus.gov/about/`.

The operator caught it at network-human-gate. Every check passed it: content-verify, network-build comparison and rendered-review variety.

## Location

- `seo/satellite-network/<network>/00-network/pools/slug-pools/about/default.json`, written by `arch-discover-providers/scripts/build-pools.ts`
- the sitemap slug draw in `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`

## Reproduction

Plan a network with more sites than about slugs in the pool. The about page kind draws from a 2-slug pool, so slugs must repeat. Seen once, on all 10 sites.

## Expected behavior

Each site's about page has a URL slug no other site in the network uses. Alternatively, pool building halts `POOL_COUNT_INSUFFICIENT` when the about pool holds fewer distinct slugs than sites.

## Urgency

The repeated URL path is a cross-site footprint on a network that is about to be bought and deployed.

Frozen pools are never regenerated from a new draw, and no entry phase re-plans slugs. So no in-workflow remedy exists for a planned network. The only options are hand-editing the sitemap, page files and links, or re-planning the network.

## Suspected cause

Agent view. #537's fix gave about pages identity titles but left the slug draw unchanged. The pool-size rule for `about` apparently lets one slug repeat across sites, so a 2-entry pool passes for 10 sites. The cross-site footprint checks compare titles and body copy, not URL paths.

Files read:
- `pools/slug-pools/about/default.json`
- per-site `03-ia/sitemap.json`

Not inspected:
- the `about` need computation in `build-pools.ts`
- the slug draw in `generate-sitemap.ts`

Related reports:
- Tamdoma/tamdoma-framework#537 (closed): same pool, which fixed the titles but not the slugs.
- #412 (closed): contact slug pool.

Searched Tamdoma/tamdoma-framework, all states, for "about slug pool" (limit 8).

## Source: operator door pane t3k 2026-11-05

ok, elid, tell me exactly what you need. Consolidate all issues (the new ones as well), and tell me what you need. After you get everything you need from me, then chart it all out on autopilot. Also, there is one Akron issue that just flowed out through this conversation with you. Even on full autopilot mode, if the agent thinks it will need something from me during the charting process, the slot A has to ask me before. his is specific for that part that talks about API keys as something that only I can do.

Operator answers, door pane t3k 2026-11-05: "a1 - approved, a2 - yes | a3 - remove this issue completely, we're not testing that for now | a4 - approved | a5 - o1. use the existing token that's already there. If it doesn't have the permissions, check and tell me | a6 - seed it. It can also discover it after the signposts as well (if manual or automatic), but anything after that, no more."

Later operator words, door pane t3k 2026-11-05: "We still have 4 issues lingering?" then "run it" then "a4 01. Look at the latest issues".

Session context: full autopilot (signposts: A), from the operator's earlier words in this door session. Consultants B, C and D exited 2026-11-05 before this chart (B signal 1, C and D exit 0); a dropped consultant is never restarted, so this chart is single slot.

## Agent findings

none yet

## Source: operator door pane t3k 2026-11-09

Operator: "we still have 3 issues open"

A's round (door pane t3k 2026-11-09): "Q1 · What should I do? O1: Do #564 and #579 on autopilot, then nudge the watcher (recommended). O2: Do all three on autopilot; #576 still needs your approval for the paid test and your model pick. O3: Only #564." Reply key `q1 o1`.

Operator: "o2 - I approve all the tests immediately. Use slot b as a consultant."
