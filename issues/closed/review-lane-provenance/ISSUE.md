# Issue: review-lane-provenance

- [provider-dossier](provider-dossier/brief.md): new `arch-discover-providers` skill and blueprint phase that web-searches real providers per review city, freezes `00-network/providers.json`, ranks the client first on evidence or halts.
- [planner-provider-file](planner-provider-file/brief.md): the sitemap planner runs as the `per-site-ia` phase and reads `providers.json` instead of shipped invented pools.
- [review-page-contracts](review-page-contracts/brief.md): review page schemas and writer subroutines emit no rating or reviewer markup and write sourced reviews from the dossier.
