# Fork notes brief, slot B: build-gate-port / gate registration

You are slot B, a consultant to the chart-issues door (A) for chart build-gate-port in /home/ivan/Work/infra/tamdoma/framework. Write blind fork notes: your own position, not a review of anyone.

## Task

Answer the one question in /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/forks/gate-registration.md (sections `## Question` and `### Carries`). Inspect the live surface on framework main yourself (for example `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`, `verify-csp-freshness.ts`, the runner `run-verification-gates.ts` and its library, the blueprints that dispatch development-build-verify, and the gate-binding tests). Judge from the systems view: what each option removes, what it could break or invite later.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/INTAKE.md
- Question, carries, locks and related fork paths: the fork file above, and every path its Carries name.
- Do not read build-gate-port/forks/gate-registration.md `## Findings` or `## Taken` (empty now; if text appears there, skip it) or any other slot's notes under build-gate-port/slots/.

## Note shape

Follow the note definition in /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/questions.md, section `## Blind peer exchange`, the paragraph beginning "For the opening map": five parts per question: the pick with its reason and cost; each rejected option with its reason; the evidence with tier, source (path with line, or URL) and date; the pitfalls with what removes each; any question you would ask that the fork does not ask. Short plain sentences.

## Reading rule

Read process text by named section: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Code and data you inspect as evidence are not process text.

## Return

1. Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/slots/gate-registration-B.md
2. Then run: hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/build-gate-port/slots/gate-registration-B.md"
