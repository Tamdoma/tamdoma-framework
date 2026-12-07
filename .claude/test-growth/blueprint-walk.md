# blueprint-walk — test census reason

Areas touched: `.claude/hooks`.

The leaf adds the blueprint-essentials walk: one driver plus five blueprint row tests (local-business-website, national-brand-website, ecommerce-website, technical-seo-fix, satellite-network-v2) and their recorded fixture folders under `.claude/hooks/tests/blueprint-walk/` and `.claude/hooks/tests/fixtures/blueprint-walk/`. The rise is the walk itself; it replaces `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, whose package line and verify-on-demand entry are deleted in the same diff. The website rows share one row factory and one project fixture; the satellite row reuses the checked-in fixture-network recordings. Every case runs under 10 seconds.
