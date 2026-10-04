# Slot A: leftover owners (Q24-Q26)

2026-10-04, HEAD 89714d0ae.

## Q24 r0-substrate-verify

Evidence:
- E1 One real run: tamdoma website, handoff `.spec/workspaces/strategy/orchestrator/handoffs/2026-07-07T11-20-00Z__r0-substrate-verify.json`, log `.spec/workspaces/strategy/logs/test/test-verify/2026-07-07-r0-substrate-verify.md`. `chosen_plan: ["verify/substrate-coverage (local-planned)"]`, rationale "No bespoke substrate-coverage subroutine exists (by blueprint design) ... modeled on the content-extraction-coverage pattern". It ran five checks: A slot coverage (16 method slots, `r0-intel-method/input-distillation.md`), B provenance (sampled claims located in cited source), C measured-data integrity (figures match `keywords.md`), D labeling discipline (VOC vs inference), E fork-seed consumption. Good work, invented each run.
- E2 Other handoffs with this phase are copies of a reference pack (`reference-packs/journey-strategy-audit/7r-audit/...`), not runs.
- E3 Today the phase gets test-verify `default` (render, image, meta, nav coverage): website checks on a strategy document. Under 5a it is refused.
- E4 Precedent: the same blueprint's report gate uses a real subroutine, `verify/report-coverage` (2.5K, route `report-coverage`, commit 4fd3bf7c5). `test-audit-journey-strategy/SKILL.md:262` says test-verify "remains untouched for `substrate-coverage` and `report-coverage`", which report-coverage already broke.

Options:
- 24a Write `verify/substrate-coverage` from the five checks in E1 and add route `substrate-coverage` to test-verify. The phase names it. Recommended: the R0 gate is a checkpoint the operator approves, so its checks should be the same every run. The content exists in the E1 log. Fix `journey-strategy-audit.md:188` and `SKILL.md:262`.
- 24b Allow a route with no entries, meaning "plan locally from the objective". New route kind, contradicts "a route is delivered and run exactly" (20a answer), and the gate's checks keep changing per run.
- 24c Point it at an existing route. None checks a strategy document.

## Q25 fixture-evidence-review

- E5 Inserted checkpoint phase, test-verify, no inputs, no route (`fixture-extension-proof/extension.yaml:16-18`). The fixture is verified statically by `framework:verify`, never run on real content.
- 25a `route: fixture-final`, the same route the capture phase uses. Recommended: smallest change, the fixture claims only "inserted phases with routes" (23a), and no new route is added for a test.
- 25b A new fixture-only route. More parts for no proof gain.

## Q26 Analytics site component

Evidence:
- E6 D&R page-assembly-prep (`.../logs/development/dev-build-astro/2026-09-10-dr-maintenance-page-assembly-prep.md:16-28,171-233`): `chosen_plan: ["analytics/apply-config", "prep/compute-batch-assignments"]`, run after layouts "because Analytics.astro" mounts in BaseLayout. apply-config dispatched `analytics/consent-lifecycle` then `analytics/gtm`. Result in `website/src/components/Analytics.astro`. The handoff predates the slim contract, so it named the work with the old field.
- E7 Route `analytics: [analytics/apply-config]` (`dev-build-astro/SKILL.md:362-363`) delivers 13.2K. apply-config invokes consent-lifecycle (8.2K) and gtm (17.3K) or ga4-direct (11.6K) (`apply-config.md:176-204`), none delivered. Same class as the media step in data-extraction-finalize (component-build split M3).
- E8 The blueprint's analytics-apply phases run arch-create-analytics-config `preflight`/`execute` (provider API, `SKILL.md:169-172`). They never touch the site.

Options:
- 26a Add `analytics/apply-config`, `analytics/consent-lifecycle`, `analytics/gtm`, `analytics/ga4-direct` to the page-assembly-prep route after layouts (9a single-writer phase, edits BaseLayout). The standalone `analytics` route gets the same four for Direct repairs. About +50K to page-assembly-prep (was ~39K plus gate libraries). Recommended: matches the one real run and 9a's rule.
- 26b A new blueprint phase on route `analytics` after page-assembly-prep. One more fork and checkpoint for a 50K job that edits the same layout file.
- 26c Leave it unowned. Page batches or the operator improvise it, as D&R did.

Pitfall R1: 26a delivers both gtm and ga4-direct, and only one runs (by `container.type`). 11-17K of unused text per run, accepted to keep routes static.
Pitfall R2: analytics-config runs before page assembly in local-business-website (phase 25 vs assembly). Check every blueprint with page-assembly-prep has an analytics-config phase earlier, or apply-config halts on a missing `analytics_config_path`.

## Missing forks

None.
