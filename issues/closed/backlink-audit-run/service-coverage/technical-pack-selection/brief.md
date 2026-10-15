# Brief: technical-pack-selection

## What
Backlink setup selects the technical SEO pack by host identity read from a declared root field `provenance.target_host` in its `findings.json`; the technical writer contract declares that field first. A new selection script returns one match, asks the operator on several, takes the absence route on none, and `init-run-manifest.ts` records the selected path and the sha256 of the selected `findings.json` bytes. Analysis forwards it to service-page-coverage as `shared_pack_root`, and the coverage read refuses a pack whose bytes no longer match.

## Why
June coverage for Robert fell back to the sitemap because the backlink slug `robertbpayne.com` and the technical slug `robertbpayne-com` differ (`integrations/seo-spider/shared.ts:383`, `.claude/skills/test-audit-backlink-portfolio/libraries/url-normalisation.md:23`, `service-page-coverage.md:24`). Analysis dispatches coverage without a pack argument (`whole-skill-analysis.md:61`). Arimed's pack has no root `site`.

## Done-criteria
1. For a target whose host matches exactly one pack's recorded host, setup selects it and the manifest records its path and sha256, regardless of folder spelling.
2. Two matching packs ask the operator. No match takes the absence route.
3. A supplied pack that is missing, unparseable, for another site, or whose `findings.json` sha256 differs from the manifest on replay is refused with the reason.
4. A legacy pack without the provenance field is reported as legacy with a stated reason, never matched by spelling guesses.
