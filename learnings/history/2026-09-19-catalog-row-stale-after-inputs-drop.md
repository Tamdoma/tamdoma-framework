# 2026-09-19: catalog row stale after subroutine inputs drop

## Case

`docs-lookup-points` check.fix round 1 dropped the `inputs:` manifest (`container_type`, `tracking_spa_mode`, `consent_mode`) from `arch-create-analytics-config/subroutines/api/fetch-docs.md` when the subroutine switched to reading the declared `docs:` list.

## Evidence

`arch-create-analytics-config/SKILL.md:181` still lists `container_type, tracking_spa_mode, consent_mode, fetched_docs, fetch_errors` as `api/fetch-docs` key inputs. `bun run contracts:verify` reports `contracts: ok` — it validates subroutine frontmatter shape but does not cross-check the parent catalog row's key-inputs column against the subroutine manifest.

## Learning

When a repair drops or renames a subroutine's manifest keys, grep the parent SKILL.md catalog row for the removed names — the row is a second surface that drifts silently, and no check catches it.

Applied 2026-11-18 by 638992444c: catalogs no longer restate subroutine inputs or outputs
