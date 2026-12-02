# Fork notes brief: browser-owner

You are a consultant slot in a chart-issues door. Work independently. Do not read any other slot's files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/ and do not edit any repository file. Read-only research in /home/ivan/Work/infra/blepsis and /home/ivan/Work/infra/tamdoma/framework. Do not run any blepsis command that launches, quits or attaches to a browser.

## Task

Write blind notes on both questions in /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/forks/browser-owner.md (`## Question` and `### Carries`). The note definition is the `## Blind peer exchange` section of /home/ivan/.claude/skills/chart-issues/assets/questions.md (the paragraph starting "For the opening map"): per question, five parts — your pick with reason and cost; each rejected option with reason; evidence with tier, source and date; pitfalls with what removes each; any question you would ask that the fork does not.

Context you may use:
- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/INTAKE.md (report #959 verbatim).
- Signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/forks/signposts.md.
- Live code: /home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs (`launchBrowser`, `checkRunningBrowser`, `quitBrowser`, `runDaemon`, `stopDaemons`, owner records), /home/ivan/Work/infra/blepsis/SKILL.md, /home/ivan/Work/infra/blepsis/tests, and in the framework `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md` and `.claude/skills/_shared/subroutines/connectors/browser-automation.md`, plus whatever you locate yourself.

Judge as a systems engineer: name the loop each option cuts or leaves, prefer removing code and state over adding guards, and add code only where complexity is not the cause. Say what each option could break later, including an operator's own headed session with logins in progress and two agent sessions reading Maps at the same time. Every claim about code cites path:line read today. Mark anything you did not verify.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, for process text. Code under study is the subject of the work and may be read in full.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/browser-owner-<X>.md where <X> is your slot letter (B or C). Then run:

hc send t1xr "done <X>: /home/ivan/Work/infra/tamdoma/framework/issues/chart/blepsis-browser-owner/slots/browser-owner-<X>.md"
