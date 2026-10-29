# Slot B final correction check

2026-10-28. Reviewed final-shape.md and its corrected drafts. Fresh source checks were at HEAD `7ed70ac92`. Evidence below is tier `better-than-training`, repository source and the named draft sections, inspected on 2026-10-28. No tests or draft edits were performed.

## Verdict per correction

1. **QA draws:** none.
2. **Anchor capture:** none on the ID-field removal, unchanged capture adapter and existing measurement-hash invalidation. The all-hidden and browser-proof dissents remain explicitly recorded in the design; this correction does not resolve those disagreements, and I add no new argument here.
3. **Reader-focused copy:** none. The retained methodology allowance, about-page coverage, retained research_method input and instruction-only proof scope are consistent.
4. **Copy repair limit:** none.
5. **Content pruning:** R1. The input validation, regenerated-brief allowance, rejection handling and early stale-evidence filtering otherwise close the earlier findings.
6. **Contact profiles:** R2. Field-name uniqueness, peer reservation, error wrapping and the explicit shared-checker compatibility choice otherwise close the earlier findings.

## Remaining disagreements

### R1 · Pending-page membership is still left to the implementer and is not stable after finalize

Correction 5 says prep and finalize use one keep-set, including accepted pending new-page slugs. The corrected design nevertheless leaves open whether those slugs are in the sitemap at finalize time, while retaining `slugOrder` without extras. Criterion 7 requires the new page in the weave manifest “either way.” Those instructions do not specify how a non-sitemap accepted page enters that sitemap-only ordering. `ISSUE.md` also still promises that finalize lists only sitemap pages.

There is a lifecycle consequence beyond ordering. Finalize changes a successfully written new-page idea from pending to applied. If that page is absent from the sitemap, it then belongs to neither member of the next run's keep-set. The next prep can delete it. The unchanged renderer also rejects a markdown page outside the sitemap as CONTENT_ORPHANED.

Evidence: `write-satellite-content/scripts/finalize-network.ts:193-197` derives ordering from the sitemap and appends extras today; its `resolveCycleSite` returns an applied outcome for evidenced page ideas (`:305`), which main commits through setIdeaOutcome (`:474`). `prepare-briefs.ts:452-454` explicitly supports new-page briefs through fallbackFields, so this is not answered merely by assuming all accepted slugs already have sitemap entries. `dev-render-satellite/scripts/site-dist.ts`, collectSources, rejects routes absent from its sitemap. The corrected content-prune-replan design explicitly leaves sitemap membership open.

Close the question before handoff: establish and record the existing stage that puts every accepted new page into the authoritative sitemap before successful finalize, or explicitly own the missing publication step. Criterion 7 must cover membership surviving the transition to applied and the next prep/finalize run. A shared helper alone does not supply that persistence. Do not silently allow non-sitemap manifest pages while keeping the renderer's orphan rule unchanged.

### R2 · Redesign does not currently move a pinned site to the new renderer

Correction 6 explicitly chooses the new shared checker for all packages, with old frozen builds retained. That choice is clear. The corrected brief then promises that redesigning an older package to its profile “moves it to the new renderer,” but the design does not own the necessary pin-selection behavior.

Current design-prep adds an existing site to renderer-upgrade.json only when its recorded renderer is below PACKAGE_MIN_RENDERER, currently 1.12.0. A redesigned site pinned to 1.12.1 is therefore not selected for upgrade. A new split-name/no-message package can pass the new shared checker but still be built through the old bundle that requires name/email/message. Raising only RENDERER_VERSION for fresh sites does not fix this path.

Evidence: `design-satellite-homepage/scripts/design-prep.ts:643-658` filters upgradeSiteIds by versionLt(record.renderer_version, PACKAGE_MIN_RENDERER), even for designed sites. `dev-render-satellite/scripts/render-sites.ts:81-84` declares current/latest and package minimum separately; its renderer resolution at `:184-206` preserves recorded pins unless an explicit upgrade covers the site. Frozen 1.12.1 embeds the old field validator. The corrected contact brief criterion 7 claims the transition, while its design only specifies the shared checker and new bundle.

Explicitly include the existing redesign/upgrade producer and define which redesigned pinned sites receive the new contract version. Keep untouched pinned sites on their frozen bundle. Add the consequential case: redesign a site already pinned to 1.12.1 into a valid split-name/no-message profile, then build through the selected new renderer successfully. This is the transition the correction promises, not a request to migrate all existing networks.
