# Disavow Rules Rejected

Retrieval date for web sources: 2026-05-03.

## Rejected Inclusion Rules

### Rule: per-url-on-isolated-page

- Rule ID: `per-url-on-isolated-page`
- Adoption status: rejected
- Proposed behavior: emit a bare URL line when a single suspicious backlink appears on an otherwise trusted referring domain.
- Verdict: rejected from runtime adoption for this issue.
- Reason: Google Search Console documents that URL lines are valid upload syntax, but no direct GSC criterion was found that defines this isolated-page decision rule. The issue plan required this rule to be adopted only if direct GSC support was found.
- Runtime effect: `rules-adopted.yaml` sets `per_url_on_isolated_page.adopted: false`; no source-breakdown field is emitted for this rule.

### Rule: broad-third-party-label-disavow

- Rule ID: `broad-third-party-label-disavow`
- Adoption status: rejected
- Proposed behavior: disavow every link labeled toxic by a third-party checker.
- Verdict: rejected.
- Reason: GSC's official guidance frames disavow as a narrow advanced action. Ahrefs' 2024 disavow experiment and later removal guidance both support analyst caution rather than broad automated upload.

### Rule: all-low-quality-domain-disavow

- Rule ID: `all-low-quality-domain-disavow`
- Adoption status: rejected.
- Proposed behavior: disavow any low-quality-looking domain without corroboration.
- Verdict: rejected.
- Reason: GSC requires high confidence that links are artificial or low quality and are causing, or likely to cause, a manual action. [11] requires a tier, critical link-grade, or corroborated topicality path instead.

### Rule: tld-collapse-gsc-compatible

- Rule ID: `tld-collapse-gsc-compatible`
- Adoption status: rejected.
- Proposed behavior: treat TLD-level entries as ordinary GSC-documented upload syntax.
- Verdict: rejected.
- Reason: Mueller's `domain:abc` token is pinned, but the official GSC help page does not document whole-TLD disavow. [11] may emit `disavow-tld-aggressive.txt`, but it remains reviewer-only.

## Rejected Source Classes

- SEO forum anecdotes without verifiable source data.
- Agency posts without disclosed method or example data.
- Any source that recommends routine disavow maintenance without manual-action or clear negative-SEO context.
