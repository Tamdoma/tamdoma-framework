# Fork brief: form-uploads / botpoison-csp

You are slot B or C, named in the one-line prompt. Slot A (pane wA:pMT) runs the chart. Work blind: do not read slot A's notes, the fork's Findings section, or the other slot's return. Do not edit any repository file. Write only your return file.

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/INTAKE.md (includes #111, #246, operator notes 2026-10-01 and 2026-10-15, agent findings)
- Locks and related forks, read as needed:
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/csp-authority/CHART.md line 13 and /home/ivan/Work/infra/tamdoma/framework/issues/chart/csp-authority/forks/csp-owner.md
  - /home/ivan/Work/infra/tamdoma/framework/issues/closed/formspark-static-lead/ajax-mode-retirement/design.md line 7
  - /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/formspark/INDEX.md lines 125-145
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/forks/headers-owner.md (Question and Carries only)
  - /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/review-composition.md (Question and Carries only)
- Live code: /home/ivan/Work/infra/tamdoma/framework at main, starting with .claude/skills/_shared/libraries/csp/scripts/write-policy.ts
- Outside sources you find yourself (Botpoison and Formspark documentation, the @botpoison/browser package source, browser CSP specs). Give URL and date.

## Current question

Q1: When a site declares Botpoison, does the build keep loading the SDK from unpkg, which the generated CSP already allows, and add the Botpoison API host, or does it self-host the SDK so the CSP adds only the API host?

Q2: Does every declared form also get same-origin form-action, so the post-submit redirect to the site's own thank-you and error pages is allowed?

### Carries
- Static Botpoison stays the only Formspark submitter (issues/closed/formspark-static-lead/ajax-mode-retirement/design.md:7).
- Ordering: analytics security-hints runs before forms exist.
- Split: operator 2026-10-01 "1a, 2a", one chart per seed.
- csp-authority (handed off 2026-10-07) CHART.md:13: "Botpoison delivery and its contribution stay with the open form-uploads chart. The compiler consumes whatever forms.yaml declares."
- Formspark INDEX lines 132-138: static Botpoison emits exactly the unpkg script tag and `data-botpoison-public-key`, no custom submit handler.

### Verbatim operator notes
- 2026-10-01: "Let's chart everything that we need to chart. Use slot B conusltant (exists)."
- 2026-10-15: "I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."

## Task

Return blind notes per question in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (pick with reason and cost, each rejected option with reason, evidence with tier, source and date, pitfalls with what removes each, questions the fork does not ask). Cover every origin and CSP directive the Botpoison SDK actually needs at runtime, not only the ones named in the question. Keep it short.

## Return path

- Slot B writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/botpoison-csp-B.md
- Slot C writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/botpoison-csp-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.
