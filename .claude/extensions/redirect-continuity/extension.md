# Redirect Continuity

Select this extension when a website rebuild must preserve traffic from a known prior URL set. It adds a self-contained review and verification walk without changing any baseline phase, input, gate, or output when it is not selected.

The inventory phase builds the old-site URL set from three input modes: a live crawl when the operator supplies the authoritative still-live `target_url`, supplied `.txt` URL lists read from `url_lists_root` together with the `old_origin` that scopes them, and prior-map ingestion of `approved_redirect_map_path` on reruns so its emitted redirects are never dropped. A run needs at least one URL source, crawl or list; the prior map only joins one. The emitted inventory carries eligible prior HTML and PDF server paths with per-source provenance. It never substitutes the new project slug for the URL-derived crawl root and never infers prior URLs. The proposal normalizes the agent-drafted YAML into canonical `mapping-decisions.json`, compares those decisions and paths with assembled `src/pages` routes, marks `live-route` only on exact route equality and lists each unresolved source whose slash twin is a route for the agent to decide, preserves dynamic route patterns as explicit review evidence, and has the agent draft a reasoned decision for every unresolved row, approved at the checkpoint. The checkpointed review phase writes the approved map only after every URL is classified and every exclusion is individually confirmed and itemized, following Google's site-move guidance: map old URLs one by one to the most relevant new page, consolidate only content that truly merged, and keep redirects in place for at least a year. Emission writes `public/_redirects`; `dev-build-astro` alone rebuilds the site; `test-verify` independently checks the rebuilt output.

For `technical-seo-fix`, selection is pointless when the approved remediation does not alter URL structure or when no authoritative pre-change crawl exists. Do not select the extension merely to re-check ordinary same-route content or metadata fixes.

## Phase Contracts

### Coverage

| produced_by | consumed_by |
|---|---|
| redirect-inventory-crawl | redirect-map-proposal |
| redirect-map-proposal | redirect-map-review |
| redirect-map-review | redirect-map-emission |
| redirect-map-emission | redirect-rebuild |
| redirect-rebuild | redirect-continuity-verify |

The verification phase is the blocking boundary: it requires complete classification of the eligible prior HTML and PDF server paths, byte-equal `public/_redirects` and `dist/_redirects`, live-route sources that are exact final URLs of the rebuilt `dist/`, redirect targets that are exact final URLs or terminal files, emitted rule sources that never shadow a built page, valid static-assets routing, and a schema-valid coverage report. Confirmed exclusions remain visible in that report but do not emit identity redirects.

The live deployed check is `bun .claude/skills/test-verify/scripts/verify-deployed-redirects.ts --approved-map <approved-redirect-map.json> --canonical-host <canonical host> [--host <other declared host>]... [--inventory <existing-url-inventory.json>]`. It is the live check for `technical-seo-fix` (which has no `deployment-go-live`), the rerun command after a go-live halt (`OLD_URL_CHECK_FAILED`), and the post-launch check for every blueprint. After a passing live check or a go-live carrying the map, the operator submits the old URLs from the inventory path to Search Console as a temporary sitemap.
