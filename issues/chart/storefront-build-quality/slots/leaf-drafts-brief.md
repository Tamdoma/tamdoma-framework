# Leaf draft review brief: storefront-build-quality (2026-10-16)

Task: review each leaf draft below as the implementer who will plan and build it. Read-only: change no code and no draft. Inspect code at the framework root /home/ivan/Work/infra/tamdoma/framework (main 38985e4ad). When you grep, exclude `.env*` files (use `--include` filters or `--exclude='.env*'`); never open or print an env file, and do not read `.spec/orchestrator`.

Return path: slot B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/leaf-drafts-B.md, slot C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/slots/leaf-drafts-C.md. Edit no other file.

## Drafts
Two standalone issues, no epic. Each leaf folder has brief.md, design.md, readiness.yaml, state.yaml.
1. Issue index /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sbq-leaves/internal-link-check/ISSUE.md
   1. /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sbq-leaves/internal-link-check/href-gate (no blocker)
2. Issue index /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sbq-leaves/storefront-review/ISSUE.md
   1. /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sbq-leaves/storefront-review/remote-image-pattern (no blocker)
   2. /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sbq-leaves/storefront-review/storefront-capture (prerequisite of 3)
   3. /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sbq-leaves/storefront-review/storefront-judgments (blocked by 2)

## Locked decisions (do not reopen)
The "Binding decisions, verbatim" sections in each design.md and the fork files they cite under /home/ivan/Work/infra/tamdoma/framework/issues/chart/storefront-build-quality/forks/. Operator handoff answer 2026-10-16: "1a |" (these 4 leaves as drafted, normal lifecycle, debate no, peers check the drafts first). Foreclosed at that answer: merging storefront-capture into storefront-judgments.

## What to return
Disagreements only, each with evidence (file:line or a command you ran and its output), grouped by leaf, numbered D1, D2, ... Look for:
- A done-criterion that cannot be proven with existing test machinery, or names machinery that does not exist on main.
- A wrong file, line, function name or input claim.
- Work owned by two leaves, or work a binding needs that no leaf owns.
- A blocked-by that is missing or not real.
- A live-run line or estimate that is wrong (storefront-judgments: two recording sessions one after the other on a shared consumer).
- Lines marked (A) in the designs, and the "Open for the plan" items, are A's own readings: say if you disagree or know the answer from code.
Write "No disagreements" for a leaf you accept as is.
