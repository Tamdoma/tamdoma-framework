# Territory map, slot B: technical-seo-loop (#926 #928 #929 #930 #931 #938)

Tiers: `agent` = a Haiku reader quoted the line on main, not re-checked by me. `read` = I ran or read it. `infer` = my reasoning from those lines. Paths are under `.claude/` unless noted. `SEO` = `skills/test-audit-technical-seo`, `TV` = `skills/test-verify`, `PS` = `integrations/pagespeed` (repo root), `FIX` = `workspaces/website/blueprints/technical-seo-fix.md`, `AUD` = `workspaces/seo/blueprints/technical-seo-audit.md`.

Main fixes none of the six reports. No report is closed by a commit.

## 1. What exists and the smallest change

### #926 finalize log
- E1. `FIX:121` is the only place that asks for the write: "Record the consumption outcome in the workspace run state and logs only after verification PASS, naming the consumer artifact directory `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/`". Added by `25ea36ea53` (#661), which removed the `promotion.yaml` append (agent).
- E2. The guard's log lane admits only `logs/<category>/<skill>/<file>` for a registered skill (`hooks/validation/validate-orchestrator-work.ts:258-273`, `parseCanonicalLogPath :210-223`). No `manual` skill exists (agent).
- E3. Nothing reads `logs/manual` or `consumption.md` anywhere in the repo (grep, agent). "workspace run state" appears only at `FIX:121`. The real state file is `orchestrator/state.md`, written by the checkpoint scripts (`hooks/infrastructure/hook-state-checkpoint.ts:157,871`, agent). The phase is `checkpoint: true` (`FIX:33-37`), so approval already records it.
- E4. Deferred items already have a home: `FIX:96` puts "deferred items" in `execution-plan.md`. Applied files are in the apply log. PASS is in the verify log (`FIX:134,137`, agent).
- E5. No test pins the finalize wording. `hooks/tests/blueprint-checkpoint-cadence.test.ts:249-255` makes three negative checks on the section (agent).
- Smallest change: reword `FIX:121` to "Report the outcome to the operator at the checkpoint", keeping the directory name. Delete "in the workspace run state and logs". No guard change. One text line.

### #930 deliverable_dir
- E6. The resolver fills `outputs.*` only from the existing handoff or the overlay. `log_path` alone has a builder (`hooks/infrastructure/handoff-resolver.ts:1225-1243`, `skill-registry.ts:384-391`, agent). MISSING plus `provide_output` is the designed result ("Supply ... via --existing-handoff or --overlay per invoke-contract Step 5").
- E7. `outputs.deliverable_dir` is required per skill `output-type`, not per route (`hooks/validation/validate-handoff-schema.ts:1130-1140`, agent). The crawl phase needs it although it writes to `seo/<site-slug>/crawls/` and declares no deliverable (`SEO/subroutines/phases/whole-skill-crawl.md:6-14,40-42`, agent).
- E8. The path is already one fact in code: `SEO/scripts/prepare-analysis-directory.ts:3-4` builds `workspaces/seo/deliverables/seo/technical-seo-audit/<siteSlug>` and prints `{ directory }`. Crawl step C4 runs it (`whole-skill-crawl.md:62-64`, read). `hooks/tests/validate-handoff-schema.test.ts:6096` pins script and blueprint path together (agent).
- E9. `AUD:73,89` name the path in prose but never say "bind" (read). The sibling blueprint does: `workspaces/seo/blueprints/live-site-audit.md:87` "Bind `outputs.deliverable_dir` to `.spec/workspaces/seo/deliverables/seo/live-site-audit/`" (agent).
- E10. The slug is a runtime value from the crawl's C1 pull. Resolver placeholders are `[workspace] [skill] [client_slug] [project] [project_slug]` only (`handoff-resolver.ts:248-262`, agent). No static frontmatter value can hold the analysis path.
- E11. The report's exact MISSING pair reproduces only with the `analysis` route active. On crawl only `outputs.deliverable_dir` is missing (agent ran the draft with a scratch overlay).
- Smallest change: two "Bind" lines in `AUD`, in the form of `live-site-audit.md:87`.
  - Crawl: bind `outputs.deliverable_dir` to the pack root `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/`. C4 creates the site folder inside it.
  - Analysis: bind `inputs.deliverable_dir` and `outputs.deliverable_dir` to the `directory` C4 printed.
  - No resolver code.

### #928 schema node passes verify without required properties
- E12. `TV/subroutines/verify/remediation-coverage.md:56-65` checks build, form delivery and "expected content strings derived from execution-plan entries". Nothing parses JSON-LD (agent, full file quoted).
- E13. The rule data exists: `SEO/data/schema-value-rules.yaml:107` lists `Physician` under `business_types.local_business`, and `:197-201` gives `incomplete_entity.LocalBusiness.required: [address, name]` sourced from Google's local-business page (agent).
- E14. The existing script cannot be reused as is. `SEO/scripts/extract-schema-values.ts` reads only a Screaming Frog triple CSV in a crawl run folder (`:6,88-102,574-578`), checks only the one main entity (`:541-565`), and exports only `extractSchemaValues` (`:570`, read). `propertyListKey` (`:261-269`) is the bucket lookup and is not exported.
- E15. The build-side checker `skills/dev-build-astro/scripts/verify-schema-conformance.js` compares built HTML to the site's own `schema-recommendations.md`. It has no Google required list and does not run on `targeted/apply-change` (agent, low confidence on the second half).
- E16. Any byte change to the YAML fails a sha256 pin (`SEO/test/schema-values.test.ts:235-238`, agent). Reading it costs nothing.
- E17. No recording covers the remediation route. `remediation-coverage.md` and `FIX` have no text pin (agent).
- E18. The plan format has no proof field. It is defined only at `FIX:96,100-103` and `remediation-coverage.md:48` (agent).
- Smallest change:
  - One script in `TV/scripts/` that reads the built HTML of given routes, walks every JSON-LD node (`@graph` and nested), and exits 1 naming route, `@type` and missing property for each node whose type is in `business_types` and lacks a `required` property. It reads the existing YAML unchanged.
  - One line in the INTEGRITY CHECK of `remediation-coverage.md` running it over the affected routes.
  - Export `propertyListKey` and the rule loader from `extract-schema-values.ts` and import them. Do not copy them.

### #929 LCP cause
- E19. `SEO/scripts/rank-pagespeed.ts:70-93` reads only `pagespeed.json` and adds `band` and `source` (read). It never reads `pagespeed-samples.json`.
- E20. The sidecar already holds what #929 found by hand. Every attempt is a full `LabSlot` with its own LCP and opportunities, plus `spread` low and high per metric (`PS/shared.ts:110-124,363-384`, agent). It reaches neither `pagespeed-ranked.json` nor `findings.json`.
- E21. Opportunities keep only `id` and `savings_ms`, top 5 with LCP savings (`PS/commands/collect.ts:228-238`, read). The raw PSI response has the script URLs: `unused-javascript.details.items` lists `gtm.js` and `gtag/js` in `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` (agent, checked by script).
- E22. Ingest copies each whole ranked slot into `findings.json` (`SEO/scripts/ingest-spider-findings.ts:538`, agent). Anything rank adds reaches triage with no ingest change. `lcp_diagnosis` already arrives this way, and in #929 the model still named the wrong file.
- E23. Triage text says nothing about diagnosis. The three `pagespeed` rows only band (`SEO/subroutines/validation/spider-findings-triage.md:151-153`, agent). `:74` asks for "obvious file/path targets when `project_path` makes them easy to identify" (read). `:55` limits evidence to `findings.json` and ingest's Run Artifacts (read).
- E24. No audit-side GTM check exists (grep, agent).
- Smallest change:
  - `collect.ts`: each opportunity also keeps up to 3 URLs from `details.items`. Optional field, so old files still parse.
  - `rank-pagespeed.ts`: each lab slot gets the LCP low and high from the sidecar and both bands.
  - Triage text: three sentences on the `pagespeed` rows (see L4).

### #931 false regression
- E25. `prior_audit_path` is declared in `SEO/SKILL.md:61-63` and 9 subroutines. No code or instruction text consumes it, and neither analysis subroutine declares it (grep, agent). The comparison in #931 was the model's own work with no rule behind it.
- E26. No comparison code exists. `issues/chart/seo-audit-lane/forks/pagespeed-samples.md:40` rejected "a comparison rule (no home, no sourced threshold)" and left #789's comparison part open (agent).
- E27. Observed metrics (`observedFirstContentfulPaint`, `observedLoad`) are in the raw PSI response and are not stored (agent).
- Smallest change: one triage sentence. A lab value from another run is never called a regression or an improvement and is never tied to a change. Both runs are stated with their collection times. Only field data compares across runs.

### #938 targeted meta rows (lock: seed-938)
- E28. The file sits at `.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/meta-mapping.md` (`SEO/subroutines/phases/whole-skill-planning.md:86`, agent). The intake omits `[project]`.
- E29. One parser: `skills/_shared/libraries/meta-slice/meta-mapping.js:96-108` (read). The Quick Reference row is the source of title, description and H1. Page blocks only add `primary_keyword`, and block values lose to the row (`:68-75`).
- E30. One route's text sits in up to three places: the Quick Reference row, the page block with character counts, and the `## Summary` table generated by `TV/scripts/meta-plan-summary.js` (`SEO/kit/planning-meta-mapping-template.md:35-58`, `SEO/subroutines/planning/meta-tag-generation.md:179`, agent).
- E31. The build re-reads the plan on every run. `skills/dev-build-astro/scripts/build-entry.ts:200` forwards `--meta-mapping`, and `extract-template-family.ts:918-941` copies title, description and H1 from the plan row into page data, overriding the writer page with `META_PLAN_OVERRIDE` (agent). `hooks/tests/page-data-build-entry.test.ts:934` proves "an H1 row edit reaches page data and the built page through the build entry alone" (agent).
- E32. `meta-lookup.json` is not framework source. The string exists only in recorded fixture transcripts (agent). The second project's file is its own.
- E33. Required inputs come from the route's first subroutine, not from the SKILL.md variant (`hooks/infrastructure/subroutine-registry.ts:288-303`, agent). A new route with its own first subroutine does not need `page_plan_path` or `wireframes_path`. This removes the second project's refusal.
- E34. The guard has no per-skill path ownership. `owning_route=none` is a literal (`validate-orchestrator-work.ts:299`). A write is admitted when a live Skill-dispatch window's `outputs.deliverable_dir` covers the path and the caller is a worker (`:371-401`, `hooks/infrastructure/hook-state-tracking.ts:193-220,2651-2656`, agent). The route must be in the skill's `routes:` map (`validate-handoff-schema.ts:1349-1350`).
- E35. Precedent: `skills/write-content/SKILL.md:132-136` route `apply-change` runs `targeted/apply-change`, a thin wrapper over `skills/_shared/subroutines/targeted/apply-change.md` with one required input `content_path` (agent). `skills/admin-mini-blueprint/SKILL.md:126-134` already shows a phase dispatching it with `route` and `outputs.deliverable_dir` (agent).
- E36. `skills/admin-amend-business-records/SKILL.md:72-79,89` already lists the stale meta rows in `still_stating` and cannot edit them (`:100`, agent). That list is the natural input.
- E37. `SEO/SKILL.md` is 475 lines against a 500-line cap (`hooks/scripts/scan-skill-shape.ts:21-27`, agent).
- E38. `SEO/scripts/check-seo-plan.ts` needs page plan, wireframes, business folder and `schema-recommendations.md` (`:207-210,184`, agent). It cannot run on a project without a page plan.
- Smallest change:
  - A route `apply-change` on `SEO` with one subroutine `targeted/apply-change`. Required input `meta_mapping_path` only.
  - One script that takes the mapping path and a list of `{route, field, value}`. It rewrites the Quick Reference cell and the page-block cell with its character count, reruns the summary script, and fails on an unknown route.
  - The model writes the new text. The script writes the file.

## 2. Open forks

### K1 (#938) route shape
- O1. New route plus edit script (above). Breaks later if the mapping format changes, but the script uses the one parser's row rules, so the parser's tests catch it.
- O2. New route, model edits with `Edit`, a script only checks. Same code size as O1, and the block or summary can still drift because the parser ignores them (E29).
- O3. Let `admin-amend-business-records` or `write-review-copy` write the file. Breaks ownership. `write-review-copy/SKILL.md:128` says titles are never edited, and its check hashes the mapping as an input (`hooks/tests/review-edit-guards.test.ts:147-165`, agent).
- O4. Steer `planning-*` by objective. Refused on projects without a page plan (intake), and nothing bounds the edit.
- Pick O1. The script makes "every other row byte-identical" true by construction, and it is provable without a model.

### K2 (#938) inputs
- O1. `meta_mapping_path` plus the objective. The worker reads the named rows, writes the new values, and calls the script. Fits Yale ("drop the guarantee from these rows") and the second project (operator-approved text in the objective).
- O2. Typed `changes` with old and new text required. Stricter, but for Yale the orchestrator would have to write 33 descriptions itself.
- Pick O1. The route key is the row identity, so `old` text adds a second check of the same thing.

### K3 (#938) built site sync
- O1. No sync. The next build reads the plan (E31). One home.
- O2. The route also patches page data or a site file. Two homes, and derivation overwrites page data anyway (`build-entry.ts:45-47`, agent).
- Pick O1. `meta-lookup.json` stays consumer work (E32, signpost 4a).

### K4 (#938) fields
- O1. Title, description and H1, the three cells of the row.
- O2. Description only.
- Pick O1. The lock says "meta rows" and the second project needed all three. Cost: a title edit can drop the plan keyword, and `check-seo-plan.ts` cannot run without a page plan (E38). The subroutine runs that check when `page_plan_path` is supplied, and says so in the log when it is not.

### K5 (#928) where the check lives
- O1. Script on built HTML reading the existing YAML, called from `remediation-coverage.md` (above).
- O2. Blueprint text only: `review-and-plan` must list each required property as expected content. No code. It depends on the model, and a model omission in the plan is exactly what failed.
- O3. Run `verify-schema-conformance.js` on the fix route. It needs a `schema-recommendations.md` that an audited existing site does not have.
- Pick O1. It is the only option where the failure cannot pass. O2 could ship as one sentence alongside it, but I would not add it: the script already catches the case.
- Sub-fork, scope: affected routes only (pick) or every built page. Every page would fail a fix run on old defects the audit has not planned.
- Sub-fork, level: `required` only fails (pick). `recommended` (telephone) stays the audit's `schema-review` warning.

### K6 (#929) script output or triage text
- O1. Script only (collect URLs, rank spread). No recording. Benefit unproven: `lcp_diagnosis` was delivered this way (`issues/chart/site-output-signal/forks/pagespeed-lcp-diagnosis.md:21` "expected, unproven benefit") and #929 is the result.
- O2. Text only: tell triage to read `pagespeed-samples.json`. Needs the sidecar added to ingest's Run Artifacts table (`:55`), which edits `spider-findings-ingest.md`, a file scripts parse.
- O3. Script puts the facts in `findings.json`, triage text says how to use them.
- Pick O3. Text without the facts cannot name GTM (E21). Facts without text were already ignored (E22).
- Triage sentences proposed:
  - Name a source file only when the `lcp_diagnosis` snippet is found in a component the failing route renders. Otherwise name the element.
  - When the LCP low and high fall in different bands, say the result is unstable and name the opportunities and URLs present on the slow side.
  - An opportunity with LCP savings on a poor slot is named as a candidate cause with its URLs.

### K7 (#929) GTM detection
- O1. Opportunity URLs from PSI (above). No new category, no ingest row.
- O2. A crawl-side check for a head-loaded GTM snippet. New finding category, ingest registry row, triage row.
- O3. Not charted: #786 fixed new builds.
- Pick O1. It reports any third-party script, not only GTM.

### K8 (#931) comparison
- O1. One triage sentence forbidding lab cross-run claims (above).
- O2. A control URL in collect. New code, and the report says its value is "Not measured".
- O3. A comparison script. Rejected in seo-audit-lane, and #931 shows 5 samples do not control a day-to-day shift.
- O4. Delete the dead `prior_audit_path` declarations (E25). Does not stop it: the analysis route never declared the key and the model compared anyway.
- Pick O1. It also delivers the open part of #789 (no false regression from lab noise). #789 belongs to seo-audit-lane, so A decides whether this leaf carries it.

### K9 (#930) declared source
- O1. Two "Bind" lines in the blueprint (above). Matches the sibling blueprint. The resolver still returns MISSING, which is its contract (E6).
- O2. The resolver reads a phase `outputs:` key from blueprint frontmatter. About 10 lines, fixes every blueprint, but the analysis path has a runtime slug no placeholder covers (E10), so that phase still needs the overlay.
- O3. Make `outputs.deliverable_dir` optional per route. Changes a contract every skill uses.
- Pick O1. O2 cannot serve the phase the report is about.

### K10 (#926) text or guard
- O1. Delete the log and run-state wording (above).
- O2. Name `user/technical-seo-fix/<site-slug>/consumption.md` as the record. One more file nobody reads (E3).
- O3. Admit `logs/manual/` in the guard. Opens the log lane to every main-session write.
- Pick O1. Every fact the record would hold already has a home (E4).

## 3. Proof per outcome

| Leaf | Cheapest proof | Paid recording |
|---|---|---|
| L1 #926 | Extend `blueprint-checkpoint-cadence.test.ts:249`: every `.spec/` path the three manual sections of `FIX` name passes `decideSkillOutputPath` and `decideSpecPath` for a main-session write. Fails before on nothing (the old text named no path), so the fail-first case is a fixture section naming `logs/manual/x.md`. | None |
| L2 #930 | `write-lane-reachability.test.ts:597-601` already reads the `AUD` literal. Add a draft test in `handoff-resolver.test.ts` (none covers this skill today): an overlay built from the two bound values gives no missing output key on crawl and analysis. `validate-handoff-schema.test.ts:6075-6130` already admits the analysis handoff. | None |
| L3 #928 | Fixture dist with a `Physician` node lacking `address`: script exits 1 naming route, type and property. With `address`: exits 0. A nested node and an `@graph` node each get a case. `schema-values.test.ts` stays green, which proves the export did not change the extractor. | None. The remediation route has no recording, and one line in `remediation-coverage.md` cannot reach a recorded property (E17). |
| L4 #929 scripts | `integrations/tests/pagespeed.test.ts`: `recorded-psi-200.json` gives opportunity URLs containing `gtm.js`. `rank-pagespeed.test.ts`: a sidecar with LCP 2400 and 7000 gives low and high bands `good` and `poor`. The old `recorded-run` fixture still parses and ranks (`:271-314`). | None |
| L5 #929 #931 text | Static: the triage file holds the three diagnosis rules and the cross-run rule (read by a test as properties, not exact words). Behavior: one fresh recorded `analysis` run on a run folder with pagespeed files, then assert on its `remediation-plan.md`: no file named unless the snippet matches, the unstable slot is called unstable, no "regression" claim. | One. No recording holds a pagespeed finding (agent: zero `"category": "pagespeed"` in all recorded `findings.json`). The seven existing recordings need no re-record: the edit cannot reach their proven properties (`lifecycle-rules.md`, "Grant reuse and paid sessions", read). |
| L6 #938 | Script test on the recorded `hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md`: after one change, a line diff shows only the named route's row, its block lines and summary line changed, and `parseMetaMapping` output is equal for every other route. Unknown route exits 1. Admission test: a handoff with route `apply-change`, `meta_mapping_path` and `outputs.deliverable_dir` passes `validate-handoff-schema` without `page_plan_path`, and the declared window covers the file. Build link: `page-data-build-entry.test.ts:934` already proves a row edit reaches the built page. | One recorded run of the new route (a model stage needs one real run, `standing-design.md:16`, read). The `SKILL.md` edit is a catalog row and a route entry, so it cannot reach the analysis or planning recordings' properties. |

Outside observations needed at charting:
- X1 (L3). Google's local-business page still lists `name` and `address` as required. One read of `https://developers.google.com/search/docs/appearance/structured-data/local-business`. The YAML was checked 2026-10-13.
- X2 (L4). The live PSI response still carries `unused-javascript.details.items[].url` under the current Lighthouse version. The fixture is Lighthouse 13.5.0. One `runPagespeed` call, mobile, one URL, through `bun run integration pagespeed doctor` or a single collect slot.
- X3 (L5). The recording's input needs real pagespeed files with samples. Smallest: one collect on a 2 to 3 URL site (up to 5 samples per slot, free PSI quota). If no real run shows a band split, the unstable case is a hand-written edge input, which the standing design allows.
- No Screaming Frog or Google search call is needed. L3 deliberately does not rely on SF's validator.

## 4. Leaf split

| Leaf | Closes | Depends on |
|---|---|---|
| L1 `fix-finalize-names-no-log` | #926 | none |
| L2 `audit-binds-deliverable-dir` | #930 | none |
| L3 `remediation-checks-schema-required` | #928 | none |
| L4 `pagespeed-sample-evidence` | none alone | none |
| L5 `pagespeed-triage-diagnosis` | #929, #931 (and #789's open part if A carries it) | L4 |
| L6 `meta-row-change-route` | #938 | none |

- L4 and L5 could be one leaf. I split them because L4 is provable with no paid run and L5 waits on one.
- #929 and #931 share L5 because both come from the same gap: the triage pagespeed rows give no rule for cause or comparison (E23, E25). One text edit, one recording.
- Not charted: the nine Yale descriptions and the second project's `meta-lookup.json` (consumer work, lock and signpost 4a). A follow-on that makes `admin-amend-business-records` call the new route: the orchestrator already gets `still_stating` (E36). Storing observed PSI metrics (E27): no consumer once L5 forbids the comparison. Deleting `prior_audit_path` (K8 O4): touches 10 files and fixes nothing here.
- Order: L6 first (operator decision), then L3 (a production error shipped), L1 and L2 (one-line text), L4, L5.

## 5. Pitfalls

- P1 (L6). The block or summary drifts from the row, and nobody sees it because the parser reads the row. Removed by the script writing all three places in one run.
- P2 (L6). A title edit drops the page-plan keyword. `check-seo-plan.ts` catches it only when a page plan exists (K4). On projects without one this stays open and the log says so.
- P3 (L6). A meta edit between a `write-review-copy` record and its check fails that review with `input_changed`. This is correct behavior. The orchestrator runs the meta change before or after a review, not inside one.
- P4 (L6). `SEO/SKILL.md` has 25 lines left under the cap. The route costs about 5.
- P5 (L6). The Summary table's columns differ across the three recorded outputs (agent: local, national, ecommerce `## Summary` headers). The script must regenerate the summary through `meta-plan-summary.js`, never patch its cells.
- P6 (L3). A node that references its address by `@id` holds the key, so presence is enough. A `Physician` given as a nested `employee` value must be walked too, or the #928 case passes again when written that way.
- P7 (L3). The planned replacement of the YAML sha256 pin (#682, parked) will change how that file is tested. L3 only reads the file, so it survives either state.
- P8 (L4). `collect.ts` opportunity filter drops audits with LCP savings of 0 (`issues/chart/site-output-signal/CHART.md:34`, recorded only). A third-party script with no LCP savings will not appear. Accepted: the triage rule is about LCP causes.
- P9 (L5). Two charts want a triage recording: seo-audit-lane N1 (`triage-rule-edges`, pending, `issues/chart/seo-audit-lane/CHART.md:57`) and this leaf. If both land, the second must record on the first's text. Removed by L5 adding a new recording family and leaving `triage-rule-edges` to N1.
- P10 (L5). The rule against lab cross-run claims could make a real regression go unsaid. The sentence still requires both runs' values and times, so the reader sees the numbers.
- P11 (L2). The path stays in three places (`prepare-analysis-directory.ts:4`, `AUD`, triage `:76`). The existing test at `validate-handoff-schema.test.ts:6096` already fails when script and blueprint drift.
- P12 (L1). Another blueprint may later ask a manual phase for a blocked path. The L1 test reads paths from the blueprint section, so widening it to every blueprint's manual sections is one glob. I would not widen it in this leaf.

## Unverified

- Whether another admission rule restricts `outputs.deliverable_dir` by skill category (agent low confidence). L6's admission test settles it.
- Whether `verify-schema-conformance.js` runs anywhere on the fix route (E15).
- Whether a repo-wide test hashes `SEO/SKILL.md` (agent found none in this skill's tests and did not open about 20 hooks tests that hash files).
- The reported `consumption.md` write under `user/` succeeding is from the report, not re-run. `validate-spec-path.ts:220` does define the `user/[path]` family (read).
