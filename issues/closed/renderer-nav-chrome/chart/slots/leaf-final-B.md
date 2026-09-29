### F9. The new chrome plan is outside build freshness.
Site-nav criterion 3 now stores renderer inputs in `03-ia/chrome-plan.json`. `.claude/skills/_shared/libraries/build-record.ts:75-86` hashes only `sitemap.json` under `03-ia`. Its freshness comparison at `:149-152` cannot detect a changed chrome plan. The new input needs the same binding added for chrome copy.
Add to site-nav criterion 3: “Bind `03-ia/chrome-plan.json` bytes into build freshness for the new renderer. Preserve validation of existing recorded builds. Test that changing only the chrome plan makes the build stale.”
Add to site-nav owned surfaces: “`_shared/libraries/build-record.ts` and its schema: chrome plan freshness.”

### F10. The new chrome repair cannot reach its worker.
Chrome-copy criterion 4 now emits repair kind `chrome`. `.claude/workspaces/seo/blueprints/satellite-network-v2.md:36-40` dispatches content repairs to `write-satellite-batch`. Its `SKILL.md:31-34` has no chrome mapping. `.claude/skills/_shared/scripts/inject-context.ts:163-166` rejects such a repair before the agent runs. The worker's `SKILL.md:62` also treats every unit except `dilutor_choice` as a page body. That worker is absent from the owned surfaces.
Add to chrome-copy design: “Own `write-satellite-batch/SKILL.md`. Register the chrome repair subroutine in `batch.repairs`. Handle chrome repairs separately from page-body writing and assembly. The repair writes only the named site's `04-content/chrome.json`.”
Add to chrome-copy criterion 8: “Pass a generated chrome repair handoff through the real worker context injector. Apply the canned repair to `chrome.json` and rerun verification. Assert that no page body changes.”
