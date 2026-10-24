# Brief: network-build-audit-repairs

## What

Repair four network-build audit halts in `test-audit-satellite-network` so a satellite network built with shipped defaults, including a network already past planning whose config cannot change, passes the audit when its sites are sound:

- the content-overlap threshold placeholder resolves to a stated 0.3 default at the overlap gate instead of halting;
- the Lighthouse sample size acts as a minimum over home plus every page kind;
- pages the sitemap marks noindex skip only the Lighthouse seo floor;
- identity re-derivation uses the same effective site geography (city override, inherited region) as the writer.

## Why

Every network halts at network-build (#306, #307, #308, #309). The reporters' workarounds are hand edits to the network config, but the whole config is hashed at plan time and re-derived by the audit, so editing an in-flight config breaks identity binding. The fixes must live in code.

## Done-criteria

1. With `cross_site_content_overlap_threshold` set to `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`, per-site mode completes without `THRESHOLDS_NOT_CALIBRATED`. Network comparison then halts a near-copy pair whose content overlap is above 0.3 and passes a distinct pair. The comparison output shows threshold 0.3 and that the default policy supplied it. The shipped config schema default and both shipped example configs carry 0.3. An explicit numeric threshold is used as configured. A missing value and any other non-numeric value still halt.
2. A site with more page kinds than `lighthouse_sample_size_per_site` passes preflight. Its Lighthouse sample holds home plus one page of every kind, then extras up to the configured count, capped by the pages that exist. Every consumer of the sample sees the same list.
3. Replaying a recorded Lighthouse output whose seo score comes from the charting run (Lighthouse 12.8.2, seo 63 for a noindex page): a page the sitemap marks `noindex` that renders the robots noindex meta passes with seo 63, while its other floors still fail when below their floor. The same page without the sitemap flag fails the seo floor. A flagged page that does not render the noindex meta fails.
4. The audit's identity re-derivation matches the binding the writer recorded for a site that inherits its region from the network, a site with its own region, and a site whose `target_city` is overridden in `per_site_overrides`. A tampered binding still halts `IDENTITY_BINDING_MISMATCH`. The planner, the shared draws and the audit derive effective site geography from one rule.
5. Each of the four repairs shows its test failing on the base and passing after the change.
