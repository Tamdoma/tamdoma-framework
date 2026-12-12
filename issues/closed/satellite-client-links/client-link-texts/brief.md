# Brief: client-link-texts

## What

The words of each satellite site's client link are chosen once, for the whole network together, in the research step that already matches outside links to pages. The planner uses them.

Needs client-link-target first: it makes an update run keep a live site's deployed link words. Without it, new words would stop every live network's next update.

## Why

A script fills in the words today, so a 10-site network published "Good Gene" six times and "Longevity Medicine" three times (#1018). The page writer may change the words, but sees one site and never does.

## Done-criteria

1. The fit step's preview for a plan lists every site whose link words must be chosen: each with a branded or partial_match link in the footer or on the homepage. It gives the site, what the site is about, the link type and the place, and the client's name once. Rank and naked sites are not listed. (B)
2. Freezing the judgments keeps the words and the reason for each listed site. A listed site with no words or no reason, or a site not listed, is refused and named.
3. A fresh plan writes those words into each listed site's link plan. A rank site's link is the client's name and a naked link is the bare domain, as today.
4. When the words are missing, both the fit check for a plan and the plan itself say so and name the site, so redoing the fit step clears it.
5. A live network whose fit file predates this change still runs its update and its dilutor swaps.
6. A page's link carries the planned words; the page writer's `client_anchor_text` override is gone.
7. The fit step's instructions have the model choose the words with every listed site in view, on the evidence in criterion 1, and record words and reason in the judgments file. The reviewing seat reads them; no run is bought for it. (C)
