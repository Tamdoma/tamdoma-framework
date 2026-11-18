# Combination measurements (page-selection), 2026-11-15

Adds to slots/browser-read-measurements.md and slots/browser-read-merged.md.

- P28: existing DataForSEO `content-parsing` command (on_page/content_parsing/live), 8 competitor URLs from the browser test, `markdown_view: true`: $0.0012 total ($0.00015 per page), 21 s wall for all 8. 7 of 8 returned full markdown (4-21K characters) and 15-43 headings, including 4 pages that failed in the Haiku browser read (Mosquito Joe, BBB, Freedom Force x2; bot check or extension filter). Lawn Doctor (Cloudflare) returned nothing. No Google involved.
- For comparison, Haiku browser content read of 60 pages: $0.133, 274 s slowest of 3 parallel agents, 39 usable, outline capped at 900 characters.
- Search volume (P17, keywords_data google_ads search_volume live): $0.09 per office area for 16 keywords. A browser cannot give volume.
- business-info (business-facts fork): $0.0054 per office, gives GBP categories.
- DataForSEO organic SERP: poisoned, 0-4 of 8 vs real Google (browser-read-measurements.md).
- blepsis today: `CDP_PROFILE_DIR` (`scripts/cdp-core.mjs`, `resolveProfileDir`) sets the user-data-dir; default `<runtime>/browser-profile`. Repo /home/ivan/Work/infra/blepsis (Tamdoma/blepsis). Chrome on this machine: 157. Operator Chrome profiles live under ~/.config/google-chrome/<Profile N>; that Chrome is running.
