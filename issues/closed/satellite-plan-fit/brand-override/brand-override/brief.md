# Brief: brand-override

## What
A site in the network config may set an optional `business_name_override`, validated at the config boundary. network-plan forwards it to the persona generator, which already supports it. A site without it keeps its generated name. `working_title` stays unread (B, A adopts).

## Why
The generator supports the override (`generate-persona.ts:301`, `:549`), but network-plan never forwards it (`network-plan.ts:862-870`), so brands cannot match domains (#280).

## Done-criteria
1. A site with the override gets that business name in its persona.
2. A site without it gets a persona byte-identical to before.
3. An empty or non-string override fails at config load naming the site.
