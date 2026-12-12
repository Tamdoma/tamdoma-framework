# Design: network-url-list

## Binding decisions, verbatim

From issues/chart/url-indexing/forks/seed-1052.md `## Taken`:

> ## Operator decision (Rudolf Novak, 2026-12-09)
>
> Every time a satellite network finishes (network-deploy completes), the framework writes one CSV file listing every indexable URL of the network, one URL per line, so the operator can submit it to an indexing service.
>
> seed decision from Tamdoma/tamdoma-framework#1052, taken at import on 2026-12-10, not asked, decided by CastrumS

From issues/chart/url-indexing/forks/signposts.md `## Taken`, session direction:

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.
>
> The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Standing design: /home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md. Here: the list has one right answer, so a script writes it and no model is involved. No outside call, no browser, no model session. The existing offline network fixture can show every criterion, so nothing new is built to prove it.

The door's choices, not the decision's words: the file name and place, no header line, which site states count, and criteria 2 and 3.

## Held disagreements

Not a decision, the decision stands: the list is read from each site's `07-build/dist` on disk. B and C would read the deployed snapshot (`currentSnapshot`), because a live site rebuilt outside an update cycle can hold pages on disk that are not live, and the run still ends `DONE`. Consequence: such a site's line in the list can name a page that is not live yet, or miss one. A keeps the disk: the normal path deploys what is on disk before a run ends `DONE`, sites deployed one by one have no snapshot, and B's version needs a fallback to the disk for those. Unanswered by the operator.

## Leaf architecture

- Owned: `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts`, `subroutines/validation/url-smoke/index.ts` (only to share its sitemap line pattern), and the file's mention in `subroutines/phases/per-network.md` and the Evidence list of `kit/quickref.md`. (B)
- `runNetworkDeploy` writes the file after its `NETWORK_INCOMPLETE` check and before the `DONE` log, unless the run is dry. One `writeFile` of the joined list is enough.
- The URLs are the `<loc>` values of each site's `07-build/dist/sitemap.xml`. `SITEMAP_LOC_RE` in the URL smoke already reads them, so it is shared, not copied. The sitemap leaves out `noindex` pages by itself, so nothing filters again.
- Sites: `config.sites` in order, kept when the ledger says `live` or `handed_off`. The ledger is read again after the deploy loop, because the copy `runNetworkDeploy` holds is from before it.
- A live site with no readable sitemap fails the run with the read error. There is no skip, no fallback and no new halt code: a short list that looks complete is worse, and a rerun redeploys nothing. The error is thrown as it is. The exit code is the signal, because the log of an earlier run can still say `DONE`. (C)
- A sitemap with no `<loc>` is not checked here: the pre-deploy audit (`check-sitemap-and-robots.ts`) already refuses it.
- The plain `indexable-urls.csv` is what Prime Indexer submits will read later (issues/chart/prime-indexer). This leaf submits nothing.
- Excluded: Prime Indexer, `dev-index-urls` and the website blueprints (issues/chart/prime-indexer); requesting the URLs to see whether they answer (the URL smoke does that at each deploy).
