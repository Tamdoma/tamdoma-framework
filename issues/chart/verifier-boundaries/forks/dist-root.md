# Canonical dist root

## Question
Q1: Which single input names the built site folder for every verifier and runner, and what happens when it is missing or wrong?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

## Findings
- B C20-Q2; no fallback across directories.
- Round 23 exchange (2026-10-06, taken together with the sibling fork and Fog #169): A view slots/verifiers-A.md, B blind round slots/verifiers-B.md, merged slots/verifiers-merged.md (B rebuttal F1-F3 applied), rebuttal slots/verifiers-rebuttal-B.md. Recommend 1a machine plan inside schema-recommendations.md with parent-injected schema facts for #169, 2a inputs.dist_root bound to the completed build, Q3 plain repairs plus form verdicts that stop blocking (A,B).

## Taken
Operator 2026-10-06: Round 23 "1a | 2a".

Reason (operator, recommended option): one input names the built site, tied to the build that produced it, and a missing or wrong folder is a named error instead of a guess.

- inputs.dist_root everywhere built output is read. project_path stays for source and config reads.
- The build owner publishes the actual built root with a completed-build identity and expected route inventory after the build finishes (pattern-build-origin.cjs:15-21 saves only site/base today). The parent passes that exact path.
- dist-dir.js stops joining under the project (:13-15). Gate calls pass it (post-build-gate.md:178,193,196). Paragraph coverage (handoff.ts:48-58), image coverage (:151,207-227) and consent (verify-consent-lifecycle.js:37-38,207-229) read only dist_root.
- Missing, nonexistent, wrong type, empty, or a populated folder that is not the published build is a named input or build error. No fallback to project root, deliverable_dir or a previous phase, and no silent rebuild (css-output-coverage.md:42 included).
- Old direct CLI calls and fixtures migrate together. No alias.
- Negative cases: missing folder, empty folder, project root with unrelated HTML, two populated builds.

Foreclosed: dist_path name (2b); permanent alias; directory fallback; verifier-triggered rebuild.
