# Issue: disavow

disavow lines are sourced, correctly scoped and build from the prior uploaded list (#228)

- [disavow-evidence-scope](disavow-evidence-scope/brief.md): Toxicity tiering and the disavow build become one deterministic builder reading `kit/disavow-rules/rules-adopted.yaml` and `kit/toxicity-rules/` as its only rule definitions
- [prior-disavow-lookup](prior-disavow-lookup/brief.md): The cumulative disavow reads the prior list from one fixed per-site place, `seo/<site_slug>/disavow/`, derived from the identity-validated manifest location (sibling of `backlink-pulls/`), with no folder-name discovery
