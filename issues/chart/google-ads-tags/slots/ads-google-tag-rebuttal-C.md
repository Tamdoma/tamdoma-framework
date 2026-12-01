# Rebuttal: `ads-google-tag` final shape — Slot C

- **Item 4 (`contentDiff` active-config-tag count for `AW-<digits>`):** Counting only active `dest_aw` tags misses a foreign active `googtag` carrying the same `AW-<digits>` on the `readback-only` and `published-existing` paths. In `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts` `runApply` (`ours` → `contentDiff`), those two paths never enter `build()` where `DUPLICATE_GOOGLE_TAG` runs. For GA4, `contentDiff` counts every type in `CONFIG_TAG_LABEL` (`dest_ga`, `googtag`, `gaawc`), not `dest_ga` alone. Count active **`dest_aw` or `googtag`** matching the record's `AW-<digits>` in `contentDiff` so Items 3 and 4 match and `readback-only`/`published-existing` cannot silently accept a duplicate `googtag`.

No other disagreement; P7–P9 settle `all_pages`, create order, and duplicate gating cleanly.
