# Leaf draft review brief: emdash-convert-fit (2026-10-16)

Task: review each leaf draft below as the implementer who will plan and build it. Read-only: change no code and no draft. Inspect code at the framework root /home/ivan/Work/infra/tamdoma/framework (main 35ac65ec9). When you grep, exclude `.env*` files (use `--include` filters or `--exclude='.env*'`); never open or print an env file.

Return path: slot B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/leaf-drafts-B.md, slot C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/leaf-drafts-C.md. Edit no other file.

## Drafts
Issue index: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ecf-leaves/emdash-convert-fit/ISSUE.md. Each leaf folder has brief.md, design.md, readiness.yaml, state.yaml.
1. /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ecf-leaves/emdash-convert-fit/convert-fit-check (prerequisite)
2. /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ecf-leaves/emdash-convert-fit/convert-route-families (blocked by 1)
3. /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ecf-leaves/emdash-convert-fit/project-block-rows (blocked by 1)
4. /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ecf-leaves/emdash-convert-fit/emdash-header-parity (no blocker; headers-single-writer is merged)

## Locked decisions (do not reopen)
The "Binding decisions, verbatim" sections in each design.md and the fork files they cite under /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/forks/. Operator handoff answer 2026-10-16: "1a | 2a" (4 leaves as drafted, peers review first; debate no).

## What to return
Disagreements only, each with evidence (file:line or a command you ran and its output), grouped by leaf, numbered D1, D2, ... Look for:
- A done-criterion that cannot be proven with existing test machinery, or that is wrong about the base revision (says "shown failing on base" when base passes, or the reverse).
- A wrong file, line, function name or input claim.
- Work owned by two leaves, or work a binding needs that no leaf owns.
- A blocked-by that is missing or not real.
- Lines marked (A) in the designs are A's own readings: say if you disagree.
Write "No disagreements" for a leaf you accept as is.
