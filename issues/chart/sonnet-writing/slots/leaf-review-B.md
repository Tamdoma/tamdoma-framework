# Leaf draft review B: disagreements only

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/7123e991-6212-4c8b-9c0d-446d116ee729/scratchpad/handoff/sonnet-writing`. Code paths are relative to the framework repository. Review date: 2026-09-29. No implementation or live checks were run.

## F1. Both leaves require live-harness changes outside their stated ownership

**Evidence:** `sonnet-writer-pins/brief.md:15` requires Sonnet prep and Opus batches to pass one checker, but `.claude/workflow/scripts/check-batch-lane-trace.ts:155–166` applies the same `extension.pinned_tier` to every dispatch, including prep and finalize. `.claude/workflow/scripts/run-batch-lane-trace.ts:422–434` derives that tier solely from slot 1. Leaf 1's required mixed result therefore fails the current checker even when runtime behavior is correct.

`sonnet-slot-group/brief.md:18` then requires slots 6–10, while the runner hardcodes initial slots 1–5 at `run-batch-lane-trace.ts:564–578` and repair slot 1 at `:726–731`. Neither leaf's Owned line includes these scripts (`sonnet-writer-pins/design.md:35`, `sonnet-slot-group/design.md:40`). “Related tests” does not explicitly authorize changing production live-proof scripts and their receipt interface.

**Exact replacement text:** Append to `sonnet-writer-pins/design.md:35`:

> Also owned: `.claude/workflow/scripts/run-batch-lane-trace.ts`, `.claude/workflow/scripts/check-batch-lane-trace.ts`, their receipt interface, `.claude/workflow/scripts/lib/session-trace.ts` where required for lease-safe invocation, and their focused tests. Replace the single global expected tier with declared expectations attributable to each dispatched skill. Leaf 1 must verify write-content prep/finalize at Sonnet/high and initial/repair write-batch runs at Opus/medium. Expected values come from the tested committed skill definitions, never from observed transcript values. Preserve rejection of a wrong observed model or effort.

Append to `sonnet-slot-group/design.md:40`:

> Also owned after sonnet-writer-pins: the batch-lane runner/checker and focused tests, plus `run-effort-guard-live.ts`, `check-effort-guard-live.ts` and their focused tests. Resolve initial and repair slot identities from the canonical worker/group mapping instead of hardcoded 1–5 and slot 1. Update receipt expectations to verify actual Sonnet/high dispatch through slots 6–10. Retain the independent Opus/medium guard probe through slot 1.

## F2. The required live traces conflict with the current session lease, and their overlap check cannot prove the per-session cap

**Evidence:** `run-batch-lane-trace.ts:561` launches five independent sessions concurrently against the same consumer. `.claude/hooks/infrastructure/session-lease.ts:186–191` scopes all slots and handoff skills to the lease, and `:246–253` refuses another session while the existing lease is live. `seedHookState()` at `run-batch-lane-trace.ts:400–406` deletes only hook-state files, not the separate lease file. Even the transition from prep to another launcher session can encounter that retained lease. The checker nevertheless mandates five-way overlap at `check-batch-lane-trace.ts:102–110`.

The guard runner also runs four fresh CLI sessions in the same scratch consumer (`run-effort-guard-live.ts:151–154`, `:230–235`). A prior session's retained lease can block the later case before its intended effort guard is evaluated. No SessionEnd lease release was found in the current hook wiring. These are harness conflicts, not grounds to weaken production lease enforcement.

Finally, five independent session IDs cannot establish a limit defined as five claims within one session (`sonnet-slot-group/brief.md:15`). The chart requires honest overlap claims, not mandatory five-way live overlap (`issues/chart/sonnet-writing/forks/batch-routing.md:24`, `:36`).

**Exact replacement text:** Replace `sonnet-writer-pins/brief.md:15` with:

> 6. Live: adapt and run `bun .claude/workflow/scripts/run-batch-lane-trace.ts --out-dir <artifact-root>` from a clean committed checkout, then run `bun .claude/workflow/scripts/check-batch-lane-trace.ts --receipt <emitted-trace-receipt.json>` from that same checkout and revision. The trace uses a lease-respecting orchestration session for prep, initial batches, finalize and repair. It verifies framework completion evidence and every child assistant message against the dispatched skill's declared pin: write-content Sonnet/high, write-batch Opus/medium. Sequential host execution is acceptable. Overlap is recorded only when dispatch/stop timestamps prove it and is not a prerequisite for this migration check. Do not disable hooks or the session lease to obtain a pass. Record receipt and checker output paths in the implementation report.

Replace `sonnet-slot-group/brief.md:18` with:

> 9. Live: run the lease-safe batch-lane trace and checker from a clean committed checkout. Initial and repair write-batch dispatches use eligible slots 6–10 and every child assistant message is `claude-sonnet-5-5` / `high`, with verified framework completion evidence. Run the effort-guard probe and checker through slot 1 at Opus/medium, giving each independent probe case an isolated scratch consumer and correlating its evidence to that consumer and session. Preserve the verified case and the three intended guard-rejection cases. Live overlap is not mandatory and is claimed only from timestamps. Five separate sessions do not prove the session-wide cap: criterion 7 must test mixed claims, refusal and release under one session ID through the real claim/admission path. Record commands, receipts and checker outputs in the implementation report.

## F3. “Existing Opus fixtures stay as they are” conflicts with the moved-skill fixture and can leave leaf 1 red

**Evidence:** `sonnet-writer-pins/brief.md:12` freezes existing Opus fixtures. `.claude/hooks/tests/skill-effort-pins.test.ts:84–97` contains a fixture named `write-satellite-content`, pinned Opus/high, expecting an error that says high is wrong because low is required. Under the new per-skill contract, high is correct for that skill and Opus is wrong. The existing assertion cannot remain unchanged when criterion 4 makes the test consume the new contract. The live distribution assertion at `:100–107` also hardcodes the old effort counts. These tests are already in the leaf's owned files, so this is an instruction conflict, not a reason to move the batch workers early.

**Exact replacement text:** Replace `sonnet-writer-pins/brief.md:12` with:

> 3. Negative fixture tests prove that a moved skill pinned Opus gives `model-mismatch`, an unmoved skill pinned Sonnet gives `model-mismatch`, a moved skill at medium gives `effort-mismatch`, and removal of a required moved-skill oracle entry fails. Preserve unrelated Opus fixtures. Update fixtures and assertions that specifically encode the six changed assignments, including the write-satellite-content old-low expectation and the live effort distribution. Add mixed-model cases without changing the three batch workers or the existing five Opus/medium slots.

Replace `sonnet-writer-pins/brief.md:13` with:

> 4. `skill-effort-pins.test.ts` checks the live tree against the per-skill contract: exactly the six named direct skills are Sonnet/high, while all batch workers and slots 1–5 remain Opus/medium. The generic template retains Opus/medium. All affected assertions and regeneration tests pass before this leaf merges independently.

## F4. The handoff criterion weakens the settled `parallel_max` value

**Evidence:** `sonnet-slot-group/brief.md:11` says create/repair `parallel_max` stays “at most 5.” That admits a change to 1–4. The binding X2-A in `sonnet-slot-group/design.md:28` and `issues/chart/sonnet-writing/forks/batch-routing.md:24` says each group's capacity and emitted create/repair `parallel_max` stay **5**. The validator's upper-bound behavior and the generator's emitted value are different contracts.

**Exact replacement text:** Replace `sonnet-slot-group/brief.md:11` with:

> 2. The pool definition states each group's pin, members and capacity 5, and the 5-claim session limit. Ten slot names do not raise capacity: create and repair handoffs emitted by `batch-lane.ts` set `work.parallel_max` to 5. `validate-handoff-schema.ts` validates a supplied `parallel_max` against the worker's own group capacity. An unknown worker or a pin with no group is an explicit error.

## F5. The two copied design records misstate the current planner efforts

**Evidence:** Both `sonnet-writer-pins/design.md:21` and `sonnet-slot-group/design.md:21` say both planners rise from low to high. `write-network-link-plan` is medium (`.claude/skills/write-network-link-plan/SKILL.md:7`), while cadence is low (`.claude/skills/write-satellite-publish-cadence/SKILL.md:9`). The error also exists in chart `writing-scope.md:13`, `:24`. Correct the factual commentary without changing the operator's verbatim answer or either selected skill.

**Exact replacement text:** Replace the Accepted cost line in both leaf designs with:

> - Accepted cost: test-audit-technical-seo direct meta routes, design-create-mockup refine and dev-build-astro annotation edits stay on Opus. write-network-link-plan rises from medium to high and write-satellite-publish-cadence from low to high, with no measured gain for those planning tasks.

## F6. Record the new slots' authority explicitly and prevent runtime dependence on issue files

**Evidence:** `sonnet-writer-pins/brief.md:11` introduces basis `operator-2026-09-29` with decision `S1-A/E1`; `sonnet-slot-group/brief.md:12` says the slots are recorded there too. S1-A names nine writing skills, not the five new wrapper skills. X2-A authorizes those wrappers. The current basis validator checks paired records through filesystem paths (`.claude/workflow/scripts/contracts-verify.ts:456–471`), so implementing this as another issue-record path would unnecessarily make shipped checks depend on `issues/`. Neither leaf owns chart/history edits, and both require clean committed checkouts for live proof (`run-batch-lane-trace.ts:360–366`).

**Exact replacement text:** Replace `sonnet-slot-group/brief.md:12` with:

> 3. write-batch, write-satellite-batch and test-meta-tag-batch pin Sonnet/high with basis `operator-2026-09-29`, decision `S1-A/E1`. Slots 6–10 pin Sonnet/high with basis `operator-2026-09-29`, decision `X2-A/E1`. Both decisions are supported by the per-skill contract. Existing Opus slots and unrelated skills retain their assignments.

Append to `sonnet-writer-pins/design.md:36`:

> The new operator basis supports `S1-A/E1` for selected writing skills and `X2-A/E1` for the later slot entries. Leaf 1 adds only its six assignments. Operator authorization is validated in the shipped contract and does not require reading or creating `issues/` records at runtime.

Append under Leaf architecture in both designs:

> No implementation changes to chart, closed-issue history or unrelated `issues/` files. Normal lifecycle-owned state/report updates remain separate from runtime configuration. Run live checks from an isolated clean checkout of the tested commit, with artifacts in a scratch location, and run the checker against that same revision. Do not stash, reset or commit another agent's issue changes to satisfy the clean-tree precondition.
