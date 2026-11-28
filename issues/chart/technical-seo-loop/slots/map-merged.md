# Merged map: technical-seo-loop

Sources: map-A.md, map-B.md, map-C.md (same folder). Tags name the slots that wrote the line. All agree (A,B,C): main fixes none of the six reports; Yale's nine descriptions and the second project's meta-lookup.json are consumer work (seed-938 bullet 1, signpost 4a).

## F1 #926 finalize record (`technical-seo-fix.md:121`)

- O1 (B): delete the write ask; the outcome is reported to the operator at the checkpoint. Every fact already has a home: deferred items in execution-plan.md (`FIX:96`), applied files in the apply log, PASS in the verify log; nothing reads `logs/manual` or `consumption.md` (B E3, E4). One line. Cost: no single outcome file.
- O2 (A): name `user/technical-seo-fix/<slug>/consumption.md` as the record. Main session can write the user lane (`validate-orchestrator-work.test.ts:232`). Cost: a file nobody reads (B).
- O3 (C): drop only "and logs", keep "workspace run state" plus the user dir. Cost: "workspace run state" names no writable record (B E3: only `orchestrator/state.md`, written by checkpoint scripts).
- Rejected (A,B,C): admitting `logs/manual/` in the guard.
- Proof: (B) extend `blueprint-checkpoint-cadence.test.ts` so every `.spec/` path named in FIX's manual sections passes the guard for a main-session write; (C) assert the section asks for no `logs/` write.

## F2 #930 deliverable_dir

- O1 (A,B): two "Bind `outputs.deliverable_dir`" lines in `technical-seo-audit.md`, the `live-site-audit.md:87` form. Crawl: pack root; analysis: `inputs.deliverable_dir` and `outputs.deliverable_dir` = the `directory` that `prepare-analysis-directory.ts` prints at crawl step C4 (B E8). Resolver unchanged; MISSING + `provide_output` is its contract (B E6).
- O2 (C): parse phase `outputs:` in `phase-actor.ts`, add `[site_slug]` interpolation and an inputs→outputs mirror in `handoff-resolver.ts`, declare paths in blueprint frontmatter. Cost: new resolver code for one blueprint; slug is a runtime value (B E10).
- Proof: (B) resolver draft test with the two bound values gives no missing output key; (C) resolver tests resolve with no overlay.

## F3 #928 required JSON-LD properties

- Data (A,B,C): `schema-value-rules.yaml` holds `business_types.local_business` (Physician) and `incomplete_entity.LocalBusiness.required: [address, name]`; read-only reuse keeps the sha256 pin green. `extract-schema-values.ts` cannot be reused (SF CSV, main entity only).
- O1 (C): extend `dev-build-astro/scripts/verify-schema-conformance.js` (already parses built JSON-LD) with a required-property check from the yaml, run from `remediation-coverage.md` INTEGRITY CHECK over affected routes only; bound build mode unchanged. One JSON-LD parser.
- O2 (B): new script in `test-verify/scripts/` reading built HTML and the yaml, exporting `propertyListKey` from the extractor. Cost: a second JSON-LD walker.
- O3 (A): plan text only (planned node lists required properties as expected strings). Cost: the model omission is what failed (B,C).
- Sub-picks (B): fail on `required` only; walk `@graph` and nested nodes (B P6); affected routes only (B,C).
- Guide prose note on subtypes (C) vs none (B: the checker already catches it).

## F4 #929 + #931 pagespeed cause and cross-run claims

- Facts (A,B,C): `lcp_diagnosis` reaches findings via rank→ingest slot pass-through (`ingest-spider-findings.ts:538`); `pagespeed-samples.json` holds every attempt and `spread` but nothing in the skill reads it; opportunities keep `{id, savings_ms}` only; the recorded PSI fixture holds `unused-javascript.details.items[].url` with gtm.js and gtag/js.
- Collect keeps up to 3-5 URLs per kept opportunity (B,C). Text alone cannot name GTM (B,C). A had this open.
- Rank attaches per-slot LCP low/high from the sidecar (B,C); C adds `bimodal`, B adds both bands.
- Triage text on the three pagespeed rows (A,B,C): name a component only when the snippet is found in a component the failing route renders; call a band split unstable and name opportunities and URLs on the slow side; an opportunity with LCP savings on a poor slot is a candidate cause.
- #931 O1 (A,B): one triage sentence: a lab value from another run is never called a regression or improvement or tied to a change; both runs stated with collection times; only field data compares across runs.
- #931 O2 (C): store `observed_timings` (observedFirstContentfulPaint, observedLoad, present in PSI responses) and a run-level `lab_environment` in rank and ingest, triage labels the delta "inconclusive". Cost: three files more for a signal whose value the report says is not measured.
- `prior_audit_path` deletion (A) vs keep (B: the analysis route never declared it and the model compared anyway; touches 10 files, fixes nothing here).
- Paid recording: (B) one fresh analysis recording asserting on remediation-plan.md; (C) one paid triage recording under 3b; (A) none, the triage wording is a model choice the reviewing seat reads. Existing seven recordings need no re-record (B, lifecycle-rules fresh-run floor).
- Split: one leaf (C) or scripts and text as two leaves (B, split on the paid run).

## F5 #938 targeted meta rows (lock: seed-938)

- Route (A,B,C): `apply-change: [targeted/apply-change]` on test-audit-technical-seo, thin wrapper over `_shared/subroutines/targeted/apply-change.md`, required input `meta_mapping_path` only; the route's first subroutine's inputs replace the SKILL.md variant (`subroutine-registry.ts` `resolveReceivingManifest`, B E33, C), so no page plan or wireframes. Guard admits the forked worker inside its `outputs.deliverable_dir` window (B E34, C).
- Edit mechanism O1 (B,C): a script writes the Quick Reference row, the Page-by-Page block (with character counts) and reruns the summary via `meta-plan-summary.js`, fails on an unknown route; untouched rows byte-identical by construction. O2 (A): model `Edit`. Cost of O2: the parser reads only the row, so block and summary drift silently (B E29, E30; C).
- Inputs (B): `meta_mapping_path` + objective; script takes `{route, field, value}` list. Fields: title, description, H1 (B).
- Built site (A,B,C): no sync; the build reads the plan since e5229aeda3 (`page-data-build-entry.test.ts:934`).
- Pitfalls: SKILL.md 475/500 lines (B P4); context-loading registration (C P3); title edit dropping plan keyword when no page plan (B P2).
- Paid recording: (B) one recorded run of the route; (C) unit + admission tests only.

## F6 split

- A: four leaves (#926+#930 together). B: six (L1 #926, L2 #930, L3 #928, L4 pagespeed scripts, L5 triage text #929 #931, L6 #938). C: five.
- No dependencies except B's L5 on L4.

## Where slots differ

F1 O1/O2/O3; F2 O1/O2; F3 O1/O2/O3; F4 #931 O1/O2, prior_audit_path, recording; F5 edit mechanism; F6 count.
