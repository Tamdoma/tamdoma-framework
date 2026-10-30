# Brief: package-era-gates

## What

`network-photo-gate` completes on a site that resolves to a package renderer (at or above `PACKAGE_MIN_RENDERER`) but has no site-design package yet: it creates the drop folders and request, validates placements and writes `photos.json` without rendering that site. Pooled sites and package sites that already have a package keep today's prepare, preview and favicon outputs. Favicon catalog planning never selects package-era sites, at photo-gate or at build. `network-build` runs the legacy homepage-design binding pre-pass only for sites whose resolved renderer is below `PACKAGE_MIN_RENDERER`.

## Why

#480: the blueprint runs photo-gate before homepage-design, and photo-gate rendered every site before reading the reply, so every fresh 1.12+ network halted `SITE_PACKAGE_MISSING` on every reply. Design reads `photos.json`, so the phase stays before design. #489: a package site that still held a legacy `05-design-system/homepage-design/` folder halted network-build `DESIGN_BINDING_UNRESOLVED` on bindings its renderer never reads. Both are legacy prerequisites the 1.12 package cutover left live.

## Done-criteria

1. On a fresh network whose sites resolve the current renderer and hold no package, `photo-gate.ts` with no reply ends `awaiting_reply` with every drop folder and `photo-request.md` written, and `--reply skip`, `--reply done --placements <file>` (a hero, a section-background and an inline placement) and `--reply keep` each complete with a validated `photos.json`; on the base the same network halts `SITE_PACKAGE_MISSING`.
2. In one network mixing a pooled site, a package site with a package and a package-era site without one, photo-gate writes frozen previews and catalog favicon outputs for the pooled site, package previews and `06-images/favicon.png` for the package site, and no preview, token, favicon or variant-assignment output for the package-less site.
3. When package-era sites without a package outnumber the free catalog marks, neither photo-gate nor network-build halts in favicon planning, and no catalog favicon is assigned to a package-era site.
4. network-build over a package site carrying a legacy homepage-design folder whose bindings no longer resolve builds that site and writes no `homepage-design/binding-repair.json`; on the base it halts `DESIGN_BINDING_UNRESOLVED`. A pooled site with unresolvable homepage-design bindings still halts `DESIGN_BINDING_UNRESOLVED`, and one below `DESIGN_MIN_RENDERER` still halts `DESIGN_VERSION_UNSUPPORTED`.
