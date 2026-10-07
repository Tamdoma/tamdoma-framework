# verifiers brief (Round 23, forks schema-format + dist-root, Fog #169)

Framework HEAD 09f8b8047, 2026-10-06. Write your view blind to issues/chart/verifier-boundaries/slots/verifiers-B.md. Do not read verifiers-A.md.

## Intake
issues/chart/verifier-boundaries/INTAKE.md (#166 schema verifier JSON.parse on the Markdown spec, sitemap maps x/index.html to /x/index; #169 no JSON-LD emitted by assembly; #170 consent scanner matches gtm.js in a selector, Check 5 counts script bodies as copy; #174 render coverage ignores dist_root, image coverage ignores video poster/source), with Agent findings.

## Questions
Q1 (forks/schema-format.md): How does the schema verifier read the planned schema (the producer's Markdown, a machine block inside it, or a separate JSON file), and who emits JSON-LD during assembly (#169, now in Fog)?
Q2 (forks/dist-root.md): Which single input names the built site folder for every verifier and runner, and what happens when it is missing?
Q3: Which of #166.2, #170.1, #170.2, #174.2 are plain bug fixes with no choice, and which verifier checks touched here judge form (should become agent findings under the standing lens) rather than function?

## Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT. composition-contract/forks/surfaces.md Taken 2a: one agent rendered review of the finished site in development-render-verify owns form judgments.
- analytics-setup/forks/docs-identity.md Taken (20b): helpers get everything necessary, parent injects facts into batch workers. bash-capabilities/forks/operation-capability.md Taken: no Bash blocks.
- mockup-delivery/forks/video.md Taken: video is a supported asset with poster; #174.2 consumes it.
- HEAD: dev-build-astro/scripts/verify-schema-conformance.js:39-66,156-230; dev-build-astro/SKILL.md:55; test-audit-technical-seo/SKILL.md:17,125 and kit/schema-recommendations-template.md; dev-build-astro/scripts/verify-sitemap.js (expectedPageUrl); verify-consent-lifecycle.js (hasAnalyticsOutput); scripts/lib/architecture/scan-helpers.js (findLiteralTextContent, Check 5/6); _shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts (resolveDistPath); _shared/libraries/image-slot-coverage/scripts/lib/handoff.ts:151, rendered-images.ts; schema-graph-rendering.md:11; batch-size-fit.ts:67-75; dev-assemble-batch SKILL.md:55-57.
- LESSONS lines 101, 104.

## Ask
Inspect HEAD. Q1 and Q2: 2-3 options each, one recommended, with what each breaks later. Q3: classify each item and each check with file:line. Say whether #169 is sharp enough to decide now (who owns emission, how the batch worker gets the schema binding).
