# Fit rebuttal B

Disagreements only. Evidence held from the earlier source reads, 2026-11-11,
including HEAD 9844951c89. This turn read only fit-merged.md.

## R1. D1: narrow the recording claims

I disagree with two claims used to justify A's placement:
unchanged search text alone establishes that the old research recording is
still valid, and a fresh research recording necessarily stales every later
recording. Neither follows from the inspected source.

The proposed reconciliation is mechanically viable. A separate
`topic-ownership-judgments.json` supplied before build avoids the dependency
loop I identified. `build-pools.ts::buildFiles` can freeze ownership with the
candidate stock, and `main` already stages candidate files before `parityGate`.
There is no need to change the raw observations shape merely to carry ownership.
I do not hold the original in-search placement against that reconciliation.

The recorded-network arm needs an explicit change: `main` currently calls
`runRecordedBuild` before the candidate-pool staging path. That function only
appends citations. Adding a second CLI input to the fresh build path would
therefore leave an already planned network without ownership. The new
not-live prospective arm must freeze the supplied judgment and stage the
combined stock through the same gate. This belongs in the planned-network
leaf already identified by the merge.

For the main fixture, a separate judgment can preserve the current pool and
picks: there is one site per applicable pair, and each can own its current
stock. That supports preserving existing downstream inputs, conditionally.
It does not establish the provenance rule for the old model recording.
I have not inspected its complete captured prompt, context or recording
validator. Keep the old search instruction, invocation inputs and captured
output valid under that rule, rather than using unchanged subroutine bytes
alone as proof. A new parent dispatch/context must be checked if the recording
binds it. This is an unverified dependency, not a finding that re-recording is
required.

Conversely, new research does not inherently change every generated page.
`generate-sitemap.ts::buildPages` consumes ordered values/records, not the
identity of the session that collected them. `network-plan.ts::poolHashes`
changes the plan input hash when pool bytes change, but that alone does not
prove every writer brief changed. `page-brief.ts::pageBrief` constructs the
actual writer input from selected pages, persona, links, facts and direction.
Assess those inputs and each recording's real binding before declaring it
stale. Keep the cost argument conditional until that dependency is checked.

## R2. D1: specify the themed top-up instruction

I disagree with describing theme-specific top-up searches as already provided
by the unchanged search step's rules.

`arch-discover-providers/subroutines/discovery/search-pools-citations.md`,
Procedure step 2, prescribes fixed industry/page-kind query templates. Its
page-record rules specify sourced fields and group minima, not per-site
collection. A repeated industry search may produce suitable additions, but
it is not the same instruction as searching for the missing site's theme.

The separate subroutine should explicitly own targeted top-up queries using
the site's intent and the printed functional shortfall. Reuse the existing
source, value, group and citation-probe rules. Do not send the model back to
an unchanged broad-query instruction as the only authorized search path.
This keeps the original search recording intact while adding the missing
collection behavior in the new instruction.

That extra step and explicit transfer of missing-stock context are costs my
combined placement avoids. They do not make the reconciliation unworkable,
but must be in its instruction and later proof. The shortage response remains
for the later fork.

## R3. Incorrect A,B credit: “Nothing recorded moves”

The Other points sentence credits me with an unconditional claim I did not
write. My fit-B.md position distinguished live plans from never-deployed plans.
A recorded never-deployed plan can move when the operator starts the replan.
Research beforehand changes stock/evidence while leaving the saved plan alone.

Replace that clause with:
“No live recorded plan moves. A never-deployed recorded plan changes only
when the operator runs the previewed replan. Config and recorded seeds stay.”

Evidence: `network-plan.ts::runPlan` routes a not-live network to a full fresh
plan and commits its staged result; `site-draws.ts::drawSeedHash` preserves the
ledger seed. in-flight-plan-upgrade/CHART.md, Forks taken, explicitly permits
changed picks before deploy. The unconditional sentence also contradicts the
merged Q4 route.

No new reads beyond the merged notes, tests, probes, outside calls or paid
calls. The only file written this turn is this rebuttal.
