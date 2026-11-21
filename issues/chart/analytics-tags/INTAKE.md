# Intake: analytics-tags

## Scope

Handed chart of the session (signposts Taken 1, original in issues/chart/verify-red-tests/forks/signposts.md): #745, #786. Destination and grouping are written by fresh A after its map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#745
- GitHub: Tamdoma/tamdoma-framework#786
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#745

# arch-create-analytics-config specifies storefront ecommerce dataLayer events (view_item, add_to_cart, search, filter...) but no dev-build-astro route builds them and no gate checks them, so an ecommerce site passes every phase pushing only page_view and cta_click

Source: Tamdoma/tamdoma-framework#745
URL: https://github.com/Tamdoma/tamdoma-framework/issues/745

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On Korvat (ecommerce-website blueprint, headless Astro storefront with Shopify checkout), the analytics-config deliverable `client-side-tracking.md` lists 12 storefront events for the Astro site (page_view, view_item_list, select_item, view_item, add_to_cart, search, filter_apply, sort_apply, pagination_click, phone_call, email_click, review_submit), with item fields, list ids and firing rules (for example add_to_cart only after the Storefront Cart API confirms the line).

After the site was built through development-page-assembly (195 pages, finalize post-build gates, consent-lifecycle, analytics-id-presence and script-execution all ok), the built site pushes only `page_view` and `cta_click` (`website/src/components/Analytics.astro`). None of the ecommerce events exist in the code, and no phase or gate reported it. It was found by accident on 2026-11-19 while reviewing a cart runtime log.

## Location

- Spec producer: `.claude/skills/arch-create-analytics-config/` (`subroutines/output/write-deliverables.md`, Step 6 implementation-guide.md, and the client-side-tracking.md deliverable).
- Builder: `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` (lines ~250-253, `custom_events` carries only `cta_click` on `[data-track-cta]`) and `subroutines/analytics/gtm.md` (page_view and delegated custom events only).
- Blueprint `ecommerce-website`: the remaining analytics phases are `analytics-apply-preflight` and `analytics-apply-execute` (arch-create-analytics-config, GTM/GA4 cloud configuration), which do not write site code.

## Reproduction

1. Run the ecommerce-website blueprint through analytics-config and the development phases.
2. Read the generated `client-side-tracking.md` "DataLayer Events Required" table.
3. `grep -rn "view_item\|add_to_cart\|select_item" website/src` on the built site returns nothing; `grep -rn "dataLayer.push" website/src` shows only page_view and cta_click.

Seen once (Korvat). Other ecommerce builds not checked.

## Expected behavior

Every storefront event the analytics-config spec marks as an Astro-storefront event is either built by a development route or listed as an explicit open item, and a gate fails when a specified storefront event has no push in the built site.

## Urgency

High for ecommerce sites: GA4 shows traffic but no product views, cart adds, searches or list clicks, so the client gets no shopping data, and nothing flags it before go-live. Workaround on Korvat: an operator-approved apply-change dev-build-astro job built the events by hand from the spec (D90, 2026-11-19).

## Suspected cause

Supported hypothesis (agent view): the analytics spec and the build are disconnected for event-level tracking. `arch-create-analytics-config` writes the full ecommerce event contract into client-side-tracking.md and implementation-guide.md, but dev-build-astro's analytics subroutines only consume the config's `custom_events` selector list (cta_click), and no step maps the spec's event table to code. The contributing condition is that the post-build analytics gates (consent-lifecycle, analytics-id-presence, script-execution) check that tags load under consent, not that specified events are pushed, so the gap passes every gate.

Files read: `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`, `gtm.md`, `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`, `.spec/schema.md` (remaining phases), Korvat `client-side-tracking.md`. These are the consumer's installed framework copies, not the framework source.

Not inspected: whether another skill or extension (for example a Shopify extension) is meant to own storefront events; the gate scripts' source.

Related reports: Tamdoma/tamdoma-framework#112 (closed not planned: begin_checkout undercount on Astro + Shopify; closing note says the framework has no Shopify storefront code and points to a future Shopify extension chart; this report is about the framework's own analytics spec having no builder or gate, not about Shopify code). Searched Tamdoma/tamdoma-framework, states all, queries "dataLayer ecommerce events", "client-side-tracking", "add_to_cart view_item", limit 8, and the filing account's reports since 2026-11-17.

## Source: Tamdoma/tamdoma-framework#786

# dev-build-astro GTM install loads gtm.js in the head on page load; an A/B on one site measured ~1.2 s worse mobile LCP and 7 s Lighthouse spikes from it

Source: Tamdoma/tamdoma-framework#786
URL: https://github.com/Tamdoma/tamdoma-framework/issues/786

Origin repo: MDConsultingNY/new-beauty-company-aesthetics-academy

Unverified intake.

## Observation

After the technical SEO fixes, mobile lab LCP on a 14-page Astro site still ranged 2.8 to 9 s on pages built from one template. Lighthouse `unused-javascript` on every slow page listed only GTM-loaded files: `googletagmanager.com/gtag/js` (82 KB), `gtm.js` (69 KB), `connect.facebook.net/.../fbevents.js` (38 KB) and the pixel config (30 KB). All tags in the container already fired on Window Loaded.

A/B on Cloudflare Pages, same commit, 4 fresh cache-busted PSI mobile runs each:

| Page | GTM snippet in head | No GTM |
|------|---------------------|--------|
| /about/ | 7.5, 3.1, 3.1, 2.8 s | 1.7, 1.7, 1.7, 1.7 s |
| /resources/<article>/ | 2.8, 2.9, 2.8, 2.8 s | 1.5, 1.7, 1.7, 1.7 s |

Loading GTM 1.5 s after window load or on the first scroll, tap or key press (and immediately on /thank-you/) brought most pages to 1.5-1.7 s, and GA4, Facebook pixel and CallRail still fired. The same deferral was applied on another consumer earlier (Maintenance Bar), so this is a repeated hand fix.

## Location

`.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` (head snippet, "loads container asynchronously", ~line 164), as rendered into `src/layouts/BaseLayout.astro`.

## Reproduction

1. Build a site with the GTM subroutine and a container with GA4 plus Facebook pixel.
2. Run PSI mobile on several pages with a cache-busting query (PSI returns cached results for repeated identical URLs).
3. Compare with the same build without the GTM snippet.

## Expected behavior

Not provided by the reporter as a decision. The measured alternative is a deferred loader with an immediate path for conversion pages.

## Urgency

Every site built from the kit pays the cost on mobile LCP. Trade-off of deferral: visitors who leave within ~1.5 s without interacting are not counted. Workaround: patch BaseLayout by hand per site.

## Suspected cause

Agent view: `async` keeps gtm.js off the parser but it still downloads and executes during load, and its tags (gtag, pixel) compete with the hero image under Lighthouse throttling. Evidence is one site's A/B plus a second site's similar result.
Files read: `dev-build-astro/subroutines/analytics/gtm.md`, the site's `BaseLayout.astro`, PSI `unused-javascript` and `lcp-breakdown-insight` items.
Not inspected: GTM server-side or Google tag gateway options; effect on Consent Mode defaults.
Related reports: Tamdoma/tamdoma-framework#679 (pagespeed collect drops LCP details, closed, different). Searched Tamdoma/tamdoma-framework, all states, "GTM delay", "gtm.js LCP", limit 6.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

## Agent findings

- Pending fresh A map. No seed holds an `## Operator decision` heading (checked 2026-11-21 after the pull at 02:28:13Z). Needs rows: none of N1 to N10 names this chart; a paid re-record would draw on N1.
