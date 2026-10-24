# Brief: deployed-persona-keep

## What

When an update run plans a site whose snapshot covers `01-persona/persona.json`, network-plan stages that recorded persona instead of the fresh redraw, after checking the recorded cell equals the preview cell. Recorded identity ids of kept sites are reserved before any fresh identity draw. Fresh sites, sites without a snapshot and fresh plans (the operator's replan path, which never consults a snapshot) draw as today (A,B,C).

## Why

`network-plan.ts` `checkDrift` compares the whole persona file with its snapshot and halts `PLAN_DRIFT`, and update runs redraw deployed sites through `generatePersona`. Any edit to a persona pool or naming rule (sibling-name-distinct, identity-topic-rewrite) would therefore halt every later update over every network planned before it. This leaf makes the replan lock ("Frozen personas, identities and allocations stay") hold in code instead of relying on pools never changing.

## Done-criteria

1. An update run over a deployed site whose recorded persona differs from what the current pools would draw (different `editorial_identity` text and `business_name`) completes, and that site's `01-persona/persona.json` is byte-identical to its snapshot copy. On the base commit the same run halts `PLAN_DRIFT`.
2. An update run where the recorded persona's cell disagrees with the preview cell halts with a named error naming the site.
3. A fresh plan and a site without a snapshot still produce the same persona bytes as on the base commit.
4. In an update where a fresh site precedes a kept site in config order, the fresh site never draws the kept site's recorded identity id (A,B).
5. A kept site whose configured `business_name_override` differs from its recorded `business_name`, or whose recorded persona does not parse under the current persona schema, halts with a named error naming the site (A,C).
