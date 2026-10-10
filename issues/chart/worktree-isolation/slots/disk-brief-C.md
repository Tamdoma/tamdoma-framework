# Fork notes brief: disk-stock, slot C, 2026-10-10

Task: blind fork notes for /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/disk-stock.md (Question Q1-Q3 and Carries). Note format: "Blind peer exchange" in /home/ivan/.claude/skills/chart-issues/assets/questions.md (pick, rejected, evidence, pitfalls, questions the fork does not ask), per question.

Permitted context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/INTAKE.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/CHART.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/forks/*.md Taken sections (locks), live repo /home/ivan/Work/infra/tamdoma/framework and akrogon /home/ivan/Work/infra/akrogon. Do not read other slots' disk-* files or any disk-merged file.

Operator correction, verbatim, 2026-10-10: "We need to make sure that all of the leftovers are always cleaned up unless it's logs or something that we will need in the future. So even this is too big. I don't want any gigabytes to be on the disc for no reason. I want the repo to be clean and up to date."

Measure real disk with `btrfs filesystem du -s` (exclusive column), never du apparent size. Read-only: delete nothing, change no checkout.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/worktree-isolation/slots/disk-C.md
