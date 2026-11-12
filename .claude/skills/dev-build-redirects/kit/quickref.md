---
version: "1.0.0"
skill: dev-build-redirects
---

# Build Redirects Quick Reference

1. `phases/propose-map` normalizes authored YAML once into canonical `mapping-decisions.json`, then classifies every crawled `200` URL from assembled routes plus those decisions.
2. Every `redirect`, `merged`, `external`, and `excluded` entry carries a reason; `phases/review-and-freeze` reads the `fan_in`/`live_routes` view for exclusion judgment, is the only approved-map writer, and halts until unresolved count is zero.
3. `phases/emit-map` is the only `public/_redirects` writer and never runs a build.
4. `test-verify` independently checks the rebuilt `dist/_redirects`; do not import emitter generation code there.
