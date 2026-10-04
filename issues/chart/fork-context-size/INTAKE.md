# Intake: fork-context-size

## Scope
Every forked handoff skill starts with its full injected context (handoff, principles, kit, route libraries, route subroutine docs), or with a step it cannot skip that loads it, whatever the size. Standalone issue, completion owner for #122. Operator priority: first, ahead of form-uploads.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#122
- Operator: 2026-10-04 session messages below

## Source: Tamdoma/tamdoma-framework#122
# Forked skills start without their injected context when inject-context output exceeds ~30KB (persisted to file, 2KB preview)

Source: Tamdoma/tamdoma-framework#122
URL: https://github.com/Tamdoma/tamdoma-framework/issues/122

Unverified intake.

## Observation
Handoff skills load their context through the single SKILL.md `!` line, which runs `inject-context.ts` (handoff + principles + kit quickref/contracts + route libraries + route subroutine docs). When that output is large, Claude Code does not put it in the forked skill's first prompt. It replaces it with:

```
<persisted-output>
Output too large (39KB). Full output saved to: ~/.claude/projects/<project>/<session>/tool-results/<id>.txt
Preview (first 2KB):
## Handoff
...
```

The worker only receives the full context if it decides to Read that file. Nothing in SKILL.md or the boilerplate tells it to.

Evidence from one consumer repo (Stopsol), across every forked-skill transcript on disk (Claude Code 2.1.263 to 2.1.285):

- 34 forked-skill runs had their injected context saved to a file. The smallest was 30.6KB.
- **16 of 34 never read the saved file** and ran on the 2KB preview plus whatever they opened themselves. Examples: arch-create-ia 36.8KB (6 of 6 runs on 2.1.268 and 2.1.274), dev-build-astro 44.4 to 68.9KB (5 runs), design-create-compositions 38.1KB (2 runs), design-create-mockup 109.3KB, test-audit-deliverable 47.5KB, arch-create-analytics-config 79.7KB.
- 18 of 34 did read it, some only in partial slices (offset/limit).
- The 2KB preview can also cut the handoff itself. A 2.4KB handoff (arch-create-ia, 2026-10-04) was cut mid-`objective`. Step 0 re-reads the handoff, but principles, kit, libraries and subroutine docs exist only in the saved file.
- Large inline injections of 60 to 92KB were seen for batch workers (write-batch, dev-extract-batch, dev-assemble-batch), so the batch slot path behaves differently from the `!` line path.

Measured `inject-context.ts` output plus SKILL.md body for every skill route on the current release (`dbfc9b7`), using a minimal handoff:

- 212 skill routes measured.
- 87 are over 30KB, 55 are over 40KB, and 8 are over 100KB.
- The largest are dev-build-astro default (225KB), write-content default (159KB), dev-build-astro targeted (117KB), page-assembly-finalize (103KB), write-content targeted/prep (~102KB) and arch-create-analytics-config default/plan (100KB).
- arch-create-ia: default 49KB, national-brand 82KB, ecommerce 78KB.

So most heavy phase skills now start without their principles, libraries and subroutine documents unless the model chooses to open the saved file.

## Location
- `.claude/skills/_shared/scripts/inject-context.ts`: `buildContext` concatenates all sections with no size handling.
- The `!` line in every `argument-kind: handoff` SKILL.md.
- Claude Code forked-skill execution (`context: fork`, background by default since 2.1.218). Observed on 2.1.263 to 2.1.289.

## Reproduction
1. On release `dbfc9b7`, invoke any handoff skill whose route injects more than ~30KB. Example: `Skill(arch-create-ia, <handoff>)` with route `default`, local-business-website `information-architecture` phase.
2. Open the fork transcript `~/.claude/projects/<project>/<session>/subagents/agent-<id>.jsonl`. The first message contains `<persisted-output> Output too large (...)` with a 2KB preview instead of the injected context.
3. Check whether the worker's tool calls include a Read of the `tool-results/<id>.txt` path. In this repo, 16 of 34 runs did not.

Frequency: every invocation whose injected output is over ~30KB.

## Expected behavior
Every forked skill run starts with its full handoff, principles, kit, route libraries and route subroutine docs in context, or a step it cannot skip that loads them. That should hold whatever the injected size, without relying on the model choosing to open a saved file.

## Urgency
High. This affects phase quality across the website blueprint (IA, analytics, compositions, mockups, Astro build, content), with no error or log signal. Workaround: none enforced. Some runs recover by chance by reading the saved file. `hooks:verify` does not cover it.

## Source: operator 2026-10-04
"I just added another issue, I pulled it from GitHub. Look at it and see where we can put it. This one is much more detailed and I need a detailed territor map and detailed charting to make sure we don't miss anything. This one is very important and I would prioritize that one first."

"For that one, I would also use slot C consultant, which should be Fable five point one with high effort."

"I think this one is about the file size inside of the framework when injecting as sub through subcommands."

"Also we need to chart out rewriting the skills and libraries and everything that is being injected because I need all of that to be relevant for the new Opus five point five and sonet five point five era."

"But that could be its own chart as is it is mentioned in the issue we probably have to go skill by skill in the chart, and each one should pass all of the existing tests"

## Agent findings
- (A) No existing chart, open leaf or closed leaf carries Tamdoma/tamdoma-framework#122. Related prior charts, read as context and locks: skill-fork-lifecycle (handed off 2026-09-18, forked-skill completion), skill-lane-argument-kind (held 2026-09-15, argument-kind contract and the single inject-context `!` line), design-homepage-variants (handed off 2026-09-23, fork context-trim), hooks-reports-import (handed off 2026-09-13, fork library-load-residual).
