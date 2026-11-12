# Blind notes B: selection

Picks: **1a | 2a | 3a | 4b**.
These are my position, not a review of A's notes.
No other slot's map or notes were read.

Evidence tiers used below: **lock** means a recorded operator decision,
**source** means inspected current code or instructions, **measurement** means
local counts or reported transcript usage, and **inference** means my judgment
from that evidence. Source observations are dated 2026-11-11 at HEAD
`a791482f0230999cb8e8fc7bb5c58f66a4a96173`.

## Q1. Where does a batch worker's library list come from?

**Pick: 1a. Reason and cost.**
Use the parent's map for the subroutines already selected from unit types and
repair kinds. Keep its always set. Delete `batch.libraries`, including obsolete
test fixtures and replay logic. This removes the second policy source instead
of adding a check that tries to keep two lists equal. The cost is reconciling
existing differences before the switch and migrating consumers of the deleted
key. It does not require a new per-unit library registry.

**Rejected options.**
1b repeats information already expressible through `batch.units`,
`batch.repairs` and the parent's target map. It preserves the drift mechanism
and conflicts with the single-map lock. 1c leaves both that disagreement with
the lock and the avoidable check-worker input.

**Evidence, tier, source and date.**
Lock, operator 2026-09-12: `issues/closed/skill-lane-rebuild/skill-injection/
injector-and-routes/design.md`, sections “What is the single context-loading
mechanism for a forked skill?” and “Where does a dispatch's subroutine route
come from, and what does the handoff still carry?”. Decisions 9a and 11c name
one parent map and data-driven selection, with no handoff library list.
Source, 2026-11-11: `.claude/skills/_shared/scripts/context-build.ts:buildContext`
already resolves batch units and repairs into parent subroutines, then bypasses
their library declarations in favor of `batch.libraries`. The non-batch branch
uses those declarations. `replay-injection.sh` repeats this divergent branch.

**Pitfalls and what removes them.**
P1. A repair can select both its unit subroutine and its repair subroutine.
Keep that union and deduplicate library paths in encounter order. Do not turn
this into repair-only loading. An empty batch used by the shared-size probe
should get the always set, not the parent's full-mode library set.
Source: `context-build.ts:buildContext`; `batch-size-fit.ts:fitSlot` and its
empty-items shared probe.

P2. Deleting the live list but retaining a replay copy leaves two algorithms.
Make replay consume the surviving library decision. Migrate the fat-library
fixture to a parent target declaration so its overflow test still tests an
actually loaded file. Keep no-libraries workers as valid cases.
Source: `replay-injection.sh`; `hooks/tests/batch-size-fit.test.ts` fat-library
fixture; `hooks/tests/context-paging-walk.test.ts` source-line walk.

**Question missing from the fork.**
Does “exactly as a non-batch run” preserve the existing always/full/no-map
semantics, including empty batch probes? I recommend yes. Reuse one policy,
without making every batch imitate a whole-skill run when it has no units.

## Q2. Where the two lists disagree today, which one wins?

**Pick: 2a. Reason and cost.**
Preserve today's actual batch guidance for the five subroutines that no named
dev route uses. Keep the existing shared site-annotations declaration and the
three check declarations. This preserves the fidelity instruction's required
library, avoids adding SEO to extraction, and avoids adding Tailwind to batch
rendered-review repairs. It still lets universal and quality checks lose the
unrelated rule packs. The cost is explicit parent-map changes, the fidelity
file's inventory registration, and proving all resulting unions.

This choice deliberately gives up most assembly-byte savings. Consolidation
is the win there. It should preserve assembly/extraction library bytes, not
remove useful guidance merely because an unused parent entry omitted it.
The fidelity file must be declared in the parent's library inventory when its
target map starts naming it. The existing scanner rejects phantom references.

**Rejected options.**
2b treats the current map as correct despite the worker's explicit fidelity
instruction. It also grows extraction by 8,469 file bytes and adds Tailwind to
rendered-review repair. Those are behavior changes without supporting proof.
2c retains the six packs for universal and quality checks. Preserving their
bytes would broaden their parent declarations contrary to the jobs' existing
empty bindings. Preserving site-annotations' batch bytes by broadening that
shared target would also affect its non-batch route. That is unnecessary scope.

**Evidence, tier, source and date.**
Source, 2026-11-11: `dev-build-astro/SKILL.md:routes,context_loading` under
`.claude/skills/`. I enumerated route membership: page-assembly,
content-extraction, failing-checks, missing-fields and rendered-review have
no named route. apply-site-annotations belongs to `site-annotations`.
`dev-assemble-batch/SKILL.md:Work` explicitly requires HTML fidelity for units
with `fidelity_source`. `test-audit-deliverable/SKILL.md:context_loading` binds
universal and quality-criteria to empty library sets.

Measurement, 2026-11-11: my `slots/map-B.md:F3` re-measures assembly at
84,229 file bytes and 84,671 section bytes, extraction at 35,793 file bytes,
and checks at 33,040 file bytes. Source, same date:
`hooks/tests/scan-context-loading.ts:validateConditional` checks that target
references belong to the declared inventory. Its existing `--check` passed
in the map exchange. Lock, 2026-10-04: `fork-context-size/CHART.md:Forks taken`
keeps prohibitions as writer guidance. 2a preserves it.

**Pitfalls and what removes them.**
P3. “What the worker prints” includes the parent's always Astro quickref.
Keep that file in always, and put the remaining current files in target lists.
Preserve order so consolidation does not needlessly change model-facing text.
Source: `context-build.ts:buildContext`, section construction and library union.

P4. Keeping site-annotations' current parent entry does not guarantee a smaller
batch repair. If its row also carries `unit_type: page`, Q1 selects page
assembly as well. Under 2a that target retains the full assembly set, so the
union can still print today's libraries. Render typed and untyped repairs and
report their actual difference. Do not promise per-kind savings from a
repair-only table. Source: `context-build.ts:buildContext` selected-target loop.

**Question missing from the fork.**
Are the five batch-only target entries intended to describe their actual batch
execution contract? I recommend making that explicit through the chosen lists,
not introducing a new override. Existing lack of named routes does not promise
these subroutines will never be routed later. A future route should inherit
the same target contract, rather than revive a second list.

## Q3. Does the category-rules check worker keep all six rule packs?

**Pick: 3a. Reason and cost.**
Keep the six packs for category-rules in this leaf. Record single-pack loading
as a separate possibility. Unit type identifies the category-rules job, not
whether its deliverable is architecture, design or another category. The cost
is retaining 33,040 file bytes on that worker. The other two check workers can
still drop them entirely under Q1/Q2.

**Rejected option.**
3b moves library loading into worker tool calls and contradicts its current
Work instruction never to read library files. It also leaves category transport
unproved. The subroutine naming `libraries/rules/[category].md` does not make
that path a declared work-item input. Fixing those contracts and changing the
read stage would be extra work, with different behavioral and recording risks.

**Evidence, tier, source and date.**
Source, 2026-11-11: `.claude/skills/test-audit-deliverable/subroutines/checks/
category-rules.md:Load Rule Pack` names one category pack.
`test-check-batch/SKILL.md:Work` limits reads to work-item paths and prohibits
library reads. `test-audit-deliverable/subroutines/prep/compute-check-batches.md:
Step 3` infers category, but its Step 4 manifest example does not transport it.
`skills/_shared/scripts/batch-size-fit.ts:batchHandoffJson` does not forward
category as an input. `batchItems` passes through unit fields, so an explicit
producer change could carry it, but that is not an existing demonstrated
contract. Lock, 2026-09-12: design.md decision 11c keeps library selection in
the injector, not a model-chosen library list.

**Pitfalls and what removes them.**
P5. A mixed batch containing category-rules still gets the six-pack union.
Measure whole handoffs, not the number of universal/quality units inside them.
The normal prep declares three separate check batches, which allows the two
empty-list jobs to save input. Source: `compute-check-batches.md:Purpose` and
Step 2; `context-build.ts:buildContext` library deduplication.

**Question missing from the fork.**
If single-pack loading is pursued later, can authoritative category be carried
before rendering and selected by the injector? That would preserve deterministic
startup selection and avoid a new worker read stage. It is a later contract
choice, not permission to add a predicate system in this leaf.

## Q4. How does the leaf prove the change and measure the saving?

**Pick: 4b, with its paid call named for operator approval. Reason and cost.**
Use free before/after renders, then one bounded check-worker run without the
packs. Include a seeded defect and a valid variation that should not be
flagged, and judge its actual findings against the supplied inputs. This
adds evidence about the changed worker behavior, not just successful string
selection. The cost is one paid run and an independently judged result.
No paid call has been made by B.

The selected options do not yet measure token saving. 4b adds one candidate
run, not a comparable pre-change run. Its usage proves candidate consumption.
Before/after renders prove byte savings. Keep those claims separate.

**Rejected option.**
4a is sufficient for selection and fit evidence but cannot show the newly
changed worker still finds the defect. Existing assemble/extract recordings
cannot supply that missing check-worker evidence. It also cannot report billed
token savings. A green replay of an old prompt proves neither claim.

**Evidence, tier, source and date.**
Measurement, 2026-11-11: `slots/map-B.md:F5` records extraction workers making
three distinct model calls, with repeated assistant chunks deduplicated by
message ID. Identical launches reused 57,764 cached tokens. A different prompt
had zero cache read. These aggregate counters do not identify library tokens.
The exact transcript paths and usage lines are in F5.
Source, same date: `context-build.ts:buildContext,buildSlotRender` puts variable
handoff/wrapper text before shared libraries. `context-pages.ts:paginate`
inserts whole-build fingerprints. Thus equal library bytes alone do not
establish equal billed token savings. Inference: a fair cost comparison needs
a comparable baseline and known cache state.

Source search, 2026-11-11: no test-check-batch handoff JSON was found under
`.claude/hooks/tests/fixtures/` or `.claude/skills/`; the prior map also found
no invoked test-check recording in the two scanned recording roots.
Existing assembly/extraction handoffs are available. Therefore “existing
handoffs of each affected kind” needs a concrete check fixture, not an assumed
recording. A small temporary handoff can exercise the free render without
running a model or writing inside the checkout.

Lock, `forks/signposts.md:Needs`, read during the map exchange: N1 caps the
session and requires paid calls to be named to the operator before execution.
This recommendation grants no unapproved baseline call.

**Pitfalls and what removes them.**
P6. Whole-framework pass/fail and exact prompt hashes are poor substitutes
for the changed behavior. Check retained assembly/extraction library content
and order, removed universal/quality packs, retained category packs, mixed
unions, and the migrated fat-library overflow case. Retain existing fit and
delivery integrity proofs. Do not add a prose-format blocker.
Sources: `context-build.ts`; `batch-size-fit.test.ts`; the existing context
paging/delivery checks catalogued in `map-B.md:F6`.

P7. One universal case does not prove every check job. Pick a defect verifiable
from the worker's supplied spec/artifact, retain an accepted variation, and
state the paid case's coverage honestly. Review quality-criteria's needs
separately from universal's needs using their actual subroutine contracts.
Sources: `checks/universal.md:Process`, `checks/quality-criteria.md:Process`.

P8. Do not manufacture token saving by dividing bytes by four or subtracting
requests with different cache conditions. Record file bytes, rendered section
bytes, full request usage triplets, message counts, model and elapsed time.
Report measured byte savings even if token savings remain unmeasured.
Evidence: transcript measurements in `map-B.md:F5`.

**Question missing from the fork.**
Does the operator want measured token savings, as the working statement says,
or will measured byte savings plus candidate usage satisfy this leaf? If token
savings remain required, name a comparable pre-change measurement and its paid
grant before promising it. Neither 4a nor 4b currently supplies that baseline.
Do not silently add a second paid run under the one-run option.

## Return limits

Only this return file was written. No implementation, network call, paid run,
subagent, other-agent consultation, git write or whole verify lane occurred.
This exchange used read-only source queries and inline local enumeration.
No temporary file or directory was created, so none needs deletion.
