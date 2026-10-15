# Brief: prior-disavow-lookup

## What
The cumulative disavow reads the prior list from one fixed per-site place, `seo/<site_slug>/disavow/`, derived from the identity-validated manifest location (sibling of `backlink-pulls/`), with no folder-name discovery. The place holds `prior.txt` and `prior.yaml` (status `uploaded` or `draft-not-submitted`, source, date). When none is there, analysis asks the operator for the last uploaded list, the last reviewed draft or "none", and writes the supplied list with its status. At `backlink-review`, when the operator confirms they uploaded the new cumulative file, the review route copies it there as `uploaded` with the date. The builder carries the status into the cumulative header and the manifest. Consumes: the builder from disavow-evidence-scope, which reads that place, and the spine test and capture script from backlink-audit-spine.

## Why
Today the cumulative step parses run folder names as ISO-8601 (`.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md:199-220`), but run IDs are timestamp-shaped with a random suffix (`scripts/resolve-run-identity.ts:109-112`). Unparseable names are ignored and a baseline is emitted (`:213-218`), so prior uploaded lines silently drop.

## Done-criteria
1. With an uploaded list at the fixed place, the cumulative file carries every prior line, its header names the status and source, and no run folder name is read.
2. With no list there, analysis asks once and writes the supplied list and status to the fixed place. A draft stays labelled not submitted in the cumulative header on this and every later run until replaced, and "none" gives an explicit baseline.
3. An upload confirmation at `backlink-review` copies the cumulative file to the fixed place as `uploaded` with the date. Without a confirmation the fixed place is unchanged.
4. In the replayed audit spine, the cumulative disavow reading the prior list from the fixed place runs for real on its upstream stage's output and its output feeds the next stage; run-folder-name discovery is deleted.
