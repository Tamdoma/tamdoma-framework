# Issue: pull-analysis

pull, classification, clustering, diff and brand share run as checked code (#227, #228)

- [pull-rebuild-scripts](pull-rebuild-scripts/brief.md): Normalize, classify, cluster and share computation become one deterministic module called by the pull and analysis phases
- [prior-pack-diff](prior-pack-diff/brief.md): The diff becomes a deterministic script
- [competitor-brand-names](competitor-brand-names/brief.md): The analysis agent works out each benchmarked competitor's real brand names and saves them with a source note in a `competitor_brands` section of the site vocabulary file that `subroutines/prep/target-resolution.md` loads; target resolution imports them into the manifest and replays reuse them
