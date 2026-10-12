# Focused final-shape check, slot B: phase-lifecycle leaf review

You are slot B. Read-only: do not edit repo files or the drafts.

Your leaf review: /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/leaf-review-B.md (F1-F6).

Operator answers 2026-10-12, verbatim: "1a | 2a". Question 1a: a recheck command for one stuck step reruns that step's completion checks and promotion repair through the shared completer and progresses the phase without starting the worker; the failure notice names it. Question 2a: SKIP is refused at a checkpoint the blueprint marks approval required, and backlink-review gets that mark.

Corrections A made without an operator question: F1 skip-advances-phase is blocked by step-commit-baseline and names the consumed commit entry; F3 one rule for old and new cut-off promotions (record names this local root plus required artifacts present means repair, otherwise refuse with paths, no version marker); F4 the recorded entry is copied into an owned test fixture and criterion 1 names no issues/ path; F6 one SKIP resolves only the gate live when it arrives and the override flag is deleted, since UserPromptSubmit carries no prompt identity.

Corrected drafts (changed lines tagged (A,B)):
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/phase-lifecycle/EPIC.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/phase-lifecycle/shared-promotion/ISSUE.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/phase-lifecycle/shared-promotion/promotion-without-git/{brief.md,design.md}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/phase-lifecycle/fork-context-reminder/host-reminder-delivery/{brief.md,design.md}
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/phase-lifecycle/checkpoint-skip/ISSUE.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/313b9215-70ee-45fb-9367-702819bd66fe/scratchpad/handoff/phase-lifecycle/checkpoint-skip/skip-advances-phase/{brief.md,design.md,state.yaml}

Check only whether these corrections resolve F1-F6 and match the operator answers, and whether a changed line introduces a new implementer problem (unmet ownership, a criterion naming a test file or count, an issues/ path, a wrong blocked-by). Return disagreements with evidence (path:line), numbered G1..., or "no disagreement".

Write once, when finished, to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/leaf-review-final-check-B.md
