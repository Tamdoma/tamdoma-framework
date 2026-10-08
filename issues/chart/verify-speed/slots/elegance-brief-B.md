# Fork notes brief · verify-speed · Q1 elegance · slot B

Context you may read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/INTAKE.md; /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/forks/verify-shape.md sections "Question", "Carries" and "Taken" only (not Findings); your own earlier notes in /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/slots/systemic-B.md; locks verify-gate/forks/gate-composition.md and reporting-main-run.md under /home/ivan/Work/infra/tamdoma/framework/issues/chart. Do not read other slots' files or any *-merged.md.

Current Question: round 2 Q1 (affected-tests selection via a dependency map). The operator then said, verbatim:
"is there a more elegant solution to this? This adds another maintenance point, which doesn't make too much sense, I think. Feel free to challenge me and consult with both consultants as well."

Task: answer that directly. Is there a solution to "one 36-min full verify per merged leaf" that removes the problem without adding a hand-maintained map or other new maintenance point? Consider options that need no map (amortizing the full run, deriving dependencies automatically, moving proof earlier, or anything else), and challenge the operator's premise where the evidence says so (for example, whether the single full run is itself the problem). Use the five-part fork-note shape from /home/ivan/.claude/skills/chart-issues/assets/questions.md "Blind peer exchange": pick with reason and cost; rejected options with reason; evidence with tier, source, date; pitfalls with what removes each; questions the fork does not ask. Count maintenance points per option (files or rules someone must keep current). Under 70 lines. Read-only except the return file.

Return to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/slots/elegance-B.md
