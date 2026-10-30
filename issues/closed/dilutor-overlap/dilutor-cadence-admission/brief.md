# Brief: dilutor-cadence-admission

## What

Consumes from `dilutor-site-cap` (blocked-by): the projected tally, `DILUTOR_MAX_SITES_PER_URL`, the keeper function and the deployed-set helper in the shared rule.

- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` `validateSiteEntry` refuses with code `DILUTOR_SITE_CAP` (naming site, idea id and URL) a proposal whose new article `dilutor_fit` URL or `dilutor_refreshes` candidate would newly bring a URL to a site beyond the projected tally. The tally is seeded from every site's `04-content/dilutors.json` under the network artifact root. Proposal sites are worked in run order, and each admitted fit URL and each candidate takes its slot before the next is checked. A URL the site already carries is always allowed.
- The shared proposal-inputs library derives, with the same rule function the engine uses, per site: its current dilutor URLs, its over-cap targets (URLs on more than 3 sites that the site carries as a non-keeper), and per URL the remaining new-site admissions. `proposal-context.ts` writes these into the producer context.
- The producer instructions (`kit/quickref.md` and `subroutines/phases/per-site.md`) state the rule: at most 3 sites per dilutor URL, reuse within a site is free, and over-cap targets are the preferred `dilutor_refresh` `replace_url` values. Cadence caps and recency windows stay as they are.

## Why

#502: deployed sites change outbound links only through publish cadence `dilutor_refresh` ideas. Today cadence can add URLs that are already on many sites, and its producer cannot see which URLs to retire.

## Done-criteria

1. A proposal whose new article `dilutor_fit` brings a URL to a fourth site is refused `DILUTOR_SITE_CAP`, naming site, idea and URL, and the ledger is unchanged. A `dilutor_fit` URL the site already carries passes even when 3 other sites carry it.
2. A `dilutor_refreshes` candidate that would be a fourth site's admission is refused. When one slot remains and two proposal sites list the same URL, the site later in run order is refused.
3. The producer context lists each site's current dilutor URLs, its over-cap targets as a non-keeper, and the remaining new-site admissions per URL, computed by the same function the engine validates with. A proposal that refreshes a listed target with candidates inside the remaining admissions passes validation.
4. The producer instructions state the 3-site rule, free reuse within a site, and over-cap targets as preferred refresh targets.
