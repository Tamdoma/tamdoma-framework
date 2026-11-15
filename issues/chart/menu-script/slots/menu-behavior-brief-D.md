# Fork notes brief: menu-behavior (slot D)

You are slot D. Write blind fork notes: your own position, not a review of anyone. Do not read slots/menu-behavior-A.md or any other slot's menu-behavior notes, and do not read the fork file's Findings or Taken.

## Task

Answer the questions in /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/forks/menu-behavior.md, sections Question and Carries (Q1 and Q2). For each question give the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section Blind peer exchange (the paragraph beginning "For the opening map"): the pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; any question you would ask that the fork does not ask.

Option Q1b names a CSS rule that does not exist yet. If you weigh it, run one real local observation in the repo's Playwright Chromium (`launchTestBrowser` from /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/browser-owner/index.mjs, as dev-render-satellite/test/package-menu.test.ts does) on a scratch page under /tmp/claude-1000/: open the menu by mouse click and by keyboard, Tab past the last menu link into page content, and record whether the panel is hidden, whether it stays visible after a mouse click on the summary, and what happens on Shift+Tab back. Record the exact rule tested, the browser version and the result; delete scratch files after. Note what this Chromium run cannot prove (Safari tap focus, Firefox).

## Permitted context

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/INTAKE.md
- Fork: as above, sections Question and Carries only.
- Map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/slots/map-merged.md
- Locks: the Carries section; session signposts /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/forks/signposts.md section Taken.
- Live code: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/ and the consumers named in the map.
- SECURITY: never read .env files or token values. Read-only in the repo; scratch only under /tmp/claude-1000/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/slots/menu-behavior-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/menu-script/slots/menu-behavior-D.md"
