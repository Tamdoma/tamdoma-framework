# Rebuttal, slot B: technical-seo-loop merged map

Disagreements only. Tiers: `read` = I read or ran it. `agent` = a Haiku reader quoted it, not re-checked. `K` = `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js`.

## R1. F3 O2 (mine): I withdraw the new walker
- Fact: `K:128-172` already has `jsonLdNodes`, `parseJsonLd` and `collectObjects`, and `collectObjects` already walks arrays and nested objects (read). The merge's cost line on O2 is right.
- Consequence: a script in `test-verify/scripts/` would copy about 40 lines that exist.

## R2. F3 O1 (C): the checker cannot be called as it stands
- Fact: `K` has no exports and runs at load. `K:566-583` ends in `process.exit(verifySchemaConformance(parsed.schemaRecommendationsPath || '', dist.distRoot))`, and every finding path goes through `readPlan` (`K:38`, `K:464`) (read). There is no route filter, it inspects every route in dist (`readRouteRecords`, `K:311`).
- Consequence: O1 needs two new switches in a 586-line CLI: run without a plan, and limit to named routes. "Bound build mode unchanged" then rests on a flag that changes which checks run. An audited existing site has no `schema-recommendations.md`, so the no-plan path is the only one the fix flow uses.
- What I hold instead: move the three functions (R1) into `_shared/libraries/meta-slice`, which `K:9` already imports and which already reads built HTML. `K` imports them back. The required-property check is then a small script with one job, taking routes and the yaml. One walker, no mode flag.

## R3. F4 paid recording, A's "none"
- Fact: no recording holds a pagespeed finding. Zero `"category": "pagespeed"` in all recorded `findings.json` (agent). `lifecycle-rules.md`, section "Grant reuse and paid sessions": a fresh paid run is needed "when no recorded green on the current model-facing inputs covers the property and the change can reach it" (read).
- Fact: the same kind of change shipped with no recording once. `lcp_diagnosis` was passed through as "expected, unproven benefit" (`issues/chart/site-output-signal/forks/pagespeed-lcp-diagnosis.md:21`, agent), and #929 is the model ignoring it.
- Consequence: without one recorded analysis run, the leaf proves that sentences exist in the triage file, not that a plan stops naming the wrong component or stops claiming a regression. Those two behaviors are the reports.

## R4. F5 paid recording, C's "unit + admission tests only"
- Fact: the script test proves the edit and the admission test proves the handoff. Neither runs the subroutine. The step in between is a model stage: read the named rows, write the new values, call the script with them. `standing-design.md:16`: "each model or outside stage replays output recorded from one real run" (read).
- Consequence: a worker that edits the file with `Edit` instead of calling the script passes both tests and brings back the drift O1 was chosen to prevent. One recorded run whose transcript shows the script call closes that.
- Weight: lower than R3. If A drops it, the done-test should at least state that the subroutine forbids `Edit` on the mapping.

## R5. F4 `prior_audit_path` deletion (A)
- Fact: the key is declared in `SKILL.md:61-63` and 9 subroutine frontmatters, none on the analysis route (grep, agent). Those planning and validation subroutines are model-facing inputs of the planning recordings under `.claude/hooks/tests/fixtures/schema-spine/recordings/` and `ia-spine/seo-planning/` (agent).
- Consequence: the deletion edits 10 files outside the pagespeed outcome and makes the leaf argue why each planning recording needs no re-record. It does not stop the #931 behavior, since the analysis route never declared the key.

## R6. F2 O2 (C): one fact the merge leaves out
- Fact: `outputs.deliverable_dir` is required because of the skill's `output-type`, not the route (`validate-handoff-schema.ts:1130-1140`, agent). The crawl phase writes to `seo/<site-slug>/crawls/` and declares no deliverable (`whole-skill-crawl.md:6-14`, agent).
- Consequence: O2's inputs-to-outputs mirror has nothing to mirror on crawl, so that phase still needs a value from somewhere else. O2 ends with two mechanisms for two phases.

No other disagreement.
