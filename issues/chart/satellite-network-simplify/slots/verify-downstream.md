Downstream verification (A subagent, HEAD 58f525efb). AC=test-audit-satellite-network/scripts/audit-core.ts, AD=dev-anonymize-dom/scripts/
- #41 REPRODUCES: AC:576-578 htmlFiles all .html; AC:474-478 content_shingles; AC:1289 maxContainment; page-assembly-finalize.md:95-110 fixed copy; verification-gates.json:6-9.
- #42.1 REPRODUCES: handoff.schema.json:9 requires network_config_path; run-pipeline.ts:205; no producer in orchestrator-wrapper.ts:293-296 or phase-input-map. Closed network-config-load-gate put it out of scope.
- #42.2 FIXED (48f4dcf0e consumer-path-and-docs): AC:556-572, run-pipeline.ts:38,43.
- #42.3 REPRODUCES: pattern-astro-config-template.mjs:90 assets '_assets'; AD/hash-asset-filenames.ts:7,12 unguarded rename.
- #42.3b REPRODUCES: re-salt-inner-content-hashes.ts:25-26,168,178-180.
- #44 PARTIAL: ClientRouter banned (astro-mpa-default; motion-check.js:21). Anonymizer still halts on any vendor JS: hash-css-classes.ts:138,182,210,216,221-222,327.
- #49 PARTIAL: file:// at AC:1041 still; halt code now LIGHTHOUSE_RUN_FAILED (2de8cd4c5); preflight AC:296. satellite-audit-transport excluded file:// transport explicitly; no owner.
- #52 REPRODUCES: AC:625-628 slugForHtml; AC:584-601 silent drop; AC:676-679,692-695 leaf lookup.
- #53 REPRODUCES: strip-generator-fingerprints.ts:26,34-37 HTML only; verify-post-anonymization.ts:77-80,249; AC:737-739; no scopedStyleStrategy anywhere.
- #59 PARTIAL: contrast-core.ts:70-76 assertExactKeys at :102-103,112; roles from _shared/schemas/semantic-carrier-contract.ts:7. .claude/shared/design-systems/ ABSENT from framework repo (consumer-side pool). pattern-tokens-template.yaml:124-127 has 3 keys.
- #60B FIXED: hash-css-classes.ts:13,310 isSemanticCarrierToken (9833a99c5).
- #61 REPRODUCES: AC:1255 vs AC:1260, caller AC:1196-1197. checkQaLinkPlan unaffected.
- #63 f2 REPRODUCES: AC:642-645 structuralHash; AC:1299-1305.
- #62 REPRODUCES: path-security.ts:98-110; validate-handoff-schema.ts:1246-1247,1286-1288,1494; admin-bootstrap-operator-ds/SKILL.md:38,89. SNO chart wrongly said fixed.
Blueprint order: content-weave -> build (parallel-with: anonymize, contradicts PCC-SAT-024 barrier :156) -> anonymize -> audit -> preapproval -> human gate.
