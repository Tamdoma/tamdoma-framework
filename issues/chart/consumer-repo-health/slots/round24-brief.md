# Round 24 brief (forks consumer-repo-health/legacy-relay, workflow-point-repairs/offer-route, workflow-point-repairs/targeted-route)

Framework HEAD 09f8b8047, 2026-10-06. Write your view blind to issues/chart/consumer-repo-health/slots/round24-B.md. Do not read round24-A.md.

## Intake
- issues/chart/consumer-repo-health/INTAKE.md (#132 old markerless relay files make hooks:verify permanently red on consumers; #133 hook-test budget).
- issues/chart/workflow-point-repairs/INTAKE.md (#143 data-extraction-prep requires offer inputs on non-offer builds; Stopsol patched with a new route offer-data-extraction-prep. #155 side finding: issues/chart/composition-contract/INTAKE.md:179-188).

## Questions
Q1 (consumer-repo-health/forks/legacy-relay.md): Limit the relay rule to files in the shipped release tree, add an explicit operator migration step, or adopt a proven retired-file set? Lock: issues/closed/update-ownership/file-ownership/design.md:11,98. Off route: automatic purge of markerless remnants.
Q2 (workflow-point-repairs/forks/offer-route.md): Split offer reservation into its own route (Stopsol), or keep one route and make the subroutine not require inputs when no offer_slug is bound? Lock: issues/closed/fork-context-size/route-required/brief.md:16.
Q3 (workflow-point-repairs/forks/targeted-route.md): Split design-create-compositions targeted into apply-change and missing-slots routes so a one-file prop edit needs only its own inputs, keeping the union validator (validate-handoff-schema.ts:1197-1215,1256-1263)?
Also: consumer-repo-health/forks/hook-test-budget.md is proposed closed as moot because Round 21b removed the spawned Bash adapter and its classifier tests. Confirm or refute with evidence.

## Carries (all questions)
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected. Newer models (Opus 5.5, Sonnet 5.5) are trusted, content as dynamic as possible, nothing hardcoded, no machinery built to guard weaker models.
- bash-capabilities/forks/operation-capability.md Taken: framework Bash PreToolUse enforcement removed entirely.
- analytics-setup/forks/docs-identity.md Taken (20b): helpers get everything necessary, the parent injects facts into batch workers.
- log-contract/forks/log-template.md and deliverable-list.md Taken: machine facts in log frontmatter, one shared reader, function checks only.
- verifier-boundaries/forks/schema-format.md and dist-root.md Taken (Round 23): one machine plan read by one reader, inputs.dist_root bound to the completed build, form verdicts stop blocking.

## Ask
Inspect HEAD. Each question: 2-3 options, one recommended, with what each breaks later, file:line evidence. Name any plain repairs needing no choice.
