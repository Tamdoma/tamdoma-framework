# How [10]'s diff vs prior run resolves the prior pack

[10]'s diff-vs-prior-run subroutine reads the prior canonical pack from:

```text
.spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/
```

This path is set by [14]'s promote-deliverable subroutine. The deliverables tree is the state store. There is no parallel registry, no prior_run key in manifest, no separate run-history file. The diff never opens `.spec/workspaces/...`.

If a prior pack exists but is incomplete (missing one of the required artifacts), the diff hard-fails with a structured reason naming the missing artifact. Repair the prior pack manually; this is rare.

If no prior pack exists, the diff returns a baseline sentinel. The renderer checks `baseline: true` and emits the explicit first-run notice instead of rendering deltas.
