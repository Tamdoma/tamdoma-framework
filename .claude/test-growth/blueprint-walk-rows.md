# blueprint-walk-rows — test census reason

Areas touched: `.claude/hooks`.

The leaf adds the remaining seven blueprint rows to the blueprint-essentials walk as data rows: advertising-landing-page, client-pitch-presentation, journey-strategy-audit, backlink-portfolio-audit, data-led-pr-campaign, live-site-audit and technical-seo-audit. Each row is one `*.spec.ts` case file under `.claude/hooks/tests/blueprint-walk/` plus one small data folder under `.claude/hooks/tests/fixtures/blueprint-walk/` holding only a minimal sample input and tiny recorded producer outputs, reusing the committed `.claude/hooks/tests/fixtures/` recordings (`backlink-audit-spine`, `technical-seo-crawl`, `client-voice-spine` and others) through symlinks where they exist. `*.spec.*` files are outside the census, so no tracked count rises from the rows themselves; the only `.claude/hooks` growth is this reason file. Every case runs under 10 seconds.
