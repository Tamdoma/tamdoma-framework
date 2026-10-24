# Leaf review B: disagreements

Draft references below are under `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/in-phase-repair/`. Framework evidence is repo-relative. No product changes or tests were run.

## F1. The local blocking-text inventory missed the provider builder

**Draft:** `repair-before-halt/brief.md:5`, `:12-16`, `:26`; `repair-before-halt/design.md:95-100`, `:105`.

**Correction:** Add `arch-discover-providers/subroutines/finalize/build-providers-file.md` to owned surfaces. Narrow its blanket retry/input-edit ban so malformed agent-written observations return to their producer under the shared rule. Preserve ranking decisions and genuine sourcing shortages. This needs a reference to the rule, not a new local loop.

**Evidence:** The builder instruction explicitly says “do not retry, patch inputs, or re-rank,” including `PROVIDERS_SCHEMA_INVALID` and `PROVIDERS_GBP_INVALID`, and even names a corrected or null observation as the remedy (`.claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md:24`). The search producer authors those observations, requires malformed/unconfirmed profile URLs to become null, and writes the observations file (`.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md:16`, `:18`). Search and build run within the same skill's default sequence (`.claude/skills/arch-discover-providers/SKILL.md:97`). This is an in-phase producer defect, not a formal gate or closed-phase re-entry.

## F2. Broadening halt.md alone does not route ordinary stops into it

**Draft:** `repair-before-halt/brief.md:26`, `:39`, `:45`; `repair-before-halt/design.md:18`, `:90-105`.

**Correction:** Add a narrow routing reference for agent-produced in-phase failures before operator triage. Own the relevant routing row and triage entry point, or narrow the completion claim and explicitly leave ordinary non-HALT stops uncovered. Merely making halt.md say “every HALT or stop” does not make its callers send every stop there. Keep gate and phase-close triage rules unchanged.

**Evidence:** The runbook routing table sends “Skill returns HALT” to halt.md, but “Step ends with problems” to residue-triage.md (`.claude/workflow/orchestrator.md:93`, `:95`). Residue triage includes failed checker complaints and execution failures, and makes operator `fix` the route to repair (`.claude/workflow/orchestrator/residue-triage.md:5`, `:23`, `:31`). There is a concrete non-HALT path: satellite loaders are explicitly ordinary failed steps, and prep stops on any nonzero exit as well as HALT (`.claude/skills/write-satellite-content/SKILL.md:113`, `.claude/skills/write-satellite-content/subroutines/phases/prep.md:42`). The draft's own purchase-facts rationale recognizes this distinction, but it is not unique to that site.

## F3. Local exhaustion must not restart the repair budget at the orchestrator

**Draft:** `repair-before-halt/brief.md:32-35`, `:39-43`; `repair-before-halt/design.md:39-42`.

**Correction:** Explicitly require the orchestrator to read the failed dispatch's round record and carry the same check/artifact budget forward. An exhausted `HALT: INCOMPLETE` must propagate as exhausted, not qualify for another two rounds. Count a local attempt and a producer re-dispatch against the same maximum. Use the existing logs and records, without adding a store.

**Evidence:** The draft records local rounds in the execution log but says the orchestrator counts from dispatch records. These are different evidence surfaces. Skills write their log to `handoff.outputs.log_path` (`.claude/skills/_shared/common-boilerplate.md:69`), while the existing HALT rule supersedes failure through a later same-skill dispatch (`.claude/workflow/orchestrator/halt.md:20`). Neither existing rule supplies a unified attempt count. Without an explicit join, a compliant implementation can give two local rounds followed by two new parent rounds, or repeat that sequence. The missing condition belongs in the shared rule and is referenced by halt.md.

## F4. The mandatory producer-then-halted-skill sequence duplicates same-owner repair

**Draft:** `repair-before-halt/brief.md:40-41`; `repair-before-halt/design.md:110-112`.

**Correction:** When a producer rerun is also the halted skill and completes the original check successfully, use that result. Re-dispatch the halted consumer separately only when it is a different operation that remains unfinished. Preserve fresh handoff/log identity and run only the smallest safe route. Do not require two whole-skill executions for one self-produced defect.

**Evidence:** The current supersession rule requires a later same-skill dispatch, not two (`.claude/workflow/orchestrator/halt.md:20`). Route entries execute in order without skipping or substitution, so a redundant rerun can repeat every operation in the route (`.claude/skills/_shared/common-boilerplate.md:87`). The fork already accepts the smallest-safe-operation principle (`issues/chart/in-phase-repair/forks/repair-rule.md:27`). The unconditional two-step requirement contradicts that principle and can add model cost or repeat unrelated work.

## F5. Exhaustion cannot always name something the operator must supply

**Draft:** `repair-before-halt/brief.md:35`, `:43`; `repair-before-halt/design.md:42`.

**Correction:** Keep the taken decision's exhausted `HALT: INCOMPLETE`, but require remaining findings and any genuinely missing operator-supplied dependency, explicitly allowing “none.” Enter missing-input gathering only when there is a missing input. Otherwise return exhausted failure with its evidence and no acceptance. This does not reopen the chosen round count or HALT code.

**Evidence:** All four repair-test conditions can still hold when an agent fails twice. That does not create a missing fact or decision. The existing missing-input path specifically extracts missing inputs, asks the user to provide them and waits for complete information (`.claude/workflow/orchestrator/halt.md:59`, `:64`, `:82`). Sending every exhausted repair or failed repair test into that path asks for facts that may not exist or may already be available. It makes the draft's “what the operator must supply” criterion impossible for an ordinary persistent writing defect.

## F6. Purchase-facts repair must distinguish mismatch from checker input failure

**Draft:** `repair-before-halt/brief.md:53`.

**Correction:** Apply verbatim re-emission to a confirmed spec/record mismatch against a readable, complete authoritative record. Route missing/unreadable/invalid source data or invocation errors by their actual cause under the shared rule. Do not direct every nonzero exit to the same copying operation, and do not mislabel a remaining source/checker error as a purchase-facts mismatch.

**Evidence:** The checker returns 1 for differences but 2 for usage or `InputError` (`.claude/skills/write-content/scripts/check-purchase-facts.ts:84`, `:89`, `:94`). It also explicitly rejects missing files and malformed source/spec input (`.claude/skills/write-content/scripts/check-purchase-facts.ts:23`, `:32`, `:45`, `:51`). The prep contract already separates absent records, incomplete facts and complete records (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:690-693`). The new criterion should preserve that distinction rather than extend the old blanket nonzero handling into a blanket repair.
