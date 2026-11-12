# Slot B notes: duplicate-row

2026-11-11. Source HEAD `46f03ccc3a`.
Blind position on Q1. I did not read map-A or fork Findings.

Path abbreviations:
H = `.claude/skills/design-satellite-homepage/`.
S = `.claude/skills/_shared/`.
N = `.claude/workspaces/seo/satellite-network/`.
P1 = `H/scripts/check-homepage-directions.ts`, validator and CLI.
P2 = `H/scripts/design-prep.ts`, revalidation and handoff/spec emission.
P4 = `H/subroutines/units/network-plan.md`, Rules and Repair mode.

## 1. Pick, reason and cost

D1. Pick 1a: refuse repeated site IDs in the existing coverage block.

The boundary should accept one deliberate plan for each configured site.
Today a discarded row still affects some checks, while per-site maps and
prep choose the last row. That is one inconsistent data contract.
A small change in its existing owner fixes every repeated-row case without
another checker, file format, migration or design restriction.
Sources: `H/scripts/check-homepage-directions.ts:validateHomepageDirections`,
`H/scripts/design-prep.ts` directions revalidation and site-spec emission.

This earns a refusal for a concrete outcome: unused rows must not bend spread
counts, returned rows must not combine two input rows, and row order must not
silently choose between conflicting plans. Accepted variation: any row order,
one complete row for every configured site.
Source: the same two functions and the measured cases in my map F1-F6.

Cost: a previously accepted duplicate file blocks at the next gate or prep,
and the model must repair that site's plan before site work continues.
There is no measured visitor-facing failure or model-frequency estimate.
Do not sell this as proven visual improvement or lower paid cost.
Sources: my map F8-F9; P1/P2 below; merged map M7-M8.

### Exact refusal and repair

D2. Keep the implementation in
`H/scripts/check-homepage-directions.ts:validateHomepageDirections`,
in the current site-coverage block immediately after `configIds` is built.
Build the existing `directionIds` Set by walking entries. Before adding an ID,
its presence in that Set records this violation:

```text
duplicate site_id <id>; keep exactly one complete row for this site
```

Substitute the actual site ID. Record it for each occurrence after the first.
Keep the unknown-site and missing-site loops, the other checks and the final
collected-violations return. No second Set, Map, count table or prep checker
is needed. A repeated row never produces a successful return.
Source for the existing block and shared result path:
`check-homepage-directions.ts:validateHomepageDirections`.
This paragraph proposes the change, not an already-existing diagnostic.

The CLI prints its existing path prefix and exits 1. Prep's existing
`emitPlanOnly` carries the unprefixed line in both handoff
`inputs.directions_violations` and spec `violations`, and emits only the
network-plan unit.
Sources: `check-homepage-directions.ts:main`;
`design-prep.ts:emitPlanOnly`, `planHandoff`.

The repair worker reads the old file and chooses one complete intended plan
for the named site. It removes the competing rows, preserves unaffected sites,
and reruns the existing gate. It may consolidate useful steering while making
that choice. It must not append another competing row or mechanically assume
first/last is the intended design.
This uses the existing named-entry repair authority and Rule 1, without new
instruction text. Source: `H/subroutines/units/network-plan.md`, Rules 1 and
Repair mode. Selection quality remains the model's judgment.

Row positions would be optional diagnostic context, not a leaf requirement.
The site ID already identifies the repair unit. I no longer recommend extra
position bookkeeping for this small fix.
No test should pin the complete proposed English sentence byte for byte.
It should establish that the diagnostic names the repeated site and requests
one complete row. Exact CLI-to-handoff propagation remains worth checking.
Source: current propagation tests in `H/test/design-prep.test.ts`, directions
revalidation group; `satellite-check-latitude/forks/test-pinning.md`, Taken.

### Observable leaf results

D3. The leaf must show these results, through the existing entry points:

- A1. Two otherwise valid, differently worded rows for one configured site
  produce an invalid result naming that site and the one-row remedy. This
  refusal cannot depend on duplicate text, bad axes, missing kinds or any
  other existing refusal. Source: P1 and my pure reproduction, map F1.
- A2. An obsolete duplicate cannot be reported as an accepted mixed row.
  A three-row repeat is also refused, and repeat-plus-missing still reports
  both identity problems. This distinguishes identity validation from array
  length equality. Source: P1 coverage/maps and map F2-F3.
- A3. A complete, otherwise valid plan in a different array order still
  succeeds and retains each site's own direction, ideas, arrangements and
  axes. A one-site plan with one row succeeds. Source: P1 successful mapping.
- A4. CLI refusal and prep repair carry the same duplicate finding. Prep emits
  the plan handoff instead of site work, with the finding in its handoff and
  spec. Other independent violations remain available in that refusal.
  Sources: P1 `main`; P2 `emitPlanOnly`/`planHandoff`.
- A5. Replacing the duplicate site rows with one valid row lets the next prep
  proceed to the ordinary site work when its existing prerequisites are met.
  Unaffected steering is preserved. This proves the existing repair path,
  without claiming that a model always repairs it in one attempt.
  Sources: P2 revalidation/spec emission; P4 Repair mode.
- A6. The committed hand-written plan remains valid, and its emitted per-site
  steering contract is unchanged. No CLI, gate route or file-shape migration
  occurs. Sources: `N/test/fixture-network/homepage-chain/design-plan/`,
  `H/verification-gates.json:homepage-directions-valid`, P1/P2.

Use focused cases in the existing directions and prep tests. Do not create
another harness, a whole-lane proof obligation or a paid generation claim.
The current 25 passing directions tests are a baseline, not proof that an
unwritten patch passes. Source: measured baseline in my map F17.

### Where the keep account lives

D4. Put the outcome and accepted variation beside the existing coverage block
in `validateHomepageDirections`, where the change is reviewed and maintained.
One short explanation is enough: one row per site prevents order-selected
steering and incorrect row-based counts, while row order itself is free.
Do not add a registry, required comment grammar, documentation file or text
presence check. Rule 1 already states the writer's obligation and stays.
Sources: P1/P4; `agent-latitude/forks/check-retirement.md`, Taken 1.3;
current fork Carries.

The explanation is reviewed for substance. Behavioral evidence belongs in the
existing test owners. Do not repeat this account in multiple prose surfaces.
Sources: the same policy and current test-owner structure.

## 2. Rejected options and what each gives up

O1. 1a gives up letting an ambiguous but currently usable file proceed without
repair, in exchange for one consistent plan at the existing boundary.
This is the cost of my pick, not an argument that every contract mismatch
needs a new check. Sources: P1/P2/P4.

O2. Reject 1b for this chart, although it is coherent if the operator wants
replacement semantics. Last-wins normalization must happen before every
check, not just the final return. It removes obsolete-row false refusals and
matches prep's present choice, but it silently accepts accidental replacement
of valid steering and requires Rule 1 to change.
Source: P1 axis/direction loops versus per-site maps; P2 direction Map;
P4 Rule 1. The implicit selection today does not establish operator intent.

1b gives up warning that a site's plan was supplied twice, so a later
accidental row can replace good steering silently.

O3. Reject 1c. No production incident was found, and the consumed last row is
checked, so leaving it alone is a defensible risk choice. But the defect is
not just a writer/checker wording mismatch: obsolete rows can block otherwise
usable plans and successful output can contain combined rows. The smallest
fix is already in a shared function. Sources: my measured map F1-F3/F6-F9;
P1/P2. There is no need to redesign the pipeline to fix it.

1c gives up a consistent file/validator contract and accepts continued false
refusals caused by unused rows, while avoiding any new implementation work.

The premise in 1c, "no site is harmed today", is broader than the evidence.
What was proved is that prep selects the checked last row and no real incident
was found. An exhaustive claim about all model reads or all client runs was
not proved. Sources: my map F4/F7-F9 and its explicit search limits.

## 3. Evidence, tier, source and date

| Code | Tier | Source and date | What it establishes |
| --- | --- | --- | --- |
| E1 | operator | User-named signposts, Taken/Needs, operator direction dated 2026-11-11; `agent-latitude/forks/check-retirement.md`, Taken, 2026-10-16 | The operator decides blocking changes. A touched rule needs a prevented outcome and accepted variation. No registry or grammar check. Policy evidence, not proof of the defect. |
| E2 | operator | User-named `forks/duplicate-row.md`, Question/Carries, read 2026-11-11 | The three live choices, existing locks, and the requirement to leave the shape/CLI/gate/Rule 1 in place for 1a. |
| E3 | better-than-training | `H/scripts/check-homepage-directions.ts:validateHomepageDirections`, `main`, HEAD `46f03ccc3a`, inspected 2026-11-11 | Set coverage misses repeated IDs. Raw rows feed some checks, last-row maps feed others, and both rows are returned. CLI has no earlier uniqueness guard. |
| E4 | better-than-training | Pure local calls recorded in `slots/map-B.md`, F1-F3, 2026-11-11 | A valid duplicate returns two rows, including a mixed first row. A normalized identical direction refuses. An obsolete row can falsely fail axis spread, while the effective plan passes. No checkout writes. |
| E5 | better-than-training | `H/scripts/design-prep.ts`, revalidation/Map/spec emission, and the successful scratch probe in map-B F6, 2026-11-11 | Real prep selects the last row and emits one site handoff. All three scratch directories were deleted. This proves dispatch inputs, not model or browser outcomes. |
| E6 | better-than-training | `H/subroutines/units/network-plan.md`, Rules/Repair mode; P2 `emitPlanOnly` and `planHandoff`, inspected 2026-11-11 | One-row contract and existing path from a finding to a plan repair worker. Duplicate-specific repair has not yet been run against a model. |
| E7 | better-than-training | Existing `H/test/homepage-directions.test.ts` execution on 2026-11-11, recorded in map-B F17 | Baseline: 25 pass, zero failures. It contains no duplicate-site-ID negative. It does not test the proposed implementation. |
| E8 | better-than-training | Local ignored-file, log/transcript and Git-history searches in map-B F8, 2026-11-11 | No real duplicate found in the searched material. One committed directions fixture and three historical revisions have unique IDs. Client projects were absent. Frequency is unmeasured. |
| E9 | better-than-training | `N/test/run-fixture-network.ts:execChainDesignPlan`; fixture README, Homepage chain; `H/verification-gates.json`, inspected 2026-11-11 | The chain uses a hand-written plan and the real CLI gate. No recorded duplicate-planner case was found that needs paid recapture for 1a. |

No outside search or paid call was allowed or made. No practitioner evidence
is offered. I do not use model knowledge to invent model-error frequency.
The merged map corroborates local findings, but agreement between agents is
not a stronger evidence tier than the source and measurement above.

## 4. Pitfalls and what removes them

| Code | Pitfall | What removes it |
| --- | --- | --- |
| R1 | A length comparison accepts a repeat plus a missing site. | Check repeated identity with the existing membership Set, and retain missing/unknown checks. P1 coverage block. |
| R2 | A second guard in prep or a general uniqueness utility adds ownership. | Keep the one rule in P1, already called by CLI and prep. P1 `main`, P2 revalidation. |
| R3 | Fail-fast duplicate detection loses other useful findings. | Append to existing violations and use the existing final invalid return. Current prep propagation cases expect collected findings. |
| R4 | Repair deletes the wrong site or appends yet another row. | Name the repeated site and require one complete row. P4 authorizes changing named entries and preserving unaffected entries. A model's choice remains unproved without a paid case. |
| R5 | New refusal surprises an in-flight network on an unchanged site. | State this compatibility cost in the leaf and use existing plan repair. No automatic client migration or live-site rewrite. P2 validates every config site before affected-site admission. |
| R6 | A leaf claims repair happens exactly once or no site can ever be affected. | Report only observed dispatch behavior and absent local incidents. Retry count and all client histories are unmeasured. E5/E8. |
| R7 | New message prose becomes another brittle test contract. | Check its site/remedy meaning, and separately check exact propagation of whatever diagnostic was produced. `design-prep.test.ts` directions revalidation group. |
| R8 | A format redesign hides repeats earlier or pulls in siblings. | Keep 1a's current shape. Repeated config IDs and the shared manifest/composition gaps remain recorded only. Current fork Carries; map-B F14. |
| R9 | Baseline tests or hand-written replays are presented as proof of better models. | Require the observable results in D3 and label them deterministic boundary/repair-path evidence. E7/E9. |

1a adds one functional refusal in an existing check. It does not justify a new
schema layer, checker, review session or paid recording. That is how it stays
consistent with the operator's objection to pointless deterministic code.
Sources: E1, P1/P2, and current fork choice 1a.

## 5. Question missing from the fork

Q2. For a repeated site whose rows disagree, should the repair worker choose
one complete intended plan using its judgment, or must it preserve the last
row's steering?

My answer: choose deliberately, with unaffected sites unchanged. Last-row
preservation would quietly adopt 1b's policy during repair even though the
operator selected refusal. The existing repair instructions support judgment
on the named violating entry. Source: P4 Repair mode and P2 last-row behavior.
If the operator wants last-row preservation, record that as a real additional
constraint before writing the leaf. It cannot be inferred from current Map use.

No further investigation is needed to choose 1a. One leaf with the existing
coverage owner and free boundary/repair-path proofs is enough after the
operator decides the blocking policy.
