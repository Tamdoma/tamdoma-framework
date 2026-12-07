# Execution Plan: modernmedicalfl-com

Consumer artifact directory: `.spec/workspaces/website/user/technical-seo-fix/modernmedicalfl-com/`
Source pack: `.spec/shared/deliverables/seo/technical-seo-audit/modernmedicalfl-com/` (`remediation-plan.md`, `findings.json`, run_id 2026-10-18T11-03-29Z-d91f1b47).

## Decisions

| finding_id | decision | rationale |
| --- | --- | --- |
| SF-0002-inlinks | approve | Internal linking improvement on the dermaplaning page is Astro-safe copy work. |
| SF-0003-http-status | defer | The 404 sits on an external YouTube channel URL; removal needs the client's channel decision first. |
| SF-0004-site-overview | accept-as-is | Context inventory, no defect. |

## Approved entries

### SF-0002-inlinks — add the internal link to the dermaplaning page

- action: add a contextual inlink to `/contact` in the dermaplaning service copy
- expected_surface: `src/pages/services/dermaplaning-st-petersburg.md`
- affected_routes: `/services/dermaplaning-st-petersburg/`
- verification: the literal `href="/contact"` is present in the page source after application

### SF-0001-crawl-depth — surface the depth-2 page in the services index

- action: link the dermaplaning page from the services index so it no longer sits at depth 2
- expected_surface: `src/pages/services/index.md`
- affected_routes: `/services/`
- verification: the literal `dermaplaning-st-petersburg` is present in the services index source after application

## Deferred items

### SF-0003-http-status — external YouTube channel URL returns 404

- decision: deferred pending the client's channel decision
- follow-up: operator raises with the client; no code surface is touched by this consumption round
