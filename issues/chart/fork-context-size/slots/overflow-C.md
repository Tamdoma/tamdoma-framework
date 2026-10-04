# Overflow and oversize: slot C

2026-10-04, HEAD 89714d0ae, Claude Code 2.1.289. Independent view. Sizes are JavaScript characters unless a line says bytes.

## Measurements

- F1 Probe p10 (background fork) and p11 (foreground fork). Each skill has two `!` lines. Line 1 prints text and exits 0. Line 2 writes one line to stderr and exits 1. Result in both: the Skill tool call fails, no fork starts, no SubagentStop fires, PostToolUseFailure fires after 39 ms and 48 ms. The tool error and the hook's `error` field are the same text: `Shell command failed for pattern "!`<command>`": [stderr]\n<the stderr line>`. So a later page that fails cancels the whole call, even after an earlier page succeeded. Scratch project `fcs-probe-c`, sessions `cbaa668a-c499-4175-b01e-21e140dc4766` and `95df3cb5-1bb2-4085-9abb-0339c00d76a6`.
- F2 Handoffs on disk: 1,077 files under `~/Work/**/.spec/**/handoffs/`. Bytes: p50 2,108, p90 6,744, p99 15,918, max 60,298. 54 are over 10,000. One is over 28,000.
- F3 The largest handoff is `Above N Beyond Office Cleaning/.../handoffs/2026-05-19T23-55-00Z__design-components.json`: 60,176 characters, 1,072 lines, longest line 1,084. `inputs.pages` holds 45,868 of it. It is from May 2026.
- F4 Longest single line in any handoff: 13,843 (`All American Carpet Cleaning/.../2026-07-29T22-00-00Z__park-24-resume-state.json`). 23 handoffs are single-line JSON. None has a line over 28,000.
- F5 Real batch renders, context without worker body, all write-batch (8 handoffs rendered with their repo's own injector): 54,520 (4 units) to 88,952 (8 units). Others: 75,485, 68,462, 68,404, 61,068, 56,742, 56,457. Largest unit count seen: 8.
- F6 Static ceiling per batch worker (body, kit, libraries, every unit and repair subroutine, no handoff, no briefs): arch-template-build-batch 22,260. design-compose-batch 49,632. design-shape-extraction-batch 16,454. design-variant-batch 27,621. dev-assemble-batch 130,352. dev-extract-batch 75,021. test-check-batch 46,693. test-meta-tag-batch 17,885. test-rendered-satellite-batch 24,037. test-schema-batch 29,556. write-satellite-batch 63,316. write-batch 263,137.
- F7 write-batch by distinct unit types, worst case (largest subroutines first, from `write-content/subroutines/units/*.md`, fixed part 55,277): 8 types 183,633. 10 types 210,619. 14 types 249,491. All 16 types 263,137. A batch of 8 cannot reach the all-types number.
- F8 Unit caps are counts, not sizes. `repairs-envelope.ts:43-55` resolves `units_per_batch`, else `units_per_agent_per_round`, else 8. Seen values: 8 (default), 1 (17 manifests), 10 (one schema), 3 (one manifest).
- F9 Only design-variant-batch injects per-unit files (`inject.create: ["spec_path"]`, read at `inject-context.ts:192-209`). Its brief sizes are unmeasured.

## K2 Fail-loud contract

Options:
- O1 Injector only. Each page line fails with exit 1.
- O2 Refuse at pretool handoff validation, and keep the injector failure as the second check.
- O3 Only page 1 checks the total.

Recommendation: O2.

- Exit code 1, the code `fail` already uses (`inject-context.ts:19-22`). Usage errors stay 2 (`:265-275`).
- Message: one stderr line, `inject-context: context-over-limit skill=<s> route=<r> size=<n> limit=280000 largest=<file>:<n>`. The `largest` field tells the operator what to cut.
- Every page line computes the full total first and fails the same way. No page depends on another page having run. F1 shows the host cancels the call at the first failing line. O3 is rejected because it makes page 1 special and breaks if lines are reordered.
- Orchestrator view: the Skill tool returns the error text in F1, with the message verbatim. No log file and no worker exist.
- Pretool part: the handoff validator already resolves the route (`validate-handoff-schema.ts:1375`) and is the taken home for the routeless refusal (routeless 5a). Add the size refusal in the same place by calling the same build function. A pretool block releases a claimed slot (`pretool-skill.ts:326-330`) and opens no output window. The operator sees a named validation error before the host is involved.
- Slot release when the injector fails: `posttool-failure-skill.ts:71-83` completes a dispatch that has no agent through `completeDispatch`, and `skill-completion.ts:321-323` releases the slot there. L2 names SubagentStop as the release point. F1 shows SubagentStop does not fire on this path, so the failure hook is the only release. I read this code and did not run it. It needs one hook test: a slot skill whose Skill call fails before launch leaves occupancy at zero.

## K3 Batch prep cap

Where composition happens: prep subroutines write a batch assignments file, then call `batch-lane.ts create`. `validatePartition` (`batch-lane.ts:93-128`) checks coverage and the unit count cap (`:120`). `emitHandoffs` (`:165-210`) is the one writer for create and repair. It stages every handoff in a temp dir and copies only if all pass.

Options:
- O1 Size check in `emitHandoffs`, fail the whole emit. Prep re-partitions.
- O2 `batch-lane.ts` splits an oversize batch itself.
- O3 No prep check. Rely on the injector failing at dispatch.

Recommendation: O1, with no split rule.

- Compute size by calling the same build function the injector uses, on the staged handoff, with the worker body included as the slot renderer does (`inject-context.ts:240-261`). Same function means no estimate and no margin beyond the limit itself.
- On failure name the batch id, size, limit, unit count and the largest unit. Nothing is written, which keeps the existing rule that a failure leaves no handoff files behind. No slot is taken.
- No split rule because the numbers say there is nothing to split. The largest real batch is 88,952, which is 32% of 280,000 (F5). Eleven of twelve workers cannot reach the limit with every subroutine loaded (F6). write-batch at the largest configured cap of 10 is 210,619 (F7). O2 would add partition logic to both create and repair for a case that has not occurred. Create mode takes declared batches, so an automatic split would also change what prep declared.
- A commit test replaces the split rule: for each batch worker, build the worst case at its unit cap and assert it is under 280,000 minus a handoff reserve of 30,000 (p99 handoff is 15,918, F2). The all-types case must not be the assertion for write-batch, because 263,137 fails the reserve while no real batch can reach it.
- One unit that alone exceeds the limit: same failure with reason `unit-over-limit`. It cannot be split, so it goes to the operator. Today this is only possible through a unit brief (F9).
- O3 is rejected as the only check because it fails after slots are claimed and sibling batches have started.

## K10 Handoff placement

Options:
- O1 No special rule. The handoff is the first text of the build and may span pages.
- O2 Cap handoff size at validation.
- O3 Give the handoff its own page.

Recommendation: O1, plus one rule for long lines.

- The injector puts the handoff first (`inject-context.ts:235`) and the page cut is by line break. A 60,176-character handoff (F3) fills pages 1 to 3 and the rest follows in order. Nothing breaks.
- The real failure case is a single line longer than one page. It cannot be cut at a line break. A hard cut would put a break inside a JSON string in the delivered prompt. Rule: a line over the page size fails with `line-over-page file=<f> length=<n>`. This covers subroutine and library lines too. The longest handoff line on disk is 13,843, half a page (F4).
- The commit test should assert that no injected source file has a line over the page size.
- O2 adds a second limit that the total already enforces. O3 wastes a page for the p50 handoff of 2,108.

## K9 Dead rule

Options:
- O1 Delete the sentence.
- O2 Replace the marker with one the injector emits.

Recommendation: O1.

- The marker appears in one place in `.claude`: `skill-shape-contract.md:79`. No code or test reads it.
- The rule describes a state that cannot occur after this chart. A failed page cancels the call (F1), so no worker starts without its context.
- The rule's remedy would repeat the defect. A worker running the injector through Bash gets output over 30,000 characters persisted with a preview.
- O2 keeps a self-repair path inside the worker. That is a fallback, and the taken delivery decision is fail loud.
- The same line says "the single SKILL.md `!` line". That wording changes with the page lines and should be edited in the same commit.

## Pitfalls

- P1 The host error text repeats the whole `!` command before the message (F1). Keep the page command short so the message is easy to find.
- P2 stderr merges into stdout. An injector warning counts toward a page and can push it over. Warnings should be errors or absent.
- P3 The host trims the trailing newline of each page. The live comparison must ignore whitespace at page joins.
- P4 Pretool and prep check one build, the injector builds again later. Files can change in between. That is why the injector failure stays (K2 O2).
- P5 The orchestrator may retry a failed Skill call. A size failure is not transient. I did not find a rule either way.
- P6 write-batch has the least room. A new unit type or a larger library moves 210,619 up without any batch changing.

## Missing forks

- M1 The build must be an importable pure function that returns text or a typed error. Today it is a script that calls `process.exit`. K2 pretool, K3 and the commit test all depend on this. It should be decided first.
- M2 One home for the limit and page size, read by the injector, batch-lane and the tests.
- M3 Orchestrator rule for `context-over-limit` and `line-over-page`: report, do not retry (P5).
- M4 Fog: design-variant-batch brief sizes (F9). This is the only path to a single unit over the limit.

## Locks touched

- L1 single `!` line: already superseded for page lines. The K9 edit touches the same contract line.
- L2 batch-concurrency, occupancy released on SubagentStop: not changed, but incomplete for this path. Release on a pre-launch failure runs through PostToolUseFailure and needs the test named in K2.
- Batch worker contracts (two turns, Read and Write on `work.items`): unchanged.
- batch-lane rule "a failure leaves no handoff files behind": kept by putting the check inside `emitHandoffs`.
- hooks-reports-import library-load-residual: kept. Hooks and batch-lane call the skill-owned build function. They do not load libraries themselves.
