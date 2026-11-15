# Intake: menu-script

## Scope

Tamdoma/tamdoma-framework#623, split out by A at the mirrored-seeds-617-630 opening map (2026-11-13, autopilot; issues/chart/mirrored-seeds-617-630/slots/map-merged.md, Split adopted). The satellite renderer prints a fixed inline menu script into every site. Handed by the operator's 2026-11-13T20:29:43Z changed list. Destination and grouping: pending map by fresh A.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#623 (moved from issues/chart/mirrored-seeds-617-630/INTAKE.md, 2026-11-13)
- Operator: 2026-11-13T20:29:43Z, door t3k, changed list (form-delivery signposts `## Needs`, C1)

## Source: Tamdoma/tamdoma-framework#623

# Satellite renderer prints one byte-identical inline menu script on every page of every site: same 477-byte string on 172 built sites across 21 networks, not covered by #503

Source: Tamdoma/tamdoma-framework#623
URL: https://github.com/Tamdoma/tamdoma-framework/issues/623

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

Observed 2026-11-13 on network `new-beauty-st-johns-fl-2026-11` (blueprint `satellite-network-v2`, 15 sites, built with renderer 1.16.1), while the operator asked for a footprint review before approving the network at `network-human-gate`.

Every page of every site carries the same inline script directly after `<details class="site-menu">`. The `<script>…</script>` element is 477 bytes and byte-identical on 15/15 sites (one md5 across all home pages). It is on every page, for example 16 of 16 pages on site-1 and 15 of 15 on site-8. It starts:

```
<script>(function () {var menu = document.currentScript.previousElementSibling;if (!menu) return;document.addEventListener("keydown", function (event) {if (event.key !== "Escape" || !menu.open) return;menu.open = false;
```

The same string is not limited to one network. Counted over the built `site-N/07-build/dist/index.html` files of every satellite network on the reporter's machine: 172 sites in 21 networks, belonging to different clients, carry the identical script (same md5). 30 sites in 4 networks carry no inline script, and 10 sites carry other variants.

The rest of each site differs: layouts, fonts, photos and most class names are per site (550 distinct class names network-wide, 21 shared by all 15). The script is the longest exact string shared by every page.

## Location

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:250` `packageMenuHtml`, which appends the script as a fixed string literal (line 259 holds `var menu = document.currentScript.previousElementSibling;`). The same literal is present in release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5 (renderer 1.17.2).
- Built output: `seo/satellite-network/<network>/site-N/07-build/dist/**/index.html`.

## Reproduction

1. Build any site-design package site whose chrome uses the labelled site menu.
2. `grep -o '<script>[^<]*</script>' site-N/07-build/dist/index.html | md5sum` for every site.
3. The hash is the same on every site and every page.

Frequency: every site and page checked in this network, and 172 of 212 built sites across the networks counted.

## Expected behavior

No executable string that is identical on every page of every satellite site, across networks of different clients. For example the menu keeps working through native `<details>` with no script, or the behaviour ships in a form that is not one fixed inline literal.

## Urgency

One exact-match string ties every site in a network together and ties networks of different clients to each other, so finding one site's source is enough to match the others. The operator is holding approval of a 15-site network over footprint findings. Workaround: none inside the framework, because the string is renderer-owned and a dist edit makes the build stale.

## Suspected cause

Supported hypothesis: `packageMenuHtml` writes the script as a constant with no per-site input, and the function comment calls it "the sanctioned self-locating script", so every package render emits the same bytes. The #503 decision (chart `renderer-output-signatures`, pick 1a) removed renderer-only text and kept a named list of standard-shaped items unchanged (head order, `robots.txt`, loc-only sitemap, skip link, breadcrumbs, `text-role-*` carriers, token variable names, 16-hex asset hashes). The inline script is in neither the #503 observation list nor that kept list, so it was not judged there. No wider claim is made about the kept items: they are still present here on 15/15 sites (33 shared token names, identical `robots.txt` and sitemap format) by that recorded decision.
Whose view: agent, from the operator's footprint question.
Files read: `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` (lines 240-275, in the consumer checkout at release 07fdc535), built dist HTML of this network, `issues/chart/renderer-output-signatures/forks/output-signatures.md` at `tamdomasource/main`, body of #503. The cross-network count read only built `index.html` files of sibling consumer checkouts on the same machine, which are not the destination source.
Not inspected or would disprove: whether any shipped package relies on the script for a behaviour native `<details>` lacks beyond Escape-close and focus-leave-close; whether a search engine uses inline script text for site clustering (not measured, an assumption); the 4 networks without the script were not checked for renderer version.
Related reports: Tamdoma/tamdoma-framework#503 (closed, delivered by package-output-signatures: same family, renderer-owned shared output; its list does not include the inline script), #471 (closed: hard-coded menu toggle markup), #500 (closed: only a collapsed details menu). Searched Tamdoma/tamdoma-framework, all states, limit 5-6: "inline script identical", "fingerprint", "satellite footprint", "footprint network", "class names shared"; plus the reporter's own reports created since 2026-11-11 (limit 40).
