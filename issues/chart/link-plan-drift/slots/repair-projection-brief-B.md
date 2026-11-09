# Fork notes brief: repair-projection (slot B)

You are slot B for the chart door (slot A, t3k) in /home/ivan/Work/infra/tamdoma/framework, full autopilot. Work read-only except your return file.

## Task

Write blind notes for this fork, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange` (the paragraph defining the five parts of a returned peer file). Your own position, not a review.

## Fork

/home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/forks/repair-projection.md, sections `## Question` and `### Carries`: which shared projection builds every writer-facing client_link, and is the repair brief validated at write (#572).

Settle at minimum: every writer of a writer-facing brief that sets `client_link` (prep, each repair base in verify-network repairBrief, any swap or rebalance path); whether the fix is one shared projection, a strip at the copy site, a schema change, or validation at write; where validation belongs (verify-network before write, assembly only as today) and what it halts with; how the batch workers' improvised fallback to prep briefs is removed; and the proof that a body-link topn repair brief now passes `assemble-page.ts`'s schema check.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#572`.
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/forks/signposts.md.
- Live surface: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (repairBrief and the repair write), prepare-briefs.ts (clientLinkFor, brief validation), assemble-page.ts (brief schema check), data/page-brief.schema.json, `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (body_link_planning), write-satellite-batch and write-satellite-content subroutines for repair units, and the closed leaf brief-plan-projection.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/slots/repair-projection-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/slots/repair-projection-B.md"
