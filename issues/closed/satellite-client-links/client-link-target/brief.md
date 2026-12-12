# Brief: client-link-target

## What

On a live satellite network, the operator can move each site's client link to another page of the client's website: change `client_target_url` in the network config, republish each site, run the blueprint.

## Why

A client wants a live 10-site network to point at its location page. Today the planner stops with `PLAN_DRIFT`, because an update run rebuilds the link plan and refuses any difference (#1048). Past that stop, nothing notices that the homepage still holds the old address until the build audit refuses it.

## Done-criteria

1. On a live network with every site in an open update entry, planning again after `client_target_url` changes gives each site the link plan it was deployed with, except that `client_url` and every client link's `url` are the new address. This holds for a footer, a home and a rank site. Pages added by earlier updates are listed once.
2. The same holds when the deployed plan's link words differ from what the planner would write today: the deployed words stay and no `PLAN_DRIFT` names the link plan.
3. When the config would move a deployed site's link to another website (another origin), the plan stops before writing anything and names the site.
4. Before the build, content verify reports `client_link_missing` for the page that should hold the link (a home site's homepage, a rank site's ranked page) when it still links the old address, and emits one links repair for that page. A page already linking the new address, and a footer site, get none.
5. After that page is assembled again from its repair brief, finalize records the new address in the site's manifest, even though the page's older saved brief holds the old one. (C)
6. The runbook says how to move a live network's client link, and that the next dilutor swap then asks for the fit step again. (C)
