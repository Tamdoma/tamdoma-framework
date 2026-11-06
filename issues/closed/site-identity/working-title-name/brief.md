# Brief: working-title-name

## What

A newly planned satellite site takes its brand name from its config `working_title`, the name the operator already pairs with the planned domain, unless `business_name_override` is set. Init refuses a site whose title is not a valid business name or clashes with another site's fixed name, before the config is frozen. Networks already planned keep their recorded names. The satellite fixture network carries the new names, with its content recordings re-recorded through the real lane under the approved grant, and its dists and renderer expectations refreshed.

## Why

On MDConsultingNY/see-beyond-beauty, all 5 live sites shipped with drawn brand names unrelated to their purchased domains, and no phase flagged it (Tamdoma/tamdoma-framework#512). On cvva-pbn-2026-q4 all 10 planned domains mismatched their drawn names, and changing them needed hand edits to config, ledger, `config_hash` and `schema.json` (Tamdoma/tamdoma-framework#518). The domain already comes from `working_title`; the name comes from an independent draw.

## Done-criteria

1. A fresh network whose sites set no override plans each site with `business_name` equal to its `working_title`, and that name reaches the persona, the plan and the rendered site.
2. `business_name_override` still wins over the title.
3. Init on a fresh network refuses, before any write, a no-override site whose title fails the persona name rule or clashes with another site's fixed name (its override when set, else its title), naming both sites and the rule. An overridden site's title is never compared.
4. A site with a recorded persona keeps its recorded name in every mode, pre-cycle replans included.
5. With a ledger and no update cycle, a failing or clashing title draws as today, and the plan log records why. With an open update cycle, it fails naming the site, the title and the rule. A ledger-less preview (pools, dilutor fit) draws as today and never halts on a name.
6. The fixture network's content units (pages and chrome on site-1..site-4) are re-recorded by `record-fixture-weave.ts` through real sessions with the new names, never hand-patched, verify accepts them, and dists and renderer expectations are refreshed through the existing render path. The fixture control config, the homepage-chain seed and its G23 recordings, and the bookstore fixture stay unchanged.
7. The repo's existing checks pass on the result, the fixture network run included.
