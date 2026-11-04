# Brief: pinned-package-check

## What

`check-site-design.ts` (the satellite site-package save check) resolves the site's renderer version the way the build does (`resolveRendererVersion` with the network's `00-network/renderer-upgrade.json`, then the site's build record, then `RENDERER_VERSION`) and, beside every check it runs today, runs that version's frozen bundle in `prepare` mode on a byte copy of the site root. A refusal by the pinned bundle fails the save check with the bundle's message, the version and where the version came from. The real site root is never written. Resolution failures print a violation naming the source and the failure. (B)

## Why

Network ayang-pbn-2026-q4 is pinned to renderer 1.12.0. After #469 its contact templates were changed to per-profile fields; `check-site-design.ts` passed all ten sites against the live 1.15.0 rules, then network-build halted on the first site with `SITE_PACKAGE_CONTACT_FORM: templates/contact.html: missing field email` from the frozen 1.12.0 validator, and six sites would halt the same way (Tamdoma/tamdoma-framework#546). The save check is version-blind, so any rule that changed between versions can pass the save and fail the build.

## Done-criteria

1. A site pinned to 1.12.0 by the network upgrade file, whose contact template matches its drawn profile but not the 1.12.0 name/email/message set (the fixture homepage-chain site-1, profile `split_message`), fails naming `SITE_PACKAGE_CONTACT_FORM`, version 1.12.0 and the upgrade file as its source; the same package resolving to 1.15.0 passes. (C)
2. A site pinned to 1.12.0 whose package satisfies both rule sets (staged sitemap `field_profile` `minimal`, template fields name/email/message) passes, and the real site root (tokens, previews, build record, dist) is byte-identical before and after the check.
3. A site with no upgrade entry and no build record resolves `RENDERER_VERSION`, runs that frozen bundle and passes when its package is valid; a site listed in the upgrade file resolves the file's version while an unlisted site of the same network does not.
4. A malformed upgrade file or build record fails with one violation line naming the source path and the failure, with the version when available and "unresolved" otherwise; a resolved version below the minimum package renderer, from the upgrade file or the build record, fails with SITE_PACKAGE_VERSION_UNSUPPORTED naming version and source before any bundle runs; an untested runtime halt maps to one violation line through the same halt-to-violation function. None falls back to live-only judgment. (B,C)
5. Every check that fails a package today still fails it.
