# Slot B final-shape check

Q1: holds.

Q2: brief line 8 needs these corrections. These are separate from the recorded rollout dissent.

**F1 — Partial materialization is unspecified.** “Once every site's sitemap exists” and “before any sitemap exists” leave the intermediate state undefined. `network-plan.ts:1128` stages sitemaps per site, and `site-draws.ts:622-624` already permits absent sitemap files in its collision scan. State the check result when some configured sites have sitemaps and others do not. Keep the pre-draw behavior for absent files, compare available sites against their preview projections, and identify which sites remain unmaterialized. Do not silently claim complete disk parity.

**F2 — Raw disk pages and preview pages are not the same set during updates.** `dilutor-contract.ts:83-90` hashes only `site.sitemap.pages`. `site-draws.ts:670-679` gives unaffected peers no sitemap, while `:886-893` separates drawn pages from appended pages. `network-plan.ts:979` persists drawn plus appended pages together. Consequently the proposed unconditional disk-versus-preview comparison can reject legitimate ASCII-only update networks. Define the shared projection and its supported lifecycle before implementation. It must distinguish drawn pages, appended pages and unaffected peers, preserving the existing fit-binding meaning rather than expanding it incidentally. This is not resolved by sharing the loader alone.

**F3 — Existing early return can suppress the promised diagnostics.** `dilutor-fit.ts:193-201` checks the frozen binding against preview and returns immediately on a stale axis. An old frozen page hash can therefore exit before the new disk comparison names differing sites/slugs. Require page-divergence diagnostics before returning for the pages axis, while retaining the existing frozen config/citations/pages validation. Merely appending a disk check after that return does not satisfy line 8.

Code paths above are under `.claude/skills/`: `network-plan.ts` and `dilutor-contract.ts` in `arch-plan-satellite-network/scripts/`, `site-draws.ts` in `_shared/scripts/`, and `dilutor-fit.ts` in `arch-discover-providers/scripts/`.

No tests or paid runs performed.
