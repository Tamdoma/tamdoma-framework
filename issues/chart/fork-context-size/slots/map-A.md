# Map A: fork-context-size (#122)

Measured 2026-10-04 at HEAD 89714d0ae, Claude Code 2.1.289, minimal handoff `{"objective":"measure"}`. Scratch measurement script in the session scratchpad, not in the repo.

## Findings

F1. The size source is `inject-context.ts` `buildContext` (`.claude/skills/_shared/scripts/inject-context.ts:97-238`). It pushes Principles, Quick reference, Contracts, every route library, Docs declarations, batch Unit briefs and Subroutine docs, unshifts Handoff first (:235) and joins with `\n---\n\n` (:237). No size handling, no end marker.

F2. Claude Code mechanism (binary 2.1.289, minified bundle): the persist function wraps overflow as `<persisted-output>` + `Output too large (<size>). Full output saved to: <path>` + `Preview (first 2KB)` (preview constant `wxe=2000`) + `</persisted-output>`. A settings description in the same binary says Bash output is inline up to 30000 characters by default, "values clamp to 4000-128000", with the rest saved to a file and a preview plus path. Docs (code.claude.com tools-reference, "Output limits", quoted in `issues/closed/skill-lane-rebuild/chart/INTAKE.md:1170`) say the same for the Bash tool. The setting is `bashOutputMaxChars` in settings.json (present in the 2.1.289 binary, documented at code.claude.com/docs/en/settings-reference). `BASH_MAX_OUTPUT_LENGTH` (env-vars doc) only sizes the read-back window unless the setting is unset. The skills doc (code.claude.com/docs/en/skills) says `!` output past an "inline ceiling" arrives as file path plus preview, but does not say it is the same ceiling.

F3. The limit counts the `!` output only. The SKILL.md body is prompt text, not command output. The issue's 87/55/8 counts add body to output. Output alone:
- 212 handoff routes in 59 non-batch handoff skills (191 forked, 21 non-forked dev-build-emdash/dev-build-redirects routes, all under 12KB).
- 47 routes in 16 skills exceed 30,000 bytes of output: dev-build-astro 8, test-audit-technical-seo 10, arch-create-analytics-config 6, arch-create-ia 4, write-content 4, design-create-compositions 3, design-create-mockup 2, test-audit-backlink-portfolio 2, and 1 each for arch-create-wireframe, arch-design-landing-wireframe, design-create-components, meta-create-skill, meta-update-skill-subroutines, test-audit-deliverable, test-audit-journey-strategy, write-draft-landing-copy.
- 2 routes exceed the 128K clamp ceiling: dev-build-astro default 208KB and write-content default 137KB. Raising the cap alone cannot cover them.
- Largest by output: dev-build-astro default 208KB, write-content default 137KB, dev-build-astro targeted 99KB, arch-create-analytics-config default/plan 87KB, dev-build-astro page-assembly-finalize 85KB, write-content targeted 81KB / prep 80KB, arch-create-ia national-brand 73KB, design-create-compositions default 72KB.

F4. What dominates: route libraries and subroutine documents, not handoff or principles. dev-build-astro default: libraries about 80KB (content-separation-patterns.md alone 28KB) plus subroutine docs. write-content default: one subroutine (Extract Unit Specs) 32KB. arch-create-analytics-config default: contracts 18KB, goal-event-mapping.md 11KB, two subroutines 12KB and 8KB. Principles are 1-3KB, handoff is tiny in the measure but real handoffs reach 2.4KB+ (issue: a 2.4KB handoff was cut mid-objective by the 2KB preview).

F5. Batch slots render the whole worker body through one `!` line: `make-batch-slots.sh:32` writes `inject-context.ts --render <member> "$ARGUMENTS"` into each `meta-batch-slot-N/SKILL.md`, and `renderSlot` (`inject-context.ts:240-262`) replaces the worker's own `!` line with `buildContext` output and prints the full worker body. So slot output = worker body + context + unit briefs, and grows with the number of unit briefs in the handoff (`inject.create`). Static per-route measurement cannot bound it.

F6. The issue's "60-92KB inline for batch workers" conflicts with a recorded live run: `issues/closed/batch-dispatch-lane/batch-startup-permissions/implementation/report.md:25` and `plan.md:10` show `/write-batch` and `/meta-batch-slot-1` prompts containing `<persisted-output>`. The inline observation is unexplained. Candidates: a different dispatch path at the time, a Claude Code version difference, or the cap being per-command with a different budget. Needs a real call.

F7. Dead fallback contract: `.claude/workflow/skill-shape-contract.md:79` says a worker whose context lacks the `<!-- BEGIN INJECTED LIBRARIES -->` block must run the injector itself. Nothing emits that marker (0 matches under `.claude/skills`). So the documented recovery can never trigger correctly: every worker "lacks" it.

F8. Step 0 in skill bodies (`arch-create-ia/SKILL.md:236-242`, shared rule `_shared/common-boilerplate.md:66`) re-reads the handoff only. Nothing tells the worker to read a persisted file, and no step reloads principles, kit, libraries or subroutine docs.

F9. Batch workers are `allowed-tools: [Read, Write]` (skill-lane-rebuild A2 lock, no Bash). Any fix that asks the worker to run the injector itself fails there. Read of the persisted path is allowed. 3 of the handoff SKILL.md files mention no Bash at all.

F10. No hook, test or verify step covers injected size or persisted output. `grep persisted-output|tool-results|Output too large` under `.claude` returns nothing. `hooks:verify` (`package.json:163-164`) has no size check. `validate-log-route.ts:13` only mirrors subroutine resolution.

F11. A live harness exists: `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`) used by `run-slot-scratch.ts` launches a scratch `claude -p`, invokes a slot skill and records `child_transcript_path`. A regression check that reads the fork's first prompt can reuse it.

F12. The rest of the prompt is not free: skill-lane-rebuild measured a ~30k-token subagent baseline before injection (`INTAKE.md:686`) and flagged cache creation cost of inlined prompts (`:621`). 208KB is about 50k tokens. Full delivery of the largest routes is a cost choice, not only a correctness fix.

## Forks

Q1. Delivery mechanism. How does the full context reach the fork at any size?
- a. Keep one `!` line, emit under the cap by moving bulk out: inject an index of exact paths plus a hard first step that Reads them all, with a hook gate that blocks other tools until each listed path is read in the fork.
- b. Split output across several `!` lines, each under the cap (fixed `--part N` lines, empty parts print nothing). Works only if the cap is per command and the prompt has no total cap. Needs a probe.
- c. Accept persistence and make reading the saved file mandatory and checked (hook on the fork's first tool calls, or SubagentStop/Stop gate that fails a run with no Read of its `tool-results/<id>.txt`).
- d. Raise the inline cap through `bashOutputMaxChars` (max 128000) in consumer settings. Fails for the 2 routes above 128K and for growing batch renders, and widens every Bash result.
- e. Shrink every route under 30K (trim libraries, split routes). Overlaps the skill-model-rewrite chart and breaks again on growth.
Recommend a or b, decided after the Q-probe below. c keeps model reliance and the double read. d and e do not meet "at any injected size".

Q2. Where does enforcement live? Hook gate inside the fork (PreToolUse with agent identity), a completion gate (SubagentStop) that fails the run, or the injector alone. Depends on what hook payloads expose for forked skills on 2.1.289 (agent_id, transcript path).

Q3. What proves it and catches regression? Options: static gate in `hooks:verify` that runs every route and every batch worker through the injector and asserts the delivered shape (per-part size or index form), plus one live scratch run per lane (normal `!` and slot `--render`) through `session-trace.ts` asserting the fork's first prompt holds the full context or the gate fired. A static size gate alone cannot see Claude Code changing its cap.

Q4. Batch slot path. Same mechanism as normal skills, or its own? Unit briefs scale with the batch, and the slot prints the whole worker body. Settle after the F6 probe.

Q5. Handoff placement. The handoff is first and the 2KB preview cut a 2.4KB handoff. If persistence can still happen in any option, should the handoff always arrive whole (own `!` line or worker reads it in Step 0 as today)?

Q6. The dead `BEGIN INJECTED LIBRARIES` rule (F7). Replace it with the chosen mechanism's real marker, or delete it.

Q7. Cost. Is full injection of 208KB/137KB routes acceptable per fork, or does this chart also set a size budget per route with the excess moved to on-demand reads? Boundary with skill-model-rewrite: that chart rewrites content. This chart guarantees delivery whatever the size.

## Probes before forks settle

P1. Fresh `claude -p` scratch session on 2.1.289 with a throwaway skill (`context: fork`) holding two `!` lines that each print 25KB, and a third case printing 40KB: does each line persist separately, and is there a total cap? Also one `--render` slot run with a large batch handoff to explain F6.
P2. Hook payloads for a forked skill: does PreToolUse inside the fork carry agent_id and the child transcript path? Does SubagentStop fire for `context: fork` skills and can it block?
P3. Whether skill `!` output reads `bashOutputMaxChars` (set it to 50000 in the P1 scratch config and rerun the 40KB case).

## Pitfalls

- Counting body + output (issue's 87) instead of output alone (47). The fix target is output.
- A static size gate passes while Claude Code lowers the cap. Check the delivered prompt, not only bytes.
- Batch renders grow with unit briefs. Route-level measurement misses them.
- Workers without Bash cannot self-run the injector (F9).
- A gate on "first tool call must be Read" breaks skills whose first action is legitimately another Read. Gate on "listed paths read before Write", not order.
- Tests that compare `--render` output byte for byte (`hooks/tests/slot-render.test.ts:82-89`, `direct-variant-route.test.ts:138`, `write-satellite-content/test/batch-sentinel-instruction.test.ts:82`) change with any output shape change.
- Consumer repos run their own Claude Code versions (issue saw 2.1.263-2.1.289). The mechanism must hold on the versions consumers run, or the framework must pin a minimum.

## Split

One destination, one issue. Likely leaves after forks settle: (1) delivery mechanism in inject-context plus SKILL.md `!` template and `make-batch-slots.sh`, (2) enforcement hook and contract text (`skill-shape-contract.md:79`, boilerplate Step 0), (3) static gate plus live regression check. (2) and (3) depend on (1)'s shape. skill-model-rewrite is a separate chart and does not block this one.

## Locks read

- skill-lane-argument-kind / skill-fork-lifecycle argument-kind-lock: single inject-context `!` line on bare `$ARGUMENTS`, no third shell line, no `|| true`. Option Q1b adds `!` lines and needs that lock reopened by the operator.
- skill-lane-rebuild A2: batch workers Read/Write only, no Bash.
- hooks-reports-import library-load-residual: per-subroutine loading moved to inject-context. A narrower loading contract is new skills-chart intake (this is that intake).
- design-homepage-variants context-trim K2-A: variant workers get a short contract plus exact readable paths. A precedent for Q1a.
