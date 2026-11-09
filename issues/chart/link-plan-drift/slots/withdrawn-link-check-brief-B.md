# Fork notes brief: withdrawn-link-check (slot B)

You are slot B for the chart door (slot A, t3k) in /home/ivan/Work/infra/tamdoma/framework, full autopilot. Work read-only except your return file.

## Task

Write blind notes for this fork, per the note definition in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange` (the paragraph defining the five parts of a returned peer file). Your own position, not a review.

## Fork

/home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/forks/withdrawn-link-check.md, sections `## Question` and `### Carries`: how verify-network treats a page that still links a withdrawn dilutor (#573, second half). The locked reservation-size answer is in forks/reservation-size.md `## Taken` (read it once written; if absent, it is: re-share unchosen pending ideas network-wide, valid choices fixed).

Settle at minimum: what verify-network measures (page bodies, saved dilutors.json, manifest placed_dilutor_urls) and when in the run (before or after applyDilutorResolutions); which pages are legitimately still linking a withdrawn URL because a pending dilutor_refresh idea will swap them; whether the outcome is a per-page repair finding through the existing repair cycle or a network-level halt with a named remedy (compare the DILUTOR_SITE_OVERLAP precedent in verify-network.ts), and why a writer repair can or cannot fix it; rejected ideas (NO_REPLACEMENT_CHOSEN); deployed sites.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/INTAKE.md, section `## Source: Tamdoma/tamdoma-framework#573`.
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/forks/signposts.md (1a, 4a, 6a bind here).
- Live surface: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (applyDilutorResolutions, link checks, the overlap halt, repair brief path), predeploy-dilutor-swap.ts, dilutor-opener.ts, update-units.ts, finalize-network.ts, subroutines/targeted/repair-links.md, `.claude/workspaces/seo/satellite-network/runbook.md`, ledger schema for `withdrawn_dilutors`, and closed leaves for #551 (dead-url-withdrawals).

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/slots/withdrawn-link-check-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-plan-drift/slots/withdrawn-link-check-B.md"
