# Seeded Framework Issue

## User Intent Snapshot

- Requested change: Make the `consult-issue` skill (both the Claude and Codex copies) actively context-aware of the host codebase across every phase it runs. Every consultant pass — initial independent positions, rebuttal addendums, and synthesis — must scan how the host codebase actually works (its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code are placed, and extension points) and then work within that codebase's own infrastructure where possible.
- Outcome sought: Consultant positions, rebuttals, and the synthesized `plan.md` reflect what the host codebase already provides — whatever that codebase happens to be — and prefer using its own infrastructure, naming conventions, abstraction types, and placement patterns to inventing new ones or importing patterns from unrelated codebases.
- Why this matters now: Without an active scan, the dual-consult workflow produces technically coherent plans that quietly clash with the host codebase's conventions, scripts, modules, and folder layout, forcing rework during implementation.
- Constraints and exclusions: Do not add new mental models, new phases, new file roles, or extra ceremony. The scan must remain an in-line expectation on every existing pass — initial independent position, rebuttal, and synthesis — not a new dedicated pass or artifact. The rule's wording must not name any specific framework or stack, so it applies uniformly to any codebase the skill is run inside; the behavior it mandates, however, is context-specific to whichever codebase the skill is currently running in.

## Observed Symptom

When `consult-issue` is run inside any host codebase, every pass — initial independent positions, rebuttal addendums, and synthesis — treats the phase brief (`plan.md`, optionally the sibling `planning/plan.md`) and the peer consultant file (when relevant to the pass) as the primary inputs and relies on each agent's general engineering taste to fill in the technical approach. The skill never tells the consultants to look at the host codebase itself first. Recommendations end up shaped by what the agent generally considers a clean solution, or by patterns from unrelated codebases, rather than by the actual modules, scripts, runtime layout, naming conventions, build pipeline, or extension points present in whichever repo the skill is being run inside. Rebuttal addendums inherit the same blind spot: they argue against the peer's position without re-grounding the disagreement in the host codebase's actual infrastructure.

## Expected Behavior

Regardless of which codebase `consult-issue` is invoked in, every pass — initial independent positions, rebuttal addendums, and synthesis — should begin by actively scanning how that host codebase works (its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, the patterns it already uses for where to put documents, scripts, and code, and its extension points) and then keep its recommended direction inside that codebase's own infrastructure wherever possible. Reusing or reshaping the existing infrastructure should be the default; introducing new parallel infrastructure, new naming conventions, new abstraction types, or new placement locations for documents/scripts/code should only happen when the phase brief explicitly invites it or when the existing infrastructure genuinely cannot meet the requirement, and that justification should be visible in the consultant output. Rebuttals must judge the peer's position against the same host-codebase reality, not against an abstract ideal.

## Violated Framework Intent

The `consult-issue` workflow is meant to produce decision and execution briefs that are immediately actionable inside whichever codebase the skill is invoked in. It already enforces a "lowest net complexity" complexity posture and prefers reuse over parallel paths. That intent implicitly requires the consultants to discover and respect the host codebase's infrastructure, but the skill never says so out loud. Independent positions and synthesis are therefore allowed to drift from the host codebase's reality without violating any written rule.

## Why This Is Framework-Owned

The defect is in the skill contract itself, not in any single host codebase. The same gap shows up regardless of which codebase the skill is run inside, because it is the workflow definition that decides what the consultant passes are required to consider. The skill can be fixed in its own source without knowing any host-codebase internals — the rule has to be written without referencing any specific framework or stack, while still requiring the consultant to be context-aware of whichever codebase it is currently running in.

## Broken Systemic Contract

The `Standard Review Sequence`, `Synthesis Rule`, `Attach Flow`, and `Portable Seed Report Import Flow` enumerate exactly which artifacts each pass must read (`plan.md`, sibling `planning/plan.md` when in implementation, the peer consultant file when relevant to that pass). None of them require the consultant to first scan the host codebase or to ground its position, rebuttal, or synthesis in the infrastructure that codebase already has. The result is an under-specified contract that holds across every phase of the workflow: a consultant can satisfy every written requirement of any pass — initial independent position, rebuttal addendum, or synthesis — while ignoring the codebase it is operating inside.

## Scope Of The Framework Problem

In scope:

- The `consult-issue` skill definition as it ships in both the Claude global skill folder and the Codex global skill folder.
- The instruction wording that governs how independent positions and synthesis treat the host repo's existing infrastructure.

Out of scope (explicitly excluded):

- Adding new phases, new file roles, new mental models, or new ceremony.
- Refactoring the existing sections beyond what is needed to land the new instruction.
- Changing the `seed-issue`, `implement-issue`, `check-issue`, or `merge-issue` skills.
- Any host-repo-specific cleanup or convention work.

## Recommended Direction

Add a single, low-overhead "host codebase scan and stay-inside" rule to the `consult-issue` skill that applies to every existing pass — initial independent position, rebuttal addendum, and synthesis — in both the Claude and Codex copies of the skill. The rule's wording must not name any specific framework or stack so it applies uniformly to any codebase the skill is run inside; the behavior it mandates is the opposite of agnostic — every pass must actively learn how the current host codebase works and then keep its recommendation inside that codebase's own infrastructure where possible. Suggested shape:

- One short rule (a few sentences, or a tight bullet list) placed where it naturally extends an existing section. The strongest candidate is to add the rule once at the top of `## Standard Review Sequence` so it visibly applies to every numbered pass below it (the two initial independent position passes, the two rebuttal passes, and the synthesis pass), and to mirror or cross-reference it from `## Synthesis Rule` so synthesis-only entry points pick it up too.
- Wording intent (not literal copy): before writing or updating any consultant artifact in this workflow — independent position, rebuttal addendum, or synthesis — scan the host codebase enough to understand how it currently works (its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code live, and extension points) and then keep the recommendation inside that existing infrastructure where possible. Reuse or reshape what is already there instead of introducing parallel paths, new naming conventions, new abstraction types, or new placement locations. Follow the host codebase's own patterns for where to put documents, scripts, and code; do not invent new locations on the side. Rebuttals must measure the peer's position against the same host-codebase reality. Only step outside the existing infrastructure when the phase brief authorizes it or when the existing infrastructure genuinely cannot meet the requirement, and make that reason visible in the consultant output.
- Apply the same wording to both the Claude and Codex versions of the skill so the contract is symmetric across consultants and across phases.

Do not introduce a new "infrastructure review lens", a new mandatory section in `claude.md` / `codex.md`, a new state prefix, or a new dedicated "infrastructure scan" pass with its own artifact. The scan must read as a lightweight, in-line expectation on every existing pass — a natural extension of the existing complexity-posture and reuse-over-parallel-paths intent — not as a new ceremony step.

## Acceptance Criteria

- The `consult-issue` skill, in both the Claude global and Codex global copies, contains an explicit rule stating that every consultant pass — initial independent position, rebuttal addendum, and synthesis — must first scan how the host codebase currently works (including its naming conventions, existing abstraction types, and established patterns for where documents/scripts/code are placed) and then keep its recommendation inside that codebase's own infrastructure where possible, preferring reuse over parallel paths, new naming conventions, new abstraction types, or new placement locations.
- The rule visibly applies across all phases of the workflow, not just one. A reader of the skill should be able to see that the same scan-and-stay-inside expectation governs initial positions, rebuttals, and synthesis alike.
- The rule's wording does not name any specific framework, stack, or repo, so it applies uniformly to any codebase the skill is run inside; at the same time, the rule requires the consultant to be context-aware of, and bound by, the actual infrastructure of whichever codebase the skill is currently running in.
- The rule lives inside an existing section (`## Standard Review Sequence` and/or `## Synthesis Rule`), not in a new section.
- No new mental models, file roles, phases, prefixes, or required artifacts are added.
- The change is a small textual addition; surrounding rules are not rewritten.
- Both the Claude and Codex versions carry equivalent wording so the contract stays symmetric across consultants and across phases.

## Constraints And Exclusions

- Do not add a new section, new heading, new state prefix, or new consultant artifact.
- Do not add a new review lens to the planning or implementation lens lists.
- Do not introduce a separate "infrastructure audit" pass, a separate gate, or a separate output requirement in `claude.md` / `codex.md`.
- Do not rephrase or restructure the existing `Standard Review Sequence`, `Synthesis Rule`, or `Output Standard` beyond the minimal insertion needed.
- Do not change unrelated skills.

## Sanitized Evidence Summary

- The dual-consult workflow defines independent position, rebuttal, and synthesis passes whose required reading list is limited to the phase brief, the inherited planning brief (in implementation phases), and the peer consultant file (in rebuttal or synthesis modes). The host repo itself is never named as a required input or constraint for those passes.
- The skill already encodes a complexity posture preferring reuse over parallel paths, but never names the host repo's existing infrastructure as the thing that reuse must be measured against.
- The same workflow contract is mirrored in the Codex copy of the skill, so the gap is symmetric across the two consultants and is therefore a framework-level, not consultant-level, defect.
