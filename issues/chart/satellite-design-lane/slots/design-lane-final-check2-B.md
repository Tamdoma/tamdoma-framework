# Final-shape check 2, Slot B

## F4a. Chrome migration cannot depend only on upgrade-intent membership

**Input/state:** a never-built site completed content under the older framework, so chrome.json has valid roots-shape labels but no nav_routes. The framework is updated before its first build, and design-prep admits its first package design. There is no build record.

**Wrong result:** shape 2 deliberately omits this site from renderer-upgrade.json, while retaining chrome migration only for listed sites. The site resolves to RENDERER_VERSION but its chrome remains roots-shape. The package save check then refuses missing nav_routes. Correct default version resolution does not migrate existing content.

**Evidence:** `design-prep.ts`, `isUnbuilt` and the package-create classification, admit this state. `render-sites.ts`, `resolveRendererVersion`, defaults a site without a build record to RENDERER_VERSION. `site-dist.ts`, `loadSiteInputs`, parses package chrome with the routes rule; `chrome-copy.ts`, `parseChromeJson`, rejects missing nav_routes. Inspected 2026-10-27.

**Correction:** keep the narrowed intent list, but determine migration eligibility separately: an admitted new/package-design site whose effective renderer requires routes and whose existing chrome is valid roots-shape needs the same deterministic migration, including when it requires no upgrade-intent entry. Prove this case without inventing a build record or rerunning content phases.
