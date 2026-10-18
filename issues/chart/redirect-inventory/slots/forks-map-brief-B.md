# Slot B: blind fork map, redirect-inventory (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/redirect-inventory/INTAKE.md` (#267). Open fork: `forks/crawl-input.md`. Fog: whether technical-audit-v1 renders JavaScript (`integrations/seo-spider/docs/spider-config.md:88`). Locks: `issues/chart/seo-crawl-evidence/CHART.md` lines 9-11. Related: `issues/chart/redirect-crawl-input/CHART.md`, `issues/chart/seo-crawl-exports/` (shares one real crawl as proof). Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md`. Repo at origin/main 481c0bf0f.

Systems lens: the inventory is a sensor for redirect coverage. What are its wrong inflows (asset rows, fragments, query variants, the mutable latest.json) and what makes its count wrong? Is the target (every 200 source) wrong?

Questions:
1. Q1 hashbang and fragments: strip all, or strip anchors and report hashbang routes? What does a server-side `_redirects` file do with a fragment (cite Cloudflare docs)?
2. Q2 crawl choice: profile passthrough to `seo-spider pull --config`, reading an existing run id, or both? Which keeps one source of truth with the approved-profile digest lock?
3. Fog: does technical-audit-v1 render JavaScript? Cite the profile file itself, not only the doc. If not, is another approved profile needed, and who approves it (operator-only)?
4. Content-type filter and query collisions: exact rule, and what the visible excluded count reports.
5. Which outside call proves the leaf (one real crawl needs the Screaming Frog licence on this machine)? Can it be run now, read-only against a public site, or is it held?
6. Leaf split and any wrong sensor or pitfall.

Cite path:line for every claim. Read-only. Write to `issues/chart/redirect-inventory/slots/forks-map-B.md`. Do not edit repo files. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
