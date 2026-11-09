# Fork notes brief: recorded-pair-key (slot B)

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. The door runs under full autopilot: A picks each fork after merging your blind notes with its own. Work read-only except your return file.

## Task

Write blind notes for this fork, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange` (the paragraph defining the five parts of a returned peer file). Your own position, not a review of anyone.

## Fork question

What key decides that a recorded `04-content/link-plan.json` / `04-content/dilutors.json` pair is still valid on a network-plan rerun (#574)? Today `network-plan.ts` planSites reuses the recorded pair whenever a plan is recorded and no update cycle is open, never comparing it with the redrawn sitemap or other inputs. Say what the rerun compares, what it does on a match and on a mismatch, and what it must never do to already-written content.

## Permitted context

- Intake (verbatim reports, including the reporter's measured slug-equality patch): /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#574`.
- Signposts (locks, A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/forks/signposts.md. Binding here: 4a fix forward, no new repair commands; 5a remove the failure class at its source, recorded reuse keyed to its inputs; 6a a check whose failure would ship silent wrong output halts with a named fix, no waiver flags.
- Shared opening map you co-wrote: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/map-merged.md, section `## link-plan-drift`, and `## Systemic classes`.
- Related forks in this chart (questions only, none taken): forks/reservation-size.md, forks/withdrawn-link-check.md, forks/repair-projection.md under /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/.
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts (planSites, checkDrift), link-allocator.ts, link-plan-contract.ts, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/site-draws.ts, and their tests. Earlier leaves: issues/closed/recorded-plan-fit/ (and any closed leaf you find relevant).

Questions to settle in your notes, at minimum: is allocation deterministic enough that a full re-derive compared modulo timestamps is a sound key; what a slug-only key misses (client target URL, placement, anchor type, eligible citations, page kind); what happens to sites whose content was already written against the recorded pair when the key says mismatch; whether the update-run and snapshot/checkDrift paths interact with the key.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/slots/recorded-pair-key-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/slots/recorded-pair-key-B.md"
