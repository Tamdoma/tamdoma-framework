# Validation Fixture Corpus

Artifact-driven fixture root for validation/source-citation-check and validation/anti-ai-smell.

Each fixture contains INDEX.md, input.json, report-team.md, report-client.md, and expected.json. Some fixtures also contain fixture-local mock-kits/ indexes for sibling-owned namespaces that are absent as live kit roots at implementation time.

The anti-ai-smell corpus also contains `anti-ai-smell/pass-2-stability.json`. In this worktree it is a HALT-mode proof because the live skill frontmatter disables model invocation and no explicit structured-output runtime is available. Replace it with a `runtime-capture` proof only after pass 2 can enforce structured output.

Failure fixture `expected.json` records assert literal `matched_text` spans and report line numbers. `line: null` is reserved only for future generated findings whose location cannot be made deterministic; no fixture in this corpus uses that sentinel.

Cross-cutting fixtures are validator-leak proofs, not sibling regression suites. They snapshot rendered surfaces from [11], [15], and [16] only far enough to prove the validators accept sourced sibling surfaces and reject leaks owned by [13]. Sibling-surface provenance is centralized in this index because no per-fixture metadata convention exists in the live tree.

No dedicated historical project fixture is present because Phase 1 found no local sample run artifacts. The folklore-percentage failure class is covered by source-citation-check/04-team-folklore-percentage/ and source-citation-check/05-client-folklore-percentage/.

| group | case | expected | coverage |
|---|---|---|---|
| source-citation-check | 01-clean-both-reports | pass | Clean team and client reports with live patent, data-study, and disavow citations. |
| source-citation-check | 02-team-citation-miss | fail | Team report contains an unknown citation key. |
| source-citation-check | 03-client-citation-miss | fail | Client report contains an unknown citation key. |
| source-citation-check | 04-team-folklore-percentage | fail | Team report contains Branded 35-55%, covering the folklore-percentage regression class. |
| source-citation-check | 05-client-folklore-percentage | fail | Client report contains Branded 35-55%, covering the folklore-percentage regression class. |
| source-citation-check | 06-unsupported-target-range | fail | Report contains an unsupported target percentage benchmark. |
| source-citation-check | 07-vague-attribution-no-resolution | fail | Report uses source-statement authority language without resolver-backed support. |
| source-citation-check | 08-ahrefs-kit-key | pass | Fixture-local ahrefs-signal-reference mock key resolves. |
| source-citation-check | 09-toxicity-kit-key | pass | Fixture-local toxicity-rules mock key resolves. |
| source-citation-check | 10-spam-signal-kit-key | pass | Fixture-local spam-signals mock key resolves. |
| source-citation-check | 11-disavow-kit-key | pass | Live disavow-rules citation key resolves with required caveat. |
| source-citation-check | 12-vendor-signal-invented | fail | Rendered CSV enrichment value is not present in source link-grade finding. |
| source-citation-check | 13-vendor-signal-graded-allowed | pass | Rendered CSV enrichment value is backed by source link-grade finding. |
| source-citation-check | 14-placeholder-leak | fail | Renderer placeholder text leaks into a report. |
| anti-ai-smell | 01-clean-both-reports | blocked | Clean pass-1 surface; pass 2 starts in HALT mode until a structured-output runtime is available. |
| anti-ai-smell | 02-team-em-dash-density | fail | Team report exceeds calibrated em-dash density. |
| anti-ai-smell | 03-client-em-dash-density | fail | Client report exceeds calibrated em-dash density. |
| anti-ai-smell | 04-team-banned-words-density | fail | Team report exceeds banned-words density cap. |
| anti-ai-smell | 05-client-banned-words-density | fail | Client report exceeds banned-words density cap. |
| anti-ai-smell | 06-team-chatbot-artifact | fail | Team report contains a chatbot-artifacts hard-fail phrase. |
| anti-ai-smell | 07-client-chatbot-artifact | fail | Client report contains a chatbot-artifacts hard-fail phrase. |
| anti-ai-smell | 08-team-knowledge-cutoff | fail | Team report contains a knowledge-cutoff hard-fail phrase. |
| anti-ai-smell | 09-client-promotional-tone | fail | Client report exceeds promotional-tone density cap. |
| anti-ai-smell | 10-pass-2-elegant-variation | blocked | Pass 2 starts in HALT mode until a structured-output runtime is available. |
| anti-ai-smell | 11-pass-2-flat-rhythm | blocked | Pass 2 starts in HALT mode until a structured-output runtime is available. |
| anti-ai-smell | 12-pass-2-trailing-ing | blocked | Pass 2 starts in HALT mode until a structured-output runtime is available. |
| anti-ai-smell | 13-pass-2-low-severity-only | blocked | Pass 2 starts in HALT mode until a structured-output runtime is available. |
| cross-cutting | grade-clean | pass | [15] clean grade rendering carries ahrefs citation and no invented vendor score. |
| cross-cutting | grade-critical-corroborated | pass | [15] critical-corroborated grade rendering carries ahrefs citation and sourced CSV enrichment. |
| cross-cutting | grade-is-spam-uncorroborated | pass | [15] high is_spam rendering carries Ahrefs citation and remains a single detector. |
| cross-cutting | grade-sponsored-not-overflagged | pass | [15] sponsored/UGC rendering is not overflagged when source value is present. |
| cross-cutting | grade-ungraded | pass | [15] ungraded null vendor score rendering does not invent vendor metric values. |
| cross-cutting | disavow-requires-two-signals | pass | [11] disavow output requires two detector families and withholds single-detector candidates. |
| cross-cutting | disavow-competitor-scope-rejected | fail | [13] rejects competitor-scope disavow candidates anywhere in the candidate pool. |
| cross-cutting | tier-0-clean | pass | [16] Tier 0 surface resolves toxicity and spam citations. |
| cross-cutting | tier-1-exact-match | pass | [16] Tier 1 exact-match surface resolves toxicity citation. |
| cross-cutting | tier-2-concat-fingerprint | pass | [16] Tier 2 concatenated fingerprint surface resolves spam-signal citation. |
| cross-cutting | tier-3-direct-spam | pass | [16] Tier 3 direct spam surface resolves toxicity and spam citations. |
| cross-cutting | tier-mixed-justified | pass | [11]/[16] justified mixed-tier surface does not leak caveat placeholder. |
| cross-cutting | tier-mixed-unjustified | pass | [11]/[16] unjustified mixed-tier surface keeps disavow caveat citation. |
| cross-cutting | cumulative-merge | pass | [11] cumulative merge rendering cites disavow stance and has no placeholders. |
| cross-cutting | tld-collapse-applies | pass | [11] TLD collapse applies rendering cites disavow stance. |
| cross-cutting | tld-collapse-does-not-apply | pass | [11] TLD collapse does-not-apply rendering cites disavow stance. |
