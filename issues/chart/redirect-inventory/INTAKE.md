# Intake: redirect-inventory

## Scope
The redirect-continuity inventory builds from a real crawl of a static site: it reads a crawl CSV with a BOM, keeps only HTML pages and PDFs with a visible count of excluded rows, handles URL fragments, and crawls with a chosen approved profile, proven on one real crawl.

Grouping approved by operator 2026-10-15 ("1a | 2a |", new-seed round).

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): no new seed. Stays its own chart and shares one real Screaming Frog crawl as proof with seo-crawl-exports, with no folder merge (2a).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#267
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#267
# redirect-continuity inventory script fails on a real static-site crawl (BOM, asset query duplicates, menu-only pages)

Source: Tamdoma/tamdoma-framework#267
URL: https://github.com/Tamdoma/tamdoma-framework/issues/267

Unverified intake.

## Observation
The redirect-continuity inventory step (`test-audit-technical-seo` `prep/redirect-inventory`, `scripts/build-redirect-inventory.ts`) cannot produce an inventory for a real static site.

1. Screaming Frog CSV exports start with a UTF-8 BOM, so `parseCsv` cannot find the "Address" column. This was patched locally to skip a leading BOM, and the fixtures pass 26/26.
2. The script projects every 200 row of every content type: 49 HTML, 2 PDF and 84 images/CSS/JS/video. The old site's stylesheets are crawled under two `?v=` cache-busting query strings (`/stylesheet/style.css?v=5-17-2026` and `?v=8-14-2025`), which collapse to one path. That trips the hard "duplicate normalized 200 sources" error, so the run fails.
3. The script always pulls with the default crawl profile and has no `--config` passthrough. Pages linked only from a jQuery-loaded `Header.html` (`/home`, `/monthly-specials`) are missed. The js-rendered profile finds them, but its crawl contains `https://modernmedicalfl.com/store#!/~/cart`, which `normalizedSource` rejects for having a fragment.

## Location
Consumer modern-medical-aesthetics. Crawl of https://modernmedicalfl.com/ on 2026-10-15 via `bun run integration seo-spider pull`. Execution log: `.spec/workspaces/website/logs/testing/test-audit-technical-seo/2026-10-15-redirect-inventory-crawl.md`. Crawls: `2026.10.15.04.24.29`, `2026.10.15.04.27.25` (js-rendered), `2026.10.15.04.32.49`.

## Reproduction
Run `bun .claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts --target-url https://modernmedicalfl.com/ --output <existing_url_inventory_path>` against the site above. It happens on every run.

## Expected behavior
The inventory is limited to `text/html` and `application/pdf` rows, offers a crawl-profile option (js-rendered), and strips fragments. Here that would produce about 51 pages and 2 PDFs.

## Urgency
The redirect-continuity extension is blocked before launch. The workaround is to write `public/_redirects` outside the extension, which loses the coverage verification.

## Source: operator 2026-10-15 new seeds
Let's also do the consulting for the new issues that just came in. Map them out and consult with slot B and C so we can resolve those as well.

Grouping answer: "1a | 2a |" (#260 into blueprint-walk, #261 and #262 into walk-resume, #265 into check-accuracy, new charts emdash-speed for #263 and #264, video-range for #266 and redirect-inventory for #267; #268 checked with one fresh test run before closing).

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](../emdash-speed/slots/map-merged.md), [map-A](../emdash-speed/slots/map-A.md), [map-B](../emdash-speed/slots/map-B.md), [map-C](../emdash-speed/slots/map-C.md), rebuttals [B](../emdash-speed/slots/map-rebuttal-B.md) and [C](../emdash-speed/slots/map-rebuttal-C.md).
- #267 (A,B,C): see [crawl input](forks/crawl-input.md).
- Missing menu pages in one crawl is a reported observation. No profile proves complete coverage (B).
- Proof before handoff: one real crawl of a static site under the approved profile, and the inventory built from it (A,B).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- Shared proof (A,B): one real crawl under the approved profile proves both this chart and seo-crawl-exports. It needs the Screaming Frog licence and approved crawl profile on this machine.
