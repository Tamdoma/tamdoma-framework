# Opening map brief: parity-settle-wait (slot B)

You are slot B, a consultant to the chart door (slot A, hc terminal t3k). Build your own territory map for this chart, blind: do not read any other file under /home/ivan/Work/infra/tamdoma/framework/issues/chart/parity-settle-wait/slots/ except this brief.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when reading process text. You still choose your own evidence and may locate other needed sections under the same rule. Source code under study is the subject of the work and may be read in full.

## Intake

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/parity-settle-wait/INTAKE.md (sections "Source: Tamdoma/tamdoma-framework#579" and "Source: operator door pane t3k 2026-11-09"). Destination repo: framework (/home/ivan/Work/infra/tamdoma/framework).

## Live surface

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts (runScenario, runParity, sectionBoxes, hiddenContent, selfTest)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/test/variant-parity-fixtures/ (all fixtures; fail-fallback-never-runs, fail-end-state, scroll-reveal, interaction-triggered in particular)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md (the production gate that runs the same script on real builds)
- /home/ivan/Work/infra/tamdoma/framework/package.json scripts `test:variant-parity`, `framework:verify*`
- Whatever writes `_motion-record.json` records in production (locate it): the record's `wait` actions are record data, not code.

## Existing locks

- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/parity-settle-wait/forks/signposts.md (section "Taken", including the 2026-11-09 correction).
- Prior operator decision on browser-test sleeps, 2026-10-11: /home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-flow/forks/flake.md section "Taken" (each fixed sleep that precedes a state read becomes a bounded wait on that state; observation windows stay windows; one total deadline per attempt at test scale, 100 ms polls, elapsed time recorded; retries and quarantine without a cause are off route). That decision scoped playback-probe.mjs and motion-probe.mjs; verify-variant-parity.ts was named but not in scope.

## Task

Write a territory map, proportional to the work, covering:

1. The material forks that change the outcome, each with its options, what each option could break or invite later and not only now, and your pick with reason and cost.
2. Questions a practitioner would ask (Playwright waiting, CSS transitions and scroll-driven animations under CPU starvation in headless Chromium). Name outside sources with URL and date read, or the searches that found nothing stronger.
3. Pitfalls over the work's lifetime with what removes each (a part of the option, a probe before handoff, a done-criterion, or an operator step).
4. How the fix is proven deterministically (a red-before / green-after case that does not depend on machine load), and whether the suspected cause can be reproduced now (for example by CPU load or CDP CPU throttling); if you run a reproduction, record command, result and limits.
5. Proposed leaf split and done-criteria sketch.

Cite file and function (not line numbers where a function name suffices) for repository claims, with tier per claim (operator, practitioner, better-than-training, model-knowledge).

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/parity-settle-wait/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/parity-settle-wait/slots/map-B.md"
